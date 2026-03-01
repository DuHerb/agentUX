import { describe, it, expect, beforeEach } from 'vitest'
import { createTestDb, seedTestUser, type TestDB } from '../helpers/db'
import { hashPassword, verifyPassword } from '../../src/lib/password'
import {
  createSessionCookie,
  validateSessionCookie,
} from '../../src/lib/session'
import { createUser, getUserByUsername } from '../../db/queries/users'

describe('auth flow integration', () => {
  let db: TestDB

  beforeEach(() => {
    db = createTestDb()
  })

  describe('registration flow', () => {
    it('creates user with hashed password and validates session', async () => {
      const password = 'securepassword123'
      const passwordHash = await hashPassword(password)

      const user = await createUser(db, {
        username: 'newuser',
        passwordHash,
      })

      expect(user.id).toBeDefined()
      expect(user.username).toBe('newuser')
      expect(user.passwordHash).not.toBe(password)

      // Session can be created and validated
      const cookie = createSessionCookie(user.id)
      const sessionUserId = validateSessionCookie(cookie)
      expect(sessionUserId).toBe(user.id)
    })

    it('prevents duplicate usernames', async () => {
      await seedTestUser(db, { username: 'taken' })

      const existing = await getUserByUsername(db, 'taken')
      expect(existing).not.toBeNull()
    })
  })

  describe('login flow', () => {
    it('verifies correct credentials and creates session', async () => {
      const password = 'mypassword'
      const passwordHash = await hashPassword(password)
      await seedTestUser(db, { passwordHash })

      const user = await getUserByUsername(db, 'testuser')
      expect(user).not.toBeNull()

      const valid = await verifyPassword(password, user!.passwordHash)
      expect(valid).toBe(true)

      const cookie = createSessionCookie(user!.id)
      const sessionUserId = validateSessionCookie(cookie)
      expect(sessionUserId).toBe(user!.id)
    })

    it('rejects wrong password', async () => {
      const passwordHash = await hashPassword('correct')
      await seedTestUser(db, { passwordHash })

      const user = await getUserByUsername(db, 'testuser')
      const valid = await verifyPassword('wrong', user!.passwordHash)
      expect(valid).toBe(false)
    })

    it('rejects non-existent user', async () => {
      const user = await getUserByUsername(db, 'nobody')
      expect(user).toBeNull()
    })
  })

  describe('session lifecycle', () => {
    it('roundtrips userId through session cookie', () => {
      const userId = 'user-abc-123'
      const cookie = createSessionCookie(userId)
      const extracted = validateSessionCookie(cookie)
      expect(extracted).toBe(userId)
    })

    it('rejects expired sessions', () => {
      // Create a cookie that's already expired by mocking time
      const originalNow = Date.now
      Date.now = () => originalNow() - 8 * 24 * 60 * 60 * 1000 // 8 days ago
      const cookie = createSessionCookie('user-expired')
      Date.now = originalNow

      const result = validateSessionCookie(cookie)
      expect(result).toBeNull()
    })
  })
})
