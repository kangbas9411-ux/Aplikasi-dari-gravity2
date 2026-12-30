import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  loadAppConfig,
  loadStoryInput,
  loadStylePreset,
  readRuntimeEnv,
} from "../src/config/index.js";
import { runShortsPipeline } from "../src/pipeline/index.js";
import { validateVideoProject } from "../src/schema/index.js";

test("mock pipeline generates storyboard, subtitles, review manifest, attribution report, and FFmpeg script", async () => {
  const tempOut = await mkdtemp(join(tmpdir(), "kisah-shorts-test-"));
  try {
    const [config, preset, story] = await Promise.all([
      loadAppConfig("config/default.config.json"),
      loadStylePreset("config/presets/kisahasalmula.json"),
      loadStoryInput("config/story-example.json"),
    ]);

    const summary = await runShortsPipeline({
      story,
      preset,
      config,
      env: readRuntimeEnv({}),
      outputDir: tempOut,
      mode: "mock",
    });

    assert.equal(summary.mode, "mock");
    assert.equal(summary.ffmpegExecuted, false);
    assert.equal(summary.totalScenes, story.beats?.length);

    const storyboardRaw = JSON.parse(await readFile(summary.storyboardPath, "utf-8"));
    const storyboard = validateVideoProject(storyboardRaw);
    assert.equal(storyboard.aspect_ratio, "9:16");

    const subtitleContent = await readFile(summary.timelineSubtitlePath, "utf-8");
    assert.match(subtitleContent, /\[Script Info\]/);
    assert.match(subtitleContent, /PlayResX: 1080/);
    assert.match(subtitleContent, /PlayResY: 1920/);

    const reviewManifest = JSON.parse(
      await readFile(summary.reviewManifestPath, "utf-8"),
    ) as { scenes: unknown[]; require_manual_approval: boolean };
    assert.equal(reviewManifest.require_manual_approval, true);
    assert.equal(reviewManifest.scenes.length, summary.totalScenes);

    const renderScript = await readFile(summary.ffmpegScriptPath, "utf-8");
    assert.match(renderScript, /ffmpeg/);
    assert.match(renderScript, /loudnorm=/);
  } finally {
    await rm(tempOut, { recursive: true, force: true });
  }
});
