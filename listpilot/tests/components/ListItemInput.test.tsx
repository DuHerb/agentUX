// @vitest-environment happy-dom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { ListItemInput } from '../../src/components/lists/ListItemInput'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('ListItemInput', () => {
  afterEach(cleanup)

  const defaultProps = {
    listId: 'list-1',
    onAdd: vi.fn(),
  }

  it('renders input with placeholder', () => {
    renderWithProviders(<ListItemInput {...defaultProps} />)
    expect(screen.getByPlaceholderText('Add item...')).toBeInTheDocument()
  })

  it('renders with data-testid', () => {
    renderWithProviders(<ListItemInput {...defaultProps} />)
    expect(screen.getByTestId('add-item-input-list-1')).toBeInTheDocument()
    expect(screen.getByTestId('add-item-btn-list-1')).toBeInTheDocument()
  })

  it('calls onAdd with listId and trimmed text when add button clicked', async () => {
    const onAdd = vi.fn()
    renderWithProviders(<ListItemInput {...defaultProps} onAdd={onAdd} />)
    const input = screen.getByTestId('add-item-input-list-1')
    await userEvent.type(input, '  Milk  ')
    fireEvent.click(screen.getByTestId('add-item-btn-list-1'))
    expect(onAdd).toHaveBeenCalledWith('list-1', 'Milk')
  })

  it('calls onAdd when Enter is pressed', async () => {
    const onAdd = vi.fn()
    renderWithProviders(<ListItemInput {...defaultProps} onAdd={onAdd} />)
    const input = screen.getByTestId('add-item-input-list-1')
    await userEvent.type(input, 'Eggs{Enter}')
    expect(onAdd).toHaveBeenCalledWith('list-1', 'Eggs')
  })

  it('clears input after successful add', async () => {
    renderWithProviders(<ListItemInput {...defaultProps} />)
    const input = screen.getByTestId('add-item-input-list-1') as HTMLInputElement
    await userEvent.type(input, 'Milk{Enter}')
    expect(input.value).toBe('')
  })

  it('does not call onAdd when text is empty', async () => {
    const onAdd = vi.fn()
    renderWithProviders(<ListItemInput {...defaultProps} onAdd={onAdd} />)
    const input = screen.getByTestId('add-item-input-list-1')
    await userEvent.type(input, '   {Enter}')
    expect(onAdd).not.toHaveBeenCalled()
  })

  it('disables add button when input is empty', () => {
    renderWithProviders(<ListItemInput {...defaultProps} />)
    const btn = screen.getByTestId('add-item-btn-list-1')
    expect(btn).toBeDisabled()
  })
})
