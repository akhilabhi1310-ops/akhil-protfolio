import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Lock, MessageCircleHeart, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth, validatePassword } from "@/lib/auth-store";
import type { Role } from "@/lib/auth-store";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — VoiceBridge" },
      { name: "description", content: "Sign in or create an account for VoiceBridge." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { state, signUp, login } = useAuth();
  const navigate = useNavigate();
  const hasAccount = !!state.user;
  const [mode, setMode] = useState<"login" | "signup">(hasAccount ? "login" : "signup");

  useEffect(() => {
    if (state.loggedIn) navigate({ to: "/" });
  }, [state.loggedIn, navigate]);

  useEffect(() => {
    setMode(hasAccount ? "login" : "signup");
  }, [hasAccount]);

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto grid min-h-dvh max-w-6xl grid-cols-1 gap-0 lg:grid-cols-2">
        {/* Left brand panel */}
        <aside className="hidden flex-col justify-between overflow-hidden bg-primary/95 p-10 text-primary-foreground lg:flex">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-foreground/15 backdrop-blur">
              <MessageCircleHeart className="h-6 w-6" />
            </div>
            <span className="text-lg font-semibold tracking-tight">VoiceBridge</span>
          </div>

          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1 text-xs uppercase tracking-widest">
              <Sparkles className="h-3.5 w-3.5" /> A voice for every child
            </p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Gentle communication, <br /> built for real families.
            </h1>
            <p className="mt-4 max-w-md text-base text-primary-foreground/80">
              Tap pictures, hear words spoken aloud, and grow a personal vocabulary together —
              private by design, kind by default.
            </p>
          </div>

          <ul className="grid gap-3 text-sm">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" /> Data stays on this device only
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" /> Locked parent area with PIN
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" /> No ads, no trackers, no accounts sold
            </li>
          </ul>
        </aside>

        {/* Right form panel */}
        <main className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md">
            <div className="mb-6 lg:hidden">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <MessageCircleHeart className="h-6 w-6" />
                </div>
                <span className="text-lg font-semibold">VoiceBridge</span>
              </div>
            </div>

            <div className="mb-6 flex gap-1 rounded-2xl bg-muted p-1">
              <button
                onClick={() => setMode("login")}
                disabled={!hasAccount}
                className={
                  "flex-1 rounded-xl py-2 text-sm font-medium transition " +
                  (mode === "login"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground") +
                  (!hasAccount ? " opacity-40" : "")
                }
              >
                Sign in
              </button>
              <button
                onClick={() => setMode("signup")}
                className={
                  "flex-1 rounded-xl py-2 text-sm font-medium transition " +
                  (mode === "signup" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground")
                }
              >
                Create account
              </button>
            </div>

            {mode === "signup" ? (
              <SignUpForm onDone={async (data) => signUp(data)} />
            ) : (
              <LoginForm onSubmit={login} defaultEmail={state.user?.email ?? ""} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function LoginForm({
  onSubmit,
  defaultEmail,
}: {
  onSubmit: (email: string, password: string) => Promise<void>;
  defaultEmail: string;
}) {
  const [email, setEmail] = useState(defaultEmail);
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(null);
        setBusy(true);
        try {
          await onSubmit(email, pw);
        } catch (e) {
          setErr((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-4"
    >
      <h2 className="text-2xl font-semibold tracking-tight">Welcome back</h2>
      <p className="text-sm text-muted-foreground">Sign in to open the communication board.</p>

      <Field label="Email">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-input bg-background px-3 py-2.5 outline-none ring-ring focus:ring-2"
        />
      </Field>

      <Field label="Password">
        <div className="relative">
          <input
            type={show ? "text" : "password"}
            required
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            className="w-full rounded-xl border border-input bg-background px-3 py-2.5 pr-10 outline-none ring-ring focus:ring-2"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>

      {err && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}

      <button
        type="submit"
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 font-semibold text-primary-foreground shadow-sm hover:brightness-110 disabled:opacity-60"
      >
        <Lock className="h-4 w-4" /> {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

function SignUpForm({
  onDone,
}: {
  onDone: (data: { name: string; email: string; role: Role; password: string }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("parent");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rules = validatePassword(pw);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(null);
        if (pw !== pw2) return setErr("Passwords don't match.");
        if (rules.length) return setErr("Please meet all password requirements.");
        setBusy(true);
        try {
          await onDone({ name, email, role, password: pw });
        } catch (e) {
          setErr((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-4"
    >
      <h2 className="text-2xl font-semibold tracking-tight">Create your account</h2>
      <p className="text-sm text-muted-foreground">
        Your account and the child's data stay on this device.
      </p>

      <Field label="Your name">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Priya"
          className="w-full rounded-xl border border-input bg-background px-3 py-2.5 outline-none ring-ring focus:ring-2"
        />
      </Field>

      <Field label="Email">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-input bg-background px-3 py-2.5 outline-none ring-ring focus:ring-2"
        />
      </Field>

      <Field label="I am a…">
        <div className="grid grid-cols-2 gap-2">
          {(["parent", "therapist"] as Role[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={
                "rounded-xl border px-3 py-2.5 text-sm font-medium capitalize transition " +
                (role === r
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-input bg-background text-muted-foreground hover:bg-accent")
              }
            >
              {r}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Password">
        <div className="relative">
          <input
            type={show ? "text" : "password"}
            required
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            className="w-full rounded-xl border border-input bg-background px-3 py-2.5 pr-10 outline-none ring-ring focus:ring-2"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>

      <PasswordRules password={pw} />

      <Field label="Confirm password">
        <input
          type={show ? "text" : "password"}
          required
          value={pw2}
          onChange={(e) => setPw2(e.target.value)}
          className="w-full rounded-xl border border-input bg-background px-3 py-2.5 outline-none ring-ring focus:ring-2"
        />
      </Field>

      {err && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}

      <button
        type="submit"
        disabled={busy || rules.length > 0}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 font-semibold text-primary-foreground shadow-sm hover:brightness-110 disabled:opacity-60"
      >
        {busy ? "Creating…" : "Create account"}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function PasswordRules({ password }: { password: string }) {
  const checks = [
    { ok: password.length >= 8, label: "At least 8 characters" },
    { ok: /[A-Z]/.test(password), label: "One uppercase letter" },
    { ok: /\d/.test(password), label: "One number" },
    {
      ok: /[!@#$%^&*(),.?":{}|<>_\-+=/\\[\]~`';]/.test(password),
      label: "One special character",
    },
  ];
  return (
    <ul className="grid grid-cols-2 gap-1.5 rounded-xl bg-muted/60 p-3 text-xs">
      {checks.map((c) => (
        <li
          key={c.label}
          className={"flex items-center gap-1.5 " + (c.ok ? "text-primary" : "text-muted-foreground")}
        >
          <span
            className={
              "inline-block h-1.5 w-1.5 rounded-full " + (c.ok ? "bg-primary" : "bg-muted-foreground/40")
            }
          />
          {c.label}
        </li>
      ))}
    </ul>
  );
}
