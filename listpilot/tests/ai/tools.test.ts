import { describe, it, expect } from 'vitest'
import {
  getListsTool,
  createListTool,
  addItemTool,
  removeItemTool,
  toggleItemTool,
  createServerTools,
} from '../../src/ai/tools'

describe('AI Tool Definitions', () => {
  it('getListsTool has correct name and description', () => {
    expect(getListsTool.name).toBe('get_lists')
    expect(getListsTool.description).toBeTruthy()
    expect(getListsTool.__toolSide).toBe('definition')
  })

  it('createListTool has correct name and required input schema', () => {
    expect(createListTool.name).toBe('create_list')
    expect(createListTool.description).toBeTruthy()
    expect(createListTool.inputSchema).toBeDefined()
    const schema = createListTool.inputSchema as any
    expect(schema.properties.name).toBeDefined()
    expect(schema.required).toContain('name')
  })

  it('addItemTool has correct name and required input schema', () => {
    expect(addItemTool.name).toBe('add_item')
    expect(addItemTool.inputSchema).toBeDefined()
    const schema = addItemTool.inputSchema as any
    expect(schema.properties.listId).toBeDefined()
    expect(schema.properties.text).toBeDefined()
    expect(schema.required).toContain('listId')
    expect(schema.required).toContain('text')
  })

  it('removeItemTool has correct name and required input schema', () => {
    expect(removeItemTool.name).toBe('remove_item')
    const schema = removeItemTool.inputSchema as any
    expect(schema.properties.itemId).toBeDefined()
    expect(schema.required).toContain('itemId')
  })

  it('toggleItemTool has correct name and required input schema', () => {
    expect(toggleItemTool.name).toBe('toggle_item')
    const schema = toggleItemTool.inputSchema as any
    expect(schema.properties.itemId).toBeDefined()
    expect(schema.required).toContain('itemId')
  })

  it('createServerTools returns all 5 tools for a user', () => {
    const tools = createServerTools('test-user-id')
    expect(tools).toHaveLength(5)
    const names = tools.map((t) => t.name)
    expect(names).toContain('get_lists')
    expect(names).toContain('create_list')
    expect(names).toContain('add_item')
    expect(names).toContain('remove_item')
    expect(names).toContain('toggle_item')
  })

  it('createServerTools returns tools with execute functions', () => {
    const tools = createServerTools('test-user-id')
    for (const tool of tools) {
      expect(tool.__toolSide).toBe('server')
      expect(typeof tool.execute).toBe('function')
    }
  })

  it('all tool definitions have descriptions', () => {
    const defs = [
      getListsTool,
      createListTool,
      addItemTool,
      removeItemTool,
      toggleItemTool,
    ]
    for (const def of defs) {
      expect(def.description.length).toBeGreaterThan(10)
    }
  })
})
