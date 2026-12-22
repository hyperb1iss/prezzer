import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { GridOverview } from '../chrome/GridOverview'
import { ProgressRail } from '../chrome/ProgressRail'
import { RolloutBadge } from '../chrome/RolloutBadge'
import { ShortcutHelp } from '../chrome/ShortcutHelp'
import { SpeakerNotes } from '../chrome/SpeakerNotes'
import { useFullscreen } from '../hooks/useFullscreen'
import { useSlideScale } from '../hooks/useSlideScale'
import { useTouchNavigation } from '../hooks/useTouchNavigation'
import type { Theme } from '../theme/tokens'
import { themeToCssVars } from '../theme/tokens'
import type { ActDef, SlideDef } from '../types'
import { SlideWidgetProvider, useSlideWidgets } from '../widgets/registry'
import { BeatAudit } from './BeatAudit'
import { DeckContext, DeckProvider, useDeck } from './DeckContext'
import { PresenterView } from './PresenterView'
import { isPrintWindow, PrintView } from './PrintView'
import { isPresenterWindow, usePresenterAudience } from './presenterBridge'
import { SlideBoundary } from './SlideBoundary'
import { SlideContainer } from './SlideContainer'
import { useKeyboardShortcuts } from './useKeyboardShortcuts'

export interface DeckProps {
  slides: readonly SlideDef[]
  acts?: readonly ActDef[] | undefined
  theme?: Theme | undefined
  /** Mirror position into location.hash; disable when embedding the deck in a host page */
  hashSync?: boolean | undefined
  /** Design canvas dimensions; 16:9 projector default */
  designWidth?: number | undefined
  designHeight?: number | undefined
  /** Scale clamp for extreme viewports; defaults 0.2 and 2 */
  minScale?: number | undefined
  maxScale?: number | undefined
  /** Extra presenter chrome rendered outside the scaled canvas */
  extraChrome?: ReactNode | undefined
  showProgressRail?: boolean | undefined
  /** Scanlines appear only in themes that carry them; false turns them off everywhere */
  showScanlines?: boolean | undefined
  /** Live slide previews in the `g` overview; false lists titles only */
  gridPreviews?: boolean | undefined
}

