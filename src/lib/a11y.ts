import type { TTSSettings } from "./tts";
export type A11ySettings = {
  highContrast: boolean; // low-vision high contrast palette
  bigText: boolean; // larger labels
  simplifiedLabels: boolean; // one short word per card
  reduceMotion: boolean;
  hideEmergency: boolean;
};

export const defaultA11y: A11ySettings = {
  highContrast: false,
  bigText: false,
  simplifiedLabels: false,
  reduceMotion: false,
  hideEmergency: false,
};

export type ChildProfile = {
  id: string;
  name: string;
  emoji: string;
  a11y: A11ySettings;
  /** Per-child voice preset. null = use the shared board voice. */
  voice?: TTSSettings | null;
  /** Board template assigned to this child. null = the shared board. */
  templateId?: string | null;
  /** Template folder assigned to this child (all templates in it, merged). */
  templateFolder?: string | null;
};

export const defaultChildren: ChildProfile[] = [
  { id: "child-1", name: "My child", emoji: "🧒", a11y: { ...defaultA11y }, voice: null, templateId: null, templateFolder: null },
];

const STOP_WORDS = new Set(["i", "am", "a", "the", "my", "me", "is", "it", "to", "please"]);

/** Reduce a phrase to a single short word for beginning communicators. */
export function simplifyLabel(label: string): string {
  const words = label
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .filter((w) => !STOP_WORDS.has(w));
  return (words[0] ?? label).slice(0, 12);
}

export const A11Y_LABELS: { key: keyof A11ySettings; title: string; blurb: string }[] = [
  {
    key: "highContrast",
    title: "Low-vision high contrast",
    blurb: "Black background, bold yellow/white text and thick tile outlines.",
  },
  {
    key: "bigText",
    title: "Extra large labels",
    blurb: "Bigger symbols and text for easier targeting.",
  },
  {
    key: "simplifiedLabels",
    title: "Simplified labels",
    blurb: "Shows one short core word instead of a full phrase.",
  },
  {
    key: "reduceMotion",
    title: "Reduce motion",
    blurb: "Turns off tile scaling and hover animations.",
  },
  {
    key: "hideEmergency",
    title: "Hide emergency tile",
    blurb: "Removes the red emergency tile from the home screen.",
  },
];
