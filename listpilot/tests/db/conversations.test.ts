import { describe, it, expect, beforeEach } from 'vitest'
import { createTestDb, seedTestUser, type TestDB } from '../helpers/db'
import {
  createConversation,
  getConversationsByUserId,
  getConversationById,
  updateConversationTitle,
  deleteConversation,
} from '../../db/queries/conversations'

describe('conversations queries', () => {
  let db: TestDB
  const userId = 'test-user-1'

  beforeEach(async () => {
    db = createTestDb()
    await seedTestUser(db)
  })

  describe('createConversation', () => {
    it('creates a conversation without title', async () => {
      const convo = await createConversation(db, { userId })
      expect(convo).toBeDefined()
      expect(convo.userId).toBe(userId)
      expect(convo.title).toBeNull()
    })

    it('creates a conversation with title', async () => {
      const convo = await createConversation(db, {
        userId,
        title: 'Shopping Help',
      })
      expect(convo.title).toBe('Shopping Help')
    })
  })

  describe('getConversationsByUserId', () => {
    it('returns conversations ordered by updatedAt desc', async () => {
      const old = await createConversation(db, { userId, title: 'Old' })
      const newer = await createConversation(db, { userId, title: 'New' })
      // Set distinct updatedAt values since timestamp precision may be too coarse
      const { conversations } = await import('../../db/schema')
      const { eq } = await import('drizzle-orm')
      await db
        .update(conversations)
        .set({ updatedAt: new Date('2024-01-01') })
        .where(eq(conversations.id, old.id))
      await db
        .update(conversations)
        .set({ updatedAt: new Date('2024-06-01') })
        .where(eq(conversations.id, newer.id))

      const convos = await getConversationsByUserId(db, userId)
      expect(convos).toHaveLength(2)
      expect(convos[0].title).toBe('New')
      expect(convos[1].title).toBe('Old')
    })

    it('returns empty array for user with no conversations', async () => {
      const convos = await getConversationsByUserId(db, userId)
      expect(convos).toEqual([])
    })
  })

  describe('getConversationById', () => {
    it('returns the conversation when found', async () => {
      const created = await createConversation(db, { userId, title: 'Test' })
      const convo = await getConversationById(db, created.id)
      expect(convo).not.toBeNull()
      expect(convo!.title).toBe('Test')
    })

    it('returns null for non-existent ID', async () => {
      const convo = await getConversationById(db, 'no-such-id')
      expect(convo).toBeNull()
    })
  })

  describe('updateConversationTitle', () => {
    it('updates the title', async () => {
      const created = await createConversation(db, { userId })
      const updated = await updateConversationTitle(db, created.id, 'New Title')
      expect(updated!.title).toBe('New Title')
    })

    it('returns null for non-existent ID', async () => {
      const result = await updateConversationTitle(db, 'no-such-id', 'Title')
      expect(result).toBeNull()
    })
  })

  describe('deleteConversation', () => {
    it('deletes a conversation', async () => {
      const created = await createConversation(db, { userId })
      await deleteConversation(db, created.id)
      const convo = await getConversationById(db, created.id)
      expect(convo).toBeNull()
    })
  })
})
