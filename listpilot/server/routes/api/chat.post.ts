import { defineEventHandler, readBody, getCookie } from 'h3'
import { validateSessionCookie, COOKIE_NAME } from '../../../src/lib/session'
import { TanStackChatAdapter } from '../../../src/ai/adapters/tanstack-ai-adapter'
import { createServerTools } from '../../../src/ai/tools'
import { buildSystemPrompt, buildReadableContextBlock } from '../../../src/ai/system-prompt'
import type { ReadableSnapshot } from '../../../src/agent/types'
import { db } from '../../../db'
import {
  createConversation,
  getConversationById,
  updateConversationTitle,
} from '../../../db/queries/conversations'
import { createMessage } from '../../../db/queries/messages'
import type { ModelMessage } from '@tanstack/ai'

const chatAdapter = new TanStackChatAdapter()

export default defineEventHandler(async (event) => {
  // Authenticate
  const cookie = getCookie(event, COOKIE_NAME)
  if (!cookie) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  const userId = validateSessionCookie(cookie)
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const body = await readBody<{
    messages?: ModelMessage[]
    data?: {
      conversationId?: string
      readableContext?: ReadableSnapshot
    }
    conversationId?: string
  }>(event)
  const messages: ModelMessage[] = body?.messages ?? []
  const conversationId: string | undefined = body?.data?.conversationId ?? body?.conversationId
  const readableContext = body?.data?.readableContext

  // Get or create conversation
  let convId = conversationId
  if (!convId) {
    const conv = await createConversation(db as any, { userId })
    convId = conv.id
  }

  // Persist the latest user message
  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')
  if (lastUserMsg) {
    let content: string
    if (typeof lastUserMsg.content === 'string') {
      content = lastUserMsg.content
    } else if (Array.isArray(lastUserMsg.content)) {
      content = lastUserMsg.content
        .filter((p: any) => p.type === 'text')
        .map((p: any) => p.content ?? p.text ?? '')
        .join('')
    } else {
      content = ''
    }
    if (content) {
      await createMessage(db as any, {
        conversationId: convId,
        role: 'user',
        content,
      })
    }
  }

  // Build system prompt with user's current lists + UI context
  let systemPrompt = await buildSystemPrompt(userId)
  if (readableContext && Object.keys(readableContext).length > 0) {
    systemPrompt += buildReadableContextBlock(readableContext)
  }

  // Create server tools configured for this user (includes highlight_list)
  const tools = createServerTools(userId)

  // Create streaming response
  const response = chatAdapter.createStream({
    messages,
    tools,
    systemPrompt,
    userId,
    conversationId: convId,
  })

  // Collect the response text in background for persistence
  // We clone the response to read it without consuming the stream
  const [streamForClient, streamForPersist] = response.body!.tee()

  // Persist assistant response asynchronously
  persistAssistantResponse(streamForPersist, convId, userId).catch(
    console.error,
  )

  return new Response(streamForClient, {
    status: response.status,
    headers: response.headers,
  })
})

async function persistAssistantResponse(
  stream: ReadableStream<Uint8Array>,
  conversationId: string,
  _userId: string,
) {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let fullText = ''
  let toolCalls: Array<{
    name: string
    args: string
    result?: string
  }> = []
  let currentToolName = ''
  let currentToolArgs = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      // Parse SSE events
      const lines = chunk.split('\n')
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') continue
        try {
          const event = JSON.parse(data)
          if (event.type === 'TEXT_MESSAGE_CONTENT') {
            fullText += event.delta
          } else if (event.type === 'TOOL_CALL_START') {
            currentToolName = event.toolName
            currentToolArgs = ''
          } else if (event.type === 'TOOL_CALL_ARGS') {
            currentToolArgs += event.delta
          } else if (event.type === 'TOOL_CALL_END') {
            toolCalls.push({
              name: currentToolName,
              args: currentToolArgs,
              result: typeof event.result === 'string' ? event.result : JSON.stringify(event.result),
            })
          }
        } catch {
          // skip unparseable lines
        }
      }
    }
  } finally {
    reader.releaseLock()
  }

  // Persist assistant text message
  if (fullText) {
    await createMessage(db as any, {
      conversationId,
      role: 'assistant',
      content: fullText,
    })
  }

  // Persist tool call messages
  for (const tc of toolCalls) {
    await createMessage(db as any, {
      conversationId,
      role: 'assistant',
      content: '',
      toolName: tc.name,
      toolArgs: tc.args,
      toolResult: tc.result,
    })
  }

  // Auto-title: if conversation has no title and this is the first exchange
  const conv = await getConversationById(db as any, conversationId)
  if (conv && !conv.title && fullText) {
    // Generate a short title from the first message
    const title = generateTitle(fullText)
    await updateConversationTitle(db as any, conversationId, title)
  }
}

function generateTitle(text: string): string {
  // Simple title extraction: first sentence or first 50 chars
  const firstSentence = text.split(/[.!?\n]/)[0]?.trim()
  if (firstSentence && firstSentence.length <= 60) {
    return firstSentence
  }
  return text.slice(0, 50).trim() + '...'
}
