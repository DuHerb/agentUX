/**
 * Core types for the agent UI layer.
 * Zero AI SDK imports — these are SDK-agnostic.
 */

/** JSON Schema subset used for action input schemas */
export interface AgentJSONSchema {
  type: string
  properties?: Record<string, AgentJSONSchema & { description?: string }>
  required?: string[]
  description?: string
  enum?: unknown[]
}

/** Structured data a component exposes to the LLM */
export interface AgentReadable {
  id: string
  description: string
  data: unknown
}

/** An action the LLM can invoke (registered at dashboard level) */
export interface AgentAction {
  id: string
  name: string
  description: string
  inputSchema: AgentJSONSchema
  handler: (args: any) => Promise<string> | string
}

/** A visual effect dispatched to a component */
export interface AgentEffect {
  type: 'highlight' | 'tooltip'
  targetId: string
  payload?: Record<string, unknown>
}
