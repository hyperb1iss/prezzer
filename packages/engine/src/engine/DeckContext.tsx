import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { silkCircuit, type Theme, themeSeries } from '../theme/tokens'
import {
  type ActDef,
  type ResolvedActDef,
  type ResolvedSlideDef,
  resolveSlide,
  type SlideDef,
} from '../types'

interface NavState {
  slideIndex: number
  beat: number
  direction: number
}

/** Design size of a slide, in the pixels slide components are written in. */
export interface DeckCanvas {
  width: number
  height: number
}

export const defaultCanvas: DeckCanvas = { width: 1920, height: 1080 }

export interface DeckContextValue extends NavState {
  slides: readonly ResolvedSlideDef[]
  /** One entry per act in use, whether or not the deck declared it */
  acts: readonly ResolvedActDef[]
  /** The current slide's theme, falling back to the deck's */
  theme: Theme
  /** The theme the deck was given, before any per-slide override */
  deckTheme: Theme
  canvas: DeckCanvas
  totalSlides: number
  denyMode: boolean
  /** The screen is covered while the presenter talks */
  blackout: boolean
  autoplaySignal: number
  next: () => void
  prev: () => void
  nextSlide: () => void
  prevSlide: () => void
  goToSlide: (index: number) => void
  toggleDeny: () => void
  fireAutoplay: () => void
  toggleBlackout: () => void
}

const DeckContext = createContext<DeckContextValue | null>(null)

/**
 * Internal composition surface for engine shells that source their state
 * from somewhere other than DeckProvider (the presenter window, print
 * rendering). Deck authors use DeckProvider.
 */
export { DeckContext }

const noop = () => {}

export interface StaticDeckProviderProps {
  slides: readonly SlideDef[]
  acts?: readonly ActDef[] | undefined
  theme?: Theme | undefined
  canvas?: DeckCanvas | undefined
  slideIndex: number
  beat: number
  denyMode?: boolean | undefined
  children: ReactNode
}

/**
 * A frozen deck context: fixed position, inert actions. Backs previews and
 * print rendering, where slides must render at a position without owning
 * navigation.
 */
export function StaticDeckProvider({
  slides: defs,
  acts,
  theme: deckTheme = silkCircuit,
  canvas = defaultCanvas,
  slideIndex,
  beat,
  denyMode = false,
  children,
}: StaticDeckProviderProps) {
  const slides = useMemo(() => defs.map(resolveSlide), [defs])
  const theme = slides[slideIndex]?.theme ?? deckTheme
  const resolvedActs = useMemo(() => resolveActs(slides, acts, theme), [acts, slides, theme])
  const value = useMemo<DeckContextValue>(
    () => ({
      slideIndex,
      beat,
      direction: 0,
      slides,
      acts: resolvedActs,
      theme,
      deckTheme,
      canvas,
      totalSlides: slides.length,
      denyMode,
      blackout: false,
      autoplaySignal: 0,
      next: noop,
      prev: noop,
      nextSlide: noop,
      prevSlide: noop,
      goToSlide: noop,
      toggleDeny: noop,
      fireAutoplay: noop,
      toggleBlackout: noop,
    }),
    [slideIndex, beat, slides, resolvedActs, theme, deckTheme, canvas, denyMode]
  )
  return <DeckContext.Provider value={value}>{children}</DeckContext.Provider>
}

function parseHash(slides: readonly ResolvedSlideDef[]): NavState {
  if (typeof window === 'undefined' || slides.length === 0) {
    return { slideIndex: 0, beat: 0, direction: 0 }
  }
  const match = /^(\d+)(?:\.(\d+))?$/.exec(window.location.hash.slice(1))
  if (!match?.[1]) return { slideIndex: 0, beat: 0, direction: 0 }
  const slideIndex = Math.min(Math.max(Number.parseInt(match[1], 10) - 1, 0), slides.length - 1)
  const maxBeat = (slides[slideIndex]?.beats ?? 1) - 1
  const beat = match[2] ? Math.min(Number.parseInt(match[2], 10), maxBeat) : 0
  return { slideIndex, beat, direction: 0 }
}

