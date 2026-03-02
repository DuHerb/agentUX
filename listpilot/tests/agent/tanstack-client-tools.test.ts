import { describe, it, expect, vi } from 'vitest'
import { toClientTools } from '../../src/agent/adapters/tanstack-client-tools'
import type { AgentAction } from '../../src/agent/types'

describe('toClientTools', () => {
  it('converts AgentAction[] to ClientTool[]', () => {
    const actions: AgentAction[] = [
      {
        id: 'highlight_list',
        name: 'highlight_list',
        description: 'Highlight a list',
        inputSchema: {
          type: 'object',
          properties: { listId: { type: 'string' } },
          required: ['listId'],
        },
        handler: () => 'done',
      },
    ]

    const tools = toClientTools(actions)

    expect(tools).toHaveLength(1)
    expect(tools[0].name).toBe('highlight_list')
    expect(tools[0].__toolSide).toBe('client')
    expect(tools[0].description).toBe('Highlight a list')
  })

  it('wires execute handler through to action handler', async () => {
    const handler = vi.fn().mockReturnValue('highlighted')
    const actions: AgentAction[] = [
      {
        id: 'test',
        name: 'test_action',
        description: 'Test',
        inputSchema: { type: 'object', properties: { id: { type: 'string' } } },
        handler,
      },
    ]

    const tools = toClientTools(actions)
    const result = await tools[0].execute!({ id: '123' })

    expect(handler).toHaveBeenCalledWith({ id: '123' })
    expect(result).toBe('highlighted')
  })

  it('returns empty array for empty actions', () => {
    expect(toClientTools([])).toEqual([])
  })
})
