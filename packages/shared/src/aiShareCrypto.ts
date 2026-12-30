/**
 * 100% Client-Side Encrypted AI API Key Sharing (Web Crypto AES-256-GCM + PBKDF2-SHA256).
 *
 * SECURITY INVARIANTS:
 * - Zero server transmission: encryption and decryption happen strictly inside the browser.
 * - Authenticated encryption (AES-256-GCM) with 120,000-iteration PBKDF2-HMAC-SHA256 key derivation,
 *   16-byte random salt, and 12-byte random IV per share code.
 * - Passphrase is NEVER embedded inside share codes or URL fragments.
 */

export const AI_SHARE_PREFIX = 'YULIU-AI1:';

const FORMAT_VERSION = 1;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const PBKDF2_ITERATIONS = 120_000;
const MIN_CIPHERTEXT_BYTES = 16; // GCM auth tag length

export interface AiSharePayload {
  v: 1;
  presetId: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  temperature?: number;
  label?: string;
  createdAt: string;
  expiresAt?: string | null;
}

export type AiShareDecryptErrorCode =
  | 'no_crypto'
  | 'invalid_format'
  | 'empty_passphrase'
  | 'wrong_passphrase'
  | 'expired';

export type AiShareDecryptResult =
  | { ok: true; payload: AiSharePayload }
  | { ok: false; code: AiShareDecryptErrorCode };

function getSubtle(): SubtleCrypto | null {
  if (typeof globalThis === 'undefined' || !globalThis.crypto || !globalThis.crypto.subtle) {
    return null;
  }
  return globalThis.crypto.subtle;
}

export function isWebCryptoAvailable(): boolean {
  return getSubtle() !== null;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const clean = input.trim().replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (clean.length % 4)) % 4;
    const padded = clean + '='.repeat(padLen);
    if (typeof atob === 'function') {
      const binary = atob(padded);
      const out = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        out[i] = binary.charCodeAt(i);
      }
      return out;
    }
    return new Uint8Array(Buffer.from(padded, 'base64'));
  } catch {
    return null;
  }
}

/**
 * Generates an easy-to-type cryptographically random passphrase (unambiguous uppercase + digits).
 * 6 chars from 31-char alphabet => ~8.87e8 combinations, paired with 120k PBKDF2-SHA256.
 */
export function generateRandomSharePassphrase(length = 6): string {
  const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const buf = new Uint8Array(length);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < length; i++) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[buf[i] % alphabet.length];
  }
  return out;
}

/**
 * Extracts a `YULIU-AI1:<base64url>` share token from raw text, a chat snippet, or a URL hash.
 */
export function extractAiShareCode(rawInput: string): string | null {
  if (!rawInput) return null;
  let decoded = rawInput;
  try {
    if (rawInput.includes('%3A') || rawInput.includes('%3a')) {
      decoded = decodeURIComponent(rawInput);
    }
  } catch {
    // ignore malformed URI escape
  }
  const match = decoded.match(/YULIU-AI1:[A-Za-z0-9_-]{24,}/);
  return match ? match[0] : null;
}

