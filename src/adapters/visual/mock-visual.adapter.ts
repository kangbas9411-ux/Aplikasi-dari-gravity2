import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AssetSourceType } from "../../schema/index.js";
import type {
  VisualAssetAdapter,
  VisualResolveRequest,
  VisualResolveResult,
} from "./visual.contract.js";

export class MockVisualAdapter implements VisualAssetAdapter {
  readonly providerName = "mock-visual";
  readonly supportedModes: readonly AssetSourceType[] = [
    "image_to_video",
    "curated_3d",
    "curated_2d",
    "placeholder_mock",
  ];

  async resolveSceneAsset(request: VisualResolveRequest): Promise<VisualResolveResult> {
    await mkdir(request.outputDir, { recursive: true });
    const extension = request.preferredMode === "curated_2d" ? "png" : "mp4";
    const localPath = join(request.outputDir, `${request.sceneId}.${extension}`);
    const metadataPath = join(request.outputDir, `${request.sceneId}.visual.mock.json`);

    const assetRef = {
      asset_id: `asset_${request.projectId}_${request.sceneId}`,
      source_type: request.preferredMode,
      uri: localPath,
      provider: this.providerName,
      status: "mocked" as const,
      license: {
        license_type: "mock_placeholder",
        source_name: "local-dry-run",
        attribution_required: false,
        attribution_text: "Aset simulasi dry-run; ganti sebelum publikasi.",
      },
    };

    await writeFile(
      metadataPath,
      JSON.stringify(
        {
          is_mock: true,
          provider: this.providerName,
          project_id: request.projectId,
          scene_id: request.sceneId,
          preferred_mode: request.preferredMode,
          aspect_ratio: request.aspectRatio,
          duration_sec: request.durationSec,
          camera_motion: request.cameraMotion,
          prompt: request.prompt,
          negative_prompt: request.negativePrompt ?? "",
          planned_local_path: localPath,
          note: "Mode mock tidak memanggil API image-to-video atau menghabiskan kredit.",
        },
        null,
        2,
      ),
      "utf-8",
    );

    return {
      sceneId: request.sceneId,
      assetRef,
      localPath,
      mediaKind: extension === "png" ? "image" : "video",
      isMock: true,
      metadataPath,
    };
  }
}
