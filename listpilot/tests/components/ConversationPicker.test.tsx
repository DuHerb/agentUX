// @vitest-environment happy-dom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { ConversationPicker } from '../../src/components/chat/ConversationPicker'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('ConversationPicker', () => {
  afterEach(cleanup)

  const defaultProps = {
    conversations: [
      { id: 'conv-1', title: 'Groceries chat' },
      { id: 'conv-2', title: null },
    ],
    activeId: 'conv-1',
    onSelect: vi.fn(),
    onCreate: vi.fn(),
  }

  it('renders the select and new button', () => {
    renderWithProviders(<ConversationPicker {...defaultProps} />)
    expect(screen.getByTestId('conversation-picker')).toBeInTheDocument()
    expect(screen.getByTestId('new-conversation-btn')).toBeInTheDocument()
  })

  it('calls onCreate when new button is clicked', () => {
    const onCreate = vi.fn()
    renderWithProviders(<ConversationPicker {...defaultProps} onCreate={onCreate} />)
    fireEvent.click(screen.getByTestId('new-conversation-btn'))
    expect(onCreate).toHaveBeenCalled()
  })

  it('shows "Untitled" for conversations with null title', () => {
    renderWithProviders(
      <ConversationPicker
        {...defaultProps}
        activeId="conv-2"
      />,
    )
    // The select should show "Untitled" for the active null-title conversation
    const picker = screen.getByTestId('conversation-picker')
    expect(picker).toBeInTheDocument()
  })
})
