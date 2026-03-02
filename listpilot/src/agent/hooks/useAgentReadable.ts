import { useEffect, useContext } from 'react'
import type { AgentReadable } from '../types'
import { AgentRegistryContext } from '../AgentProvider'

/**
 * Registers structured data with the agent registry on mount,
 * updates when data changes, and unregisters on unmount.
 */
export function useAgentReadable(readable: AgentReadable) {
  const registry = useContext(AgentRegistryContext)

  useEffect(() => {
    if (!registry) return
    registry.registerReadable(readable)
    return () => registry.unregisterReadable(readable.id)
  }, [registry, readable.id, readable.description, readable.data])
}
