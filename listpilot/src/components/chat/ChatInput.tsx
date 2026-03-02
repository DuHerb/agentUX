import { useState } from 'react'
import { TextInput, ActionIcon, Group } from '@mantine/core'

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState('')

  function handleSubmit() {
    const trimmed = value.trim()
    if (!trimmed) return
    onSend(trimmed)
    setValue('')
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <Group gap="xs" wrap="nowrap">
      <TextInput
        flex={1}
        placeholder="Ask the assistant..."
        value={value}
        onChange={(e) => setValue(e.currentTarget.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        data-testid="chat-input"
      />
      <ActionIcon
        size="lg"
        variant="filled"
        onClick={handleSubmit}
        disabled={disabled || !value.trim()}
        data-testid="chat-send-btn"
        aria-label="Send message"
      >
        ↑
      </ActionIcon>
    </Group>
  )
}
