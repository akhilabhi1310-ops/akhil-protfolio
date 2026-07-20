import { useCallback, useEffect, useState } from "react";
import type { TTSSettings } from "./tts";
import { defaultTTS } from "./tts";
import type { ThemeId } from "./themes";

export type Density = "cozy" | "regular" | "dense";
export type UILang = "en" | "es" | "fr" | "de" | "hi";

export type Card = {
  id: string;
  label: string;
  emoji: string;
  categoryId: string;
  custom?: boolean;
};

export type Category = {
  id: string;
  name: string;
  emoji: string;
  tone: string; // token class suffix
};

export type QuickPhrase = { id: string; label: string; emoji: string };

export type AACState = {
  categories: Category[];
  cards: Card[];
  quickPhrases: QuickPhrase[];
  favorites: string[];
  usage: Record<string, number>;
  pin: string;
  tts: TTSSettings;
  theme: ThemeId;
  density: Density;
  uiLang: UILang;
  autoSpeak: boolean;
  showLabels: boolean;
  lockedCards: string[]; // card ids that cannot be deleted by child mistakes
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "needs", name: "Needs", emoji: "🙋", tone: "needs" },
  { id: "feelings", name: "Feelings", emoji: "😊", tone: "feelings" },
  { id: "food", name: "Food & Drink", emoji: "🍎", tone: "food" },
  { id: "school", name: "School", emoji: "📚", tone: "school" },
  { id: "play", name: "Play", emoji: "🎨", tone: "play" },
  { id: "people", name: "People", emoji: "👨‍👩‍👧", tone: "people" },
];

const c = (id: string, label: string, emoji: string, categoryId: string): Card => ({
  id,
  label,
  emoji,
  categoryId,
});

export const DEFAULT_CARDS: Card[] = [
  // Needs
  c("n-water", "water", "💧", "needs"),
  c("n-toilet", "toilet", "🚻", "needs"),
  c("n-sleep", "sleep", "😴", "needs"),
  c("n-hug", "hug", "🤗", "needs"),
  c("n-help", "help", "🆘", "needs"),
  c("n-more", "more", "➕", "needs"),
  c("n-stop", "stop", "✋", "needs"),
  c("n-break", "break", "⏸️", "needs"),
  // Feelings
  c("f-happy", "happy", "😊", "feelings"),
  c("f-sad", "sad", "😢", "feelings"),
  c("f-angry", "angry", "😠", "feelings"),
  c("f-scared", "scared", "😨", "feelings"),
  c("f-tired", "tired", "🥱", "feelings"),
  c("f-sick", "sick", "🤒", "feelings"),
  c("f-love", "love", "❤️", "feelings"),
  c("f-calm", "calm", "😌", "feelings"),
  // Food
  c("fd-eat", "eat", "🍽️", "food"),
  c("fd-drink", "drink", "🥤", "food"),
  c("fd-apple", "apple", "🍎", "food"),
  c("fd-banana", "banana", "🍌", "food"),
  c("fd-bread", "bread", "🍞", "food"),
  c("fd-milk", "milk", "🥛", "food"),
  c("fd-cookie", "cookie", "🍪", "food"),
  c("fd-hungry", "hungry", "😋", "food"),
  // School
  c("s-book", "book", "📖", "school"),
  c("s-write", "write", "✏️", "school"),
  c("s-teacher", "teacher", "👩‍🏫", "school"),
  c("s-friend", "friend", "🧑‍🤝‍🧑", "school"),
  c("s-bathroom", "bathroom", "🚽", "school"),
  c("s-done", "finished", "✅", "school"),
  // Play
  c("p-outside", "outside", "🌳", "play"),
  c("p-music", "music", "🎵", "play"),
  c("p-draw", "draw", "🖍️", "play"),
  c("p-ball", "ball", "⚽", "play"),
  c("p-game", "game", "🎮", "play"),
  c("p-tv", "watch tv", "📺", "play"),
  // People
  c("pe-mom", "mom", "👩", "people"),
  c("pe-dad", "dad", "👨", "people"),
  c("pe-me", "me", "🧒", "people"),
  c("pe-you", "you", "👉", "people"),
];

export const DEFAULT_QUICK: QuickPhrase[] = [
  { id: "q-yes", label: "yes", emoji: "👍" },
  { id: "q-no", label: "no", emoji: "👎" },
  { id: "q-help", label: "help me please", emoji: "🆘" },
  { id: "q-thirsty", label: "I am thirsty", emoji: "💧" },
  { id: "q-hungry", label: "I am hungry", emoji: "🍎" },
  { id: "q-thanks", label: "thank you", emoji: "🙏" },
  { id: "q-again", label: "again", emoji: "🔁" },
  { id: "q-done", label: "all done", emoji: "✅" },
];

