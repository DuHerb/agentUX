import { useMemo } from 'react'
import { Checkbox, Group, Text, ActionIcon, Badge } from '@mantine/core'
import { useAgentReadable } from '../../agent/hooks/useAgentReadable'
import { useAgentEffects } from '../../agent/hooks/useAgentEffects'
import { agentTargetId } from '../../agent/types'
import { AgentCallout } from '../ui/AgentCallout'

interface ListItemProps {
  id: string
  text: string
  note?: string | null
  completed: boolean
  quantity?: number | null
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

export function ListItem({
  id,
  text,
  note,
  completed,
  quantity,
  onToggle,
  onDelete,
}: ListItemProps) {
  const readableData = useMemo(
    () => ({ text, completed, quantity }),
    [text, completed, quantity],
  )
  const targetId = agentTargetId('item', id)
  useAgentReadable({
    id: targetId,
    description: `Item "${text}"`,
    data: readableData,
  })
  const { isHighlighted, tooltipText, clearEffects } = useAgentEffects(targetId)

  return (
    <div>
      <Group
        gap="xs"
        wrap="nowrap"
        className={isHighlighted ? 'agent-highlighted' : undefined}
        data-testid={`list-item-${id}`}
      >
        <Checkbox
          checked={completed}
          onChange={() => onToggle(id)}
          data-testid={`toggle-item-${id}`}
          aria-label={`Toggle ${text}`}
        />
        <div className="flex-1 min-w-0">
          <Text
            size="sm"
            td={completed ? 'line-through' : undefined}
            c={completed ? 'dimmed' : undefined}
            truncate
          >
            {text}
          </Text>
          {note && (
            <Text size="xs" c="dimmed" truncate>
              {note}
            </Text>
          )}
        </div>
        {quantity && quantity > 1 && (
          <Badge size="sm" variant="light">
            x{quantity}
          </Badge>
        )}
        <ActionIcon
          variant="subtle"
          color="red"
          size="sm"
          onClick={() => onDelete(id)}
          data-testid={`delete-item-${id}`}
          aria-label={`Delete ${text}`}
        >
          ✕
        </ActionIcon>
      </Group>
      {tooltipText && (
        <AgentCallout text={tooltipText} onDismiss={clearEffects} />
      )}
    </div>
  )
}
