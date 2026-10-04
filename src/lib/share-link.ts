import type { Card, Category, QuickPhrase } from "./aac-store";

/** A board shared through a link. Everything travels inside the URL — nothing is uploaded. */
export type SharedBoard = {
  kind: "voicebridge-board";
  v: 1;
  name: string;
  emoji: string;
  categories: Category[];
  cards: Card[];
  quickPhrases: QuickPhrase[];
};

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(data: string): string {
  const padded = data.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeBoard(board: Omit<SharedBoard, "kind" | "v">): string {
  return toBase64Url(JSON.stringify({ kind: "voicebridge-board", v: 1, ...board }));
}

export function decodeBoard(input: string): SharedBoard {
  // Accept a full URL, a "#board=…" fragment, or the raw payload.
  let payload = input.trim();
  const match = payload.match(/[#?&]board=([A-Za-z0-9\-_]+)/);
  if (match) payload = match[1];
  const parsed = JSON.parse(fromBase64Url(payload)) as SharedBoard;
  if (parsed?.kind !== "voicebridge-board" || !Array.isArray(parsed.cards)) {
    throw new Error("That link is not a TALKI-LEARN board share link.");
  }
  return parsed;
}

/** Build a full share URL for the current origin. */
export function shareUrl(board: Omit<SharedBoard, "kind" | "v">): string {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}/settings#board=${encodeBoard(board)}`;
}
