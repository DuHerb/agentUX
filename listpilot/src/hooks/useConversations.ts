import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getConversationsFn,
  createConversationFn,
  deleteConversationFn,
  getMessagesFn,
} from '../server/conversations'

export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => getConversationsFn(),
  })
}

export function useMessages(conversationId: string | null) {
  return useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => getMessagesFn({ data: { conversationId: conversationId! } }),
    enabled: !!conversationId,
  })
}

export function useCreateConversation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data?: { title?: string }) =>
      createConversationFn({ data: data ?? {} }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
}

export function useDeleteConversation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteConversationFn({ data: { id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
}
