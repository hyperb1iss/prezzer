import { useMemo } from 'react'
import { useDeck } from '../engine/DeckContext'
import { tint } from './tint'

/** Widest a step gets; long decks share the rail's width instead. */
const stepWidth = 48

/**
 * The deck as one line of steps along the bottom edge, plus the slide
 * number bottom-right, the same one the grid and the URL use. Steps group by act in slide order, the current one
 * fills beat by beat, and the rail keeps its width however long the deck is.
 */
export function ProgressRail() {
  const { slideIndex, beat, denyMode, goToSlide, slides, acts } = useDeck()
  const current = slides[slideIndex]

  const runs = useMemo(() => {
    const grouped: { act: number; steps: { title: string; index: number }[] }[] = []
    for (const [index, { title, act }] of slides.entries()) {
      const last = grouped.at(-1)
      const step = { title, index }
      if (last?.act === act) last.steps.push(step)
      else grouped.push({ act, steps: [step] })
    }
    return grouped
  }, [slides])

  const fill = (index: number) => {
    if (index < slideIndex) return 1
    if (index > slideIndex || !current) return 0
    return (beat + 1) / current.beats
  }

  return (
    <>
      <nav
        aria-label="Slides"
        className="prezzer-progress"
        style={{ width: `${slides.length * stepWidth}px` }}
      >
        {runs.map(({ act, steps }) => (
          <div
            key={steps[0]?.index}
            className="prezzer-progress-act"
            style={{
              ...tint(acts.find(({ number }) => number === act)?.color ?? 'currentColor'),
              flexGrow: steps.length,
            }}
          >
            {steps.map(({ title, index }) => (
              <button
                key={index}
                type="button"
                aria-label={`Go to slide ${index + 1}: ${title}`}
                aria-current={index === slideIndex ? 'page' : undefined}
                title={title}
                onClick={() => goToSlide(index)}
                className="prezzer-progress-step"
              >
                <span className="prezzer-progress-bar">
                  <span style={{ transform: `scaleX(${fill(index)})` }} />
                </span>
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div className="prezzer-progress-readout">
        {denyMode && <span className="prezzer-deny-badge">deny</span>}
        {current && <span>{slideIndex + 1}</span>}
      </div>
    </>
  )
}
