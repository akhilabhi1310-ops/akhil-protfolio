import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Phone,
  Volume2,
  Delete,
  X,
  Star,
  Home,
  Settings as SettingsIcon,
  Siren,
  Heart,
  Zap,
  Eye,
  ChevronDown,
} from "lucide-react";
import { EscalationTimeline } from "@/components/escalation-timeline";
import { audit, callablePhone } from "@/lib/aac-store";
import { useAAC, type Card, type Category, type QuickPhrase } from "@/lib/aac-store";
import { backgroundStyle } from "@/lib/backgrounds";
import { defaultA11y, simplifyLabel, type A11ySettings } from "@/lib/a11y";
import { speak, stopSpeaking, type TTSSettings } from "@/lib/tts";
import { BOARD_TEMPLATES, mergeFolder } from "@/lib/templates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TALKI-LEARN — A gentle AAC board for non-verbal kids" },
      {
        name: "description",
        content:
          "TALKI-LEARN is a calm, symbol-based communication board that speaks aloud for children who don't use words yet.",
      },
      { property: "og:title", content: "TALKI-LEARN — Voice for every child" },
      {
        property: "og:description",
        content:
          "Tap pictures to build sentences and speak. Custom topics, favorites, and a locked parent area.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BoardPage,
});

type View =
  | { kind: "home" }
  | { kind: "category"; id: string }
  | { kind: "favorites" }
  | { kind: "emergency" };

export function gridColsFor(density: string) {
  if (density === "cozy") return "grid-cols-2 sm:grid-cols-2 md:grid-cols-3";
  if (density === "dense") return "grid-cols-3 sm:grid-cols-4 md:grid-cols-6";
  return "grid-cols-2 sm:grid-cols-3 md:grid-cols-4";
}

export function categoryStyle(cat: Pick<Category, "tone" | "color">): React.CSSProperties {
  if (cat.color) return { backgroundColor: cat.color, color: "#26221c" };
  return toneStyle(cat.tone);
}

