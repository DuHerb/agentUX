import { describe, it, expect, beforeEach } from 'vitest'
import { createTestDb, seedTestUser, seedTestLists, type TestDB } from '../helpers/db'
import { createList } from '../../db/queries/lists'
import {
  createItem,
  getItemsByListId,
  updateItem,
  deleteItem,
  toggleItem,
  reorderItems,
} from '../../db/queries/items'

describe('items queries', () => {
  let db: TestDB
  let listId: string

  beforeEach(async () => {
    db = createTestDb()
    await seedTestUser(db)
    const { lists } = await seedTestLists(db)
    listId = lists[0].id // 'list-groceries'
  })

  describe('createItem', () => {
    it('creates an item with required fields', async () => {
      const item = await createItem(db, { listId, text: 'Eggs' })
      expect(item).toBeDefined()
      expect(item.text).toBe('Eggs')
      expect(item.listId).toBe(listId)
      expect(item.completed).toBe(false)
      expect(item.quantity).toBe(1)
    })

    it('creates an item with optional fields', async () => {
      const item = await createItem(db, {
        listId,
        text: 'Butter',
        note: 'Unsalted',
        quantity: 3,
      })
      expect(item.note).toBe('Unsalted')
      expect(item.quantity).toBe(3)
    })

    it('auto-increments sortOrder within a list', async () => {
      // Seed already has 2 items in groceries (sortOrder 0, 1)
      const item = await createItem(db, { listId, text: 'New Item' })
      expect(item.sortOrder).toBe(2)
    })
  })

  describe('getItemsByListId', () => {
    it('returns items ordered by sortOrder', async () => {
      const items = await getItemsByListId(db, listId)
      expect(items).toHaveLength(2) // Milk, Bread from seed
      expect(items[0].text).toBe('Milk')
      expect(items[1].text).toBe('Bread')
    })

    it('returns empty array for list with no items', async () => {
      const items = await getItemsByListId(db, 'nonexistent-list')
      expect(items).toEqual([])
    })
  })

  describe('updateItem', () => {
    it('updates item text', async () => {
      const items = await getItemsByListId(db, listId)
      const updated = await updateItem(db, items[0].id, { text: 'Oat Milk' })
      expect(updated!.text).toBe('Oat Milk')
    })

    it('updates item note and quantity', async () => {
      const items = await getItemsByListId(db, listId)
      const updated = await updateItem(db, items[0].id, {
        note: 'Organic only',
        quantity: 2,
      })
      expect(updated!.note).toBe('Organic only')
      expect(updated!.quantity).toBe(2)
    })

    it('returns null for non-existent ID', async () => {
      const result = await updateItem(db, 'no-such-id', { text: 'X' })
      expect(result).toBeNull()
    })
  })

  describe('deleteItem', () => {
    it('deletes an item', async () => {
      const items = await getItemsByListId(db, listId)
      await deleteItem(db, items[0].id)
      const remaining = await getItemsByListId(db, listId)
      expect(remaining).toHaveLength(1)
    })
  })

  describe('toggleItem', () => {
    it('toggles completed from false to true', async () => {
      const items = await getItemsByListId(db, listId)
      const toggled = await toggleItem(db, items[0].id)
      expect(toggled!.completed).toBe(true)
    })

    it('toggles completed from true to false', async () => {
      const items = await getItemsByListId(db, listId)
      // Toggle twice: false -> true -> false
      await toggleItem(db, items[0].id)
      const toggled = await toggleItem(db, items[0].id)
      expect(toggled!.completed).toBe(false)
    })

    it('returns null for non-existent ID', async () => {
      const result = await toggleItem(db, 'no-such-id')
      expect(result).toBeNull()
    })
  })

  describe('reorderItems', () => {
    it('updates sort order based on provided ID array', async () => {
      const items = await getItemsByListId(db, listId)
      // Reverse the order
      await reorderItems(db, listId, [items[1].id, items[0].id])
      const reordered = await getItemsByListId(db, listId)
      expect(reordered[0].text).toBe('Bread')
      expect(reordered[1].text).toBe('Milk')
    })
  })
})