async function deriveAesKey(
  subtle: SubtleCrypto,
  passphrase: string,
  salt: Uint8Array,
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/**
 * Encrypts a Local AI config bundle into a compact `YULIU-AI1:...` string using AES-256-GCM.
 */
export async function encryptAiShareCode(
  input: Omit<AiSharePayload, 'v' | 'createdAt'> & { createdAt?: string },
  rawPassphrase: string,
): Promise<string> {
  const subtle = getSubtle();
  if (!subtle) {
    throw new Error('WEB_CRYPTO_UNAVAILABLE');
  }
  const passphrase = rawPassphrase.trim();
  if (passphrase.length < 4) {
    throw new Error('PASSPHRASE_TOO_SHORT');
  }
  if (!input.baseUrl.trim() || !input.model.trim()) {
    throw new Error('INVALID_AI_CONFIG');
  }

  const payload: AiSharePayload = {
    v: 1,
    presetId: input.presetId || 'custom',
    baseUrl: input.baseUrl.trim(),
    model: input.model.trim(),
    apiKey: input.apiKey.trim(),
    temperature: typeof input.temperature === 'number' ? input.temperature : 0.4,
    label: input.label?.trim() ? input.label.trim().slice(0, 40) : undefined,
    createdAt: input.createdAt ?? new Date().toISOString(),
    expiresAt: input.expiresAt ?? null,
  };

  const salt = new Uint8Array(SALT_BYTES);
  const iv = new Uint8Array(IV_BYTES);
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);

  const key = await deriveAesKey(subtle, passphrase, salt);
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuf = await subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    plaintext,
  );
  const cipherBytes = new Uint8Array(cipherBuf);

  const envelope = new Uint8Array(1 + SALT_BYTES + IV_BYTES + cipherBytes.length);
  envelope[0] = FORMAT_VERSION;
  envelope.set(salt, 1);
  envelope.set(iv, 1 + SALT_BYTES);
  envelope.set(cipherBytes, 1 + SALT_BYTES + IV_BYTES);

  return `${AI_SHARE_PREFIX}${bytesToBase64Url(envelope)}`;
}

/**
 * Decrypts a `YULIU-AI1:...` share code locally with the provided passphrase.
 */
export async function decryptAiShareCode(
  rawInput: string,
  rawPassphrase: string,
  now: Date = new Date(),
): Promise<AiShareDecryptResult> {
  const subtle = getSubtle();
  if (!subtle) {
    return { ok: false, code: 'no_crypto' };
  }
  const passphrase = rawPassphrase.trim();
  if (!passphrase) {
    return { ok: false, code: 'empty_passphrase' };
  }
  const token = extractAiShareCode(rawInput);
  if (!token) {
    return { ok: false, code: 'invalid_format' };
  }
  const b64Part = token.slice(AI_SHARE_PREFIX.length);
  const envelope = base64UrlToBytes(b64Part);
  if (!envelope || envelope.length < 1 + SALT_BYTES + IV_BYTES + MIN_CIPHERTEXT_BYTES) {
    return { ok: false, code: 'invalid_format' };
  }
  if (envelope[0] !== FORMAT_VERSION) {
    return { ok: false, code: 'invalid_format' };
  }

  const salt = envelope.slice(1, 1 + SALT_BYTES);
  const iv = envelope.slice(1 + SALT_BYTES, 1 + SALT_BYTES + IV_BYTES);
  const cipherBytes = envelope.slice(1 + SALT_BYTES + IV_BYTES);

  try {
    const key = await deriveAesKey(subtle, passphrase, salt);
    const plainBuf = await subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      cipherBytes,
    );
    const decodedText = new TextDecoder().decode(plainBuf);
    const parsed = JSON.parse(decodedText) as Partial<AiSharePayload>;
    if (
      parsed.v !== 1 ||
      typeof parsed.baseUrl !== 'string' ||
      !parsed.baseUrl.trim() ||
      typeof parsed.model !== 'string' ||
      !parsed.model.trim() ||
      typeof parsed.apiKey !== 'string'
    ) {
      return { ok: false, code: 'invalid_format' };
    }
    if (parsed.expiresAt) {
      const expMs = Date.parse(parsed.expiresAt);
      if (Number.isFinite(expMs) && now.getTime() > expMs) {
        return { ok: false, code: 'expired' };
      }
    }
    return {
      ok: true,
      payload: {
        v: 1,
        presetId: typeof parsed.presetId === 'string' ? parsed.presetId : 'custom',
        baseUrl: parsed.baseUrl.trim(),
        model: parsed.model.trim(),
        apiKey: parsed.apiKey,
        temperature: typeof parsed.temperature === 'number' ? parsed.temperature : 0.4,
        label: typeof parsed.label === 'string' ? parsed.label : undefined,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : now.toISOString(),
        expiresAt: parsed.expiresAt ?? null,
      },
    };
  } catch {
    return { ok: false, code: 'wrong_passphrase' };
  }
}
