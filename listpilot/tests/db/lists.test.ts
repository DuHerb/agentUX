import { describe, it, expect, beforeEach } from 'vitest'
import { createTestDb, seedTestUser, type TestDB } from '../helpers/db'
import {
  createList,
  getListsByUserId,
  getListById,
  updateList,
  deleteList,
  reorderLists,
} from '../../db/queries/lists'

describe('lists queries', () => {
  let db: TestDB
  const userId = 'test-user-1'

  beforeEach(async () => {
    db = createTestDb()
    await seedTestUser(db)
  })

  describe('createList', () => {
    it('creates a list with required fields', async () => {
      const list = await createList(db, { userId, name: 'Groceries' })
      expect(list).toBeDefined()
      expect(list.name).toBe('Groceries')
      expect(list.userId).toBe(userId)
      expect(list.sortOrder).toBe(0)
      expect(list.color).toBeNull()
      expect(list.icon).toBeNull()
    })

    it('creates a list with optional fields', async () => {
      const list = await createList(db, {
        userId,
        name: 'Hardware',
        color: '#FF5733',
        icon: 'wrench',
      })
      expect(list.color).toBe('#FF5733')
      expect(list.icon).toBe('wrench')
    })

    it('auto-increments sortOrder for same user', async () => {
      const list1 = await createList(db, { userId, name: 'First' })
      const list2 = await createList(db, { userId, name: 'Second' })
      const list3 = await createList(db, { userId, name: 'Third' })
      expect(list1.sortOrder).toBe(0)
      expect(list2.sortOrder).toBe(1)
      expect(list3.sortOrder).toBe(2)
    })
  })

  describe('getListsByUserId', () => {
    it('returns lists ordered by sortOrder', async () => {
      await createList(db, { userId, name: 'B' })
      await createList(db, { userId, name: 'A' })
      const lists = await getListsByUserId(db, userId)
      expect(lists).toHaveLength(2)
      expect(lists[0].name).toBe('B')
      expect(lists[1].name).toBe('A')
    })

    it('returns empty array for user with no lists', async () => {
      const lists = await getListsByUserId(db, userId)
      expect(lists).toEqual([])
    })

    it('does not return other users lists', async () => {
      await seedTestUser(db, { id: 'user-2', username: 'other' })
      await createList(db, { userId, name: 'Mine' })
      await createList(db, { userId: 'user-2', name: 'Theirs' })
      const lists = await getListsByUserId(db, userId)
      expect(lists).toHaveLength(1)
      expect(lists[0].name).toBe('Mine')
    })
  })

  describe('getListById', () => {
    it('returns the list when found', async () => {
      const created = await createList(db, { userId, name: 'Test' })
      const list = await getListById(db, created.id)
      expect(list).not.toBeNull()
      expect(list!.name).toBe('Test')
    })

    it('returns null for non-existent ID', async () => {
      const list = await getListById(db, 'no-such-id')
      expect(list).toBeNull()
    })
  })

  describe('updateList', () => {
    it('updates list name', async () => {
      const created = await createList(db, { userId, name: 'Old Name' })
      const updated = await updateList(db, created.id, { name: 'New Name' })
      expect(updated!.name).toBe('New Name')
    })

    it('updates list color and icon', async () => {
      const created = await createList(db, { userId, name: 'Test' })
      const updated = await updateList(db, created.id, {
        color: '#000',
        icon: 'star',
      })
      expect(updated!.color).toBe('#000')
      expect(updated!.icon).toBe('star')
    })

    it('returns null for non-existent ID', async () => {
      const result = await updateList(db, 'no-such-id', { name: 'X' })
      expect(result).toBeNull()
    })
  })

  describe('deleteList', () => {
    it('deletes a list', async () => {
      const created = await createList(db, { userId, name: 'ToDelete' })
      await deleteList(db, created.id)
      const list = await getListById(db, created.id)
      expect(list).toBeNull()
    })
  })

  describe('reorderLists', () => {
    it('updates sort order based on provided ID array', async () => {
      const list1 = await createList(db, { userId, name: 'A' })
      const list2 = await createList(db, { userId, name: 'B' })
      const list3 = await createList(db, { userId, name: 'C' })

      // Reverse the order
      await reorderLists(db, userId, [list3.id, list1.id, list2.id])

      const lists = await getListsByUserId(db, userId)
      expect(lists[0].name).toBe('C')
      expect(lists[1].name).toBe('A')
      expect(lists[2].name).toBe('B')
    })
  })
})
