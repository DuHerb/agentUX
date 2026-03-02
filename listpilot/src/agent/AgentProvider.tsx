import { createContext, useMemo } from 'react'
import { createAgentRegistry, type AgentRegistry } from './registry'

export const AgentRegistryContext = createContext<AgentRegistry | null>(null)

export function AgentProvider({ children }: { children: React.ReactNode }) {
  const registry = useMemo(() => createAgentRegistry(), [])

  return (
    <AgentRegistryContext.Provider value={registry}>
      {children}
    </AgentRegistryContext.Provider>
  )
}
