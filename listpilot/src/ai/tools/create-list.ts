import { toolDefinition } from '@tanstack/ai'
import { db } from '../../../db'
import { createList } from '../../../db/queries/lists'

export const createListTool = toolDefinition({
  name: 'create_list',
  description:
    'Create a new shopping list for the user. Returns the created list with its ID.',
  inputSchema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        description: 'Name of the list (e.g., "Groceries", "Hardware Store")',
      },
      color: {
        type: 'string',
        description: 'Optional hex color for the list (e.g., "#4CAF50")',
      },
    },
    required: ['name'],
  },
})

export function createCreateListServer(userId: string) {
  return createListTool.server(async (args: any) => {
    const list = await createList(db as any, {
      userId,
      name: args.name,
      color: args.color,
    })
    return JSON.stringify({ id: list.id, name: list.name, color: list.color })
  })
}
