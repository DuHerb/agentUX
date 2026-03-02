import { toolDefinition } from '@tanstack/ai'
import { db } from '../../../db'
import { toggleItem } from '../../../db/queries/items'

export const toggleItemTool = toolDefinition({
  name: 'toggle_item',
  description:
    'Toggle the completion status of a shopping list item. Marks it as done if not done, or undone if already done.',
  inputSchema: {
    type: 'object',
    properties: {
      itemId: {
        type: 'string',
        description: 'The ID of the item to toggle',
      },
    },
    required: ['itemId'],
  },
})

export function createToggleItemServer(userId: string) {
  void userId
  return toggleItemTool.server(async (args: any) => {
    const item = await toggleItem(db as any, args.itemId)
    if (!item) {
      return JSON.stringify({ error: 'Item not found' })
    }
    return JSON.stringify({
      id: item.id,
      text: item.text,
      completed: item.completed,
    })
  })
}
