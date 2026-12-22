import { useEffect, useMemo, useState } from 'react'
import { useElementWidth } from '../hooks/useElementWidth'
import { silkCircuit, type Theme, themeToCssVars } from '../theme/tokens'
import { type ActDef, resolveSlide, type SlideDef } from '../types'
import {
  type DeckCanvas,
  DeckContext,
  type DeckContextValue,
  defaultCanvas,
  resolveActs,
} from './DeckContext'
import {
  isPresenterMessage,
  type PresenterMessage,
  type PresenterNavState,
} from './presenterBridge'
import { SlideFrame, type SlideFrameProps } from './SlideFrame'
import { useKeyboardShortcuts } from './useKeyboardShortcuts'

export interface PresenterViewProps {
  slides: readonly SlideDef[]
  acts?: readonly ActDef[] | undefined
  theme?: Theme | undefined
  canvas?: DeckCanvas | undefined
}

function Preview({ label, ...frame }: SlideFrameProps & { label: string }) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  return (
    <div className="prezzer-presenter-preview">
      <span className="prezzer-presenter-label">{label}</span>
      <div ref={ref} className="prezzer-presenter-frame" aria-hidden="true" inert>
        <SlideFrame {...frame} width={width} fallback="end of deck" />
      </div>
    </div>
  )
}

function formatElapsed(ms: number): string {
  const total = Math.floor(ms / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}

interface Timer {
  /** Time banked by earlier runs */
  elapsed: number
  /** When the current run began; null while stopped */
  since: number | null
}

/**
 * The talk clock. The console is usually open well before the talk, so it
 * waits for the deck to move off its first beat instead of counting from
 * whenever the window happened to open.
 */
function useTalkTimer(moved: boolean) {
  const [timer, setTimer] = useState<Timer>({ elapsed: 0, since: null })
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (moved) setTimer((current) => ({ ...current, since: current.since ?? Date.now() }))
  }, [moved])

  return {
    now,
    running: timer.since !== null,
    elapsed: timer.elapsed + (timer.since === null ? 0 : Math.max(0, now - timer.since)),
    toggle: () => {
      const at = Date.now()
      setNow(at)
      setTimer(({ elapsed, since }) =>
        since === null ? { elapsed, since: at } : { elapsed: elapsed + at - since, since: null }
      )
    },
    reset: () => {
      const at = Date.now()
      setNow(at)
      setTimer(({ since }) => ({ elapsed: 0, since: since === null ? null : at }))
    },
  }
}

/**
 * The second-window presenter console: the same artifact opened with
 * `?presenter` renders this instead of the deck shell. Navigation state
 * streams in from the audience window; every key a presenter presses is
 * forwarded there as a command, so both windows stay in lockstep with the
 * audience window owning the truth.
 */
