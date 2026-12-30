import { access, readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import type { AssetSourceType, LicenseInfo } from "../../schema/index.js";
import type {
  VisualAssetAdapter,
  VisualResolveRequest,
  VisualResolveResult,
} from "./visual.contract.js";

const VIDEO_EXTS = new Set([".mp4", ".mov", ".webm", ".mkv"]);
const CANDIDATE_EXTS = [".mp4", ".mov", ".webm", ".png", ".jpg", ".jpeg", ".webp"];

async function fileExists(targetPath: string): Promise<boolean> {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function readLicenseSidecar(assetPath: string): Promise<LicenseInfo> {
  const sidecarPath = `${assetPath}.license.json`;
  if (await fileExists(sidecarPath)) {
    const raw = JSON.parse(await readFile(sidecarPath, "utf-8")) as Partial<LicenseInfo>;
    return {
      license_type: raw.license_type ?? "custom_curated",
      source_name: raw.source_name ?? "curated-local",
      attribution_required: raw.attribution_required ?? true,
      attribution_text: raw.attribution_text,
    };
  }
  return {
    license_type: "unverified_local_asset",
    source_name: "curated-local",
    attribution_required: true,
    attribution_text:
      "Tambahkan file <nama-aset>.license.json untuk mencatat lisensi dan atribusi.",
  };
}

export class CuratedAssetAdapter implements VisualAssetAdapter {
  readonly providerName = "curated-local-assets";
  readonly supportedModes: readonly AssetSourceType[] = ["curated_3d", "curated_2d"];
  private readonly curatedAssetsDir: string;

  constructor(curatedAssetsDir = "./assets/curated") {
    this.curatedAssetsDir = resolve(curatedAssetsDir);
  }

  async resolveSceneAsset(request: VisualResolveRequest): Promise<VisualResolveResult> {
    const mode: AssetSourceType =
      request.preferredMode === "curated_2d" ? "curated_2d" : "curated_3d";

    let foundPath: string | undefined;
    for (const ext of CANDIDATE_EXTS) {
      const candidate = join(this.curatedAssetsDir, `${request.sceneId}${ext}`);
      if (await fileExists(candidate)) {
        foundPath = candidate;
        break;
      }
    }

    if (!foundPath) {
      throw new Error(
        `Aset terkurasi untuk adegan '${request.sceneId}' tidak ditemukan di '${this.curatedAssetsDir}'. Letakkan file dengan nama ${request.sceneId}.(mp4|png|jpg) beserta sidecar .license.json.`,
      );
    }

    const license = await readLicenseSidecar(foundPath);
    const mediaKind = VIDEO_EXTS.has(extname(foundPath).toLowerCase()) ? "video" : "image";

    return {
      sceneId: request.sceneId,
      localPath: foundPath,
      mediaKind,
      isMock: false,
      assetRef: {
        asset_id: `curated_${request.sceneId}`,
        source_type: mode,
        uri: foundPath,
        provider: this.providerName,
        status: license.license_type === "unverified_local_asset" ? "needs_review" : "ready",
        license,
      },
    };
  }
}
