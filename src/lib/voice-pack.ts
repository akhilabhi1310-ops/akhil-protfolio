import { defaultTTS, type TTSSettings } from "./tts";
import type { VoicePreset } from "./aac-store";

export type VoicePack = {
  kind: "voicebridge-voice-pack";
  v: 1;
  exportedAt: string;
  presets: { name: string; settings: TTSSettings }[];
};

export function buildVoicePack(presets: VoicePreset[]): VoicePack {
  return {
    kind: "voicebridge-voice-pack",
    v: 1,
    exportedAt: new Date().toISOString(),
    presets: presets.map((p) => ({ name: p.name, settings: p.settings })),
  };
}

/** Parse a voice pack file, tolerating a bare array of presets. */
export function parseVoicePack(text: string): { name: string; settings: TTSSettings }[] {
  const parsed = JSON.parse(text) as VoicePack | { name: string; settings: TTSSettings }[];
  const list = Array.isArray(parsed) ? parsed : parsed?.presets;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error("That file is not a VoiceBridge voice pack.");
  }
  return list
    .filter((p) => p && typeof p.name === "string")
    .map((p) => ({ name: p.name, settings: { ...defaultTTS, ...(p.settings ?? {}) } }));
}
