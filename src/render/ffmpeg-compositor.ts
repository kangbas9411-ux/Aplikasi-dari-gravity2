import { execFile } from "node:child_process";
import { chmod, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { buildFfmpegCommand } from "./ffmpeg-command-builder.js";
import type {
  BuiltFfmpegCommand,
  CompositorOptions,
  CompositorSceneInput,
} from "./ffmpeg-types.js";

const execFileAsync = promisify(execFile);

export interface ComposeResult {
  executed: boolean;
  outputPath: string;
  commandScriptPath: string;
  commandJsonPath: string;
  command: BuiltFfmpegCommand;
}

export class FfmpegCompositor {
  plan(
    scenes: CompositorSceneInput[],
    options: CompositorOptions,
  ): BuiltFfmpegCommand {
    return buildFfmpegCommand(scenes, options);
  }

  async compose(
    scenes: CompositorSceneInput[],
    options: CompositorOptions,
    settings: { dryRun: boolean; planOutputDir?: string } = { dryRun: true },
  ): Promise<ComposeResult> {
    const command = this.plan(scenes, options);
    const planDir = settings.planOutputDir ?? dirname(options.outputPath);
    await mkdir(planDir, { recursive: true });
    await mkdir(dirname(options.outputPath), { recursive: true });

    const commandJsonPath = join(planDir, "ffmpeg-command.json");
    const commandScriptPath = join(planDir, "render.sh");

    await writeFile(commandJsonPath, JSON.stringify(command, null, 2), "utf-8");
    const scriptBody = `#!/usr/bin/env bash\nset -euo pipefail\n\n${command.shellCommand}\n`;
    await writeFile(commandScriptPath, scriptBody, "utf-8");
    await chmod(commandScriptPath, 0o755);

    if (settings.dryRun) {
      return {
        executed: false,
        outputPath: options.outputPath,
        commandScriptPath,
        commandJsonPath,
        command,
      };
    }

    await execFileAsync(command.executable, command.args, {
      maxBuffer: 20 * 1024 * 1024,
    });

    return {
      executed: true,
      outputPath: options.outputPath,
      commandScriptPath,
      commandJsonPath,
      command,
    };
  }
}
