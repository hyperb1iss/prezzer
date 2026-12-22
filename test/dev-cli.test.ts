import { afterEach, describe, expect, test } from 'bun:test'
import { symlink } from 'node:fs/promises'
import { resolve } from 'node:path'
import { bunfig, createProject, entry, removeProjects, spawnPrezzer } from './project'

const processes: ReturnType<typeof Bun.spawn>[] = []

afterEach(async () => {
  for (const process of processes.splice(0)) {
    process.kill()
    await process.exited
  }
  await removeProjects()
})

// The happy-dom preload replaces global fetch with a browser-flavored one
// that preflights and enforces same-origin; Bun.fetch is the native client.
async function waitForServer(
  url: string,
  child: ReturnType<typeof Bun.spawn>,
  attempts = 100
): Promise<Response> {
  let lastError = ''
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await Bun.fetch(url)
    } catch (error) {
      lastError = (error as Error).message
      await Bun.sleep(100)
    }
  }
  child.kill()
  await child.exited
  const stderr = await new Response(child.stderr as ReadableStream).text()
  const stdout = await new Response(child.stdout as ReadableStream).text()
  throw new Error(
    `server never came up at ${url}: ${lastError}\nchild stdout: ${stdout}\nchild stderr: ${stderr}`
  )
}

/** Serves a project and returns its base URL once the page answers. */
async function serve(project: string) {
  const port = 20000 + Math.floor(Math.random() * 20000)
  const child = spawnPrezzer(project, ['dev', '--port', String(port)])
  processes.push(child)
  const url = `http://127.0.0.1:${port}`
  const page = await waitForServer(`${url}/`, child)
  return { url, page }
}

describe('prezzer dev', () => {
  test('serves a deck that has no public directory', async () => {
    const project = await createProject({
      'index.html': entry(),
      'main.ts': 'document.body.textContent = "hello"',
    })
    const { url, page } = await serve(project)
    expect(page.status).toBe(200)
    expect(page.headers.get('content-type')).toContain('text/html')

    const miss = await Bun.fetch(`${url}/nope.png`)
    expect(miss.status).toBe(404)
  }, 30000)

  test('serves a symlinked public directory, and references that carry a query', async () => {
    const project = await createProject({
      'bunfig.toml': bunfig,
      'index.html': entry('', '<img src="/a.svg?v=2" alt="">'),
      'main.ts': 'export {}',
      'assets/a.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
    })
    await symlink('assets', resolve(project, 'public'))
    const { url, page } = await serve(project)
    expect(page.status).toBe(200)
    expect(await page.text()).toContain('src="/a.svg?v=2"')

    const asset = await Bun.fetch(`${url}/a.svg?v=2`)
    expect(asset.status).toBe(200)
    expect(asset.headers.get('content-type')).toContain('image/svg+xml')
  }, 30000)
})