function BoardPage() {
  const { state, recordUsage, toggleFavorite, setActiveChild, setOnboarded } = useAAC();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [view, setView] = useState<View>({ kind: "home" });
  const [sentence, setSentence] = useState<Card[]>([]);
  const [childMenu, setChildMenu] = useState(false);

  const child = state.children.find((c) => c.id === state.activeChildId) ?? state.children[0];
  const a11y: A11ySettings = child?.a11y ?? defaultA11y;
  const voice: TTSSettings = child?.voice ?? state.tts;
  const [sos, setSos] = useState(false);
  const [sosStartedAt, setSosStartedAt] = useState<number | null>(null);
  const openSos = (why: string) => {
    setSos(true);
    if (sosStartedAt === null) {
      setSosStartedAt(Date.now());
      audit("child", why, "sos");
    }
  };
  const standDown = () => {
    stopSpeaking();
    setSosStartedAt(null);
    setSos(false);
    audit("child", "SOS stood down", "sos");
  };

  // A child can have a template — or a whole template folder — assigned to them.
  const assigned = useMemo<
    { categories: Category[]; cards: Card[]; quickPhrases: QuickPhrase[] } | undefined
  >(() => {
    if (child?.templateFolder) {
      const merged = mergeFolder(child.templateFolder);
      return merged.categories.length ? merged : undefined;
    }
    if (child?.templateId) {
      const t = BOARD_TEMPLATES.find((x) => x.id === child.templateId);
      return t
        ? { categories: t.categories, cards: t.cards, quickPhrases: t.quickPhrases }
        : undefined;
    }
    return undefined;
  }, [child?.templateFolder, child?.templateId]);
  const categories = assigned ? assigned.categories : state.categories;
  const allCards = assigned ? assigned.cards : state.cards;
  const quickPhrases = assigned ? assigned.quickPhrases : state.quickPhrases;


  useEffect(() => {
    if (typeof document === "undefined") return;
    if (a11y.highContrast) document.documentElement.setAttribute("data-contrast", "high");
    else document.documentElement.removeAttribute("data-contrast");
    return () => document.documentElement.removeAttribute("data-contrast");
  }, [a11y.highContrast]);

  const addToSentence = (card: Card) => {
    setSentence((s) => [...s, card]);
    recordUsage(card.id);
    if (state.autoSpeak) speak(card.label, voice);
  };

  const speakSentence = () => {
    if (sentence.length === 0) return;
    speak(sentence.map((c) => c.label).join(" "), voice);
  };

  const clearSentence = () => {
    stopSpeaking();
    setSentence([]);
  };

  const backspace = () => setSentence((s) => s.slice(0, -1));

  const cardsIn = (categoryId: string) => allCards.filter((c) => c.categoryId === categoryId);

  const favoriteCards = useMemo(
    () => allCards.filter((c) => state.favorites.includes(c.id)),
    [allCards, state.favorites],
  );

  const cols = gridColsFor(state.density);
  const label = (text: string) => (a11y.simplifiedLabels ? simplifyLabel(text) : text);

  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col bg-background",
        a11y.bigText && "aac-bigtext",
        a11y.reduceMotion && "aac-reduce-motion",
      )}
      style={a11y.highContrast ? undefined : backgroundStyle(state.background)}
    >
      {mounted && !state.onboarded && <Onboarding onDone={() => setOnboarded(true)} />}

      {/* Sentence strip */}
      <div className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-3 sm:gap-3 sm:px-4">
          <div className="flex min-h-16 flex-1 items-center gap-2 overflow-x-auto rounded-2xl bg-muted px-3 py-2">
            {sentence.length === 0 ? (
              <span className="text-sm text-muted-foreground sm:text-base">
                Tap a picture to start talking…
              </span>
            ) : (
              sentence.map((c, i) => (
                <button
                  key={`${c.id}-${i}`}
                  onClick={() => speak(c.label, voice)}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl bg-card px-3 py-2 text-base font-medium shadow-sm ring-1 ring-border hover:bg-accent"
                >
                  <span className="text-xl">{c.emoji}</span>
                  <span>{c.label}</span>
                </button>
              ))
            )}
          </div>
          <button
            onClick={speakSentence}
            aria-label="Speak sentence"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105 active:scale-95 sm:h-16 sm:w-16"
          >
            <Volume2 className="h-7 w-7" />
          </button>
          <button
            onClick={backspace}
            aria-label="Remove last word"
            disabled={sentence.length === 0}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground shadow-sm hover:bg-accent disabled:opacity-40 sm:h-16 sm:w-16"
          >
            <Delete className="h-6 w-6" />
          </button>
          <button
            onClick={clearSentence}
            aria-label="Clear sentence"
            disabled={sentence.length === 0}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground shadow-sm hover:bg-accent disabled:opacity-40 sm:h-16 sm:w-16"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Quick phrases row */}
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-3 pb-3 sm:px-4">
          {quickPhrases.map((q) => (
            <button
              key={q.id}
              onClick={() => {
                recordUsage(q.id);
                speak(q.label, voice);
              }}
              className="flex shrink-0 items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-sm ring-1 ring-border hover:brightness-105 sm:text-base"
            >
              <span className="text-lg">{q.emoji}</span>
              {q.label}
            </button>
          ))}
        </div>
        {/* Situation suggestions — follow the time of day */}
        {mounted && (
          <div
            aria-label="Suggested phrases for right now"
            className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-3 pb-3 sm:px-4"
          >
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Right now
            </span>
            {situationPhrases(new Date().getHours()).map(([emoji, label]) => (
              <button
                key={label}
                onClick={() => {
                  recordUsage(`situation-${label}`);
                  speak(label, voice);
                }}
                className="flex shrink-0 items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary ring-1 ring-primary/30 hover:brightness-105 sm:text-base"
              >
                <span className="text-lg">{emoji}</span>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 sm:px-4">
        {view.kind === "home" && (
          <>
            <SectionHeading title="Choose a topic" icon={<Home className="h-5 w-5" />} />
            <div className={cn("grid gap-3 sm:gap-4", cols)}>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setView({ kind: "category", id: cat.id })}
                  style={a11y.highContrast ? undefined : categoryStyle(cat)}
                  className="aac-tile flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl p-4 text-center shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span className="aac-tile-emoji text-5xl sm:text-6xl">{cat.emoji}</span>
                  {state.showLabels && (
                    <span className="aac-tile-label text-base font-semibold sm:text-lg">
                      {label(cat.name)}
                    </span>
                  )}
                </button>
              ))}
              <button
                onClick={() => setView({ kind: "favorites" })}
                className="aac-tile flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl bg-card p-4 text-center shadow-sm ring-1 ring-border transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <Heart className="h-12 w-12 text-primary sm:h-14 sm:w-14" fill="currentColor" />
                {state.showLabels && (
                  <span className="aac-tile-label text-base font-semibold">Favorites</span>
                )}
              </button>
              {!a11y.hideEmergency && (
                <button
                  onClick={() => setView({ kind: "emergency" })}
                  style={toneStyle("emergency")}
                  className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl p-4 text-center shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Siren className="h-12 w-12 sm:h-14 sm:w-14" />
                  {state.showLabels && (
                    <span className="aac-tile-label text-base font-semibold">Emergency</span>
                  )}
                </button>
              )}
            </div>
          </>
        )}

        {view.kind === "category" && (
          <CategoryView
            categoryId={view.id}
            cards={cardsIn(view.id)}
            categoryName={label(categories.find((c) => c.id === view.id)?.name ?? "")}
            headStyle={categoryStyle(categories.find((c) => c.id === view.id) ?? { tone: "needs" })}
            favorites={state.favorites}
            cols={cols}
            showLabels={state.showLabels}
            simplify={a11y.simplifiedLabels}
            onBack={() => setView({ kind: "home" })}
            onPick={addToSentence}
            onFav={toggleFavorite}
          />
        )}

        {view.kind === "favorites" && (
          <SubView title="Favorites" onBack={() => setView({ kind: "home" })}>
            {favoriteCards.length === 0 ? (
              <EmptyHint text="Tap the ⭐ on any card to save it here." />
            ) : (
              <CardGrid
                cards={favoriteCards}
                favorites={state.favorites}
                cols={cols}
                showLabels={state.showLabels}
                simplify={a11y.simplifiedLabels}
                onPick={addToSentence}
                onFav={toggleFavorite}
              />
            )}
          </SubView>
        )}

        {view.kind === "emergency" && (
          <SubView title="Emergency" onBack={() => setView({ kind: "home" })}>
            <div className={cn("grid gap-3", cols)}>
              {EMERGENCY_ITEMS.map((e) => (
                <button
                  key={e.label}
                  onClick={() => {
                    speak(e.label, voice);
                  }}
                  style={toneStyle("emergency")}
                  className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl p-4 text-center shadow-md hover:brightness-110 active:scale-95"
                >
                  <span className="text-5xl">{e.emoji}</span>
                  {state.showLabels && <span className="text-base font-semibold">{e.label}</span>}
                </button>
              ))}
            </div>
          </SubView>
        )}
      </main>

      {/* Emergency SOS */}
      {!a11y.hideEmergency && (
        <button
          onClick={() => {
            openSos("Triggered SOS from board");
            speak("I need help now. Please come to me.", voice);
          }}
          aria-label="Emergency SOS — call for help out loud"
          className="fixed bottom-24 right-4 z-30 flex h-16 w-16 flex-col items-center justify-center rounded-full shadow-xl ring-4 ring-card transition-transform hover:scale-105 active:scale-95 sm:h-20 sm:w-20"
          style={toneStyle("emergency")}
        >
          <Siren className="h-6 w-6 sm:h-7 sm:w-7" />
          <span className="text-xs font-bold">SOS</span>
        </button>
      )}

      {sos && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Emergency"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-3xl bg-card p-6 shadow-2xl ring-1 ring-border">
            <div className="mb-4 flex items-center gap-3">
              <span style={toneStyle("emergency")} className="rounded-2xl p-3">
                <Siren className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-bold">Emergency</h2>
                <p className="text-sm text-muted-foreground">Tap a card to say it out loud.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {EMERGENCY_ITEMS.map((e) => (
                <button
                  key={e.label}
                  onClick={() => speak(e.label, voice)}
                  style={toneStyle("emergency")}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl p-4 text-center shadow hover:brightness-110 active:scale-95"
                >
                  <span className="text-4xl">{e.emoji}</span>
                  <span className="text-sm font-semibold">{e.label}</span>
                </button>
              ))}
            </div>

            {state.sosContacts.length > 0 && (
              <div className="mt-4 rounded-2xl bg-muted/50 p-3 ring-1 ring-border">
                <h3 className="mb-2 text-sm font-semibold">Call someone</h3>
                <div className="flex flex-col gap-2">
                  {state.sosContacts.map((ct) => {
                    const href = callablePhone(ct.phone);
                    return href ? (
                      <a
                        key={ct.id}
                        href={href}
                        onClick={() => speak(`Calling ${ct.name}`, voice)}
                        className="flex items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 text-sm font-medium ring-1 ring-border hover:bg-accent"
                      >
                        <span>
                          {ct.name}
                          {ct.relation && (
                            <span className="ml-2 text-xs text-muted-foreground">{ct.relation}</span>
                          )}
                        </span>
                        <span className="flex items-center gap-1.5 text-primary">
                          <Phone className="h-4 w-4" /> {ct.phone}
                        </span>
                      </a>
                    ) : (
                      <div
                        key={ct.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground ring-1 ring-border"
                      >
                        <span>
                          {ct.name}
                          {ct.relation && (
                            <span className="ml-2 text-xs text-muted-foreground">{ct.relation}</span>
                          )}
                        </span>
                        <span>No number set</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {sosStartedAt !== null && (
              <EscalationTimeline startedAt={sosStartedAt} voice={voice} onStandDown={standDown} />
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => speak("I need help now. Please come to me.", voice)}
                className="flex-1 rounded-2xl bg-primary py-3 font-semibold text-primary-foreground hover:brightness-110"
              >
                Repeat call for help
              </button>
              {sosStartedAt !== null && (
                <button
                  onClick={standDown}
                  className="rounded-2xl bg-secondary px-5 py-3 font-medium hover:bg-accent"
                >
                  I'm safe now
                </button>
              )}
              <button
                onClick={() => {
                  stopSpeaking();
                  setSos(false);
                }}
                aria-label="Close this window — the emergency stays active"
                className="rounded-2xl bg-secondary px-5 py-3 font-medium hover:bg-accent"
              >
                Close
              </button>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Close only hides this window — the red banner stays until someone taps “I'm safe now”.
            </p>
          </div>
        </div>
      )}

      {!sos && sosStartedAt !== null && (
        <EscalationTimeline startedAt={sosStartedAt} voice={voice} onStandDown={standDown} compact />
      )}

      <CheckInPrompt voice={voice} onOpenSos={() => openSos("Check-in answered: needs help")} />


      {/* Footer bar */}
      <footer className="border-t border-border bg-card/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <button
            onClick={() => setView({ kind: "home" })}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            <Home className="h-5 w-5" /> Home
          </button>
          <div className="relative">
            <button
              onClick={() => setChildMenu((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={childMenu}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-accent"
            >
              <span className="text-lg">{child?.emoji ?? "🧒"}</span>
              <span className="hidden sm:inline">{child?.name ?? "Child"}</span>
              {(a11y.highContrast || a11y.bigText || a11y.simplifiedLabels) && (
                <Eye className="h-4 w-4 text-primary" aria-label="Accessibility mode on" />
              )}
              <ChevronDown className="h-4 w-4" />
            </button>
            {childMenu && (
              <div
                role="menu"
                className="absolute bottom-full left-1/2 z-30 mb-2 w-56 -translate-x-1/2 rounded-2xl bg-card p-2 shadow-lg ring-1 ring-border"
              >
                {state.children.map((c) => (
                  <button
                    key={c.id}
                    role="menuitem"
                    onClick={() => {
                      setActiveChild(c.id);
                      setChildMenu(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-accent",
                      c.id === state.activeChildId && "bg-accent font-semibold",
                    )}
                  >
                    <span className="text-lg">{c.emoji}</span>
                    {c.name}
                  </button>
                ))}
                <Link
                  to="/settings"
                  className="mt-1 block rounded-xl px-3 py-2 text-xs text-muted-foreground hover:bg-accent"
                >
                  Manage children & accessibility →
                </Link>
              </div>
            )}
          </div>
          <div className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            <Zap className="h-3.5 w-3.5" /> TALKI-LEARN
          </div>

          <Link
            to="/settings"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent"
          >
            <SettingsIcon className="h-5 w-5" />
            <span className="hidden sm:inline">Parent area</span>
          </Link>
        </div>
      </footer>
    </div>
  );
}

/** Situation-based phrase suggestions, shown on the board by time of day. */
const SITUATION_PHRASES: [string, string][][] = [
  // Morning (before 11:00)
  [
    ["🌅", "Good morning"],
    ["🪥", "Time to brush my teeth"],
    ["🍎", "I am hungry"],
    ["👕", "I need help getting dressed"],
  ],
  // Midday / school hours (11:00–15:00)
  [
    ["🏫", "I need a break"],
    ["🚽", "I need the bathroom"],
    ["💧", "I want water"],
    ["🧑‍🤝‍🧑", "I want my friend"],
  ],
  // Afternoon / evening (15:00–19:00)
  [
    ["🍽️", "Time to eat"],
    ["🎮", "Can I play?"],
    ["🤗", "I want a hug"],
    ["📚", "Story please"],
  ],
  // Night (19:00 and later)
  [
    ["🥱", "I am tired"],
    ["🛏️", "Time for bed"],
    ["🚽", "I need the bathroom"],
    ["🌙", "Good night"],
  ],
];

function situationPhrases(hour: number): [string, string][] {
  if (hour < 11) return SITUATION_PHRASES[0];
  if (hour < 15) return SITUATION_PHRASES[1];
  if (hour < 19) return SITUATION_PHRASES[2];
  return SITUATION_PHRASES[3];
}

const EMERGENCY_ITEMS = [
  { label: "I need help now", emoji: "🆘" },
  { label: "I am in pain", emoji: "🤕" },
  { label: "I feel sick", emoji: "🤢" },
  { label: "I need the bathroom", emoji: "🚽" },
  { label: "I am scared", emoji: "😨" },
  { label: "Call mom or dad", emoji: "📞" },
];

function CategoryView({
  categoryId,
  categoryName,
  headStyle,
  cards,
  favorites,
  cols,
  showLabels,
  simplify,
  onBack,
  onPick,
  onFav,
}: {
  categoryId: string;
  categoryName: string;
  headStyle: React.CSSProperties;
  cards: Card[];
  favorites: string[];
  cols: string;
  showLabels: boolean;
  simplify: boolean;
  onBack: () => void;
  onPick: (c: Card) => void;
  onFav: (id: string) => void;
}) {
  void categoryId;
  return (
    <SubView title={categoryName} headStyle={headStyle} onBack={onBack}>
      {cards.length === 0 ? (
        <EmptyHint text="No cards here yet. Add some from the parent area." />
      ) : (
        <CardGrid
          cards={cards}
          favorites={favorites}
          cols={cols}
          showLabels={showLabels}
          simplify={simplify}
          onPick={onPick}
          onFav={onFav}
        />
      )}
    </SubView>
  );
}

function CardGrid({
  cards,
  favorites,
  cols,
  showLabels,
  simplify,
  onPick,
  onFav,
}: {
  cards: Card[];
  favorites: string[];
  cols: string;
  showLabels: boolean;
  simplify: boolean;
  onPick: (c: Card) => void;
  onFav: (id: string) => void;
}) {
  return (
    <div className={cn("grid gap-3", cols)}>
      {cards.map((card) => {
        const fav = favorites.includes(card.id);
        return (
          <div key={card.id} className="relative">
            <button
              onClick={() => onPick(card)}
              className="aac-tile flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-3xl bg-card p-3 shadow-sm ring-1 ring-border transition-transform hover:scale-[1.02] active:scale-[0.97]"
            >
              <span className="aac-tile-emoji text-5xl sm:text-6xl">{card.emoji}</span>
              {showLabels && (
                <span className="aac-tile-label text-base font-semibold capitalize sm:text-lg">
                  {simplify ? simplifyLabel(card.label) : card.label}
                </span>
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFav(card.id);
              }}
              aria-label={fav ? "Remove from favorites" : "Add to favorites"}
              className={cn(
                "absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-card/90 shadow ring-1 ring-border",
                fav ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Star className="h-5 w-5" fill={fav ? "currentColor" : "none"} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

const ONBOARDING_STEPS = [
  {
    emoji: "👋",
    title: "Welcome to TALKI-LEARN",
    body: "This board speaks for a child who doesn't use words yet. Everything stays on this device.",
  },
  {
    emoji: "👆",
    title: "Tap a picture, hear a voice",
    body: "Each tile speaks aloud. Tap several tiles to build a sentence in the strip at the top, then press the speaker.",
  },
  {
    emoji: "🎨",
    title: "Make it yours",
    body: "In the parent area you can add topics and cards, pick a board template, change colours and backgrounds.",
  },
  {
    emoji: "♿",
    title: "Accessibility per child",
    body: "Turn on high contrast, extra-large labels or simplified one-word labels for each child profile.",
  },
];

function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const s = ONBOARDING_STEPS[step];
  const last = step === ONBOARDING_STEPS.length - 1;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome tour"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-3xl bg-card p-8 text-center shadow-2xl ring-1 ring-border">
        <div className="text-6xl">{s.emoji}</div>
        <h2 className="mt-4 text-xl font-bold">{s.title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
        <div className="mt-5 flex items-center justify-center gap-1.5">
          {ONBOARDING_STEPS.map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-2 rounded-full transition-all",
                i === step ? "w-6 bg-primary" : "w-2 bg-border",
              )}
            />
          ))}
        </div>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={onDone}
            className="rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-accent"
          >
            Skip
          </button>
          <button
            onClick={() => (last ? onDone() : setStep((n) => n + 1))}
            className="rounded-xl bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:brightness-110"
          >
            {last ? "Start talking" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SubView({
  title,
  headStyle,
  onBack,
  children,
}: {
  title: string;
  headStyle?: React.CSSProperties;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <button
          onClick={onBack}
          className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-accent"
        >
          ← Back
        </button>
        <h1 className="rounded-xl px-3 py-1.5 text-xl font-bold sm:text-2xl" style={headStyle}>
          {title}
        </h1>
      </div>
      {children}
    </div>
  );
}

function SectionHeading({ title, icon }: { title: string; icon: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2 text-muted-foreground">
      {icon}
      <h2 className="text-sm font-medium uppercase tracking-wide">{title}</h2>
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-muted/50 p-8 text-center text-muted-foreground">
      {text}
    </div>
  );
}

export function toneStyle(tone: string): React.CSSProperties {
  return {
    backgroundColor: `var(--tone-${tone}-bg)`,
    color: `var(--tone-${tone}-fg)`,
  };
}

/* ------------------------------------------------- Scheduled SOS check-in */

/**
 * Gently asks the child "are you ok?" on the timer set in Settings.
 * Everything is local: nothing is sent anywhere, it just shows a call button
 * for the chosen contact when nobody answers.
 */
function CheckInPrompt({ voice, onOpenSos }: { voice: TTSSettings; onOpenSos: () => void }) {
  const { state, answerCheckIn } = useAAC();
  const ci = state.sosCheckIn;
  const [due, setDue] = useState(false);

  useEffect(() => {
    if (!ci.enabled) {
      setDue(false);
      return;
    }
    const tick = () => {
      const last = ci.lastCheckAt ?? Date.now();
      setDue(Date.now() - last >= ci.intervalMin * 60000);
    };
    tick();
    const t = window.setInterval(tick, 15000);
    return () => window.clearInterval(t);
  }, [ci.enabled, ci.intervalMin, ci.lastCheckAt]);

  useEffect(() => {
    if (due) speak("Are you ok? Tap I am ok, or ask for help.", voice);
  }, [due, voice]);

  if (!ci.enabled || !due) return null;
  const contact = state.sosContacts.find((c) => c.id === ci.contactId) ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Check in"
      className="fixed inset-0 z-40 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-3xl bg-card p-6 text-center shadow-2xl ring-1 ring-border">
        <span className="text-5xl">👋</span>
        <h2 className="mt-3 text-xl font-bold">Are you ok?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tap a button. Nobody is told unless you ask for help.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            onClick={() => {
              stopSpeaking();
              speak("I am ok.", voice);
              answerCheckIn();
            }}
            className="rounded-2xl bg-primary py-4 text-lg font-semibold text-primary-foreground hover:brightness-110"
          >
            👍 I am ok
          </button>
          {contact && (
            <a
              href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
              onClick={() => {
                stopSpeaking();
                answerCheckIn();
              }}
              className="flex items-center justify-center gap-2 rounded-2xl bg-secondary py-4 text-lg font-semibold hover:bg-accent"
            >
              <Phone className="h-5 w-5" /> Call {contact.name}
            </a>
          )}
          <button
            onClick={() => {
              stopSpeaking();
              answerCheckIn();
              onOpenSos();
            }}
            style={toneStyle("emergency")}
            className="rounded-2xl py-4 text-lg font-semibold hover:brightness-110"
          >
            🆘 I need help
          </button>
        </div>
      </div>
    </div>
  );
}
