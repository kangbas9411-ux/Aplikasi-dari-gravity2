import type {
  CharacterAnchor,
  ConsistencyAnchors,
  SettingAnchor,
  StoryInput,
  StylePreset,
} from "../schema/index.js";

function mergeCharacter(
  base: CharacterAnchor,
  override?: Partial<CharacterAnchor>,
): CharacterAnchor {
  if (!override) return base;
  return {
    id: override.id ?? base.id,
    name: override.name ?? base.name,
    appearance: override.appearance ?? base.appearance,
    silhouette_tags: override.silhouette_tags ?? base.silhouette_tags,
  };
}

function mergeSetting(
  base: SettingAnchor,
  override?: Partial<SettingAnchor>,
): SettingAnchor {
  if (!override) return base;
  return {
    id: override.id ?? base.id,
    location: override.location ?? base.location,
    architecture_and_props:
      override.architecture_and_props ?? base.architecture_and_props,
    color_palette: override.color_palette ?? base.color_palette,
    lighting: override.lighting ?? base.lighting,
  };
}

export function buildConsistencyAnchors(
  story: StoryInput,
  preset: StylePreset,
): ConsistencyAnchors {
  const characters: CharacterAnchor[] = [
    mergeCharacter(preset.character_defaults, story.character_override),
  ];

  if (preset.supporting_character_defaults) {
    characters.push(
      mergeCharacter(
        preset.supporting_character_defaults,
        story.supporting_character_override,
      ),
    );
  }

  const setting = mergeSetting(preset.setting_defaults, story.setting_override);

  return {
    style_anchor: preset.visual_style_anchor,
    negative_prompt: preset.negative_prompt_anchor,
    characters,
    setting,
  };
}

export function formatCharacterLock(characters: CharacterAnchor[]): string {
  return characters
    .map((character) => {
      const tags =
        character.silhouette_tags.length > 0
          ? ` [silhouette lock: ${character.silhouette_tags.join(", ")}]`
          : "";
      return `${character.name} (${character.appearance})${tags}`;
    })
    .join("; ");
}

export function formatSettingLock(setting: SettingAnchor): string {
  const propsPart = setting.architecture_and_props
    ? `, key props: ${setting.architecture_and_props}`
    : "";
  return `Setting lock: ${setting.location}${propsPart}. Palette lock: ${setting.color_palette}. Lighting lock: ${setting.lighting}`;
}

export function pickRelevantCharacters(
  characters: CharacterAnchor[],
  actionText: string,
): CharacterAnchor[] {
  const lower = actionText.toLowerCase();
  const matched = characters.filter((c) => lower.includes(c.name.toLowerCase()));
  if (matched.length > 0) return matched;
  // Default to the protagonist so continuity remains anchored across every shot
  return characters[0] ? [characters[0]] : [];
}
