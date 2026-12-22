/** One `@font-face` rule from a remote stylesheet, before its file is fetched. */
export interface FontFace {
  /** Every descriptor except `src` */
  descriptors: Map<string, string>
  /** `local()` entries, which stay ahead of the file as the author wrote them */
  locals: string[]
  /** The one file worth baking, or null when every source is local or already inline */
  source: { url: string; tail: string } | null
}

const descriptor =
  /([\w-]+)\s*:\s*((?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"[^"]*"|'[^']*'|[^;])*)/gi
const sourceEntry = /local\([^)]*\)|url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)([^,]*)/gi

export function parseFontFace(body: string): FontFace {
  const descriptors = new Map<string, string>()
  const locals: string[] = []
  const candidates: Array<{ url: string; tail: string; rank: number }> = []
  for (const [, name = '', value = ''] of body.matchAll(descriptor)) {
    if (name.toLowerCase() !== 'src') {
      descriptors.set(name.toLowerCase(), value.trim())
      continue
    }
    for (const match of value.matchAll(sourceEntry)) {
      const url = match[1] ?? match[2] ?? match[3]
      if (url === undefined) {
        locals.push(match[0])
        continue
      }
      const tail = (match[4] ?? '').trim()
      candidates.push({ url, tail, rank: rankSource(url, tail) })
    }
  }
  candidates.sort((a, b) => a.rank - b.rank)
  const best = candidates[0]
  return { descriptors, locals, source: best ? { url: best.url, tail: best.tail } : null }
}

/** Every browser that runs a deck reads woff2, the smallest; the rest are fallbacks. */
function rankSource(url: string, tail: string): number {
  const hint = `${tail} ${url.split(/[?#]/)[0]}`.toLowerCase()
  const order = ['woff2', 'woff', 'truetype', '.ttf', 'opentype', '.otf']
  const rank = order.findIndex((name) => hint.includes(name))
  return rank === -1 ? order.length : rank
}

export function printFontFace(face: FontFace, uri: string): string {
  const src = [...face.locals, `url("${uri}")${face.source?.tail ? ` ${face.source.tail}` : ''}`]
  const descriptors = [...face.descriptors].map(([name, value]) => `${name}:${value}`)
  return `@font-face{${[...descriptors, `src:${src.join(',')}`].join(';')}}`
}

const alwaysKept = [
  { first: 0x20, last: 0x7e },
  // Icon fonts draw from the private use area, named by CSS classes.
  { first: 0xe000, last: 0xf8ff },
]

/** Whether a face can draw any character in `used`. Faces that cover ASCII or icons always count. */
export function coversAny(unicodeRange: string | undefined, used: ReadonlySet<number>): boolean {
  if (!unicodeRange) return true
  const ranges = [...unicodeRange.matchAll(/u\+([\da-f?]+)(?:-([\da-f]+))?/gi)].map(
    ([, from = '', to]) => ({
      first: Number.parseInt(from.replaceAll('?', '0'), 16),
      last: Number.parseInt(to ?? from.replaceAll('?', 'f'), 16),
    })
  )
  if (ranges.length === 0) return true
  if (ranges.some((a) => alwaysKept.some((b) => a.first <= b.last && a.last >= b.first)))
    return true
  for (const point of used) {
    if (ranges.some(({ first, last }) => first <= point && point <= last)) return true
  }
  return false
}

const weightNames: Record<string, string> = { normal: '400', bold: '700' }

function weightRange(value: string | undefined): [number, number] | null {
  const parts = (value ?? 'normal').split(/\s+/).map((part) => Number(weightNames[part] ?? part))
  if (parts.length === 0 || parts.length > 2 || parts.some((part) => !Number.isFinite(part))) {
    return null
  }
  return [Math.min(...parts), Math.max(...parts)]
}

/**
 * Folds a face into an earlier one that differs only in weight and uses the
 * same file. A variable font arrives as one rule per requested weight, all
 * naming one file, and a data URI would otherwise be embedded for each.
 */
export function mergeWeights(kept: FontFace, repeat: FontFace): boolean {
  const others = (face: FontFace) =>
    JSON.stringify([
      [...face.descriptors].filter(([name]) => name !== 'font-weight').sort(),
      face.locals,
    ])
  const a = weightRange(kept.descriptors.get('font-weight'))
  const b = weightRange(repeat.descriptors.get('font-weight'))
  if (!a || !b || others(kept) !== others(repeat)) return false
  const [first, last] = [Math.min(a[0], b[0]), Math.max(a[1], b[1])]
  kept.descriptors.set('font-weight', first === last ? `${first}` : `${first} ${last}`)
  return true
}

/**
 * Non-ASCII characters the page could show, read from its text as written,
 * from script and HTML escapes, and from the other case of each letter.
 */
export function usedCharacters(texts: string[]): Set<number> {
  const used = new Set<number>()
  const add = (text: string) => {
    for (const form of [text, text.normalize('NFC'), text.toUpperCase(), text.toLowerCase()]) {
      for (const character of form) {
        const point = character.codePointAt(0) ?? 0
        if (point > 0x7f) used.add(point)
      }
    }
  }
  const units = /\\u\{([\da-f]+)\}|\\[ux]([\da-f]+)/gi
  for (const text of texts) {
    // The ASCII letter before a run may carry its combining accent.
    for (const [run] of text.matchAll(/[ -~]?[^\0-\x7f]+/g)) add(run)
    for (const [run, slashes = ''] of text.matchAll(
      /(\\+)(?:u[\da-f]{4}|u\{[\da-f]+\}|x[\da-f]{2})(?:\\u[\da-f]{4}|\\u\{[\da-f]+\}|\\x[\da-f]{2})*/gi
    )) {
      // An even run of backslashes is literal text, like a regex source.
      if (slashes.length % 2 === 0) continue
      add(
        run
          .slice(slashes.length - 1)
          .replace(units, (_, point?: string, unit?: string) =>
            point
              ? String.fromCodePoint(Math.min(Number.parseInt(point, 16), 0x10ffff))
              : String.fromCharCode(Number.parseInt(unit ?? '0', 16))
          )
      )
    }
    for (const [, decimal, hex] of text.matchAll(/&#(?:(\d{1,7})|x([\da-f]{1,6}));/gi)) {
      const point = decimal ? Number(decimal) : Number.parseInt(hex ?? '0', 16)
      if (point <= 0x10ffff) add(String.fromCodePoint(point))
    }
  }
  return used
}
