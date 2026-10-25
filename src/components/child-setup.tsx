import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Siren, Trash2, UserPlus } from "lucide-react";
import { useAAC, audit } from "@/lib/aac-store";
import { useAuth } from "@/lib/auth-store";
import { defaultA11y, type A11ySettings } from "@/lib/a11y";
import { VOICE_TONES, defaultTTS, SPEECH_LANGS } from "@/lib/tts";

/* ------------------------------------------------ Build a child from needs */

const NEEDS: { id: string; label: string; emoji: string; template?: string; folder?: string }[] = [
  { id: "basic", label: "Basic needs (eat, drink, toilet)", emoji: "🍎", template: "mealtime" },
  { id: "school", label: "School and learning", emoji: "🏫", folder: "learning" },
  { id: "health", label: "Pain, doctor and body", emoji: "🩺", folder: "health" },
  { id: "routine", label: "Home routine", emoji: "🏠", folder: "everyday" },
  { id: "core", label: "First words only (yes / no / help)", emoji: "👍", template: "starter-core" },
];

const ABILITIES: { id: keyof A11ySettings; label: string }[] = [
  { id: "highContrast", label: "Low vision — high contrast" },
  { id: "bigText", label: "Needs bigger text" },
  { id: "simplifiedLabels", label: "Not reading yet — one-word labels" },
  { id: "reduceMotion", label: "Sensitive to movement" },
];

