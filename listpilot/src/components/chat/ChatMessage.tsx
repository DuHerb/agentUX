import { Text, Stack, Paper } from '@mantine/core'
import { ToolResultCard } from './ToolResultCard'
import type { UIMessage } from '@tanstack/ai-react'

interface ChatMessageProps {
  message: UIMessage
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user'

  return (
    <div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
      data-testid={`chat-message-${message.id}`}
    >
      <Paper
        shadow="xs"
        radius="md"
        p="sm"
        maw="85%"
        bg={isUser ? 'blue.0' : 'gray.0'}
        data-testid={`chat-bubble-${message.role}`}
      >
        <Stack gap={4}>
          {message.parts.map((part, i) => {
            if (part.type === 'text') {
              return (
                <Text
                  key={i}
                  size="sm"
                  style={{ whiteSpace: 'pre-wrap' }}
                  data-testid={`message-text-${message.id}`}
                >
                  {part.content}
                </Text>
              )
            }
            if (part.type === 'tool-call') {
              return null
            }
            if (part.type === 'tool-result') {
              return (
                <ToolResultCard
                  key={i}
                  toolName={part.toolCallId}
                  args=""
                  result={part.content}
                  state={part.state}
                  error={part.error}
                />
              )
            }
            return null
          })}
          {message.parts
            .filter((p) => p.type === 'tool-call')
            .map((part, i) => {
              if (part.type !== 'tool-call') return null
              const resultPart = message.parts.find(
                (p) => p.type === 'tool-result' && p.toolCallId === part.id,
              )
              return (
                <ToolResultCard
                  key={`tc-${i}`}
                  toolName={part.name}
                  args={part.arguments}
                  result={
                    resultPart?.type === 'tool-result'
                      ? resultPart.content
                      : undefined
                  }
                  state={
                    resultPart?.type === 'tool-result'
                      ? resultPart.state
                      : 'streaming'
                  }
                  error={
                    resultPart?.type === 'tool-result'
                      ? resultPart.error
                      : undefined
                  }
                />
              )
            })}
        </Stack>
      </Paper>
    </div>
  )
}
