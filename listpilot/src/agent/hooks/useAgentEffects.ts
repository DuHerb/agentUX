import { useState, useEffect, useCallback, useContext } from 'react'
import type { AgentEffect } from '../types'
import { AgentRegistryContext } from '../AgentProvider'

const HIGHLIGHT_TIMEOUT = 5000
const TOOLTIP_TIMEOUT = 8000

export interface AgentEffectsState {
  isHighlighted: boolean
  tooltipText: string | null
  clearEffects: () => void
}

/**
 * Subscribes to agent effects for a specific target ID.
 * Auto-clears highlight after 3s, tooltip after 8s.
 */
export function useAgentEffects(targetId: string): AgentEffectsState {
  const registry = useContext(AgentRegistryContext)
  const [isHighlighted, setIsHighlighted] = useState(false)
  const [tooltipText, setTooltipText] = useState<string | null>(null)

  const clearEffects = useCallback(() => {
    setIsHighlighted(false)
    setTooltipText(null)
  }, [])

  useEffect(() => {
    if (!registry) return

    const handleEffect = (effect: AgentEffect) => {
      if (effect.type === 'highlight') {
        setIsHighlighted(true)
        const timer = setTimeout(() => setIsHighlighted(false), HIGHLIGHT_TIMEOUT)
        return () => clearTimeout(timer)
      }
      if (effect.type === 'tooltip') {
        const text = (effect.payload?.text as string) ?? ''
        setTooltipText(text)
        const timer = setTimeout(() => setTooltipText(null), TOOLTIP_TIMEOUT)
        return () => clearTimeout(timer)
      }
    }

    return registry.subscribeEffects(targetId, handleEffect)
  }, [registry, targetId])

  return { isHighlighted, tooltipText, clearEffects }
}
