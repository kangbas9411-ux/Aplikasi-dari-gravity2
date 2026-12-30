import type { RuntimeEnv } from "../../config/env.js";
import type {
  TtsNarratorAdapter,
  TtsSynthesizeRequest,
  TtsSynthesizeResult,
} from "./tts.contract.js";

/**
 * Kerangka adapter TTS eksternal berbasis environment variable.
 * Tidak menyimpan kunci rahasia di kode sumber; implementasikan request HTTP
 * sesuai penyedia pilihan (misalnya ElevenLabs, Azure Speech, Google TTS, dll).
 */
export class EnvTtsAdapter implements TtsNarratorAdapter {
  readonly providerName: string;
  private readonly apiKey?: string;
  private readonly baseUrl?: string;

  constructor(env: RuntimeEnv) {
    this.providerName = env.ttsProvider || "external-tts";
    this.apiKey = env.ttsApiKey;
    this.baseUrl = env.ttsBaseUrl;
  }

  async synthesizeScene(_request: TtsSynthesizeRequest): Promise<TtsSynthesizeResult> {
    if (!this.apiKey || !this.baseUrl) {
      throw new Error(
        `Adapter TTS '${this.providerName}' membutuhkan environment variable TTS_API_KEY dan TTS_BASE_URL. Gunakan mode mock (--mode mock) untuk uji tanpa API.`,
      );
    }

    throw new Error(
      `Adapter TTS eksternal '${this.providerName}' belum diimplementasikan untuk endpoint ${this.baseUrl}. Sambungkan klien HTTP provider Anda di src/adapters/tts/env-tts.adapter.ts.`,
    );
  }
}
