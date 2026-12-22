import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import type { Browser, Page } from 'playwright-core'
import { launchBrowser } from './deck'
import { type Film, prepareFilm, startFilm } from './film'

// Needs a launchable Chromium (bunx playwright-core install --only-shell
// chromium); without one these tests skip instead of failing.
async function canLaunch() {
  try {
    const browser = await launchBrowser()
    await browser.close()
    return true
  } catch {
    return false
  }
}
const ready = await canLaunch()
if (!ready && process.env.PREZZER_RENDER_TESTS === 'required') {
  throw new Error('film tests are required here but Chromium will not launch')
}

const epoch = new Date('2030-01-02T03:04:05Z')
type Probe = Window & Record<string, unknown>

describe.skipIf(!ready)('film runtime', () => {
  let browser: Browser
  beforeAll(async () => {
    browser = await launchBrowser()
  })
  afterAll(async () => {
    await browser?.close()
  })

  async function open(): Promise<{ page: Page; film: Film }> {
    const context = await browser.newContext({ viewport: { width: 320, height: 180 } })
    await prepareFilm(context, { time: epoch })
    const page = await context.newPage()
    await page.goto('data:text/html,<body></body>')
    return { page, film: await startFilm(page) }
  }

  test('keeps the timer nesting clamp across awaited zero-delay sleeps', async () => {
    const { page, film } = await open()
    await page.evaluate(() => {
      const probe = window as unknown as Probe
      probe.hops = 0
      void (async () => {
        for (;;) {
          await new Promise((resolve) => setTimeout(resolve, 0))
          probe.hops = Number(probe.hops) + 1
        }
      })()
    })
    // Without the clamp this loop never lets film time move and the step throws.
    await film.advance(100, false)
    const hops = await page.evaluate(() => Number((window as unknown as Probe).hops))
    // Five nested zero-delay hops run at once, then each waits the 4 ms clamp.
    expect(hops).toBeGreaterThanOrEqual(5 + 100 / 4 - 2)
    expect(hops).toBeLessThanOrEqual(5 + 100 / 4 + 2)
    await page.context().close()
  })

  test('runs reversed and re-rated animations on film time, not the wall clock', async () => {
    const { page, film } = await open()
    await page.evaluate(() => {
      const element = document.body.appendChild(document.createElement('div'))
      ;(window as unknown as Probe).fade = element.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 1000,
        fill: 'both',
      })
    })
    const time = () =>
      page.evaluate(() => Number(((window as unknown as Probe).fade as Animation).currentTime))
    await film.advance(400, false)
    expect(await time()).toBe(400)
    // Natively paused, but running on film time, and it says so.
    const state = () =>
      page.evaluate(() => ((window as unknown as Probe).fade as Animation).playState)
    expect(await state()).toBe('running')
    await page.evaluate(() => ((window as unknown as Probe).fade as Animation).pause())
    expect(await state()).toBe('paused')
    await film.advance(100, false)
    expect(await time()).toBe(400)
    await page.evaluate(() => ((window as unknown as Probe).fade as Animation).play())
    expect(await state()).toBe('running')

    await page.evaluate(() => ((window as unknown as Probe).fade as Animation).reverse())
    // Real time passing between frames must not move the animation.
    await Bun.sleep(150)
    await film.advance(100, false)
    expect(await time()).toBe(300)

    await page.evaluate(() =>
      ((window as unknown as Probe).fade as Animation).updatePlaybackRate(-2)
    )
    await Bun.sleep(150)
    await film.advance(100, false)
    expect(await time()).toBe(100)
    await page.context().close()
  })

  test('films an animation that starts by setting a start time in the future', async () => {
    const { page, film } = await open()
    // Motion composes transforms this way: an idle Animation, set in motion
    // by its startTime, never by animate() or play().
    await page.evaluate(() => {
      const element = document.body.appendChild(document.createElement('div'))
      const slide = new Animation(
        new KeyframeEffect(element, [{ opacity: 0 }, { opacity: 1 }], {
          duration: 200,
          fill: 'both',
        })
      )
      slide.startTime = Number(document.timeline.currentTime) + 100
      ;(window as unknown as Probe).slide = slide
    })
    const read = () =>
      page.evaluate(() => {
        const slide = (window as unknown as Probe).slide as Animation
        return { time: Number(slide.currentTime), start: slide.startTime, state: slide.playState }
      })
    await Bun.sleep(150)
    expect((await film.advance(50, true)).running).toBe(1)
    expect(await read()).toEqual({ time: -50, start: 100, state: 'running' })
    await Bun.sleep(150)
    expect((await film.advance(150, true)).running).toBe(1)
    expect(await read()).toEqual({ time: 100, start: 100, state: 'running' })
    await Bun.sleep(150)
    expect((await film.advance(150, true)).running).toBe(0)
    await page.context().close()
  })

  test('leaves embedded pages on real time', async () => {
    const { page, film } = await open()
    await page.evaluate(async () => {
      const frame = document.createElement('iframe')
      frame.srcdoc = '<script>setTimeout(() => { document.title = "ran" }, 10)</script>'
      const loaded = new Promise((resolve) => frame.addEventListener('load', resolve))
      document.body.append(frame)
      await loaded
    })
    await film.advance(0, false)
    // Polled from here, because polling inside the page would run on film time.
    const title = () =>
      page.evaluate(() => document.querySelector('iframe')?.contentDocument?.title ?? '')
    for (let attempt = 0; attempt < 40 && (await title()) === ''; attempt += 1) await Bun.sleep(50)
    expect(await title()).toBe('ran')
    await page.context().close()
  })

  test('never waits on a lazy image that is hidden', async () => {
    const { page, film } = await open()
    await page.evaluate(() => {
      const image = new Image()
      image.loading = 'lazy'
      image.style.display = 'none'
      image.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')}`
      document.body.append(image)
    })
    const startedAt = performance.now()
    await film.advance(0, true)
    expect(performance.now() - startedAt).toBeLessThan(5000)
    await page.context().close()
  })

  test('honors a frame callback cancelled by an earlier one in the same frame', async () => {
    const { page, film } = await open()
    await page.evaluate(() => {
      const probe = window as unknown as Probe
      let second = 0
      requestAnimationFrame(() => cancelAnimationFrame(second))
      second = requestAnimationFrame(() => {
        probe.cancelledRan = true
      })
      requestAnimationFrame(() => {
        probe.lastRan = true
      })
    })
    await film.advance(16, false)
    const seen = await page.evaluate(() => {
      const probe = window as unknown as Probe
      return { cancelled: probe.cancelledRan ?? false, last: probe.lastRan ?? false }
    })
    expect(seen).toEqual({ cancelled: false, last: true })
    await page.context().close()
  })

  test('wraps the time of looping media and stops the rest at its end', async () => {
    const { page, film } = await open()
    // One second of 8 kHz silence as a WAV file.
    const wav = new DataView(new ArrayBuffer(44 + 8000))
    const text = (at: number, value: string) =>
      [...value].forEach((letter, index) => void wav.setUint8(at + index, letter.charCodeAt(0)))
    text(0, 'RIFF')
    wav.setUint32(4, 36 + 8000, true)
    text(8, 'WAVEfmt ')
    wav.setUint32(16, 16, true)
    wav.setUint16(20, 1, true)
    wav.setUint16(22, 1, true)
    wav.setUint32(24, 8000, true)
    wav.setUint32(28, 8000, true)
    wav.setUint16(32, 1, true)
    wav.setUint16(34, 8, true)
    text(36, 'data')
    wav.setUint32(40, 8000, true)
    new Uint8Array(wav.buffer, 44).fill(128)
    const source = `data:audio/wav;base64,${new Uint8Array(wav.buffer).toBase64()}`
    await page.evaluate(async (src) => {
      for (const id of ['looping', 'once']) {
        const audio = document.createElement('audio')
        audio.id = id
        audio.loop = id === 'looping'
        const ready = new Promise((resolve) => audio.addEventListener('loadedmetadata', resolve))
        audio.src = src
        document.body.append(audio)
        await ready
        await audio.play()
      }
    }, source)
    await film.advance(2250, false)
    const times = await page.evaluate(() =>
      [...document.querySelectorAll('audio')].map((audio) => audio.currentTime)
    )
    expect(times[0]).toBeCloseTo(0.25)
    expect(times[1]).toBeCloseTo(1)
    await page.context().close()
  })

  test('serves film time through Date, including Date subclasses', async () => {
    const { page, film } = await open()
    await film.advance(250, false)
    const seen = await page.evaluate(() => {
      class Stamp extends Date {}
      const stamp = new Stamp()
      return {
        subclass: stamp instanceof Stamp,
        date: stamp instanceof Date,
        stamp: stamp.getTime(),
        now: Date.now(),
        parsed: new Date('2001-02-03T04:05:06Z').getTime(),
        called: typeof Date(),
      }
    })
    expect(seen).toEqual({
      subclass: true,
      date: true,
      stamp: epoch.getTime() + 250,
      now: epoch.getTime() + 250,
      parsed: Date.UTC(2001, 1, 3, 4, 5, 6),
      called: 'string',
    })
    await page.context().close()
  })
})
