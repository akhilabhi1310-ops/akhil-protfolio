/**
 * AES-GCM encrypted backup envelope, keyed from a passphrase via PBKDF2.
 * Runs entirely in the browser — nothing leaves the device.
 */

export type Envelope = {
  format: "voicebridge-encrypted-backup";
  version: 1;
  kdf: "PBKDF2-SHA256";
  iterations: number;
  salt: string; // base64
  iv: string; // base64
  data: string; // base64 ciphertext
  createdAt: string;
};

const ITERATIONS = 250_000;

function b64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
}

function unb64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: ITERATIONS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptBackup(json: string, passphrase: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    new TextEncoder().encode(json),
  );
  const env: Envelope = {
    format: "voicebridge-encrypted-backup",
    version: 1,
    kdf: "PBKDF2-SHA256",
    iterations: ITERATIONS,
    salt: b64(salt),
    iv: b64(iv),
    data: b64(cipher),
    createdAt: new Date().toISOString(),
  };
  return JSON.stringify(env, null, 2);
}

/** Backups written before the TALKI-LEARN rename carry the old marker. */
const ENVELOPE_FORMATS = ["voicebridge-encrypted-backup", "talktiles-encrypted-backup"];

export function isEnvelope(text: string): boolean {
  try {
    const p = JSON.parse(text) as Partial<Envelope>;
    return ENVELOPE_FORMATS.includes(p.format as string);
  } catch {
    return false;
  }
}

export async function decryptBackup(text: string, passphrase: string): Promise<string> {
  const env = JSON.parse(text) as Envelope;
  if (!ENVELOPE_FORMATS.includes(env.format))
    throw new Error("Not a TALKI-LEARN backup file.");

  const key = await deriveKey(passphrase, unb64(env.salt));
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: unb64(env.iv) as BufferSource },
      key,
      unb64(env.data) as BufferSource,
    );
    return new TextDecoder().decode(plain);
  } catch {
    throw new Error("Wrong passphrase, or the file is damaged.");
  }
}
