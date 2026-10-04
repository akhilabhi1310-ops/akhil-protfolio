import { defaultTTS, type TTSSettings } from "./tts";
import type { VoicePreset } from "./aac-store";
import { decryptBackup, encryptBackup, isEnvelope } from "./crypto-backup";

export type VoicePack = {
  kind: "voicebridge-voice-pack";
  v: 1;
  exportedAt: string;
  presets: { name: string; settings: TTSSettings }[];
};

export type PackPreset = { name: string; settings: TTSSettings };

export function buildVoicePack(presets: VoicePreset[]): VoicePack {
  return {
    kind: "voicebridge-voice-pack",
    v: 1,
    exportedAt: new Date().toISOString(),
    presets: presets.map((p) => ({ name: p.name, settings: p.settings })),
  };
}

/** Parse a voice pack file, tolerating a bare array of presets. */
export function parseVoicePack(text: string): PackPreset[] {
  const parsed = JSON.parse(text) as VoicePack | PackPreset[];
  const list = Array.isArray(parsed) ? parsed : parsed?.presets;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error("That file is not a TALKI-LEARN voice pack.");
  }
  return list
    .filter((p) => p && typeof p.name === "string")
    .map((p) => ({ name: p.name, settings: { ...defaultTTS, ...(p.settings ?? {}) } }));
}

/** Lock a voice pack with a passphrase (same AES-256-GCM envelope as backups). */
export async function encryptVoicePack(
  presets: VoicePreset[],
  passphrase: string,
): Promise<string> {
  return encryptBackup(JSON.stringify(buildVoicePack(presets), null, 2), passphrase);
}

/** Read a pack file, decrypting first when it is a locked file. */
export async function readVoicePackFile(text: string, passphrase: string): Promise<PackPreset[]> {
  if (isEnvelope(text)) {
    if (!passphrase) throw new Error("This pack is locked. Enter its passphrase first.");
    return parseVoicePack(await decryptBackup(text, passphrase));
  }
  return parseVoicePack(text);
}

export function isLockedPack(text: string): boolean {
  return isEnvelope(text);
}

export type PresetDiffRow = {
  name: string;
  status: "new" | "changed" | "same";
  incoming: TTSSettings;
  existing?: TTSSettings;
  changes: string[];
};

function fmtLang(s: TTSSettings) {
  return s.lang || "device default";
}

/** Compare an incoming pack against the presets already saved on this device. */
export function diffVoicePack(incoming: PackPreset[], existing: VoicePreset[]): PresetDiffRow[] {
  return incoming.map((p) => {
    const match = existing.find((e) => e.name.toLowerCase() === p.name.toLowerCase());
    if (!match) return { name: p.name, status: "new" as const, incoming: p.settings, changes: [] };
    const changes: string[] = [];
    if (match.settings.rate !== p.settings.rate)
      changes.push(`speed ${match.settings.rate.toFixed(2)} → ${p.settings.rate.toFixed(2)}`);
    if (match.settings.pitch !== p.settings.pitch)
      changes.push(`tone ${match.settings.pitch.toFixed(2)} → ${p.settings.pitch.toFixed(2)}`);
    if ((match.settings.lang ?? null) !== (p.settings.lang ?? null))
      changes.push(`language ${fmtLang(match.settings)} → ${fmtLang(p.settings)}`);
    if ((match.settings.voiceURI ?? null) !== (p.settings.voiceURI ?? null))
      changes.push("device voice changed");
    return {
      name: p.name,
      status: changes.length ? ("changed" as const) : ("same" as const),
      incoming: p.settings,
      existing: match.settings,
      changes,
    };
  });
}
