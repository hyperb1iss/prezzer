import { useDeckTheme } from '../engine/DeckContext'
import type { BackdropKind } from '../theme/tokens'
import { figures } from './figures'

export interface BackdropProps {
  /** Which figure to draw; the theme's own when omitted */
  kind?: BackdropKind | undefined
  /** Mirror the figure to the left when the type sits on the right */
  mirror?: boolean | undefined
  /** Fade it back when content sits on top */
  opacity?: number | undefined
}

/**
 * A full-canvas geometric figure in the theme's colors, for title and
 * section slides. Put it first inside a positioned slide; it draws behind
 * everything else and holds still for people who prefer reduced motion.
 */
export function Backdrop({ kind, mirror = false, opacity = 1 }: BackdropProps) {
  const theme = useDeckTheme()
  const Figure = figures[kind ?? theme.style.backdrop]
  return (
    <svg
      className="prezzer-backdrop"
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{ opacity, transform: mirror ? 'scaleX(-1)' : undefined }}
    >
      <Figure />
    </svg>
  )
}
