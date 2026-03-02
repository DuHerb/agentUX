// @vitest-environment happy-dom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { ChatInput } from '../../src/components/chat/ChatInput'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('ChatInput', () => {
  afterEach(cleanup)

  it('renders input and send button', () => {
    renderWithProviders(<ChatInput onSend={vi.fn()} />)
    expect(screen.getByTestId('chat-input')).toBeInTheDocument()
    expect(screen.getByTestId('chat-send-btn')).toBeInTheDocument()
  })

  it('calls onSend when send button is clicked', () => {
    const onSend = vi.fn()
    renderWithProviders(<ChatInput onSend={onSend} />)
    const input = screen.getByTestId('chat-input')
    fireEvent.change(input, { target: { value: 'Hello' } })
    fireEvent.click(screen.getByTestId('chat-send-btn'))
    expect(onSend).toHaveBeenCalledWith('Hello')
  })

  it('calls onSend on Enter key', () => {
    const onSend = vi.fn()
    renderWithProviders(<ChatInput onSend={onSend} />)
    const input = screen.getByTestId('chat-input')
    fireEvent.change(input, { target: { value: 'Hello' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSend).toHaveBeenCalledWith('Hello')
  })

  it('clears input after sending', () => {
    renderWithProviders(<ChatInput onSend={vi.fn()} />)
    const input = screen.getByTestId('chat-input') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'Hello' } })
    fireEvent.click(screen.getByTestId('chat-send-btn'))
    expect(input.value).toBe('')
  })

  it('does not send empty messages', () => {
    const onSend = vi.fn()
    renderWithProviders(<ChatInput onSend={onSend} />)
    fireEvent.click(screen.getByTestId('chat-send-btn'))
    expect(onSend).not.toHaveBeenCalled()
  })

  it('disables input and button when disabled', () => {
    renderWithProviders(<ChatInput onSend={vi.fn()} disabled />)
    expect(screen.getByTestId('chat-input')).toBeDisabled()
    expect(screen.getByTestId('chat-send-btn')).toBeDisabled()
  })
})
