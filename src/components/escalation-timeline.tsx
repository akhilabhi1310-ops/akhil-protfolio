import { useEffect, useMemo, useState } from "react";
import { Phone, Siren } from "lucide-react";
import { useAAC, audit, callablePhone } from "@/lib/aac-store";
import { speak, type TTSSettings } from "@/lib/tts";

/** Steps already announced, keyed by emergency start time — survives remounts. */
const FIRED = new Set<string>();

/**
 * Runs the SOS escalation plan from `startedAt`. Each step activates after its
 * delay: it speaks its note, shows a call button, and writes an audit entry.
 */
export function EscalationTimeline({
  startedAt,
  voice,
  onStandDown,
  compact,
}: {
  startedAt: number;
  voice: TTSSettings;
  onStandDown: () => void;
  compact?: boolean;
}) {
  const { state } = useAAC();
  const [now, setNow] = useState(Date.now());
  /** Activation order is always by delay, whatever order the steps were saved in. */
  const steps = useMemo(
    () => [...state.sosEscalation.steps].sort((a, b) => a.afterMin - b.afterMin),
    [state.sosEscalation.steps],
  );

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!state.sosEscalation.enabled) return;
    steps.forEach((st, i) => {
      const key = `${startedAt}:${st.id}`;
      if (FIRED.has(key)) return;
      if (now - startedAt < st.afterMin * 60_000) return;
      FIRED.add(key);
      const ct = state.sosContacts.find((c) => c.id === st.contactId);
      const msg = st.note.trim() || (ct ? `Please call ${ct.name} now.` : "I still need help.");
      speak(msg, voice);
      audit("child", `SOS escalation step ${i + 1} activated${ct ? ` — ${ct.name}` : ""}`, "sos");
    });
  }, [now, startedAt, steps, state.sosContacts, voice]);

  if ((!state.sosEscalation.enabled || steps.length === 0) && !compact) return null;

  const elapsed = Math.max(0, Math.floor((now - startedAt) / 1000));
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  const active = steps.filter((s) => now - startedAt >= s.afterMin * 60_000);
  const current = active[active.length - 1];
  const currentContact = state.sosContacts.find((c) => c.id === current?.contactId);
  const currentHref = currentContact ? callablePhone(currentContact.phone) : null;

  if (compact) {
    return (
      <div
        role="status"
        className="fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-3 bg-destructive px-4 py-2 text-sm text-destructive-foreground"
      >
        <span className="flex items-center gap-2 font-semibold">
          <Siren className="h-4 w-4" /> Emergency active · {mm}:{ss}
          {state.sosEscalation.enabled && steps.length > 0 && ` · step ${active.length}/${steps.length}`}
        </span>
        <span className="flex items-center gap-2">
          {currentContact && currentHref && (
            <a
              href={currentHref}
              onClick={() => audit("child", `Called ${currentContact.name} from escalation`, "sos")}
              className="flex items-center gap-1 rounded-lg bg-card px-2 py-1 font-medium text-foreground"
            >
              <Phone className="h-3.5 w-3.5" /> {currentContact.name}
            </a>
          )}
          {currentContact && !currentHref && (
            <span className="text-xs opacity-90">{currentContact.name} — no number set</span>
          )}
          <button onClick={onStandDown} className="rounded-lg bg-card/20 px-2 py-1 font-medium">
            Stand down
          </button>
        </span>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-2xl bg-muted/50 p-3 ring-1 ring-border" aria-label="Escalation timeline">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Escalation plan</h3>
        <span className="font-mono text-xs text-muted-foreground">{mm}:{ss}</span>
      </div>
      <ol className="space-y-2">
        {steps.map((st, i) => {
          const on = now - startedAt >= st.afterMin * 60_000;
          const ct = state.sosContacts.find((c) => c.id === st.contactId);
          const href = ct ? callablePhone(ct.phone) : null;
          const left = Math.max(0, Math.ceil((startedAt + st.afterMin * 60_000 - now) / 1000));
          return (
            <li
              key={st.id}
              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ring-1 ${on ? "bg-destructive/10 ring-destructive/40" : "bg-card ring-border opacity-70"}`}
            >
              <span>
                <strong>{i + 1}.</strong> {st.note || (ct ? `Call ${ct.name}` : "Alert")}
                <span className="ml-2 text-xs text-muted-foreground">
                  {on ? "active" : `in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
                </span>
              </span>
              {on && ct && href && (
                <a
                  href={href}
                  onClick={() => audit("child", `Called ${ct.name} from escalation`, "sos")}
                  className="flex items-center gap-1 rounded-lg bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground"
                >
                  <Phone className="h-3.5 w-3.5" /> Call {ct.name}
                </a>
              )}
              {on && ct && !href && (
                <span className="text-xs text-destructive">No number set</span>
              )}
            </li>
          );
        })}
      </ol>
      <button
        onClick={onStandDown}
        className="mt-3 w-full rounded-xl bg-secondary py-2 text-sm font-medium hover:bg-accent"
      >
        I'm safe now — stand down
      </button>
    </div>
  );
}
