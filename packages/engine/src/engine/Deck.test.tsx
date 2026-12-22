import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useImperativeHandle, useRef, useState } from 'react'
import { themes } from '../theme/index'
import type { SlideDef } from '../types'
import type { DeckWidgetHandle } from '../widgets/registry'
import { useWidgetRegistration } from '../widgets/registry'
import { Beat } from './Beat'
import { Deck } from './Deck'
import { useDenyMode } from './DeckContext'

afterEach(() => {
  cleanup()
  window.location.hash = ''
})

function ImperativeWidget() {
  const ref = useWidgetRegistration()
  const startedRef = useRef(false)
  const [started, setStarted] = useState(false)

  useImperativeHandle(
    ref,
    (): DeckWidgetHandle => ({
      start: () => {
        startedRef.current = true
        setStarted(true)
      },
      isStarted: () => startedRef.current,
    })
  )

  return <p>{started ? 'widget started' : 'widget idle'}</p>
}

function DenyState() {
  const denied = useDenyMode()
  return <p>{denied ? 'denied' : 'allowed'}</p>
}

function InteractiveDemo() {
  const denied = useDenyMode()
  return (
    <div>
      <p>{denied ? 'denied' : 'allowed'}</p>
      <div data-prezzer-interactive>
        <span>demo surface</span>
      </div>
    </div>
  )
}

function BeatState() {
  return (
    <Beat at={1}>
      <button type="button">revealed action</button>
    </Beat>
  )
}

function UnreachableAtTwo() {
  return (
    <Beat at={2}>
      <p>unreachable at two</p>
    </Beat>
  )
}

function UnreachableAtThree() {
  return (
    <Beat at={3}>
      <p>unreachable at three</p>
    </Beat>
  )
}

function EmptySlide() {
  return <p>next slide</p>
}

function deckWith(component: SlideDef['component'], beats = 1): SlideDef[] {
  return [
    { id: 'S1', title: 'first', component, beats },
    { id: 'S2', title: 'second', component: EmptySlide },
  ]
}

