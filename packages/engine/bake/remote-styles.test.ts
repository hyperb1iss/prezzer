import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { coversAny, mergeWeights, parseFontFace, usedCharacters } from './font-face'
import { type BakedStyles, remoteHosts } from './remote-styles'

const script = (code: string) => `<body><script type="module">${code}</script></body>`

describe('usedCharacters', () => {
  test('reads literal, escaped, and entity characters, in both cases', () => {
    const used = usedCharacters(['é → \\u0416 \\u{1F600} \\xDF &#945; &#x3b2;'])
    for (const character of 'éÉ→Жж😀ßαΑβ') {
      expect(used.has(character.codePointAt(0) as number)).toBe(true)
    }
  })

  test('ignores an escape whose backslash is itself escaped', () => {
    expect(usedCharacters(['RegExp("[\\\\u0370-\\\\u037D]")']).size).toBe(0)
  })
})

describe('font faces', () => {
  test('picks woff2 wherever it is listed and keeps local sources', () => {
    const face = parseFontFace(
      'src: url(a.eot); src: local("A"), url("a.woff?x=1") format("woff"), url(a.woff2) format("woff2"); font-weight: 400'
    )
    expect(face.source).toEqual({ url: 'a.woff2', tail: 'format("woff2")' })
    expect(face.locals).toEqual(['local("A")'])
    expect(face.descriptors.get('font-weight')).toBe('400')
  })

  test('keeps ranges that cover ASCII, icons, or a used character', () => {
    const used = new Set([0x3b1])
    expect(coversAny(undefined, used)).toBe(true)
    expect(coversAny('U+0000-00FF, U+0131', used)).toBe(true)
    expect(coversAny('U+F000-F8FF', used)).toBe(true)
    expect(coversAny('U+0370-03FF', used)).toBe(true)
    expect(coversAny('u+3??', used)).toBe(true)
    expect(coversAny('U+0400-045F', used)).toBe(false)
  })

  test('merges faces that differ only in weight', () => {
    const face = (extra: string) => parseFontFace(`font-family: A; src: url(a.woff2); ${extra}`)
    const kept = face('font-weight: normal')
    expect(mergeWeights(kept, face('font-weight: bold'))).toBe(true)
    expect(kept.descriptors.get('font-weight')).toBe('400 700')
    expect(mergeWeights(kept, face('font-weight: 400; font-style: italic'))).toBe(false)
  })
})

describe('remoteHosts', () => {
  test('finds what the page loads by itself', () => {
    const load = (html: string) => remoteHosts(html)
    expect(load('<link rel="stylesheet" href="//cdn.example.com/a.css">')).toEqual([
      'cdn.example.com',
    ])
    expect(load('<style>@import "https://a.example.com/x.css";</style>')).toEqual(['a.example.com'])
    expect(load('<img src="https://b.example.com/x.png">')).toEqual(['b.example.com'])
    expect(load(script('jsx("img",{src:"https://c.example.com/x.png"})'))).toEqual([
      'c.example.com',
    ])
    expect(load(script('html(`<video src=\\"https://d.example.com/x.mp4\\">`)'))).toEqual([
      'd.example.com',
    ])
    expect(load(script('fetch("https://e.example.com/x.json")'))).toEqual(['e.example.com'])
  })

  test('ignores links, hints, and namespaces', () => {
    const quiet = [
      '<link rel="preconnect" href="https://a.example.com">',
      '<link rel="canonical" href="https://a.example.com">',
      '<a href="https://a.example.com">a</a>',
      script('jsx("a",{href:"https://a.example.com"});ns="http://www.w3.org/2000/svg"'),
      '<style>@namespace svg url(http://www.w3.org/2000/svg);</style>',
    ]
    expect(remoteHosts(quiet.join(''))).toEqual([])
  })
})

