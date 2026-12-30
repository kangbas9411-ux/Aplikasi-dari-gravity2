import type { RuntimeEnv } from "../../config/env.js";
import type { AssetSourceType } from "../../schema/index.js";
import type {
  VisualAssetAdapter,
  VisualResolveRequest,
  VisualResolveResult,
} from "./visual.contract.js";

/**
 * Kerangka adapter image-to-video berbasis environment variable.
 * Jangan hardcode API key di repositori.
 */
export class EnvImageToVideoAdapter implements VisualAssetAdapter {
  readonly providerName: string;
  readonly supportedModes: readonly AssetSourceType[] = ["image_to_video"];
  private readonly apiKey?: string;
  private readonly baseUrl?: string;

  constructor(env: RuntimeEnv) {
    this.providerName = env.visualProvider || "external-i2v";
    this.apiKey = env.visualApiKey;
    this.baseUrl = env.visualBaseUrl;
  }

  async resolveSceneAsset(_request: VisualResolveRequest): Promise<VisualResolveResult> {
    if (!this.apiKey || !this.baseUrl) {
      throw new Error(
        `Adapter visual '${this.providerName}' membutuhkan VISUAL_API_KEY dan VISUAL_BASE_URL. Gunakan --mode mock atau adapter curated lokal.`,
      );
    }

    throw new Error(
      `Adapter image-to-video '${this.providerName}' belum diimplementasikan untuk endpoint ${this.baseUrl}. Sambungkan klien HTTP provider Anda di src/adapters/visual/env-i2v.adapter.ts.`,
    );
  }
}
