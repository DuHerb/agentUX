import type { Tool, ModelMessage } from '@tanstack/ai'
import type { UseChatReturn, UseChatOptions } from '@tanstack/ai-react'

/**
 * Options for creating a streaming chat response on the server.
 */
export interface ChatStreamOptions {
  messages: ModelMessage[]
  tools?: Tool[]
  systemPrompt?: string
  userId: string
  conversationId?: string
  abortController?: AbortController
}

/**
 * Server-side adapter for creating streaming chat responses.
 * Implementations wrap a specific AI SDK (TanStack AI, Vercel AI SDK, etc.)
 * to produce an HTTP Response with streamed events.
 */
export interface IChatAdapter {
  createStream(options: ChatStreamOptions): Response
}

/**
 * Options for the client-side chat hook, excluding connection details
 * which the adapter manages internally.
 */
export interface ChatHookOptions {
  /** API endpoint URL for the chat stream */
  endpoint: string
  /** Conversation ID for message correlation */
  conversationId?: string
  /** Callback when the stream finishes */
  onFinish?: UseChatOptions['onFinish']
  /** Callback when an error occurs */
  onError?: UseChatOptions['onError']
  /** Additional body params sent with each request */
  body?: Record<string, unknown>
}

/**
 * Return type of the client-side chat hook.
 * Mirrors UseChatReturn from @tanstack/ai-react.
 */
export type ChatHookReturn = UseChatReturn

/**
 * Client-side adapter for managing chat state in React.
 * Implementations wrap a specific AI SDK's React hook.
 */
export interface IChatClientAdapter {
  useChat(options: ChatHookOptions): ChatHookReturn
}
