import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Accessibility,
  ArrowLeft,
  BarChart3,
  GripVertical,
  LayoutTemplate,
  FileCode2,
  ChevronUp,
  ChevronDown,
  Check,
  Download,
  FileClock,
  Globe,
  Grid3x3,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquareQuote,
  Palette,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  UserCog,
  Volume2,
} from "lucide-react";
import { useAAC, audit as writeAudit, callablePhone, type Card, type Density, type UILang } from "@/lib/aac-store";
import {
  getVoices,
  speak,
  stopSpeaking,
  defaultTTS,
  SPEECH_LANGS,
  VOICE_TONES,
  type TTSSettings,
} from "@/lib/tts";
import { THEMES, type ThemeId } from "@/lib/themes";
import { useAuth, validatePassword } from "@/lib/auth-store";
import {
  backgroundStyle,
  COLOR_SWATCHES,
  INK_SWATCHES,
  PATTERNS,
  type BackgroundMode,
  type PatternId,
} from "@/lib/backgrounds";
import { decryptBackup, encryptBackup, isEnvelope } from "@/lib/crypto-backup";
import { A11Y_LABELS, type ChildProfile } from "@/lib/a11y";
import { NeedsBuilderPanel, SosEscalationPanel } from "@/components/child-setup";
import { BOARD_TEMPLATES, TEMPLATE_FOLDERS, templatesInFolder } from "@/lib/templates";
import {
  download as saveFile,
  offlineHtml,
  packLabel,
  PACK_FORMAT,
  readPackMeta,
  vocabularyPack,
} from "@/lib/offline-pack";
import { Search } from "lucide-react";
import {
  can,
  ROLE_BLURB,
  ROLE_LABEL,
  ROLE_PERMISSIONS,
  type Permission,
  type Role,
} from "@/lib/rbac";
import {
  buildVoicePack,
  diffVoicePack,
  encryptVoicePack,
  isLockedPack,
  readVoicePackFile,
  type PackPreset,
  type PresetDiffRow,
} from "@/lib/voice-pack";
import { decodeBoard, shareUrl, type SharedBoard } from "@/lib/share-link";
import { cn } from "@/lib/utils";


export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Parent Dashboard — TALKI-LEARN" },
      {
        name: "description",
        content:
          "Manage topics, cards, voice, backgrounds, access and safety settings for TALKI-LEARN.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { state } = useAAC();
  const { role } = useAuth();
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [error, setError] = useState(false);

  if (role === "child") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-4">
        <div className="max-w-sm rounded-3xl bg-card p-8 text-center shadow-lg ring-1 ring-border">
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-primary" />
          <h1 className="text-lg font-bold">Grown-ups only</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This account is in child mode and cannot open the dashboard.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Back to board
          </Link>
        </div>
      </div>
    );
  }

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
                writeAudit(role ?? "unknown", "Unlocked the parent dashboard");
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
              Default PIN is <span className="font-mono">1234</span>. Change it in Security.
            </p>
          </form>
        </div>
      </div>
    );
  }

  return <ParentDashboard onLock={() => setUnlocked(false)} />;
}

type Tab =
  | "overview"
  | "children"
  | "topics"
  | "templates"
  | "cards"
  | "quick"
  | "voice"
  | "appearance"
  | "language"
  | "usage"
  | "backup"
  | "access"
  | "audit"
  | "account"
  | "security";

const NAV: { id: Tab; label: string; icon: React.ElementType; perm?: Permission }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  {
    id: "children",
    label: "Children & access needs",
    icon: Accessibility,
    perm: "security.edit",
  },
  { id: "topics", label: "Topics", icon: Grid3x3, perm: "topics.edit" },
  { id: "templates", label: "Board templates", icon: LayoutTemplate, perm: "topics.edit" },
  { id: "cards", label: "Cards", icon: Plus, perm: "cards.edit" },
  { id: "quick", label: "Quick phrases", icon: MessageSquareQuote, perm: "quick.edit" },
  { id: "voice", label: "Voice", icon: Volume2, perm: "voice.edit" },
  { id: "appearance", label: "Appearance", icon: Palette, perm: "appearance.edit" },
  { id: "language", label: "Language", icon: Globe, perm: "voice.edit" },
  { id: "usage", label: "Progress", icon: BarChart3, perm: "usage.view" },
  { id: "backup", label: "Backup", icon: Download, perm: "backup.export" },
  { id: "access", label: "Access control", icon: UserCog },
  { id: "audit", label: "Audit log", icon: FileClock, perm: "audit.view" },
  { id: "account", label: "Account", icon: KeyRound },
  { id: "security", label: "Security", icon: ShieldCheck, perm: "security.edit" },
];

