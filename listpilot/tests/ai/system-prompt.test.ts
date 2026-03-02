import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock the db module before importing the system prompt
vi.mock('../../db', () => ({
  db: {},
}))

vi.mock('../../db/queries/lists', () => ({
  getListsByUserId: vi.fn(),
}))

vi.mock('../../db/queries/items', () => ({
  getItemsByListId: vi.fn(),
}))

import { buildSystemPrompt } from '../../src/ai/system-prompt'
import { getListsByUserId } from '../../db/queries/lists'
import { getItemsByListId } from '../../db/queries/items'

describe('buildSystemPrompt', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('includes ListPilot identity in prompt', async () => {
    vi.mocked(getListsByUserId).mockResolvedValue([])
    const prompt = await buildSystemPrompt('user-1')
    expect(prompt).toContain('ListPilot')
    expect(prompt).toContain('shopping list')
  })

  it('includes empty state when user has no lists', async () => {
    vi.mocked(getListsByUserId).mockResolvedValue([])
    const prompt = await buildSystemPrompt('user-1')
    expect(prompt).toContain('no lists yet')
  })

  it('includes list names and items in context', async () => {
    vi.mocked(getListsByUserId).mockResolvedValue([
      {
        id: 'list-1',
        userId: 'user-1',
        name: 'Groceries',
        color: '#4CAF50',
        icon: null,
        sortOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ] as any)
    vi.mocked(getItemsByListId).mockResolvedValue([
      {
        id: 'item-1',
        listId: 'list-1',
        text: 'Milk',
        completed: false,
        quantity: 2,
        note: 'Whole milk',
        sortOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'item-2',
        listId: 'list-1',
        text: 'Eggs',
        completed: true,
        quantity: 1,
        note: null,
        sortOrder: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ] as any)

    const prompt = await buildSystemPrompt('user-1')
    expect(prompt).toContain('Groceries')
    expect(prompt).toContain('Milk')
    expect(prompt).toContain('Eggs')
    expect(prompt).toContain('x2')
    expect(prompt).toContain('Whole milk')
    expect(prompt).toContain('1/2 done')
  })
})
