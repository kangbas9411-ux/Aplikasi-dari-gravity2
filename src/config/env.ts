import type { AssetSourceType } from "../schema/index.js";

export interface RuntimeEnv {
  pipelineMode: "mock" | "live";
  ffmpegBin: string;
  ttsProvider: string;
  ttsApiKey?: string;
  ttsVoiceId?: string;
  ttsBaseUrl?: string;
  visualProvider: string;
  visualMode: AssetSourceType;
  visualApiKey?: string;
  visualBaseUrl?: string;
  curatedAssetsDir: string;
}

export function readRuntimeEnv(source: NodeJS.ProcessEnv = process.env): RuntimeEnv {
  const pipelineMode = source.PIPELINE_MODE === "live" ? "live" : "mock";
  const visualModeRaw = source.VISUAL_MODE;
  const visualMode: AssetSourceType =
    visualModeRaw === "curated_3d" ||
    visualModeRaw === "curated_2d" ||
    visualModeRaw === "placeholder_mock" ||
    visualModeRaw === "image_to_video"
      ? visualModeRaw
      : "image_to_video";

  return {
    pipelineMode,
    ffmpegBin: source.FFMPEG_BIN || "ffmpeg",
    ttsProvider: source.TTS_PROVIDER || "mock",
    ttsApiKey: source.TTS_API_KEY || undefined,
    ttsVoiceId: source.TTS_VOICE_ID || undefined,
    ttsBaseUrl: source.TTS_BASE_URL || undefined,
    visualProvider: source.VISUAL_PROVIDER || "mock",
    visualMode,
    visualApiKey: source.VISUAL_API_KEY || undefined,
    visualBaseUrl: source.VISUAL_BASE_URL || undefined,
    curatedAssetsDir: source.CURATED_ASSETS_DIR || "./assets/curated",
  };
}
