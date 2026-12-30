import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type {
  TtsNarratorAdapter,
  TtsSynthesizeRequest,
  TtsSynthesizeResult,
} from "./tts.contract.js";

export interface MockTtsOptions {
  wordsPerSecondEstimate?: number;
  minDurationSec?: number;
  sampleRateHz?: number;
}

export class MockTtsAdapter implements TtsNarratorAdapter {
  readonly providerName = "mock-tts";
  private readonly wordsPerSecondEstimate: number;
  private readonly minDurationSec: number;
  private readonly sampleRateHz: number;

  constructor(options: MockTtsOptions = {}) {
    this.wordsPerSecondEstimate = options.wordsPerSecondEstimate ?? 2.45;
    this.minDurationSec = options.minDurationSec ?? 2.5;
    this.sampleRateHz = options.sampleRateHz ?? 48000;
  }

  estimateDurationSec(text: string, speakingRate: number): number {
    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
    const effectiveWps = this.wordsPerSecondEstimate * Math.max(0.5, speakingRate);
    const rawDuration = wordCount / effectiveWps + 0.55;
    const clamped = Math.max(this.minDurationSec, rawDuration);
    return Math.round(clamped * 100) / 100;
  }

  async synthesizeScene(request: TtsSynthesizeRequest): Promise<TtsSynthesizeResult> {
    await mkdir(request.outputDir, { recursive: true });
    const actualDurationSec = this.estimateDurationSec(
      request.text,
      request.speakingRate,
    );
    const audioPath = join(request.outputDir, `${request.sceneId}.wav`);
    const metadataPath = join(request.outputDir, `${request.sceneId}.tts.mock.json`);

    await writeFile(
      metadataPath,
      JSON.stringify(
        {
          is_mock: true,
          provider: this.providerName,
          scene_id: request.sceneId,
          language: request.language,
          voice_id: request.voiceId,
          speaking_rate: request.speakingRate,
          text: request.text,
          estimated_actual_duration_sec: actualDurationSec,
          planned_audio_path: audioPath,
          note: "Mode mock tidak memanggil API TTS atau menulis kredit berbayar.",
        },
        null,
        2,
      ),
      "utf-8",
    );

    return {
      sceneId: request.sceneId,
      audioPath,
      actualDurationSec,
      sampleRateHz: this.sampleRateHz,
      format: "wav",
      voiceId: request.voiceId,
      provider: this.providerName,
      isMock: true,
      metadataPath,
    };
  }
}
