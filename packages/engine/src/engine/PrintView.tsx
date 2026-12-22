import { MotionGlobalConfig } from 'motion/react'
import { silkCircuit, type Theme, themeToCssVars } from '../theme/tokens'
import type { ActDef, SlideDef } from '../types'
import { type DeckCanvas, defaultCanvas } from './DeckContext'
import { SlideFrame } from './SlideFrame'

export interface PrintViewProps {
  slides: readonly SlideDef[]
  acts?: readonly ActDef[] | undefined
  theme?: Theme | undefined
  canvas?: DeckCanvas | undefined
}

export function isPrintWindow(): boolean {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('print')
}

// Entrance animations must land at their targets on paper, and the flag has
// to be set before any motion component mounts, so it flips at module load
// for pages opened with ?print. SlideFrame already stills motion components;
// this also covers slides that call animate() themselves. Accepted residue:
// a host page that strips ?print via history.replaceState without reloading
// keeps animations skipped until reload.
if (isPrintWindow()) {
  MotionGlobalConfig.skipAnimations = true
}

/**
 * `?print` renders every slide fully revealed as one page each, sized to
 * the design canvas with an @page rule to match, so the browser's own print
 * dialog becomes the PDF exporter with no headless dependency. The deck's
 * scaled-transform canvas makes normal printing useless, which is why this
 * is a separate render rather than print CSS on the shell.
 */
export function PrintView({
  slides,
  acts,
  theme = silkCircuit,
  canvas = defaultCanvas,
}: PrintViewProps) {
  return (
    <div
      className="prezzer-print"
      style={{ ...themeToCssVars(theme), colorScheme: theme.style.scheme }}
    >
      <style>{`@page { size: ${canvas.width}px ${canvas.height}px; margin: 0; }`}</style>
      <p className="prezzer-print-hint" style={{ maxWidth: `${canvas.width}px` }}>
        print or save as PDF from the browser (⌘P or ctrl P). every slide is one page, fully
        revealed. drop <code>?print</code> from the URL to present.
      </p>
      {slides.map((def, index) => (
        <section key={def.id} className="prezzer-print-page" aria-label={def.title}>
          <SlideFrame slides={slides} acts={acts} theme={theme} canvas={canvas} index={index} />
        </section>
      ))}
    </div>
  )
}
