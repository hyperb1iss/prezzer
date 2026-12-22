import type { CSSProperties } from 'react'

/** Hands a component's color to the stylesheet as `--prezzer-tint`. */
export function tint(color: string): CSSProperties {
  return { '--prezzer-tint': color } as CSSProperties
}
