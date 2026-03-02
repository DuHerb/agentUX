import type { AgentReadable, AgentAction, AgentEffect } from './types'

type Listener = () => void
type EffectCallback = (effect: AgentEffect) => void

export interface AgentRegistry {
  registerReadable(r: AgentReadable): void
  unregisterReadable(id: string): void
  registerAction(a: AgentAction): void
  unregisterAction(id: string): void
  dispatchEffect(effect: AgentEffect): void
  subscribeEffects(targetId: string, callback: EffectCallback): () => void
  getReadableSnapshot(): Record<string, { description: string; data: unknown }>
  getActions(): AgentAction[]
  subscribe(listener: Listener): () => void
  getSnapshot(): number // version counter for useSyncExternalStore
}

export function createAgentRegistry(): AgentRegistry {
  const readables = new Map<string, AgentReadable>()
  const actions = new Map<string, AgentAction>()
  const effectSubs = new Map<string, Set<EffectCallback>>()
  const listeners = new Set<Listener>()
  let version = 0

  function notify() {
    version++
    for (const l of listeners) l()
  }

  return {
    registerReadable(r) {
      readables.set(r.id, r)
      // No notify — readables are read synchronously via getReadableSnapshot()
      // at request time. Notifying here causes re-render loops since
      // useAgentChat subscribes via useSyncExternalStore.
    },

    unregisterReadable(id) {
      readables.delete(id)
    },

    registerAction(a) {
      actions.set(a.id, a)
      notify()
    },

    unregisterAction(id) {
      actions.delete(id)
      notify()
    },

    dispatchEffect(effect) {
      const subs = effectSubs.get(effect.targetId)
      if (subs) {
        for (const cb of subs) cb(effect)
      }
    },

    subscribeEffects(targetId, callback) {
      let subs = effectSubs.get(targetId)
      if (!subs) {
        subs = new Set()
        effectSubs.set(targetId, subs)
      }
      subs.add(callback)
      return () => {
        subs!.delete(callback)
        if (subs!.size === 0) effectSubs.delete(targetId)
      }
    },

    getReadableSnapshot() {
      const snapshot: Record<string, { description: string; data: unknown }> = {}
      for (const [id, r] of readables) {
        snapshot[id] = { description: r.description, data: r.data }
      }
      return snapshot
    },

    getActions() {
      return Array.from(actions.values())
    },

    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    getSnapshot() {
      return version
    },
  }
}
