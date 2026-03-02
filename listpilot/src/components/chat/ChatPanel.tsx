import { useRef, useEffect } from 'react'
import { Stack, ScrollArea, Text, Loader, Center } from '@mantine/core'
import { ChatMessage } from './ChatMessage'
import { ChatInput } from './ChatInput'
import { ConversationPicker } from './ConversationPicker'
import type { UIMessage } from '@tanstack/ai-react'

interface Conversation {
  id: string
  title: string | null
}

interface ChatPanelProps {
  messages: UIMessage[]
  conversations: Conversation[]
  activeConversationId: string | null
  isLoading: boolean
  onSend: (message: string) => void
  onSelectConversation: (id: string) => void
  onCreateConversation: () => void
}

export function ChatPanel({
  messages,
  conversations,
  activeConversationId,
  isLoading,
  onSend,
  onSelectConversation,
  onCreateConversation,
}: ChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      })
    }
  }, [messages])

  return (
    <Stack h="100%" gap="xs" data-testid="chat-panel">
      <ConversationPicker
        conversations={conversations}
        activeId={activeConversationId}
        onSelect={onSelectConversation}
        onCreate={onCreateConversation}
      />

      <ScrollArea
        flex={1}
        viewportRef={scrollRef}
        data-testid="chat-messages"
      >
        <Stack gap="sm" p="xs">
          {messages.length === 0 && (
            <Center className="min-h-[200px]">
              <Text c="dimmed" size="sm" data-testid="chat-empty">
                Start a conversation with the assistant
              </Text>
            </Center>
          )}
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}
          {isLoading && (
            <Center data-testid="chat-loading">
              <Loader size="sm" />
            </Center>
          )}
        </Stack>
      </ScrollArea>

      <ChatInput onSend={onSend} disabled={isLoading} />
    </Stack>
  )
}
