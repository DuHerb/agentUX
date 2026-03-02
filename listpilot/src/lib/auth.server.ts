import {
  getCookie,
  setCookie,
  deleteCookie,
} from '@tanstack/react-start/server'
import { hashPassword, verifyPassword } from './password'
import { createSessionCookie, validateSessionCookie, COOKIE_NAME } from './session'
import { createUser, getUserByUsername, getUserById } from '../../db/queries/users'
import { db } from '../../db/index'

export { COOKIE_NAME }

/** Get the current user's ID from the session cookie, or null if not authenticated */
export async function getSessionUserId(): Promise<string | null> {
  const cookie = getCookie(COOKIE_NAME)
  if (!cookie) return null
  return validateSessionCookie(cookie)
}

/** Require authentication — throws if not authenticated */
export async function requireAuth(): Promise<string> {
  const userId = await getSessionUserId()
  if (!userId) {
    throw new Error('UNAUTHORIZED')
  }
  return userId
}

export async function register(data: { username: string; password: string }) {
  const existing = await getUserByUsername(db, data.username)
  if (existing) {
    return { error: 'Username already taken' }
  }

  const passwordHash = await hashPassword(data.password)
  const user = await createUser(db, {
    username: data.username,
    passwordHash,
  })

  const sessionValue = createSessionCookie(user.id)
  setCookie(COOKIE_NAME, sessionValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  })

  return { success: true, userId: user.id }
}

export async function login(data: { username: string; password: string }) {
  const user = await getUserByUsername(db, data.username)
  if (!user) {
    return { error: 'Invalid username or password' }
  }

  const valid = await verifyPassword(data.password, user.passwordHash)
  if (!valid) {
    return { error: 'Invalid username or password' }
  }

  const sessionValue = createSessionCookie(user.id)
  setCookie(COOKIE_NAME, sessionValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  })

  return { success: true, userId: user.id }
}

export async function logout() {
  deleteCookie(COOKIE_NAME, { path: '/' })
  return { success: true }
}

export async function getSession() {
  const userId = await getSessionUserId()
  if (!userId) return { user: null }
  const user = await getUserById(db, userId)
  if (!user) return { user: null }
  return {
    user: {
      id: user.id,
      username: user.username,
    },
  }
}
