/**
 * Draws every file in this directory: `bun docs/brand/generate.ts`.
 *
 * The z in prezzer is a stage. The top bar is the lighting rig, the diagonal
 * is a beam that widens as it falls, and the bottom bar is the floor. The
 * banner and the social card are the same z at full width, with the name
 * standing in the light.
 */
import { resolve } from 'node:path'
import * as themes from '../../packages/engine/src/theme/presets'
import { silkCircuit, type Theme } from '../../packages/engine/src/theme/tokens'
import outlines from './outlines.json'

type Point = readonly [x: number, y: number]

interface Palette {
  ground: string
  ink: string
  bar: string
  beam: string
  /** The z bars where the beam crosses them */
  litBar: string
}

const polygon = (points: readonly Point[], attributes: string) =>
  `<path ${attributes} d="M${points.map((point) => point.map((n) => +n.toFixed(1)).join(' ')).join('L')}Z"/>`

// Font units, on Clash Display's 1000-unit em. The z is drawn to its x-height.
const xHeight = 504
const z = { width: 548, bar: 130, lamp: 92, pool: 296, gap: 26, side: 15 }
const tracking = -22
// The upright of the p and the r, in the same units.
const stem = { left: 30, width: 188, tail: 170 }

/** One z with its top left corner at the origin. */
function drawZ(bar: string, beam: string): string {
  const { width, lamp, pool } = z
  const floor = xHeight - z.bar
  // The beam tucks under both bars, so no hairline shows where they meet.
  const tuck = 4
  const cone: Point[] = [
    [width - lamp, z.bar - tuck],
    [width, z.bar - tuck],
    [width, z.bar],
    [pool, floor],
    [pool, floor + tuck],
    [0, floor + tuck],
    [0, floor],
    [width - lamp, z.bar],
  ]
  const block = (top: number) =>
    polygon(
      [
        [0, top],
        [width, top],
        [width, top + z.bar],
        [0, top + z.bar],
      ],
      bar
    )
  return polygon(cone, beam) + block(0) + block(floor)
}

/** The name on its baseline. Its left edge is x = 0, and `r` is where the second letter starts. */
function drawWord(ink: string, bar: string, beam: string) {
  const { letters } = outlines
  let x = -stem.left
  let svg = ''
  const letter = (name: keyof typeof letters) => {
    svg += `<path ${ink} transform="translate(${x})" d="${letters[name].d}"/>`
    x += letters[name].width + tracking
  }
  for (const name of ['p', 'r', 'e'] as const) letter(name)
  x += z.side
  for (let index = 0; index < 2; index += 1) {
    svg += `<g transform="translate(${x} ${-xHeight})">${drawZ(bar, beam)}</g>`
    x += z.width + (index === 0 ? z.gap : z.side + tracking)
  }
  for (const name of ['e', 'r'] as const) letter(name)
  const r = letters.p.width + tracking
  return { svg, r, width: x - tracking - 12 }
}

const fill = (color: string) => `fill="${color}"`

const silk: Palette = {
  ground: silkCircuit.colors.scrim,
  ink: silkCircuit.colors.textPrimary,
  bar: silkCircuit.colors.primary,
  beam: silkCircuit.colors.secondary,
  litBar: themes.silkDawn.colors.primary,
}

function palette(theme: Theme): Palette {
  if (theme === silkCircuit) return silk
  const { background, textPrimary, primary, secondary } = theme.colors
  return { ground: background, ink: textPrimary, bar: primary, beam: secondary, litBar: background }
}

const svg = (width: number, height: number, label: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${body}</svg>\n`

function icon(): string {
  const scale = 0.64
  const x = (512 - z.width * scale) / 2
  const y = (512 - xHeight * scale) / 2
  return svg(
    512,
    512,
    'prezzer',
    `<rect width="512" height="512" rx="112" ${fill(silk.ground)}/>` +
      `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale})">${drawZ(fill(silk.bar), fill(silk.beam))}</g>`
  )
}

function wordmark({ ink, bar, beam }: Pick<Palette, 'ink' | 'bar' | 'beam'>): string {
  const word = drawWord(fill(ink), fill(bar), fill(beam))
  return svg(
    Math.ceil(word.width),
    700,
    'prezzer',
    `<g transform="translate(0 517)">${word.svg}</g>`
  )
}

interface Stage {
  width: number
  height: number
  /** Heights of the top and bottom bars */
  rig: number
  floor: number
  /** Left edge and width of the name */
  word: Point
  /** Width of the beam where it leaves the rig and where it lands */
  beam: Point
}

/** Where the lamp hangs on the rig, and where the middle of its beam lands. */
type Pose = readonly [lamp: number, landing: number]

function aim({ height, rig, floor }: Stage, [lamp, landing]: Pose): string {
  const lean = (Math.atan((landing - lamp) / (height - rig - floor)) * 180) / Math.PI
  return `transform:translateX(${lamp}px) skewX(${lean.toFixed(2)}deg)`
}

