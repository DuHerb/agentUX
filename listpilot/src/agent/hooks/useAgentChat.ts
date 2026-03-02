import { useContext, useCallback, useSyncExternalStore } from 'react'
import { useChat, fetchServerSentEvents } from '@tanstack/ai-react'
import type { UseChatReturn } from '@tanstack/ai-react'
import { AgentRegistryContext } from '../AgentProvider'
import { agentTargetId } from '../types'

interface UseAgentChatOptions {
  conversationId?: string | null
  onFinish?: () => void
}

/**
 * Wraps useChat with agent registry integration.
 * Watches for tool call results that trigger UI effects (e.g., highlight_list)
 * and dispatches them to the registry.
 */
export function useAgentChat(options: UseAgentChatOptions): UseChatReturn {
  const registry = useContext(AgentRegistryContext)

  // Subscribe to registry to get readable context for each request
  const noop = () => () => {}
  const zero = () => 0
  useSyncExternalStore(
    registry?.subscribe ?? noop,
    registry?.getSnapshot ?? zero,
    registry?.getSnapshot ?? zero,
  )

  const readableContext = registry?.getReadableSnapshot() ?? {}

  // Watch for tool call events that should trigger UI effects
  const handleChunk = useCallback(
    (chunk: any) => {
      if (!registry) return
      if (chunk.type !== 'TOOL_CALL_END') return

      try {
        const input = chunk.input ?? JSON.parse(chunk.result || '{}')

        if (chunk.toolName === 'highlight_list') {
          const listId = input?.listId
          if (listId) {
            registry.dispatchEffect({ type: 'highlight', targetId: agentTargetId('list', listId) })
          }
        } else if (chunk.toolName === 'highlight_item') {
          const itemId = input?.itemId
          if (itemId) {
            registry.dispatchEffect({ type: 'highlight', targetId: agentTargetId('item', itemId) })
          }
        } else if (chunk.toolName === 'show_tooltip') {
          const targetId = input?.targetId
          const text = input?.text
          if (targetId && text) {
            registry.dispatchEffect({ type: 'tooltip', targetId, payload: { text } })
          }
        }
      } catch {
        // ignore parse errors
      }
    },
    [registry],
  )

  return useChat({
    connection: fetchServerSentEvents('/api/chat', () => ({
      credentials: 'include' as RequestCredentials,
    })),
    body: {
      conversationId: options.conversationId,
      readableContext,
    },
    onChunk: handleChunk,
    onFinish: options.onFinish,
  })
}
