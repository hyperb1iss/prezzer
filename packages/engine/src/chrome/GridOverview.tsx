import { motion, useInView } from 'motion/react'
import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState } from 'react'
import { useDeck } from '../engine/DeckContext'
import { SlideFrame } from '../engine/SlideFrame'
import { useElementWidth } from '../hooks/useElementWidth'
import { tint } from './tint'

interface GridOverviewProps {
  onClose: () => void
  /** Render each slide live in its card; false lists titles only */
  previews?: boolean | undefined
}

/**
 * The slide itself, small. It mounts when its card scrolls near the screen,
 * so opening the grid on a long deck costs only the cards in view.
 */
function GridPreview({ index }: { index: number }) {
  const { slides, acts, deckTheme, canvas } = useDeck()
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const near = useInView(ref, { once: true, margin: '400px' })
  return (
    <div
      ref={ref}
      className="prezzer-grid-preview"
      aria-hidden="true"
      inert
      style={{ aspectRatio: `${canvas.width} / ${canvas.height}` }}
    >
      {near && (
        <SlideFrame
          slides={slides}
          acts={acts}
          theme={deckTheme}
          canvas={canvas}
          index={index}
          width={width}
        />
      )}
    </div>
  )
}

/** `g` overlay: every slide in the deck, as it looks fully revealed. */
export function GridOverview({ onClose, previews = true }: GridOverviewProps) {
  const { slideIndex, goToSlide, slides, acts } = useDeck()
  const dialogRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [typeahead, setTypeahead] = useState('')
  const typeaheadTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    const previous = document.activeElement
    dialogRef.current?.focus()
    return () => {
      clearTimeout(typeaheadTimer.current)
      // Hand focus back to wherever the presenter was before the overlay.
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [])

  const focusCard = (index: number) => {
    const clamped = Math.max(0, Math.min(index, slides.length - 1))
    cardRefs.current[clamped]?.focus()
  }

  // The grid is auto-fit CSS; the row length only exists in layout, so
  // count how many cards share the first card's top edge.
  const columnCount = () => {
    const cards = cardRefs.current.filter((card): card is HTMLButtonElement => card !== null)
    const first = cards[0]
    if (!first) return 1
    let count = 0
    for (const card of cards) {
      if (card.offsetTop !== first.offsetTop) break
      count += 1
    }
    return Math.max(1, count)
  }

  const focusedIndex = () => {
    const active = cardRefs.current.indexOf(document.activeElement as HTMLButtonElement | null)
    return active === -1 ? slideIndex : active
  }

  const jumpTo = (index: number) => {
    goToSlide(index)
    onClose()
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // Browser and app shortcuts stay ahead of the grid, same as the deck.
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return

    // Focus on a slide card puts the target inside the interactive-element
    // guard, so the deck's window listener never sees these; the grid owns
    // its own dismissal keys.
    if (event.key === 'Escape' || event.key === 'g' || event.key === 'G') {
      event.preventDefault()
      onClose()
      return
    }

    if (/^[0-9]$/.test(event.key)) {
      event.preventDefault()
      const buffer = `${typeahead}${event.key}`.slice(0, 3)
      setTypeahead(buffer)
      focusCard(Number.parseInt(buffer, 10) - 1)
      clearTimeout(typeaheadTimer.current)
      typeaheadTimer.current = setTimeout(() => setTypeahead(''), 1500)
      return
    }
    if (event.key === 'Enter' && typeahead) {
      event.preventDefault()
      const target = Number.parseInt(typeahead, 10) - 1
      setTypeahead('')
      clearTimeout(typeaheadTimer.current)
      if (target >= 0 && target < slides.length) jumpTo(target)
      return
    }

    const moves: Record<string, () => number> = {
      ArrowRight: () => focusedIndex() + 1,
      ArrowLeft: () => focusedIndex() - 1,
      ArrowDown: () => focusedIndex() + columnCount(),
      ArrowUp: () => focusedIndex() - columnCount(),
      Home: () => 0,
      End: () => slides.length - 1,
    }
    const move = moves[event.key]
    if (move) {
      event.preventDefault()
      focusCard(move())
    }
  }

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="prezzer-grid-title"
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="prezzer-overlay prezzer-grid-overview"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="prezzer-grid-panel">
        <h2 id="prezzer-grid-title" className="prezzer-sr-only">
          Slide overview
        </h2>
        <div className="prezzer-grid-legend">
          {acts.length > 1 &&
            acts.map((act) => (
              <span key={act.number} className="prezzer-grid-act" style={tint(act.color)}>
                {act.title}
              </span>
            ))}
          <span className="prezzer-grid-hint">
            {typeahead ? <b>slide {typeahead}</b> : 'arrows move, a number jumps, g or esc closes'}
          </span>
        </div>

        <div className="prezzer-grid-list">
          {slides.map((slide, index) => {
            const act = acts.find((candidate) => candidate.number === slide.act)
            return (
              <div
                key={slide.id}
                className="prezzer-grid-card"
                data-current={index === slideIndex}
                style={act && tint(act.color)}
              >
                {previews && <GridPreview index={index} />}
                <button
                  ref={(element) => {
                    cardRefs.current[index] = element
                  }}
                  type="button"
                  aria-current={index === slideIndex ? 'page' : undefined}
                  onClick={() => jumpTo(index)}
                  className="prezzer-grid-caption"
                >
                  <span className="prezzer-grid-number">{index + 1}</span>
                  <span className="prezzer-grid-title">{slide.title}</span>
                  <span className="prezzer-grid-meta">
                    {slide.deep && '▽ '}
                    {slide.beats > 1 && `${slide.beats} beats`}
                    {!previews && slide.badge && ` ${slide.badge}`}
                  </span>
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}
