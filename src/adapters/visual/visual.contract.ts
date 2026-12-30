import type { AssetRef, AssetSourceType, CameraMotion } from "../../schema/index.js";

export interface VisualResolveRequest {
  projectId: string;
  sceneId: string;
  prompt: string;
  negativePrompt?: string;
  cameraMotion: CameraMotion;
  durationSec: number;
  aspectRatio: "9:16";
  preferredMode: AssetSourceType;
  outputDir: string;
}

export interface VisualResolveResult {
  sceneId: string;
  assetRef: AssetRef;
  localPath: string;
  mediaKind: "video" | "image";
  isMock: boolean;
  metadataPath?: string;
}

/**
 * Kontrak adapter visual generator / asset resolver.
 * Mendukung mode image-to-video maupun aset 3D/2D terkurasi lokal.
 */
export interface VisualAssetAdapter {
  readonly providerName: string;
  readonly supportedModes: readonly AssetSourceType[];
  resolveSceneAsset(request: VisualResolveRequest): Promise<VisualResolveResult>;
}
