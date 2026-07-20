import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  Lock,
  LogOut,
  Palette,
  Plus,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import { useAAC, type Card, type Density, type UILang } from "@/lib/aac-store";
import { getVoices, speak } from "@/lib/tts";
import { THEMES, type ThemeId } from "@/lib/themes";
import { useAuth, validatePassword } from "@/lib/auth-store";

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
            <Link to="/" className="block text-center text-sm text-muted-foreground hover:underline">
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

type Tab =
  | "cards"
  | "quick"
  | "voice"
  | "appearance"
  | "language"
  | "usage"
  | "backup"
  | "account"
  | "security";

function ParentDashboard({ onLock }: { onLock: () => void }) {
  const [tab, setTab] = useState<Tab>("cards");
  const navigate = useNavigate();

  const tabs: { id: Tab; label: string }[] = [
    { id: "cards", label: "Cards" },
    { id: "quick", label: "Quick phrases" },
    { id: "voice", label: "Voice" },
    { id: "appearance", label: "Appearance" },
    { id: "language", label: "Language" },
    { id: "usage", label: "Usage" },
    { id: "backup", label: "Backup" },
    { id: "account", label: "Account" },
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
        {tab === "appearance" && <AppearanceTab />}
        {tab === "language" && <LanguageTab />}
        {tab === "usage" && <UsageTab />}
        {tab === "backup" && <BackupTab />}
        {tab === "account" && <AccountTab />}
        {tab === "security" && <SecurityTab />}
      </main>
    </div>
  );
}

