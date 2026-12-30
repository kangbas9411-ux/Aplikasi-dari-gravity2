import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  type AppConfig,
  type StoryInput,
  type StylePreset,
  validateAppConfig,
  validateStoryInput,
  validateStylePreset,
} from "../schema/index.js";

async function readJsonFile(filePath: string): Promise<unknown> {
  const raw = await readFile(resolve(filePath), "utf-8");
  return JSON.parse(raw) as unknown;
}

export async function loadAppConfig(filePath = "config/default.config.json"): Promise<AppConfig> {
  return validateAppConfig(await readJsonFile(filePath));
}

export async function loadStylePreset(
  filePath = "config/presets/kisahasalmula.json",
): Promise<StylePreset> {
  return validateStylePreset(await readJsonFile(filePath));
}

export async function loadStoryInput(filePath: string): Promise<StoryInput> {
  return validateStoryInput(await readJsonFile(filePath));
}
