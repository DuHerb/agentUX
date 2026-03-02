// @vitest-environment happy-dom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MantineProvider } from '@mantine/core'
import { AgentCallout } from '../../src/components/ui/AgentCallout'

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>)
}

describe('AgentCallout', () => {
  afterEach(cleanup)

  it('renders the tooltip text', () => {
    renderWithProviders(<AgentCallout text="This is a tip" onDismiss={vi.fn()} />)
    expect(screen.getByTestId('agent-callout')).toBeInTheDocument()
    expect(screen.getByText('This is a tip')).toBeInTheDocument()
  })

  it('calls onDismiss when close button is clicked', () => {
    const onDismiss = vi.fn()
    renderWithProviders(<AgentCallout text="Dismiss me" onDismiss={onDismiss} />)
    fireEvent.click(screen.getByTestId('agent-callout-dismiss'))
    expect(onDismiss).toHaveBeenCalledOnce()
  })
})
