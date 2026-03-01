import { describe, it, expect, beforeEach } from 'vitest'
import { createTestDb, seedTestUser, seedTestLists, type TestDB } from './db'
import { users, lists, listItems } from '../../db/schema'

describe('test helpers', () => {
  let db: TestDB

  beforeEach(() => {
    db = createTestDb()
  })

  describe('createTestDb', () => {
    it('creates an in-memory database with schema', async () => {
      const result = await db.select().from(users)
      expect(result).toEqual([])
    })

    it('enforces foreign keys', async () => {
      await expect(
        db.insert(lists).values({
          id: 'orphan-list',
          userId: 'nonexistent-user',
          name: 'Orphan',
          sortOrder: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ).rejects.toThrow()
    })
  })

  describe('seedTestUser', () => {
    it('creates a user with default values', async () => {
      const user = await seedTestUser(db)
      expect(user.id).toBe('test-user-1')
      expect(user.username).toBe('testuser')
      expect(user.passwordHash).toBe('hashed-password-placeholder')
    })

    it('accepts overrides', async () => {
      const user = await seedTestUser(db, {
        id: 'custom-id',
        username: 'custom',
      })
      expect(user.id).toBe('custom-id')
      expect(user.username).toBe('custom')
    })
  })

  describe('seedTestLists', () => {
    it('creates lists and items for a user', async () => {
      await seedTestUser(db)
      const { lists: seededLists, items } = await seedTestLists(db)

      expect(seededLists).toHaveLength(2)
      expect(seededLists[0].name).toBe('Groceries')
      expect(seededLists[1].name).toBe('Errands')

      expect(items).toHaveLength(3)
    })

    it('creates items with correct list associations', async () => {
      await seedTestUser(db)
      const { items } = await seedTestLists(db)

      const groceryItems = items.filter((i) => i.listId === 'list-groceries')
      const errandItems = items.filter((i) => i.listId === 'list-errands')

      expect(groceryItems).toHaveLength(2)
      expect(errandItems).toHaveLength(1)
      expect(errandItems[0].completed).toBe(true)
    })
  })
})
