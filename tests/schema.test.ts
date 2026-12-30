import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { validateVideoProject } from "../src/schema/index.js";

test("validateVideoProject accepts valid 9:16 video project", () => {
  const project = validateVideoProject({
    title: "Kisah Melon Raksasa",
    aspect_ratio: "9:16",
    scenes: [
      {
        scene_id: "scene_01_hook",
        narration: "Pemuda ini memotong buah mudanya sendiri.",
        visual_prompt:
          "Vertical 9:16 stylized 3D farmer pruning small green melons in warm morning light.",
        camera_motion: "push_in",
        duration_sec: 5.2,
        subtitle_text: "Pemuda ini memotong buah mudanya sendiri.",
        asset_ref: {
          asset_id: "asset_01",
          source_type: "image_to_video",
          uri: "planned://demo/scene_01_hook",
          status: "planned",
        },
      },
    ],
  });

  assert.equal(project.aspect_ratio, "9:16");
  assert.equal(project.scenes.length, 1);
  assert.equal(project.scenes[0]?.scene_id, "scene_01_hook");
});

test("validateVideoProject rejects non 9:16 aspect ratio", () => {
  assert.throws(() => {
    validateVideoProject({
      title: "Video Salah Rasio",
      aspect_ratio: "16:9",
      scenes: [
        {
          scene_id: "scene_01",
          narration: "Uji.",
          visual_prompt: "Prompt cukup panjang untuk validasi.",
          camera_motion: "push_in",
          duration_sec: 4,
          subtitle_text: "Uji.",
          asset_ref: {
            asset_id: "a1",
            source_type: "placeholder_mock",
            uri: "mock://a1",
            status: "mocked",
          },
        },
      ],
    });
  }, /aspect_ratio/);
});

test("validateVideoProject rejects invalid scene_id and missing asset_ref", () => {
  assert.throws(() => {
    validateVideoProject({
      title: "Video Invalid Scene",
      aspect_ratio: "9:16",
      scenes: [
        {
          scene_id: "INVALID ID!",
          narration: "Uji.",
          visual_prompt: "Prompt cukup panjang untuk validasi.",
          camera_motion: "push_in",
          duration_sec: 4,
          subtitle_text: "Uji.",
        },
      ],
    });
  }, /Validasi VideoProject gagal/);
});

test("JSON Schema file declares exact required fields", async () => {
  const raw = await readFile("src/schema/video-project.schema.json", "utf-8");
  const schema = JSON.parse(raw) as {
    required: string[];
    properties: { aspect_ratio: { const: string } };
    $defs: { Scene: { required: string[] } };
  };

  assert.deepEqual(schema.required, ["title", "aspect_ratio", "scenes"]);
  assert.equal(schema.properties.aspect_ratio.const, "9:16");
  assert.deepEqual(schema.$defs.Scene.required, [
    "scene_id",
    "narration",
    "visual_prompt",
    "camera_motion",
    "duration_sec",
    "subtitle_text",
    "asset_ref",
  ]);
});
