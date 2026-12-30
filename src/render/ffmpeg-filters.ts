import type { CompositorOptions, CompositorSceneInput } from "./ffmpeg-types.js";

export function escapeFilterPath(filePath: string): string {
  return filePath
    .replace(/\\/g, "/")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]");
}

export function resolveEffectiveTransitionSec(
  scenes: CompositorSceneInput[],
  requestedType: CompositorOptions["transition"]["type"],
  requestedDurationSec: number,
): number {
  if (scenes.length <= 1 || requestedType === "cut" || requestedDurationSec <= 0) {
    return 0;
  }
  const minSceneDuration = Math.min(...scenes.map((s) => s.durationSec));
  // Guard so transitions never exceed half of the shortest clip
  const maxSafe = Math.max(0, Math.floor((minSceneDuration * 0.45) * 100) / 100);
  return Math.min(requestedDurationSec, maxSafe);
}

export function buildFilterComplex(
  scenes: CompositorSceneInput[],
  options: CompositorOptions,
): {
  filterComplex: string;
  videoOutputLabel: string;
  audioOutputLabel: string;
  effectiveTransitionSec: number;
  estimatedTotalDurationSec: number;
} {
  const filters: string[] = [];
  const effectiveTransitionSec = resolveEffectiveTransitionSec(
    scenes,
    options.transition.type,
    options.transition.durationSec,
  );

  scenes.forEach((scene, i) => {
    const vIdx = i * 2;
    const aIdx = i * 2 + 1;
    const dur = scene.durationSec.toFixed(3);

    filters.push(
      `[${vIdx}:v]scale=${options.width}:${options.height}:force_original_aspect_ratio=increase,crop=${options.width}:${options.height},setsar=1,fps=${options.fps},format=${options.pixelFormat},trim=duration=${dur},setpts=PTS-STARTPTS[v${i}]`,
    );
    filters.push(
      `[${aIdx}:a]aresample=${options.audioSampleRate},aformat=sample_fmts=fltp:channel_layouts=stereo,apad=whole_dur=${dur},atrim=duration=${dur},asetpts=PTS-STARTPTS[a${i}]`,
    );
  });

  let currentVideoLabel = "v0";
  let currentAudioLabel = "a0";
  let cumulativeDuration = scenes[0]?.durationSec ?? 0;

  if (scenes.length > 1) {
    if (effectiveTransitionSec <= 0) {
      const vInputs = scenes.map((_, i) => `[v${i}]`).join("");
      const aInputs = scenes.map((_, i) => `[a${i}]`).join("");
      filters.push(`${vInputs}concat=n=${scenes.length}:v=1:a=0[vjoined]`);
      filters.push(`${aInputs}concat=n=${scenes.length}:v=0:a=1[ajoined]`);
      currentVideoLabel = "vjoined";
      currentAudioLabel = "ajoined";
      cumulativeDuration = scenes.reduce((sum, s) => sum + s.durationSec, 0);
    } else {
      for (let i = 1; i < scenes.length; i += 1) {
        const nextVideo = `vx${i}`;
        const nextAudio = `ax${i}`;
        const offset = Math.max(0, cumulativeDuration - effectiveTransitionSec);
        filters.push(
          `[${currentVideoLabel}][v${i}]xfade=transition=${options.transition.type}:duration=${effectiveTransitionSec.toFixed(3)}:offset=${offset.toFixed(3)}[${nextVideo}]`,
        );
        filters.push(
          `[${currentAudioLabel}][a${i}]acrossfade=d=${effectiveTransitionSec.toFixed(3)}:c1=tri:c2=tri[${nextAudio}]`,
        );
        currentVideoLabel = nextVideo;
        currentAudioLabel = nextAudio;
        cumulativeDuration = offset + scenes[i]!.durationSec;
      }
    }
  }

  let videoOutputLabel = currentVideoLabel;
  if (options.burnSubtitles && options.subtitlePath) {
    const escapedSub = escapeFilterPath(options.subtitlePath);
    const subFormat =
      options.subtitleFormat ??
      (options.subtitlePath.toLowerCase().endsWith(".ass") ? "ass" : "srt");
    const subFilter =
      subFormat === "ass" ? `ass='${escapedSub}'` : `subtitles='${escapedSub}'`;
    filters.push(`[${currentVideoLabel}]${subFilter}[vout]`);
    videoOutputLabel = "vout";
  }

  const audioOutputLabel = "aout";
  filters.push(
    `[${currentAudioLabel}]loudnorm=I=${options.targetLufs}:TP=${options.truePeakDb}:LRA=${options.lra},aresample=${options.audioSampleRate}[${audioOutputLabel}]`,
  );

  return {
    filterComplex: filters.join(";"),
    videoOutputLabel,
    audioOutputLabel,
    effectiveTransitionSec,
    estimatedTotalDurationSec: Math.round(cumulativeDuration * 1000) / 1000,
  };
}