export function PresenterView({
  slides: defs,
  acts,
  theme = silkCircuit,
  canvas = defaultCanvas,
}: PresenterViewProps) {
  const slides = useMemo(() => defs.map(resolveSlide), [defs])
  const [nav, setNav] = useState<PresenterNavState>({ slideIndex: 0, beat: 0, direction: 0 })
  const [denyMode, setDenyMode] = useState(false)
  const [blackout, setBlackout] = useState(false)
  const [connected, setConnected] = useState(false)
  const timer = useTalkTimer(nav.slideIndex > 0 || nav.beat > 0)

  const audience = typeof window !== 'undefined' ? window.opener : null

  // Introduce this window on a steady heartbeat, not just until first
  // sync: a reloaded audience window forgets its adopted presenter, and
  // the next hello re-adopts this one within two seconds.
  useEffect(() => {
    if (!audience) return
    const hello = () => {
      if (!audience.closed) audience.postMessage({ prezzer: 'hello' }, '*')
    }
    hello()
    const interval = setInterval(hello, 2000)
    return () => clearInterval(interval)
  }, [audience])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== audience || !isPresenterMessage(event.data)) return
      const message = event.data
      if (message.prezzer === 'state') {
        setNav(message.nav)
        setDenyMode(message.denyMode)
        setBlackout(message.blackout)
        setConnected(true)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [audience])

  const post = useMemo(() => {
    return (message: PresenterMessage) => {
      if (audience && !audience.closed) audience.postMessage(message, '*')
    }
  }, [audience])

  // A deck context whose actions dispatch to the audience window, so the
  // standard keyboard hook drives the remote deck unchanged.
  const value = useMemo<DeckContextValue>(
    () => ({
      ...nav,
      slides,
      acts: resolveActs(slides, acts, theme),
      theme,
      deckTheme: theme,
      canvas,
      totalSlides: slides.length,
      denyMode,
      blackout,
      autoplaySignal: 0,
      next: () => post({ prezzer: 'command', action: 'next' }),
      prev: () => post({ prezzer: 'command', action: 'prev' }),
      nextSlide: () => post({ prezzer: 'command', action: 'nextSlide' }),
      prevSlide: () => post({ prezzer: 'command', action: 'prevSlide' }),
      goToSlide: (index: number) => post({ prezzer: 'command', action: 'goToSlide', index }),
      toggleDeny: () => post({ prezzer: 'command', action: 'toggleDeny' }),
      fireAutoplay: () => post({ prezzer: 'command', action: 'fireAutoplay' }),
      toggleBlackout: () => post({ prezzer: 'command', action: 'toggleBlackout' }),
    }),
    [nav, slides, acts, theme, canvas, denyMode, blackout, post]
  )

  const current = slides[nav.slideIndex]
  const upcoming = slides[nav.slideIndex + 1]
  // With beats left on this slide, "next" is the next beat, not the next slide.
  const beatsLeft = current !== undefined && nav.beat < current.beats - 1
  const frame = { slides, acts, theme, canvas }

  return (
    <DeckContext.Provider value={value}>
      <PresenterKeys />
      <div
        className="prezzer-presenter"
        style={{ ...themeToCssVars(theme), colorScheme: theme.style.scheme }}
      >
        <header className="prezzer-presenter-header">
          <h1 className="prezzer-presenter-title">
            {current ? current.title : 'end of deck'}
            {current?.deep && ' ▽'}
          </h1>
          <span className="prezzer-presenter-position">
            {slides.length === 0 ? 'empty deck' : `slide ${nav.slideIndex + 1}/${slides.length}`}
            {current && current.beats > 1 && `, beat ${nav.beat + 1}/${current.beats}`}
          </span>
          {denyMode && <span className="prezzer-presenter-flag">deny</span>}
          {blackout && <span className="prezzer-presenter-flag">screen covered</span>}
          <span className="prezzer-presenter-connection" data-connected={connected}>
            {connected ? '● synced' : '○ waiting for the deck window'}
          </span>
        </header>

        <div className="prezzer-presenter-body">
          <div className="prezzer-presenter-stage">
            <Preview
              {...frame}
              label="on screen"
              index={nav.slideIndex}
              beat={nav.beat}
              denyMode={denyMode}
            />
            <div className="prezzer-presenter-clock">
              <span className="prezzer-presenter-elapsed" data-running={timer.running}>
                {formatElapsed(timer.elapsed)}
              </span>
              <TimerButton label={timer.running ? 'pause' : 'start'} onPress={timer.toggle} />
              <TimerButton label="reset" onPress={timer.reset} />
              <span className="prezzer-presenter-time">
                {new Date(timer.now).toLocaleTimeString()}
              </span>
            </div>
          </div>

          <aside className="prezzer-presenter-side">
            <Preview
              {...frame}
              label={
                beatsLeft
                  ? 'next: another beat'
                  : upcoming
                    ? `next: ${upcoming.title}`
                    : 'next: end of deck'
              }
              index={beatsLeft ? nav.slideIndex : nav.slideIndex + 1}
              beat={beatsLeft ? nav.beat + 1 : 0}
              denyMode={beatsLeft && denyMode}
            />
            <section className="prezzer-presenter-notes" aria-label="Speaker notes">
              <ul>
                {(current?.notes ?? []).map((note, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: notes are static text and may repeat
                  <li key={index}>{note}</li>
                ))}
                {current && current.notes.length === 0 && (
                  <li className="prezzer-presenter-notes-empty">no notes for this slide</li>
                )}
              </ul>
            </section>
          </aside>
        </div>

        <footer className="prezzer-presenter-footer">
          space advances the deck, arrows step, shift skips beats, b covers the screen, d toggles
          deny
        </footer>
      </div>
    </DeckContext.Provider>
  )
}

function TimerButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <button
      type="button"
      className="prezzer-presenter-button"
      aria-label={`${label} the timer`}
      onClick={(event) => {
        onPress()
        // Keep the spacebar with the deck, not the focused button.
        event.currentTarget.blur()
      }}
    >
      {label}
    </button>
  )
}

/** Forwards the standard deck keys as remote commands via the context. */
function PresenterKeys() {
  useKeyboardShortcuts({})
  return null
}
