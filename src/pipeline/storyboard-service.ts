import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildVideoProjectFromStory } from "../prompts/index.js";
import {
  type AssetSourceType,
  type StoryInput,
  type StylePreset,
  type VideoProject,
  validateVideoProject,
} from "../schema/index.js";

export function createStoryboard(
  story: StoryInput,
  preset: StylePreset,
  options: { assetMode?: AssetSourceType; projectId?: string } = {},
): VideoProject {
  return buildVideoProjectFromStory(story, preset, {
    assetMode: options.assetMode,
    projectId: options.projectId,
  });
}

export async function writeStoryboardFile(
  outputDir: string,
  project: VideoProject,
  fileName = "storyboard.json",
): Promise<string> {
  const validated = validateVideoProject(project);
  await mkdir(outputDir, { recursive: true });
  const filePath = join(outputDir, fileName);
  await writeFile(filePath, JSON.stringify(validated, null, 2), "utf-8");
  return filePath;
}
