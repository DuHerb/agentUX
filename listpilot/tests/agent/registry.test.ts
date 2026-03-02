import { describe, it, expect, vi } from 'vitest'
import { createAgentRegistry } from '../../src/agent/registry'
import type { AgentReadable, AgentAction, AgentEffect } from '../../src/agent/types'

describe('AgentRegistry', () => {
  describe('readables', () => {
    it('registers and retrieves readables', () => {
      const registry = createAgentRegistry()
      const readable: AgentReadable = {
        id: 'list:1',
        description: 'Grocery list',
        data: { name: 'Groceries', itemCount: 3 },
      }

      registry.registerReadable(readable)
      const snapshot = registry.getReadableSnapshot()

      expect(snapshot['list:1']).toEqual({
        description: 'Grocery list',
        data: { name: 'Groceries', itemCount: 3 },
      })
    })

    it('unregisters readables', () => {
      const registry = createAgentRegistry()
      registry.registerReadable({
        id: 'list:1',
        description: 'Test',
        data: {},
      })

      registry.unregisterReadable('list:1')
      const snapshot = registry.getReadableSnapshot()

      expect(snapshot['list:1']).toBeUndefined()
    })

    it('overwrites readable with same id', () => {
      const registry = createAgentRegistry()
      registry.registerReadable({ id: 'list:1', description: 'v1', data: 1 })
      registry.registerReadable({ id: 'list:1', description: 'v2', data: 2 })

      const snapshot = registry.getReadableSnapshot()
      expect(snapshot['list:1']?.data).toBe(2)
    })
  })

  describe('actions', () => {
    it('registers and retrieves actions', () => {
      const registry = createAgentRegistry()
      const action: AgentAction = {
        id: 'highlight_list',
        name: 'highlight_list',
        description: 'Highlight a list',
        inputSchema: { type: 'object', properties: { listId: { type: 'string' } }, required: ['listId'] },
        handler: () => 'done',
      }

      registry.registerAction(action)
      const actions = registry.getActions()

      expect(actions).toHaveLength(1)
      expect(actions[0].name).toBe('highlight_list')
    })

    it('unregisters actions', () => {
      const registry = createAgentRegistry()
      registry.registerAction({
        id: 'test',
        name: 'test',
        description: 'test',
        inputSchema: { type: 'object' },
        handler: () => 'ok',
      })

      registry.unregisterAction('test')
      expect(registry.getActions()).toHaveLength(0)
    })
  })

  describe('effects', () => {
    it('dispatches effects to subscribed targets', () => {
      const registry = createAgentRegistry()
      const callback = vi.fn()

      registry.subscribeEffects('list:1', callback)
      registry.dispatchEffect({ type: 'highlight', targetId: 'list:1' })

      expect(callback).toHaveBeenCalledWith({
        type: 'highlight',
        targetId: 'list:1',
      })
    })

    it('does not dispatch to unsubscribed targets', () => {
      const registry = createAgentRegistry()
      const callback = vi.fn()

      registry.subscribeEffects('list:1', callback)
      registry.dispatchEffect({ type: 'highlight', targetId: 'list:2' })

      expect(callback).not.toHaveBeenCalled()
    })

    it('unsubscribes correctly', () => {
      const registry = createAgentRegistry()
      const callback = vi.fn()

      const unsub = registry.subscribeEffects('list:1', callback)
      unsub()
      registry.dispatchEffect({ type: 'highlight', targetId: 'list:1' })

      expect(callback).not.toHaveBeenCalled()
    })
  })

  describe('subscribe / getSnapshot', () => {
    it('increments version on action register/unregister', () => {
      const registry = createAgentRegistry()
      const v0 = registry.getSnapshot()

      registry.registerAction({
        id: 'a',
        name: 'a',
        description: '',
        inputSchema: { type: 'object' },
        handler: () => '',
      })
      const v1 = registry.getSnapshot()
      expect(v1).toBeGreaterThan(v0)

      registry.unregisterAction('a')
      const v2 = registry.getSnapshot()
      expect(v2).toBeGreaterThan(v1)
    })

    it('does not increment version on readable register (avoids render loops)', () => {
      const registry = createAgentRegistry()
      const v0 = registry.getSnapshot()

      registry.registerReadable({ id: 'a', description: '', data: null })
      expect(registry.getSnapshot()).toBe(v0)
    })

    it('notifies subscribers on action changes', () => {
      const registry = createAgentRegistry()
      const listener = vi.fn()

      registry.subscribe(listener)
      registry.registerAction({
        id: 'a',
        name: 'a',
        description: '',
        inputSchema: { type: 'object' },
        handler: () => '',
      })

      expect(listener).toHaveBeenCalledTimes(1)
    })
  })
})
