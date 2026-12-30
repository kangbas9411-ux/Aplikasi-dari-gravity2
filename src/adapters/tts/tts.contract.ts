export interface TtsSynthesizeRequest {
  sceneId: string;
  text: string;
  language: string;
  voiceId: string;
  speakingRate: number;
  targetDurationSec?: number;
  outputDir: string;
}

export interface TtsSynthesizeResult {
  sceneId: string;
  audioPath: string;
  actualDurationSec: number;
  sampleRateHz: number;
  format: "wav" | "mp3" | "ogg";
  voiceId: string;
  provider: string;
  isMock: boolean;
  metadataPath?: string;
}

/**
 * Kontrak adapter TTS narrator.
 * Setiap implementasi wajib menghasilkan audio per adegan beserta durasi aktual
 * agar timing visual dan subtitle selalu sinkron.
 */
export interface TtsNarratorAdapter {
  readonly providerName: string;
  synthesizeScene(request: TtsSynthesizeRequest): Promise<TtsSynthesizeResult>;
}
