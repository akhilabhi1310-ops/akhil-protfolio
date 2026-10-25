import { useCallback, useEffect, useState } from "react";
import type { TTSSettings } from "./tts";
import { defaultTTS } from "./tts";
import type { ThemeId } from "./themes";
import type { BackgroundSettings } from "./backgrounds";
import { defaultBackground } from "./backgrounds";
import type { A11ySettings, ChildProfile } from "./a11y";
import { defaultA11y, defaultChildren } from "./a11y";
import type { BoardTemplate } from "./templates";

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
  color?: string; // custom hex background for user-made topics
  custom?: boolean;
};

export type QuickPhrase = { id: string; label: string; emoji: string };

export type AuditEntry = {
  id: string;
  at: number;
  actor: string;
  action: string;
  kind?: AuditKind;
};

export type AuditKind = "board" | "security" | "account" | "sos" | "voice" | "backup" | "access";

export type AACState = {
  categories: Category[];
  cards: Card[];
  quickPhrases: QuickPhrase[];
  favorites: string[];
  usage: Record<string, number>;
  pin: string;
  tts: TTSSettings;
  theme: ThemeId;
  background: BackgroundSettings;
  density: Density;
  uiLang: UILang;
  autoSpeak: boolean;
  showLabels: boolean;
  lockedCards: string[]; // card ids that cannot be deleted by child mistakes
  sessionTimeoutMin: number; // 0 = never
  audit: AuditEntry[];
  children: ChildProfile[];
  activeChildId: string;
  onboarded: boolean;
  /** Emergency contacts shown on the SOS panel. */
  sosContacts: SosContact[];
  /** Incremented every time an offline pack is exported. */
  offlinePackRevision: number;
  /** Saved voice test runs so presets can be replayed and compared. */
  voiceTests: VoiceTestEntry[];
  /** Reusable named voice presets (importable as voice packs). */
  voicePresets: VoicePreset[];
  /** Scheduled "are you ok?" check-in for the child. */
  sosCheckIn: SosCheckIn;
  /** Ordered "who to reach next" plan when an emergency isn't answered. */
  sosEscalation: SosEscalation;
};

export type SosEscalationStep = {
  id: string;
  /** Minutes after the emergency starts before this step turns on. */
  afterMin: number;
  contactId: string | null;
  note: string;
};

export type SosEscalation = {
  enabled: boolean;
  steps: SosEscalationStep[];
};

export const defaultEscalation: SosEscalation = { enabled: false, steps: [] };

export type SosContact = {
  id: string;
  name: string;
  relation: string;
  phone: string;
  /** When the number was last confirmed reachable by a grown-up. */
  verifiedAt?: number | null;
};

/**
 * Returns a tel: link for a phone number, or null when the number is missing
 * or too short to dial (fewer than 7 digits).
 */
export function callablePhone(phone: string): string | null {
  const digits = phone.replace(/(?!^)\+/g, "").replace(/[^\d+]/g, "");
  return digits.replace(/\D/g, "").length >= 7 ? `tel:${digits}` : null;
}

export type VoiceTestEntry = {
  id: string;
  at: number;
  childId: string;
  childName: string;
  scriptLabel: string;
  text: string;
  settings: TTSSettings;
};

export type VoicePreset = {
  id: string;
  name: string;
  settings: TTSSettings;
};

export type SosCheckIn = {
  enabled: boolean;
  /** Minutes between check-in prompts. */
  intervalMin: number;
  /** Last time the child (or grown-up) answered a check-in. */
  lastCheckAt: number | null;
  /** Contact alerted if a check-in is missed. */
  contactId: string | null;
};

export const defaultCheckIn: SosCheckIn = {
  enabled: false,
  intervalMin: 30,
  lastCheckAt: null,
  contactId: null,
};


