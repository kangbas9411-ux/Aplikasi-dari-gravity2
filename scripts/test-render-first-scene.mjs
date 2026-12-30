#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { access, chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { loadAppConfig, readRuntimeEnv } from "../dist/config/index.js";
import { buildFfmpegCommand, escapeFilterPath } from "../dist/render/index.js";

const args = new Set(process.argv.slice(2));
const execute = args.has("--execute");
const synthetic = args.has("--synthetic");

const projectDirArg = process.argv.find((arg) => arg.startsWith("--dir="));
const projectDir = resolve(
  projectDirArg ? projectDirArg.slice("--dir=".length) : "output/demo-short",
);

async function exists(targetPath) {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

function quoteShellArg(arg) {
  if (/^[a-zA-Z0-9_./:=,-]+$/.test(arg)) return arg;
  return `'${arg.replace(/'/g, `'\\''`)}'`;
}

function buildSyntheticArgs(sceneId, durationSec, subtitlePath, outputPath, config) {
  const dur = durationSec.toFixed(3);
  const { width, height, fps, videoCodec, pixelFormat, crf, preset } = config.render;
  const { audioCodec, audioBitrate, audioSampleRate, targetLufs, truePeakDb, lra } =
    config.render;
  const escapedSub = escapeFilterPath(subtitlePath);

  const filterComplex = [
    `[0:v]scale=${width}:${height},setsar=1,fps=${fps},format=${pixelFormat},ass='${escapedSub}'[vout]`,
    `[1:a]loudnorm=I=${targetLufs}:TP=${truePeakDb}:LRA=${lra},aresample=${audioSampleRate}[aout]`,
  ].join(";");

  return {
    executable: readRuntimeEnv().ffmpegBin,
    args: [
      "-f",
      "lavfi",
      "-i",
      `color=c=#1e3a2f:s=${width}x${height}:r=${fps}:d=${dur}`,
      "-f",
      "lavfi",
      "-i",
      `anullsrc=r=${audioSampleRate}:cl=stereo`,
      "-t",
      dur,
      "-filter_complex",
      filterComplex,
      "-map",
      "[vout]",
      "-map",
      "[aout]",
      "-c:v",
      videoCodec,
      "-pix_fmt",
      pixelFormat,
      "-crf",
      String(crf),
      "-preset",
      preset,
      "-r",
      String(fps),
      "-c:a",
      audioCodec,
      "-b:a",
      audioBitrate,
      "-ar",
      String(audioSampleRate),
      "-movflags",
      "+faststart",
      "-y",
      outputPath,
    ],
    sceneId,
  };
}

async function main() {
  const env = readRuntimeEnv();
  const config = await loadAppConfig("config/default.config.json");
  const storyboardPath = join(projectDir, "storyboard.json");
  const storyboard = JSON.parse(await readFile(storyboardPath, "utf-8"));

  const firstScene = storyboard.scenes?.[0];
  if (!firstScene) {
    throw new Error(`Tidak ada adegan di ${storyboardPath}.`);
  }

  const sceneId = firstScene.scene_id;
  const durationSec = Number(firstScene.duration_sec);
  const visualPath = join(projectDir, "visuals", `${sceneId}.mp4`);
  const audioPath = join(projectDir, "audio", `${sceneId}.wav`);
  const assPath = join(projectDir, "subtitles", `${sceneId}.ass`);
  const srtPath = join(projectDir, "subtitles", `${sceneId}.srt`);
  const subtitlePath = (await exists(assPath)) ? assPath : srtPath;
  const subtitleFormat = subtitlePath.endsWith(".srt") ? "srt" : "ass";
  const outputMp4 = join(projectDir, `test_${sceneId}_9x16.mp4`);
  const scriptPath = join(projectDir, "render", `render-${sceneId}.sh`);

  let executable;
  let ffmpegArgs;
  let modeLabel;

  if (synthetic) {
    modeLabel = "synthetic-lavfi";
    const built = buildSyntheticArgs(
      sceneId,
      durationSec,
      subtitlePath,
      outputMp4,
      config,
    );
    executable = built.executable;
    ffmpegArgs = built.args;
  } else {
    modeLabel = "scene-assets";
    const built = buildFfmpegCommand(
      [
        {
          sceneId,
          visualPath,
          mediaKind: "video",
          audioPath,
          durationSec,
        },
      ],
      {
        ffmpegBin: env.ffmpegBin,
        width: config.render.width,
        height: config.render.height,
        fps: config.render.fps,
        videoCodec: config.render.videoCodec,
        pixelFormat: config.render.pixelFormat,
        crf: config.render.crf,
        preset: config.render.preset,
        audioCodec: config.render.audioCodec,
        audioBitrate: config.render.audioBitrate,
        audioSampleRate: config.render.audioSampleRate,
        targetLufs: config.render.targetLufs,
        truePeakDb: config.render.truePeakDb,
        lra: config.render.lra,
        transition: { type: "cut", durationSec: 0 },
        subtitlePath: (await exists(subtitlePath)) ? subtitlePath : undefined,
        subtitleFormat,
        burnSubtitles: config.render.burnSubtitles,
        outputPath: outputMp4,
      },
    );
    executable = built.executable;
    ffmpegArgs = built.args;
  }

  const shellCommand = [executable, ...ffmpegArgs].map(quoteShellArg).join(" \\\n  ");
  await mkdir(dirname(scriptPath), { recursive: true });
  await writeFile(
    scriptPath,
    `#!/usr/bin/env bash\nset -euo pipefail\n\n${shellCommand}\n`,
    "utf-8",
  );
  await chmod(scriptPath, 0o755);

  console.log("=== Uji Render 1 Adegan Pertama ===");
  console.log(`Adegan      : ${sceneId} (${durationSec.toFixed(2)}s)`);
  console.log(`Mode        : ${modeLabel}`);
  console.log(`Subtitle    : ${subtitlePath}`);
  console.log(`Skrip FFmpeg: ${scriptPath}`);
  console.log(`Target MP4  : ${outputMp4}`);

  if (!execute) {
    console.log("");
    console.log("Mode dry-run: tambahkan --execute untuk menjalankan FFmpeg.");
    console.log("Gunakan --synthetic --execute jika aset mp4/wav asli belum tersedia.");
    return;
  }

  if (!synthetic) {
    const missing = [];
    if (!(await exists(visualPath))) missing.push(visualPath);
    if (!(await exists(audioPath))) missing.push(audioPath);
    if (missing.length > 0) {
      throw new Error(
        `Aset asli belum tersedia: ${missing.join(", ")}. Gunakan --synthetic untuk uji render placeholder atau sediakan aset tersebut.`,
      );
    }
  }

  const checkBin = spawnSync(executable, ["-version"], { stdio: "ignore" });
  if (checkBin.error || checkBin.status !== 0) {
    throw new Error(
      `Binary '${executable}' tidak ditemukan di PATH. Pasang FFmpeg atau atur FFMPEG_BIN di .env.`,
    );
  }

  const run = spawnSync(executable, ffmpegArgs, { stdio: "inherit" });
  if (run.status !== 0) {
    process.exitCode = run.status ?? 1;
    return;
  }
  console.log(`Selesai: ${outputMp4}`);
}

main().catch((error) => {
  console.error(`[ERROR] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