describe('Deck', () => {
  test('lets an imperative widget claim the first advance', async () => {
    render(<Deck slides={deckWith(ImperativeWidget)} showProgressRail={false} />)

    expect(screen.getByText('widget idle')).toBeTruthy()
    fireEvent.keyDown(window, { key: ' ' })
    expect(screen.getByText('widget started')).toBeTruthy()
    expect(window.location.hash).toBe('#1')

    fireEvent.keyDown(window, { key: ' ' })
    await waitFor(() => expect(window.location.hash).toBe('#2'))
  })

  test('leaves browser and app shortcuts alone', () => {
    render(<Deck slides={deckWith(DenyState)} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: 'd', metaKey: true })
    expect(screen.getByText('allowed')).toBeTruthy()

    fireEvent.keyDown(window, { key: 'd' })
    expect(screen.getByText('denied')).toBeTruthy()
  })

  test('keeps hands off surfaces marked data-prezzer-interactive', () => {
    render(<Deck slides={deckWith(InteractiveDemo)} showProgressRail={false} />)

    fireEvent.keyDown(screen.getByText('demo surface'), { key: 'd' })
    expect(screen.getByText('allowed')).toBeTruthy()

    fireEvent.keyDown(window, { key: 'd' })
    expect(screen.getByText('denied')).toBeTruthy()
  })

  test('keeps unrevealed beats out of the accessibility tree', () => {
    render(<Deck slides={deckWith(BeatState, 2)} showProgressRail={false} />)

    const action = screen.getByRole('button', { hidden: true, name: 'revealed action' })
    expect(action.closest('[inert]')).toBeTruthy()

    fireEvent.keyDown(window, { key: ' ' })
    expect(action.closest('[inert]')).toBeNull()
  })

  test('a leaving slide keeps the beat it left on', () => {
    render(<Deck slides={deckWith(BeatState, 2)} showProgressRail={false} />)
    fireEvent.keyDown(window, { key: ' ' })
    fireEvent.keyDown(window, { key: ' ' })

    // Mid-exit, the deck is already on slide two; the first slide's reveal
    // must not collapse back to its first beat on the way out.
    expect(window.location.hash).toBe('#2')
    // Motion marks the whole leaving slide inert, so look for a hidden beat
    // inside it rather than any inert ancestor.
    const action = screen.getByRole('button', { hidden: true, name: 'revealed action' })
    const leaving = action.closest('section')
    expect(leaving?.getAttribute('aria-label')).toBe('first')
    expect(leaving?.querySelectorAll('[inert]').length).toBe(0)
  })

  test('renders an actionable empty state', () => {
    render(<Deck slides={[]} />)
    expect(screen.getByText('add your first slide to begin')).toBeTruthy()
  })

  // Compares booleans on purpose: handing a mounted element to a failing
  // expect() makes bun format the whole happy-dom graph, which costs about
  // three seconds per waitFor poll.
  const dialogIsOpen = (label?: string) =>
    [...document.querySelectorAll('[role="dialog"]')].some(
      (dialog) =>
        label === undefined ||
        document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.textContent === label
    )

  test('opens the shortcut help overlay on ? and closes it on escape', async () => {
    render(<Deck slides={deckWith(EmptySlide)} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: '?' })
    expect(screen.getByRole('dialog', { name: 'keyboard' })).toBeTruthy()

    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(dialogIsOpen()).toBe(false))
  })

  test('keeps grid and help mutually exclusive', async () => {
    render(<Deck slides={deckWith(EmptySlide)} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: '?' })
    expect(screen.getByRole('dialog', { name: 'keyboard' })).toBeTruthy()

    fireEvent.keyDown(window, { key: 'g' })
    await waitFor(() => expect(dialogIsOpen('keyboard')).toBe(false))
    expect(screen.getByRole('dialog', { name: 'Slide overview' })).toBeTruthy()
  })

  test('warns in dev when a Beat sits past the declared beat count', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      render(<Deck slides={deckWith(UnreachableAtThree, 2)} showProgressRail={false} />)
      const beatWarnings = warn.mock.calls.filter((call) =>
        String(call[0]).includes('can never reveal')
      )
      expect(beatWarnings.length).toBe(1)
      expect(String(beatWarnings[0]?.[0])).toContain('beats: 4')
    } finally {
      warn.mockRestore()
    }
  })

  test('swallows deck keys while a modal is open', async () => {
    render(<Deck slides={deckWith(EmptySlide)} showProgressRail={false} />)
    await waitFor(() => expect(window.location.hash).toBe('#1'))

    fireEvent.keyDown(window, { key: 'g' })
    expect(screen.getByRole('dialog', { name: 'Slide overview' })).toBeTruthy()

    fireEvent.keyDown(window, { key: ' ' })
    fireEvent.keyDown(window, { key: 'End' })
    expect(window.location.hash).toBe('#1')
    expect(screen.getByRole('dialog', { name: 'Slide overview' })).toBeTruthy()

    fireEvent.keyDown(window, { key: '?' })
    await waitFor(() => expect(dialogIsOpen('keyboard')).toBe(true))

    fireEvent.keyDown(window, { key: 'n' })
    expect(document.querySelector('.prezzer-speaker-notes')).toBeNull()
  })

  test('grid typeahead jumps to a typed slide number', async () => {
    render(<Deck slides={deckWith(EmptySlide)} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: 'g' })
    const grid = screen.getByRole('dialog', { name: 'Slide overview' })

    fireEvent.keyDown(grid, { key: '2' })
    fireEvent.keyDown(grid, { key: 'Enter' })

    await waitFor(() => expect(dialogIsOpen()).toBe(false))
    await waitFor(() => expect(screen.getByRole('region', { name: 'second' })).toBeTruthy(), {
      timeout: 4000,
    })
  })

  test('grid arrows move focus across slide cards', () => {
    render(<Deck slides={deckWith(EmptySlide)} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: 'g' })
    const grid = screen.getByRole('dialog', { name: 'Slide overview' })

    fireEvent.keyDown(grid, { key: 'ArrowRight' })
    const cards = screen.getAllByRole('button')
    expect(document.activeElement).toBe(cards[1] as HTMLElement)
  })

  test('grid arrows step a whole row, measured across cards', () => {
    // Four cards to a row. A caption sits inside its positioned card, so its
    // own offset is the same everywhere.
    const layout = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetTop')
    Object.defineProperty(HTMLElement.prototype, 'offsetTop', {
      configurable: true,
      get(this: HTMLElement) {
        if (!this.classList.contains('prezzer-grid-card')) return 180
        return Math.floor([...(this.parentElement?.children ?? [])].indexOf(this) / 4) * 240
      },
    })
    try {
      const slides = Array.from({ length: 12 }, (_, index) => ({
        id: `S${index + 1}`,
        title: `slide number ${index + 1}`,
        component: () => null,
      }))
      render(<Deck slides={slides} />)
      fireEvent.keyDown(window, { key: 'g' })
      const grid = screen.getByRole('dialog', { name: 'Slide overview' })
      const focused = () => document.activeElement?.textContent

      fireEvent.keyDown(grid, { key: 'ArrowDown' })
      expect(focused()).toContain('slide number 5')
      fireEvent.keyDown(grid, { key: 'ArrowDown' })
      expect(focused()).toContain('slide number 9')
      fireEvent.keyDown(grid, { key: 'ArrowUp' })
      expect(focused()).toContain('slide number 5')
    } finally {
      if (layout) Object.defineProperty(HTMLElement.prototype, 'offsetTop', layout)
    }
  })

  test('grid escape still works after focus moves to a card', async () => {
    render(<Deck slides={deckWith(EmptySlide)} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: 'g' })
    const grid = screen.getByRole('dialog', { name: 'Slide overview' })

    fireEvent.keyDown(grid, { key: 'ArrowRight' })
    const focused = document.activeElement as HTMLElement
    fireEvent.keyDown(focused, { key: 'Escape' })

    await waitFor(() => expect(dialogIsOpen()).toBe(false))
  })

  test('grid leaves modified keystrokes to the browser', () => {
    render(<Deck slides={deckWith(EmptySlide)} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: 'g' })
    const grid = screen.getByRole('dialog', { name: 'Slide overview' })
    const dialogFocus = document.activeElement

    fireEvent.keyDown(grid, { key: 'ArrowRight', metaKey: true })
    expect(document.activeElement).toBe(dialogFocus as HTMLElement)
  })

  test('beat audit re-arms when a live deck replaces the slide', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const { rerender } = render(
        <Deck
          slides={[{ id: 'A', title: 'a', component: UnreachableAtTwo, beats: 1 }]}
          showProgressRail={false}
        />
      )
      rerender(
        <Deck
          slides={[{ id: 'B', title: 'b', component: UnreachableAtThree, beats: 1 }]}
          showProgressRail={false}
        />
      )
      await waitFor(() => {
        const beatWarnings = warn.mock.calls.filter((call) =>
          String(call[0]).includes('can never reveal')
        )
        expect(beatWarnings.length).toBe(2)
      })
    } finally {
      warn.mockRestore()
    }
  })

  test('mirrors position without growing browser history', async () => {
    render(<Deck slides={deckWith(BeatState, 2)} showProgressRail={false} />)
    await waitFor(() => expect(window.location.hash).toBe('#1'))
    const entries = history.length

    fireEvent.keyDown(window, { key: ' ' })
    await waitFor(() => expect(window.location.hash).toBe('#1.1'))
    fireEvent.keyDown(window, { key: ' ' })
    await waitFor(() => expect(window.location.hash).toBe('#2'))

    expect(history.length).toBe(entries)
  })

  test('preserves host history.state while mirroring the hash', async () => {
    history.replaceState({ hostRouter: 'kept' }, '', window.location.href)
    render(<Deck slides={deckWith(EmptySlide)} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: 'End' })
    await waitFor(() => expect(window.location.hash).toBe('#2'))
    expect((history.state as { hostRouter?: string })?.hostRouter).toBe('kept')
  })

  test('rewrites a hand-typed hash that clamps to the deck', async () => {
    render(<Deck slides={deckWith(EmptySlide)} showProgressRail={false} />)
    await waitFor(() => expect(window.location.hash).toBe('#1'))

    history.replaceState(null, '', '#9')
    window.dispatchEvent(new Event('hashchange'))

    await waitFor(() => expect(window.location.hash).toBe('#2'))
    await waitFor(() => expect(screen.getByRole('region', { name: 'second' })).toBeTruthy(), {
      timeout: 4000,
    })
  })

  test('leaves the URL alone when hashSync is off', async () => {
    render(<Deck slides={deckWith(EmptySlide)} hashSync={false} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: 'End' })
    await waitFor(() => expect(screen.getByRole('region', { name: 'second' })).toBeTruthy())
    expect(window.location.hash).toBe('')
  })

  test('clamps navigation when a live deck removes slides', async () => {
    const slides = deckWith(EmptySlide)
    const { rerender } = render(<Deck slides={slides} showProgressRail={false} />)

    fireEvent.keyDown(window, { key: 'End' })
    await waitFor(() => expect(window.location.hash).toBe('#2'))

    rerender(<Deck slides={slides.slice(0, 1)} showProgressRail={false} />)
    await waitFor(() => expect(window.location.hash).toBe('#1'))
    expect(screen.getByRole('region', { name: 'first' })).toBeTruthy()
  })

  test('b covers the screen, and the next step only uncovers it', async () => {
    const { container } = render(
      <Deck
        slides={[
          { id: 'S1', title: 'one', component: ImperativeWidget },
          { id: 'S2', title: 'two', component: () => null },
        ]}
      />
    )
    const covered = () => container.querySelector('.prezzer-blackout') !== null

    fireEvent.keyDown(window, { key: 'b' })
    expect(covered()).toBe(true)
    expect(screen.getByText('Screen covered')).toBeTruthy()

    fireEvent.keyDown(window, { key: ' ' })
    await waitFor(() => expect(covered()).toBe(false))
    expect(screen.getByText('widget idle')).toBeTruthy()
    expect(window.location.hash).toBe('#1')

    fireEvent.keyDown(window, { key: ' ' })
    expect(screen.getByText('widget started')).toBeTruthy()

    fireEvent.keyDown(window, { key: '.' })
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(covered()).toBe(false))
  })

  test('covering the screen closes the grid, and g cannot open one behind the cover', async () => {
    const { container } = render(
      <Deck slides={[{ id: 'S1', title: 'one', component: () => null }]} />
    )
    const covered = () => container.querySelector('.prezzer-blackout') !== null

    fireEvent.keyDown(window, { key: 'b' })
    fireEvent.keyDown(window, { key: 'g' })
    fireEvent.keyDown(window, { key: '?' })
    expect(screen.queryAllByRole('dialog')).toHaveLength(0)
    fireEvent.keyDown(window, { key: 'b' })
    await waitFor(() => expect(covered()).toBe(false))
    expect(screen.queryAllByRole('dialog')).toHaveLength(0)
  })

  test('a slide theme restyles the deck while it is on screen', async () => {
    const { container } = render(
      <Deck
        theme={themes.noir}
        slides={[
          { id: 'S1', title: 'one', component: () => null },
          { id: 'S2', title: 'two', theme: themes.signal, component: () => null },
        ]}
      />
    )
    const ground = () =>
      container
        .querySelector<HTMLElement>('.slide-viewport')
        ?.style.getPropertyValue('--prezzer-color-background')
    expect(ground()).toBe(themes.noir.colors.background)
    fireEvent.keyDown(window, { key: ' ' })
    await waitFor(() => expect(ground()).toBe(themes.signal.colors.background))
  })

  test('a slide that throws costs one slide, not the deck', async () => {
    const reported: unknown[] = []
    const report = spyOn(globalThis, 'reportError').mockImplementation((error) => {
      reported.push(error)
    })
    const log = spyOn(console, 'error').mockImplementation(() => {})
    try {
      render(
        <Deck
          slides={[
            {
              id: 'S1',
              title: 'broken',
              component: () => {
                throw new Error('no such chart')
              },
            },
            { id: 'S2', title: 'fine', component: () => <p>still here</p> },
          ]}
        />
      )
      expect(screen.getByText('no such chart')).toBeTruthy()
      expect(reported).toHaveLength(1)
      fireEvent.keyDown(window, { key: ' ' })
      expect(await screen.findByText('still here')).toBeTruthy()
    } finally {
      report.mockRestore()
      log.mockRestore()
    }
  })

  test('the rail and grid keep slides whose act was never declared', () => {
    const { container } = render(
      <Deck
        acts={[{ number: 1, title: 'opening' }]}
        slides={[1, 2, 3].map((act) => ({
          id: `S${act}`,
          title: `slide ${act}`,
          act,
          component: () => null,
        }))}
      />
    )
    expect(container.querySelectorAll('.prezzer-progress-step')).toHaveLength(3)
    fireEvent.keyDown(window, { key: 'g' })
    expect(screen.getByText('act 3')).toBeTruthy()
    expect(container.querySelectorAll('.prezzer-grid-card')).toHaveLength(3)
  })

  test('repeated speaker notes all show', () => {
    render(
      <Deck
        slides={[{ id: 'S1', title: 'one', notes: ['pause', 'pause'], component: () => null }]}
      />
    )
    fireEvent.keyDown(window, { key: 'n' })
    expect(screen.getAllByText('pause')).toHaveLength(2)
  })
})
