import { createServerFn } from '@tanstack/react-start';
import { getCookie, setCookie, deleteCookie } from 'h3';
import { getRequestEvent } from '@tanstack/react-start/server';
import { z } from 'zod';
import { hashPassword, verifyPassword } from './password';
import { createSessionCookie, validateSessionCookie, COOKIE_NAME } from './session';
import { createUser, getUserByUsername, getUserById } from '../../db/queries/users';
import { db } from '../../db/index';

/** Get the current user's ID from the session cookie, or null if not authenticated */
export async function getSessionUserId(): Promise<string | null> {
  const event = getRequestEvent();
  if (!event) return null;
  const cookie = getCookie(event, COOKIE_NAME);
  if (!cookie) return null;
  return validateSessionCookie(cookie);
}

/** Require authentication — throws redirect to /login if not authenticated */
export async function requireAuth(): Promise<string> {
  const userId = await getSessionUserId();
  if (!userId) {
    throw new Error('UNAUTHORIZED');
  }
  return userId;
}

// ── Server Functions ──────────────────────────────────────────────────────────

export const registerFn = createServerFn()
  .validator(
    z.object({
      username: z.string().min(3).max(50),
      password: z.string().min(6).max(100),
    }),
  )
  .handler(async ({ data }) => {
    const existing = await getUserByUsername(db, data.username);
    if (existing) {
      return { error: 'Username already taken' };
    }

    const passwordHash = await hashPassword(data.password);
    const user = await createUser(db, {
      username: data.username,
      passwordHash,
    });

    const sessionValue = createSessionCookie(user.id);
    const event = getRequestEvent();
    if (event) {
      setCookie(event, COOKIE_NAME, sessionValue, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60, // 7 days
      });
    }

    return { success: true, userId: user.id };
  });

export const loginFn = createServerFn()
  .validator(
    z.object({
      username: z.string(),
      password: z.string(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await getUserByUsername(db, data.username);
    if (!user) {
      return { error: 'Invalid username or password' };
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      return { error: 'Invalid username or password' };
    }

    const sessionValue = createSessionCookie(user.id);
    const event = getRequestEvent();
    if (event) {
      setCookie(event, COOKIE_NAME, sessionValue, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
    }

    return { success: true, userId: user.id };
  });

export const logoutFn = createServerFn().handler(async () => {
  const event = getRequestEvent();
  if (event) {
    deleteCookie(event, COOKIE_NAME, { path: '/' });
  }
  return { success: true };
});

export const getSessionFn = createServerFn().handler(async () => {
  const userId = await getSessionUserId();
  if (!userId) return { user: null };
  const user = await getUserById(db, userId);
  if (!user) return { user: null };
  return {
    user: {
      id: user.id,
      username: user.username,
    },
  };
});