function DeckShell({
  minScale,
  maxScale,
  extraChrome,
  showProgressRail,
  showScanlines,
  gridPreviews,
}: Required<Pick<DeckProps, 'showProgressRail' | 'showScanlines' | 'gridPreviews'>> &
  Pick<DeckProps, 'extraChrome' | 'minScale' | 'maxScale'>) {
  const deck = useDeck()
  const { slideIndex, direction, next, prev, slides, theme, canvas, blackout, toggleBlackout } =
    deck
  const { startNextWidget } = useSlideWidgets()
  // Grid and help are exclusive modals (one aria-modal surface at a time);
  // notes is a pinned panel a presenter keeps open across the whole talk.
  const [modal, setModal] = useState<'grid' | 'help' | null>(null)
  const [notesOpen, setNotesOpen] = useState(false)
  const { toggleFullscreen, exitFullscreen, isFullscreen } = useFullscreen()
  const { scale, width, height } = useSlideScale({
    designWidth: canvas.width,
    designHeight: canvas.height,
    minScale,
    maxScale,
  })

  // An open modal takes the deck keys, so one behind the cover would leave
  // the screen black with no key to uncover it.
  const toggleModal = useCallback(
    (which: 'grid' | 'help') => {
      if (!blackout) setModal((current) => (current === which ? null : which))
    },
    [blackout]
  )
  useEffect(() => {
    if (blackout) setModal(null)
  }, [blackout])

  const handleEscape = useCallback((): boolean => {
    if (blackout) {
      toggleBlackout()
      return true
    }
    if (modal) {
      setModal(null)
      return true
    }
    if (notesOpen) {
      setNotesOpen(false)
      return true
    }
    if (isFullscreen) {
      exitFullscreen()
      return true
    }
    return false
  }, [blackout, toggleBlackout, modal, notesOpen, isFullscreen, exitFullscreen])

  // While the screen is covered an advance only uncovers it, so no widget
  // may start behind the cover.
  const claimAdvance = useCallback(
    () => !blackout && startNextWidget(),
    [blackout, startNextWidget]
  )
  const advance = useCallback(() => {
    if (!claimAdvance()) next()
  }, [next, claimAdvance])

  const { openPresenter } = usePresenterAudience({ advance })

  useKeyboardShortcuts({
    onToggleFullscreen: toggleFullscreen,
    onToggleNotes: () => setNotesOpen((open) => !open),
    onToggleGrid: () => toggleModal('grid'),
    onToggleHelp: () => toggleModal('help'),
    onOpenPresenter: openPresenter,
    onEscape: handleEscape,
    modalOpen: modal !== null,
    onAdvanceIntercept: claimAdvance,
  })

  const overlayOpen = modal !== null || notesOpen

  // The overlays own the screen while open: a tap that closes the grid
  // must not also step the deck behind it.
  useTouchNavigation({
    onNext: advance,
    onPrev: prev,
    enabled: !overlayOpen,
  })

  const viewportStyle = { ...themeToCssVars(theme), colorScheme: theme.style.scheme }
  const slidesCarryThemes = slides.some((slide) => slide.theme !== undefined)

  const def = slides[slideIndex]
  if (!def) {
    return (
      <div className="slide-viewport prezzer-empty-deck" style={viewportStyle}>
        add your first slide to begin
      </div>
    )
  }
  const SlideComponent = def.component

  return (
    <div className="slide-viewport" style={viewportStyle}>
      <div
        className="slide-canvas-wrapper"
        aria-hidden={overlayOpen}
        inert={overlayOpen || undefined}
        style={{
          width: `${width * scale}px`,
          height: `${height * scale}px`,
        }}
      >
        <div
          className="slide-canvas"
          style={{
            width: `${width}px`,
            height: `${height}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {showScanlines && theme.style.scanlines > 0 && <div className="scanlines" />}

          <AnimatePresence mode="wait" custom={direction}>
            <SlideContainer
              key={slideIndex}
              direction={direction}
              title={def.title}
              transition={def.transition}
              theme={slidesCarryThemes ? theme : undefined}
            >
              {/* AnimatePresence renders a leaving slide from its last element,
                  so this snapshot keeps the beat it left on. Read live, the
                  exit would replay the slide's first beat on the way out. */}
              <DeckContext.Provider value={deck}>
                <BeatAudit key={def.id} id={def.id} beats={def.beats}>
                  <SlideBoundary title={def.title}>
                    <SlideComponent />
                  </SlideBoundary>
                </BeatAudit>
              </DeckContext.Provider>
            </SlideContainer>
          </AnimatePresence>

          {def.badge && <RolloutBadge status={def.badge} />}
          {showProgressRail && <ProgressRail />}
        </div>
      </div>

      <AnimatePresence>{notesOpen && <SpeakerNotes />}</AnimatePresence>
      {/* One AnimatePresence with mode="wait" so a modal swap finishes the
          old dialog's exit before the replacement mounts — two aria-modal
          surfaces must never coexist. */}
      <AnimatePresence mode="wait">
        {modal === 'grid' && (
          <GridOverview key="grid" previews={gridPreviews} onClose={() => setModal(null)} />
        )}
        {modal === 'help' && <ShortcutHelp key="help" onClose={() => setModal(null)} />}
      </AnimatePresence>

      <AnimatePresence>
        {blackout && (
          <motion.div
            className="prezzer-blackout"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
        )}
      </AnimatePresence>

      {/* Announces slide changes to screen readers; beats stay quiet. */}
      <div aria-live="polite" className="prezzer-sr-only">
        {blackout ? 'Screen covered' : `Slide ${slideIndex + 1} of ${slides.length}: ${def.title}`}
      </div>

      {extraChrome}
    </div>
  )
}

/**
 * Batteries-included deck shell: provider, scaled 16:9 canvas, keyboard and
 * touch nav, notes/grid overlays, badges, progress rail, blackout, and the
 * imperative widget registry. A deck is `<Deck slides={slides} acts={acts} />` plus its
 * slide components; compose DeckProvider and the pieces manually only when
 * the shell's layout doesn't fit.
 */
export function Deck({
  slides,
  acts,
  theme,
  hashSync,
  designWidth = 1920,
  designHeight = 1080,
  minScale,
  maxScale,
  extraChrome,
  showProgressRail = true,
  showScanlines = true,
  gridPreviews = true,
}: DeckProps) {
  const canvas = useMemo(
    () => ({ width: designWidth, height: designHeight }),
    [designWidth, designHeight]
  )
  // ?print renders every slide as one fully revealed page; PrintView's
  // module scope already skipped animations globally for this window.
  if (isPrintWindow()) {
    return <PrintView slides={slides} acts={acts} theme={theme} canvas={canvas} />
  }
  // The presenter window is this same artifact opened with ?presenter: it
  // renders the console instead of the shell and mirrors the deck window.
  if (isPresenterWindow()) {
    return <PresenterView slides={slides} acts={acts} theme={theme} canvas={canvas} />
  }
  return (
    <MotionConfig reducedMotion="user">
      <DeckProvider slides={slides} acts={acts} theme={theme} canvas={canvas} hashSync={hashSync}>
        <SlideWidgetProvider>
          <DeckShell
            minScale={minScale}
            maxScale={maxScale}
            extraChrome={extraChrome}
            showProgressRail={showProgressRail}
            showScanlines={showScanlines}
            gridPreviews={gridPreviews}
          />
        </SlideWidgetProvider>
      </DeckProvider>
    </MotionConfig>
  )
}
