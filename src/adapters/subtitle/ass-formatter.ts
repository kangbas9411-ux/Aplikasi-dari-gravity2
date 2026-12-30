import type { SubtitleCue, SubtitleStyleConfig } from "./subtitle.contract.js";
import { wrapCaptionText } from "./srt-formatter.js";

export function formatAssTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const totalCs = Math.round(safe * 100);
  const hrs = Math.floor(totalCs / 360_000);
  const mins = Math.floor((totalCs % 360_000) / 6000);
  const secs = Math.floor((totalCs % 6000) / 100);
  const cs = totalCs % 100;

  return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function escapeAssText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
}

export function formatAssDocument(
  cues: SubtitleCue[],
  style: SubtitleStyleConfig,
): string {
  const header = [
    "[Script Info]",
    "Title: Kisah Shorts Subtitles",
    "ScriptType: v4.00+",
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    `PlayResX: ${style.videoWidth}`,
    `PlayResY: ${style.videoHeight}`,
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: ShortsDefault,${style.fontName},${style.fontSize},${style.primaryColor},&H0000FFFF,${style.outlineColor},&H80000000,1,0,0,0,100,100,0,0,1,5,2,2,72,72,${style.marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  const events = cues.map((cue) => {
    const wrapped = wrapCaptionText(cue.text, style.maxCharsPerLine)
      .map(escapeAssText)
      .join("\\N");
    return `Dialogue: 0,${formatAssTimestamp(cue.startSec)},${formatAssTimestamp(cue.endSec)},ShortsDefault,,0,0,0,,${wrapped}`;
  });

  return [...header, ...events, ""].join("\n");
}
