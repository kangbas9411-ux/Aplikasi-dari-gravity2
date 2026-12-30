import assert from "node:assert/strict";
import { test } from "node:test";
import { loadStylePreset } from "../src/config/index.js";
import { buildVideoProjectFromStory } from "../src/prompts/index.js";

test("prompt builder locks character and setting anchors across every scene", async () => {
  const preset = await loadStylePreset("config/presets/kisahasalmula.json");
  const project = buildVideoProjectFromStory(
    {
      title: "Asal Mula Sambung Pucuk Tomat",
      topic:
        "seorang petani muda menyambung pucuk tomat ke batang bawah terung agar lebih tahan penyakit",
      language: "id",
    },
    preset,
    { assetMode: "image_to_video" },
  );

  assert.equal(project.aspect_ratio, "9:16");
  assert.equal(project.scenes.length, preset.narrative_arc.length);

  for (const scene of project.scenes) {
    assert.match(scene.visual_prompt, /Character lock:/);
    assert.match(scene.visual_prompt, /Setting lock:/);
    assert.match(scene.visual_prompt, /Palette lock:/);
    assert.match(scene.visual_prompt, /Lighting lock:/);
    assert.match(scene.visual_prompt, /slate-blue shirt/);
    assert.match(scene.visual_prompt, /Vertical 9:16/);
    assert.equal(scene.review_status, "pending_review");
  }
});

test("prompt builder respects supporting character anchor when mentioned", async () => {
  const preset = await loadStylePreset("config/presets/kisahasalmula.json");
  const project = buildVideoProjectFromStory(
    {
      title: "Uji Reaksi Tetangga",
      topic: "petani memangkas buah muda di kebun desa",
      language: "id",
      beats: [
        {
          beat: "skepticism",
          narration: "Pak Raka langsung tertawa melihat Bima memotong buah mudanya.",
          action_description: "Pak Raka laughs beside Bima near the bamboo trellis.",
        },
      ],
    },
    preset,
  );

  const prompt = project.scenes[0]?.visual_prompt ?? "";
  assert.match(prompt, /Bima/);
  assert.match(prompt, /Pak Raka/);
});
