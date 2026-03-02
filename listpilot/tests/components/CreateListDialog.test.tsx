// @vitest-environment happy-dom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { CreateListDialog } from '../../src/components/lists/CreateListDialog'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('CreateListDialog', () => {
  afterEach(cleanup)

  const defaultProps = {
    opened: true,
    onClose: vi.fn(),
    onCreate: vi.fn(),
  }

  it('renders dialog when opened', () => {
    renderWithProviders(<CreateListDialog {...defaultProps} />)
    expect(screen.getByText('Create New List')).toBeInTheDocument()
  })

  it('renders name input and submit button', () => {
    renderWithProviders(<CreateListDialog {...defaultProps} />)
    expect(screen.getByTestId('create-list-name-input')).toBeInTheDocument()
    expect(screen.getByTestId('create-list-submit-btn')).toBeInTheDocument()
  })

  it('disables submit button when name is empty', () => {
    renderWithProviders(<CreateListDialog {...defaultProps} />)
    expect(screen.getByTestId('create-list-submit-btn')).toBeDisabled()
  })

  it('calls onCreate with trimmed name when submitted', async () => {
    const onCreate = vi.fn()
    renderWithProviders(<CreateListDialog {...defaultProps} onCreate={onCreate} />)
    const input = screen.getByTestId('create-list-name-input')
    await userEvent.type(input, '  Groceries  ')
    fireEvent.click(screen.getByTestId('create-list-submit-btn'))
    expect(onCreate).toHaveBeenCalledWith({ name: 'Groceries', color: undefined })
  })

  it('calls onClose after successful create', async () => {
    const onClose = vi.fn()
    renderWithProviders(<CreateListDialog {...defaultProps} onClose={onClose} />)
    const input = screen.getByTestId('create-list-name-input')
    await userEvent.type(input, 'Groceries')
    fireEvent.click(screen.getByTestId('create-list-submit-btn'))
    expect(onClose).toHaveBeenCalled()
  })

  it('clears inputs after successful create', async () => {
    const { unmount } = renderWithProviders(<CreateListDialog {...defaultProps} />)
    const input = screen.getByTestId('create-list-name-input') as HTMLInputElement
    await userEvent.type(input, 'Groceries')
    fireEvent.click(screen.getByTestId('create-list-submit-btn'))
    // After submit, the name field should be cleared
    expect(input.value).toBe('')
  })
})
