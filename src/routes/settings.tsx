import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Lock, Plus, Trash2, Volume2 } from "lucide-react";
import { useAAC, type Card } from "@/lib/aac-store";
import { getVoices, speak } from "@/lib/tts";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Parent Area — TalkTiles" },
      { name: "description", content: "Manage cards, voice, and safety settings for TalkTiles." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { state } = useAAC();
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [error, setError] = useState(false);

  if (!unlocked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-4">
        <div className="w-full max-w-sm rounded-3xl bg-card p-8 shadow-lg ring-1 ring-border">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold">Parent area</h1>
            <p className="text-sm text-muted-foreground">
              Enter the PIN to manage cards and settings.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (pinInput === state.pin) {
                setUnlocked(true);
                setError(false);
              } else {
                setError(true);
              }
            }}
            className="space-y-3"
          >
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN"
              className="w-full rounded-2xl border border-input bg-background px-4 py-3 text-center text-2xl tracking-widest outline-none ring-ring focus:ring-2"
            />
            {error && (
              <p className="text-center text-sm text-destructive">Incorrect PIN. Try again.</p>
            )}
            <button
              type="submit"
              className="w-full rounded-2xl bg-primary py-3 font-semibold text-primary-foreground hover:brightness-110"
            >
              Unlock
            </button>
            <Link
              to="/"
              className="block text-center text-sm text-muted-foreground hover:underline"
            >
              ← Back to board
            </Link>
            <p className="pt-2 text-center text-xs text-muted-foreground">
              Default PIN is <span className="font-mono">1234</span>. Change it below after
              unlocking.
            </p>
          </form>
        </div>
      </div>
    );
  }

  return <ParentDashboard onLock={() => setUnlocked(false)} />;
}

type Tab = "cards" | "quick" | "voice" | "usage" | "security";

function ParentDashboard({ onLock }: { onLock: () => void }) {
  const [tab, setTab] = useState<Tab>("cards");
  const navigate = useNavigate();

  const tabs: { id: Tab; label: string }[] = [
    { id: "cards", label: "Cards" },
    { id: "quick", label: "Quick phrases" },
    { id: "voice", label: "Voice" },
    { id: "usage", label: "Usage" },
    { id: "security", label: "Security" },
  ];

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <button
            onClick={() => navigate({ to: "/" })}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            <ArrowLeft className="h-4 w-4" /> Back to board
          </button>
          <h1 className="text-lg font-bold">Parent area</h1>
          <button
            onClick={onLock}
            className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            <Lock className="h-4 w-4" /> Lock
          </button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 pb-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={
                "shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition " +
                (tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent")
              }
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {tab === "cards" && <CardsTab />}
        {tab === "quick" && <QuickTab />}
        {tab === "voice" && <VoiceTab />}
        {tab === "usage" && <UsageTab />}
        {tab === "security" && <SecurityTab />}
      </main>
    </div>
  );
}

function CardsTab() {
  const { state, addCard, deleteCard } = useAAC();
  const [catId, setCatId] = useState(state.categories[0]?.id ?? "");
  const [label, setLabel] = useState("");
  const [emoji, setEmoji] = useState("");

  const cards = state.cards.filter((c) => c.categoryId === catId);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-card p-5 ring-1 ring-border">
        <h2 className="mb-3 text-lg font-semibold">Add a new card</h2>
        <div className="flex flex-wrap gap-2">
          <select
            value={catId}
            onChange={(e) => setCatId(e.target.value)}
            className="rounded-xl border border-input bg-background px-3 py-2"
          >
            {state.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            placeholder="Emoji e.g. 🐶"
            className="w-28 rounded-xl border border-input bg-background px-3 py-2 text-center text-xl"
          />
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Word or short phrase"
            className="flex-1 rounded-xl border border-input bg-background px-3 py-2"
          />
          <button
            onClick={() => {
              if (!label.trim() || !emoji.trim()) return;
              addCard({ label: label.trim(), emoji: emoji.trim(), categoryId: catId });
              setLabel("");
              setEmoji("");
            }}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Cards in this category ({cards.length})
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {cards.map((card) => (
            <CardEditRow key={card.id} card={card} onDelete={() => deleteCard(card.id)} />
          ))}
        </div>
      </div>
    </div>
  );
}

