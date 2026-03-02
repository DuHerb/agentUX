import { toolDefinition } from '@tanstack/ai'
import { db } from '../../../db'
import { createItem } from '../../../db/queries/items'

export const addItemTool = toolDefinition({
  name: 'add_item',
  description:
    'Add an item to an existing shopping list. Requires the list ID and item text.',
  inputSchema: {
    type: 'object',
    properties: {
      listId: {
        type: 'string',
        description: 'The ID of the list to add the item to',
      },
      text: {
        type: 'string',
        description: 'The item text (e.g., "Milk", "2x4 lumber")',
      },
      note: {
        type: 'string',
        description: 'Optional note for the item (e.g., "Whole milk, organic")',
      },
      quantity: {
        type: 'number',
        description: 'Quantity of the item (defaults to 1)',
      },
    },
    required: ['listId', 'text'],
  },
})

export function createAddItemServer(userId: string) {
  // userId available for authorization checks if needed
  void userId
  return addItemTool.server(async (args: any) => {
    const item = await createItem(db as any, {
      listId: args.listId,
      text: args.text,
      note: args.note,
      quantity: args.quantity,
    })
    return JSON.stringify({
      id: item.id,
      text: item.text,
      listId: item.listId,
    })
  })
}
