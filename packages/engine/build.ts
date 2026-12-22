import { $ } from 'bun'
import { silkCircuit, themeToCssVars } from './src/theme/tokens'

await $`rm -rf dist`

const result = await Bun.build({
  entrypoints: [
    './src/index.ts',
    './src/chrome/index.ts',
    './src/layouts/index.tsx',
    './src/widgets/registry.tsx',
    './src/theme/index.ts',
    './src/motion/animations.ts',
    './src/markdown/index.tsx',
  ],
  root: './src',
  outdir: './dist',
  target: 'browser',
  format: 'esm',
  packages: 'external',
  splitting: true,
  sourcemap: 'external',
})

if (!result.success) {
  for (const log of result.logs) console.error(log)
  process.exit(1)
}

await $`tsc -p tsconfig.build.json`

// The shell sets every theme property on its own root. These defaults cover
// engine components used outside it, and come from the token file so the two
// can never disagree.
const defaults = Object.entries(themeToCssVars(silkCircuit)).map(
  ([name, value]) => `  ${name}: ${value};`
)
const sheets = await Promise.all(
  ['shell', 'chrome', 'console', 'backdrop', 'layouts', 'markdown'].map((name) =>
    Bun.file(`./src/styles/${name}.css`).text()
  )
)
await Bun.write('./dist/styles.css', [`:root {\n${defaults.join('\n')}\n}\n`, ...sheets].join('\n'))
