// @vitest-environment happy-dom
import { render, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { ChatMessage } from '../../src/components/chat/ChatMessage'
import type { UIMessage } from '@tanstack/ai-react'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('ChatMessage', () => {
  afterEach(cleanup)

  it('renders user message with text', () => {
    const message: UIMessage = {
      id: 'msg-1',
      role: 'user',
      parts: [{ type: 'text', content: 'Add milk to groceries' }],
    }
    renderWithProviders(<ChatMessage message={message} />)
    expect(screen.getByText('Add milk to groceries')).toBeInTheDocument()
  })

  it('renders assistant message with text', () => {
    const message: UIMessage = {
      id: 'msg-2',
      role: 'assistant',
      parts: [{ type: 'text', content: 'I added milk to your Groceries list.' }],
    }
    renderWithProviders(<ChatMessage message={message} />)
    expect(screen.getByText('I added milk to your Groceries list.')).toBeInTheDocument()
  })

  it('renders data-testid with message id', () => {
    const message: UIMessage = {
      id: 'msg-3',
      role: 'user',
      parts: [{ type: 'text', content: 'Test' }],
    }
    renderWithProviders(<ChatMessage message={message} />)
    expect(screen.getByTestId('chat-message-msg-3')).toBeInTheDocument()
  })

  it('renders tool call parts as ToolResultCards', () => {
    const message: UIMessage = {
      id: 'msg-4',
      role: 'assistant',
      parts: [
        { type: 'text', content: 'Done!' },
        {
          type: 'tool-call',
          id: 'tc-1',
          name: 'add_item',
          arguments: '{"listId":"1","text":"Milk"}',
          state: 'input-complete',
        },
        {
          type: 'tool-result',
          toolCallId: 'tc-1',
          content: '{"id":"item-1","text":"Milk"}',
          state: 'complete',
        },
      ],
    }
    renderWithProviders(<ChatMessage message={message} />)
    expect(screen.getByText('Added item')).toBeInTheDocument()
    expect(screen.getByTestId('tool-state-add_item')).toHaveTextContent('Done')
  })

  it('renders user bubble with blue background', () => {
    const message: UIMessage = {
      id: 'msg-5',
      role: 'user',
      parts: [{ type: 'text', content: 'Hello' }],
    }
    renderWithProviders(<ChatMessage message={message} />)
    expect(screen.getByTestId('chat-bubble-user')).toBeInTheDocument()
  })

  it('renders assistant bubble with gray background', () => {
    const message: UIMessage = {
      id: 'msg-6',
      role: 'assistant',
      parts: [{ type: 'text', content: 'Hi!' }],
    }
    renderWithProviders(<ChatMessage message={message} />)
    expect(screen.getByTestId('chat-bubble-assistant')).toBeInTheDocument()
  })
})
