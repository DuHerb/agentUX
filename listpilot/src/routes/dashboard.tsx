import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { Loader, Center } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { getSessionFn } from '../lib/auth'
import { AppShell } from '../components/layout'
import {
  ListGrid,
  CreateListDialog,
  EditListDialog,
} from '../components/lists'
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

export const Route = createFileRoute('/dashboard')({
  beforeLoad: async () => {
    const session = await getSessionFn()
    if (!session.user) {
      throw redirect({ to: '/login' })
    }
    return { user: session.user }
  },
  component: DashboardPage,
})

function DashboardPage() {
  const { user } = Route.useRouteContext()
  const { data: lists, isLoading } = useLists()

  const createList = useCreateList()
  const updateList = useUpdateList()
  const deleteList = useDeleteList()
  const createItem = useCreateItem()
  const deleteItem = useDeleteItem()
  const toggleItem = useToggleItem()

  const [createOpened, createHandlers] = useDisclosure(false)
  const [editListId, setEditListId] = useState<string | null>(null)

  const editingList = lists?.find((l) => l.id === editListId)

  // Build list data with items
  const listsWithItems = (lists ?? []).map((list) => ({
    ...list,
    items: [] as Array<{
      id: string
      text: string
      note?: string | null
      completed: boolean
      quantity?: number | null
    }>,
  }))

  if (isLoading) {
    return (
      <AppShell username={user.username}>
        <Center className="min-h-[400px]">
          <Loader data-testid="dashboard-loader" />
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
        onEditList={(listId) => setEditListId(listId)}
        onDeleteList={(listId) => deleteList.mutate(listId)}
        onCreateList={createHandlers.open}
      />

      <CreateListDialog
        opened={createOpened}
        onClose={createHandlers.close}
        onCreate={(name) => createList.mutate({ name })}
      />

      <EditListDialog
        opened={!!editListId}
        onClose={() => setEditListId(null)}
        onSave={(name) => {
          if (editListId) updateList.mutate({ id: editListId, name })
        }}
        currentName={editingList?.name ?? ''}
      />
    </AppShell>
  )
}
