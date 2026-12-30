import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AppConfig, VideoProject } from "../schema/index.js";

export interface SceneReviewItem {
  scene_id: string;
  beat?: string;
  duration_sec: number;
  review_status: "pending_review" | "approved" | "needs_revision";
  checks: {
    story_and_hook_ok: boolean | null;
    character_continuity_ok: boolean | null;
    setting_and_lighting_ok: boolean | null;
    tts_pacing_ok: boolean | null;
    subtitle_readability_ok: boolean | null;
    license_verified: boolean | null;
  };
  continuity_tags: string[];
  license_type: string;
  attribution_required: boolean;
  notes: string;
}

export interface ReviewManifest {
  project_id?: string;
  title: string;
  require_manual_approval: boolean;
  checkpoints: string[];
  generated_at: string;
  scenes: SceneReviewItem[];
}

export function buildReviewManifest(
  project: VideoProject,
  config: AppConfig,
): ReviewManifest {
  return {
    project_id: project.project_id,
    title: project.title,
    require_manual_approval: config.review.requireManualApproval,
    checkpoints: config.review.checkpoints,
    generated_at: new Date().toISOString(),
    scenes: project.scenes.map((scene) => ({
      scene_id: scene.scene_id,
      beat: scene.beat,
      duration_sec: scene.duration_sec,
      review_status: scene.review_status ?? "pending_review",
      checks: {
        story_and_hook_ok: null,
        character_continuity_ok: null,
        setting_and_lighting_ok: null,
        tts_pacing_ok: null,
        subtitle_readability_ok: null,
        license_verified: null,
      },
      continuity_tags: scene.continuity_tags ?? [],
      license_type: scene.asset_ref.license?.license_type ?? "pending_verification",
      attribution_required: scene.asset_ref.license?.attribution_required ?? true,
      notes:
        scene.review_notes ??
        "Tinjau konsistensi karakter, kesesuaian narasi-visual, ejaan subtitle, dan lisensi aset.",
    })),
  };
}

export async function writeReviewManifest(
  outputDir: string,
  project: VideoProject,
  config: AppConfig,
): Promise<string> {
  await mkdir(outputDir, { recursive: true });
  const manifest = buildReviewManifest(project, config);
  const manifestPath = join(outputDir, "review-manifest.json");
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  return manifestPath;
}
