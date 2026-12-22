import { describe, expect, test } from 'bun:test'
import { isSourceEntry } from './cli'

describe('isSourceEntry', () => {
  test('recognizes an entry that still loads its scripts by path', () => {
    expect(isSourceEntry('<body><script type="module" src="./src/main.tsx"></script></body>')).toBe(
      true
    )
  })

  test('treats a baked deck as built even when a slide shows a script tag', () => {
    const slide = '<script type="module" src="./main.tsx"><\\/script>'
    expect(isSourceEntry(`<body><script type="module">show('${slide}')</script></body>`)).toBe(
      false
    )
    expect(isSourceEntry('<script src="https://example.com/embed.js"></script>')).toBe(false)
  })
})
