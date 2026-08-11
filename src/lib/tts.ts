export type TTSSettings = {
  rate: number;
  pitch: number;
  voiceURI: string | null;
  /** BCP-47 language tag, e.g. "en-GB". null = device default. */
  lang?: string | null;
};

export const defaultTTS: TTSSettings = { rate: 0.95, pitch: 1.05, voiceURI: null, lang: null };

export function getVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices();
}

export function speak(text: string, settings: TTSSettings = defaultTTS) {
  if (typeof window === "undefined" || !window.speechSynthesis || !text.trim()) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = settings.rate;
  utter.pitch = settings.pitch;
  if (settings.lang) utter.lang = settings.lang;
  const voices = getVoices();
  const v = settings.voiceURI ? voices.find((x) => x.voiceURI === settings.voiceURI) : null;
  if (v) utter.voice = v;
  window.speechSynthesis.speak(utter);
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

/** Languages offered for per-child voice presets. */
export const SPEECH_LANGS: { id: string; name: string }[] = [
  { id: "", name: "Device default" },
  { id: "en-US", name: "English (US)" },
  { id: "en-GB", name: "English (UK)" },
  { id: "en-IN", name: "English (India)" },
  { id: "hi-IN", name: "हिन्दी" },
  { id: "es-ES", name: "Español" },
  { id: "fr-FR", name: "Français" },
  { id: "de-DE", name: "Deutsch" },
  { id: "ar-SA", name: "العربية" },
  { id: "pt-BR", name: "Português (BR)" },
  { id: "zh-CN", name: "中文" },
];

/** Named tone presets — a quick starting point for rate/pitch. */
export const VOICE_TONES: { id: string; name: string; hint: string; rate: number; pitch: number }[] =
  [
    { id: "calm", name: "Calm", hint: "Slow and even", rate: 0.8, pitch: 0.95 },
    { id: "friendly", name: "Friendly", hint: "Warm, slightly bright", rate: 0.95, pitch: 1.05 },
    { id: "bright", name: "Bright", hint: "Higher, playful", rate: 1, pitch: 1.3 },
    { id: "deep", name: "Deep", hint: "Lower, grown-up", rate: 0.9, pitch: 0.75 },
    { id: "quick", name: "Quick", hint: "Faster for fluent users", rate: 1.25, pitch: 1 },
  ];
