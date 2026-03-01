import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useState, useMemo } from 'react'
import { Loader, Center } from '@mantine/core'
import { AppShell } from '../components/layout/AppShell'
import { ListGrid } from '../components/lists/ListGrid'
import { CreateListDialog } from '../components/lists/CreateListDialog'
import { EditListDialog } from '../components/lists/EditListDialog'
import { getSessionFn } from '../lib/auth'
import {
  useLists,
  useListItems,
  useCreateList,
  useUpdateList,
  useDeleteList,
  useCreateItem,
  useDeleteItem,
  useToggleItem,
} from '../hooks/useLists'
import { getListItemsFn } from '../server/lists'

export const Route = createFileRoute('/')({
  component: Dashboard,
  beforeLoad: async () => {
    const session = await getSessionFn()
    if (!session.user) {
      throw { redirect: { to: '/login' } }
    }
    return { user: session.user }
  },
})

function Dashboard() {
  const { user } = Route.useRouteContext()
  const navigate = useNavigate()

  const { data: lists, isLoading: listsLoading } = useLists()
  const createList = useCreateList()
  const updateList = useUpdateList()
  const deleteList = useDeleteList()
  const createItem = useCreateItem()
  const deleteItem = useDeleteItem()
  const toggleItem = useToggleItem()

  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editingListId, setEditingListId] = useState<string | null>(null)

  // Fetch items for all lists
  const listIds = lists?.map((l) => l.id) ?? []
  const itemQueries = listIds.map((id) =>
    useQuery({
      queryKey: ['listItems', id],
      queryFn: () => getListItemsFn({ data: { listId: id } }),
      enabled: !!id,
    }),
  )

  // Combine lists with their items
  const listsWithItems = useMemo(() => {
    if (!lists) return []
    return lists.map((list, i) => ({
      ...list,
      items: itemQueries[i]?.data ?? [],
    }))
  }, [lists, itemQueries.map((q) => q.data)])

  const editingList = lists?.find((l) => l.id === editingListId)

  if (listsLoading) {
    return (
      <AppShell username={user.username}>
        <Center className="min-h-[300px]">
          <Loader data-testid="loading-spinner" />
        </Center>
      </AppShell>
    )
  }

  return (
    <AppShell username={user.username}>
      <ListGrid
        lists={listsWithItems}
        onToggleItem={(itemId) => {
          // Find the listId for this item
          const list = listsWithItems.find((l) =>
            l.items.some((i) => i.id === itemId),
          )
          if (list) toggleItem.mutate({ id: itemId, listId: list.id })
        }}
        onDeleteItem={(itemId) => {
          const list = listsWithItems.find((l) =>
            l.items.some((i) => i.id === itemId),
          )
          if (list) deleteItem.mutate({ id: itemId, listId: list.id })
        }}
        onAddItem={(listId, text) => {
          createItem.mutate({ listId, text })
        }}
        onEditList={(listId) => setEditingListId(listId)}
        onDeleteList={(listId) => {
          if (confirm('Delete this list and all its items?')) {
            deleteList.mutate(listId)
          }
        }}
        onCreateList={() => setCreateDialogOpen(true)}
      />

      <CreateListDialog
        opened={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        onCreate={(data) => createList.mutate(data)}
      />

      {editingList && (
        <EditListDialog
          opened={!!editingListId}
          onClose={() => setEditingListId(null)}
          onSave={(data) => {
            updateList.mutate({ id: editingList.id, ...data })
          }}
          list={editingList}
        />
      )}
    </AppShell>
  )
}
