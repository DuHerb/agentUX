import { toolDefinition } from '@tanstack/ai'

export const showTooltipTool = toolDefinition({
  name: 'show_tooltip',
  description:
    'Show a tooltip callout on a list or item in the UI. Use to provide contextual information, tips, or explanations about a specific list or item. The targetId must use the format "list:<listId>" or "item:<itemId>" so the client can route the tooltip to the correct component.',
  inputSchema: {
    type: 'object',
    properties: {
      targetId: {
        type: 'string',
        description:
          'The target to show the tooltip on, prefixed with "list:" or "item:" (e.g., "list:abc-123" or "item:def-456")',
      },
      text: {
        type: 'string',
        description: 'The tooltip text to display',
      },
    },
    required: ['targetId', 'text'],
  },
})

export function createShowTooltipServer() {
  return showTooltipTool.server((args: { targetId: string; text: string }) => {
    return JSON.stringify({ shown: true, targetId: args.targetId, text: args.text })
  })
}
