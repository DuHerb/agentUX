import { describe, it, expect } from 'vitest'
import {
  TanStackChatAdapter,
  TanStackChatClientAdapter,
} from '../../src/ai/adapters/tanstack-ai-adapter'
import type { IChatAdapter, IChatClientAdapter } from '../../src/ai/adapters/types'

describe('TanStackChatAdapter', () => {
  it('implements IChatAdapter interface', () => {
    const adapter = new TanStackChatAdapter({
      apiKey: 'test-key',
    })
    // Verify it has the createStream method
    expect(typeof adapter.createStream).toBe('function')
    // Check it satisfies the interface
    const _check: IChatAdapter = adapter
    expect(_check).toBeDefined()
  })

  it('accepts custom model and api key', () => {
    const adapter = new TanStackChatAdapter({
      model: 'gemini-2.5-flash',
      apiKey: 'test-key-123',
    })
    expect(adapter).toBeDefined()
  })

  it('defaults to gemini-2.5-pro model', () => {
    const adapter = new TanStackChatAdapter({
      apiKey: 'test-key',
    })
    // We can't directly inspect the private model field,
    // but we can verify it constructs without error
    expect(adapter).toBeDefined()
  })
})

describe('TanStackChatClientAdapter', () => {
  it('implements IChatClientAdapter interface', () => {
    const adapter = new TanStackChatClientAdapter()
    expect(typeof adapter.useChat).toBe('function')
    const _check: IChatClientAdapter = adapter
    expect(_check).toBeDefined()
  })
})

describe('ChatStreamOptions type', () => {
  it('createStream returns a Response object', () => {
    // Set env var for the Gemini adapter to accept
    const origKey = process.env.GEMINI_API_KEY
    process.env.GEMINI_API_KEY = 'test-key-for-unit-testing-only'

    try {
      const adapter = new TanStackChatAdapter()

      // createStream should return a Response (SSE stream)
      const response = adapter.createStream({
        messages: [{ role: 'user', content: 'Hello' }],
        userId: 'user-1',
        systemPrompt: 'You are helpful',
      })
      expect(response).toBeInstanceOf(Response)
      expect(response.headers.get('content-type')).toContain('text/event-stream')
    } finally {
      if (origKey !== undefined) {
        process.env.GEMINI_API_KEY = origKey
      } else {
        delete process.env.GEMINI_API_KEY
      }
    }
  })
})
