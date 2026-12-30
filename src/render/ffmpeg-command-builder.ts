import { buildFilterComplex } from "./ffmpeg-filters.js";
import type {
  BuiltFfmpegCommand,
  CompositorOptions,
  CompositorSceneInput,
} from "./ffmpeg-types.js";

function quoteShellArg(arg: string): string {
  if (/^[a-zA-Z0-9_./:=,-]+$/.test(arg)) {
    return arg;
  }
  return `'${arg.replace(/'/g, `'\\''`)}'`;
}

export function buildFfmpegCommand(
  scenes: CompositorSceneInput[],
  options: CompositorOptions,
): BuiltFfmpegCommand {
  if (scenes.length === 0) {
    throw new Error("Tidak bisa membangun perintah FFmpeg tanpa daftar adegan.");
  }

  const executable = options.ffmpegBin || "ffmpeg";
  const args: string[] = [];

  for (const scene of scenes) {
    if (scene.mediaKind === "image") {
      args.push("-loop", "1", "-t", scene.durationSec.toFixed(3));
    }
    args.push("-i", scene.visualPath);
    args.push("-i", scene.audioPath);
  }

  const {
    filterComplex,
    videoOutputLabel,
    audioOutputLabel,
    effectiveTransitionSec,
    estimatedTotalDurationSec,
  } = buildFilterComplex(scenes, options);

  args.push(
    "-filter_complex",
    filterComplex,
    "-map",
    `[${videoOutputLabel}]`,
    "-map",
    `[${audioOutputLabel}]`,
    "-c:v",
    options.videoCodec,
    "-pix_fmt",
    options.pixelFormat,
    "-crf",
    String(options.crf),
    "-preset",
    options.preset,
    "-r",
    String(options.fps),
    "-c:a",
    options.audioCodec,
    "-b:a",
    options.audioBitrate,
    "-ar",
    String(options.audioSampleRate),
    "-movflags",
    "+faststart",
    "-y",
    options.outputPath,
  );

  const shellCommand = [executable, ...args].map(quoteShellArg).join(" \\\n  ");

  return {
    executable,
    args,
    filterComplex,
    shellCommand,
    estimatedTotalDurationSec,
    effectiveTransitionSec,
  };
}
