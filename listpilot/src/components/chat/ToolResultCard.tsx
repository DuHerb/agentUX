import { Card, Text, Badge, Stack, Group } from '@mantine/core'

interface ToolResultCardProps {
  toolName: string
  args: string
  result?: string
  state: 'streaming' | 'complete' | 'error'
  error?: string
}

const TOOL_LABELS: Record<string, string> = {
  create_list: 'Created list',
  add_item: 'Added item',
  remove_item: 'Removed item',
  get_lists: 'Retrieved lists',
  toggle_item: 'Toggled item',
}

export function ToolResultCard({
  toolName,
  args,
  result,
  state,
  error,
}: ToolResultCardProps) {
  const label = TOOL_LABELS[toolName] ?? toolName

  let parsedResult: string | undefined
  if (result) {
    try {
      const obj = JSON.parse(result)
      parsedResult = obj.name ?? obj.text ?? obj.message ?? result
    } catch {
      parsedResult = result
    }
  }

  return (
    <Card
      withBorder
      radius="sm"
      padding="xs"
      data-testid={`tool-result-${toolName}`}
    >
      <Stack gap={4}>
        <Group gap="xs">
          <Badge
            size="xs"
            variant="light"
            color={state === 'error' ? 'red' : state === 'complete' ? 'green' : 'blue'}
            data-testid={`tool-state-${toolName}`}
          >
            {state === 'error' ? 'Error' : state === 'complete' ? 'Done' : 'Running'}
          </Badge>
          <Text size="sm" fw={500}>
            {label}
          </Text>
        </Group>
        {state === 'error' && error && (
          <Text size="xs" c="red">
            {error}
          </Text>
        )}
        {parsedResult && state === 'complete' && (
          <Text size="xs" c="dimmed">
            {parsedResult}
          </Text>
        )}
        {state === 'streaming' && args && (
          <Text size="xs" c="dimmed" data-testid={`tool-args-${toolName}`}>
            {args}
          </Text>
        )}
      </Stack>
    </Card>
  )
}
