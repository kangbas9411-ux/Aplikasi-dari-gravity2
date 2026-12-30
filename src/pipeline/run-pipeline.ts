import { join, resolve } from "node:path";
import {
  CuratedAssetAdapter,
  DefaultSubtitleGenerator,
  EnvImageToVideoAdapter,
  EnvTtsAdapter,
  MockTtsAdapter,
  MockVisualAdapter,
  type SubtitleFormat,
  type SubtitleGeneratorAdapter,
  type TtsNarratorAdapter,
  type VisualAssetAdapter,
} from "../adapters/index.js";
import type { RuntimeEnv } from "../config/env.js";
import { type ComposeResult, FfmpegCompositor } from "../render/index.js";
import type {
  AppConfig,
  AssetSourceType,
  StoryInput,
  StylePreset,
  VideoProject,
} from "../schema/index.js";
import { prepareSceneAssets } from "./asset-pipeline.js";
import { writeReviewManifest } from "./review-gate.js";
import { createStoryboard, writeStoryboardFile } from "./storyboard-service.js";

export interface RunPipelineOptions {
  story: StoryInput;
  preset: StylePreset;
  config: AppConfig;
  env: RuntimeEnv;
  outputDir: string;
  mode?: "mock" | "live";
  assetMode?: AssetSourceType;
  subtitleFormat?: SubtitleFormat;
  executeFfmpeg?: boolean;
  ttsAdapter?: TtsNarratorAdapter;
  visualAdapter?: VisualAssetAdapter;
  subtitleGenerator?: SubtitleGeneratorAdapter;
}

export interface PipelineRunSummary {
  mode: "mock" | "live";
  outputDir: string;
  storyboardPath: string;
  reviewManifestPath: string;
  attributionReportPath: string;
  timelineSubtitlePath: string;
  ffmpegScriptPath: string;
  ffmpegCommandJsonPath: string;
  finalVideoPath: string;
  totalScenes: number;
  estimatedTotalDurationSec: number;
  ffmpegExecuted: boolean;
  project: VideoProject;
  composeResult: ComposeResult;
}

function resolveDefaultTtsAdapter(
  mode: "mock" | "live",
  config: AppConfig,
  env: RuntimeEnv,
): TtsNarratorAdapter {
  if (mode === "mock" || env.ttsProvider === "mock") {
    return new MockTtsAdapter({
      wordsPerSecondEstimate: config.tts.wordsPerSecondEstimate,
      minDurationSec: config.tts.minSceneDurationSec,
      sampleRateHz: config.render.audioSampleRate,
    });
  }
  return new EnvTtsAdapter(env);
}

function resolveDefaultVisualAdapter(
  mode: "mock" | "live",
  env: RuntimeEnv,
): VisualAssetAdapter {
  if (mode === "mock" || env.visualProvider === "mock") {
    return new MockVisualAdapter();
  }
  if (env.visualProvider === "curated") {
    return new CuratedAssetAdapter(env.curatedAssetsDir);
  }
  return new EnvImageToVideoAdapter(env);
}

export async function runShortsPipeline(
  options: RunPipelineOptions,
): Promise<PipelineRunSummary> {
  const mode = options.mode ?? options.env.pipelineMode;
  const outputDir = resolve(options.outputDir);
  const assetMode = options.assetMode ?? options.config.visual.defaultMode;
  const subtitleFormat = options.subtitleFormat ?? options.config.subtitle.defaultFormat;

  const initialProject = createStoryboard(options.story, options.preset, {
    assetMode,
  });

  const ttsAdapter =
    options.ttsAdapter ?? resolveDefaultTtsAdapter(mode, options.config, options.env);
  const visualAdapter =
    options.visualAdapter ?? resolveDefaultVisualAdapter(mode, options.env);
  const subtitleGenerator =
    options.subtitleGenerator ?? new DefaultSubtitleGenerator();

  const prepared = await prepareSceneAssets({
    project: initialProject,
    config: options.config,
    outputDir,
    ttsAdapter,
    visualAdapter,
    subtitleGenerator,
    subtitleFormat,
  });

  const storyboardPath = await writeStoryboardFile(outputDir, prepared.updatedProject);
  const reviewManifestPath = await writeReviewManifest(
    outputDir,
    prepared.updatedProject,
    options.config,
  );

  const finalVideoPath = join(outputDir, "final_short_9x16.mp4");
  const compositor = new FfmpegCompositor();
  const shouldExecuteFfmpeg = mode === "live" && options.executeFfmpeg === true;

  const composeResult = await compositor.compose(
    prepared.updatedProject.scenes.map((scene, index) => ({
      sceneId: scene.scene_id,
      visualPath: prepared.visualResults[index]!.localPath,
      mediaKind: prepared.visualResults[index]!.mediaKind,
      audioPath: prepared.ttsResults[index]!.audioPath,
      durationSec: prepared.ttsResults[index]!.actualDurationSec,
    })),
    {
      ffmpegBin: options.env.ffmpegBin,
      width: options.config.render.width,
      height: options.config.render.height,
      fps: options.config.render.fps,
      videoCodec: options.config.render.videoCodec,
      pixelFormat: options.config.render.pixelFormat,
      crf: options.config.render.crf,
      preset: options.config.render.preset,
      audioCodec: options.config.render.audioCodec,
      audioBitrate: options.config.render.audioBitrate,
      audioSampleRate: options.config.render.audioSampleRate,
      targetLufs: options.config.render.targetLufs,
      truePeakDb: options.config.render.truePeakDb,
      lra: options.config.render.lra,
      transition: options.config.render.transition,
      subtitlePath: prepared.subtitles.timeline.filePath,
      subtitleFormat,
      burnSubtitles: options.config.render.burnSubtitles,
      outputPath: finalVideoPath,
    },
    {
      dryRun: !shouldExecuteFfmpeg,
      planOutputDir: join(outputDir, "render"),
    },
  );

  return {
    mode,
    outputDir,
    storyboardPath,
    reviewManifestPath,
    attributionReportPath: prepared.attributionReportPath,
    timelineSubtitlePath: prepared.subtitles.timeline.filePath,
    ffmpegScriptPath: composeResult.commandScriptPath,
    ffmpegCommandJsonPath: composeResult.commandJsonPath,
    finalVideoPath,
    totalScenes: prepared.updatedProject.scenes.length,
    estimatedTotalDurationSec: composeResult.command.estimatedTotalDurationSec,
    ffmpegExecuted: composeResult.executed,
    project: prepared.updatedProject,
    composeResult,
  };
}