export const DEFAULT_CATEGORIES: Category[] = [
  { id: "needs", name: "Needs", emoji: "🙋", tone: "needs" },
  { id: "feelings", name: "Feelings", emoji: "😊", tone: "feelings" },
  { id: "food", name: "Food & Drink", emoji: "🍎", tone: "food" },
  { id: "school", name: "School", emoji: "📚", tone: "school" },
  { id: "play", name: "Play", emoji: "🎨", tone: "play" },
  { id: "people", name: "People", emoji: "👨‍👩‍👧", tone: "people" },
  { id: "animals", name: "Animals", emoji: "🐶", tone: "school", color: "#cfe9d8" },
  { id: "colors", name: "Colours", emoji: "🌈", tone: "play", color: "#e7d7f5" },
  { id: "numbers", name: "Numbers", emoji: "🔢", tone: "needs", color: "#cfe1f5" },
  { id: "letters", name: "Letters", emoji: "🔤", tone: "school", color: "#d9e8c9" },
  { id: "body", name: "Body & Health", emoji: "🩺", tone: "food", color: "#f6d6d0" },
  { id: "clothes", name: "Clothes", emoji: "👕", tone: "feelings", color: "#f7e3c2" },
  { id: "places", name: "Places", emoji: "🏠", tone: "people", color: "#e9e0c6" },
  { id: "routine", name: "Daily Routine", emoji: "🕒", tone: "needs", color: "#d3e8ea" },
  { id: "weather", name: "Weather", emoji: "⛅", tone: "play", color: "#dcecf8" },
  { id: "actions", name: "Actions", emoji: "🏃", tone: "feelings", color: "#f6dfd0" },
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
  c("pe-sister", "sister", "👧", "people"),
  c("pe-brother", "brother", "👦", "people"),
  // Animals
  c("a-dog", "dog", "🐶", "animals"),
  c("a-cat", "cat", "🐱", "animals"),
  c("a-bird", "bird", "🐦", "animals"),
  c("a-fish", "fish", "🐟", "animals"),
  c("a-cow", "cow", "🐮", "animals"),
  c("a-horse", "horse", "🐴", "animals"),
  c("a-elephant", "elephant", "🐘", "animals"),
  c("a-butterfly", "butterfly", "🦋", "animals"),
  // Colours
  c("cl-red", "red", "🔴", "colors"),
  c("cl-blue", "blue", "🔵", "colors"),
  c("cl-green", "green", "🟢", "colors"),
  c("cl-yellow", "yellow", "🟡", "colors"),
  c("cl-purple", "purple", "🟣", "colors"),
  c("cl-orange", "orange", "🟠", "colors"),
  c("cl-black", "black", "⚫", "colors"),
  c("cl-white", "white", "⚪", "colors"),
  // Numbers
  c("nu-1", "one", "1️⃣", "numbers"),
  c("nu-2", "two", "2️⃣", "numbers"),
  c("nu-3", "three", "3️⃣", "numbers"),
  c("nu-4", "four", "4️⃣", "numbers"),
  c("nu-5", "five", "5️⃣", "numbers"),
  c("nu-many", "many", "🔢", "numbers"),
  // Letters
  c("le-a", "A", "🅰️", "letters"),
  c("le-b", "B", "🅱️", "letters"),
  c("le-abc", "alphabet", "🔤", "letters"),
  c("le-name", "my name", "📛", "letters"),
  c("le-read", "read", "📗", "letters"),
  c("le-spell", "spell", "🔡", "letters"),
  // Body & Health
  c("b-head", "head", "🧠", "body"),
  c("b-tummy", "tummy", "🫃", "body"),
  c("b-hand", "hand", "✋", "body"),
  c("b-foot", "foot", "🦶", "body"),
  c("b-hurt", "it hurts", "🤕", "body"),
  c("b-medicine", "medicine", "💊", "body"),
  c("b-doctor", "doctor", "🩺", "body"),
  c("b-tooth", "teeth", "🦷", "body"),
  // Clothes
  c("c-shirt", "shirt", "👕", "clothes"),
  c("c-pants", "pants", "👖", "clothes"),
  c("c-shoes", "shoes", "👟", "clothes"),
  c("c-socks", "socks", "🧦", "clothes"),
  c("c-jacket", "jacket", "🧥", "clothes"),
  c("c-hat", "hat", "🧢", "clothes"),
  // Places
  c("pl-home", "home", "🏠", "places"),
  c("pl-school", "school", "🏫", "places"),
  c("pl-park", "park", "🛝", "places"),
  c("pl-shop", "shop", "🏬", "places"),
  c("pl-car", "car", "🚗", "places"),
  c("pl-hospital", "hospital", "🏥", "places"),
  // Daily routine
  c("r-wake", "wake up", "🌅", "routine"),
  c("r-brush", "brush teeth", "🪥", "routine"),
  c("r-breakfast", "breakfast", "🥣", "routine"),
  c("r-bath", "bath", "🛁", "routine"),
  c("r-bus", "bus", "🚌", "routine"),
  c("r-bed", "bedtime", "🛏️", "routine"),
  // Weather
  c("w-sun", "sunny", "☀️", "weather"),
  c("w-rain", "rainy", "🌧️", "weather"),
  c("w-cloud", "cloudy", "☁️", "weather"),
  c("w-snow", "snow", "❄️", "weather"),
  c("w-hot", "hot", "🥵", "weather"),
  c("w-cold", "cold", "🥶", "weather"),
  // Actions
  c("ac-go", "go", "🏃", "actions"),
  c("ac-come", "come", "🙌", "actions"),
  c("ac-open", "open", "🚪", "actions"),
  c("ac-give", "give me", "🤲", "actions"),
  c("ac-look", "look", "👀", "actions"),
  c("ac-want", "I want", "💭", "actions"),
  c("ac-like", "I like", "👍", "actions"),
  c("ac-finish", "finished", "✅", "actions"),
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
  background: defaultBackground,
  density: "regular",
  uiLang: "en",
  autoSpeak: true,
  showLabels: true,
  lockedCards: [],
  sessionTimeoutMin: 10,
  audit: [],
  children: defaultChildren,
  activeChildId: defaultChildren[0].id,
  onboarded: false,
  sosContacts: [],
  offlinePackRevision: 0,
  voiceTests: [],
  voicePresets: [],
  sosCheckIn: defaultCheckIn,
  sosEscalation: defaultEscalation,
};

