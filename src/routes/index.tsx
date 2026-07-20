import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Volume2,
  Delete,
  X,
  Star,
  Home,
  Settings as SettingsIcon,
  Siren,
  Heart,
  Zap,
} from "lucide-react";
import { useAAC, type Card } from "@/lib/aac-store";
import { speak, stopSpeaking } from "@/lib/tts";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TalkTiles — A gentle AAC board for non-verbal kids" },
      {
        name: "description",
        content:
          "TalkTiles is a calm, symbol-based communication board that speaks aloud for children who don't use words yet.",
      },
      { property: "og:title", content: "TalkTiles — Voice for every child" },
      {
        property: "og:description",
        content:
          "Tap pictures to build sentences and speak. Custom cards, favorites, and a locked parent area.",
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

function BoardPage() {
  const { state, recordUsage, toggleFavorite } = useAAC();
  const [view, setView] = useState<View>({ kind: "home" });
  const [sentence, setSentence] = useState<Card[]>([]);

  const addToSentence = (card: Card) => {
    setSentence((s) => [...s, card]);
    recordUsage(card.id);
    speak(card.label, state.tts);
  };

  const speakSentence = () => {
    if (sentence.length === 0) return;
    speak(sentence.map((c) => c.label).join(" "), state.tts);
  };

  const clearSentence = () => {
    stopSpeaking();
    setSentence([]);
  };

  const backspace = () => setSentence((s) => s.slice(0, -1));

  const cardsIn = (categoryId: string) =>
    state.cards.filter((c) => c.categoryId === categoryId);

  const favoriteCards = useMemo(
    () => state.cards.filter((c) => state.favorites.includes(c.id)),
    [state.cards, state.favorites],
  );

  return (
    <div className="min-h-dvh flex flex-col bg-background">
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
                  onClick={() => speak(c.label, state.tts)}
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
          {state.quickPhrases.map((q) => (
            <button
              key={q.id}
              onClick={() => {
                recordUsage(q.id);
                speak(q.label, state.tts);
              }}
              className="flex shrink-0 items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-sm ring-1 ring-border hover:brightness-105 sm:text-base"
            >
              <span className="text-lg">{q.emoji}</span>
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 sm:px-4">
        {view.kind === "home" && (
          <>
            <SectionHeading title="Choose a topic" icon={<Home className="h-5 w-5" />} />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {state.categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setView({ kind: "category", id: cat.id })}
                  style={toneStyle(cat.tone)}
                  className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl p-4 text-center shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span className="text-6xl sm:text-7xl">{cat.emoji}</span>
                  <span className="text-lg font-semibold sm:text-xl">{cat.name}</span>
                </button>
              ))}
              <button
                onClick={() => setView({ kind: "favorites" })}
                className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl bg-card p-4 text-center shadow-sm ring-1 ring-border transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <Heart className="h-14 w-14 text-primary sm:h-16 sm:w-16" fill="currentColor" />
                <span className="text-lg font-semibold sm:text-xl">Favorites</span>
              </button>
              <button
                onClick={() => setView({ kind: "emergency" })}
                style={toneStyle("emergency")}
                className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl p-4 text-center shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <Siren className="h-14 w-14 sm:h-16 sm:w-16" />
                <span className="text-lg font-semibold sm:text-xl">Emergency</span>
              </button>
            </div>
          </>
        )}

        {view.kind === "category" && (
          <CategoryView
            categoryId={view.id}
            cards={cardsIn(view.id)}
            categoryName={state.categories.find((c) => c.id === view.id)?.name ?? ""}
            tone={state.categories.find((c) => c.id === view.id)?.tone ?? "needs"}
            favorites={state.favorites}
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
                onPick={addToSentence}
                onFav={toggleFavorite}
              />
            )}
          </SubView>
        )}

        {view.kind === "emergency" && (
          <SubView title="Emergency" onBack={() => setView({ kind: "home" })}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {EMERGENCY_ITEMS.map((e) => (
                <button
                  key={e.label}
                  onClick={() => {
                    speak(e.label, state.tts);
                  }}
                  style={toneStyle("emergency")}
                  className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl p-4 text-center shadow-md hover:brightness-110 active:scale-95"
                >
                  <span className="text-6xl">{e.emoji}</span>
                  <span className="text-lg font-semibold">{e.label}</span>
                </button>
              ))}
            </div>
          </SubView>
        )}
      </main>

      {/* Footer bar */}
      <footer className="border-t border-border bg-card/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <button
            onClick={() => setView({ kind: "home" })}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            <Home className="h-5 w-5" /> Home
          </button>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Zap className="h-3.5 w-3.5" /> TalkTiles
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
  tone,
  cards,
  favorites,
  onBack,
  onPick,
  onFav,
}: {
  categoryId: string;
  categoryName: string;
  tone: string;
  cards: Card[];
  favorites: string[];
  onBack: () => void;
  onPick: (c: Card) => void;
  onFav: (id: string) => void;
}) {
  void categoryId;
  return (
    <SubView title={categoryName} tone={tone} onBack={onBack}>
      {cards.length === 0 ? (
        <EmptyHint text="No cards here yet. Add some from the parent area." />
      ) : (
        <CardGrid cards={cards} favorites={favorites} onPick={onPick} onFav={onFav} />
      )}
    </SubView>
  );
}

function CardGrid({
  cards,
  favorites,
  onPick,
  onFav,
}: {
  cards: Card[];
  favorites: string[];
  onPick: (c: Card) => void;
  onFav: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {cards.map((card) => {
        const fav = favorites.includes(card.id);
        return (
          <div key={card.id} className="relative">
            <button
              onClick={() => onPick(card)}
              className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-3xl bg-card p-3 shadow-sm ring-1 ring-border transition-transform hover:scale-[1.02] active:scale-[0.97]"
            >
              <span className="text-5xl sm:text-6xl">{card.emoji}</span>
              <span className="text-base font-semibold capitalize sm:text-lg">{card.label}</span>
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

function SubView({
  title,
  tone,
  onBack,
  children,
}: {
  title: string;
  tone?: string;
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
        <h1
          className="rounded-xl px-3 py-1.5 text-xl font-bold sm:text-2xl"
          style={tone ? toneStyle(tone) : undefined}
        >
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

function toneStyle(tone: string): React.CSSProperties {
  return {
    backgroundColor: `var(--tone-${tone}-bg)`,
    color: `var(--tone-${tone}-fg)`,
  };
}