function formatHash({ slideIndex, beat }: NavState): string {
  return beat > 0 ? `${slideIndex + 1}.${beat}` : `${slideIndex + 1}`
}

/**
 * Every act the slides use, in order. A deck may declare only some of them:
 * an undeclared act still gets an entry, so its slides never drop out of
 * the rail or the grid.
 */
export function resolveActs(
  slides: readonly ResolvedSlideDef[],
  acts: readonly ActDef[] | undefined,
  theme: Theme
): ResolvedActDef[] {
  const series = themeSeries(theme)
  const declared = new Map(acts?.map((act) => [act.number, act]))
  const numbers = new Set([...declared.keys(), ...slides.map((slide) => slide.act)])
  return [...numbers]
    .sort((a, b) => a - b)
    .map((number, index) => {
      const act = declared.get(number)
      return {
        number,
        title: act?.title ?? `act ${number}`,
        color: act?.color ?? series[index % series.length] ?? theme.colors.primary,
      }
    })
}

export interface DeckProviderProps {
  slides: readonly SlideDef[]
  /** Act labels/colors for the rail and grid; derived from slides when omitted */
  acts?: readonly ActDef[] | undefined
  theme?: Theme | undefined
  canvas?: DeckCanvas | undefined
  /** Mirror position into location.hash; disable when embedding the deck in a host page */
  hashSync?: boolean | undefined
  children: ReactNode
}