function load(): AACState {
  if (typeof window === "undefined") return initialState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as Partial<AACState>;
    const children = (parsed.children ?? initialState.children).map((c) => ({
      ...c,
      a11y: { ...defaultA11y, ...(c.a11y ?? {}) },
      voice: c.voice ? { ...defaultTTS, ...c.voice } : null,
      templateId: c.templateId ?? null,
      templateFolder: c.templateFolder ?? null,
    }));
    return {
      ...initialState,
      ...parsed,
      children,
      activeChildId:
        children.find((c) => c.id === parsed.activeChildId)?.id ?? children[0]?.id ?? "child-1",
      background: { ...defaultBackground, ...(parsed.background ?? {}) },
      tts: { ...defaultTTS, ...(parsed.tts ?? {}) },
      sosContacts: parsed.sosContacts ?? [],
      offlinePackRevision: parsed.offlinePackRevision ?? 0,
      voiceTests: parsed.voiceTests ?? [],
      voicePresets: parsed.voicePresets ?? [],
      sosCheckIn: { ...defaultCheckIn, ...(parsed.sosCheckIn ?? {}) },
      sosEscalation: { ...defaultEscalation, ...(parsed.sosEscalation ?? {}) },
    };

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
// Stays false until the first client mount so SSR and hydration render the same tree.
let hydrated = false;

function getState(): AACState {
  if (!hydrated) return initialState;
  if (current === null) current = load();
  return current;
}

function setState(updater: (s: AACState) => AACState) {
  current = updater(getState());
  save(current);
  listeners.forEach((l) => l());
}

/** Append an audit entry. Safe to call from anywhere. */
export function audit(actor: string, action: string, kind: AuditKind = "board") {
  if (typeof window === "undefined") return;
  hydrated = true;
  setState((s) => ({
    ...s,
    audit: [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        at: Date.now(),
        actor,
        action,
        kind,
      },
      ...s.audit,
    ].slice(0, 300),
  }));
}

