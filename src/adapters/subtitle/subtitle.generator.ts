import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { formatAssDocument } from "./ass-formatter.js";
import { formatSrtDocument } from "./srt-formatter.js";
import type {
  SceneSubtitleOutput,
  SubtitleCue,
  SubtitleFormat,
  SubtitleGeneratorAdapter,
  SubtitleGeneratorResult,
  SubtitleSceneInput,
  SubtitleStyleConfig,
} from "./subtitle.contract.js";

function splitSentenceIntoChunks(text: string, maxCharsPerCue: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const chunks: string[] = [];
  let buffer = "";

  for (const word of words) {
    if (!buffer) {
      buffer = word;
    } else if (buffer.length + 1 + word.length <= maxCharsPerCue) {
      buffer = `${buffer} ${word}`;
    } else {
      chunks.push(buffer);
      buffer = word;
    }
  }
  if (buffer) {
    if (chunks.length > 0 && buffer.length <= 12) {
      const prev = chunks[chunks.length - 1]!;
      chunks[chunks.length - 1] = `${prev} ${buffer}`;
    } else {
      chunks.push(buffer);
    }
  }
  return chunks;
}

function buildSceneCues(params: {
  sceneId: string;
  text: string;
  startOffsetSec: number;
  durationSec: number;
  maxCharsPerLine: number;
  startIndex: number;
}): SubtitleCue[] {
  // Up to two short lines per Shorts subtitle cue
  const maxCharsPerCue = Math.max(24, params.maxCharsPerLine * 2);
  const chunks = splitSentenceIntoChunks(params.text, maxCharsPerCue);
  if (chunks.length === 0) return [];

  const totalChars = chunks.reduce((sum, c) => sum + c.length, 0) || 1;
  let cursor = params.startOffsetSec;

  return chunks.map((chunk, i) => {
    const share = (chunk.length / totalChars) * params.durationSec;
    const isLast = i === chunks.length - 1;
    const endSec = isLast
      ? params.startOffsetSec + params.durationSec
      : Math.min(params.startOffsetSec + params.durationSec, cursor + share);
    const cue: SubtitleCue = {
      index: params.startIndex + i,
      sceneId: params.sceneId,
      startSec: Math.round(cursor * 1000) / 1000,
      endSec: Math.round(endSec * 1000) / 1000,
      text: chunk,
    };
    cursor = endSec;
    return cue;
  });
}

function renderDocument(
  cues: SubtitleCue[],
  format: SubtitleFormat,
  style: SubtitleStyleConfig,
): string {
  return format === "ass"
    ? formatAssDocument(cues, style)
    : formatSrtDocument(cues, style.maxCharsPerLine);
}

export class DefaultSubtitleGenerator implements SubtitleGeneratorAdapter {
  async generateSubtitles(params: {
    scenes: SubtitleSceneInput[];
    format: SubtitleFormat;
    outputDir: string;
    style: SubtitleStyleConfig;
    transitionOverlapSec?: number;
  }): Promise<SubtitleGeneratorResult> {
    await mkdir(params.outputDir, { recursive: true });
    const overlap = Math.max(0, params.transitionOverlapSec ?? 0);

    const perScene: SceneSubtitleOutput[] = [];
    const timelineCues: SubtitleCue[] = [];
    let timelineCursor = 0;

    for (let i = 0; i < params.scenes.length; i += 1) {
      const scene = params.scenes[i]!;
      const localCues = buildSceneCues({
        sceneId: scene.sceneId,
        text: scene.text,
        startOffsetSec: 0,
        durationSec: scene.durationSec,
        maxCharsPerLine: params.style.maxCharsPerLine,
        startIndex: 1,
      });

      const content = renderDocument(localCues, params.format, params.style);
      const filePath = join(params.outputDir, `${scene.sceneId}.${params.format}`);
      await writeFile(filePath, content, "utf-8");

      perScene.push({
        sceneId: scene.sceneId,
        format: params.format,
        filePath,
        content,
        cues: localCues,
      });

      const effectiveStep =
        i < params.scenes.length - 1
          ? Math.max(0.5, scene.durationSec - overlap)
          : scene.durationSec;

      const globalCues = buildSceneCues({
        sceneId: scene.sceneId,
        text: scene.text,
        startOffsetSec: timelineCursor,
        durationSec: effectiveStep,
        maxCharsPerLine: params.style.maxCharsPerLine,
        startIndex: timelineCues.length + 1,
      });
      timelineCues.push(...globalCues);

      timelineCursor += effectiveStep;
    }

    const timelineContent = renderDocument(timelineCues, params.format, params.style);
    const timelinePath = join(params.outputDir, `timeline.${params.format}`);
    await writeFile(timelinePath, timelineContent, "utf-8");

    return {
      perScene,
      timeline: {
        format: params.format,
        filePath: timelinePath,
        content: timelineContent,
        cues: timelineCues,
      },
    };
  }
}
