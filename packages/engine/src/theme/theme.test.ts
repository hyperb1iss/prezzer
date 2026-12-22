import { describe, expect, test } from 'bun:test'
import { figures } from '../backdrop/figures'
import {
  createTheme,
  silkCircuit,
  type Theme,
  type ThemeName,
  themeFontStylesheets,
  themeSeries,
  themes,
  themeToCssVars,
} from './index'

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

const catalog = Object.entries(themes) as [ThemeName, Theme][]

describe('createTheme', () => {
  test('glow follows a recolored primary', () => {
    const theme = createTheme({ colors: { primary: '#00ff00' } })
    expect(theme.glow.primary).toContain('#00ff00')
    expect(theme.glow.primary).not.toContain(silkCircuit.colors.primary)
    expect(theme.glow.secondary).toBe(silkCircuit.glow.secondary)
  })

  test('a flat theme has no glow, and an explicit glow wins', () => {
    expect(createTheme({ style: { glow: 0 } }).glow.accent).toBe('none')
    expect(createTheme({ style: { glow: 0 }, glow: { accent: '0 0 1px red' } }).glow.accent).toBe(
      '0 0 1px red'
    )
  })

  test('extends any base and leaves it alone', () => {
    const before = structuredClone(themes.signal)
    const theme = createTheme({ colors: { accent: '#123456' } }, themes.signal)
    expect(theme.colors.background).toBe(themes.signal.colors.background)
    expect(theme.style).toEqual(themes.signal.style)
    expect(themes.signal).toEqual(before)
  })

  test('every custom property a stylesheet reads is one a theme sets', async () => {
    const set = new Set(Object.keys(themeToCssVars(silkCircuit)))
    // Set inline by the components that use them.
    for (const name of ['--prezzer-tint', '--prezzer-code-lines']) set.add(name)
    const sheets = new Bun.Glob('*.css').scan(`${import.meta.dir}/../styles`)
    const missing: string[] = []
    let read = 0
    for await (const name of sheets) {
      const css = await Bun.file(`${import.meta.dir}/../styles/${name}`).text()
      for (const [, property = ''] of css.matchAll(/var\((--prezzer-[\w-]+)/g)) {
        read += 1
        if (!set.has(property)) missing.push(`${name}: ${property}`)
      }
    }
    expect(read).toBeGreaterThan(100)
    expect(missing).toEqual([])
  })
})

describe.each(catalog)('%s', (key, theme) => {
  const { colors } = theme

  test('is named for its catalog key and lists its fonts', () => {
    expect(theme.name).toBe(key)
    const links = themeFontStylesheets[key].join(' ')
    for (const stack of new Set(Object.values(theme.fonts))) {
      const family = /^"([^"]+)"/.exec(stack)?.[1] ?? ''
      const slugs = [family.replaceAll(' ', '+'), family.toLowerCase().replaceAll(' ', '-')]
      expect(slugs.some((slug) => links.includes(slug))).toBe(true)
    }
  })

  test('draws a figure that exists', () => {
    expect(figures[theme.style.backdrop]).toBeFunction()
  })

  test('keeps text readable on every ground it is set on', () => {
    const failing: string[] = []
    const check = (ink: string, on: string, minimum: number, label: string) => {
      const ratio = contrast(ink, on)
      if (ratio < minimum) failing.push(`${label} ${ratio.toFixed(2)} < ${minimum}`)
    }
    const { background, surface, surfaceElevated, code } = colors
    for (const [name, ground] of Object.entries({ background, surface, surfaceElevated, code })) {
      check(colors.textPrimary, ground, 7, `textPrimary on ${name}`)
      check(colors.textMuted, ground, 4.5, `textMuted on ${name}`)
    }
    for (const color of themeSeries(theme)) check(color, background, 4.5, `series ${color}`)
    check(colors.success, background, 4.5, 'success on background')
    check(colors.danger, background, 4.5, 'danger on background')
    check(colors.onPrimary, colors.primary, 4.5, 'onPrimary on primary')
    for (const role of ['primary', 'secondary', 'accent', 'highlight', 'success'] as const) {
      check(colors[role], code, 4.5, `${role} on code`)
    }
    expect(failing).toEqual([])
  })
})
