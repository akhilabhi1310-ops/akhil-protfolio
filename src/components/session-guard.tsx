import { useEffect, useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { useAAC } from "@/lib/aac-store";
import { useAuth, lockSession, touchSession } from "@/lib/auth-store";

/**
 * Watches for inactivity and locks the session, then shows a password
 * re-entry overlay. The child board stays hidden while locked.
 */
export function SessionGuard() {
  const { state: aac } = useAAC();
  const { state, unlock, logout } = useAuth();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const timeoutMin = aac.sessionTimeoutMin;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const events = ["pointerdown", "keydown", "touchstart", "visibilitychange"];
    const onActivity = () => touchSession();
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    const tick = window.setInterval(() => {
      if (!timeoutMin) return;
      const s = state;
      if (!s.loggedIn || s.lockedOut) return;
      if (Date.now() - (s.lastActivity || Date.now()) > timeoutMin * 60_000) lockSession();
    }, 5_000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity));
      window.clearInterval(tick);
    };
  }, [timeoutMin, state]);

  if (!mounted || !state.loggedIn || !state.lockedOut) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4 backdrop-blur">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setErr(null);
          try {
            await unlock(pw);
            setPw("");
          } catch (e2) {
            setErr((e2 as Error).message);
          }
        }}
        className="w-full max-w-sm rounded-3xl bg-card p-8 shadow-xl ring-1 ring-border"
      >
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold">Session locked</h2>
          <p className="text-sm text-muted-foreground">
            Inactive for {timeoutMin} minutes. Enter your password to continue.
          </p>
        </div>
        <input
          type="password"
          autoFocus
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="Password"
          className="w-full rounded-2xl border border-input bg-background px-4 py-3 outline-none ring-ring focus:ring-2"
        />
        {err && <p className="mt-2 text-sm text-destructive">{err}</p>}
        <button
          type="submit"
          className="mt-3 w-full rounded-2xl bg-primary py-3 font-semibold text-primary-foreground hover:brightness-110"
        >
          Unlock
        </button>
        <button
          type="button"
          onClick={logout}
          className="mt-2 w-full rounded-2xl bg-secondary py-2.5 text-sm font-medium hover:bg-accent"
        >
          Sign out instead
        </button>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" /> Everything stays on this device
        </p>
      </form>
    </div>
  );
}
