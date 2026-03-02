import { createGetListsServer } from './get-lists'
import { createCreateListServer } from './create-list'
import { createAddItemServer } from './add-item'
import { createRemoveItemServer } from './remove-item'
import { createToggleItemServer } from './toggle-item'
import { createHighlightListServer } from './highlight-list'
import { createHighlightItemServer } from './highlight-item'
import { createShowTooltipServer } from './show-tooltip'

export { getListsTool } from './get-lists'
export { createListTool } from './create-list'
export { addItemTool } from './add-item'
export { removeItemTool } from './remove-item'
export { toggleItemTool } from './toggle-item'
export { highlightListTool } from './highlight-list'
export { highlightItemTool } from './highlight-item'
export { showTooltipTool } from './show-tooltip'

/**
 * Factory that returns all server-side tool implementations
 * configured for a specific user.
 */
export function createServerTools(userId: string) {
  return [
    createGetListsServer(userId),
    createCreateListServer(userId),
    createAddItemServer(userId),
    createRemoveItemServer(userId),
    createToggleItemServer(userId),
    createHighlightListServer(),
    createHighlightItemServer(),
    createShowTooltipServer(),
  ]
}