describe('inlineRemoteStyles', () => {
  const evil = '.a::after{content:"</style><script>alert(1)</script>"}'
  // How a woff2 file starts: its signature, then the TrueType version.
  const font = new Uint8Array([0x77, 0x4f, 0x46, 0x32, 0, 1, 0, 0])
  let NativeResponse: typeof Response
  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(request) {
      const { pathname } = new URL(request.url)
      if (pathname === '/slow.css') await Bun.sleep(2000)
      if (pathname === '/404.css') return new NativeResponse('', { status: 404 })
      const page = { headers: { 'content-type': 'text/html; charset=utf-8' } }
      if (pathname === '/font.woff2') return new NativeResponse(font, page)
      if (pathname === '/portal.css' || pathname === '/portal.woff2')
        return new NativeResponse('<!doctype html><title>sign in</title>', page)
      const body = pathname === '/nested.css' ? '@import "deeper/evil.css";' : evil
      return new NativeResponse(body, { headers: { 'content-type': 'text/css' } })
    },
  })
  beforeAll(async () => {
    // The happy-dom preload replaces Response, and Bun.serve takes only its own.
    NativeResponse = (await Bun.fetch('data:,')).constructor as typeof Response
  })
  afterAll(() => server.stop(true))

  const link = (path: string, attributes = '') =>
    `<link rel="stylesheet" href="http://127.0.0.1:${server.port}${path}" ${attributes}>`

  /** Runs in its own process, as the bake does, free of the happy-dom globals. */
  async function bake(html: string): Promise<BakedStyles> {
    const code = `
      import { inlineRemoteStyles } from ${JSON.stringify(resolve(import.meta.dir, 'remote-styles.ts'))}
      console.log(JSON.stringify(await inlineRemoteStyles(await Bun.stdin.text(), { timeout: 300 })))`
    const child = Bun.spawn([process.execPath, '-e', code], {
      stdin: new TextEncoder().encode(html),
      stdout: 'pipe',
    })
    return JSON.parse(await new Response(child.stdout).text())
  }

  test('keeps a fetched stylesheet from closing its own element', async () => {
    const { html } = await bake(link('/evil.css'))
    expect(html).toBe('<style>.a::after{content:"<\\/style><script>alert(1)<\\/script>"}</style>')
  })

  test('reads through nested imports', async () => {
    const { html, failures } = await bake(link('/nested.css'))
    expect(html).toContain('.a::after')
    expect(failures).toEqual([])
  })

  test('reads an unquoted import whose URL holds a semicolon', async () => {
    const url = `http://127.0.0.1:${server.port}/css2?family=Inter:wght@400;700&display=swap`
    const { html, failures } = await bake(
      `<style>@import url(${url}) screen; body { margin: 0 }</style>`
    )
    expect(failures).toEqual([])
    expect(html).toStartWith('<style>@media screen{.a::after')
    expect(html).toEndWith('body { margin: 0 }</style>')
    expect(html).not.toContain('display=swap')
  })

  test('embeds a font served as a web page, and still refuses a real page', async () => {
    const face = (file: string) =>
      `<style>@font-face{font-family:A;src:url("http://127.0.0.1:${server.port}/${file}")}</style>`
    const [mislabelled, portal] = await Promise.all([
      bake(face('font.woff2')),
      bake(face('portal.woff2')),
    ])
    expect(mislabelled.failures).toEqual([])
    expect(mislabelled.html).toContain(`;base64,${font.toBase64()}`)
    expect(mislabelled.html).not.toContain('text/html')
    expect(portal.failures.map((failure) => failure.reason)).toEqual([
      'it answered with a web page',
    ])
  })

  test('applies the async loading idioms and drops the preload behind them', async () => {
    const { html } = await bake(
      link('/evil.css', `media="print" onload="this.media='all'"`) +
        `<link rel="preload" as="style" href="http://127.0.0.1:${server.port}/evil.css">`
    )
    expect(html).toStartWith('<style>')
    expect(html).not.toContain('<link')
  })

  test('leaves a stylesheet alone when it times out, is a web page, or fails its hash', async () => {
    const hash = new Bun.CryptoHasher('sha256').update(evil).digest('base64')
    expect((await bake(link('/evil.css', `integrity="sha256-${hash}"`))).html).toStartWith(
      '<style>'
    )
    const cases = {
      '/slow.css': ['', 'no answer in 0.3s'],
      '/portal.css': ['', 'it answered with a web page'],
      '/404.css': ['', 'HTTP 404'],
      '/evil.css': ['integrity="sha256-nope"', 'integrity hash does not match'],
    } as const
    await Promise.all(
      Object.entries(cases).map(async ([path, [attributes, reason]]) => {
        const source = link(path, attributes)
        const { html, failures } = await bake(source)
        expect(html).toBe(source)
        expect(failures.map((failure) => failure.reason).join()).toContain(reason)
      })
    )
  })
})
