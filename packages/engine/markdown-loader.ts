import { highlight } from './src/code/highlight'
import type { TransitionType } from './src/motion/animations'
import type { BackdropKind } from './src/theme/tokens'

/**
 * Build-time parser for `.md` deck files. Runs under Bun (the dev server and
 * the bake) via the onLoad hook in bun-plugin.ts, never in the browser, so
 * Bun.markdown is available. The runtime half lives in src/markdown.
 *
 * Grammar (Slidev-flavored):
 *   - slides separate on lines containing only `---`
 *   - a slide may open with a frontmatter block of `key: value` lines closed
 *     by another `---`; a leading frontmatter block belongs to the first slide
 *   - `<!-- beat -->` on its own line splits a slide into beat chunks; the
 *     beat count derives from the markers, so it can never drift
 */

export interface MarkdownSlideData {
  id: string
  title: string
  act?: number
  beats: number
  transition?: TransitionType
  backdrop?: BackdropKind | true
  deep?: boolean
  badge?: string
  notes: string[]
  chunks: string[]
}

const transitionNames: readonly TransitionType[] = [
  'slide',
  'zoom',
  'portal',
  'glitch',
  'rise',
  'spiral',
  'morph',
  'split',
]

const backdropNames: Record<BackdropKind, true> = {
  orbit: true,
  fan: true,
  draft: true,
  blocks: true,
  raster: true,
  arches: true,
  overprint: true,
  aperture: true,
}

const beatMarkerLine = /^<!--\s*beat\s*-->\s*$/

/**
 * Whether `line` defines a link target, which renders as nothing. The parser
 * decides, because plenty of prose has the same shape: "[Q1]: up by 20%", or
 * a definition glued to the end of a paragraph.
 */
function definesLink(line: string, previous: string): boolean {
  if (!/^ {0,3}\[[^\]]+\]:\s*\S/.test(line)) return false
  return Bun.markdown.html(`${previous}\n${line}`) === Bun.markdown.html(previous)
}

/**
 * Follows code fences down a file; `inside(line)` is true for every line of
 * one, delimiters included. A fence closes only on a bare run of its own
 * character at least as long as the one that opened it, so a longer fence
 * can hold a shorter one.
 */
