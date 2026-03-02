import { toolDefinition } from '@tanstack/ai'

export const highlightItemTool = toolDefinition({
  name: 'highlight_item',
  description:
    "Highlight a specific list item in the UI to draw the user's attention to it. Use when discussing a specific item, after modifying an item, or when pointing out an item to the user.",
  inputSchema: {
    type: 'object',
    properties: {
      itemId: {
        type: 'string',
        description: 'The ID of the item to highlight',
      },
    },
    required: ['itemId'],
  },
})

export function createHighlightItemServer() {
  return highlightItemTool.server((args: { itemId: string }) => {
    return JSON.stringify({ highlighted: true, itemId: args.itemId })
  })
}
