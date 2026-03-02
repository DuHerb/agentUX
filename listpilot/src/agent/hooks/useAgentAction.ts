import { useEffect, useContext } from 'react'
import type { AgentAction } from '../types'
import { AgentRegistryContext } from '../AgentProvider'

/**
 * Registers an action with the agent registry on mount,
 * unregisters on unmount.
 */
export function useAgentAction(action: AgentAction) {
  const registry = useContext(AgentRegistryContext)

  useEffect(() => {
    if (!registry) return
    registry.registerAction(action)
    return () => registry.unregisterAction(action.id)
  }, [registry, action.id])
}
