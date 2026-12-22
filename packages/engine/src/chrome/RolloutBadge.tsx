import { useDeckTheme } from '../engine/DeckContext'
import { glowShadow, type Theme } from '../theme/tokens'
import type { RolloutStatus } from '../types'
import { tint } from './tint'

interface BadgeStyle {
  color: string
  filled: boolean
}

function styleFor(status: string, theme: Theme): BadgeStyle {
  const known: Record<string, BadgeStyle> = {
    GA: { color: theme.colors.success, filled: true },
    'DEV ONLY': { color: theme.colors.highlight, filled: true },
    'NOT ROLLED OUT': { color: theme.colors.primary, filled: false },
    'COMING SOON': { color: theme.colors.secondary, filled: false },
    'IN FLIGHT': { color: theme.colors.highlight, filled: false },
  }
  return known[status] ?? { color: theme.colors.primary, filled: false }
}

interface RolloutBadgeProps {
  status: RolloutStatus | (string & {})
  /** Override the built-in color for statuses outside the known vocabulary */
  color?: string | undefined
  filled?: boolean | undefined
}

/** Status stamp, top-right of the canvas. */
export function RolloutBadge({ status, color, filled }: RolloutBadgeProps) {
  const theme = useDeckTheme()
  const base = styleFor(status, theme)
  const badgeColor = color ?? base.color
  return (
    <div
      className="prezzer-rollout-badge"
      data-filled={filled ?? base.filled}
      style={{ ...tint(badgeColor), boxShadow: glowShadow(badgeColor, theme.style.glow * 0.6) }}
    >
      {status}
    </div>
  )
}