const STORAGE_KEY = "aac-store-v1";

const initialState: AACState = {
  categories: DEFAULT_CATEGORIES,
  cards: DEFAULT_CARDS,
  quickPhrases: DEFAULT_QUICK,
  favorites: ["n-water", "n-help", "f-happy", "q-yes"],
  usage: {},
  pin: "1234",
  tts: defaultTTS,
  theme: "cream",
  density: "regular",
  uiLang: "en",
  autoSpeak: true,
  showLabels: true,
  lockedCards: [],
};

function load(): AACState {
  if (typeof window === "undefined") return initialState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as Partial<AACState>;
    return { ...initialState, ...parsed };
  } catch {
    return initialState;
  }
}

function save(state: AACState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

// Simple pub/sub so multiple components share the same state.
const listeners = new Set<() => void>();
let current: AACState | null = null;

function getState(): AACState {
  if (current === null) current = load();
  return current;
}

function setState(updater: (s: AACState) => AACState) {
  current = updater(getState());
  save(current);
  listeners.forEach((l) => l());
}

export function useAAC() {
  const [, force] = useState(0);
  useEffect(() => {
    // Hydrate from localStorage on client mount
    current = load();
    force((n) => n + 1);
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  const state = getState();

  const toggleFavorite = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      favorites: s.favorites.includes(id)
        ? s.favorites.filter((x) => x !== id)
        : [...s.favorites, id],
    }));
  }, []);

  const recordUsage = useCallback((id: string) => {
    setState((s) => ({ ...s, usage: { ...s.usage, [id]: (s.usage[id] ?? 0) + 1 } }));
  }, []);

  const addCard = useCallback((card: Omit<Card, "id" | "custom">) => {
    setState((s) => ({
      ...s,
      cards: [...s.cards, { ...card, id: `custom-${Date.now()}`, custom: true }],
    }));
  }, []);

  const updateCard = useCallback((id: string, patch: Partial<Card>) => {
    setState((s) => ({ ...s, cards: s.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  }, []);

  const deleteCard = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      cards: s.cards.filter((c) => c.id !== id),
      favorites: s.favorites.filter((f) => f !== id),
    }));
  }, []);

  const addQuick = useCallback((q: Omit<QuickPhrase, "id">) => {
    setState((s) => ({
      ...s,
      quickPhrases: [...s.quickPhrases, { ...q, id: `custom-q-${Date.now()}` }],
    }));
  }, []);

  const deleteQuick = useCallback((id: string) => {
    setState((s) => ({ ...s, quickPhrases: s.quickPhrases.filter((q) => q.id !== id) }));
  }, []);

  const setPin = useCallback((pin: string) => setState((s) => ({ ...s, pin })), []);

  const setTTS = useCallback(
    (tts: TTSSettings) => setState((s) => ({ ...s, tts })),
    [],
  );

  const resetAll = useCallback(() => {
    setState(() => ({ ...initialState }));
  }, []);

  const clearUsage = useCallback(() => setState((s) => ({ ...s, usage: {} })), []);

  const setTheme = useCallback((theme: ThemeId) => setState((s) => ({ ...s, theme })), []);
  const setDensity = useCallback((density: Density) => setState((s) => ({ ...s, density })), []);
  const setUILang = useCallback((uiLang: UILang) => setState((s) => ({ ...s, uiLang })), []);
  const setAutoSpeak = useCallback(
    (autoSpeak: boolean) => setState((s) => ({ ...s, autoSpeak })),
    [],
  );
  const setShowLabels = useCallback(
    (showLabels: boolean) => setState((s) => ({ ...s, showLabels })),
    [],
  );
  const toggleLock = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      lockedCards: s.lockedCards.includes(id)
        ? s.lockedCards.filter((x) => x !== id)
        : [...s.lockedCards, id],
    }));
  }, []);

  const exportData = useCallback(() => JSON.stringify(getState(), null, 2), []);
  const importData = useCallback((json: string) => {
    const parsed = JSON.parse(json) as Partial<AACState>;
    setState(() => ({ ...initialState, ...parsed }));
  }, []);

  return {
    state,
    toggleFavorite,
    recordUsage,
    addCard,
    updateCard,
    deleteCard,
    addQuick,
    deleteQuick,
    setPin,
    setTTS,
    resetAll,
    clearUsage,
    setTheme,
    setDensity,
    setUILang,
    setAutoSpeak,
    setShowLabels,
    toggleLock,
    exportData,
    importData,
  };
}

  return {
    state,
    toggleFavorite,
    recordUsage,
    addCard,
    updateCard,
    deleteCard,
    addQuick,
    deleteQuick,
    setPin,
    setTTS,
    resetAll,
    clearUsage,
  };
}
