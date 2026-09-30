export type Role = "admin" | "parent" | "therapist" | "child";

export type Permission =
  | "board.use"
  | "cards.edit"
  | "topics.edit"
  | "quick.edit"
  | "voice.edit"
  | "appearance.edit"
  | "background.edit"
  | "usage.view"
  | "usage.reset"
  | "backup.export"
  | "backup.import"
  | "security.edit"
  | "account.manage"
  | "audit.view"
  | "data.reset"
  | "roles.manage";

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: [
    "board.use",
    "cards.edit",
    "topics.edit",
    "quick.edit",
    "voice.edit",
    "appearance.edit",
    "background.edit",
    "usage.view",
    "usage.reset",
    "backup.export",
    "backup.import",
    "security.edit",
    "account.manage",
    "audit.view",
    "data.reset",
    "roles.manage",
  ],
  parent: [
    "board.use",
    "cards.edit",
    "topics.edit",
    "quick.edit",
    "voice.edit",
    "appearance.edit",
    "background.edit",
    "usage.view",
    "usage.reset",
    "backup.export",
    "backup.import",
    "security.edit",
    "account.manage",
    "data.reset",
  ],
  therapist: [
    "board.use",
    "cards.edit",
    "topics.edit",
    "quick.edit",
    "voice.edit",
    "usage.view",
    "backup.export",
    "audit.view",
  ],
  child: ["board.use"],
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrator",
  parent: "Parent / Guardian",
  therapist: "Therapist",
  child: "Child",
};

export const ROLE_BLURB: Record<Role, string> = {
  admin: "Full control, including audit log and data reset.",
  parent: "Everything except the audit log — day-to-day owner of the board.",
  therapist: "Can edit vocabulary and review progress, but not security or account settings.",
  child: "Communication board only. No settings access.",
};

export function can(role: Role | undefined | null, perm: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(perm) ?? false;
}
