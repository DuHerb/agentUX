import { createFileRoute, redirect } from '@tanstack/react-router'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { useState, useMemo } from 'react'
import { Loader, Center } from '@mantine/core'
import { useChat, fetchServerSentEvents } from '@tanstack/ai-react'
import { AppShell } from '../components/layout/AppShell'
import { ListGrid } from '../components/lists/ListGrid'
import { CreateListDialog } from '../components/lists/CreateListDialog'
import { EditListDialog } from '../components/lists/EditListDialog'
import { ChatPanel } from '../components/chat/ChatPanel'
import { getSessionFn } from '../lib/auth'
import {
  useLists,
  useCreateList,
  useUpdateList,
  useDeleteList,
  useCreateItem,
  useDeleteItem,
  useToggleItem,
} from '../hooks/useLists'
import {
  useConversations,
  useCreateConversation,
} from '../hooks/useConversations'
import { getListItemsFn } from '../server/lists'

export const Route = createFileRoute('/')({
  component: Dashboard,
  beforeLoad: async () => {
    const session = await getSessionFn()
    if (!session.user) {
      throw redirect({ to: '/login' })
    }
    return { user: session.user }
  },
})

function Dashboard() {
  const { user } = Route.useRouteContext()

  const { data: lists, isLoading: listsLoading } = useLists()
  const createList = useCreateList()
  const updateList = useUpdateList()
  const deleteList = useDeleteList()
  const createItem = useCreateItem()
  const deleteItem = useDeleteItem()
  const toggleItem = useToggleItem()

  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editingListId, setEditingListId] = useState<string | null>(null)

  // Chat / conversations
  const queryClient = useQueryClient()
  const { data: conversations } = useConversations()
  const createConversation = useCreateConversation()
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)

  const {
    messages: chatMessages,
    sendMessage,
    isLoading: chatLoading,
    setMessages: setChatMessages,
  } = useChat({
    connection: fetchServerSentEvents('/api/chat', () => ({
      credentials: 'include' as RequestCredentials,
    })),
    body: { conversationId: activeConversationId },
    onFinish: () => {
      // Invalidate lists since tools may have modified them
      queryClient.invalidateQueries({ queryKey: ['lists'] })
      queryClient.invalidateQueries({ queryKey: ['listItems'] })
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
  })

  // Fetch items for all lists (useQueries — safe with dynamic list count)
  const itemQueries = useQueries({
    queries: (lists ?? []).map((list) => ({
      queryKey: ['listItems', list.id],
      queryFn: () => getListItemsFn({ data: { listId: list.id } }),
    })),
  })

  // Combine lists with their items
  const listsWithItems = useMemo(() => {
    if (!lists) return []
    return lists.map((list, i) => ({
      ...list,
      items: itemQueries[i]?.data ?? [],
    }))
  }, [lists, itemQueries])

  const editingList = lists?.find((l) => l.id === editingListId)

  const chatAside = (
    <ChatPanel
      messages={chatMessages}
      conversations={(conversations ?? []).map((c) => ({
        id: c.id,
        title: c.title,
      }))}
      activeConversationId={activeConversationId}
      isLoading={chatLoading}
      onSend={(text) => {
        sendMessage(text)
      }}
      onSelectConversation={(id) => {
        setActiveConversationId(id)
        setChatMessages([])
      }}
      onCreateConversation={() => {
        createConversation.mutate(undefined, {
          onSuccess: (conv) => {
            setActiveConversationId(conv.id)
            setChatMessages([])
          },
        })
      }}
    />
  )

  if (listsLoading) {
    return (
      <AppShell username={user.username} aside={chatAside}>
        <Center className="min-h-[300px]">
          <Loader data-testid="loading-spinner" />
        </Center>
      </AppShell>
    )
  }

  return (
    <AppShell username={user.username} aside={chatAside}>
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
