import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'

const engine = resolve(import.meta.dir, '../packages/engine')
const created: string[] = []

/** A throwaway deck project holding `files`, keyed by path. */
export async function createProject(
  files: Record<string, string | Uint8Array> = {}
): Promise<string> {
  const project = await mkdtemp(resolve(tmpdir(), 'prezzer-project-'))
  created.push(project)
  for (const [path, contents] of Object.entries(files)) {
    await mkdir(dirname(resolve(project, path)), { recursive: true })
    await Bun.write(resolve(project, path), contents)
  }
  return project
}

/** The smallest entry that runs `main.ts`, with optional markup in the head and body. */
export const entry = (head = '', body = '') =>
  `<!doctype html><html><head>${head}</head><body>${body}<script type="module" src="./main.ts"></script></body></html>`

/** The dev server reads bundler plugins from here, as the starter template does. */
export const bunfig = `[serve.static]\nplugins = [${JSON.stringify(resolve(engine, 'bun-plugin.ts'))}]\n`

export function spawnPrezzer(cwd: string, args: string[]) {
  return Bun.spawn([process.execPath, resolve(engine, 'bin/prezzer.ts'), ...args], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
  })
}

export async function runPrezzer(cwd: string, args: string[]) {
  const child = spawnPrezzer(cwd, args)
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  return { code, stdout, stderr }
}

export async function removeProjects() {
  await Promise.all(created.splice(0).map((path) => rm(path, { recursive: true, force: true })))
}
