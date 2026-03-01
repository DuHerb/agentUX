import { SimpleGrid, Button, Center, Text, Stack } from '@mantine/core'
import { ListCard } from './ListCard'

interface ItemData {
  id: string
  text: string
  note?: string | null
  completed: boolean
  quantity?: number | null
}

interface ListData {
  id: string
  name: string
  color?: string | null
  items: ItemData[]
}

interface ListGridProps {
  lists: ListData[]
  onToggleItem: (itemId: string) => void
  onDeleteItem: (itemId: string) => void
  onAddItem: (listId: string, text: string) => void
  onEditList: (listId: string) => void
  onDeleteList: (listId: string) => void
  onCreateList: () => void
  onReorderItems?: (listId: string, orderedIds: string[]) => void
}

export function ListGrid({
  lists,
  onToggleItem,
  onDeleteItem,
  onAddItem,
  onEditList,
  onDeleteList,
  onCreateList,
  onReorderItems,
}: ListGridProps) {
  if (lists.length === 0) {
    return (
      <Center className="min-h-[300px]">
        <Stack align="center" gap="md">
          <Text c="dimmed" size="lg">
            No lists yet
          </Text>
          <Button
            variant="light"
            onClick={onCreateList}
            data-testid="create-first-list-btn"
          >
            Create your first list
          </Button>
        </Stack>
      </Center>
    )
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button
          onClick={onCreateList}
          data-testid="create-list-btn"
        >
          + New List
        </Button>
      </div>
      <SimpleGrid
        cols={{ base: 1, sm: 2, lg: 3 }}
        spacing="md"
        data-testid="list-grid"
      >
        {lists.map((list) => (
          <ListCard
            key={list.id}
            {...list}
            onToggleItem={onToggleItem}
            onDeleteItem={onDeleteItem}
            onAddItem={onAddItem}
            onEditList={onEditList}
            onDeleteList={onDeleteList}
            onReorderItems={onReorderItems}
          />
        ))}
      </SimpleGrid>
    </div>
  )
}
