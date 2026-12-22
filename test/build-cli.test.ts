import { afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { mkdir, readdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createProject, entry, removeProjects, runPrezzer } from './project'

afterEach(removeProjects)

const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'
const inline = (type: string, contents: string) =>
  `data:${type};base64,${Buffer.from(contents).toString('base64')}`

/** Builds a project and returns its artifact with the command's output. */
async function bake(files: Record<string, string>, args: string[] = []) {
  const project = await createProject({ 'main.ts': 'export {}', ...files })
  const result = await runPrezzer(project, ['build', ...args])
  expect(result.stderr).not.toContain('error')
  expect(result.code).toBe(0)
  return { ...result, html: await readFile(resolve(project, 'dist/index.html'), 'utf8') }
}

/** A script that puts `markup` on the page, written so the bundler keeps it verbatim. */
const showing = (markup: string) => `document.body.innerHTML = ${JSON.stringify(markup)}`

describe('prezzer build', () => {
  test('inlines public assets referenced from runtime code', async () => {
    const { html } = await bake({
      'index.html': entry(),
      'main.ts': showing('<img src="/pixel.svg" alt="pixel">'),
      'public/pixel.svg': svg,
    })
    expect(html).not.toContain('/pixel.svg')
    expect(html).toContain('data:image/svg+xml;base64,')
  })

  test('inlines overlapping asset paths without corrupting the longer one', async () => {
    const { html } = await bake({
      'index.html': entry(),
      'main.ts': showing('<img src="/a.png" alt="a"><a href="/a.png.license">license</a>'),
      'public/a.png': 'not-really-a-png',
      'public/a.png.license': 'MIT',
    })
    expect(html).not.toContain('/a.png')
    expect(html).not.toContain('.license')
    expect(html).toContain(inline('image/png', 'not-really-a-png'))
    expect(html).toContain(Buffer.from('MIT').toString('base64'))
  })

  test('replaces only whole paths, however a deck spells them', async () => {
    const { html } = await bake({
      'index.html': entry(),
      'main.ts': [
        'const dir = document.title',
        'document.body.innerHTML = `',
        `/x.png|./x.png|../x.png|https://example.com/x.png|public/x.png|/x.png.webp|/x.pngs|\${dir}/x.png\``,
      ].join('\n'),
      'public/x.png': 'x',
    })
    const uri = inline('image/png', 'x')
    expect(html).toContain(
      `${uri}|${uri}|${uri}|https://example.com/x.png|public/x.png|/x.png.webp|/x.pngs|`
    )
    // An interpolated prefix makes a runtime path, which the bake leaves alone.
    expect(html).toMatch(/\}\/x\.png`/)
  })

  test('keeps a query out of the data URI, even one a script completes', async () => {
    const { html } = await bake({
      'index.html': entry(),
      'main.ts': [
        'document.body.innerHTML = `<img src="/pixel.svg?v=1+2:3" alt="pixel">`',
        'fetch(`/data.json?t=$' + '{Date.now()}`)',
        'document.title = "/pixel.svg?v=2#icon"',
      ].join('\n'),
      'public/pixel.svg': svg,
      'public/data.json': '{}',
    })
    const uri = inline('image/svg+xml', svg)
    expect(html).toContain(`${uri}#v=1+2:3`)
    expect(html).toContain(`${uri}#icon`)
    expect(html).toMatch(/base64,e30=#t=\$\{Date\.now\(\)\}/)
  })

  test('resolves queries and fragments in CSS and the entry', async () => {
    const { html, stderr } = await bake({
      'index.html': entry(
        '<link rel="stylesheet" href="./deck.css">',
        '<img src="/a.svg?v=2" alt="">'
      ),
      'deck.css': '.a{background:url(/a.svg#icon)}.b{background:url("/b.woff2?v=2")}',
      'public/a.svg': svg,
      'public/b.woff2': 'font',
    })
    expect(html).toContain(`${inline('image/svg+xml', svg)}#icon`)
    expect(html).toContain(`src="${inline('image/svg+xml', svg)}#v=2"`)
    expect(html).toContain(inline('font/woff2', 'font'))
    expect(stderr).toBe('')
  })

  test('fails on a script import with a query instead of baking a blank deck', async () => {
    const project = await createProject({
      'index.html': entry(),
      'main.ts': "import hero from '/hero.svg?url'\ndocument.title = hero",
      'public/hero.svg': svg,
    })
    const { code, stderr } = await runPrezzer(project, ['build'])
    expect(code).toBe(1)
    expect(stderr).toContain('/hero.svg?url')
  })

  test('matches URL-encoded references and skips dotfile warnings', async () => {
    const { html, stderr } = await bake({
      'index.html': entry('', '<img src="/my%20file.png" alt="spaced">'),
      'public/my file.png': 'spaced-bytes',
      'public/.DS_Store': 'junk',
    })
    expect(stderr).not.toContain('my file.png')
    expect(stderr).not.toContain('.DS_Store')
    expect(html).not.toContain('/my%20file.png')
    expect(html).toContain(inline('image/png', 'spaced-bytes'))
  })

  test('finds a file whose accents are stored decomposed', async () => {
    const { html, stderr } = await bake({
      'index.html': entry(),
      'main.ts': showing(`<img src="/${'é'.normalize('NFC')}.png" alt="">`),
      [`public/${'é'.normalize('NFD')}.png`]: 'accented',
    })
    expect(html).toContain(inline('image/png', 'accented'))
    expect(stderr).toBe('')
  })

  test('follows symlinks in public without circling', async () => {
    const project = await createProject({
      'index.html': entry(),
      'main.ts': showing('<img src="/shared/logo.png" alt="">'),
      'assets/logo.png': 'linked',
      'public/readme.txt': 'unused',
    })
    await symlink('../assets', resolve(project, 'public/shared'))
    await symlink('.', resolve(project, 'public/loop'))
    await symlink('nowhere', resolve(project, 'public/dangling'))
    const { code, stderr } = await runPrezzer(project, ['build'])
    expect(code).toBe(0)
    expect(await readFile(resolve(project, 'dist/index.html'), 'utf8')).toContain(
      inline('image/png', 'linked')
    )
    expect(stderr).toContain('public/readme.txt')
    expect(stderr).not.toContain('loop')
  })

  test('bakes a markdown deck through the plugin pipeline', async () => {
    const { html } = await bake({
      'index.html': entry(),
      'main.ts':
        "import slides from './slides.md'\ndocument.body.textContent = slides.map((s) => s.id).join(',')",
      'slides.md':
        '# baked from markdown\n\n<!-- beat -->\n\nthe reveal\n\n---\n\n## second slide\n',
    })
    expect(html).toContain('baked from markdown')
    expect(html).toContain('second slide')
  })

  test('builds browser code for production', async () => {
    const { html } = await bake(
      {
        'index.html': entry(),
        'main.ts': 'document.body.dataset.mode = process.env.NODE_ENV ?? "missing"',
      },
      ['--no-minify']
    )
    expect(html).toContain('document.body.dataset.mode = "production"')
  })

  test('prints help after a command and rejects an option as the output directory', async () => {
    const project = await createProject({ 'index.html': entry(), 'main.ts': 'export {}' })
    for (const args of [
      ['build', '--help'],
      ['render', '-h'],
    ]) {
      const { code, stdout } = await runPrezzer(project, args)
      expect(code).toBe(0)
      expect(stdout).toContain('Usage')
    }
    const { code, stderr } = await runPrezzer(project, ['build', '--outdir', '--no-minify'])
    expect(code).toBe(1)
    expect(stderr).toContain('--outdir needs a directory')
    expect((await readdir(project)).sort()).toEqual(['index.html', 'main.ts'])
  })
})

describe('prezzer build, remote styles', () => {
  const requests: string[] = []
  // The happy-dom preload replaces Response, and Bun.serve takes only its own.
  let NativeResponse: typeof Response
  beforeAll(async () => {
    NativeResponse = (await Bun.fetch('data:,')).constructor as typeof Response
  })
  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch(request) {
      const { pathname, host } = new URL(request.url)
      requests.push(pathname)
      const face = (weight: number, file: string, range = 'U+0000-00FF') =>
        `/* subset */ @font-face { font-family: 'Deck'; font-weight: ${weight}; src: url(${file}.ttf) format('truetype'), url(//${host}/fonts/${file}.woff2) format('woff2'); unicode-range: ${range}; }`
      const sheets: Record<string, string> = {
        '/deck.css': [
          face(400, 'latin'),
          face(700, 'latin'),
          face(400, 'greek', 'U+0370-03FF'),
          face(400, 'cyrillic', 'U+0400-04FF'),
          '.logo { background: url("../art/logo.png"); }',
        ].join('\n'),
        '/partial.css': `${face(400, 'latin')}\n${face(400, 'missing', 'U+0-7F')}`,
      }
      const sheet = sheets[pathname]
      if (sheet) return new NativeResponse(sheet, { headers: { 'content-type': 'text/css' } })
      if (pathname.includes('missing')) return new NativeResponse('gone', { status: 404 })
      if (pathname.startsWith('/fonts/')) {
        return new NativeResponse(pathname, { headers: { 'content-type': 'font/woff2' } })
      }
      if (pathname === '/art/logo.png') {
        return new NativeResponse('logo', { headers: { 'content-type': 'image/png' } })
      }
      return new NativeResponse('nope', { status: 500 })
    },
  })
  const origin = `http://127.0.0.1:${server.port}`
  afterEach(() => {
    requests.length = 0
  })

  test('bakes linked stylesheets, their fonts, and their images into the file', async () => {
    const { html, stdout, stderr } = await bake({
      'index.html': entry(
        `<link rel="preconnect" href="${origin}"><link rel="stylesheet" media="screen" href="${origin}/deck.css?a=1&amp;b=2">`
      ),
      'main.ts': 'document.body.textContent = "\\u03b1 alpha"',
    })
    expect(html).not.toContain('127.0.0.1')
    expect(html).toContain('<style media="screen">')
    // One variable file for two weights is embedded once, for the whole range.
    expect(html.split(inline('font/woff2', '/fonts/latin.woff2')).length).toBe(2)
    expect(html).toContain('font-weight:400 700')
    // The page shows an alpha, so the Greek subset stays and Cyrillic goes.
    expect(html).toContain(inline('font/woff2', '/fonts/greek.woff2'))
    expect(html).toContain(inline('image/png', 'logo'))
    expect(requests.sort()).toEqual([
      '/art/logo.png',
      '/deck.css',
      '/fonts/greek.woff2',
      '/fonts/latin.woff2',
    ])
    expect(stdout).toContain('baked in 3 remote files')
    expect(stdout).toContain('works offline')
    expect(stderr).toBe('')
  })

  test('bakes CSS imports under their conditions', async () => {
    const { html, stdout } = await bake({
      'index.html': entry('<link rel="stylesheet" href="./deck.css">'),
      'deck.css': `@import url("${origin}/deck.css") layer(fonts) screen;\n.own { color: red }`,
    })
    expect(html).not.toContain('@import')
    expect(html).toMatch(/@media screen\{@layer fonts\{@font-face/)
    expect(html).toContain('.own')
    expect(stdout).toContain('works offline')
  })

  test('leaves what it cannot fetch on the network and says so', async () => {
    const { html, stdout, stderr } = await bake({
      'index.html': entry(
        `<link rel="preconnect" href="${origin}"><link rel="stylesheet" href="${origin}/broken.css"><link rel="stylesheet" href="${origin}/partial.css">`
      ),
    })
    expect(html).toContain(`<link rel="preconnect" href="${origin}">`)
    expect(html).toContain(`<link rel="stylesheet" href="${origin}/broken.css">`)
    expect(html).toContain(inline('font/woff2', '/fonts/latin.woff2'))
    expect(html).toContain(`url("${origin}/fonts/missing.woff2")`)
    expect(stderr).toContain('could not fetch 2 files from 127.0.0.1')
    expect(stderr).toContain('still loads from 127.0.0.1')
    expect(stdout).toContain('network fallbacks')
  })

  test('--keep-remote touches nothing and makes no requests', async () => {
    const link = `<link rel="stylesheet" href="${origin}/deck.css">`
    const { html, stdout, stderr } = await bake({ 'index.html': entry(link) }, ['--keep-remote'])
    expect(html).toContain(link)
    expect(requests).toEqual([])
    expect(stderr).toContain('still loads from 127.0.0.1')
    expect(stdout).toContain('network fallbacks')
  })
})

describe('prezzer build, output paths', () => {
  test('rejects output paths that could destroy project files', async () => {
    const project = await createProject({
      'index.html': entry(),
      'main.ts': 'document.body.textContent = "still here"',
    })
    for (const outdir of ['.', '..']) {
      const { code, stderr } = await runPrezzer(project, ['build', '--outdir', outdir])
      expect(code).toBe(1)
      expect(stderr).toContain('--outdir must be a directory inside the project')
      expect(await readFile(resolve(project, 'index.html'), 'utf8')).toContain('main.ts')
      expect(await readFile(resolve(project, 'main.ts'), 'utf8')).toContain('still here')
    }
  })

  test('rejects an output directory containing the deck entry', async () => {
    const project = await createProject({ 'slides/index.html': '<body>safe</body>' })
    const { code, stderr } = await runPrezzer(project, [
      'build',
      'slides/index.html',
      '--outdir',
      'slides',
    ])
    expect(code).toBe(1)
    expect(stderr).toContain('--outdir cannot contain the deck entry')
    expect(await readFile(resolve(project, 'slides/index.html'), 'utf8')).toBe('<body>safe</body>')
  })

  test('rejects output directories that escape through symlinks', async () => {
    const parent = await createProject({
      'index.html': '<body>parent stays safe</body>',
      'deck/index.html': '<body>deck stays safe</body>',
    })
    const project = resolve(parent, 'deck')
    await symlink('..', resolve(project, 'escape'))
    await symlink('.', resolve(project, 'alias'))

    for (const outdir of ['escape', 'alias']) {
      const { code, stderr } = await runPrezzer(project, ['build', '--outdir', outdir])
      expect(code).toBe(1)
      expect(stderr).toContain('--outdir must be a directory inside the project')
      expect(await readFile(resolve(parent, 'index.html'), 'utf8')).toBe(
        '<body>parent stays safe</body>'
      )
      expect(await readFile(resolve(project, 'index.html'), 'utf8')).toBe(
        '<body>deck stays safe</body>'
      )
    }
  })

  test('rejects an output file symlinked to the deck entry', async () => {
    const project = await createProject()
    const deck = resolve(project, 'index.html')
    await writeFile(deck, '<body>deck stays safe</body>')
    await mkdir(resolve(project, 'dist'))
    await symlink('../index.html', resolve(project, 'dist/index.html'))

    const { code, stderr } = await runPrezzer(project, ['build'])
    expect(code).toBe(1)
    expect(stderr).toContain('--outdir cannot overwrite files outside the output directory')
    expect(await readFile(deck, 'utf8')).toBe('<body>deck stays safe</body>')
  })
})
