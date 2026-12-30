import type { SubtitleFormat } from "../adapters/index.js";
import type { AssetSourceType } from "../schema/index.js";

export interface CliArgs {
  input: string;
  preset: string;
  config: string;
  out: string;
  mode: "mock" | "live";
  subtitleFormat?: SubtitleFormat;
  assetMode?: AssetSourceType;
  executeFfmpeg: boolean;
  help: boolean;
}

export function parseCliArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    input: "config/story-example.json",
    preset: "config/presets/kisahasalmula.json",
    config: "config/default.config.json",
    out: "output/demo-short",
    mode: "mock",
    executeFfmpeg: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token) continue;

    if (token === "--help" || token === "-h") {
      args.help = true;
      continue;
    }
    if (token === "--execute-ffmpeg") {
      args.executeFfmpeg = true;
      continue;
    }

    const next = argv[i + 1];
    switch (token) {
      case "--input":
      case "-i":
        if (!next) throw new Error("Flag --input membutuhkan path file JSON.");
        args.input = next;
        i += 1;
        break;
      case "--preset":
        if (!next) throw new Error("Flag --preset membutuhkan path file JSON.");
        args.preset = next;
        i += 1;
        break;
      case "--config":
        if (!next) throw new Error("Flag --config membutuhkan path file JSON.");
        args.config = next;
        i += 1;
        break;
      case "--out":
      case "-o":
        if (!next) throw new Error("Flag --out membutuhkan path direktori output.");
        args.out = next;
        i += 1;
        break;
      case "--mode":
        if (next !== "mock" && next !== "live") {
          throw new Error("Flag --mode hanya mendukung 'mock' atau 'live'.");
        }
        args.mode = next;
        i += 1;
        break;
      case "--subtitle-format":
        if (next !== "srt" && next !== "ass") {
          throw new Error("Flag --subtitle-format hanya mendukung 'srt' atau 'ass'.");
        }
        args.subtitleFormat = next;
        i += 1;
        break;
      case "--asset-mode":
        if (
          next !== "image_to_video" &&
          next !== "curated_3d" &&
          next !== "curated_2d" &&
          next !== "placeholder_mock"
        ) {
          throw new Error(
            "Flag --asset-mode hanya mendukung 'image_to_video', 'curated_3d', 'curated_2d', atau 'placeholder_mock'.",
          );
        }
        args.assetMode = next;
        i += 1;
        break;
      default:
        throw new Error(`Argumen tidak dikenal: ${token}`);
    }
  }

  return args;
}

export function formatCliHelp(): string {
  return [
    "Kisah Shorts Generator CLI (9:16 Vertical Narrative)",
    "",
    "Penggunaan:",
    "  node dist/cli/index.js [opsi]",
    "",
    "Opsi:",
    "  -i, --input <file>            Path JSON cerita (default: config/story-example.json)",
    "  --preset <file>               Path preset gaya (default: config/presets/kisahasalmula.json)",
    "  --config <file>               Path konfigurasi (default: config/default.config.json)",
    "  -o, --out <dir>               Direktori output (default: output/demo-short)",
    "  --mode <mock|live>            Mode eksekusi (default: mock)",
    "  --subtitle-format <ass|srt>   Format subtitle (default dari config)",
    "  --asset-mode <mode>           image_to_video | curated_3d | curated_2d | placeholder_mock",
    "  --execute-ffmpeg              Jalankan FFmpeg sungguhan (hanya aktif saat --mode live)",
    "  -h, --help                    Tampilkan bantuan ini",
  ].join("\n");
}
