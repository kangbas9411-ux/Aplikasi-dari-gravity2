export type TransitionType = "cut" | "fade" | "fadeblack" | "wipeleft" | "smoothleft";

export interface CompositorSceneInput {
  sceneId: string;
  visualPath: string;
  mediaKind: "video" | "image";
  audioPath: string;
  durationSec: number;
}

export interface CompositorOptions {
  ffmpegBin?: string;
  width: number;
  height: number;
  fps: number;
  videoCodec: string;
  pixelFormat: string;
  crf: number;
  preset: string;
  audioCodec: string;
  audioBitrate: string;
  audioSampleRate: number;
  targetLufs: number;
  truePeakDb: number;
  lra: number;
  transition: {
    type: TransitionType;
    durationSec: number;
  };
  subtitlePath?: string;
  subtitleFormat?: "srt" | "ass";
  burnSubtitles?: boolean;
  outputPath: string;
}

export interface BuiltFfmpegCommand {
  executable: string;
  args: string[];
  filterComplex: string;
  shellCommand: string;
  estimatedTotalDurationSec: number;
  effectiveTransitionSec: number;
}
