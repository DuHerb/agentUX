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
          `  - ${i.completed ? '[x]' : '[ ]'} ${i.text} (id: ${i.id}${i.quantity && i.quantity > 1 ? `, x${i.quantity}` : ''})${i.note ? ` — ${i.note}` : ''}`,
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

${listsContext}

## UI Actions

You can also manipulate the UI to help the user:

- **highlight_list**: Highlight a list card with a pulsing blue glow to draw attention to it. Use this when discussing a specific list, after creating or modifying a list, or when the user asks "which list" and you want to point to one.
- **highlight_item**: Highlight a specific item with a pulsing blue glow. Use when discussing or modifying a specific item.
- **show_tooltip**: Show a contextual callout on a list or item. The \`targetId\` parameter must use the format \`list:<listId>\` or \`item:<itemId>\` so the UI can route it correctly. Use to explain, suggest, or provide tips about a specific list or item.`
}

/**
 * Build a dynamic context block from readable context sent by the client.
 * Appended to the system prompt so the LLM sees current UI state.
 */
export function buildReadableContextBlock(
  readableContext: Record<string, { description: string; data: unknown }>,
): string {
  const entries = Object.entries(readableContext)
  if (entries.length === 0) return ''

  const lines = entries.map(
    ([id, { description, data }]) =>
      `- ${id}: ${description} — ${JSON.stringify(data)}`,
  )
  return `\n\n## Current UI State\n${lines.join('\n')}`
}
