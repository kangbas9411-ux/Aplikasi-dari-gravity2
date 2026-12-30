import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFfmpegCommand } from "../src/render/index.js";

const sampleScenes = [
  {
    sceneId: "scene_01",
    visualPath: "output/visuals/scene_01.mp4",
    mediaKind: "video" as const,
    audioPath: "output/audio/scene_01.wav",
    durationSec: 5.0,
  },
  {
    sceneId: "scene_02",
    visualPath: "output/visuals/scene_02.png",
    mediaKind: "image" as const,
    audioPath: "output/audio/scene_02.wav",
    durationSec: 4.5,
  },
];

test("FFmpeg command builder creates 9:16 filtergraph with xfade, acrossfade, loudnorm, and ASS burn-in", () => {
  const cmd = buildFfmpegCommand(sampleScenes, {
    width: 1080,
    height: 1920,
    fps: 30,
    videoCodec: "libx264",
    pixelFormat: "yuv420p",
    crf: 20,
    preset: "medium",
    audioCodec: "aac",
    audioBitrate: "192k",
    audioSampleRate: 48000,
    targetLufs: -14,
    truePeakDb: -1.5,
    lra: 11,
    transition: { type: "fade", durationSec: 0.25 },
    subtitlePath: "output/subtitles/timeline.ass",
    subtitleFormat: "ass",
    burnSubtitles: true,
    outputPath: "output/final_short_9x16.mp4",
  });

  assert.equal(cmd.executable, "ffmpeg");
  assert.ok(cmd.args.includes("-loop"));
  assert.match(cmd.filterComplex, /scale=1080:1920/);
  assert.match(cmd.filterComplex, /xfade=transition=fade:duration=0\.250:offset=4\.750/);
  assert.match(cmd.filterComplex, /acrossfade=d=0\.250/);
  assert.match(cmd.filterComplex, /loudnorm=I=-14:TP=-1\.5:LRA=11/);
  assert.match(cmd.filterComplex, /ass='output\/subtitles\/timeline\.ass'/);
  assert.equal(cmd.estimatedTotalDurationSec, 9.25);
});

test("FFmpeg command builder supports hard cut concat mode", () => {
  const cmd = buildFfmpegCommand(sampleScenes, {
    width: 1080,
    height: 1920,
    fps: 30,
    videoCodec: "libx264",
    pixelFormat: "yuv420p",
    crf: 20,
    preset: "medium",
    audioCodec: "aac",
    audioBitrate: "192k",
    audioSampleRate: 48000,
    targetLufs: -14,
    truePeakDb: -1.5,
    lra: 11,
    transition: { type: "cut", durationSec: 0 },
    burnSubtitles: false,
    outputPath: "output/final_cut.mp4",
  });

  assert.match(cmd.filterComplex, /concat=n=2:v=1:a=0\[vjoined\]/);
  assert.match(cmd.filterComplex, /concat=n=2:v=0:a=1\[ajoined\]/);
  assert.equal(cmd.estimatedTotalDurationSec, 9.5);
});
