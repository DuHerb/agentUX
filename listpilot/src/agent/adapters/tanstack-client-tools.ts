import { toolDefinition, type ClientTool } from '@tanstack/ai'
import type { AgentAction } from '../types'

/**
 * Convert AgentAction[] to TanStack AI ClientTool[].
 * This is the ONLY file in src/agent/ that imports from @tanstack/ai.
 */
export function toClientTools(actions: AgentAction[]): ClientTool[] {
  return actions.map((action) => {
    const def = toolDefinition({
      name: action.name,
      description: action.description,
      inputSchema: action.inputSchema as any,
    })

    return def.client(async (args: any) => {
      const result = await action.handler(args)
      return result
    })
  })
}
