import { z } from "zod";

export const CameraMotionSchema = z.enum([
  "static_breathing",
  "push_in",
  "dolly_out",
  "pan_left",
  "pan_right",
  "tilt_up",
  "tilt_down",
  "orbit_left",
  "orbit_right",
  "handheld_subtle",
]);
export type CameraMotion = z.infer<typeof CameraMotionSchema>;

export const AssetSourceTypeSchema = z.enum([
  "image_to_video",
  "curated_3d",
  "curated_2d",
  "placeholder_mock",
]);
export type AssetSourceType = z.infer<typeof AssetSourceTypeSchema>;

export const ReviewStatusSchema = z.enum([
  "pending_review",
  "approved",
  "needs_revision",
]);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

export const CharacterAnchorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  appearance: z.string().min(5),
  silhouette_tags: z.array(z.string()).default([]),
});
export type CharacterAnchor = z.infer<typeof CharacterAnchorSchema>;

export const SettingAnchorSchema = z.object({
  id: z.string().min(1),
  location: z.string().min(5),
  architecture_and_props: z.string().optional(),
  color_palette: z.string().min(3),
  lighting: z.string().min(5),
});
export type SettingAnchor = z.infer<typeof SettingAnchorSchema>;

export const ConsistencyAnchorsSchema = z.object({
  style_anchor: z.string().min(5),
  negative_prompt: z.string().default(""),
  characters: z.array(CharacterAnchorSchema).min(1),
  setting: SettingAnchorSchema,
});
export type ConsistencyAnchors = z.infer<typeof ConsistencyAnchorsSchema>;

export const LicenseInfoSchema = z.object({
  license_type: z.string().min(1),
  source_name: z.string().optional(),
  attribution_required: z.boolean(),
  attribution_text: z.string().optional(),
});
export type LicenseInfo = z.infer<typeof LicenseInfoSchema>;

export const AssetRefSchema = z.object({
  asset_id: z.string().min(1),
  source_type: AssetSourceTypeSchema,
  uri: z.string().min(1),
  thumbnail_uri: z.string().optional(),
  provider: z.string().optional(),
  status: z.enum(["planned", "mocked", "ready", "needs_review"]),
  license: LicenseInfoSchema.optional(),
});
export type AssetRef = z.infer<typeof AssetRefSchema>;

export const SceneSchema = z.object({
  scene_id: z
    .string()
    .regex(/^[a-z0-9][a-z0-9_-]*$/, "scene_id harus huruf kecil, angka, '-' atau '_'"),
  beat: z.string().optional(),
  narration: z.string().min(1).max(500),
  visual_prompt: z.string().min(10).max(2000),
  negative_prompt: z.string().max(800).optional(),
  camera_motion: CameraMotionSchema,
  duration_sec: z.number().positive().max(60),
  subtitle_text: z.string().min(1).max(500),
  asset_ref: AssetRefSchema,
  continuity_tags: z.array(z.string()).optional(),
  review_status: ReviewStatusSchema.optional(),
  review_notes: z.string().optional(),
});
export type Scene = z.infer<typeof SceneSchema>;

export const VideoProjectSchema = z
  .object({
    schema_version: z.string().default("1.0.0"),
    project_id: z.string().min(1).optional(),
    title: z.string().min(3).max(120),
    aspect_ratio: z.literal("9:16"),
    language: z.string().min(2).default("id"),
    preset_id: z.string().optional(),
    consistency_anchors: ConsistencyAnchorsSchema.optional(),
    scenes: z.array(SceneSchema).min(1).max(20),
    created_at: z.string().datetime().optional(),
  })
  .strict();
export type VideoProject = z.infer<typeof VideoProjectSchema>;

export const StoryBeatInputSchema = z.object({
  beat: z.string().min(1),
  narration: z.string().min(1).max(500),
  action_description: z.string().min(5).max(800),
  camera_motion: CameraMotionSchema.optional(),
  duration_sec: z.number().positive().max(60).optional(),
  shot_type: z.string().optional(),
  emotion: z.string().optional(),
  subtitle_text: z.string().optional(),
});
export type StoryBeatInput = z.infer<typeof StoryBeatInputSchema>;

