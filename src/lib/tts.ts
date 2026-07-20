export type TTSSettings = {
  rate: number;
  pitch: number;
  voiceURI: string | null;
};

export const defaultTTS: TTSSettings = { rate: 0.95, pitch: 1.05, voiceURI: null };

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
