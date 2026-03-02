import { chat, toServerSentEventsResponse, maxIterations } from '@tanstack/ai'
import { geminiText } from '@tanstack/ai-gemini'
import { useChat } from '@tanstack/ai-react'
import { fetchServerSentEvents } from '@tanstack/ai-react'
import type {
  IChatAdapter,
  IChatClientAdapter,
  ChatStreamOptions,
  ChatHookOptions,
  ChatHookReturn,
} from './types'

const DEFAULT_MODEL = 'gemini-2.5-flash' as const
const MAX_TOOL_ITERATIONS = 10

/**
 * Server-side adapter that uses TanStack AI + Gemini to create
 * streaming chat responses.
 */
export class TanStackChatAdapter implements IChatAdapter {
  private model: string
  private apiKey: string

  constructor(options?: { model?: string; apiKey?: string }) {
    this.model = options?.model ?? DEFAULT_MODEL
    this.apiKey = options?.apiKey ?? process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? ''
  }

  createStream(options: ChatStreamOptions): Response {
    const { messages, tools, systemPrompt, abortController } = options

    const adapter = geminiText(this.model as any, { apiKey: this.apiKey })

    const stream = chat({
      adapter,
      messages: messages as any,
      tools,
      systemPrompts: systemPrompt ? [systemPrompt] : undefined,
      agentLoopStrategy: maxIterations(MAX_TOOL_ITERATIONS),
      abortController,
      conversationId: options.conversationId,
    }) as AsyncIterable<any>

    return toServerSentEventsResponse(stream, { abortController })
  }
}

/**
 * Client-side adapter that uses TanStack AI React's useChat hook
 * to manage chat state.
 */
export class TanStackChatClientAdapter implements IChatClientAdapter {
  useChat(options: ChatHookOptions): ChatHookReturn {
    const { endpoint, conversationId, onFinish, onError, body } = options

    return useChat({
      connection: fetchServerSentEvents(endpoint),
      body: {
        ...body,
        conversationId,
      },
      onFinish,
      onError,
    })
  }
}
