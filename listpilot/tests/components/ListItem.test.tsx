// @vitest-environment happy-dom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { ListItem } from '../../src/components/lists/ListItem'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('ListItem', () => {
  afterEach(cleanup)

  const defaultProps = {
    id: 'item-1',
    text: 'Milk',
    completed: false,
    onToggle: vi.fn(),
    onDelete: vi.fn(),
  }

  it('renders item text', () => {
    renderWithProviders(<ListItem {...defaultProps} />)
    expect(screen.getByText('Milk')).toBeInTheDocument()
  })

  it('renders with data-testid', () => {
    renderWithProviders(<ListItem {...defaultProps} />)
    expect(screen.getByTestId('list-item-item-1')).toBeInTheDocument()
  })

  it('calls onToggle when checkbox is clicked', () => {
    const onToggle = vi.fn()
    renderWithProviders(<ListItem {...defaultProps} onToggle={onToggle} />)
    fireEvent.click(screen.getByTestId('toggle-item-item-1'))
    expect(onToggle).toHaveBeenCalledWith('item-1')
  })

  it('calls onDelete when delete button is clicked', () => {
    const onDelete = vi.fn()
    renderWithProviders(<ListItem {...defaultProps} onDelete={onDelete} />)
    fireEvent.click(screen.getByTestId('delete-item-item-1'))
    expect(onDelete).toHaveBeenCalledWith('item-1')
  })

  it('shows note when provided', () => {
    renderWithProviders(<ListItem {...defaultProps} note="Whole milk" />)
    expect(screen.getByText('Whole milk')).toBeInTheDocument()
  })

  it('shows quantity badge when quantity > 1', () => {
    renderWithProviders(<ListItem {...defaultProps} quantity={3} />)
    expect(screen.getByText('x3')).toBeInTheDocument()
  })

  it('applies strikethrough when completed', () => {
    renderWithProviders(<ListItem {...defaultProps} completed={true} />)
    const textEl = screen.getByText('Milk')
    expect(textEl).toHaveStyle({ textDecoration: 'line-through' })
  })
})