function drawStage(stage: Stage, pose: Pose, motion = ''): string {
  const { width, height, rig } = stage
  const floor = height - stage.floor
  const [lamp, pool] = stage.beam
  const cone = (attributes: string) =>
    polygon(
      [
        [-lamp / 2, rig],
        [lamp / 2, rig],
        [pool / 2, floor],
        [-pool / 2, floor],
      ],
      attributes
    )
  const [left, across] = stage.word
  const { r, width: natural } = drawWord('', '', '')
  const scale = across / natural
  const name = (ink: string, bar: string, beam: string) =>
    `<g transform="translate(${left} ${floor}) scale(${scale.toFixed(4)})">${drawWord(`class="${ink}"`, `class="${bar}"`, `class="${beam}"`).svg}</g>`
  // The tagline runs from the r to the end of the name.
  const text = ((natural - r) * scale) / outlines.tagline.width
  const { ground, ink, bar, beam, litBar } = silk
  const styles = [
    `.ground{fill:${ground}}.ink{fill:${ink}}.bar{fill:${bar}}.beam{fill:${beam}}.lit{fill:${litBar}}`,
    `.aim{transform-origin:0 ${rig}px;${aim(stage, pose)}}`,
    motion,
  ]
  return svg(
    width,
    height,
    'prezzer: cinematic presentations as code',
    [
      `<style>${styles.join('')}</style>`,
      `<clipPath id="light">${cone('class="aim"')}</clipPath>`,
      `<rect class="ground" width="${width}" height="${height}"/>`,
      cone('class="beam aim"'),
      name('ink', 'bar', 'beam'),
      `<g clip-path="url(#light)">${name('ground', 'lit', 'ground')}</g>`,
      `<rect class="bar" width="${width}" height="${rig}"/>`,
      `<rect class="bar" y="${floor}" width="${width}" height="${stage.floor}"/>`,
      `<rect class="ground" x="${left}" y="${floor}" width="${(stem.width * scale).toFixed(1)}" height="${(stem.tail * scale).toFixed(1)}"/>`,
      `<path class="ground" transform="translate(${(left + r * scale).toFixed(1)} ${(floor + stage.floor / 2 + 250 * text).toFixed(1)}) scale(${text.toFixed(4)})" d="${outlines.tagline.d}"/>`,
    ].join('')
  )
}

const card: Stage = {
  width: 1280,
  height: 640,
  rig: 92,
  floor: 152,
  word: [80, 1120],
  beam: [190, 880],
}

const banner: Stage = {
  width: 1600,
  height: 540,
  rig: 66,
  floor: 136,
  word: [130, 1340],
  beam: [150, 860],
}

/** One theme per beat, with the light in a new place each time. */
const beats: ReadonlyArray<readonly [Theme, Pose]> = [
  [silkCircuit, [1330, 800]],
  [themes.silkDawn, [300, 700]],
  [themes.blueprint, [1240, 1060]],
  [themes.signal, [760, 760]],
  [themes.phosphor, [1480, 620]],
  [themes.conservatory, [480, 1080]],
  [themes.riso, [1010, 520]],
  [themes.noir, [170, 860]],
]
const secondsPerBeat = 2.5

/** Holds each beat, then moves to the next between `from` and `to`, as shares of the beat. */
function keyframes(name: string, values: readonly string[], from: number, to: number): string {
  const share = 100 / values.length
  const stops = values.map((value, index) => {
    const at = (offset: number) => `${+((index + offset) * share).toFixed(2)}%`
    return `${at(index === 0 ? 0 : to - 1)},${at(from)}{${value}}`
  })
  return `@keyframes ${name}{${stops.join('')}${+(100 - (1 - to) * share).toFixed(2)}%,100%{${values[0]}}}`
}

function animate(): string {
  const colors = beats.map(([theme]) => palette(theme))
  const roles = { ground: 'ground', ink: 'ink', bar: 'bar', beam: 'beam', lit: 'litBar' } as const
  const loop = `${beats.length * secondsPerBeat}s infinite`
  const rules = Object.entries(roles).map(
    ([name, role]) =>
      `${keyframes(
        name,
        colors.map((color) => `fill:${color[role]}`),
        0.86,
        0.93
      )}.${name}{animation:${name} ${loop}}`
  )
  rules.push(
    keyframes(
      'aim',
      beats.map(([, pose]) => aim(banner, pose)),
      0.8,
      1
    ),
    `.aim{animation:aim ${loop} cubic-bezier(.3,1.25,.4,1)}`,
    `.beam.aim{animation:beam ${loop},aim ${loop} cubic-bezier(.3,1.25,.4,1)}`
  )
  return `@media (prefers-reduced-motion:no-preference){${rules.join('')}}`
}

const opening = beats[0]?.[1] ?? [0, 0]
const dawn = palette(themes.silkDawn)
const files: Record<string, string> = {
  'icon.svg': icon(),
  'wordmark.svg': wordmark(silk),
  'wordmark-light.svg': wordmark(dawn),
  'banner.svg': drawStage(banner, opening, animate()),
  'banner-still.svg': drawStage(banner, opening),
  'card.svg': drawStage(card, [1090, 560]),
}
for (const [name, contents] of Object.entries(files)) {
  await Bun.write(resolve(import.meta.dir, name), contents)
  console.log(name, `${(contents.length / 1024).toFixed(1)} KB`)
}

// GitHub, npm, and link previews want bitmaps of two of them.
const engine = resolve(import.meta.dir, '../../packages/engine')
const { chromium } = await import(Bun.resolveSync('playwright-core', engine))
const browser = await chromium.launch()
for (const [source, name, width, height, scale] of [
  ['card.svg', 'social-preview.png', card.width, card.height, 2],
  ['icon.svg', 'icon.png', 512, 512, 1],
] as const) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale })
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${files[source]}`)
  await page.screenshot({ path: resolve(import.meta.dir, name), omitBackground: true })
  console.log(name, `${width * scale}x${height * scale}`)
}
await browser.close()
