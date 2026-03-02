'use server'

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const SESSION_SECRET = process.env.SESSION_SECRET ?? 'listpilot-dev-secret-key-change-me!';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ALGORITHM = 'aes-256-gcm';
const COOKIE_NAME = 'listpilot_session';

// Derive a 32-byte key from the secret
function getKey(): Buffer {
  const key = Buffer.alloc(32);
  const secretBuf = Buffer.from(SESSION_SECRET, 'utf8');
  secretBuf.copy(key);
  return key;
}

interface SessionData {
  userId: string;
  expiresAt: number;
}

export function createSessionCookie(userId: string): string {
  const data: SessionData = {
    userId,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };

  const iv = randomBytes(12);
  const key = getKey();
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const plaintext = JSON.stringify(data);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  // Format: base64(iv + authTag + encrypted)
  const combined = Buffer.concat([iv, authTag, encrypted]);
  return combined.toString('base64url');
}

export function validateSessionCookie(cookie: string): string | null {
  try {
    const combined = Buffer.from(cookie, 'base64url');
    if (combined.length < 28) return null; // 12 (iv) + 16 (tag) minimum

    const iv = combined.subarray(0, 12);
    const authTag = combined.subarray(12, 28);
    const encrypted = combined.subarray(28);

    const key = getKey();
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);

    const data: SessionData = JSON.parse(decrypted.toString('utf8'));

    if (data.expiresAt < Date.now()) return null;

    return data.userId;
  } catch {
    return null;
  }
}

export { COOKIE_NAME };
