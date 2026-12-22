import { describe, expect, test } from 'bun:test'
import { dirname, resolve } from 'node:path'

// npm publish (the release workflow's publisher) ships manifests verbatim:
// unlike bun publish it never rewrites catalog: or workspace: protocols, so
// any published dependency field carrying one produces a tarball consumers
// cannot install.
const publishablePackages = ['engine', 'create-prezzer']
const publishedFields = ['dependencies', 'peerDependencies', 'optionalDependencies'] as const

describe('publishable manifests', () => {
  for (const packageName of publishablePackages) {
    test(`${packageName} carries no workspace-only protocols in published fields`, async () => {
      const manifest = await Bun.file(
        resolve(import.meta.dir, `../packages/${packageName}/package.json`)
      ).json()

      for (const field of publishedFields) {
        for (const [name, spec] of Object.entries(manifest[field] ?? {})) {
          expect(`${field}.${name}=${spec}`).not.toContain('catalog:')
          expect(`${field}.${name}=${spec}`).not.toContain('workspace:')
        }
      }
    })
  }
})

test('the engine tarball holds every file its shipped sources import', async () => {
  const engine = resolve(import.meta.dir, '../packages/engine')
  const pack = Bun.spawnSync([process.execPath, 'pm', 'pack', '--dry-run'], { cwd: engine })
  const packed = new Set(
    [...pack.stdout.toString().matchAll(/^packed \S+ (.+)$/gm)].map(([, path = '']) =>
      resolve(engine, path)
    )
  )
  const transpiler = new Bun.Transpiler({ loader: 'ts' })
  const queue = ['bin/prezzer.ts', 'bun-plugin.ts', 'render/index.ts'].map((path) =>
    resolve(engine, path)
  )
  const seen = new Set(queue)
  for (const file of queue) {
    if (!file.endsWith('.ts')) continue
    for (const { path } of transpiler.scanImports(
      (await Bun.file(file).text()).replace(/^#!.*/, '')
    )) {
      if (!path.startsWith('.')) continue
      const imported = Bun.resolveSync(path, dirname(file))
      if (!seen.has(imported)) queue.push(imported)
      seen.add(imported)
    }
  }
  expect(queue.length).toBeGreaterThan(8)
  expect(queue.filter((file) => !packed.has(file))).toEqual([])
})
