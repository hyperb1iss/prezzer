import { afterEach, describe, expect, test } from 'bun:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const created: string[] = []

afterEach(async () => {
  await Promise.all(created.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

/** Scaffolds into a fresh directory called `name` and returns its path with the output. */
async function scaffold(name: string, args: string[], env: Record<string, string> = {}) {
  const parent = await mkdtemp(resolve(tmpdir(), 'create-prezzer-test-'))
  created.push(parent)
  const target = resolve(parent, name)
  const child = Bun.spawn(
    [process.execPath, resolve(import.meta.dir, 'index.ts'), target, '--no-install', ...args],
    {
      env: { ...Bun.env, PREZZER_PACKAGE_SPEC: 'file:../prezzer.tgz', ...env },
      stdout: 'pipe',
      stderr: 'pipe',
    }
  )
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  return { target, code, stdout, stderr }
}

describe('create-prezzer', () => {
  test('default package spec tracks the engine version', async () => {
    const source = await readFile(resolve(import.meta.dir, 'index.ts'), 'utf8')
    const fallback = /PREZZER_PACKAGE_SPEC \?\? '\^([^']+)'/.exec(source)?.[1]
    const engine = await Bun.file(resolve(import.meta.dir, '../../engine/package.json')).json()
    expect(fallback).toBe(engine.version)
  })

  test('renders a ready-to-install deck without template residue', async () => {
    const { target, code } = await scaffold('Electric Story', ['--no-git'])
    expect(code).toBe(0)

    const manifest = await Bun.file(resolve(target, 'package.json')).json()
    expect(manifest.name).toBe('electric-story')
    expect(manifest.dependencies.prezzer).toBe('file:../prezzer.tgz')
    expect(await Bun.file(resolve(target, '.gitignore')).exists()).toBe(true)
    expect(await Bun.file(resolve(target, 'bunfig.toml')).exists()).toBe(true)
    expect(await Bun.file(resolve(target, 'package.template.json')).exists()).toBe(false)
    expect(await Bun.file(resolve(target, '_bunfig.toml')).exists()).toBe(false)
    expect(await readFile(resolve(target, 'biome.json'), 'utf8')).toContain('"root": true')
  })

  test('keeps accents in the title and out of the package name', async () => {
    const { target, code } = await scaffold('Présentation Été & co', ['--no-git'])
    expect(code).toBe(0)
    const manifest = await Bun.file(resolve(target, 'package.json')).json()
    expect(manifest.name).toBe('presentation-ete-co')
    const html = await readFile(resolve(target, 'index.html'), 'utf8')
    expect(html).toContain('<title>Présentation Été &amp; co</title>')
    expect(await readFile(resolve(target, 'README.md'), 'utf8')).toStartWith(
      '# Présentation Été & co\n'
    )
  })

  test('writes the chosen theme and its fonts, and no other', async () => {
    const { target, code } = await scaffold('dark talk', ['--no-git', '--theme', 'noir'])
    expect(code).toBe(0)
    const source = await readFile(resolve(target, 'src/theme.ts'), 'utf8')
    expect(source).toContain("import { createTheme, noir } from 'prezzer'")
    expect(source).toContain('createTheme({}, noir)')
    const html = await readFile(resolve(target, 'index.html'), 'utf8')
    expect(html).toContain('family=League+Gothic&amp;family=Libre+Franklin')
    expect(html).not.toContain('fontshare')
  })

  test('leaves no placeholder behind in any file', async () => {
    const { target } = await scaffold("it's $& a talk", ['--no-git', '--theme=riso'])
    const left: string[] = []
    for await (const path of new Bun.Glob('**/*').scan({ cwd: target, dot: true })) {
      if ((await readFile(resolve(target, path), 'utf8')).includes('{{')) left.push(path)
    }
    expect(left).toEqual([])
    const slides = await readFile(resolve(target, 'src/slides.tsx'), 'utf8')
    expect(slides).toContain('const title = "it\'s $& a talk"')
    new Bun.Transpiler({ loader: 'tsx' }).transformSync(slides)
  })

  test('names the choices when the theme is unknown, and writes nothing', async () => {
    const { target, code, stderr } = await scaffold('nope', ['--theme', 'comic'])
    expect(code).toBe(1)
    expect(stderr).toContain('unknown theme: comic')
    expect(stderr).toContain('conservatory')
    expect(await Bun.file(resolve(target, 'package.json')).exists()).toBe(false)
  })

  test('finishes without a repository when git is missing', async () => {
    const { target, code, stdout, stderr } = await scaffold('no-git-here', [], { PATH: '' })
    expect(stderr).toContain('git not available')
    expect(code).toBe(0)
    expect(stdout).toContain('is ready in')
    expect(await Bun.file(resolve(target, '.git/HEAD')).exists()).toBe(false)
  })
})
