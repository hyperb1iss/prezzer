import {
  coversAny,
  type FontFace,
  mergeWeights,
  parseFontFace,
  printFontFace,
  usedCharacters,
} from './font-face'

/** Font services choose formats by browser; this one gets woff2 and unicode-range subsets. */
const userAgent =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
const parallelRequests = 8
const importDepth = 5

interface Remote {
  /** Final URL after redirects, which relative references resolve against */
  url: string
  type: string
  bytes: Uint8Array
}

export interface RemoteFailure {
  url: string
  reason: string
}

export interface BakedStyles {
  html: string
  /** Fonts, images, and other files the stylesheets loaded, now inline */
  files: number
  bytes: number
  hosts: string[]
  /** Requests that failed; whatever they served stays a remote reference */
  failures: RemoteFailure[]
}

function createFetcher(timeout: number) {
  const cache = new Map<string, Promise<Remote | null>>()
  const failures: RemoteFailure[] = []
  const unreachable = new Set<string>()
  const waiting: Array<() => void> = []
  let active = 0

  const request = async (url: string): Promise<Remote | null> => {
    if (active >= parallelRequests) await new Promise<void>((resolve) => waiting.push(resolve))
    active += 1
    const { host } = new URL(url)
    try {
      // One host that never answers costs one timeout, not one per file.
      if (unreachable.has(host)) throw new Error(`${host} is not answering`)
      const response = await Bun.fetch(url, {
        headers: { 'user-agent': userAgent },
        signal: AbortSignal.timeout(timeout),
      }).catch((error: Error) => {
        unreachable.add(host)
        throw error
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const bytes = await response.bytes()
      let type = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? ''
      if (type === 'text/html') {
        // A sign-in or parking page answers 200 for every path. Google also
        // labels some fonts this way, and only binary files hold a NUL byte.
        if (!bytes.subarray(0, 512).includes(0)) throw new Error('it answered with a web page')
        type = ''
      }
      return { url: response.url || url, type, bytes }
    } catch (error) {
      const { name, message } = error as Error
      const reason =
        name === 'TimeoutError' ? `no answer in ${timeout / 1000}s` : message.split('. ')[0]
      failures.push({ url, reason: reason ?? name })
      return null
    } finally {
      active -= 1
      waiting.shift()?.()
    }
  }

  return {
    failures,
    fetched: cache,
    get(url: string) {
      const key = url.split('#')[0] as string
      const pending = cache.get(key) ?? request(key)
      cache.set(key, pending)
      return pending
    },
  }
}

type Fetcher = ReturnType<typeof createFetcher>

/** An absolute http(s) URL, or null for data URIs, fragments, and anything local. */
function remoteUrl(reference: string, base: string | null): string | null {
  if (reference === '' || reference.startsWith('#')) return null
  try {
    // `//host/x` has no scheme to inherit in a file opened from disk.
    const bare = base === null && reference.startsWith('//')
    const url = new URL(bare ? `https:${reference}` : reference, base ?? 'file:///')
    // The SVG and XHTML namespaces look like URLs and are never loaded.
    return /^https?:$/.test(url.protocol) && url.host !== 'www.w3.org' ? url.href : null
  } catch {
    return null
  }
}

function dataUri({ type, bytes }: Remote): string {
  // The header lands inside a stylesheet, so only a plain media type may pass.
  const safe = /^[\w.+-]+\/[\w.+-]+$/.test(type) ? type : 'application/octet-stream'
  return `data:${safe};base64,${bytes.toBase64()}`
}

const cssComment = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\*[\s\S]*?\*\//g
const cssUrl = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/gi
const fontFaceRule = /@font-face\s*\{([^{}]*)\}/gi

class StyleBaker {
  files = 0
  bytes = 0
  private readonly counted = new Set<string>()

  constructor(
    private readonly fetcher: Fetcher,
    private readonly used: ReadonlySet<number>
  ) {}

  /** A remote stylesheet with everything it loads inline, or null when it cannot be read whole. */
  async sheet(url: string, integrity: string | null = null, depth = 0): Promise<string | null> {
    if (depth > importDepth) return null
    const remote = await this.fetcher.get(url)
    if (!remote) return null
    // Browsers hold stylesheets from another origin to the same rule.
    if (remote.type !== 'text/css') {
      this.fetcher.failures.push({ url, reason: `it is ${remote.type || 'untyped'}, not text/css` })
      return null
    }
    if (integrity && !matchesIntegrity(remote.bytes, integrity)) {
      this.fetcher.failures.push({ url, reason: 'its integrity hash does not match' })
      return null
    }
    const text = new TextDecoder().decode(remote.bytes).replace(cssComment, '$1')
    const { kept, css } = await this.imports(text, remote.url, depth)
    // A nested import that failed cannot follow the rules now ahead of it.
    if (kept.length > 0) return null
    // A closing tag in the text would end the inline <style> early.
    const baked = (await this.assets(css, remote.url)).replaceAll('</', '<\\/')
    return baked.replace(/\n\s*\n/g, '\n').trim()
  }

  /** The text of one of the deck's own <style> elements. */
  async own(text: string): Promise<string> {
    const { kept, css } = await this.imports(text, null, 0)
    return kept.join('') + (await this.assets(css, null))
  }

  /** Splices in every remote `@import`; those that fail move to the front, where they stay valid. */
  private async imports(text: string, base: string | null, depth: number) {
    const skip = /(?:\s+|\/\*[\s\S]*?\*\/|@charset[^;]*;|@layer[^{;]*;)/iy
    // A URL may hold semicolons, as Google Fonts does between weights.
    const rule =
      /@import\s*(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s"')]+))\s*\)|"([^"]*)"|'([^']*)')([^;]*)(?:;|$)/iy
    const kept: string[] = []
    let css = ''
    let at = 0
    const take = (pattern: RegExp) => {
      pattern.lastIndex = at
      const match = pattern.exec(text)
      if (match) at = pattern.lastIndex
      return match
    }
    for (;;) {
      const skipped = take(skip)
      if (skipped) {
        // Layer order must be declared ahead of any import that fills it.
        if (/^@layer/i.test(skipped[0])) kept.push(skipped[0])
        continue
      }
      const match = take(rule)
      if (!match) break
      const [statement = '', ...groups] = match
      const conditions = groups.pop() ?? ''
      const url = remoteUrl(groups.find((group) => group !== undefined) ?? '', base)
      const sheet = url ? await this.sheet(url, null, depth + 1) : null
      if (sheet === null) kept.push(statement)
      else css += `${underConditions(sheet, conditions)}\n`
    }
    const layers = kept.filter((entry) => /^@layer/i.test(entry))
    const failed = kept.filter((entry) => !/^@layer/i.test(entry))
    css += text.slice(at)
    // With no import left to precede, a layer statement is an ordinary rule.
    if (failed.length === 0) return { kept: [], css: layers.join('') + css }
    return { kept: [...layers, ...failed], css }
  }

  /** Inlines fonts and every other file the rules load. */
  private async assets(css: string, base: string | null): Promise<string> {
    const [head = '', ...tail] = css.split(fontFaceRule)
    // Split on a captured body, so the tail alternates: body, text, body, text.
    const sections = Array.from({ length: tail.length / 2 }, (_, index) => ({
      body: tail[index * 2] ?? '',
      text: tail[index * 2 + 1] ?? '',
    }))
    const faces = await Promise.all(sections.map(({ body }) => this.face(body, base)))

    const byFile = new Map<string, FontFace[]>()
    const kept = faces.map((entry) => {
      if (typeof entry === 'string') return entry
      const file = Bun.hash(entry.remote.bytes).toString()
      const siblings = byFile.get(file) ?? []
      byFile.set(file, siblings)
      if (siblings.some((sibling) => mergeWeights(sibling, entry.face))) return ''
      siblings.push(entry.face)
      this.count(entry.remote)
      return entry
    })

    // Text between fonts is rewritten apart from them, so base64 is never rescanned.
    let output = await this.urls(head, base)
    for (const [index, entry] of kept.entries()) {
      output += typeof entry === 'string' ? entry : printFontFace(entry.face, dataUri(entry.remote))
      output += await this.urls(sections[index]?.text ?? '', base)
    }
    return output
  }

  /** A font to embed, or the text that replaces its rule when there is nothing to embed. */
  private async face(body: string, base: string | null) {
    const face = parseFontFace(body)
    const url = face.source && remoteUrl(face.source.url, base)
    if (!url) return `@font-face{${body}}`
    if (!coversAny(face.descriptors.get('unicode-range'), this.used)) return ''
    const remote = await this.fetcher.get(url)
    // The absolute URL still works online, wherever the rule ends up.
    return remote ? { face, remote } : printFontFace(face, url)
  }

  private async urls(css: string, base: string | null): Promise<string> {
    const inlined = new Map<string, string>()
    await Promise.all(
      [...css.matchAll(cssUrl)].map(async ([match, double, single, bare]) => {
        const url = remoteUrl(double ?? single ?? bare ?? '', base)
        if (!url) return
        const remote = await this.fetcher.get(url)
        if (remote) this.count(remote)
        const { hash } = new URL(url)
        inlined.set(match, `url("${remote ? dataUri(remote) + hash : url}")`)
      })
    )
    return css.replace(cssUrl, (match) => inlined.get(match) ?? match)
  }

  private count({ url, bytes }: Remote) {
    if (this.counted.has(url)) return
    this.counted.add(url)
    this.files += 1
    this.bytes += bytes.length
  }
}

/** Wraps an imported sheet in the layer, supports, and media conditions of its `@import`. */
function underConditions(css: string, conditions: string): string {
  let rest = conditions.trim()
  const wrappers: string[] = []
  const layer = /^layer(?:\(([^)]*)\))?(?![\w-])/i.exec(rest)
  if (layer) {
    wrappers.push(`@layer ${layer[1] ?? ''}`)
    rest = rest.slice(layer[0].length).trim()
  }
  if (/^supports\(/i.test(rest)) {
    let depth = 0
    let end = 'supports'.length
    do {
      if (rest[end] === '(') depth += 1
      if (rest[end] === ')') depth -= 1
      end += 1
    } while (depth > 0 && end < rest.length)
    wrappers.push(`@supports ${rest.slice('supports'.length, end)}`)
    rest = rest.slice(end).trim()
  }
  if (rest) wrappers.push(`@media ${rest}`)
  return wrappers.reduce((inner, wrapper) => `${wrapper}{${inner}}`, css)
}

function matchesIntegrity(bytes: Uint8Array, integrity: string): boolean {
  const hashes = integrity.trim().split(/\s+/)
  return hashes.some((entry) => {
    const [, algorithm, expected] = /^(sha256|sha384|sha512)-([^?]+)/.exec(entry) ?? []
    if (!algorithm) return false
    const hash = new Bun.CryptoHasher(algorithm as 'sha256').update(bytes).digest('base64')
    return hash === expected
  })
}

const decodeAttribute = (value: string) =>
  value.replace(/&(?:amp|#38|#x26);/gi, '&').replace(/&(?:quot|#34|#x22);/gi, '"')

interface SheetLink {
  url: string
  media: string | null
  integrity: string | null
}

/** Reads a <link> that applies a remote stylesheet, including the async-loading idioms. */
function readSheetLink(element: HTMLRewriterTypes.Element): SheetLink | null {
  const attribute = (name: string) => element.getAttribute(name)
  const rel = (attribute('rel') ?? '').toLowerCase().split(/\s+/)
  const onload = attribute('onload') ?? ''
  const applies =
    rel.includes('stylesheet') || (rel.includes('preload') && /stylesheet/i.test(onload))
  if (!applies || rel.includes('alternate') || attribute('disabled') !== null) return null
  const url = remoteUrl(decodeAttribute(attribute('href') ?? ''), null)
  if (!url) return null
  // media="print" with an onload that switches it is a way to load without
  // blocking, not a print stylesheet.
  const media = /\bmedia\b/.test(onload) ? null : attribute('media')
  return { url, media, integrity: attribute('integrity') }
}

/**
 * Fetches every stylesheet the page loads over the network, with the fonts
 * and images those load, and writes them into the HTML. Subsets of a font
 * that cover no character in the page or in `texts` are left out. A request
 * that fails leaves its reference remote and is reported, never thrown.
 */
export async function inlineRemoteStyles(
  html: string,
  { texts = [], timeout = 10_000 }: { texts?: string[]; timeout?: number } = {}
): Promise<BakedStyles> {
  const links = new Map<string, SheetLink>()
  const styles = new Set<string>()
  let pending = ''
  new HTMLRewriter()
    .on('link', {
      element(element) {
        const link = readSheetLink(element)
        if (link) links.set(link.url, link)
      },
    })
    .on('style', {
      text(chunk) {
        pending += chunk.text
        if (!chunk.lastInTextNode) return
        if (/(?:https?:)?\/\//i.test(pending)) styles.add(pending)
        pending = ''
      },
    })
    .transform(html)
  const fetcher = createFetcher(timeout)
  if (links.size === 0 && styles.size === 0) {
    return { html, files: 0, bytes: 0, hosts: [], failures: [] }
  }

  const baker = new StyleBaker(fetcher, usedCharacters([html, ...texts]))
  const sheets = new Map<string, string | null>()
  const rewritten = new Map<string, string>()
  await Promise.all([
    ...[...links.values()].map(async ({ url, integrity }) => {
      sheets.set(url, await baker.sheet(url, integrity))
    }),
    ...[...styles].map(async (text) => {
      rewritten.set(text, await baker.own(text))
    }),
  ])

  const applied = new Set<string>()
  const inlined = new HTMLRewriter()
    .on('link', {
      element(element) {
        const link = readSheetLink(element)
        const css = link && sheets.get(link.url)
        if (!link || css === null || css === undefined) return
        const id = `${link.media ?? ''} ${link.url}`
        const media = link.media ? ` media="${link.media}"` : ''
        if (applied.has(id)) element.remove()
        else element.replace(`<style${media}>${css}</style>`, { html: true })
        applied.add(id)
      },
    })
    .on('style', {
      text(chunk) {
        pending += chunk.text
        if (!chunk.lastInTextNode) {
          chunk.remove()
          return
        }
        chunk.replace(rewritten.get(pending) ?? pending, { html: true })
        pending = ''
      },
    })
    .transform(html)

  const failed = new Set(fetcher.failures.map(({ url }) => url))
  const hosts = new Set<string>()
  for (const url of fetcher.fetched.keys()) if (!failed.has(url)) hosts.add(new URL(url).host)
  return {
    html: dropHints(inlined, fetcher.fetched, failed),
    files: baker.files,
    bytes: baker.bytes,
    hosts: [...hosts],
    failures: fetcher.failures,
  }
}

/** Removes connection hints and preloads for hosts and files the page no longer loads from. */
function dropHints(html: string, fetched: { has(url: string): boolean }, failed: Set<string>) {
  const hints = /^(?:preconnect|dns-prefetch)$/i
  const isHint = (element: HTMLRewriterTypes.Element) =>
    (element.getAttribute('rel') ?? '').split(/\s+/).some((rel) => hints.test(rel))
  const bare = new HTMLRewriter()
    .on('link', {
      element(element) {
        if (isHint(element)) element.remove()
      },
    })
    .transform(html)
  return new HTMLRewriter()
    .on('link', {
      element(element) {
        const url = remoteUrl(decodeAttribute(element.getAttribute('href') ?? ''), null)
        if (!url) return
        const preloaded = /\bpreload\b/i.test(element.getAttribute('rel') ?? '')
        if (preloaded && fetched.has(url) && !failed.has(url)) element.remove()
        else if (isHint(element) && !bare.includes(`//${new URL(url).host}`)) element.remove()
      },
    })
    .transform(html)
}

const loadingRels = /\b(?:stylesheet|preload|modulepreload|icon|manifest)\b/i
const mediaTags = 'img,video,audio,source,track,iframe,embed,script,object'
const origin = '(?:https?:)?//([^/?#"\'`\\s\\\\)<>]+)'

/**
 * Hosts the artifact still loads from on its own. Markup is read as markup;
 * scripts are searched for the forms a component compiles to, so a URL that
 * is only linked to or shown as text does not count.
 */
export function remoteHosts(html: string): string[] {
  const hosts = new Set<string>()
  const add = (reference: string | null) => {
    const match = new RegExp(`^\\s*${origin}`, 'i').exec(reference ?? '')
    if (match?.[1]) hosts.add(match[1])
  }
  const search = (text: string, patterns: RegExp[]) => {
    for (const pattern of patterns) {
      for (const match of text.matchAll(pattern)) if (match[1]) hosts.add(match[1])
    }
  }
  const css = [
    new RegExp(`url\\(\\s*\\\\?["']?${origin}`, 'gi'),
    new RegExp(`@import\\s*["']${origin}`, 'gi'),
  ]
  const script = [
    new RegExp(`url\\(\\s*\\\\?["']?(?=https?:)${origin}`, 'gi'),
    new RegExp(`\\b(?:src|srcSet|poster)\\s*:\\s*["'\`](?=https?:)${origin}`, 'g'),
    new RegExp(
      `<(?:img|video|audio|source|track|iframe|embed|script)\\b[^>]*?\\s(?:src|srcset|poster)\\s*=\\s*\\\\?["'](?=https?:)${origin}`,
      'gi'
    ),
    new RegExp(`\\b(?:fetch|import)\\s*\\(\\s*["'\`](?=https?:)${origin}`, 'g'),
  ]
  let pending = ''
  const text = (patterns: RegExp[]) => ({
    text(chunk: HTMLRewriterTypes.Text) {
      pending += chunk.text
      if (!chunk.lastInTextNode) return
      search(pending, patterns)
      pending = ''
    },
  })
  new HTMLRewriter()
    .on('link', {
      element(element) {
        if (loadingRels.test(element.getAttribute('rel') ?? '')) add(element.getAttribute('href'))
      },
    })
    .on(mediaTags, {
      element(element) {
        for (const name of ['src', 'srcset', 'poster', 'data']) add(element.getAttribute(name))
      },
    })
    .on('[style]', {
      element(element) {
        search(decodeAttribute(element.getAttribute('style') ?? ''), css)
      },
    })
    .on('style', text(css))
    .on('script', text(script))
    .transform(html)
  hosts.delete('www.w3.org')
  return [...hosts].sort()
}
