import { describe, it, expect, vi } from 'vitest'
import { createHighlightListAction } from '../../src/agent/actions/ui-actions'
import { createAgentRegistry } from '../../src/agent/registry'

describe('createHighlightListAction', () => {
  it('creates an action with correct metadata', () => {
    const registry = createAgentRegistry()
    const action = createHighlightListAction(registry)

    expect(action.name).toBe('highlight_list')
    expect(action.inputSchema.required).toContain('listId')
  })

  it('dispatches highlight effect when handler is called', () => {
    const registry = createAgentRegistry()
    const callback = vi.fn()
    registry.subscribeEffects('list:abc', callback)

    const action = createHighlightListAction(registry)
    const result = action.handler({ listId: 'abc' })

    expect(result).toBe('Highlighted list abc')
    expect(callback).toHaveBeenCalledWith({
      type: 'highlight',
      targetId: 'list:abc',
    })
  })
})
