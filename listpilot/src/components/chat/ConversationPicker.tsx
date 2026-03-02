import { Select, Group, ActionIcon } from '@mantine/core'

interface Conversation {
  id: string
  title: string | null
}

interface ConversationPickerProps {
  conversations: Conversation[]
  activeId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
}

export function ConversationPicker({
  conversations,
  activeId,
  onSelect,
  onCreate,
}: ConversationPickerProps) {
  const data = conversations.map((c) => ({
    value: c.id,
    label: c.title ?? 'Untitled',
  }))

  return (
    <Group gap="xs" wrap="nowrap">
      <Select
        flex={1}
        size="xs"
        placeholder="Select conversation"
        data={data}
        value={activeId}
        onChange={(val) => val && onSelect(val)}
        searchable
        data-testid="conversation-picker"
      />
      <ActionIcon
        size="sm"
        variant="light"
        onClick={onCreate}
        data-testid="new-conversation-btn"
        aria-label="New conversation"
      >
        +
      </ActionIcon>
    </Group>
  )
}
