import { useState, useEffect, useCallback, useContext, useRef } from 'react'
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
 * Auto-clears highlight after 5s, tooltip after 8s.
 */
export function useAgentEffects(targetId: string): AgentEffectsState {
  const registry = useContext(AgentRegistryContext)
  const [isHighlighted, setIsHighlighted] = useState(false)
  const [tooltipText, setTooltipText] = useState<string | null>(null)
  const highlightTimer = useRef<ReturnType<typeof setTimeout>>()
  const tooltipTimer = useRef<ReturnType<typeof setTimeout>>()

  const clearEffects = useCallback(() => {
    clearTimeout(highlightTimer.current)
    clearTimeout(tooltipTimer.current)
    setIsHighlighted(false)
    setTooltipText(null)
  }, [])

  useEffect(() => {
    if (!registry) return

    const handleEffect = (effect: AgentEffect) => {
      if (effect.type === 'highlight') {
        clearTimeout(highlightTimer.current)
        setIsHighlighted(true)
        highlightTimer.current = setTimeout(() => setIsHighlighted(false), HIGHLIGHT_TIMEOUT)
      }
      if (effect.type === 'tooltip') {
        clearTimeout(tooltipTimer.current)
        const text = (effect.payload?.text as string) ?? ''
        setTooltipText(text)
        tooltipTimer.current = setTimeout(() => setTooltipText(null), TOOLTIP_TIMEOUT)
      }
    }

    const unsub = registry.subscribeEffects(targetId, handleEffect)
    return () => {
      unsub()
      clearTimeout(highlightTimer.current)
      clearTimeout(tooltipTimer.current)
    }
  }, [registry, targetId])

  return { isHighlighted, tooltipText, clearEffects }
}
