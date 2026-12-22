import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useImperativeHandle, useRef, useState } from 'react'
import type { SlideDef } from '../types'
import type { DeckWidgetHandle } from '../widgets/registry'
import { useWidgetRegistration } from '../widgets/registry'
import { Deck } from './Deck'
import { useBeat, useDenyMode } from './DeckContext'
import { PresenterView } from './PresenterView'
import type { PresenterMessage } from './presenterBridge'

interface FakeWindow {
  closed: boolean
  posted: PresenterMessage[]
  postMessage: (message: unknown) => void
}

function fakeWindow(): FakeWindow {
  const posted: PresenterMessage[] = []
  return {
    closed: false,
    posted,
    postMessage: (message: unknown) => {
      posted.push(message as PresenterMessage)
    },
  }
}

function setOpener(opener: FakeWindow | null) {
  Object.defineProperty(window, 'opener', { value: opener, configurable: true })
}

/** Delivers a position from the audience window. */
function syncFrom(
  audience: FakeWindow,
  { slideIndex, beat, denyMode = false }: { slideIndex: number; beat: number; denyMode?: boolean }
) {
  window.dispatchEvent(
    new MessageEvent('message', {
      data: {
        prezzer: 'state',
        nav: { slideIndex, beat, direction: 1 },
        denyMode,
        blackout: false,
      } satisfies PresenterMessage,
      source: audience as never,
    })
  )
}

afterEach(() => {
  cleanup()
  setOpener(null)
  window.location.hash = ''
})

function NoteSlide() {
  return <p>slide body</p>
}

function Outcome() {
  return (
    <p>
      {useDenyMode() ? 'denied' : 'allowed'} at {useBeat()}
    </p>
  )
}

function Broken(): never {
  throw new Error('no such chart')
}

const slides: SlideDef[] = [
  { id: 'S1', title: 'opening', notes: ['say hello'], component: NoteSlide, beats: 2 },
  { id: 'S2', title: 'closing', component: NoteSlide },
]

describe('PresenterView', () => {
  test('introduces itself to the audience window and forwards keys as commands', () => {
    const audience = fakeWindow()
    setOpener(audience)
    render(<PresenterView slides={slides} />)

    expect(audience.posted[0]).toEqual({ prezzer: 'hello' })

    fireEvent.keyDown(window, { key: ' ' })
    expect(audience.posted).toContainEqual({ prezzer: 'command', action: 'next' })

    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(audience.posted).toContainEqual({ prezzer: 'command', action: 'prev' })

    fireEvent.keyDown(window, { key: 'd' })
    expect(audience.posted).toContainEqual({ prezzer: 'command', action: 'toggleDeny' })
  })

  test('applies state messages from the audience window', async () => {
    const audience = fakeWindow()
    setOpener(audience)
    render(<PresenterView slides={slides} />)

    expect(screen.getByText('○ waiting for the deck window')).toBeTruthy()

    window.dispatchEvent(
      new MessageEvent('message', {
        data: {
          prezzer: 'state',
          nav: { slideIndex: 1, beat: 0, direction: 1 },
          denyMode: false,
          blackout: false,
        } satisfies PresenterMessage,
        source: audience as never,
      })
    )

    await waitFor(() => expect(screen.getByText('● synced')).toBeTruthy())
    expect(screen.getByText('slide 2/2')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'closing' })).toBeTruthy()
  })

  test('ignores state from windows other than the opener', () => {
    const audience = fakeWindow()
    setOpener(audience)
    render(<PresenterView slides={slides} />)

    const impostor = fakeWindow()
    window.dispatchEvent(
      new MessageEvent('message', {
        data: {
          prezzer: 'state',
          nav: { slideIndex: 1, beat: 0, direction: 1 },
          denyMode: false,
          blackout: false,
        } satisfies PresenterMessage,
        source: impostor as never,
      })
    )

    expect(screen.getByText('○ waiting for the deck window')).toBeTruthy()
  })

  test('shows current notes and what the next advance brings', async () => {
    const audience = fakeWindow()
    setOpener(audience)
    render(<PresenterView slides={slides} />)

    expect(screen.getByText('say hello')).toBeTruthy()
    expect(screen.getByText('next: another beat')).toBeTruthy()

    window.dispatchEvent(
      new MessageEvent('message', {
        data: {
          prezzer: 'state',
          nav: { slideIndex: 0, beat: 1, direction: 1 },
          denyMode: false,
          blackout: false,
        } satisfies PresenterMessage,
        source: audience as never,
      })
    )
    await waitFor(() => expect(screen.getByText('next: closing')).toBeTruthy())
  })

  test('previews the next beat in deny mode while deny mode is on', async () => {
    const audience = fakeWindow()
    setOpener(audience)
    render(<PresenterView slides={[{ id: 'S1', title: 'one', beats: 3, component: Outcome }]} />)
    syncFrom(audience, { slideIndex: 0, beat: 0, denyMode: true })
    await waitFor(() => expect(screen.queryByText('denied at 0') !== null).toBe(true))
    expect(screen.queryAllByText('denied at 1')).toHaveLength(1)
  })

  test('a crashed slide leaves the previews of later slides alone', async () => {
    const report = spyOn(globalThis, 'reportError').mockImplementation(() => {})
    const log = spyOn(console, 'error').mockImplementation(() => {})
    try {
      const audience = fakeWindow()
      setOpener(audience)
      render(
        <PresenterView
          slides={[
            { id: 'S1', title: 'one', component: Broken },
            { id: 'S2', title: 'two', component: Broken },
            { id: 'S3', title: 'three', component: () => <p>third</p> },
            { id: 'S4', title: 'four', component: () => <p>fourth</p> },
          ]}
        />
      )
      expect(screen.getAllByText('no such chart')).toHaveLength(2)
      syncFrom(audience, { slideIndex: 2, beat: 0 })
      await waitFor(() => expect(screen.queryByText('third') !== null).toBe(true))
      expect(screen.queryAllByText('fourth')).toHaveLength(1)
      expect(screen.queryAllByText('no such chart')).toHaveLength(0)
    } finally {
      report.mockRestore()
      log.mockRestore()
    }
  })

  test('previews never play media', async () => {
    setOpener(fakeWindow())
    const { container } = render(
      <PresenterView
        slides={[
          {
            id: 'S1',
            title: 'one',
            // biome-ignore lint/a11y/useMediaCaption: nothing plays here
            component: () => <video autoPlay src="/clip.mp4" />,
          },
        ]}
      />
    )
    const video = container.querySelector('video') as HTMLVideoElement
    expect(video.muted).toBe(true)
    expect(video.autoplay).toBe(false)
    // A slide that starts it by script is stopped as well.
    let paused = 0
    video.pause = () => {
      paused += 1
    }
    video.dispatchEvent(new Event('play'))
    expect(paused).toBe(1)
  })
})

