import { dirname, relative, resolve, sep } from 'node:path'
import type { BunPlugin } from 'bun'
import { parseMarkdownDeck } from './markdown-loader'

const peerDependency = /^(?:motion|react|react-dom)(?:\/.*)?$/

/** Import kinds that come from JavaScript, as opposed to HTML or CSS */
const scriptImport = /^(?:import-statement|dynamic-import|require-call|require-resolve)$/

const inInstallCache = (path: string) => path.replaceAll('\\', '/').includes('/install/cache/')

// The emitted markdown module must import the runtime factory from wherever
// it actually lives. Package resolution comes first so a deck's markdown
// runtime shares module identity with its other prezzer imports, but a hit
// in Bun's global install cache is rejected (Bun auto-installs published
// releases to answer bare-directory resolution, and a cache copy is both
// stale and unable to resolve its own transitive imports). The source tree
// is the fallback for this repo's own tests and examples-before-build.
async function resolveMarkdownRuntime(importerDirectory: string): Promise<string> {
  try {
    const resolved = Bun.resolveSync('prezzer/markdown', importerDirectory)
    if (!inInstallCache(resolved) && (await Bun.file(resolved).exists())) {
      return resolved
    }
  } catch {
    // fall through to the source layout
  }
  try {
    return Bun.resolveSync('./src/markdown/index.tsx', import.meta.dir)
  } catch {
    throw new Error(
      '[prezzer] cannot locate the markdown runtime (prezzer/markdown); install prezzer in the deck project'
    )
  }
}

/** public/ files the bundler resolved itself, NFC-normalized; the bake skips warning about them */
export const bundlerResolvedAssets = new Set<string>()

const prezzerPlugin: BunPlugin = {
  name: 'prezzer',
  setup(builder) {
    builder.onResolve({ filter: peerDependency }, ({ path }) => {
      try {
        const resolved = Bun.resolveSync(path, process.cwd())
        // A hit in Bun's global install cache means the deck itself does
        // not have the package; a cache path cannot resolve its own
        // transitive imports, so let importer-relative resolution run.
        if (inInstallCache(resolved)) return undefined
        return { path: resolved }
      } catch {
        return undefined
      }
    })

    // Root-absolute references like url(/fonts/x.woff2) point into public/,
    // which the bundler cannot resolve on its own: in dev that fails the
    // whole page, in the bake it fails the build. Real on-disk absolute
    // paths pass through untouched.
    builder.onResolve({ filter: /^\// }, async ({ path: reference, kind }) => {
      const suffixAt = reference.search(/[?#]/)
      const path = suffixAt === -1 ? reference : reference.slice(0, suffixAt)
      const suffix = suffixAt === -1 ? '' : reference.slice(suffixAt)
      if (await Bun.file(path).exists()) return suffix ? { path } : undefined
      const root = process.cwd()
      const projectPath = path.startsWith(root + sep) ? relative(root, path) : path.slice(1)
      const candidates = [projectPath]
      try {
        const decoded = decodeURIComponent(projectPath)
        if (decoded !== projectPath) candidates.push(decoded)
      } catch {
        // a bare % that is not an escape sequence; the raw form already covers it
      }
      for (const candidate of candidates) {
        const publicPath = resolve('public', candidate)
        if (await Bun.file(publicPath).exists()) {
          // A query or fragment (an SVG sprite's #icon) only survives when the
          // reference stays a URL: dev serves it and the bake inlines it.
          // A script import would survive as a module the browser refuses, and
          // the deck would open blank, so that stays a build error.
          if (suffix && scriptImport.test(kind)) return undefined
          if (suffix)
            return { path: `/${projectPath.replaceAll(sep, '/')}${suffix}`, external: true }
          bundlerResolvedAssets.add(publicPath.normalize('NFC'))
          return { path: publicPath }
        }
      }
      return undefined
    })

    // Markdown decks: parse and render at bundle time (Bun.markdown does
    // not exist in the browser), emit a module that hands the pre-rendered
    // chunks to the runtime factory.
    builder.onLoad({ filter: /\.md$/ }, async ({ path }) => {
      const slides = parseMarkdownDeck(await Bun.file(path).text())
      const runtime = await resolveMarkdownRuntime(dirname(path))
      return {
        contents: [
          `import { markdownSlides } from ${JSON.stringify(runtime)}`,
          `export default markdownSlides(${JSON.stringify(slides)})`,
        ].join('\n'),
        loader: 'js',
      }
    })
  },
}

export default prezzerPlugin
