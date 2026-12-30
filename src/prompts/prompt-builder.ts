import {
  type AssetSourceType,
  type Scene,
  type StoryInput,
  type StylePreset,
  type VideoProject,
  validateVideoProject,
} from "../schema/index.js";
import {
  buildConsistencyAnchors,
  formatCharacterLock,
  formatSettingLock,
  pickRelevantCharacters,
} from "./consistency-anchors.js";
import { resolveStoryBeats } from "./story-blueprint.js";

export interface BuildProjectOptions {
  projectId?: string;
  assetMode?: AssetSourceType;
  createdAt?: string;
}

function slugifyId(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "kisah-short"
  );
}

function padSceneIndex(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function composeVisualPrompt(params: {
  shotType: string;
  emotion: string;
  actionDescription: string;
  characterLock: string;
  settingLock: string;
  styleAnchor: string;
  cameraMotion: string;
  sceneNumber: number;
  totalScenes: number;
}): string {
  return [
    `[Shot ${params.sceneNumber}/${params.totalScenes} | Vertical 9:16 | ${params.shotType} | camera motion: ${params.cameraMotion}]`,
    `Action: ${params.actionDescription}`,
    `Emotion/Tone: ${params.emotion}.`,
    `Character lock: ${params.characterLock}.`,
    `${params.settingLock}.`,
    `Style lock: ${params.styleAnchor}.`,
    `Framing: keep subject faces in upper-middle safe zone, leave clean bottom margin for Indonesian subtitles.`,
  ].join(" ");
}

export function buildVideoProjectFromStory(
  story: StoryInput,
  preset: StylePreset,
  options: BuildProjectOptions = {},
): VideoProject {
  const anchors = buildConsistencyAnchors(story, preset);
  const resolvedBeats = resolveStoryBeats(story, anchors, preset);
  const assetMode = options.assetMode ?? "image_to_video";
  const projectId = options.projectId ?? slugifyId(story.title);
  const settingLock = formatSettingLock(anchors.setting);

  const scenes: Scene[] = resolvedBeats.map((beat, index) => {
    const sceneId = `scene_${padSceneIndex(index)}_${slugifyId(beat.beat).replace(/-/g, "_")}`;
    const activeCharacters = pickRelevantCharacters(
      anchors.characters,
      `${beat.narration} ${beat.action_description}`,
    );
    const characterLock = formatCharacterLock(activeCharacters);

    const visualPrompt = composeVisualPrompt({
      shotType: beat.shot_type,
      emotion: beat.emotion,
      actionDescription: beat.action_description,
      characterLock,
      settingLock,
      styleAnchor: anchors.style_anchor,
      cameraMotion: beat.camera_motion,
      sceneNumber: index + 1,
      totalScenes: resolvedBeats.length,
    });

    const continuityTags = [
      `setting:${anchors.setting.id}`,
      `style:${preset.preset_id}`,
      ...activeCharacters.map((c) => `char:${c.id}`),
      `beat:${beat.beat}`,
    ];

    return {
      scene_id: sceneId,
      beat: beat.beat,
      narration: beat.narration,
      visual_prompt: visualPrompt,
      negative_prompt: anchors.negative_prompt,
      camera_motion: beat.camera_motion,
      duration_sec: beat.duration_sec,
      subtitle_text: beat.subtitle_text,
      asset_ref: {
        asset_id: `asset_${sceneId}`,
        source_type: assetMode,
        uri: `planned://${projectId}/${sceneId}`,
        provider: assetMode === "placeholder_mock" ? "mock" : "unassigned",
        status: "planned",
        license: {
          license_type: "pending_verification",
          attribution_required: true,
          attribution_text:
            "Catat sumber dan lisensi aset sebelum publikasi komersial/monetisasi.",
        },
      },
      continuity_tags: continuityTags,
      review_status: "pending_review",
    };
  });

  const project: VideoProject = {
    schema_version: "1.0.0",
    project_id: projectId,
    title: story.title,
    aspect_ratio: "9:16",
    language: story.language || preset.language,
    preset_id: preset.preset_id,
    consistency_anchors: anchors,
    scenes,
    created_at: options.createdAt ?? new Date().toISOString(),
  };

  return validateVideoProject(project);
}
