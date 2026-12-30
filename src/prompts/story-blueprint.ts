import type {
  CameraMotion,
  ConsistencyAnchors,
  StoryBeatInput,
  StoryInput,
  StylePreset,
} from "../schema/index.js";

export interface ResolvedBeat {
  beat: string;
  narration: string;
  action_description: string;
  camera_motion: CameraMotion;
  duration_sec: number;
  shot_type: string;
  emotion: string;
  subtitle_text: string;
}

const DEFAULT_CAMERA_BY_BEAT: Record<string, CameraMotion> = {
  hook: "push_in",
  skepticism: "pan_right",
  setup: "tilt_up",
  action: "orbit_left",
  escalation: "dolly_out",
  payoff: "static_breathing",
};

const DEFAULT_SHOT_BY_BEAT: Record<string, string> = {
  hook: "close_up",
  skepticism: "medium_two_shot",
  setup: "macro_insert",
  action: "medium_close_up",
  escalation: "hero_shot",
  payoff: "medium_close_up",
};

const DEFAULT_EMOTION_BY_BEAT: Record<string, string> = {
  hook: "curious tension",
  skepticism: "amused disbelief",
  setup: "focused explanation",
  action: "calm determination",
  escalation: "building anticipation",
  payoff: "warm amazement",
};

function estimateDurationSec(text: string, fallback = 5.5): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return fallback;
  const estimated = Math.max(3.5, Math.min(10, Math.round((words / 2.45 + 0.6) * 2) / 2));
  return estimated;
}

function buildFallbackBeats(
  story: StoryInput,
  anchors: ConsistencyAnchors,
  preset: StylePreset,
): StoryBeatInput[] {
  const protagonist = anchors.characters[0]?.name ?? "Tokoh utama";
  const supporting = anchors.characters[1]?.name;
  const cleanTopic = story.topic.trim().replace(/\.$/, "");
  const avgDuration =
    preset.pacing.target_total_duration_sec / Math.max(1, preset.narrative_arc.length);

  return preset.narrative_arc.map((beatName, idx) => {
    switch (beatName) {
      case "hook":
        return {
          beat: beatName,
          narration: `${protagonist} melakukan hal yang tampak tak masuk akal: ${cleanTopic}.`,
          action_description: `${protagonist} starts the surprising action described in the topic with intense focus, holding the key subject clearly in frame.`,
          camera_motion: "push_in",
          duration_sec: Math.round(avgDuration * 10) / 10,
          shot_type: "close_up",
          emotion: "curious tension",
        };
      case "setup":
        return {
          beat: beatName,
          narration: `Sekilas keputusan ini terlihat berisiko, apalagi bagi orang-orang di sekitarnya.`,
          action_description: `${protagonist} works calmly inside the village setting while the main visual clue sits in sharp foreground focus.`,
          camera_motion: "pan_right",
          duration_sec: Math.round(avgDuration * 10) / 10,
          shot_type: "medium_shot",
          emotion: "calm concentration",
        };
      case "skepticism":
        return {
          beat: beatName,
          narration: supporting
            ? `${supporting} sampai geleng-geleng kepala karena mengira usaha ini akan gagal total.`
            : `Orang sekitar sempat meragukan langkah itu dan menganggap semuanya bakal sia-sia.`,
          action_description: supporting
            ? `${supporting} watches ${protagonist} with raised eyebrows and a skeptical hand gesture from across the path.`
            : `${protagonist} glances calmly toward the side while continuing the task despite doubtful onlookers in the soft background.`,
          camera_motion: "pan_left",
          duration_sec: Math.round(avgDuration * 10) / 10,
          shot_type: "medium_two_shot",
          emotion: "skeptical disbelief",
        };
      case "escalation":
        return {
          beat: beatName,
          narration: `Namun sedikit demi sedikit, alasan sebenarnya di balik langkah itu mulai terlihat.`,
          action_description: `Tight visual reveal showing the key cause-and-effect detail glowing gently under warm morning rim light.`,
          camera_motion: "tilt_up",
          duration_sec: Math.round(avgDuration * 10) / 10,
          shot_type: "macro_insert",
          emotion: "discovery wonder",
        };
      case "action":
        return {
          beat: beatName,
          narration: `${protagonist} tetap konsisten menjaga prosesnya sampai waktu pembuktian tiba.`,
          action_description: `${protagonist} carefully tends the main subject with steady hands as sunlight filters through the background.`,
          camera_motion: "orbit_left",
          duration_sec: Math.round(avgDuration * 10) / 10,
          shot_type: "medium_close_up",
          emotion: "gentle determination",
        };
      case "payoff":
        return {
          beat: beatName,
          narration: `Hasil akhirnya jauh melampaui dugaan semua orang—dan justru menjadi rahasia kesuksesan berikutnya.`,
          action_description: supporting
            ? `${protagonist} reveals the impressive final outcome while ${supporting} reacts in amazed silence.`
            : `${protagonist} proudly reveals the impressive final outcome smiling warmly into the camera.`,
          camera_motion: "dolly_out",
          duration_sec: Math.round((avgDuration + 1) * 10) / 10,
          shot_type: "hero_shot",
          emotion: "joyful triumph",
        };
      default:
        return {
          beat: beatName || `beat_${idx + 1}`,
          narration: `${protagonist} melanjutkan kisah: ${cleanTopic}.`,
          action_description: `${protagonist} acts out beat ${idx + 1} clearly in the center vertical safe zone.`,
          camera_motion: "static_breathing",
          duration_sec: Math.round(avgDuration * 10) / 10,
          shot_type: "medium_shot",
          emotion: "engaged storytelling",
        };
    }
  });
}

export function resolveStoryBeats(
  story: StoryInput,
  anchors: ConsistencyAnchors,
  preset: StylePreset,
): ResolvedBeat[] {
  const sourceBeats =
    story.beats && story.beats.length > 0
      ? story.beats
      : buildFallbackBeats(story, anchors, preset);

  return sourceBeats.map((beat) => {
    const narration = beat.narration.trim();
    return {
      beat: beat.beat,
      narration,
      action_description: beat.action_description.trim(),
      camera_motion: beat.camera_motion ?? DEFAULT_CAMERA_BY_BEAT[beat.beat] ?? "push_in",
      duration_sec: beat.duration_sec ?? estimateDurationSec(narration),
      shot_type: beat.shot_type ?? DEFAULT_SHOT_BY_BEAT[beat.beat] ?? "medium_shot",
      emotion: beat.emotion ?? DEFAULT_EMOTION_BY_BEAT[beat.beat] ?? "neutral storytelling",
      subtitle_text: (beat.subtitle_text ?? narration).trim(),
    };
  });
}
