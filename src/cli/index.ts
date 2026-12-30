#!/usr/bin/env node
import {
  loadAppConfig,
  loadStoryInput,
  loadStylePreset,
  readRuntimeEnv,
} from "../config/index.js";
import { runShortsPipeline } from "../pipeline/index.js";
import { formatCliHelp, parseCliArgs } from "./args.js";

async function main(): Promise<void> {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.help) {
    console.log(formatCliHelp());
    return;
  }

  const env = readRuntimeEnv();
  const [config, preset, story] = await Promise.all([
    loadAppConfig(args.config),
    loadStylePreset(args.preset),
    loadStoryInput(args.input),
  ]);

  const summary = await runShortsPipeline({
    story,
    preset,
    config,
    env,
    outputDir: args.out,
    mode: args.mode,
    assetMode: args.assetMode,
    subtitleFormat: args.subtitleFormat,
    executeFfmpeg: args.executeFfmpeg,
  });

  console.log("=== Kisah Shorts Generator Selesai ===");
  console.log(`Mode             : ${summary.mode}`);
  console.log(`Judul            : ${summary.project.title}`);
  console.log(`Rasio Aspek      : ${summary.project.aspect_ratio}`);
  console.log(`Jumlah Adegan    : ${summary.totalScenes}`);
  console.log(`Estimasi Durasi  : ${summary.estimatedTotalDurationSec.toFixed(2)} detik`);
  console.log(`FFmpeg Dieksekusi: ${summary.ffmpegExecuted ? "YA" : "TIDAK (dry-run)"}`);
  console.log("");
  console.log("Artefak yang dihasilkan:");
  console.log(`- Storyboard JSON   : ${summary.storyboardPath}`);
  console.log(`- Subtitle Timeline : ${summary.timelineSubtitlePath}`);
  console.log(`- Review Checklist  : ${summary.reviewManifestPath}`);
  console.log(`- Laporan Lisensi   : ${summary.attributionReportPath}`);
  console.log(`- Skrip FFmpeg      : ${summary.ffmpegScriptPath}`);
  console.log(`- Detail Command    : ${summary.ffmpegCommandJsonPath}`);
  console.log(`- Target MP4 9:16   : ${summary.finalVideoPath}`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[ERROR] ${message}`);
  process.exitCode = 1;
});
