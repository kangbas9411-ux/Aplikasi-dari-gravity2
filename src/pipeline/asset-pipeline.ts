import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type {
  SubtitleFormat,
  SubtitleGeneratorAdapter,
  SubtitleGeneratorResult,
  TtsNarratorAdapter,
  TtsSynthesizeResult,
  VisualAssetAdapter,
  VisualResolveResult,
} from "../adapters/index.js";
import type { AppConfig, VideoProject } from "../schema/index.js";
import { validateVideoProject } from "../schema/index.js";

export interface PreparedPipelineAssets {
  updatedProject: VideoProject;
  ttsResults: TtsSynthesizeResult[];
  visualResults: VisualResolveResult[];
  subtitles: SubtitleGeneratorResult;
  attributionReportPath: string;
}

export async function prepareSceneAssets(params: {
  project: VideoProject;
  config: AppConfig;
  outputDir: string;
  ttsAdapter: TtsNarratorAdapter;
  visualAdapter: VisualAssetAdapter;
  subtitleGenerator: SubtitleGeneratorAdapter;
  subtitleFormat?: SubtitleFormat;
}): Promise<PreparedPipelineAssets> {
  const { project, config, outputDir, ttsAdapter, visualAdapter, subtitleGenerator } =
    params;
  const audioDir = join(outputDir, "audio");
  const visualDir = join(outputDir, "visuals");
  const subtitleDir = join(outputDir, "subtitles");
  const format = params.subtitleFormat ?? config.subtitle.defaultFormat;

  const ttsResults: TtsSynthesizeResult[] = [];
  const visualResults: VisualResolveResult[] = [];
  const updatedScenes = [];

  for (const scene of project.scenes) {
    const ttsResult = await ttsAdapter.synthesizeScene({
      sceneId: scene.scene_id,
      text: scene.narration,
      language: project.language,
      voiceId: config.tts.voiceId,
      speakingRate: config.tts.speakingRate,
      targetDurationSec: scene.duration_sec,
      outputDir: audioDir,
    });
    ttsResults.push(ttsResult);

    const visualResult = await visualAdapter.resolveSceneAsset({
      projectId: project.project_id ?? "kisah-short",
      sceneId: scene.scene_id,
      prompt: scene.visual_prompt,
      negativePrompt: scene.negative_prompt,
      cameraMotion: scene.camera_motion,
      durationSec: ttsResult.actualDurationSec,
      aspectRatio: project.aspect_ratio,
      preferredMode: scene.asset_ref.source_type,
      outputDir: visualDir,
    });
    visualResults.push(visualResult);

    updatedScenes.push({
      ...scene,
      duration_sec: ttsResult.actualDurationSec,
      asset_ref: visualResult.assetRef,
    });
  }

  const updatedProject = validateVideoProject({
    ...project,
    scenes: updatedScenes,
  });

  const transitionOverlap =
    config.render.transition.type === "cut" ? 0 : config.render.transition.durationSec;

  const subtitles = await subtitleGenerator.generateSubtitles({
    scenes: updatedProject.scenes.map((s) => ({
      sceneId: s.scene_id,
      text: s.subtitle_text,
      durationSec: s.duration_sec,
    })),
    format,
    outputDir: subtitleDir,
    style: {
      fontName: config.subtitle.fontName,
      fontSize: config.subtitle.fontSize,
      primaryColor: config.subtitle.primaryColor,
      outlineColor: config.subtitle.outlineColor,
      marginV: config.subtitle.marginV,
      maxCharsPerLine: config.subtitle.maxCharsPerLine,
      videoWidth: config.render.width,
      videoHeight: config.render.height,
    },
    transitionOverlapSec: transitionOverlap,
  });

  await mkdir(outputDir, { recursive: true });
  const attributionReportPath = join(outputDir, "attribution-report.json");
  await writeFile(
    attributionReportPath,
    JSON.stringify(
      {
        project_id: updatedProject.project_id,
        title: updatedProject.title,
        generated_at: new Date().toISOString(),
        assets: updatedProject.scenes.map((scene) => ({
          scene_id: scene.scene_id,
          asset_id: scene.asset_ref.asset_id,
          source_type: scene.asset_ref.source_type,
          provider: scene.asset_ref.provider,
          status: scene.asset_ref.status,
          license: scene.asset_ref.license,
        })),
      },
      null,
      2,
    ),
    "utf-8",
  );

  return {
    updatedProject,
    ttsResults,
    visualResults,
    subtitles,
    attributionReportPath,
  };
}
