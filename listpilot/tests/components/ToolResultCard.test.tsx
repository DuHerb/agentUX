// @vitest-environment happy-dom
import { render, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { ToolResultCard } from '../../src/components/chat/ToolResultCard'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('ToolResultCard', () => {
  afterEach(cleanup)

  it('renders with friendly label for known tools', () => {
    renderWithProviders(
      <ToolResultCard toolName="create_list" args="" state="complete" result='{"name":"Groceries"}' />,
    )
    expect(screen.getByText('Created list')).toBeInTheDocument()
  })

  it('renders tool name for unknown tools', () => {
    renderWithProviders(
      <ToolResultCard toolName="custom_tool" args="" state="complete" />,
    )
    expect(screen.getByText('custom_tool')).toBeInTheDocument()
  })

  it('shows Done badge when complete', () => {
    renderWithProviders(
      <ToolResultCard toolName="add_item" args="" state="complete" result='{"text":"Milk"}' />,
    )
    expect(screen.getByTestId('tool-state-add_item')).toHaveTextContent('Done')
  })

  it('shows Running badge when streaming', () => {
    renderWithProviders(
      <ToolResultCard toolName="get_lists" args="" state="streaming" />,
    )
    expect(screen.getByTestId('tool-state-get_lists')).toHaveTextContent('Running')
  })

  it('shows Error badge and error message on error', () => {
    renderWithProviders(
      <ToolResultCard toolName="remove_item" args="" state="error" error="Item not found" />,
    )
    expect(screen.getByTestId('tool-state-remove_item')).toHaveTextContent('Error')
    expect(screen.getByText('Item not found')).toBeInTheDocument()
  })

  it('parses and displays result content', () => {
    renderWithProviders(
      <ToolResultCard toolName="create_list" args="" state="complete" result='{"name":"Groceries"}' />,
    )
    expect(screen.getByText('Groceries')).toBeInTheDocument()
  })

  it('shows args when streaming', () => {
    renderWithProviders(
      <ToolResultCard toolName="add_item" args='{"listId":"1","text":"Milk"}' state="streaming" />,
    )
    expect(screen.getByTestId('tool-args-add_item')).toBeInTheDocument()
  })
})
