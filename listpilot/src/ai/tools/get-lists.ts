import { toolDefinition } from '@tanstack/ai'
import { db } from '../../../db'
import { getListsByUserId } from '../../../db/queries/lists'
import { getItemsByListId } from '../../../db/queries/items'

export const getListsTool = toolDefinition({
  name: 'get_lists',
  description:
    "Retrieve all of the user's shopping lists with their items. Use this when the user asks to see their lists or you need to look up list details.",
  inputSchema: {
    type: 'object',
    properties: {},
  },
})

export function createGetListsServer(userId: string) {
  return getListsTool.server(async () => {
    const lists = await getListsByUserId(db as any, userId)
    const result = await Promise.all(
      lists.map(async (list) => {
        const items = await getItemsByListId(db as any, list.id)
        return {
          id: list.id,
          name: list.name,
          color: list.color,
          items: items.map((i) => ({
            id: i.id,
            text: i.text,
            completed: i.completed,
            quantity: i.quantity,
            note: i.note,
          })),
        }
      }),
    )
    return JSON.stringify(result)
  })
}
