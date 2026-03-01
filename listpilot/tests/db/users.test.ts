import { describe, it, expect, beforeEach } from 'vitest'
import { createTestDb, type TestDB } from '../helpers/db'
import { createUser, getUserByUsername, getUserById } from '../../db/queries/users'

describe('users queries', () => {
  let db: TestDB

  beforeEach(() => {
    db = createTestDb()
  })

  describe('createUser', () => {
    it('creates a user and returns it', async () => {
      const user = await createUser(db, {
        username: 'alice',
        passwordHash: 'hash123',
      })
      expect(user).toBeDefined()
      expect(user.username).toBe('alice')
      expect(user.passwordHash).toBe('hash123')
      expect(user.id).toBeTruthy()
      expect(user.createdAt).toBeInstanceOf(Date)
    })

    it('fails on duplicate username', async () => {
      await createUser(db, { username: 'alice', passwordHash: 'hash1' })
      await expect(
        createUser(db, { username: 'alice', passwordHash: 'hash2' }),
      ).rejects.toThrow()
    })
  })

  describe('getUserByUsername', () => {
    it('returns the user when found', async () => {
      await createUser(db, { username: 'bob', passwordHash: 'hash' })
      const user = await getUserByUsername(db, 'bob')
      expect(user).not.toBeNull()
      expect(user!.username).toBe('bob')
    })

    it('returns null when not found', async () => {
      const user = await getUserByUsername(db, 'nonexistent')
      expect(user).toBeNull()
    })
  })

  describe('getUserById', () => {
    it('returns the user when found', async () => {
      const created = await createUser(db, { username: 'carol', passwordHash: 'hash' })
      const user = await getUserById(db, created.id)
      expect(user).not.toBeNull()
      expect(user!.username).toBe('carol')
    })

    it('returns null for non-existent ID', async () => {
      const user = await getUserById(db, 'no-such-id')
      expect(user).toBeNull()
    })
  })
})
