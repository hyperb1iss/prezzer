import { useDeckTheme } from '../engine/DeckContext'
import { tint } from './tint'

interface CreedChipProps {
  label: string
  color?: string
}

/** Pill naming the design creed a slide argues for. */
export function CreedChip({ label, color }: CreedChipProps) {
  const theme = useDeckTheme()
  return (
    <span className="prezzer-creed-chip" style={tint(color ?? theme.colors.primary)}>
      {label}
    </span>
  )
}
