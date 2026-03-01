import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ListItem } from './ListItem'

interface SortableListItemProps {
  id: string
  text: string
  note?: string | null
  completed: boolean
  quantity?: number | null
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

export function SortableListItem(props: SortableListItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    cursor: 'grab',
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <ListItem {...props} />
    </div>
  )
}
