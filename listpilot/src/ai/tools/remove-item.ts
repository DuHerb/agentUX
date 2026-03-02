import { toolDefinition } from '@tanstack/ai'
import { db } from '../../../db'
import { deleteItem } from '../../../db/queries/items'

export const removeItemTool = toolDefinition({
  name: 'remove_item',
  description:
    'Remove an item from a shopping list by its item ID.',
  inputSchema: {
    type: 'object',
    properties: {
      itemId: {
        type: 'string',
        description: 'The ID of the item to remove',
      },
    },
    required: ['itemId'],
  },
})

export function createRemoveItemServer(userId: string) {
  void userId
  return removeItemTool.server(async (args: any) => {
    await deleteItem(db as any, args.itemId)
    return JSON.stringify({ success: true, itemId: args.itemId })
  })
}
