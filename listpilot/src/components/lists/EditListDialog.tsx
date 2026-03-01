import { Modal, TextInput, Button, Stack, ColorInput } from '@mantine/core'
import { useState, useEffect } from 'react'

interface EditListDialogProps {
  opened: boolean
  onClose: () => void
  onSave: (data: { name: string; color?: string }) => void
  list: { name: string; color?: string | null } | null
}

export function EditListDialog({
  opened,
  onClose,
  onSave,
  list,
}: EditListDialogProps) {
  const [name, setName] = useState('')
  const [color, setColor] = useState('')

  useEffect(() => {
    if (list) {
      setName(list.name)
      setColor(list.color ?? '')
    }
  }, [list])

  function handleSubmit() {
    const trimmed = name.trim()
    if (!trimmed) return
    onSave({ name: trimmed, color: color || undefined })
    onClose()
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Edit List"
      data-testid="edit-list-dialog"
    >
      <Stack gap="md">
        <TextInput
          label="List name"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          data-testid="edit-list-name-input"
          autoFocus
        />
        <ColorInput
          label="Color (optional)"
          value={color}
          onChange={setColor}
          data-testid="edit-list-color-input"
        />
        <Button
          onClick={handleSubmit}
          disabled={!name.trim()}
          data-testid="edit-list-submit-btn"
        >
          Save
        </Button>
      </Stack>
    </Modal>
  )
}