export function DeckProvider({
  slides: defs,
  acts,
  theme: deckTheme = silkCircuit,
  canvas = defaultCanvas,
  hashSync = true,
  children,
}: DeckProviderProps) {
  const slides = useMemo(() => defs.map(resolveSlide), [defs])

  const [nav, setNav] = useState<NavState>(() =>
    hashSync ? parseHash(slides) : { slideIndex: 0, beat: 0, direction: 0 }
  )
  const [denyMode, setDenyMode] = useState(false)
  const [blackout, setBlackout] = useState(false)
  const [autoplaySignal, setAutoplaySignal] = useState(0)

  const theme = slides[nav.slideIndex]?.theme ?? deckTheme
  const resolvedActs = useMemo(() => resolveActs(slides, acts, theme), [acts, slides, theme])

  // URL hash mirrors position so refresh resumes mid-deck. replaceState
  // keeps that without pushing a history entry per beat — the browser
  // Back button must leave the page, not unwind the whole talk.
  useEffect(() => {
    if (!hashSync || slides.length === 0) return
    const hash = formatHash(nav)
    if (window.location.hash.slice(1) !== hash) {
      // Carry history.state so a host page's router/scroll state survives.
      history.replaceState(history.state, '', `#${hash}`)
    }
  }, [nav, slides.length, hashSync])

  useEffect(() => {
    setNav((current) => {
      if (slides.length === 0) {
        return current.slideIndex === 0 && current.beat === 0
          ? current
          : { slideIndex: 0, beat: 0, direction: -1 }
      }

      const slideIndex = Math.min(current.slideIndex, slides.length - 1)
      const beat = Math.min(current.beat, (slides[slideIndex]?.beats ?? 1) - 1)
      return slideIndex === current.slideIndex && beat === current.beat
        ? current
        : { slideIndex, beat, direction: -1 }
    })
  }, [slides])

  useEffect(() => {
    if (!hashSync) return
    const handleHashChange = () => {
      const parsed = parseHash(slides)
      // A hand-typed hash that parses beyond the deck clamps; rewrite the
      // URL to the position actually shown so refresh stays truthful.
      const canonical = formatHash(parsed)
      if (window.location.hash.slice(1) !== canonical) {
        history.replaceState(history.state, '', `#${canonical}`)
      }
      setNav((prev) => {
        if (parsed.slideIndex === prev.slideIndex && parsed.beat === prev.beat) return prev
        return { ...parsed, direction: parsed.slideIndex >= prev.slideIndex ? 1 : -1 }
      })
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [slides, hashSync])

  // Deny-variant is a per-slide mode
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset keyed on slide change
  useEffect(() => {
    setDenyMode(false)
  }, [nav.slideIndex])

  // Stepping while the screen is covered only uncovers it: the presenter
  // comes back to the slide they left, not one the room never saw.
  const step = useCallback(
    (move: (current: NavState) => NavState) => {
      if (blackout) setBlackout(false)
      else setNav(move)
    },
    [blackout]
  )

  const next = useCallback(
    () =>
      step((current) => {
        const def = slides[current.slideIndex]
        if (def && current.beat < def.beats - 1) {
          return { ...current, beat: current.beat + 1, direction: 1 }
        }
        if (current.slideIndex < slides.length - 1) {
          return { slideIndex: current.slideIndex + 1, beat: 0, direction: 1 }
        }
        return current
      }),
    [slides, step]
  )

  const prev = useCallback(
    () =>
      step((current) => {
        if (current.beat > 0) {
          return { ...current, beat: current.beat - 1, direction: -1 }
        }
        if (current.slideIndex > 0) {
          const target = current.slideIndex - 1
          // Land on the previous slide fully revealed
          return { slideIndex: target, beat: (slides[target]?.beats ?? 1) - 1, direction: -1 }
        }
        return current
      }),
    [slides, step]
  )

  const goToSlide = useCallback(
    (index: number) => {
      if (slides.length === 0) return
      setBlackout(false)
      const clamped = Math.max(0, Math.min(index, slides.length - 1))
      setNav((current) => ({
        slideIndex: clamped,
        beat: 0,
        direction: clamped >= current.slideIndex ? 1 : -1,
      }))
    },
    [slides]
  )

  const nextSlide = useCallback(
    () =>
      step((current) =>
        current.slideIndex < slides.length - 1
          ? { slideIndex: current.slideIndex + 1, beat: 0, direction: 1 }
          : current
      ),
    [slides, step]
  )

  const prevSlide = useCallback(
    () =>
      step((current) =>
        current.slideIndex > 0
          ? { slideIndex: current.slideIndex - 1, beat: 0, direction: -1 }
          : current
      ),
    [step]
  )

  const toggleDeny = useCallback(() => setDenyMode((current) => !current), [])
  const fireAutoplay = useCallback(() => setAutoplaySignal((current) => current + 1), [])
  const toggleBlackout = useCallback(() => setBlackout((current) => !current), [])

  const value = useMemo<DeckContextValue>(
    () => ({
      ...nav,
      slides,
      acts: resolvedActs,
      theme,
      deckTheme,
      canvas,
      totalSlides: slides.length,
      denyMode,
      blackout,
      autoplaySignal,
      next,
      prev,
      nextSlide,
      prevSlide,
      goToSlide,
      toggleDeny,
      fireAutoplay,
      toggleBlackout,
    }),
    [
      nav,
      slides,
      resolvedActs,
      theme,
      deckTheme,
      canvas,
      denyMode,
      blackout,
      autoplaySignal,
      next,
      prev,
      nextSlide,
      prevSlide,
      goToSlide,
      toggleDeny,
      fireAutoplay,
      toggleBlackout,
    ]
  )

  return <DeckContext.Provider value={value}>{children}</DeckContext.Provider>
}

export function useDeck(): DeckContextValue {
  const context = useContext(DeckContext)
  if (!context) {
    throw new Error('useDeck must be used within a DeckProvider')
  }
  return context
}

/** Current in-slide beat (0-indexed) */
export function useBeat(): number {
  return useDeck().beat
}

/** Whether the `d` deny-variant is active on the current slide */
export function useDenyMode(): boolean {
  return useDeck().denyMode
}

/** The active theme: the current slide's own, or the deck's */
export function useDeckTheme(): Theme {
  return useDeck().theme
}