export const StoryInputSchema = z.object({
  title: z.string().min(3).max(120),
  topic: z.string().min(10).max(1000),
  language: z.string().min(2).default("id"),
  target_audience: z.string().optional(),
  character_override: CharacterAnchorSchema.partial().optional(),
  supporting_character_override: CharacterAnchorSchema.partial().optional(),
  setting_override: SettingAnchorSchema.partial().optional(),
  beats: z.array(StoryBeatInputSchema).min(1).max(20).optional(),
});
export type StoryInput = z.infer<typeof StoryInputSchema>;

export const StylePresetSchema = z.object({
  preset_id: z.string().min(1),
  display_name: z.string().min(1),
  language: z.string().min(2).default("id"),
  narrative_arc: z.array(z.string()).min(1),
  visual_style_anchor: z.string().min(5),
  negative_prompt_anchor: z.string().default(""),
  character_defaults: CharacterAnchorSchema,
  supporting_character_defaults: CharacterAnchorSchema.optional(),
  setting_defaults: SettingAnchorSchema,
  pacing: z.object({
    target_total_duration_sec: z.number().positive(),
    min_scenes: z.number().int().positive(),
    max_scenes: z.number().int().positive(),
  }),
});
export type StylePreset = z.infer<typeof StylePresetSchema>;

export const AppConfigSchema = z.object({
  aspectRatio: z.literal("9:16"),
  render: z.object({
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    fps: z.number().int().positive(),
    videoCodec: z.string().min(1),
    pixelFormat: z.string().min(1),
    crf: z.number().int().min(0).max(51),
    preset: z.string().min(1),
    audioCodec: z.string().min(1),
    audioBitrate: z.string().min(1),
    audioSampleRate: z.number().int().positive(),
    targetLufs: z.number(),
    truePeakDb: z.number(),
    lra: z.number().positive(),
    transition: z.object({
      type: z.enum(["cut", "fade", "fadeblack", "wipeleft", "smoothleft"]),
      durationSec: z.number().min(0).max(3),
    }),
    burnSubtitles: z.boolean(),
  }),
  subtitle: z.object({
    defaultFormat: z.enum(["srt", "ass"]),
    maxCharsPerLine: z.number().int().positive(),
    fontName: z.string().min(1),
    fontSize: z.number().int().positive(),
    primaryColor: z.string().min(1),
    outlineColor: z.string().min(1),
    marginV: z.number().int().nonnegative(),
  }),
  tts: z.object({
    defaultProvider: z.enum(["mock", "external"]),
    voiceId: z.string().min(1),
    speakingRate: z.number().positive(),
    wordsPerSecondEstimate: z.number().positive(),
    minSceneDurationSec: z.number().positive(),
  }),
  visual: z.object({
    defaultProvider: z.enum(["mock", "curated", "external"]),
    defaultMode: AssetSourceTypeSchema,
  }),
  review: z.object({
    requireManualApproval: z.boolean(),
    checkpoints: z.array(z.string()),
  }),
});
export type AppConfig = z.infer<typeof AppConfigSchema>;

export function formatZodIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
}

export function validateVideoProject(data: unknown): VideoProject {
  const parsed = VideoProjectSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`Validasi VideoProject gagal: ${formatZodIssues(parsed.error)}`);
  }
  return parsed.data;
}

export function validateStoryInput(data: unknown): StoryInput {
  const parsed = StoryInputSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`Validasi StoryInput gagal: ${formatZodIssues(parsed.error)}`);
  }
  return parsed.data;
}

export function validateStylePreset(data: unknown): StylePreset {
  const parsed = StylePresetSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`Validasi StylePreset gagal: ${formatZodIssues(parsed.error)}`);
  }
  return parsed.data;
}

export function validateAppConfig(data: unknown): AppConfig {
  const parsed = AppConfigSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`Validasi AppConfig gagal: ${formatZodIssues(parsed.error)}`);
  }
  return parsed.data;
}