function RemoteWidget() {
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

describe('presenter audience', () => {
  test('answers a hello with state and applies commands from that window', async () => {
    render(<Deck slides={slides} showProgressRail={false} />)

    const presenter = fakeWindow()
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { prezzer: 'hello' } satisfies PresenterMessage,
        source: presenter as never,
      })
    )

    await waitFor(() => {
      const state = presenter.posted.find((message) => message.prezzer === 'state')
      expect(state).toBeTruthy()
    })

    window.dispatchEvent(
      new MessageEvent('message', {
        data: { prezzer: 'command', action: 'nextSlide' } satisfies PresenterMessage,
        source: presenter as never,
      })
    )
    await waitFor(() => expect(window.location.hash).toBe('#2'))

    const states = presenter.posted.filter(
      (message): message is Extract<PresenterMessage, { prezzer: 'state' }> =>
        message.prezzer === 'state'
    )
    expect(states.at(-1)?.nav.slideIndex).toBe(1)
  })

  test('remote advance starts a pending widget before the deck moves', async () => {
    render(
      <Deck
        slides={[
          { id: 'W1', title: 'widget slide', component: RemoteWidget, beats: 2 },
          { id: 'W2', title: 'after', component: NoteSlide },
        ]}
        showProgressRail={false}
      />
    )
    await waitFor(() => expect(window.location.hash).toBe('#1'))
    expect(screen.getByText('widget idle')).toBeTruthy()

    const presenter = fakeWindow()
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { prezzer: 'hello' } satisfies PresenterMessage,
        source: presenter as never,
      })
    )
    await waitFor(() => expect(presenter.posted.some((m) => m.prezzer === 'state')).toBe(true))

    window.dispatchEvent(
      new MessageEvent('message', {
        data: { prezzer: 'command', action: 'next' } satisfies PresenterMessage,
        source: presenter as never,
      })
    )

    await waitFor(() => expect(screen.getByText('widget started')).toBeTruthy())
    expect(window.location.hash).toBe('#1')
  })

  test('drops malformed commands without poisoning navigation', async () => {
    render(<Deck slides={slides} showProgressRail={false} />)
    await waitFor(() => expect(window.location.hash).toBe('#1'))

    const presenter = fakeWindow()
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { prezzer: 'hello' } satisfies PresenterMessage,
        source: presenter as never,
      })
    )
    await waitFor(() => expect(presenter.posted.some((m) => m.prezzer === 'state')).toBe(true))

    window.dispatchEvent(
      new MessageEvent('message', {
        data: { prezzer: 'command', action: 'goToSlide' } as never,
        source: presenter as never,
      })
    )
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { prezzer: 'command', action: 'detonate' } as never,
        source: presenter as never,
      })
    )

    expect(window.location.hash).toBe('#1')
    expect(screen.getByRole('region', { name: 'opening' })).toBeTruthy()
  })

  test('ignores commands from windows it never adopted', async () => {
    render(<Deck slides={slides} showProgressRail={false} />)
    await waitFor(() => expect(window.location.hash).toBe('#1'))

    const impostor = fakeWindow()
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { prezzer: 'command', action: 'nextSlide' } satisfies PresenterMessage,
        source: impostor as never,
      })
    )

    expect(window.location.hash).toBe('#1')
  })
})
