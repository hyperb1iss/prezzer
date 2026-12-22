import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { RolloutBadge } from '../chrome/RolloutBadge'
import { type Theme, themeToCssVars } from '../theme/tokens'
import type { ActDef, SlideDef } from '../types'
import { SlideWidgetProvider } from '../widgets/registry'
import { type DeckCanvas, defaultCanvas, StaticDeckProvider } from './DeckContext'
import { SlideBoundary } from './SlideBoundary'

export interface SlideFrameProps {
  slides: readonly SlideDef[]
  acts?: readonly ActDef[] | undefined
  theme: Theme
  canvas?: DeckCanvas | undefined
  index: number
  /** Defaults to the slide's last beat, fully revealed */
  beat?: number | undefined
  denyMode?: boolean | undefined
  /** Rendered width in pixels; the canvas width when omitted */
  width?: number | undefined
  /** Shown when the deck has no slide at `index` */
  fallback?: ReactNode | undefined
}

/**
 * One slide at a fixed position, as a still: no entrances, no navigation.
 * The grid, the presenter previews, and print pages are all this component
 * at different widths. Previews wrap it in `inert`; a printed page stays
 * readable so the PDF keeps its text.
 */
export function SlideFrame({
  slides,
  acts,
  theme: deckTheme,
  canvas = defaultCanvas,
  index,
  beat,
  denyMode,
  width = canvas.width,
  fallback,
}: SlideFrameProps) {
  const def = slides[index]
  const theme = def?.theme ?? deckTheme
  const scale = width / canvas.width
  const size = { width: `${width}px`, height: `${canvas.height * scale}px` }

  if (!def) {
    return (
      <div className="prezzer-slide-frame" style={size}>
        {fallback}
      </div>
    )
  }

  return (
    <div
      className="prezzer-slide-frame"
      style={{ ...themeToCssVars(theme), ...size, colorScheme: theme.style.scheme }}
    >
      <div
        className="slide-container prezzer-still"
        style={{
          width: `${canvas.width}px`,
          height: `${canvas.height}px`,
          transform: scale === 1 ? undefined : `scale(${scale})`,
        }}
      >
        <MotionConfig skipAnimations>
          <StaticDeckProvider
            slides={slides}
            acts={acts}
            theme={deckTheme}
            canvas={canvas}
            slideIndex={index}
            beat={beat ?? Math.max(1, def.beats ?? 1) - 1}
            denyMode={denyMode}
          >
            <SlideWidgetProvider>
              <SlideBoundary title={def.title}>
                <def.component />
              </SlideBoundary>
              {def.badge && <RolloutBadge status={def.badge} />}
            </SlideWidgetProvider>
          </StaticDeckProvider>
        </MotionConfig>
      </div>
    </div>
  )
}
