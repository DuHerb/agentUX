import { Card, Text, Group, Badge, Stack, ActionIcon, Divider } from '@mantine/core'
import { ListItem } from './ListItem'
import { ListItemInput } from './ListItemInput'

interface ItemData {
  id: string
  text: string
  note?: string | null
  completed: boolean
  quantity?: number | null
}

interface ListCardProps {
  id: string
  name: string
  color?: string | null
  items: ItemData[]
  onToggleItem: (itemId: string) => void
  onDeleteItem: (itemId: string) => void
  onAddItem: (listId: string, text: string) => void
  onEditList: (listId: string) => void
  onDeleteList: (listId: string) => void
}

export function ListCard({
  id,
  name,
  color,
  items,
  onToggleItem,
  onDeleteItem,
  onAddItem,
  onEditList,
  onDeleteList,
}: ListCardProps) {
  const completedCount = items.filter((i) => i.completed).length
  const totalCount = items.length

  // Sort: incomplete first, then completed
  const sortedItems = [...items].sort((a, b) => {
    if (a.completed === b.completed) return 0
    return a.completed ? 1 : -1
  })

  return (
    <Card
      shadow="sm"
      padding="md"
      radius="md"
      withBorder
      data-testid={`list-card-${id}`}
      style={color ? { borderTopColor: color, borderTopWidth: 3 } : undefined}
    >
      <Group justify="space-between" mb="xs">
        <Group gap="xs">
          <Text fw={600} size="lg" data-testid={`list-name-${id}`}>
            {name}
          </Text>
          {totalCount > 0 && (
            <Badge size="sm" variant="light" data-testid={`list-count-${id}`}>
              {completedCount}/{totalCount}
            </Badge>
          )}
        </Group>
        <Group gap={4}>
          <ActionIcon
            variant="subtle"
            size="sm"
            onClick={() => onEditList(id)}
            data-testid={`edit-list-${id}`}
            aria-label={`Edit ${name}`}
          >
            ✎
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            color="red"
            size="sm"
            onClick={() => onDeleteList(id)}
            data-testid={`delete-list-${id}`}
            aria-label={`Delete ${name}`}
          >
            ✕
          </ActionIcon>
        </Group>
      </Group>

      <Stack gap="xs">
        {sortedItems.map((item) => (
          <ListItem
            key={item.id}
            {...item}
            onToggle={onToggleItem}
            onDelete={onDeleteItem}
          />
        ))}
      </Stack>

      {totalCount > 0 && <Divider my="xs" />}

      <ListItemInput listId={id} onAdd={onAddItem} />
    </Card>
  )
}
