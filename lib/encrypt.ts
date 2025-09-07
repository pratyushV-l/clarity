// Simple AES-GCM encryption at rest using a key derived from the passcode.
// The derived key is held in memory/sessionStorage for this session.

const KEY_SLOT = "clarity:encKey";

export async function deriveKey(passcode: string, saltB64: string) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(passcode),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  const salt = Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  return key;
}

export function setActiveKey(key: CryptoKey) {
  // Store a JWK in sessionStorage (ephemeral; clears on tab close).
  crypto.subtle.exportKey("jwk", key).then((jwk) => {
    sessionStorage.setItem(KEY_SLOT, JSON.stringify(jwk));
  });
}

export async function getActiveKey(): Promise<CryptoKey | null> {
  const raw = sessionStorage.getItem(KEY_SLOT);
  if (!raw) return null;
  try {
    const jwk = JSON.parse(raw);
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "AES-GCM" }, true, ["encrypt", "decrypt"]);
    return key;
  } catch {
    return null;
  }
}

export async function encryptString(plaintext: string, key: CryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plaintext));
  const b64 = btoa(String.fromCharCode(...new Uint8Array(ct)));
  const ivb64 = btoa(String.fromCharCode(...iv));
  return `enc:${ivb64}:${b64}`;
}

export async function decryptString(payload: string, key: CryptoKey) {
  if (!payload.startsWith("enc:")) return payload;
  const [, ivb64, b64] = payload.split(":");
  const iv = Uint8Array.from(atob(ivb64), (c) => c.charCodeAt(0));
  const data = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
  return new TextDecoder().decode(pt);
}