export function useAAC() {
  const [, force] = useState(0);
  useEffect(() => {
    // Hydrate from localStorage on client mount
    hydrated = true;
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

  const addCategory = useCallback((cat: Omit<Category, "id" | "custom">) => {
    const id = `topic-${Date.now()}`;
    setState((s) => ({ ...s, categories: [...s.categories, { ...cat, id, custom: true }] }));
    return id;
  }, []);

  const updateCategory = useCallback((id: string, patch: Partial<Category>) => {
    setState((s) => ({
      ...s,
      categories: s.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteCategory = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      categories: s.categories.filter((c) => c.id !== id),
      cards: s.cards.filter((c) => c.categoryId !== id),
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

  const setTTS = useCallback((tts: TTSSettings) => setState((s) => ({ ...s, tts })), []);

  const resetAll = useCallback(() => {
    setState(() => ({ ...initialState }));
  }, []);

  const clearUsage = useCallback(() => setState((s) => ({ ...s, usage: {} })), []);

  const setTheme = useCallback((theme: ThemeId) => setState((s) => ({ ...s, theme })), []);
  const setBackground = useCallback(
    (patch: Partial<BackgroundSettings>) =>
      setState((s) => ({ ...s, background: { ...s.background, ...patch } })),
    [],
  );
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
  const setSessionTimeout = useCallback(
    (sessionTimeoutMin: number) => setState((s) => ({ ...s, sessionTimeoutMin })),
    [],
  );
  const clearAudit = useCallback(() => setState((s) => ({ ...s, audit: [] })), []);
  const toggleLock = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      lockedCards: s.lockedCards.includes(id)
        ? s.lockedCards.filter((x) => x !== id)
        : [...s.lockedCards, id],
    }));
  }, []);

  const reorderCategories = useCallback((fromId: string, toId: string) => {
    setState((s) => {
      const list = [...s.categories];
      const from = list.findIndex((c) => c.id === fromId);
      const to = list.findIndex((c) => c.id === toId);
      if (from < 0 || to < 0 || from === to) return s;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      return { ...s, categories: list };
    });
  }, []);

  const moveCategory = useCallback((id: string, dir: -1 | 1) => {
    setState((s) => {
      const list = [...s.categories];
      const i = list.findIndex((c) => c.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return s;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...s, categories: list };
    });
  }, []);

  const addChild = useCallback((name: string, emoji: string) => {
    const id = `child-${Date.now()}`;
    setState((s) => ({
      ...s,
      children: [
        ...s.children,
        {
          id,
          name,
          emoji,
          a11y: { ...defaultA11y },
          voice: null,
          templateId: null,
          templateFolder: null,
        },
      ],
      activeChildId: id,
    }));
    return id;
  }, []);

  /** Create a child profile pre-configured from their communication needs. */
  const addChildFromNeeds = useCallback(
    (input: Omit<ChildProfile, "id">) => {
      const id = `child-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setState((s) => ({ ...s, children: [...s.children, { ...input, id }], activeChildId: id }));
      return id;
    },
    [],
  );

  const updateChild = useCallback((id: string, patch: Partial<Omit<ChildProfile, "a11y">>) => {
    setState((s) => ({
      ...s,
      children: s.children.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const setChildA11y = useCallback((id: string, patch: Partial<A11ySettings>) => {
    setState((s) => ({
      ...s,
      children: s.children.map((c) => (c.id === id ? { ...c, a11y: { ...c.a11y, ...patch } } : c)),
    }));
  }, []);

  /** Set (or clear, with null) a child's own voice preset. */
  const setChildVoice = useCallback((id: string, voice: TTSSettings | null) => {
    setState((s) => ({
      ...s,
      children: s.children.map((c) => (c.id === id ? { ...c, voice } : c)),
    }));
  }, []);

  /** Assign a board template to a child, or null for the shared board. */
  const setChildTemplate = useCallback((id: string, templateId: string | null) => {
    setState((s) => ({
      ...s,
      children: s.children.map((c) =>
        c.id === id ? { ...c, templateId, templateFolder: templateId ? null : c.templateFolder } : c,
      ),
    }));
  }, []);

  /** Assign a whole template folder to a child (all its templates merged). */
  const setChildTemplateFolder = useCallback((id: string, templateFolder: string | null) => {
    setState((s) => ({
      ...s,
      children: s.children.map((c) =>
        c.id === id
          ? { ...c, templateFolder, templateId: templateFolder ? null : c.templateId }
          : c,
      ),
    }));
  }, []);

  const addSosContact = useCallback((name: string, relation: string, phone: string) => {
    setState((s) => ({
      ...s,
      sosContacts: [...s.sosContacts, { id: `sos-${Date.now()}`, name, relation, phone }],
    }));
  }, []);

  const updateSosContact = useCallback((id: string, patch: Partial<SosContact>) => {
    setState((s) => ({
      ...s,
      sosContacts: s.sosContacts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteSosContact = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      sosContacts: s.sosContacts.filter((c) => c.id !== id),
      sosEscalation: {
        ...s.sosEscalation,
        steps: s.sosEscalation.steps.map((step) =>
          step.contactId === id ? { ...step, contactId: null } : step,
        ),
      },
    }));
  }, []);

  /** Mark a contact's number as confirmed reachable (or clear the confirmation). */
  const verifySosContact = useCallback((id: string, verified: boolean) => {
    setState((s) => ({
      ...s,
      sosContacts: s.sosContacts.map((c) =>
        c.id === id ? { ...c, verifiedAt: verified ? Date.now() : null } : c,
      ),
    }));
  }, []);

  const setSosCheckIn = useCallback((patch: Partial<SosCheckIn>) => {
    setState((s) => ({ ...s, sosCheckIn: { ...s.sosCheckIn, ...patch } }));
  }, []);

  /** Record that a check-in was answered right now. */
  const answerCheckIn = useCallback(() => {
    setState((s) => ({ ...s, sosCheckIn: { ...s.sosCheckIn, lastCheckAt: Date.now() } }));
  }, []);

  /* ---- Emergency escalation plan ---- */

  const setSosEscalationEnabled = useCallback((enabled: boolean) => {
    setState((s) => ({ ...s, sosEscalation: { ...s.sosEscalation, enabled } }));
  }, []);

  const addEscalationStep = useCallback(() => {
    setState((s) => {
      const last = s.sosEscalation.steps[s.sosEscalation.steps.length - 1];
      const step: SosEscalationStep = {
        id: `esc-${Date.now()}`,
        afterMin: last ? last.afterMin + 5 : 0,
        contactId: s.sosContacts[0]?.id ?? null,
        note: "",
      };
      return { ...s, sosEscalation: { ...s.sosEscalation, steps: [...s.sosEscalation.steps, step] } };
    });
  }, []);

  const updateEscalationStep = useCallback((id: string, patch: Partial<SosEscalationStep>) => {
    setState((s) => ({
      ...s,
      sosEscalation: {
        ...s.sosEscalation,
        steps: s.sosEscalation.steps
          .map((st) => (st.id === id ? { ...st, ...patch } : st)),
      },
    }));
  }, []);

  const deleteEscalationStep = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      sosEscalation: {
        ...s.sosEscalation,
        steps: s.sosEscalation.steps.filter((st) => st.id !== id),
      },
    }));
  }, []);

  /** Save a voice test run so it can be replayed and compared later. */
  const addVoiceTest = useCallback((entry: Omit<VoiceTestEntry, "id" | "at">) => {
    setState((s) => ({
      ...s,
      voiceTests: [
        { ...entry, id: `vt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: Date.now() },
        ...s.voiceTests,
      ].slice(0, 40),
    }));
  }, []);

  const deleteVoiceTest = useCallback((id: string) => {
    setState((s) => ({ ...s, voiceTests: s.voiceTests.filter((t) => t.id !== id) }));
  }, []);

  const clearVoiceTests = useCallback(
    (childId?: string) =>
      setState((s) => ({
        ...s,
        voiceTests: childId ? s.voiceTests.filter((t) => t.childId !== childId) : [],
      })),
    [],
  );

  const addVoicePreset = useCallback((name: string, settings: TTSSettings) => {
    setState((s) => ({
      ...s,
      voicePresets: [...s.voicePresets, { id: `vp-${Date.now()}`, name, settings }],
    }));
  }, []);

  const deleteVoicePreset = useCallback((id: string) => {
    setState((s) => ({ ...s, voicePresets: s.voicePresets.filter((p) => p.id !== id) }));
  }, []);

  /** Import named voice presets from a voice pack file. Returns how many were added. */
  /** Merge presets by name: existing ones are updated, new ones are added. */
  const importVoicePresets = useCallback((presets: { name: string; settings: TTSSettings }[]) => {
    let added = 0;
    setState((s) => {
      const incoming = presets.filter((p) => p.name);
      const byName = new Map(incoming.map((p) => [p.name.toLowerCase(), p]));
      const merged = s.voicePresets.map((p) => {
        const hit = byName.get(p.name.toLowerCase());
        return hit ? { ...p, settings: { ...defaultTTS, ...hit.settings } } : p;
      });
      const names = new Set(s.voicePresets.map((p) => p.name.toLowerCase()));
      const fresh = incoming
        .filter((p) => !names.has(p.name.toLowerCase()))
        .map((p, i) => ({
          id: `vp-${Date.now()}-${i}`,
          name: p.name,
          settings: { ...defaultTTS, ...p.settings },
        }));
      added = fresh.length;
      return { ...s, voicePresets: [...merged, ...fresh] };
    });
    return added;
  }, []);



  /** Bump and return the next offline pack revision number. */
  const nextPackRevision = useCallback(() => {
    const next = getState().offlinePackRevision + 1;
    setState((s) => ({ ...s, offlinePackRevision: next }));
    return next;
  }, []);

  const deleteChild = useCallback((id: string) => {
    setState((s) => {
      if (s.children.length <= 1) return s;
      const children = s.children.filter((c) => c.id !== id);
      return {
        ...s,
        children,
        activeChildId: s.activeChildId === id ? children[0].id : s.activeChildId,
      };
    });
  }, []);

  const setActiveChild = useCallback(
    (activeChildId: string) => setState((s) => ({ ...s, activeChildId })),
    [],
  );

  const setOnboarded = useCallback(
    (onboarded: boolean) => setState((s) => ({ ...s, onboarded })),
    [],
  );

  /** Replace the board with a template, or merge it into the current board. */
  const applyTemplate = useCallback((tpl: BoardTemplate, mode: "replace" | "merge") => {
    setState((s) => {
      if (mode === "replace") {
        return {
          ...s,
          categories: tpl.categories.map((c) => ({ ...c })),
          cards: tpl.cards.map((c) => ({ ...c })),
          quickPhrases: tpl.quickPhrases.map((q) => ({ ...q })),
          favorites: [],
        };
      }
      const catIds = new Set(s.categories.map((c) => c.id));
      const cardIds = new Set(s.cards.map((c) => c.id));
      const qIds = new Set(s.quickPhrases.map((q) => q.id));
      return {
        ...s,
        categories: [...s.categories, ...tpl.categories.filter((c) => !catIds.has(c.id))],
        cards: [...s.cards, ...tpl.cards.filter((c) => !cardIds.has(c.id))],
        quickPhrases: [...s.quickPhrases, ...tpl.quickPhrases.filter((q) => !qIds.has(q.id))],
      };
    });
  }, []);

  /** Import a vocabulary pack produced by the offline export. */
  const importVocabularyPack = useCallback(
    (
      pack: {
        categories?: Category[];
        cards?: Card[];
        quickPhrases?: QuickPhrase[];
        favorites?: string[];
      },
      mode: "replace" | "merge",
    ) => {
      setState((s) => {
        const categories = pack.categories ?? [];
        const cards = pack.cards ?? [];
        const quickPhrases = pack.quickPhrases ?? [];
        if (mode === "replace") {
          return {
            ...s,
            categories,
            cards,
            quickPhrases,
            favorites: (pack.favorites ?? []).filter((f) => cards.some((c) => c.id === f)),
          };
        }
        const catIds = new Set(s.categories.map((c) => c.id));
        const cardIds = new Set(s.cards.map((c) => c.id));
        const qIds = new Set(s.quickPhrases.map((q) => q.id));
        return {
          ...s,
          categories: [...s.categories, ...categories.filter((c) => !catIds.has(c.id))],
          cards: [...s.cards, ...cards.filter((c) => !cardIds.has(c.id))],
          quickPhrases: [...s.quickPhrases, ...quickPhrases.filter((q) => !qIds.has(q.id))],
        };
      });
    },
    [],
  );

  const exportData = useCallback(() => JSON.stringify(getState(), null, 2), []);
  const importData = useCallback((json: string) => {
    const parsed = JSON.parse(json) as Partial<AACState>;
    setState(() => ({
      ...initialState,
      ...parsed,
      background: { ...defaultBackground, ...(parsed.background ?? {}) },
    }));
  }, []);

  return {
    state,
    toggleFavorite,
    recordUsage,
    addCard,
    updateCard,
    deleteCard,
    addCategory,
    updateCategory,
    deleteCategory,
    addQuick,
    deleteQuick,
    setPin,
    setTTS,
    resetAll,
    clearUsage,
    setTheme,
    setBackground,
    setDensity,
    setUILang,
    setAutoSpeak,
    setShowLabels,
    setSessionTimeout,
    clearAudit,
    toggleLock,
    reorderCategories,
    moveCategory,
    addChild,
    updateChild,
    deleteChild,
    setChildA11y,
    setChildVoice,
    setChildTemplate,
    setChildTemplateFolder,
    addSosContact,
    updateSosContact,
    deleteSosContact,
    verifySosContact,
    setSosCheckIn,
    setSosEscalationEnabled,
    addChildFromNeeds,
    addEscalationStep,
    updateEscalationStep,
    deleteEscalationStep,
    answerCheckIn,
    addVoiceTest,
    deleteVoiceTest,
    clearVoiceTests,
    addVoicePreset,
    deleteVoicePreset,
    importVoicePresets,
    nextPackRevision,

    setActiveChild,
    importVocabularyPack,
    setOnboarded,
    applyTemplate,
    exportData,
    importData,
    audit,
  };
}
