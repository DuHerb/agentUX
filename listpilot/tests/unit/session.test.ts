import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  createSessionCookie,
  validateSessionCookie,
  COOKIE_NAME,
} from '../../src/lib/session'

describe('session management', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('createSessionCookie', () => {
    it('returns a base64url-encoded string', () => {
      const cookie = createSessionCookie('user-123')
      expect(cookie).toBeDefined()
      expect(typeof cookie).toBe('string')
      // base64url should not contain +, /, or =
      expect(cookie).not.toMatch(/[+/=]/)
    })

    it('produces different cookies for same user (unique IV)', () => {
      const cookie1 = createSessionCookie('user-123')
      const cookie2 = createSessionCookie('user-123')
      expect(cookie1).not.toBe(cookie2)
    })
  })

  describe('validateSessionCookie', () => {
    it('returns userId for valid cookie', () => {
      const cookie = createSessionCookie('user-456')
      const userId = validateSessionCookie(cookie)
      expect(userId).toBe('user-456')
    })

    it('returns null for tampered cookie', () => {
      const cookie = createSessionCookie('user-789')
      // Flip a character in the middle
      const tampered =
        cookie.slice(0, 20) +
        (cookie[20] === 'A' ? 'B' : 'A') +
        cookie.slice(21)
      const userId = validateSessionCookie(tampered)
      expect(userId).toBeNull()
    })

    it('returns null for garbage input', () => {
      expect(validateSessionCookie('not-a-valid-cookie')).toBeNull()
    })

    it('returns null for empty string', () => {
      expect(validateSessionCookie('')).toBeNull()
    })

    it('returns null for expired session', () => {
      // Mock Date.now to create a cookie in the past
      const realNow = Date.now
      vi.spyOn(Date, 'now').mockReturnValue(
        realNow() - 8 * 24 * 60 * 60 * 1000,
      ) // 8 days ago
      const cookie = createSessionCookie('user-expired')

      // Restore real time
      vi.restoreAllMocks()

      // Now validating should fail since the cookie expired
      const userId = validateSessionCookie(cookie)
      expect(userId).toBeNull()
    })
  })

  describe('COOKIE_NAME', () => {
    it('exports a cookie name constant', () => {
      expect(COOKIE_NAME).toBe('listpilot_session')
    })
  })
})
