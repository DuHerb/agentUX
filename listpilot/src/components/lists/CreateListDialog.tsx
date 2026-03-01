import { Modal, TextInput, Button, Stack, ColorInput } from '@mantine/core'
import { useState } from 'react'

interface CreateListDialogProps {
  opened: boolean
  onClose: () => void
  onCreate: (data: { name: string; color?: string }) => void
}

export function CreateListDialog({
  opened,
  onClose,
  onCreate,
}: CreateListDialogProps) {
  const [name, setName] = useState('')
  const [color, setColor] = useState('')

  function handleSubmit() {
    const trimmed = name.trim()
    if (!trimmed) return
    onCreate({ name: trimmed, color: color || undefined })
    setName('')
    setColor('')
    onClose()
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Create New List"
      data-testid="create-list-dialog"
    >
      <Stack gap="md">
        <TextInput
          label="List name"
          placeholder="e.g. Groceries, Home Depot"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          data-testid="create-list-name-input"
          autoFocus
        />
        <ColorInput
          label="Color (optional)"
          value={color}
          onChange={setColor}
          data-testid="create-list-color-input"
        />
        <Button
          onClick={handleSubmit}
          disabled={!name.trim()}
          data-testid="create-list-submit-btn"
        >
          Create List
        </Button>
      </Stack>
    </Modal>
  )
}