function CardsTab() {
  const { state, addCard, deleteCard, toggleLock } = useAAC();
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
            <CardEditRow
              key={card.id}
              card={card}
              locked={state.lockedCards.includes(card.id)}
              onToggleLock={() => toggleLock(card.id)}
              onDelete={() => {
                if (state.lockedCards.includes(card.id)) {
                  alert("This card is locked. Unlock it first.");
                  return;
                }
                deleteCard(card.id);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function CardEditRow({
  card,
  locked,
  onDelete,
  onToggleLock,
}: {
  card: Card;
  locked: boolean;
  onDelete: () => void;
  onToggleLock: () => void;
}) {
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
          onClick={onToggleLock}
          title={locked ? "Unlock" : "Lock"}
          className={
            "flex items-center justify-center rounded-lg px-2 py-1.5 text-sm " +
            (locked
              ? "bg-primary/15 text-primary"
              : "bg-secondary text-muted-foreground hover:bg-accent")
          }
        >
          <Lock className="h-4 w-4" />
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
  const { state, setTTS, setAutoSpeak } = useAAC();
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
        <label className="mb-2 block text-sm font-medium">Speed: {state.tts.rate.toFixed(2)}</label>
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
        <label className="mb-2 block text-sm font-medium">Pitch: {state.tts.pitch.toFixed(2)}</label>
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
      <ToggleRow
        label="Speak each card as it's tapped"
        checked={state.autoSpeak}
        onChange={setAutoSpeak}
      />
      <button
        onClick={() => speak("Hello, I am your voice.", state.tts)}
        className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
      >
        <Volume2 className="h-4 w-4" /> Test voice
      </button>
    </div>
  );
}

function AppearanceTab() {
  const { state, setTheme, setDensity, setShowLabels } = useAAC();
  const densities: { id: Density; label: string; hint: string }[] = [
    { id: "cozy", label: "Cozy", hint: "Fewer, bigger buttons" },
    { id: "regular", label: "Regular", hint: "Balanced" },
    { id: "dense", label: "Dense", hint: "More on screen" },
  ];
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
        <div className="mb-4 flex items-center gap-2">
          <Palette className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Background theme</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id as ThemeId)}
              className={
                "group flex flex-col overflow-hidden rounded-2xl border text-left transition " +
                (state.theme === t.id
                  ? "border-primary ring-2 ring-primary/40"
                  : "border-border hover:border-primary/50")
              }
            >
              <div className="flex h-16">
                {t.swatches.map((c, i) => (
                  <div key={i} className="flex-1" style={{ backgroundColor: c }} />
                ))}
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <div>
                  <div className="text-sm font-semibold">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.preview}</div>
                </div>
                {state.theme === t.id && <Check className="h-4 w-4 text-primary" />}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="mb-3 text-lg font-semibold">Button size</h2>
        <div className="grid grid-cols-3 gap-2">
          {densities.map((d) => (
            <button
              key={d.id}
              onClick={() => setDensity(d.id)}
              className={
                "rounded-xl border px-3 py-3 text-left transition " +
                (state.density === d.id
                  ? "border-primary bg-primary/10"
                  : "border-input hover:bg-accent")
              }
            >
              <div className="text-sm font-semibold">{d.label}</div>
              <div className="text-xs text-muted-foreground">{d.hint}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
        <ToggleRow
          label="Show word labels under pictures"
          checked={state.showLabels}
          onChange={setShowLabels}
        />
      </div>
    </div>
  );
}

const LANG_LIST: { id: UILang; name: string; hint: string }[] = [
  { id: "en", name: "English", hint: "en-*" },
  { id: "es", name: "Español", hint: "es-*" },
  { id: "fr", name: "Français", hint: "fr-*" },
  { id: "de", name: "Deutsch", hint: "de-*" },
  { id: "hi", name: "हिन्दी", hint: "hi-*" },
];

function LanguageTab() {
  const { state, setUILang, setTTS } = useAAC();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const load = () => setVoices(getVoices());
    load();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  const matches = voices.filter((v) => v.lang.toLowerCase().startsWith(state.uiLang));

  return (
    <div className="max-w-xl space-y-6">
      <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="mb-3 text-lg font-semibold">Preferred language</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {LANG_LIST.map((l) => (
            <button
              key={l.id}
              onClick={() => setUILang(l.id)}
              className={
                "rounded-xl border px-3 py-2 text-left transition " +
                (state.uiLang === l.id
                  ? "border-primary bg-primary/10"
                  : "border-input hover:bg-accent")
              }
            >
              <div className="text-sm font-semibold">{l.name}</div>
              <div className="text-xs text-muted-foreground">{l.hint}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
        <h3 className="mb-2 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Voices available on this device ({matches.length})
        </h3>
        {matches.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No matching voice installed. Card labels will still speak with the default voice.
          </p>
        ) : (
          <div className="space-y-2">
            {matches.map((v) => (
              <button
                key={v.voiceURI}
                onClick={() => setTTS({ ...state.tts, voiceURI: v.voiceURI })}
                className={
                  "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left " +
                  (state.tts.voiceURI === v.voiceURI
                    ? "border-primary bg-primary/10"
                    : "border-input hover:bg-accent")
                }
              >
                <span className="text-sm">
                  {v.name} <span className="text-muted-foreground">({v.lang})</span>
                </span>
                {state.tts.voiceURI === v.voiceURI && <Check className="h-4 w-4 text-primary" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function UsageTab() {
  const { state, clearUsage } = useAAC();
  const rows = useMemo(() => {
    const all = [
      ...state.cards,
      ...state.quickPhrases.map((q) => ({ ...q, categoryId: "quick" })),
    ];
    return all
      .map((c) => ({ ...c, count: state.usage[c.id] ?? 0 }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [state.cards, state.quickPhrases, state.usage]);
  const max = rows[0]?.count ?? 1;
  const total = rows.reduce((n, r) => n + r.count, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Words spoken" value={total} />
        <Stat label="Unique cards used" value={rows.length} />
        <Stat label="Top word" value={rows[0]?.label ?? "—"} />
      </div>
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
          <ul className="space-y-2">
            {rows.slice(0, 30).map((r) => (
              <li key={r.id} className="flex items-center gap-3">
                <span className="w-8 text-xl">{r.emoji}</span>
                <span className="w-32 shrink-0 truncate text-sm capitalize">{r.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(r.count / max) * 100}%` }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right text-sm font-medium">{r.count}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          All data stays on this device. Nothing is uploaded.
        </p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 truncate text-2xl font-semibold">{value}</div>
    </div>
  );
}

function BackupTab() {
  const { exportData, importData } = useAAC();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const doExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `talktiles-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg("Backup downloaded.");
  };

  const doImport = async (file: File) => {
    try {
      const text = await file.text();
      importData(text);
      setMsg("Backup restored.");
    } catch {
      setMsg("Could not read that file.");
    }
  };

  return (
    <div className="max-w-xl space-y-4 rounded-2xl bg-card p-6 ring-1 ring-border">
      <h2 className="text-lg font-semibold">Backup & restore</h2>
      <p className="text-sm text-muted-foreground">
        Save a copy of all cards, favorites, phrases, and settings — then move it to another device
        or restore later.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={doExport}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
        >
          <Download className="h-4 w-4" /> Export backup
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 rounded-xl bg-secondary px-4 py-2 font-medium hover:bg-accent"
        >
          <Upload className="h-4 w-4" /> Import backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) doImport(f);
            e.currentTarget.value = "";
          }}
        />
      </div>
      {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
    </div>
  );
}

function AccountTab() {
  const { state, logout, changePassword, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const rules = validatePassword(pw);

  return (
    <div className="max-w-xl space-y-6">
      <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="mb-3 text-lg font-semibold">Signed in as</h2>
        {state.user ? (
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-medium">{state.user.name}</div>
              <div className="text-sm text-muted-foreground">{state.user.email}</div>
              <div className="mt-1 inline-block rounded-full bg-secondary px-2 py-0.5 text-xs capitalize text-secondary-foreground">
                {state.user.role}
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                navigate({ to: "/auth" });
              }}
              className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-sm font-medium hover:bg-accent"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Not signed in.</p>
        )}
      </div>

      <div className="rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="mb-3 text-lg font-semibold">Change password</h2>
        <div className="space-y-2">
          <input
            type="password"
            value={cur}
            onChange={(e) => setCur(e.target.value)}
            placeholder="Current password"
            className="w-full rounded-xl border border-input bg-background px-3 py-2"
          />
          <input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="New password"
            className="w-full rounded-xl border border-input bg-background px-3 py-2"
          />
          <input
            type="password"
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
            placeholder="Confirm new password"
            className="w-full rounded-xl border border-input bg-background px-3 py-2"
          />
          {pw && (
            <ul className="grid grid-cols-2 gap-1.5 rounded-xl bg-muted/60 p-3 text-xs">
              {[
                { ok: pw.length >= 8, label: "8+ characters" },
                { ok: /[A-Z]/.test(pw), label: "Uppercase letter" },
                { ok: /\d/.test(pw), label: "Number" },
                {
                  ok: /[!@#$%^&*(),.?":{}|<>_\-+=/\\[\]~`';]/.test(pw),
                  label: "Special character",
                },
              ].map((c) => (
                <li
                  key={c.label}
                  className={
                    "flex items-center gap-1.5 " +
                    (c.ok ? "text-primary" : "text-muted-foreground")
                  }
                >
                  <span
                    className={
                      "inline-block h-1.5 w-1.5 rounded-full " +
                      (c.ok ? "bg-primary" : "bg-muted-foreground/40")
                    }
                  />
                  {c.label}
                </li>
              ))}
            </ul>
          )}
          <button
            onClick={async () => {
              setErr(null);
              setMsg(null);
              if (pw !== pw2) return setErr("Passwords do not match.");
              if (rules.length) return setErr("New password does not meet all rules.");
              try {
                await changePassword(cur, pw);
                setCur("");
                setPw("");
                setPw2("");
                setMsg("Password updated.");
              } catch (e) {
                setErr((e as Error).message);
              }
            }}
            className="rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
          >
            Update password
          </button>
          {msg && <p className="text-sm text-primary">{msg}</p>}
          {err && <p className="text-sm text-destructive">{err}</p>}
        </div>
      </div>

      <div className="rounded-2xl bg-card p-6 ring-1 ring-destructive/40">
        <h2 className="mb-2 text-lg font-semibold text-destructive">Delete account</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Removes the account from this device. Board data and cards stay unless you reset them.
        </p>
        <button
          onClick={() => {
            if (confirm("Delete this account? You'll need to sign up again to use TalkTiles.")) {
              deleteAccount();
              navigate({ to: "/auth" });
            }
          }}
          className="rounded-xl bg-destructive px-4 py-2 font-medium text-destructive-foreground hover:brightness-110"
        >
          Delete account
        </button>
      </div>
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
          <li>Passwords are stored as a SHA-256 hash on this device.</li>
        </ul>
      </div>

      <div className="rounded-2xl bg-card p-6 ring-1 ring-destructive/40">
        <h2 className="mb-2 text-lg font-semibold text-destructive">Reset everything</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Deletes all custom cards, favorites, usage, theme, and restores the default PIN.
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

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span className="text-sm font-medium">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={
          "relative h-6 w-11 rounded-full transition " + (checked ? "bg-primary" : "bg-muted")
        }
      >
        <span
          className={
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition " +
            (checked ? "left-5" : "left-0.5")
          }
        />
      </button>
    </label>
  );
}
