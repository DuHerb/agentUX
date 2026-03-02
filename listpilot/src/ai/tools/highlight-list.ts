import { toolDefinition } from '@tanstack/ai'

export const highlightListTool = toolDefinition({
  name: 'highlight_list',
  description:
    "Highlight a specific list card in the UI to draw the user's attention to it. Use when discussing a specific list, after creating or modifying a list, or when pointing out a list to the user.",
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
})

export function createHighlightListServer() {
  return highlightListTool.server((args: { listId: string }) => {
    return JSON.stringify({ highlighted: true, listId: args.listId })
  })
}
