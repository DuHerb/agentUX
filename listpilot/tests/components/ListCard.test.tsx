// @vitest-environment happy-dom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { ListCard } from '../../src/components/lists/ListCard'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('ListCard', () => {
  afterEach(cleanup)

  const items = [
    { id: 'i1', text: 'Milk', completed: false, quantity: 1 },
    { id: 'i2', text: 'Eggs', completed: true, quantity: 12 },
  ]

  const defaultProps = {
    id: 'list-1',
    name: 'Groceries',
    color: '#4CAF50',
    items,
    onToggleItem: vi.fn(),
    onDeleteItem: vi.fn(),
    onAddItem: vi.fn(),
    onEditList: vi.fn(),
    onDeleteList: vi.fn(),
  }

  it('renders list name', () => {
    renderWithProviders(<ListCard {...defaultProps} />)
    expect(screen.getByTestId('list-name-list-1')).toHaveTextContent('Groceries')
  })

  it('renders item count badge', () => {
    renderWithProviders(<ListCard {...defaultProps} />)
    expect(screen.getByTestId('list-count-list-1')).toHaveTextContent('1/2')
  })

  it('renders all items', () => {
    renderWithProviders(<ListCard {...defaultProps} />)
    expect(screen.getByText('Milk')).toBeInTheDocument()
    expect(screen.getByText('Eggs')).toBeInTheDocument()
  })

  it('calls onEditList when edit button clicked', () => {
    const onEditList = vi.fn()
    renderWithProviders(<ListCard {...defaultProps} onEditList={onEditList} />)
    fireEvent.click(screen.getByTestId('edit-list-list-1'))
    expect(onEditList).toHaveBeenCalledWith('list-1')
  })

  it('calls onDeleteList when delete button clicked', () => {
    const onDeleteList = vi.fn()
    renderWithProviders(<ListCard {...defaultProps} onDeleteList={onDeleteList} />)
    fireEvent.click(screen.getByTestId('delete-list-list-1'))
    expect(onDeleteList).toHaveBeenCalledWith('list-1')
  })

  it('has data-testid on card', () => {
    renderWithProviders(<ListCard {...defaultProps} />)
    expect(screen.getByTestId('list-card-list-1')).toBeInTheDocument()
  })
})
