import { db } from '../../db'
import { getListsByUserId } from '../../db/queries/lists'
import { getItemsByListId } from '../../db/queries/items'

export async function buildSystemPrompt(userId: string): Promise<string> {
  const lists = await getListsByUserId(db as any, userId)

  const listSummaries: string[] = []
  for (const list of lists) {
    const items = await getItemsByListId(db as any, list.id)
    const completed = items.filter((i) => i.completed).length
    const itemLines = items
      .map(
        (i) =>
          `  - ${i.completed ? '[x]' : '[ ]'} ${i.text}${i.quantity && i.quantity > 1 ? ` (x${i.quantity})` : ''}${i.note ? ` — ${i.note}` : ''}`,
      )
      .join('\n')
    listSummaries.push(
      `${list.name} (id: ${list.id}, ${completed}/${items.length} done):\n${itemLines || '  (empty)'}`,
    )
  }

  const listsContext =
    listSummaries.length > 0
      ? `Here are the user's current lists:\n\n${listSummaries.join('\n\n')}`
      : 'The user has no lists yet.'

  return `You are ListPilot, a helpful shopping list assistant. You help users manage their shopping lists through natural conversation.

You can create lists, add items, remove items, toggle item completion, and show the user's lists.

When the user asks you to do something with their lists, use the available tools. Always confirm what you did after using a tool.

Be concise and friendly. If the user's request is ambiguous (e.g., "add milk" but they have multiple lists), ask which list they mean.

${listsContext}`
}