function ParentDashboard({ onLock }: { onLock: () => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const navigate = useNavigate();
  const { state } = useAAC();
  const { state: auth, role } = useAuth();

  const nav = NAV.filter((n) => !n.perm || can(role, n.perm));
  const allowed = nav.some((n) => n.id === tab);

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate({ to: "/" })}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-accent"
            >
              <ArrowLeft className="h-4 w-4" /> Board
            </button>
            <div className="hidden sm:block">
              <div className="text-sm font-bold leading-tight">TALKI-LEARN Dashboard</div>
              <div className="text-xs text-muted-foreground">
                {auth.user?.name ?? "Guest"} · {role ? ROLE_LABEL[role] : "No role"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary sm:flex">
              <ShieldCheck className="h-3.5 w-3.5" /> On-device only
            </span>
            <button
              onClick={onLock}
              className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-sm font-medium hover:bg-accent"
            >
              <Lock className="h-4 w-4" /> Lock
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav className="sticky top-24 space-y-1">
            {nav.map((n) => (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  tab === n.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <n.icon className="h-4 w-4" />
                {n.label}
              </button>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          <nav className="mb-5 flex gap-1 overflow-x-auto pb-1 lg:hidden">
            {nav.map((n) => (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={cn(
                  "shrink-0 rounded-xl px-3.5 py-2 text-sm font-medium transition",
                  tab === n.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent",
                )}
              >
                {n.label}
              </button>
            ))}
          </nav>

          {allowed && tab === "overview" && <OverviewTab onGo={setTab} />}
          {allowed && tab === "children" && <ChildrenTab />}
          {allowed && tab === "topics" && <TopicsTab />}
          {allowed && tab === "templates" && <TemplatesTab />}
          {allowed && tab === "cards" && <CardsTab />}
          {allowed && tab === "quick" && <QuickTab />}
          {allowed && tab === "voice" && <VoiceTab />}
          {allowed && tab === "appearance" && <AppearanceTab />}
          {allowed && tab === "language" && <LanguageTab />}
          {allowed && tab === "usage" && <UsageTab />}
          {allowed && tab === "backup" && <BackupTab />}
          {allowed && tab === "access" && <AccessTab />}
          {allowed && tab === "audit" && <AuditTab />}
          {allowed && tab === "account" && <AccountTab />}
          {allowed && tab === "security" && <SecurityTab />}
          {!allowed && (
            <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground ring-1 ring-border">
              Your role doesn't have access to this section.
            </p>
          )}
          <p className="mt-6 text-xs text-muted-foreground">
            {state.cards.length} cards · {state.categories.length} topics · everything stored
            locally.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Overview */

function OverviewTab({ onGo }: { onGo: (t: Tab) => void }) {
  const { state } = useAAC();
  const { state: auth, role } = useAuth();
  const spoken = Object.values(state.usage).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      <Panel>
        <div
          className="flex flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between"
          style={backgroundStyle(state.background)}
        >
          <div>
            <h2 className="text-2xl font-bold">Hello, {auth.user?.name ?? "there"} 👋</h2>
            <p className="mt-1 text-sm opacity-80">{role ? ROLE_BLURB[role] : "Signed out"}</p>
          </div>
          <button
            onClick={() => onGo("appearance")}
            className="self-start rounded-xl bg-card/80 px-4 py-2 text-sm font-medium shadow-sm ring-1 ring-border hover:bg-card"
          >
            Change background
          </button>
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Words spoken" value={spoken} />
        <Stat label="Topics" value={state.categories.length} />
        <Stat label="Cards" value={state.cards.length} />
        <Stat label="Favorites" value={state.favorites.length} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            t: "topics" as Tab,
            icon: Grid3x3,
            title: "Add a topic",
            body: "Subjects like Maths, Music or Therapy.",
          },
          {
            t: "cards" as Tab,
            icon: Plus,
            title: "Add cards",
            body: "Grow vocabulary with words the child needs.",
          },
          {
            t: "appearance" as Tab,
            icon: ImageIcon,
            title: "Board background",
            body: "Colours, gradients and patterns.",
          },
          {
            t: "usage" as Tab,
            icon: BarChart3,
            title: "Progress",
            body: "See which words are used most.",
          },
          {
            t: "backup" as Tab,
            icon: Download,
            title: "Encrypted backup",
            body: "Password-protected export & restore.",
          },
          {
            t: "security" as Tab,
            icon: ShieldCheck,
            title: "Security",
            body: "PIN, session timeout and privacy.",
          },
        ]
          .filter((q) => {
            const n = NAV.find((x) => x.id === q.t);
            return !n?.perm || can(role, n.perm);
          })
          .map((q) => (
          <button
            key={q.t}
            onClick={() => onGo(q.t)}
            className="flex items-start gap-3 rounded-2xl bg-card p-4 text-left ring-1 ring-border transition hover:ring-primary/50"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <q.icon className="h-4.5 w-4.5" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{q.title}</span>
              <span className="block text-xs text-muted-foreground">{q.body}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Panel({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <section className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border sm:p-6">
      {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

/* ------------------------------------------- Children & accessibility modes */

const CHILD_EMOJIS = ["🧒", "👦", "👧", "🧑", "👶", "🐣", "🦊", "🐼"];

function ChildrenTab() {
  const {
    state,
    addChild,
    updateChild,
    deleteChild,
    setChildA11y,
    setChildVoice,
    setChildTemplate,
    setChildTemplateFolder,
    setActiveChild,
  } = useAAC();
  const { role } = useAuth();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(CHILD_EMOJIS[0]);

  return (
    <div className="space-y-6">
      <NeedsBuilderPanel />
      <Panel title="Add a child profile">
        <p className="mb-4 text-sm text-muted-foreground">
          Each child keeps their own accessibility settings. The board shows the active child's
          profile in the bottom bar.
        </p>
        <div className="flex flex-wrap gap-2">
          <select
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            className="rounded-xl border border-input bg-background px-3 py-2 text-xl"
            aria-label="Profile picture"
          >
            {CHILD_EMOJIS.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Child's name"
            className="min-w-40 flex-1 rounded-xl border border-input bg-background px-3 py-2"
          />
          <button
            onClick={() => {
              if (!name.trim()) return;
              addChild(name.trim(), emoji);
              writeAudit(role ?? "unknown", `Added child profile "${name.trim()}"`);
              setName("");
            }}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
          >
            <Plus className="h-4 w-4" /> Add child
          </button>
        </div>
      </Panel>

      {state.children.map((child) => (
        <Panel key={child.id}>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="text-3xl">{child.emoji}</span>
            <input
              value={child.name}
              onChange={(e) => updateChild(child.id, { name: e.target.value })}
              className="min-w-40 flex-1 rounded-xl border border-input bg-background px-3 py-2 font-semibold"
            />
            {state.activeChildId === child.id ? (
              <span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
                <Check className="h-3.5 w-3.5" /> Active on board
              </span>
            ) : (
              <button
                onClick={() => setActiveChild(child.id)}
                className="rounded-xl bg-secondary px-3 py-2 text-sm font-medium hover:bg-accent"
              >
                Make active
              </button>
            )}
            {state.children.length > 1 && (
              <button
                onClick={() => {
                  if (confirm(`Remove ${child.name}'s profile?`)) {
                    deleteChild(child.id);
                    writeAudit(role ?? "unknown", `Removed child profile "${child.name}"`);
                  }
                }}
                aria-label={`Remove ${child.name}`}
                className="rounded-lg bg-destructive/10 p-2 text-destructive hover:bg-destructive/20"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {A11Y_LABELS.map((opt) => {
              const on = child.a11y[opt.key];
              return (
                <button
                  key={opt.key}
                  role="switch"
                  aria-checked={on}
                  onClick={() => {
                    setChildA11y(child.id, { [opt.key]: !on });
                    writeAudit(
                      role ?? "unknown",
                      `${on ? "Disabled" : "Enabled"} ${opt.title} for ${child.name}`,
                    );
                  }}
                  className={cn(
                    "rounded-2xl p-4 text-left ring-1 transition",
                    on ? "bg-primary/10 ring-primary" : "bg-muted/40 ring-border hover:bg-accent",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{opt.title}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        on ? "bg-primary text-primary-foreground" : "bg-secondary",
                      )}
                    >
                      {on ? "On" : "Off"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{opt.blurb}</p>
                </button>
              );
            })}
          </div>

          <ChildVoicePanel
            child={child}
            onChange={(v) => {
              setChildVoice(child.id, v);
              writeAudit(role ?? "unknown", `Updated voice preset for ${child.name}`);
            }}
          />

          <div className="mt-6 rounded-2xl bg-muted/40 p-4 ring-1 ring-border">
            <h4 className="font-medium">Board for this child</h4>
            <p className="mt-1 text-xs text-muted-foreground">
              Assign a ready-made template so this child sees their own board when they are active.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Whole folder</label>
                <select
                  value={child.templateFolder ?? ""}
                  onChange={(e) => {
                    const id = e.target.value || null;
                    setChildTemplateFolder(child.id, id);
                    writeAudit(
                      role ?? "unknown",
                      id
                        ? `Assigned folder "${TEMPLATE_FOLDERS.find((f) => f.id === id)?.name}" to ${child.name}`
                        : `Cleared folder assignment for ${child.name}`,
                    );
                  }}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2"
                >
                  <option value="">No folder</option>
                  {TEMPLATE_FOLDERS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.emoji} {f.name} — {templatesInFolder(f.id).length} boards
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Single template</label>
                <select
                  value={child.templateId ?? ""}
                  onChange={(e) => {
                    const id = e.target.value || null;
                    setChildTemplate(child.id, id);
                    writeAudit(
                      role ?? "unknown",
                      id
                        ? `Assigned template "${BOARD_TEMPLATES.find((t) => t.id === id)?.name}" to ${child.name}`
                        : `Reset ${child.name} to the shared board`,
                    );
                  }}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2"
                >
                  <option value="">Shared board (everything in Topics)</option>
                  {TEMPLATE_FOLDERS.map((f) => (
                    <optgroup key={f.id} label={`${f.emoji} ${f.name}`}>
                      {templatesInFolder(f.id).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.emoji} {t.name} — {t.cards.length} cards
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {child.templateFolder
                ? `Using every board in ${TEMPLATE_FOLDERS.find((f) => f.id === child.templateFolder)?.name}, merged together.`
                : child.templateId
                  ? "Using one template board."
                  : "Using the shared board."}
            </p>
          </div>
        </Panel>
      ))}

      <SosContactsPanel />
      <SosCheckInPanel />
      <SosEscalationPanel />

    </div>
  );
}

/* --------------------------------------------------- Emergency SOS contacts */

function SosContactsPanel() {
  const { state, addSosContact, updateSosContact, deleteSosContact, verifySosContact } = useAAC();
  const { role } = useAuth();
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");

  return (
    <Panel title="Emergency SOS contacts">
      <p className="mb-4 text-sm text-muted-foreground">
        These people appear on the child's SOS panel as one-tap call buttons. Numbers stay on this
        device and are never shared.
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className="min-w-32 flex-1 rounded-xl border border-input bg-background px-3 py-2"
        />
        <input
          value={relation}
          onChange={(e) => setRelation(e.target.value)}
          placeholder="Relation (mum, school nurse)"
          className="min-w-32 flex-1 rounded-xl border border-input bg-background px-3 py-2"
        />
        <input
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (phoneError) setPhoneError("");
          }}
          placeholder="Phone number"
          inputMode="tel"
          className="min-w-32 flex-1 rounded-xl border border-input bg-background px-3 py-2"
        />
        <button
          onClick={() => {
            if (!name.trim() || !phone.trim()) return;
            if (!callablePhone(phone)) {
              setPhoneError("Please enter a number with at least 7 digits — e.g. +91 98765 43210.");
              return;
            }
            addSosContact(name.trim(), relation.trim(), phone.trim());
            writeAudit(role ?? "unknown", `Added SOS contact "${name.trim()}"`);
            setName("");
            setRelation("");
            setPhone("");
            setPhoneError("");
          }}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
        >
          <Plus className="h-4 w-4" /> Add contact
        </button>
      </div>
      {phoneError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {phoneError}
        </p>
      )}

      <div className="mt-4 space-y-2">
        {state.sosContacts.length === 0 && (
          <p className="text-sm text-muted-foreground">No emergency contacts yet.</p>
        )}
        {state.sosContacts.map((ct) => {
          const digits = ct.phone.replace(/[^\d+]/g, "");
          const valid = digits.replace(/\D/g, "").length >= 7;
          return (
            <div
              key={ct.id}
              className="rounded-2xl bg-muted/40 p-3 ring-1 ring-border"
            >
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={ct.name}
                  onChange={(e) => updateSosContact(ct.id, { name: e.target.value })}
                  className="min-w-28 flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm font-medium"
                />
                <input
                  value={ct.relation}
                  onChange={(e) => updateSosContact(ct.id, { relation: e.target.value })}
                  className="min-w-28 flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
                />
                <input
                  value={ct.phone}
                  onChange={(e) => {
                    updateSosContact(ct.id, { phone: e.target.value });
                    if (ct.verifiedAt) verifySosContact(ct.id, false);
                  }}
                  inputMode="tel"
                  className="min-w-28 flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
                />
                <button
                  onClick={() => {
                    deleteSosContact(ct.id);
                    writeAudit(role ?? "unknown", `Removed SOS contact "${ct.name}"`);
                  }}
                  aria-label={`Remove ${ct.name}`}
                  className="rounded-lg bg-destructive/10 p-2 text-destructive hover:bg-destructive/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* Verification */}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold",
                    ct.verifiedAt
                      ? "bg-primary/10 text-primary"
                      : "bg-amber-500/15 text-amber-700",
                  )}
                >
                  {ct.verifiedAt ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Verified{" "}
                      {new Date(ct.verifiedAt).toLocaleDateString()}
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5" /> Not verified yet
                    </>
                  )}
                </span>
                {!valid && (
                  <span className="text-destructive">
                    This number looks too short to dial.
                  </span>
                )}
                {callablePhone(ct.phone) && (
                  <a
                    href={callablePhone(ct.phone)!}
                    className="rounded-lg bg-secondary px-3 py-1.5 font-medium hover:bg-accent"
                  >
                    Test call {digits}
                  </a>
                )}
                <button
                  onClick={() => {
                    const next = !ct.verifiedAt;
                    if (next && !valid && !confirm("This number looks incomplete. Verify anyway?"))
                      return;
                    verifySosContact(ct.id, next);
                    writeAudit(
                      role ?? "unknown",
                      `${next ? "Verified" : "Un-verified"} SOS contact "${ct.name}"`,
                    );
                  }}
                  className={cn(
                    "rounded-lg px-3 py-1.5 font-medium",
                    ct.verifiedAt
                      ? "bg-secondary hover:bg-accent"
                      : "bg-primary text-primary-foreground hover:brightness-110",
                  )}
                >
                  {ct.verifiedAt ? "Mark unverified" : "I reached them — verify"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

/* ---------------------------------------------------- Scheduled SOS check-in */

const CHECK_INTERVALS = [15, 30, 60, 120, 240];

function SosCheckInPanel() {
  const { state, setSosCheckIn, answerCheckIn } = useAAC();
  const { role } = useAuth();
  const ci = state.sosCheckIn;
  const due = ci.enabled && ci.lastCheckAt !== null && Date.now() - ci.lastCheckAt > ci.intervalMin * 60000;

  return (
    <Panel title="Scheduled SOS check-in">
      <p className="mb-4 text-sm text-muted-foreground">
        The board gently asks the child “are you ok?” on a timer. If nobody answers, it shows a
        one-tap call button for the contact below. Everything runs on this device — no messages are
        sent anywhere.
      </p>
      <ToggleRow
        label="Ask for a check-in on a timer"
        checked={ci.enabled}
        onChange={(v) => {
          setSosCheckIn({ enabled: v, lastCheckAt: v ? Date.now() : ci.lastCheckAt });
          writeAudit(role ?? "unknown", `${v ? "Enabled" : "Disabled"} scheduled SOS check-in`);
        }}
      />
      {ci.enabled && (
        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Ask every</label>
            <div className="flex flex-wrap gap-2">
              {CHECK_INTERVALS.map((m) => (
                <button
                  key={m}
                  onClick={() => setSosCheckIn({ intervalMin: m })}
                  className={cn(
                    "rounded-xl px-3 py-2 text-sm font-medium",
                    ci.intervalMin === m
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary hover:bg-accent",
                  )}
                >
                  {m < 60 ? `${m} min` : `${m / 60} h`}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Alert this contact if missed</label>
            <select
              value={ci.contactId ?? ""}
              onChange={(e) => setSosCheckIn({ contactId: e.target.value || null })}
              className="w-full max-w-sm rounded-xl border border-input bg-background px-3 py-2"
            >
              <option value="">No contact — just show the SOS panel</option>
              {state.sosContacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.relation ? `(${c.relation})` : ""} {c.verifiedAt ? "✓" : ""}
                </option>
              ))}
            </select>
            {state.sosContacts.length === 0 && (
              <p className="mt-1 text-xs text-muted-foreground">Add a contact above first.</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className={cn("font-medium", due && "text-destructive")}>
              {ci.lastCheckAt
                ? `Last answered ${new Date(ci.lastCheckAt).toLocaleString()}`
                : "No check-in answered yet."}
              {due && " — overdue"}
            </span>
            <button
              onClick={answerCheckIn}
              className="rounded-xl bg-secondary px-4 py-2 font-medium hover:bg-accent"
            >
              Mark checked in now
            </button>
          </div>
        </div>
      )}
    </Panel>
  );
}


const TEST_SCRIPTS: { id: string; label: string; text: (name: string) => string }[] = [
  { id: "hello", label: "Greeting", text: (n) => `Hello, my name is ${n}. Nice to meet you.` },
  { id: "need", label: "Asking for something", text: () => "I want water, please. I am thirsty." },
  { id: "feel", label: "Feelings", text: () => "I feel happy today. I am not tired." },
  { id: "help", label: "Calling for help", text: () => "Help me please. I need my grown-up now." },
  { id: "count", label: "Counting", text: () => "One, two, three, four, five." },
];

function ChildVoicePanel({
  child,
  onChange,
}: {
  child: ChildProfile;
  onChange: (v: TTSSettings | null) => void;
}) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const load = () => setVoices(getVoices());
    load();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  const on = !!child.voice;
  const saved: TTSSettings = child.voice ?? { ...defaultTTS };
  // Draft settings — the Voice Test plays these before anything is saved.
  const [draft, setDraft] = useState<TTSSettings>(saved);
  useEffect(() => {
    setDraft(child.voice ?? { ...defaultTTS });
  }, [child.id, child.voice]);

  const [scriptId, setScriptId] = useState(TEST_SCRIPTS[0].id);
  const [custom, setCustom] = useState("");
  const [speaking, setSpeaking] = useState(false);

  const v = draft;
  const patch = (p: Partial<TTSSettings>) => setDraft((d) => ({ ...d, ...p }));
  const matching = v.lang ? voices.filter((x) => x.lang.startsWith(v.lang!.slice(0, 2))) : voices;
  const dirty = on && JSON.stringify(draft) !== JSON.stringify(saved);
  const script = TEST_SCRIPTS.find((t) => t.id === scriptId) ?? TEST_SCRIPTS[0];
  const testText = custom.trim() || script.text(child.name || "friend");

  const { state, addVoiceTest, deleteVoiceTest, clearVoiceTests } = useAAC();
  const history = state.voiceTests.filter((t) => t.childId === child.id);

  const playWith = (text: string, settings: TTSSettings) => {
    stopSpeaking();
    setSpeaking(true);
    speak(text, settings);
    window.setTimeout(() => setSpeaking(false), Math.min(12000, text.length * 90));
  };

  const playTest = () => {
    playWith(testText, v);
    addVoiceTest({
      childId: child.id,
      childName: child.name,
      scriptLabel: custom.trim() ? "Custom line" : script.label,
      text: testText,
      settings: { ...v },
    });
  };


  return (
    <div className="mt-6 rounded-2xl bg-muted/40 p-4 ring-1 ring-border">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-medium">Voice preset for {child.name}</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Language, speed and tone used when this child's board speaks.
          </p>
        </div>
        <button
          role="switch"
          aria-checked={on}
          onClick={() => onChange(on ? null : { ...defaultTTS })}
          className={cn(
            "rounded-xl px-3 py-2 text-sm font-medium",
            on ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-accent",
          )}
        >
          {on ? "Using own voice" : "Using shared voice"}
        </button>
      </div>

      {on && (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Language</label>
              <select
                value={v.lang ?? ""}
                onChange={(e) => patch({ lang: e.target.value || null, voiceURI: null })}
                className="w-full rounded-xl border border-input bg-background px-3 py-2"
              >
                {SPEECH_LANGS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Voice</label>
              <select
                value={v.voiceURI ?? ""}
                onChange={(e) => patch({ voiceURI: e.target.value || null })}
                className="w-full rounded-xl border border-input bg-background px-3 py-2"
              >
                <option value="">Best match for the language</option>
                {matching.map((x) => (
                  <option key={x.voiceURI} value={x.voiceURI}>
                    {x.name} ({x.lang})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Speed: {v.rate.toFixed(2)}</label>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={v.rate}
                onChange={(e) => patch({ rate: parseFloat(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Tone: {v.pitch.toFixed(2)}</label>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={v.pitch}
                onChange={(e) => patch({ pitch: parseFloat(e.target.value) })}
                className="w-full"
              />
            </div>
            <div className="sm:col-span-2 flex flex-wrap gap-2">
              {VOICE_TONES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => patch({ rate: t.rate, pitch: t.pitch })}
                  title={t.hint}
                  className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent"
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          {/* Voice Test */}
          <div className="mt-4 rounded-2xl bg-card p-4 ring-1 ring-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h5 className="flex items-center gap-2 font-medium">
                <Volume2 className="h-4 w-4" /> Voice test
              </h5>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-semibold",
                  dirty ? "bg-amber-500/15 text-amber-700" : "bg-secondary text-muted-foreground",
                )}
              >
                {dirty ? "Unsaved changes" : "Saved settings"}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Plays a short script with the settings above — try it before you save.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {TEST_SCRIPTS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setScriptId(t.id);
                    setCustom("");
                  }}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-medium",
                    scriptId === t.id && !custom.trim()
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary hover:bg-accent",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="Or type your own test sentence…"
              className="mt-3 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
            <p className="mt-2 rounded-xl bg-muted/60 px-3 py-2 text-sm italic">“{testText}”</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={playTest}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110"
              >
                <Volume2 className="h-4 w-4" /> {speaking ? "Playing…" : "Play test"}
              </button>
              <button
                onClick={() => {
                  stopSpeaking();
                  setSpeaking(false);
                }}
                className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Stop
              </button>
              <button
                onClick={() => onChange({ ...draft })}
                disabled={!dirty}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110 disabled:opacity-40"
              >
                Save voice preset
              </button>
              <button
                onClick={() => setDraft(saved)}
                disabled={!dirty}
                className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-40"
              >
                Revert
              </button>
            </div>
          </div>

          {/* Saved voice presets (from imported voice packs) */}
          {state.voicePresets.length > 0 && (
            <div className="mt-4 rounded-2xl bg-card p-4 ring-1 ring-border">
              <h5 className="font-medium">Use a saved voice preset</h5>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {state.voicePresets.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setDraft({ ...p.settings })}
                    className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Loads the preset into the test above — nothing is saved until you press Save.
              </p>
            </div>
          )}

          {/* Voice test history */}
          <div className="mt-4 rounded-2xl bg-card p-4 ring-1 ring-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h5 className="flex items-center gap-2 font-medium">
                <FileClock className="h-4 w-4" /> Voice test history
              </h5>
              {history.length > 0 && (
                <button
                  onClick={() => clearVoiceTests(child.id)}
                  className="rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent"
                >
                  Clear history
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Play a test above and it will be saved here so you can replay it and compare
                settings before saving.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {history.map((h) => {
                  const same = JSON.stringify(h.settings) === JSON.stringify(draft);
                  return (
                    <li key={h.id} className="rounded-xl bg-muted/50 p-3 ring-1 ring-border">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">{h.scriptLabel}</span>
                        <span>{new Date(h.at).toLocaleString()}</span>
                        <span className="rounded-full bg-secondary px-2 py-0.5">
                          speed {h.settings.rate.toFixed(2)} · tone {h.settings.pitch.toFixed(2)}
                          {h.settings.lang ? ` · ${h.settings.lang}` : ""}
                        </span>
                        {same && (
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">
                            same as current
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-sm italic">“{h.text}”</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <button
                          onClick={() => playWith(h.text, h.settings)}
                          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:brightness-110"
                        >
                          Replay
                        </button>
                        <button
                          onClick={() => {
                            playWith(h.text, h.settings);
                            window.setTimeout(
                              () => playWith(h.text, draft),
                              Math.min(12000, h.text.length * 90) + 600,
                            );
                          }}
                          disabled={same}
                          className="rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent disabled:opacity-40"
                        >
                          Compare with current
                        </button>
                        <button
                          onClick={() => {
                            setDraft({ ...h.settings });
                            setCustom(h.text);
                          }}
                          className="rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent"
                        >
                          Load these settings
                        </button>
                        <button
                          onClick={() => deleteVoiceTest(h.id)}
                          className="rounded-lg bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------- Board templates */

function TemplatesTab() {
  const { state, applyTemplate, importVocabularyPack } = useAAC();
  const { role } = useAuth();
  const [linkMsg, setLinkMsg] = useState<string | null>(null);
  const [linkInput, setLinkInput] = useState("");
  const [incoming, setIncoming] = useState<SharedBoard | null>(null);

  // A link opened directly (…/settings#board=…) offers its board straight away.
  useEffect(() => {
    if (typeof window === "undefined" || !window.location.hash.includes("board=")) return;
    try {
      setIncoming(decodeBoard(window.location.hash));
    } catch {
      setLinkMsg("That share link could not be read.");
    }
  }, []);

  const copyLink = async (name: string, emoji: string, board: Omit<SharedBoard, "kind" | "v" | "name" | "emoji">) => {
    const url = shareUrl({ name, emoji, ...board });
    try {
      await navigator.clipboard.writeText(url);
      setLinkMsg(`Share link for “${name}” copied — it holds the whole board, nothing is uploaded.`);
    } catch {
      setLinkInput(url);
      setLinkMsg("Copy the link from the box below.");
    }
    writeAudit(role ?? "unknown", `Created share link for board "${name}"`);
  };

  const applyShared = (board: SharedBoard, mode: "merge" | "replace") => {
    importVocabularyPack(
      { categories: board.categories, cards: board.cards, quickPhrases: board.quickPhrases },
      mode,
    );
    writeAudit(role ?? "unknown", `${mode === "merge" ? "Added" : "Replaced board with"} shared board "${board.name}"`);
    setLinkMsg(`“${board.name}” applied.`);
    setIncoming(null);
  };

  return (
    <div className="space-y-6">
      <Panel title="Ready-made boards">
        <p className="text-sm text-muted-foreground">
          Templates are starting points built around a routine or setting. Merge keeps everything
          you already have; replace swaps the whole board (your current board is currently{" "}
          {state.categories.length} topics / {state.cards.length} cards).
        </p>
      </Panel>

      <Panel title="Share a board by link">
        <p className="text-sm text-muted-foreground">
          Share links carry the whole board inside the link itself — no account, no server, nothing
          about your child is uploaded. Paste one from school or therapy to bring that board in.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() =>
              copyLink("My board", "🗂️", {
                categories: state.categories,
                cards: state.cards,
                quickPhrases: state.quickPhrases,
              })
            }
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110"
          >
            Copy link to my current board
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            placeholder="Paste a TALKI-LEARN share link…"
            className="min-w-60 flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm"
          />
          <button
            onClick={() => {
              try {
                setIncoming(decodeBoard(linkInput));
                setLinkMsg(null);
              } catch (e) {
                setLinkMsg(e instanceof Error ? e.message : "That link could not be read.");
              }
            }}
            disabled={!linkInput.trim()}
            className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-40"
          >
            Open link
          </button>
        </div>
        {linkMsg && <p className="mt-2 text-sm text-muted-foreground">{linkMsg}</p>}
        {incoming && (
          <div className="mt-4 rounded-2xl bg-muted/50 p-4 ring-1 ring-border">
            <p className="font-medium">
              {incoming.emoji} {incoming.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {incoming.categories.length} topics · {incoming.cards.length} cards ·{" "}
              {incoming.quickPhrases.length} quick phrases
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => applyShared(incoming, "merge")}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110"
              >
                Add to board
              </button>
              <button
                onClick={() => {
                  if (confirm(`Replace the whole board with "${incoming.name}"?`))
                    applyShared(incoming, "replace");
                }}
                className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Replace board
              </button>
              <button
                onClick={() => setIncoming(null)}
                className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </Panel>

      {TEMPLATE_FOLDERS.map((folder) => (
        <div key={folder.id} className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <span className="text-xl">{folder.emoji}</span>
            <h3 className="font-semibold">{folder.name}</h3>
            <span className="text-xs text-muted-foreground">{folder.blurb}</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {templatesInFolder(folder.id).map((tpl) => (
          <div key={tpl.id} className="rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border">
            <div className="flex items-start gap-3">
              <span className="text-4xl">{tpl.emoji}</span>
              <div className="min-w-0">
                <h3 className="font-bold">{tpl.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{tpl.blurb}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tpl.categories.map((c) => (
                <span
                  key={c.id}
                  className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
                  style={c.color ? { backgroundColor: c.color, color: "#26221c" } : undefined}
                >
                  {c.emoji} {c.name}
                </span>
              ))}
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs">
                {tpl.cards.length} cards
              </span>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  applyTemplate(tpl, "merge");
                  writeAudit(role ?? "unknown", `Merged template "${tpl.name}"`);
                }}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110"
              >
                Add to board
              </button>
              <button
                onClick={() => {
                  if (confirm(`Replace the whole board with "${tpl.name}"?`)) {
                    applyTemplate(tpl, "replace");
                    writeAudit(role ?? "unknown", `Replaced board with template "${tpl.name}"`);
                  }
                }}
                className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Replace board
              </button>
              <button
                onClick={() =>
                  copyLink(tpl.name, tpl.emoji, {
                    categories: tpl.categories,
                    cards: tpl.cards,
                    quickPhrases: tpl.quickPhrases,
                  })
                }
                className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Copy share link
              </button>
            </div>

          </div>
            ))}
          </div>
        </div>
      ))}
    </div>

  );
}

/* ------------------------------------------------------------------ Topics */

const TOPIC_COLORS = [
  "#cfe1f5",
  "#d9e8c9",
  "#f7e3c2",
  "#f6d6d0",
  "#e7d7f5",
  "#cfe9d8",
  "#f8d9e7",
  "#d3e8ea",
];

function TopicsTab() {
  const { state, addCategory, updateCategory, deleteCategory, reorderCategories, moveCategory } =
    useAAC();
  const { role } = useAuth();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [color, setColor] = useState(TOPIC_COLORS[0]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    state.cards.forEach((c) => (m[c.categoryId] = (m[c.categoryId] ?? 0) + 1));
    return m;
  }, [state.cards]);

  return (
    <div className="space-y-6">
      <Panel title="Create a custom topic">
        <p className="mb-4 text-sm text-muted-foreground">
          Topics are the big subject tiles on the child's home screen — e.g. Maths, Music, Therapy,
          Grandma's house.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            placeholder="🎵"
            className="w-24 rounded-xl border border-input bg-background px-3 py-2 text-center text-xl"
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Topic name"
            className="min-w-40 flex-1 rounded-xl border border-input bg-background px-3 py-2"
          />
          <button
            onClick={() => {
              if (!name.trim() || !emoji.trim()) return;
              addCategory({ name: name.trim(), emoji: emoji.trim(), tone: "needs", color });
              writeAudit(role ?? "unknown", `Created topic "${name.trim()}"`);
              setName("");
              setEmoji("");
            }}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
          >
            <Plus className="h-4 w-4" /> Add topic
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-wide text-muted-foreground">Tile colour</span>
          {TOPIC_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              aria-label={`Colour ${c}`}
              className={cn(
                "h-8 w-8 rounded-full ring-2 transition",
                color === c ? "ring-primary" : "ring-border",
              )}
              style={{ backgroundColor: c }}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-8 w-10 cursor-pointer rounded-md border border-input bg-background"
          />
        </div>
      </Panel>

      <Panel title={`All topics (${state.categories.length})`}>
        <p className="mb-3 text-sm text-muted-foreground">
          Drag a card by its handle to reorder how topics appear on the child's home screen, or use
          the arrows.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.categories.map((cat, index) => (
            <div
              key={cat.id}
              draggable
              onDragStart={(e) => {
                setDragId(cat.id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragId && dragId !== cat.id) setOverId(cat.id);
              }}
              onDragLeave={() => setOverId((v) => (v === cat.id ? null : v))}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId && dragId !== cat.id) {
                  reorderCategories(dragId, cat.id);
                  writeAudit(role ?? "unknown", `Reordered topic "${cat.name}"`);
                }
                setDragId(null);
                setOverId(null);
              }}
              onDragEnd={() => {
                setDragId(null);
                setOverId(null);
              }}
              className={cn(
                "rounded-2xl p-3 ring-1 transition",
                overId === cat.id ? "ring-2 ring-primary" : "ring-border",
                dragId === cat.id && "opacity-50",
              )}
            >
              <div className="mb-2 flex items-center gap-1 text-muted-foreground">
                <GripVertical className="h-4 w-4 cursor-grab" aria-hidden />
                <span className="text-xs">Position {index + 1}</span>
                <button
                  onClick={() => moveCategory(cat.id, -1)}
                  aria-label={`Move ${cat.name} earlier`}
                  disabled={index === 0}
                  className="ml-auto rounded-lg p-1 hover:bg-accent disabled:opacity-30"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  onClick={() => moveCategory(cat.id, 1)}
                  aria-label={`Move ${cat.name} later`}
                  disabled={index === state.categories.length - 1}
                  className="rounded-lg p-1 hover:bg-accent disabled:opacity-30"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              <div
                className="mb-3 flex items-center justify-center gap-2 rounded-xl py-4 text-3xl"
                style={
                  cat.color
                    ? { backgroundColor: cat.color, color: "#26221c" }
                    : {
                        backgroundColor: `var(--tone-${cat.tone}-bg)`,
                        color: `var(--tone-${cat.tone}-fg)`,
                      }
                }
              >
                {cat.emoji}
              </div>
              <div className="flex gap-2">
                <input
                  value={cat.emoji}
                  onChange={(e) => updateCategory(cat.id, { emoji: e.target.value })}
                  className="w-14 rounded-lg border border-input bg-background px-2 py-1 text-center text-xl"
                />
                <input
                  value={cat.name}
                  onChange={(e) => updateCategory(cat.id, { name: e.target.value })}
                  className="min-w-0 flex-1 rounded-lg border border-input bg-background px-2 py-1 text-sm"
                />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="color"
                  value={cat.color ?? "#e5e7eb"}
                  onChange={(e) => updateCategory(cat.id, { color: e.target.value })}
                  className="h-8 w-10 cursor-pointer rounded-md border border-input bg-background"
                  title="Tile colour"
                />
                <span className="text-xs text-muted-foreground">{counts[cat.id] ?? 0} cards</span>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        `Delete "${cat.name}" and its ${counts[cat.id] ?? 0} cards? This cannot be undone.`,
                      )
                    ) {
                      deleteCategory(cat.id);
                      writeAudit(role ?? "unknown", `Deleted topic "${cat.name}"`);
                    }
                  }}
                  className="ml-auto flex items-center gap-1 rounded-lg bg-destructive/10 px-2 py-1.5 text-sm text-destructive hover:bg-destructive/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------- Cards */

function CardsTab() {
  const { state, addCard, deleteCard, toggleLock } = useAAC();
  const { role } = useAuth();
  const [catId, setCatId] = useState(state.categories[0]?.id ?? "");
  const [label, setLabel] = useState("");
  const [emoji, setEmoji] = useState("");

  const cards = state.cards.filter((c) => c.categoryId === catId);

  return (
    <div className="space-y-6">
      <Panel title="Add a new card">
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
            className="min-w-40 flex-1 rounded-xl border border-input bg-background px-3 py-2"
          />
          <button
            onClick={() => {
              if (!label.trim() || !emoji.trim()) return;
              addCard({ label: label.trim(), emoji: emoji.trim(), categoryId: catId });
              writeAudit(role ?? "unknown", `Added card "${label.trim()}"`);
              setLabel("");
              setEmoji("");
            }}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </Panel>

      <div>
        <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Cards in this topic ({cards.length})
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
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
                writeAudit(role ?? "unknown", `Deleted card "${card.label}"`);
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
          className="min-w-0 flex-1 rounded-lg border border-input bg-background px-2 py-1"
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
          className={cn(
            "flex items-center justify-center rounded-lg px-2 py-1.5 text-sm",
            locked
              ? "bg-primary/15 text-primary"
              : "bg-secondary text-muted-foreground hover:bg-accent",
          )}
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

/* ----------------------------------------------------------- Quick phrases */

function QuickTab() {
  const { state, addQuick, deleteQuick } = useAAC();
  const [label, setLabel] = useState("");
  const [emoji, setEmoji] = useState("");
  return (
    <div className="space-y-6">
      <Panel title="Add a quick phrase">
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
            className="min-w-40 flex-1 rounded-xl border border-input bg-background px-3 py-2"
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
      </Panel>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-border">
        {state.quickPhrases.map((q) => (
          <li key={q.id} className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{q.emoji}</span>
              <span>{q.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => speak(q.label, state.tts)}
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

/* ------------------------------------------------------------------- Voice */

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
    <div className="space-y-6">
      <Panel>
        <div className="max-w-xl space-y-6">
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
      </Panel>
      <VoicePacksPanel />
    </div>
  );
}

/* ------------------------------------------------------------- Voice packs */

function VoicePacksPanel() {
  const { state, addVoicePreset, deleteVoicePreset, importVoicePresets } = useAAC();
  const { role } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [lock, setLock] = useState(false);
  const [pass, setPass] = useState("");
  const [pending, setPending] = useState<{ presets: PackPreset[]; rows: PresetDiffRow[] } | null>(
    null,
  );

  const saveFile = (text: string, ext: string) => {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `talkilearn-voice-pack.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doExport = async () => {
    try {
      if (lock) {
        if (pass.length < 8) throw new Error("Use a passphrase of at least 8 characters.");
        saveFile(await encryptVoicePack(state.voicePresets, pass), "vb.json");
        setMsg("Locked voice pack downloaded (AES-256-GCM).");
      } else {
        saveFile(JSON.stringify(buildVoicePack(state.voicePresets), null, 2), "json");
        setMsg("Voice pack downloaded.");
      }
      writeAudit(
        role ?? "unknown",
        `Exported ${lock ? "locked " : ""}voice pack (${state.voicePresets.length} presets)`,
      );
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not export that pack.");
    }
  };

  const doImport = async (file: File) => {
    try {
      const text = await file.text();
      if (isLockedPack(text) && pass.length === 0) {
        setMsg("That pack is locked — type its passphrase above, then import again.");
        return;
      }
      const presets = await readVoicePackFile(text, pass);
      setPending({ presets, rows: diffVoicePack(presets, state.voicePresets) });
      setMsg(null);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not read that voice pack.");
    }
  };

  const confirmImport = () => {
    if (!pending) return;
    importVoicePresets(pending.presets);
    const newCount = pending.rows.filter((r) => r.status === "new").length;
    const changed = pending.rows.filter((r) => r.status === "changed").length;
    setMsg(`Imported ${pending.presets.length} presets — ${newCount} new, ${changed} changed.`);
    writeAudit(
      role ?? "unknown",
      `Imported voice pack (${pending.presets.length} presets: ${newCount} new, ${changed} changed)`,
    );
    setPending(null);
  };

  return (
    <Panel title="Voice packs">
      <p className="text-sm text-muted-foreground">
        Save the voice settings above as a named preset, share the file with school or therapy, and
        import packs from others. Imports show you exactly what changes before anything is saved,
        and packs can be locked with a passphrase.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Preset name, e.g. Calm slow voice"
          className="min-w-52 flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm"
        />
        <button
          onClick={() => {
            if (!name.trim()) return;
            addVoicePreset(name.trim(), { ...state.tts });
            writeAudit(role ?? "unknown", `Saved voice preset "${name.trim()}"`);
            setName("");
          }}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110"
        >
          <Plus className="mr-1 inline h-4 w-4" />
          Save current voice
        </button>
        <button
          onClick={() => void doExport()}
          disabled={state.voicePresets.length === 0}
          className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-40"
        >
          <Download className="mr-1 inline h-4 w-4" />
          Export pack
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          <Upload className="mr-1 inline h-4 w-4" />
          Import pack
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void doImport(f);
            e.target.value = "";
          }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-muted/40 p-3 ring-1 ring-border">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} />
          Lock packs with a passphrase
        </label>
        <input
          type="password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          placeholder="Passphrase (also used to open locked packs)"
          className="min-w-56 flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm"
        />
      </div>

      {pending && (
        <div className="mt-3 rounded-2xl bg-card p-4 ring-1 ring-border">
          <h4 className="text-sm font-semibold">Review before saving</h4>
          <ul className="mt-2 space-y-2">
            {pending.rows.map((r) => (
              <li key={r.name} className="rounded-xl bg-muted/40 px-3 py-2 text-sm">
                <span className="font-medium">{r.name}</span>
                <span
                  className={cn(
                    "ml-2 rounded-full px-2 py-0.5 text-xs font-semibold",
                    r.status === "new" && "bg-primary/15 text-primary",
                    r.status === "changed" && "bg-amber-500/20 text-amber-700",
                    r.status === "same" && "bg-secondary text-muted-foreground",
                  )}
                >
                  {r.status === "new" ? "new" : r.status === "changed" ? "changed" : "no change"}
                </span>
                {r.changes.length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">{r.changes.join(" · ")}</p>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <button
              onClick={confirmImport}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110"
            >
              Apply these presets
            </button>
            <button
              onClick={() => setPending(null)}
              className="rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {msg && <p className="mt-2 text-sm text-muted-foreground">{msg}</p>}
      <ul className="mt-4 space-y-2">
        {state.voicePresets.length === 0 && (
          <li className="text-sm text-muted-foreground">No saved presets yet.</li>
        )}
        {state.voicePresets.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/40 p-3 text-sm ring-1 ring-border"
          >
            <span className="font-medium">{p.name}</span>
            <span className="text-xs text-muted-foreground">
              speed {p.settings.rate.toFixed(2)} · tone {p.settings.pitch.toFixed(2)}
              {p.settings.lang ? ` · ${p.settings.lang}` : ""}
            </span>
            <button
              onClick={() => speak("Hello, I am your voice.", p.settings)}
              className="ml-auto rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent"
            >
              Play
            </button>
            <button
              onClick={() => deleteVoicePreset(p.id)}
              className="rounded-lg bg-destructive/10 p-2 text-destructive hover:bg-destructive/20"
              aria-label={`Delete ${p.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}


/* -------------------------------------------------------------- Appearance */

function AppearanceTab() {
  const { state, setTheme, setBackground, setDensity, setShowLabels } = useAAC();
  const bg = state.background;
  const densities: { id: Density; label: string; hint: string }[] = [
    { id: "cozy", label: "Cozy", hint: "Fewer, bigger buttons" },
    { id: "regular", label: "Regular", hint: "Balanced" },
    { id: "dense", label: "Dense", hint: "More on screen" },
  ];
  const modes: { id: BackgroundMode; label: string }[] = [
    { id: "theme", label: "Theme default" },
    { id: "color", label: "Solid colour" },
    { id: "gradient", label: "Gradient" },
    { id: "pattern", label: "Pattern" },
  ];

  return (
    <div className="space-y-6">
      {/* Live preview */}
      <Panel>
        <div className="mb-4 flex items-center gap-2">
          <ImageIcon className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Live board preview</h2>
        </div>
        <div className="overflow-hidden rounded-2xl ring-1 ring-border" style={backgroundStyle(bg)}>
          <div className="border-b border-border/60 bg-card/80 px-4 py-2 text-xs text-muted-foreground backdrop-blur">
            Tap a picture to start talking…
          </div>
          <div className="grid grid-cols-3 gap-3 p-4 sm:grid-cols-4">
            {state.categories.slice(0, 8).map((cat) => (
              <div
                key={cat.id}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl shadow-sm"
                style={
                  cat.color
                    ? { backgroundColor: cat.color, color: "#26221c" }
                    : {
                        backgroundColor: `var(--tone-${cat.tone}-bg)`,
                        color: `var(--tone-${cat.tone}-fg)`,
                      }
                }
              >
                <span className="text-2xl sm:text-3xl">{cat.emoji}</span>
                {state.showLabels && (
                  <span className="px-1 text-center text-[10px] font-semibold leading-tight">
                    {cat.name}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Changes below update this preview and the child board instantly.
        </p>
      </Panel>

      <Panel title="Background style">
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {modes.map((m) => (
            <button
              key={m.id}
              onClick={() => setBackground({ mode: m.id })}
              className={cn(
                "rounded-xl border px-3 py-2.5 text-sm font-medium transition",
                bg.mode === m.id ? "border-primary bg-primary/10" : "border-input hover:bg-accent",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        {bg.mode !== "theme" && (
          <div className="space-y-5">
            <div>
              <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                Base colour
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setBackground({ color: c })}
                    aria-label={`Base colour ${c}`}
                    className={cn(
                      "h-9 w-9 rounded-full ring-2 transition",
                      bg.color === c ? "ring-primary" : "ring-border",
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <input
                  type="color"
                  value={bg.color}
                  onChange={(e) => setBackground({ color: e.target.value })}
                  className="h-9 w-12 cursor-pointer rounded-md border border-input bg-background"
                />
              </div>
            </div>

            {(bg.mode === "gradient" || bg.mode === "pattern") && (
              <div>
                <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                  {bg.mode === "gradient" ? "Second colour" : "Pattern colour"}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {INK_SWATCHES.map((c) => (
                    <button
                      key={c}
                      onClick={() => setBackground({ color2: c })}
                      aria-label={`Accent colour ${c}`}
                      className={cn(
                        "h-9 w-9 rounded-full ring-2 transition",
                        bg.color2 === c ? "ring-primary" : "ring-border",
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={bg.color2}
                    onChange={(e) => setBackground({ color2: e.target.value })}
                    className="h-9 w-12 cursor-pointer rounded-md border border-input bg-background"
                  />
                </div>
              </div>
            )}

            {bg.mode === "pattern" && (
              <>
                <div>
                  <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                    Pattern
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {PATTERNS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setBackground({ pattern: p.id as PatternId })}
                        className={cn(
                          "overflow-hidden rounded-xl border text-left transition",
                          bg.pattern === p.id
                            ? "border-primary ring-2 ring-primary/40"
                            : "border-border hover:border-primary/50",
                        )}
                      >
                        <div
                          className="h-14"
                          style={backgroundStyle({ ...bg, mode: "pattern", pattern: p.id })}
                        />
                        <div className="px-2 py-1.5 text-xs font-medium">{p.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Pattern size: {bg.scale}px
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      step={2}
                      value={bg.scale}
                      onChange={(e) => setBackground({ scale: parseInt(e.target.value, 10) })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Strength: {Math.round(bg.opacity * 100)}%
                    </label>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      step={5}
                      value={Math.round(bg.opacity * 100)}
                      onChange={(e) =>
                        setBackground({ opacity: parseInt(e.target.value, 10) / 100 })
                      }
                      className="w-full"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </Panel>

      <Panel>
        <div className="mb-4 flex items-center gap-2">
          <Palette className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Colour theme</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id as ThemeId)}
              className={cn(
                "flex flex-col overflow-hidden rounded-2xl border text-left transition",
                state.theme === t.id
                  ? "border-primary ring-2 ring-primary/40"
                  : "border-border hover:border-primary/50",
              )}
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
      </Panel>

      <Panel title="Button size">
        <div className="grid grid-cols-3 gap-2">
          {densities.map((d) => (
            <button
              key={d.id}
              onClick={() => setDensity(d.id)}
              className={cn(
                "rounded-xl border px-3 py-3 text-left transition",
                state.density === d.id
                  ? "border-primary bg-primary/10"
                  : "border-input hover:bg-accent",
              )}
            >
              <div className="text-sm font-semibold">{d.label}</div>
              <div className="text-xs text-muted-foreground">{d.hint}</div>
            </button>
          ))}
        </div>
      </Panel>

      <Panel>
        <ToggleRow
          label="Show word labels under pictures"
          checked={state.showLabels}
          onChange={setShowLabels}
        />
      </Panel>
    </div>
  );
}

/* ---------------------------------------------------------------- Language */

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
      <Panel title="Preferred language">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {LANG_LIST.map((l) => (
            <button
              key={l.id}
              onClick={() => setUILang(l.id)}
              className={cn(
                "rounded-xl border px-3 py-2 text-left transition",
                state.uiLang === l.id
                  ? "border-primary bg-primary/10"
                  : "border-input hover:bg-accent",
              )}
            >
              <div className="text-sm font-semibold">{l.name}</div>
              <div className="text-xs text-muted-foreground">{l.hint}</div>
            </button>
          ))}
        </div>
      </Panel>

      <Panel>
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
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left",
                  state.tts.voiceURI === v.voiceURI
                    ? "border-primary bg-primary/10"
                    : "border-input hover:bg-accent",
                )}
              >
                <span className="text-sm">
                  {v.name} <span className="text-muted-foreground">({v.lang})</span>
                </span>
                {state.tts.voiceURI === v.voiceURI && <Check className="h-4 w-4 text-primary" />}
              </button>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------- Usage */

function UsageTab() {
  const { state, clearUsage } = useAAC();
  const { role } = useAuth();
  const rows = useMemo(() => {
    const all = [...state.cards, ...state.quickPhrases.map((q) => ({ ...q, categoryId: "quick" }))];
    return all
      .map((c) => ({ ...c, count: state.usage[c.id] ?? 0 }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [state.cards, state.quickPhrases, state.usage]);
  const max = rows[0]?.count ?? 1;
  const total = rows.reduce((n, r) => n + r.count, 0);

  const byTopic = useMemo(() => {
    const m: Record<string, number> = {};
    rows.forEach((r) => (m[r.categoryId] = (m[r.categoryId] ?? 0) + r.count));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const exportCsv = () => {
    const csv = [
      "label,topic,count",
      ...rows.map((r) => `"${r.label}","${r.categoryId}",${r.count}`),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `talkilearn-progress-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Words spoken" value={total} />
        <Stat label="Unique cards" value={rows.length} />
        <Stat label="Top word" value={rows[0]?.label ?? "—"} />
        <Stat label="Top topic" value={byTopic[0]?.[0] ?? "—"} />
      </div>

      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Most used words</h2>
          <div className="flex gap-2">
            <button
              onClick={exportCsv}
              className="rounded-xl bg-secondary px-3 py-1.5 text-sm hover:bg-accent"
            >
              Export CSV
            </button>
            {can(role, "usage.reset") && (
              <button
                onClick={clearUsage}
                className="rounded-xl bg-secondary px-3 py-1.5 text-sm hover:bg-accent"
              >
                Reset counts
              </button>
            )}
          </div>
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
      </Panel>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 truncate text-2xl font-semibold capitalize">{value}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ Backup */

function BackupTab() {
  const { state, exportData, importData, importVocabularyPack, nextPackRevision } = useAAC();
  const packRef = useRef<HTMLInputElement>(null);
  const [packMsg, setPackMsg] = useState<string | null>(null);
  const [packErr, setPackErr] = useState<string | null>(null);

  const importPack = async (file: File, mode: "merge" | "replace") => {
    setPackMsg(null);
    setPackErr(null);
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed?.kind !== "talkilearn-offline-pack" || !Array.isArray(parsed.cards)) {
        throw new Error("That file is not a TALKI-LEARN offline vocabulary pack.");
      }
      const meta = readPackMeta(parsed);
      importVocabularyPack(parsed, mode);
      const version = `v${meta.format}.${meta.revision}`;
      writeAudit(
        role ?? "unknown",
        `Imported offline pack ${version} (${mode}) — ${parsed.cards.length} cards`,
      );
      setPackMsg(
        `Imported pack ${version}${meta.exportedAt ? ` from ${new Date(meta.exportedAt).toLocaleDateString()}` : ""} — ${parsed.categories?.length ?? 0} topics and ${parsed.cards.length} cards (${mode}).${meta.format > PACK_FORMAT ? " This pack is newer than this app; some settings may be ignored." : ""}`,
      );
    } catch (e) {
      setPackErr((e as Error).message);
    }
  };
  const { role } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pass, setPass] = useState("");
  const [encrypt, setEncrypt] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const download = (text: string, ext: string) => {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `talkilearn-backup-${new Date().toISOString().slice(0, 10)}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doExport = async () => {
    setErr(null);
    setMsg(null);
    try {
      setBusy(true);
      const json = exportData();
      if (encrypt) {
        if (pass.length < 8) throw new Error("Use a passphrase of at least 8 characters.");
        download(await encryptBackup(json, pass), "tt.json");
        setMsg("Encrypted backup downloaded (AES-256-GCM).");
      } else {
        download(json, "json");
        setMsg("Plain backup downloaded — keep it somewhere safe.");
      }
      writeAudit(
        role ?? "unknown",
        encrypt ? "Exported encrypted backup" : "Exported plain backup",
      );
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const doImport = async (file: File) => {
    setErr(null);
    setMsg(null);
    try {
      setBusy(true);
      const text = await file.text();
      const json = isEnvelope(text) ? await decryptBackup(text, pass) : text;
      importData(json);
      setMsg("Backup restored.");
      writeAudit(role ?? "unknown", "Restored a backup");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <Panel title="Encrypted backup & restore">
        <p className="text-sm text-muted-foreground">
          Backups contain every topic, card, phrase, favourite and setting. Encrypted files use
          AES-256-GCM with a key derived from your passphrase (PBKDF2, 250k rounds) — the passphrase
          is never stored, so keep it safe.
        </p>

        <div className="mt-4 space-y-3">
          <ToggleRow label="Encrypt the backup file" checked={encrypt} onChange={setEncrypt} />
          <input
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder="Backup passphrase (min 8 characters)"
            className="w-full rounded-xl border border-input bg-background px-3 py-2"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {can(role, "backup.export") && (
            <button
              disabled={busy}
              onClick={doExport}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110 disabled:opacity-50"
            >
              <Download className="h-4 w-4" /> Export backup
            </button>
          )}
          {can(role, "backup.import") ? (
            <button
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 rounded-xl bg-secondary px-4 py-2 font-medium hover:bg-accent disabled:opacity-50"
            >
              <Upload className="h-4 w-4" /> Import backup
            </button>
          ) : (
            <span className="self-center text-xs text-muted-foreground">
              Your role cannot restore backups.
            </span>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) doImport(f);
              e.currentTarget.value = "";
            }}
          />
        </div>
        {msg && <p className="mt-3 text-sm text-primary">{msg}</p>}
        {err && <p className="mt-3 text-sm text-destructive">{err}</p>}
      </Panel>

      <Panel title="Offline mode exports">
        <p className="text-sm text-muted-foreground">
          Save the current board as a single self-contained file. The offline board opens in any
          browser with no internet and still speaks aloud using the device voice — useful for
          hospital visits, buses and schools with no Wi-Fi.
        </p>
        <p className="mt-2 text-sm">
          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
            Current pack version {packLabel(state.offlinePackRevision)}
          </span>{" "}
          <span className="text-xs text-muted-foreground">
            Every export bumps the revision so you can tell newer packs from older ones.
          </span>
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => {
              const rev = nextPackRevision();
              saveFile(
                `talkilearn-offline-${packLabel(rev)}-${new Date().toISOString().slice(0, 10)}.html`,
                offlineHtml(state, rev),
                "text/html",
              );
              writeAudit(role ?? "unknown", `Exported offline board (HTML) ${packLabel(rev)}`);
            }}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
          >
            <FileCode2 className="h-4 w-4" /> Download offline board
          </button>
          <button
            onClick={() => {
              const rev = nextPackRevision();
              saveFile(
                `talkilearn-vocabulary-${packLabel(rev)}-${new Date().toISOString().slice(0, 10)}.json`,
                JSON.stringify(vocabularyPack(state, rev), null, 2),
                "application/json",
              );
              writeAudit(role ?? "unknown", `Exported vocabulary pack ${packLabel(rev)}`);
            }}
            className="flex items-center gap-2 rounded-xl bg-secondary px-4 py-2 font-medium hover:bg-accent"
          >
            <Download className="h-4 w-4" /> Vocabulary pack (JSON)
          </button>
        </div>

        <div className="mt-6 rounded-2xl bg-muted/40 p-4 ring-1 ring-border">
          <h4 className="font-medium">Import an offline pack</h4>
          <p className="mt-1 text-sm text-muted-foreground">
            Load a vocabulary pack exported from another device — from a school tablet or a
            therapist's board. Add keeps your current board; replace swaps it entirely.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => {
                packRef.current?.setAttribute("data-mode", "merge");
                packRef.current?.click();
              }}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
            >
              <Upload className="h-4 w-4" /> Add pack to board
            </button>
            <button
              onClick={() => {
                packRef.current?.setAttribute("data-mode", "replace");
                packRef.current?.click();
              }}
              className="flex items-center gap-2 rounded-xl bg-secondary px-4 py-2 font-medium hover:bg-accent"
            >
              <Upload className="h-4 w-4" /> Replace board with pack
            </button>
            <input
              ref={packRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                const mode =
                  (e.currentTarget.getAttribute("data-mode") as "merge" | "replace") ?? "merge";
                e.currentTarget.value = "";
                if (!f) return;
                if (mode === "replace" && !confirm("Replace the whole board with this pack?"))
                  return;
                void importPack(f, mode);
              }}
            />
          </div>
          {packMsg && <p className="mt-3 text-sm text-primary">{packMsg}</p>}
          {packErr && <p className="mt-3 text-sm text-destructive">{packErr}</p>}
        </div>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ Access */

function AccessTab() {
  const { role, setRole, state } = useAuth();
  const roles: Role[] = ["admin", "parent", "therapist", "child"];
  const canSwitch = can(role, "roles.manage");

  return (
    <div className="space-y-6">
      <Panel title="Role-based access control">
        <p className="mb-4 text-sm text-muted-foreground">
          The signed-in profile ({state.user?.email ?? "—"}) is currently{" "}
          <strong>{role ? ROLE_LABEL[role] : "unassigned"}</strong>. Switching roles immediately
          changes which dashboard sections are available.
        </p>
        {!canSwitch && (
          <p className="mb-4 rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            Only an Administrator can switch roles. You can view the permission matrix below.
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {roles.map((r) => (
            <button
              key={r}
              disabled={!canSwitch}
              onClick={() => {
                if (!canSwitch) return;
                setRole(r);
                writeAudit(role ?? "unknown", `Switched active role to ${r}`, "access");
              }}
              className={cn(
                "rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60",
                role === r ? "border-primary bg-primary/10" : "border-input hover:bg-accent",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{ROLE_LABEL[r]}</span>
                {role === r && <Check className="h-4 w-4 text-primary" />}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{ROLE_BLURB[r]}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {ROLE_PERMISSIONS[r].length} permissions
              </p>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Permission matrix">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-3">Capability</th>
                {roles.map((r) => (
                  <th key={r} className="px-2 py-2 text-center capitalize">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ROLE_PERMISSIONS.admin.map((p) => (
                <tr key={p}>
                  <td className="py-2 pr-3 font-medium">{p}</td>
                  {roles.map((r) => (
                    <td key={r} className="px-2 py-2 text-center">
                      {can(r, p) ? (
                        <Check className="mx-auto h-4 w-4 text-primary" />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------- Audit */

const AUDIT_KIND_LABELS: Record<string, string> = {
  account: "Sign-ins & account",
  security: "Security & lock",
  sos: "Emergency",
  access: "Roles & access",
  voice: "Voice",
  backup: "Backup & export",
  board: "Board changes",
};

function AuditTab() {
  const { state, clearAudit } = useAAC();
  const [q, setQ] = useState("");
  const [actor, setActor] = useState("all");
  const [kind, setKind] = useState<string>("all");

  const actors = useMemo(
    () => Array.from(new Set(state.audit.map((a) => a.actor))).sort(),
    [state.audit],
  );

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.audit.filter(
      (a) =>
        (actor === "all" || a.actor === actor) &&
        (kind === "all" || (a.kind ?? "board") === kind) &&
        (!needle ||
          a.action.toLowerCase().includes(needle) ||
          a.actor.toLowerCase().includes(needle) ||
          new Date(a.at).toLocaleString().toLowerCase().includes(needle)),
    );
  }, [state.audit, q, actor, kind]);

  const stamp = new Date().toISOString().slice(0, 10);

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [
      "timestamp,type,actor,action",
      ...rows.map((a) =>
        [esc(new Date(a.at).toISOString()), esc(AUDIT_KIND_LABELS[a.kind ?? "board"]), esc(a.actor), esc(a.action)].join(","),
      ),
    ].join("\n");
    saveFile(`talkilearn-audit-${stamp}.csv`, csv, "text/csv");
  };

  const exportJson = () =>
    saveFile(
      `talkilearn-audit-${stamp}.json`,
      JSON.stringify(
        { kind: "talkilearn-audit", exportedAt: new Date().toISOString(), entries: rows },
        null,
        2,
      ),
      "application/json",
    );

  return (
    <Panel>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Audit log ({rows.length}
          {rows.length !== state.audit.length ? ` of ${state.audit.length}` : ""})
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportCsv}
            disabled={rows.length === 0}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:brightness-110 disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> CSV
          </button>
          <button
            onClick={exportJson}
            disabled={rows.length === 0}
            className="flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-1.5 text-sm hover:bg-accent disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> JSON
          </button>
          <button
            onClick={clearAudit}
            className="rounded-xl bg-secondary px-3 py-1.5 text-sm hover:bg-accent"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search actions, people or dates…"
            className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-3"
          />
        </div>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          className="rounded-xl border border-input bg-background px-3 py-2"
          aria-label="Filter by type"
        >
          <option value="all">All types</option>
          {Object.entries(AUDIT_KIND_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          className="rounded-xl border border-input bg-background px-3 py-2"
          aria-label="Filter by person"
        >
          <option value="all">Everyone</option>
          {actors.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {state.audit.length === 0 ? "No changes recorded yet." : "No entries match that search."}
        </p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {rows.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 py-2">
              <span className="flex items-center gap-2">
                <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {AUDIT_KIND_LABELS[a.kind ?? "board"]}
                </span>
                {a.action}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {a.actor} · {new Date(a.at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ----------------------------------------------------------------- Account */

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
      <Panel title="Signed in as">
        {state.user ? (
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-medium">{state.user.name}</div>
              <div className="text-sm text-muted-foreground">{state.user.email}</div>
              <div className="mt-1 inline-block rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                {ROLE_LABEL[state.user.role]}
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
      </Panel>

      <Panel title="Change password">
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
                  className={cn(
                    "flex items-center gap-1.5",
                    c.ok ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-1.5 w-1.5 rounded-full",
                      c.ok ? "bg-primary" : "bg-muted-foreground/40",
                    )}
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
                writeAudit(state.user?.role ?? "unknown", "Changed account password");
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
      </Panel>

      <section className="rounded-2xl bg-card p-6 ring-1 ring-destructive/40">
        <h2 className="mb-2 text-lg font-semibold text-destructive">Delete account</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Removes the account from this device. Board data and cards stay unless you reset them.
        </p>
        <button
          onClick={() => {
            if (confirm("Delete this account? You'll need to sign up again to use TALKI-LEARN.")) {
              deleteAccount();
              navigate({ to: "/auth" });
            }
          }}
          className="rounded-xl bg-destructive px-4 py-2 font-medium text-destructive-foreground hover:brightness-110"
        >
          Delete account
        </button>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- Security */

const TIMEOUTS = [0, 2, 5, 10, 15, 30];

function SecurityTab() {
  const { state, setPin, resetAll, setSessionTimeout } = useAAC();
  const { role, lockSession: lockNow } = useAuth();
  const [pin1, setPin1] = useState("");
  const [pin2, setPin2] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="max-w-xl space-y-6">
      <Panel title="Change parent PIN">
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
              writeAudit(role ?? "unknown", "Changed the parent PIN");
            }}
            className="rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground hover:brightness-110"
          >
            Save PIN
          </button>
          {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
        </div>
      </Panel>

      <Panel title="Session timeout & lock">
        <p className="mb-3 text-sm text-muted-foreground">
          After this much inactivity the app locks and asks for the account password again.
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {TIMEOUTS.map((t) => (
            <button
              key={t}
              onClick={() => {
                setSessionTimeout(t);
                writeAudit(role ?? "unknown", `Set session timeout to ${t || "never"}`);
              }}
              className={cn(
                "rounded-xl border px-2 py-2 text-sm font-medium transition",
                state.sessionTimeoutMin === t
                  ? "border-primary bg-primary/10"
                  : "border-input hover:bg-accent",
              )}
            >
              {t === 0 ? "Never" : `${t}m`}
            </button>
          ))}
        </div>
        <button
          onClick={lockNow}
          className="mt-4 flex items-center gap-2 rounded-xl bg-secondary px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          <Lock className="h-4 w-4" /> Lock session now
        </button>
      </Panel>

      <Panel title="Privacy">
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Topics, cards, favourites and usage stay on this device only.</li>
          <li>No ads, no third-party tracking, no cloud sync.</li>
          <li>The dashboard is protected by a local PIN plus role permissions.</li>
          <li>Passwords are stored as a SHA-256 hash; backups use AES-256-GCM.</li>
        </ul>
      </Panel>

      {can(role, "data.reset") && (
        <section className="rounded-2xl bg-card p-6 ring-1 ring-destructive/40">
          <h2 className="mb-2 text-lg font-semibold text-destructive">Reset everything</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Deletes all custom topics, cards, favourites, usage, background and restores the default
            PIN.
          </p>
          <button
            onClick={() => {
              if (confirm("Reset TALKI-LEARN to defaults? This cannot be undone.")) resetAll();
            }}
            className="rounded-xl bg-destructive px-4 py-2 font-medium text-destructive-foreground hover:brightness-110"
          >
            Reset all data
          </button>
        </section>
      )}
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
        className={cn(
          "relative h-6 w-11 rounded-full transition",
          checked ? "bg-primary" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition",
            checked ? "left-5" : "left-0.5",
          )}
        />
      </button>
    </label>
  );
}
