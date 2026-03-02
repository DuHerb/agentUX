import { describe, it, expect, beforeEach } from 'vitest'
import { createTestDb, seedTestUser, type TestDB } from '../helpers/db'
import {
  createConversation,
  getConversationById,
  updateConversationTitle,
} from '../../db/queries/conversations'
import {
  createMessage,
  getMessagesByConversationId,
} from '../../db/queries/messages'

describe('Conversation persistence', () => {
  let db: TestDB
  const userId = 'test-user-1'

  beforeEach(async () => {
    db = createTestDb()
    await seedTestUser(db)
  })

  it('persists a full conversation flow: user message -> assistant response', async () => {
    const conv = await createConversation(db, { userId })

    // User sends a message
    const userMsg = await createMessage(db, {
      conversationId: conv.id,
      role: 'user',
      content: 'Add milk to my grocery list',
    })
    expect(userMsg.role).toBe('user')
    expect(userMsg.content).toBe('Add milk to my grocery list')

    // Assistant responds with text
    const assistantMsg = await createMessage(db, {
      conversationId: conv.id,
      role: 'assistant',
      content: 'I added milk to your Groceries list.',
    })
    expect(assistantMsg.role).toBe('assistant')

    // Retrieve all messages in order
    const messages = await getMessagesByConversationId(db, conv.id)
    expect(messages).toHaveLength(2)
    expect(messages[0].role).toBe('user')
    expect(messages[1].role).toBe('assistant')
  })

  it('persists tool call messages with name, args, and result', async () => {
    const conv = await createConversation(db, { userId })

    const toolMsg = await createMessage(db, {
      conversationId: conv.id,
      role: 'assistant',
      content: '',
      toolName: 'add_item',
      toolArgs: JSON.stringify({ listId: 'list-1', text: 'Milk' }),
      toolResult: JSON.stringify({ id: 'item-1', text: 'Milk' }),
    })

    expect(toolMsg.toolName).toBe('add_item')
    expect(toolMsg.toolArgs).toBe(
      JSON.stringify({ listId: 'list-1', text: 'Milk' }),
    )
    expect(toolMsg.toolResult).toBe(
      JSON.stringify({ id: 'item-1', text: 'Milk' }),
    )
  })

  it('auto-title updates conversation title', async () => {
    const conv = await createConversation(db, { userId })
    expect(conv.title).toBeNull()

    const updated = await updateConversationTitle(
      db,
      conv.id,
      'Grocery shopping help',
    )
    expect(updated!.title).toBe('Grocery shopping help')

    const fetched = await getConversationById(db, conv.id)
    expect(fetched!.title).toBe('Grocery shopping help')
  })

  it('messages are ordered by createdAt ascending', async () => {
    const conv = await createConversation(db, { userId })

    await createMessage(db, {
      conversationId: conv.id,
      role: 'user',
      content: 'First message',
    })
    await createMessage(db, {
      conversationId: conv.id,
      role: 'assistant',
      content: 'Second message',
    })
    await createMessage(db, {
      conversationId: conv.id,
      role: 'user',
      content: 'Third message',
    })

    const messages = await getMessagesByConversationId(db, conv.id)
    expect(messages).toHaveLength(3)
    expect(messages[0].content).toBe('First message')
    expect(messages[1].content).toBe('Second message')
    expect(messages[2].content).toBe('Third message')
  })

  it('messages belong to correct conversation only', async () => {
    const conv1 = await createConversation(db, { userId })
    const conv2 = await createConversation(db, { userId })

    await createMessage(db, {
      conversationId: conv1.id,
      role: 'user',
      content: 'Conv 1 message',
    })
    await createMessage(db, {
      conversationId: conv2.id,
      role: 'user',
      content: 'Conv 2 message',
    })

    const msgs1 = await getMessagesByConversationId(db, conv1.id)
    const msgs2 = await getMessagesByConversationId(db, conv2.id)

    expect(msgs1).toHaveLength(1)
    expect(msgs1[0].content).toBe('Conv 1 message')
    expect(msgs2).toHaveLength(1)
    expect(msgs2[0].content).toBe('Conv 2 message')
  })
})
