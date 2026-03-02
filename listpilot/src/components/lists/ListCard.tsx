import { Card, Text, Group, Badge, Stack, ActionIcon, Divider } from '@mantine/core'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { useMemo } from 'react'
import { SortableListItem } from './SortableListItem'
import { ListItemInput } from './ListItemInput'
import { AgentCallout } from '../ui/AgentCallout'
import { useAgentReadable } from '../../agent/hooks/useAgentReadable'
import { useAgentEffects } from '../../agent/hooks/useAgentEffects'
import { agentTargetId } from '../../agent/types'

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
  onReorderItems?: (listId: string, orderedIds: string[]) => void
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
  onReorderItems,
}: ListCardProps) {
  const completedCount = items.filter((i) => i.completed).length
  const totalCount = items.length

  // Agent integration: expose list context + subscribe to effects
  const readableData = useMemo(
    () => ({ name, itemCount: totalCount, completedCount }),
    [name, totalCount, completedCount],
  )
  const targetId = agentTargetId('list', id)
  useAgentReadable({
    id: targetId,
    description: `List "${name}"`,
    data: readableData,
  })
  const { isHighlighted, tooltipText, clearEffects } = useAgentEffects(targetId)

  // Sort: incomplete first, then completed
  const sortedItems = [...items].sort((a, b) => {
    if (a.completed === b.completed) return 0
    return a.completed ? 1 : -1
  })

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id || !onReorderItems) return

    const oldIndex = sortedItems.findIndex((i) => i.id === active.id)
    const newIndex = sortedItems.findIndex((i) => i.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = [...sortedItems]
    const [moved] = reordered.splice(oldIndex, 1)
    reordered.splice(newIndex, 0, moved)
    onReorderItems(id, reordered.map((i) => i.id))
  }

  return (
    <Card
      shadow="sm"
      padding="md"
      radius="md"
      withBorder
      className={isHighlighted ? 'agent-highlighted' : undefined}
      data-testid={`list-card-${id}`}
      style={color ? { borderTopColor: color, borderTopWidth: 3 } : undefined}
    >
      {tooltipText && (
        <AgentCallout text={tooltipText} onDismiss={clearEffects} />
      )}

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

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={sortedItems.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <Stack gap="xs">
            {sortedItems.map((item) => (
              <SortableListItem
                key={item.id}
                {...item}
                onToggle={onToggleItem}
                onDelete={onDeleteItem}
              />
            ))}
          </Stack>
        </SortableContext>
      </DndContext>

      {totalCount > 0 && <Divider my="xs" />}

      <ListItemInput listId={id} onAdd={onAddItem} />
    </Card>
  )
}
