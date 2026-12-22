import { expect, test } from 'bun:test'
import { starterThemes } from '../packages/create-prezzer/src/themes'
import * as catalog from '../packages/engine/src/theme/index'

test('the scaffolder offers exactly the themes the engine ships', () => {
  expect(Object.keys(starterThemes)).toEqual(Object.keys(catalog.themes))
  for (const [name, starter] of Object.entries(starterThemes)) {
    const key = name as catalog.ThemeName
    expect((catalog as Record<string, unknown>)[starter.export]).toBe(catalog.themes[key])
    expect(starter.fonts).toEqual(catalog.themeFontStylesheets[key])
  }
})
