export type SubtitleFormat = "srt" | "ass";

export interface SubtitleStyleConfig {
  fontName: string;
  fontSize: number;
  primaryColor: string;
  outlineColor: string;
  marginV: number;
  maxCharsPerLine: number;
  videoWidth: number;
  videoHeight: number;
}

export interface SubtitleCue {
  index: number;
  sceneId: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface SubtitleSceneInput {
  sceneId: string;
  text: string;
  durationSec: number;
}

export interface SceneSubtitleOutput {
  sceneId: string;
  format: SubtitleFormat;
  filePath: string;
  content: string;
  cues: SubtitleCue[];
}

export interface TimelineSubtitleOutput {
  format: SubtitleFormat;
  filePath: string;
  content: string;
  cues: SubtitleCue[];
}

export interface SubtitleGeneratorResult {
  perScene: SceneSubtitleOutput[];
  timeline: TimelineSubtitleOutput;
}

export interface SubtitleGeneratorAdapter {
  generateSubtitles(params: {
    scenes: SubtitleSceneInput[];
    format: SubtitleFormat;
    outputDir: string;
    style: SubtitleStyleConfig;
    transitionOverlapSec?: number;
  }): Promise<SubtitleGeneratorResult>;
}