export function NeedsBuilderPanel() {
  const { addChildFromNeeds } = useAAC();
  const { role } = useAuth();
  const [name, setName] = useState("");
  const [age, setAge] = useState("6");
  const [need, setNeed] = useState("basic");
  const [a11y, setA11y] = useState<A11ySettings>({ ...defaultA11y });
  const [lang, setLang] = useState("");
  const [tone, setTone] = useState("friendly");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const create = () => {
    const n = name.trim();
    const childAge = Number(age);
    const nd = NEEDS.find((x) => x.id === need);
    const t = VOICE_TONES.find((x) => x.id === tone);
    if (!n) {
      setError("Enter the child's name.");
      return;
    }
    if (!Number.isInteger(childAge) || childAge < 1 || childAge > 18) {
      setError("Enter an age from 1 to 18.");
      return;
    }
    if (!nd || !t) {
      setError("Choose a need and voice tone before creating the board.");
      return;
    }
    const young = childAge < 5;
    addChildFromNeeds({
      name: n,
      emoji: young ? "👶" : "🧒",
      a11y: { ...a11y, simplifiedLabels: a11y.simplifiedLabels || young },
      voice: { ...defaultTTS, rate: t.rate, pitch: t.pitch, lang: lang || null },
      templateId: nd.template ?? null,
      templateFolder: nd.folder ?? null,
    });
    audit(role ?? "unknown", `Created child account "${n}" from needs: ${nd.label}`, "account");
    setDone(n);
    setError(null);
    setName("");
  };

  return (
    <section className="rounded-3xl bg-card p-6 ring-1 ring-border">
      <h2 className="mb-1 flex items-center gap-2 text-lg font-bold">
        <UserPlus className="h-5 w-5 text-primary" /> Build a board from a child's needs
      </h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Answer a few questions and we'll create the child's account with the right words, voice
        and accessibility settings.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          create();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setDone(null);
              setError(null);
            }}
            placeholder="Child's name"
            aria-label="Child's name"
            className="rounded-xl border border-input bg-background px-3 py-2"
          />
          <label className="flex items-center gap-2 text-sm">
            Age
            <input
            type="number"
            min={1}
            max={18}
            step={1}
            value={age}
            onChange={(e) => {
              setAge(e.target.value);
              setDone(null);
              setError(null);
            }}
            aria-label="Age"
            className="w-20 rounded-xl border border-input bg-background px-3 py-2"
          />
          </label>
        </div>
        <h3 className="mt-4 mb-2 text-sm font-semibold">Most important to say</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {NEEDS.map((n) => (
            <label
              key={n.id}
              className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${need === n.id ? "border-primary bg-primary/10" : "border-input"}`}
            >
              <input type="radio" name="need" checked={need === n.id} onChange={() => setNeed(n.id)} />
              <span>{n.emoji}</span> {n.label}
            </label>
          ))}
        </div>
        <h3 className="mt-4 mb-2 text-sm font-semibold">Access needs</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {ABILITIES.map((a) => (
            <label key={a.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={a11y[a.id]}
                onChange={(e) => setA11y({ ...a11y, [a.id]: e.target.checked })}
              />
              {a.label}
            </label>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Voice language" className="rounded-xl border border-input bg-background px-3 py-2 text-sm">
            {SPEECH_LANGS.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
          <select value={tone} onChange={(e) => setTone(e.target.value)} aria-label="Voice tone" className="rounded-xl border border-input bg-background px-3 py-2 text-sm">
            {VOICE_TONES.map((t) => (
              <option key={t.id} value={t.id}>{t.name} — {t.hint}</option>
            ))}
          </select>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        <button
          type="submit"
          className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Create child account
        </button>
      </form>
      {done && (
        <p className="mt-2 text-sm text-primary">{done}'s board is ready and now active on the board.</p>
      )}
    </section>
  );
}

/* ------------------------------------------------ Escalation plan editor */

export function SosEscalationPanel() {
  const {
    state,
    setSosEscalationEnabled,
    addEscalationStep,
    updateEscalationStep,
    deleteEscalationStep,
  } = useAAC();
  const { role } = useAuth();
  const esc = state.sosEscalation;
  const who = role ?? "unknown";
  /** Delay drafts, so typing a new delay doesn't reorder the list mid-edit. */
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  /** The list is always shown in activation order — soonest step first. */
  const sorted = [...esc.steps].sort((a, b) => a.afterMin - b.afterMin);

  const move = (i: number, d: -1 | 1) => {
    const a = sorted[i];
    const b = sorted[i + d];
    if (!a || !b) return;
    if (a.afterMin === b.afterMin) {
      // Same delay: nudge one minute so the reorder is still visible.
      if (d === -1) {
        if (b.afterMin > 0) updateEscalationStep(a.id, { afterMin: b.afterMin - 1 });
        else updateEscalationStep(b.id, { afterMin: 1 });
      } else {
        updateEscalationStep(b.id, { afterMin: a.afterMin + 1 });
      }
    } else {
      updateEscalationStep(a.id, { afterMin: b.afterMin });
      updateEscalationStep(b.id, { afterMin: a.afterMin });
    }
    audit(who, `Moved SOS escalation step ${i + 1} ${d === -1 ? "up" : "down"}`, "sos");
  };

  const commitDelay = (id: string) => {
    const v = drafts[id];
    if (v === undefined) return;
    updateEscalationStep(id, { afterMin: Math.max(0, Math.floor(Number(v) || 0)) });
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  return (
    <section className="rounded-3xl bg-card p-6 ring-1 ring-border">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Siren className="h-5 w-5 text-destructive" /> Emergency escalation plan
        </h2>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={esc.enabled}
            onChange={(e) => {
              setSosEscalationEnabled(e.target.checked);
              audit(who, `${e.target.checked ? "Enabled" : "Disabled"} SOS escalation`, "sos");
            }}
          />
          On
        </label>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        When SOS is pressed, each step turns on after its delay: the board says the note out loud
        and shows a call button for that contact.
      </p>
      {state.sosContacts.length === 0 && (
        <p className="mb-3 rounded-xl bg-muted px-3 py-2 text-xs">Add an SOS contact above first.</p>
      )}
      <ol className="space-y-2">
        {sorted.map((st, i) => (
          <li key={st.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-muted/50 p-3 ring-1 ring-border">
            <span className="w-6 text-sm font-bold">{i + 1}.</span>
            <label className="flex items-center gap-1 text-xs">
              after
              <input
                type="number"
                min={0}
                value={drafts[st.id] ?? String(st.afterMin)}
                onChange={(e) => setDrafts((prev) => ({ ...prev, [st.id]: e.target.value }))}
                onBlur={() => commitDelay(st.id)}
                className="w-16 rounded-lg border border-input bg-background px-2 py-1"
                aria-label={`Step ${i + 1} delay in minutes`}
              />
              min
            </label>
            <select
              value={st.contactId ?? ""}
              onChange={(e) => updateEscalationStep(st.id, { contactId: e.target.value || null })}
              className="rounded-lg border border-input bg-background px-2 py-1 text-sm"
              aria-label={`Step ${i + 1} contact`}
            >
              <option value="">No call</option>
              {state.sosContacts.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              value={st.note}
              onChange={(e) => updateEscalationStep(st.id, { note: e.target.value })}
              placeholder="What to say, e.g. Call Mum now"
              className="min-w-40 flex-1 rounded-lg border border-input bg-background px-2 py-1 text-sm"
              aria-label={`Step ${i + 1} note`}
            />
            <button onClick={() => move(i, -1)} aria-label="Move up" className="rounded-lg p-1 hover:bg-accent"><ArrowUp className="h-4 w-4" /></button>
            <button onClick={() => move(i, 1)} aria-label="Move down" className="rounded-lg p-1 hover:bg-accent"><ArrowDown className="h-4 w-4" /></button>
            <button
              onClick={() => {
                deleteEscalationStep(st.id);
                audit(who, `Removed SOS escalation step ${i + 1}`, "sos");
              }}
              aria-label="Delete step"
              className="rounded-lg p-1 text-destructive hover:bg-accent"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ol>
      <button
        onClick={() => {
          addEscalationStep();
          audit(who, "Added SOS escalation step", "sos");
        }}
        className="mt-3 flex items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-sm font-medium hover:bg-accent"
      >
        <Plus className="h-4 w-4" /> Add step
      </button>
    </section>
  );
}
