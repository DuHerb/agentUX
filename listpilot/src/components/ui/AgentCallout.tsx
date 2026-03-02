import { Paper, Text, CloseButton, Group } from '@mantine/core'

interface AgentCalloutProps {
  text: string
  onDismiss: () => void
}

export function AgentCallout({ text, onDismiss }: AgentCalloutProps) {
  return (
    <Paper
      p="xs"
      mt="xs"
      radius="sm"
      withBorder
      style={{ borderLeft: '3px solid var(--mantine-color-blue-5)' }}
      data-testid="agent-callout"
    >
      <Group gap="xs" wrap="nowrap" align="flex-start">
        <Text size="sm" style={{ flex: 1 }}>
          {text}
        </Text>
        <CloseButton
          size="sm"
          onClick={onDismiss}
          data-testid="agent-callout-dismiss"
          aria-label="Dismiss callout"
        />
      </Group>
    </Paper>
  )
}
