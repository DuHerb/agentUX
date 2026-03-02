// @vitest-environment happy-dom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { EditListDialog } from '../../src/components/lists/EditListDialog'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('EditListDialog', () => {
  afterEach(cleanup)

  const defaultProps = {
    opened: true,
    onClose: vi.fn(),
    onSave: vi.fn(),
    list: { name: 'Groceries', color: '#4CAF50' },
  }

  it('renders dialog when opened', () => {
    renderWithProviders(<EditListDialog {...defaultProps} />)
    expect(screen.getByText('Edit List')).toBeInTheDocument()
  })

  it('populates name input with list name', () => {
    renderWithProviders(<EditListDialog {...defaultProps} />)
    const input = screen.getByTestId('edit-list-name-input') as HTMLInputElement
    expect(input.value).toBe('Groceries')
  })

  it('calls onSave with updated name', async () => {
    const onSave = vi.fn()
    renderWithProviders(<EditListDialog {...defaultProps} onSave={onSave} />)
    const input = screen.getByTestId('edit-list-name-input')
    await userEvent.clear(input)
    await userEvent.type(input, 'Hardware')
    fireEvent.click(screen.getByTestId('edit-list-submit-btn'))
    expect(onSave).toHaveBeenCalledWith({ name: 'Hardware', color: '#4CAF50' })
  })

  it('calls onClose after save', async () => {
    const onClose = vi.fn()
    renderWithProviders(<EditListDialog {...defaultProps} onClose={onClose} />)
    fireEvent.click(screen.getByTestId('edit-list-submit-btn'))
    expect(onClose).toHaveBeenCalled()
  })

  it('disables submit when name is empty', async () => {
    renderWithProviders(<EditListDialog {...defaultProps} />)
    const input = screen.getByTestId('edit-list-name-input')
    await userEvent.clear(input)
    expect(screen.getByTestId('edit-list-submit-btn')).toBeDisabled()
  })

  it('handles null list gracefully', () => {
    renderWithProviders(<EditListDialog {...defaultProps} list={null} />)
    expect(screen.getByText('Edit List')).toBeInTheDocument()
  })
})
