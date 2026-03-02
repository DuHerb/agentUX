// @vitest-environment happy-dom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { ListGrid } from '../../src/components/lists/ListGrid'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('ListGrid', () => {
  afterEach(cleanup)

  const lists = [
    {
      id: 'list-1',
      name: 'Groceries',
      color: '#4CAF50',
      items: [
        { id: 'i1', text: 'Milk', completed: false, quantity: 1 },
      ],
    },
    {
      id: 'list-2',
      name: 'Hardware',
      color: null,
      items: [],
    },
  ]

  const defaultProps = {
    lists,
    onToggleItem: vi.fn(),
    onDeleteItem: vi.fn(),
    onAddItem: vi.fn(),
    onEditList: vi.fn(),
    onDeleteList: vi.fn(),
    onCreateList: vi.fn(),
  }

  it('renders all lists', () => {
    renderWithProviders(<ListGrid {...defaultProps} />)
    expect(screen.getByTestId('list-card-list-1')).toBeInTheDocument()
    expect(screen.getByTestId('list-card-list-2')).toBeInTheDocument()
  })

  it('renders create list button', () => {
    renderWithProviders(<ListGrid {...defaultProps} />)
    expect(screen.getByTestId('create-list-btn')).toBeInTheDocument()
  })

  it('shows empty state when no lists', () => {
    renderWithProviders(<ListGrid {...defaultProps} lists={[]} />)
    expect(screen.getByText('No lists yet')).toBeInTheDocument()
    expect(screen.getByTestId('create-first-list-btn')).toBeInTheDocument()
  })

  it('calls onCreateList when create button clicked', () => {
    const onCreateList = vi.fn()
    renderWithProviders(<ListGrid {...defaultProps} onCreateList={onCreateList} />)
    fireEvent.click(screen.getByTestId('create-list-btn'))
    expect(onCreateList).toHaveBeenCalled()
  })
})
