import { describe, it, expect, beforeEach } from 'vitest'
import { createTestDb, seedTestUser, type TestDB } from '../helpers/db'
import { createConversation } from '../../db/queries/conversations'
import {
  createMessage,
  getMessagesByConversationId,
} from '../../db/queries/messages'

describe('messages queries', () => {
  let db: TestDB
  let conversationId: string
  const userId = 'test-user-1'

  beforeEach(async () => {
    db = createTestDb()
    await seedTestUser(db)
    const convo = await createConversation(db, { userId })
    conversationId = convo.id
  })

  describe('createMessage', () => {
    it('creates a user message', async () => {
      const msg = await createMessage(db, {
        conversationId,
        role: 'user',
        content: 'Hello',
      })
      expect(msg).toBeDefined()
      expect(msg.role).toBe('user')
      expect(msg.content).toBe('Hello')
      expect(msg.toolName).toBeNull()
    })

    it('creates a message with tool data', async () => {
      const msg = await createMessage(db, {
        conversationId,
        role: 'assistant',
        content: 'Created a list for you',
        toolName: 'create_list',
        toolArgs: JSON.stringify({ name: 'Groceries' }),
        toolResult: JSON.stringify({ id: 'list-1', name: 'Groceries' }),
      })
      expect(msg.toolName).toBe('create_list')
      expect(msg.toolArgs).toBe('{"name":"Groceries"}')
      expect(msg.toolResult).toBe('{"id":"list-1","name":"Groceries"}')
    })
  })

  describe('getMessagesByConversationId', () => {
    it('returns messages ordered by createdAt asc', async () => {
      await createMessage(db, {
        conversationId,
        role: 'user',
        content: 'First',
      })
      await new Promise((r) => setTimeout(r, 10))
      await createMessage(db, {
        conversationId,
        role: 'assistant',
        content: 'Second',
      })

      const messages = await getMessagesByConversationId(db, conversationId)
      expect(messages).toHaveLength(2)
      expect(messages[0].content).toBe('First')
      expect(messages[1].content).toBe('Second')
    })

    it('returns empty array for conversation with no messages', async () => {
      const messages = await getMessagesByConversationId(db, conversationId)
      expect(messages).toEqual([])
    })

    it('does not return messages from other conversations', async () => {
      const otherConvo = await createConversation(db, { userId })
      await createMessage(db, {
        conversationId,
        role: 'user',
        content: 'In first convo',
      })
      await createMessage(db, {
        conversationId: otherConvo.id,
        role: 'user',
        content: 'In second convo',
      })

      const messages = await getMessagesByConversationId(db, conversationId)
      expect(messages).toHaveLength(1)
      expect(messages[0].content).toBe('In first convo')
    })
  })
})
