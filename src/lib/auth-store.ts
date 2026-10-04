import { useCallback, useEffect, useState } from "react";
import type { Role } from "./rbac";
import { audit } from "./aac-store";

const who = () => get().user?.name || get().user?.email || "Unknown";

export type { Role };

export type AuthUser = {
  name: string;
  email: string;
  role: Role;
  passwordHash: string; // sha-256 hex
  createdAt: number;
};

export type AuthState = {
  user: AuthUser | null;
  loggedIn: boolean;
  lastActivity: number;
  lockedOut: boolean; // session timed out — needs password again
};

const KEY = "aac-auth-v1";

const initial: AuthState = { user: null, loggedIn: false, lastActivity: 0, lockedOut: false };

function load(): AuthState {
  if (typeof window === "undefined") return initial;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    return { ...initial, ...JSON.parse(raw) };
  } catch {
    return initial;
  }
}

function save(s: AuthState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

const listeners = new Set<() => void>();
let current: AuthState | null = null;
function get(): AuthState {
  if (current === null) current = load();
  return current;
}
function set(u: (s: AuthState) => AuthState) {
  current = u(get());
  save(current);
  listeners.forEach((l) => l());
}

export function touchSession() {
  const s = get();
  if (!s.loggedIn || s.lockedOut) return;
  // avoid write storms
  if (Date.now() - s.lastActivity < 15_000) return;
  set((x) => ({ ...x, lastActivity: Date.now() }));
}

export function lockSession() {
  const s = get();
  if (!s.loggedIn || s.lockedOut) return;
  set((x) => ({ ...x, lockedOut: true }));
  audit(who(), "Screen locked (inactivity timeout)", "security");
}

export async function hashPassword(password: string): Promise<string> {
  const enc = new TextEncoder().encode(password);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// At least 8 chars, one uppercase, one number, one special
const SPECIAL = "!@#$%^&*(),.?\":{}|<>_\\-+=/\\\\\\[\\]~`';";
export const passwordRegex = new RegExp(
  `^(?=.*[A-Z])(?=.*\\d)(?=.*[${SPECIAL}])[A-Za-z\\d${SPECIAL}]{8,}$`,
);

export function validatePassword(pw: string): string[] {
  const errs: string[] = [];
  if (pw.length < 8) errs.push("At least 8 characters");
  if (!/[A-Z]/.test(pw)) errs.push("One uppercase letter (A–Z)");
  if (!/\d/.test(pw)) errs.push("One number (0–9)");
  if (!/[!@#$%^&*(),.?":{}|<>_\-+=/\\[\]~`';]/.test(pw)) errs.push("One special character");
  return errs;
}

export function useAuth() {
  const [, force] = useState(0);
  useEffect(() => {
    current = load();
    force((n) => n + 1);
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  const state = get();

  const signUp = useCallback(
    async (input: { name: string; email: string; role: Role; password: string }) => {
      const errs = validatePassword(input.password);
      if (errs.length) throw new Error(errs.join(", "));
      const passwordHash = await hashPassword(input.password);
      const user: AuthUser = {
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        role: input.role,
        passwordHash,
        createdAt: Date.now(),
      };
      set(() => ({ user, loggedIn: true, lastActivity: Date.now(), lockedOut: false }));
      audit(user.name || user.email, `Account created (${user.role})`, "account");
    },
    [],
  );

  const login = useCallback(async (email: string, password: string) => {
    const s = get();
    if (!s.user) throw new Error("No account exists on this device yet. Please sign up first.");
    if (s.user.email !== email.trim().toLowerCase()) {
      audit(email.trim() || "Unknown", "Sign-in failed (unknown email)", "account");
      throw new Error("Email does not match.");
    }
    const h = await hashPassword(password);
    if (h !== s.user.passwordHash) {
      audit(who(), "Sign-in failed (wrong password)", "account");
      throw new Error("Incorrect password.");
    }
    set((x) => ({ ...x, loggedIn: true, lockedOut: false, lastActivity: Date.now() }));
    audit(who(), "Signed in", "account");
  }, []);

  /** Re-enter password after a session timeout, without leaving the app. */
  const unlock = useCallback(async (password: string) => {
    const s = get();
    if (!s.user) throw new Error("No account");
    const h = await hashPassword(password);
    if (h !== s.user.passwordHash) {
      audit(who(), "Unlock failed (wrong password)", "security");
      throw new Error("Incorrect password.");
    }
    set((x) => ({ ...x, lockedOut: false, lastActivity: Date.now() }));
    audit(who(), "Screen unlocked", "security");
  }, []);

  const logout = useCallback(() => {
    if (get().loggedIn) audit(who(), "Signed out", "account");
    set((s) => ({ ...s, loggedIn: false, lockedOut: false, lastActivity: 0 }));
  }, []);

  const setRole = useCallback((role: Role) => {
    set((s) => (s.user ? { ...s, user: { ...s.user, role } } : s));
  }, []);

  const changePassword = useCallback(async (currentPw: string, next: string) => {
    const s = get();
    if (!s.user) throw new Error("No account");
    const h = await hashPassword(currentPw);
    if (h !== s.user.passwordHash) throw new Error("Current password is incorrect.");
    const errs = validatePassword(next);
    if (errs.length) throw new Error(errs.join(", "));
    const passwordHash = await hashPassword(next);
    set((x) => ({ ...x, user: x.user ? { ...x.user, passwordHash } : null }));
    audit(who(), "Password changed", "security");
  }, []);

  const deleteAccount = useCallback(() => {
    if (typeof window !== "undefined") localStorage.removeItem(KEY);
    set(() => initial);
  }, []);

  return {
    state,
    role: state.user?.role ?? null,
    signUp,
    login,
    unlock,
    logout,
    setRole,
    changePassword,
    deleteAccount,
    touchSession,
    lockSession,
  };
}