function trackFences() {
  let open = ''
  return {
    get open() {
      return open !== ''
    },
    inside(line: string): boolean {
      const [, run = '', info = ''] = /^\s*(`{3,}|~{3,})(.*)$/.exec(line) ?? []
      if (open) {
        if (run[0] === open[0] && run.length >= open.length && info.trim() === '') open = ''
        return true
      }
      // A backtick after the opening run makes it inline code.
      if (run === '' || (run[0] === '`' && info.includes('`'))) return false
      open = run
      return true
    },
  }
}

/** Frontmatter can only carry these; anything else is slide content. */
const knownMetaKeys = new Set([
  'id',
  'title',
  'act',
  'transition',
  'backdrop',
  'deep',
  'badge',
  'notes',
  'beats',
])

interface RawSlide {
  meta: string
  body: string
}

function splitSlides(source: string): RawSlide[] {
  const lines = source.replaceAll('\r\n', '\n').split('\n')
  const slides: RawSlide[] = []
  const fences = trackFences()
  let index = 0

  const isDivider = (line: string | undefined) => line?.trim() === '---'

  // A frontmatter block is consecutive lines of known `key: value` pairs,
  // `- item` entries, or blanks, closed by a divider. An unknown key means
  // the `---` was a plain slide separator and what follows is markdown;
  // otherwise a paragraph starting "warning: ..." would silently eat the
  // slide.
  const frontmatterAhead = (): boolean => {
    if (!/^[A-Za-z_][\w-]*:/.test(lines[index] ?? '')) return false
    for (let look = index; look < lines.length; look += 1) {
      const line = lines[look] ?? ''
      if (isDivider(line)) return true
      const key = /^([A-Za-z_][\w-]*):/.exec(line)?.[1]
      if (key !== undefined) {
        if (!knownMetaKeys.has(key)) return false
        continue
      }
      if (!/^(\s*-\s|\s*$)/.test(line)) return false
    }
    return false
  }

  const readBlockUntilDivider = (): string => {
    const start = index
    while (index < lines.length && !isDivider(lines[index])) index += 1
    const block = lines.slice(start, index).join('\n')
    index += 1
    return block
  }

  let meta = ''
  if (isDivider(lines[0])) {
    index = 1
    if (frontmatterAhead()) meta = readBlockUntilDivider()
    else index = 0
  }

  let body: string[] = []
  const flush = () => {
    slides.push({ meta, body: body.join('\n').trim() })
    meta = ''
    body = []
  }

  while (index < lines.length) {
    const line = lines[index] ?? ''
    // A divider inside a code fence is content, not a slide boundary.
    if (!fences.inside(line) && isDivider(line)) {
      flush()
      index += 1
      if (frontmatterAhead()) meta = readBlockUntilDivider()
      continue
    }
    body.push(line)
    index += 1
  }
  flush()
  if (fences.open) {
    console.warn(
      `[prezzer] slide ${slides.length}: a code fence never closes, so the rest of the file is inside it`
    )
  }

  return slides.filter((slide) => slide.meta !== '' || slide.body !== '')
}

/** Split a slide body into beat chunks, ignoring markers inside fences. */
function splitBeats(body: string): string[] {
  const chunks: string[] = []
  const references: string[] = []
  const fences = trackFences()
  let current: string[] = []
  for (const line of body.split('\n')) {
    const fenced = fences.inside(line)
    if (!fenced && beatMarkerLine.test(line.trim())) {
      chunks.push(current.join('\n'))
      current = []
      continue
    }
    if (!fenced && definesLink(line, current.at(-1) ?? '')) references.push(line)
    current.push(line)
  }
  chunks.push(current.join('\n'))
  // Chunks render one by one, so each needs the slide's link definitions.
  return chunks
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk !== '')
    .map((chunk) => {
      const own = new Set(chunk.split('\n'))
      const missing = references.filter((line) => !own.has(line))
      return missing.length > 0 ? `${chunk}\n\n${missing.join('\n')}` : chunk
    })
}

/** Quotes around a value are YAML syntax, not part of it. */
function unquote(value: string): string {
  if (/^"(?:\\.|[^"\\])*"$/.test(value)) return value.slice(1, -1).replace(/\\(["\\])/g, '$1')
  if (/^'(?:''|[^'])*'$/.test(value)) return value.slice(1, -1).replaceAll("''", "'")
  return value
}

function parseMeta(meta: string): Record<string, string | string[]> {
  const data: Record<string, string | string[]> = {}
  const lines = meta.split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(lines[index] ?? '')
    if (!match) continue
    const key = match[1] as string
    const value = (match[2] ?? '').trim()
    if (value === '') {
      const items: string[] = []
      while (index + 1 < lines.length && /^\s*-\s+/.test(lines[index + 1] ?? '')) {
        items.push(unquote((lines[index + 1] ?? '').replace(/^\s*-\s+/, '').trim()))
        index += 1
      }
      if (items.length > 0) data[key] = items
    } else {
      data[key] = unquote(value)
    }
  }
  return data
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }

const decodeEntities = (html: string) =>
  html.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => entities[name] ?? '')

/** Colors fenced code while the deck builds, in the markup `CodeBlock` renders. */
function highlightCode(html: string): string {
  return html.replace(
    /<pre><code(?: class="language-([^"]*)")?>([\s\S]*?)<\/code><\/pre>/g,
    (block, language: string | undefined, code: string) => {
      // A fence escapes everything, so tags or other entities mean the author
      // wrote this block as HTML and marked it up on purpose.
      if (/<|&(?!(?:amp|lt|gt|quot|#39);)/.test(code)) return block
      const lines = highlight(decodeEntities(code), language).map((tokens) => {
        const spans = tokens.map(
          ({ kind, text }) => `<span data-token="${kind}">${Bun.escapeHTML(text)}</span>`
        )
        return `<span class="prezzer-code-line">${spans.join('')}\n</span>`
      })
      return `<pre class="prezzer-code" style="--prezzer-code-lines:${lines.length}"><code>${lines.join('')}</code></pre>`
    }
  )
}

function firstHeading(body: string): string | undefined {
  const fences = trackFences()
  const heading = body
    .split('\n')
    .find((line) => !fences.inside(line) && /^ {0,3}#{1,3}\s+\S/.test(line))
  if (heading === undefined) return undefined
  // Rendered and then stripped, so the title reads as the slide shows it:
  // no emphasis marks or link targets, and snake_case left whole.
  return decodeEntities(Bun.markdown.html(heading).replace(/<[^>]*>/g, '')).trim()
}

/** Parse a whole `.md` deck file into serializable slide data. */
export function parseMarkdownDeck(source: string): MarkdownSlideData[] {
  return splitSlides(source).map((raw, position) => {
    const meta = parseMeta(raw.meta)
    const chunks = splitBeats(raw.body).map((chunk) => highlightCode(Bun.markdown.html(chunk)))
    if (chunks.length === 0) chunks.push('')

    const transition =
      typeof meta.transition === 'string' &&
      (transitionNames as readonly string[]).includes(meta.transition)
        ? (meta.transition as TransitionType)
        : undefined
    if (typeof meta.transition === 'string' && transition === undefined) {
      console.warn(
        `[prezzer] slide ${position + 1}: unknown transition "${meta.transition}", using the default`
      )
    }

    let backdrop: BackdropKind | true | undefined
    if (meta.backdrop === 'true') backdrop = true
    else if (typeof meta.backdrop === 'string' && Object.hasOwn(backdropNames, meta.backdrop)) {
      backdrop = meta.backdrop as BackdropKind
    } else if (meta.backdrop !== undefined && meta.backdrop !== 'false') {
      console.warn(
        `[prezzer] slide ${position + 1}: unknown backdrop "${meta.backdrop}", use true or one of ${Object.keys(backdropNames).join(', ')}`
      )
    }

    const notes =
      typeof meta.notes === 'string' ? [meta.notes] : Array.isArray(meta.notes) ? meta.notes : []

    let actNumber: number | undefined
    if (typeof meta.act === 'string') {
      const parsed = Number.parseInt(meta.act, 10)
      if (Number.isFinite(parsed)) actNumber = parsed
      else
        console.warn(`[prezzer] slide ${position + 1}: act "${meta.act}" is not a number, ignored`)
    }

    return {
      id: typeof meta.id === 'string' ? meta.id : `S${position + 1}`,
      title:
        typeof meta.title === 'string'
          ? meta.title
          : (firstHeading(raw.body) ?? `slide ${position + 1}`),
      ...(actNumber !== undefined ? { act: actNumber } : {}),
      // Beat count derives from the markers; a frontmatter `beats:` is
      // ignored because the chunks are the truth for a markdown slide.
      beats: chunks.length,
      ...(transition ? { transition } : {}),
      ...(backdrop ? { backdrop } : {}),
      ...(meta.deep === 'true' ? { deep: true } : {}),
      ...(typeof meta.badge === 'string' ? { badge: meta.badge } : {}),
      notes,
      chunks,
    }
  })
}
