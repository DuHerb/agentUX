import type { AgentAction } from '../types'
import { agentTargetId } from '../types'
import type { AgentRegistry } from '../registry'

export function createHighlightListAction(registry: AgentRegistry): AgentAction {
  return {
    id: 'highlight_list',
    name: 'highlight_list',
    description:
      "Highlight a specific list card in the UI to draw the user's attention to it. Use when the user asks about or references a specific list, or after modifying a list.",
    inputSchema: {
      type: 'object',
      properties: {
        listId: {
          type: 'string',
          description: 'The ID of the list to highlight',
        },
      },
      required: ['listId'],
    },
    handler(args: { listId: string }) {
      registry.dispatchEffect({
        type: 'highlight',
        targetId: agentTargetId('list', args.listId),
      })
      return `Highlighted list ${args.listId}`
    },
  }
}
