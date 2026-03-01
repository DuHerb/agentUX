import { TextInput, ActionIcon, Group } from '@mantine/core'
import { useState, type KeyboardEvent } from 'react'

interface ListItemInputProps {
  listId: string
  onAdd: (listId: string, text: string) => void
}

export function ListItemInput({ listId, onAdd }: ListItemInputProps) {
  const [value, setValue] = useState('')

  function handleSubmit() {
    const trimmed = value.trim()
    if (!trimmed) return
    onAdd(listId, trimmed)
    setValue('')
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <Group gap="xs" wrap="nowrap">
      <TextInput
        value={value}
        onChange={(e) => setValue(e.currentTarget.value)}
        onKeyDown={handleKeyDown}
        placeholder="Add item..."
        size="xs"
        className="flex-1"
        data-testid={`add-item-input-${listId}`}
      />
      <ActionIcon
        variant="light"
        size="sm"
        onClick={handleSubmit}
        disabled={!value.trim()}
        data-testid={`add-item-btn-${listId}`}
        aria-label="Add item"
      >
        +
      </ActionIcon>
    </Group>
  )
}