function CardEditRow({ card, onDelete }: { card: Card; onDelete: () => void }) {
  const { state, updateCard } = useAAC();
  return (
    <div className="rounded-2xl bg-card p-3 ring-1 ring-border">
      <div className="mb-2 flex items-center gap-2">
        <input
          value={card.emoji}
          onChange={(e) => updateCard(card.id, { emoji: e.target.value })}
          className="w-14 rounded-lg border border-input bg-background px-2 py-1 text-center text-2xl"
        />
        <input
          value={card.label}
          onChange={(e) => updateCard(card.id, { label: e.target.value })}
          className="flex-1 rounded-lg border border-input bg-background px-2 py-1"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => speak(card.label, state.tts)}
          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-secondary px-2 py-1.5 text-sm hover:bg-accent"
        >
          <Volume2 className="h-4 w-4" /> Test
        </button>
        <button
          onClick={onDelete}
          className="flex items-center justify-center gap-1 rounded-lg bg-destructive/10 px-2 py-1.5 text-sm text-destructive hover:bg-destructive/20"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function QuickTab() {
  const { state, addQuick, deleteQuick } = useAAC();
  const [label, setLabel] = useState("");
  const [emoji, setEmoji] = useState("");
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-card p-5 ring-1 ring-border">
        <h2 className="mb-3 text-lg font-semibold">Add a quick phrase</h2>
        <div className="flex flex-wrap gap-2">
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            placeholder="Emoji"
            className="w-28 rounded-xl border border-input bg-background px-3 py-2 text-center text-xl"
          />
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. I want a hug"
            className="flex-1 rounded-xl border border-input bg-background px-3 py-2"
          />
          <button
            onClick={() => {
              if (!label.trim() || !emoji.trim()) return;
              addQuick({ label: label.trim(), emoji: emoji.trim() });
              setLabel("");
              setEmoji("");
            }}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>
      <ul className="divide-y divide-border rounded-2xl bg-card ring-1 ring-border">
        {state.quickPhrases.map((q) => (
          <li key={q.id} className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{q.emoji}</span>
              <span>{q.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => speak(q.label)}
                className="rounded-lg bg-secondary px-3 py-1.5 text-sm hover:bg-accent"
              >
                Test
              </button>
              <button
                onClick={() => deleteQuick(q.id)}
                className="rounded-lg bg-destructive/10 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/20"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function VoiceTab() {
  const { state, setTTS } = useAAC();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const load = () => setVoices(getVoices());
    load();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  return (
    <div className="max-w-xl space-y-6 rounded-2xl bg-card p-6 ring-1 ring-border">
      <div>
        <label className="mb-2 block text-sm font-medium">Voice</label>
        <select
          value={state.tts.voiceURI ?? ""}
          onChange={(e) => setTTS({ ...state.tts, voiceURI: e.target.value || null })}
          className="w-full rounded-xl border border-input bg-background px-3 py-2"
        >
          <option value="">Device default</option>
          {voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium">
          Speed: {state.tts.rate.toFixed(2)}
        </label>
        <input
          type="range"
          min={0.5}
          max={1.5}
          step={0.05}
          value={state.tts.rate}
          onChange={(e) => setTTS({ ...state.tts, rate: parseFloat(e.target.value) })}
          className="w-full"
        />
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium">
          Pitch: {state.tts.pitch.toFixed(2)}
        </label>
        <input
          type="range"
          min={0.5}
          max={1.5}
          step={0.05}
          value={state.tts.pitch}
          onChange={(e) => setTTS({ ...state.tts, pitch: parseFloat(e.target.value) })}
          className="w-full"
        />
      </div>
      <button
        onClick={() => speak("Hello, I am your voice.", state.tts)}
        className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
      >
        <Volume2 className="h-4 w-4" /> Test voice
      </button>
    </div>
  );
}

function UsageTab() {
  const { state, clearUsage } = useAAC();
  const rows = useMemo(() => {
    const all = [...state.cards, ...state.quickPhrases.map((q) => ({ ...q, categoryId: "quick" }))];
    return all
      .map((c) => ({ ...c, count: state.usage[c.id] ?? 0 }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 30);
  }, [state.cards, state.quickPhrases, state.usage]);

  return (
    <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Most used words</h2>
        <button
          onClick={clearUsage}
          className="rounded-xl bg-secondary px-3 py-1.5 text-sm hover:bg-accent"
        >
          Reset counts
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No usage yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between py-2">
              <span className="flex items-center gap-3">
                <span className="text-2xl">{r.emoji}</span>
                <span className="capitalize">{r.label}</span>
              </span>
              <span className="rounded-full bg-secondary px-3 py-0.5 text-sm font-medium">
                {r.count}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        All data stays on this device. Nothing is uploaded.
      </p>
    </div>
  );
}

function SecurityTab() {
  const { state, setPin, resetAll } = useAAC();
  const [pin1, setPin1] = useState("");
  const [pin2, setPin2] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="max-w-xl space-y-6">
      <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="mb-3 text-lg font-semibold">Change parent PIN</h2>
        <div className="space-y-2">
          <input
            type="password"
            inputMode="numeric"
            value={pin1}
            onChange={(e) => setPin1(e.target.value)}
            placeholder="New PIN"
            className="w-full rounded-xl border border-input bg-background px-3 py-2"
          />
          <input
            type="password"
            inputMode="numeric"
            value={pin2}
            onChange={(e) => setPin2(e.target.value)}
            placeholder="Confirm new PIN"
            className="w-full rounded-xl border border-input bg-background px-3 py-2"
          />
          <button
            onClick={() => {
              if (pin1.length < 4) return setMsg("PIN should be at least 4 digits.");
              if (pin1 !== pin2) return setMsg("PINs do not match.");
              setPin(pin1);
              setPin1("");
              setPin2("");
              setMsg("PIN updated.");
            }}
            className="rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
          >
            Save PIN
          </button>
          {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
          <p className="text-xs text-muted-foreground">Current PIN length: {state.pin.length}</p>
        </div>
      </div>

      <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="mb-2 text-lg font-semibold">Privacy</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Cards, favorites, and usage stay on this device only.</li>
          <li>No accounts, no ads, no third-party tracking.</li>
          <li>The parent area is protected by a local PIN.</li>
        </ul>
      </div>

      <div className="rounded-2xl bg-card p-6 ring-1 ring-destructive/40">
        <h2 className="mb-2 text-lg font-semibold text-destructive">Reset everything</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          This deletes all custom cards, favorites, usage, and restores the default PIN.
        </p>
        <button
          onClick={() => {
            if (confirm("Reset TalkTiles to defaults? This cannot be undone.")) resetAll();
          }}
          className="rounded-xl bg-destructive px-4 py-2 font-medium text-destructive-foreground hover:brightness-110"
        >
          Reset all data
        </button>
      </div>
    </div>
  );
}
