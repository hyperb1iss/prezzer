import { createTheme, silkCircuit, type Theme } from './tokens'

/** SilkCircuit in daylight, for bright rooms and printed handouts. */
export const silkDawn: Theme = createTheme({
  name: 'silk-dawn',
  colors: {
    primary: '#7e2bd5',
    secondary: '#006e72',
    accent: '#b40077',
    highlight: '#796100',
    success: '#1d6e46',
    danger: '#c1272d',
    background: '#faf8ff',
    scrim: '#faf8ff',
    surface: '#ffffff',
    surfaceElevated: '#f1ecff',
    code: '#f1ecff',
    line: '#d9cef2',
    textPrimary: '#2b2540',
    textMuted: '#6b5298',
    onPrimary: '#ffffff',
  },
  style: { scheme: 'light', backdrop: 'fan', glow: 0, scanlines: 0 },
})

/** A drafting sheet: cyanotype ground, chalk linework, engineering type. */
export const blueprint: Theme = createTheme({
  name: 'blueprint',
  colors: {
    primary: '#ffffff',
    secondary: '#9fd0ff',
    accent: '#ffd23f',
    highlight: '#ffd23f',
    success: '#8ff0b5',
    danger: '#ff9d8a',
    background: '#0b3a8f',
    scrim: '#072a6b',
    surface: '#0f449f',
    surfaceElevated: '#174fae',
    code: '#082f78',
    line: '#4f83d6',
    textPrimary: '#f3f8ff',
    textMuted: '#bcd5fb',
    onPrimary: '#0b3a8f',
  },
  fonts: {
    display: '"Barlow Semi Condensed", system-ui, sans-serif',
    body: '"Barlow", system-ui, sans-serif',
    mono: '"B612 Mono", ui-monospace, monospace',
    label: '"B612 Mono", ui-monospace, monospace',
  },
  style: {
    backdrop: 'draft',
    glow: 0,
    scanlines: 0,
    radius: 0,
    rule: 2,
    displayScale: 1.12,
    displayWeight: 500,
    displayTracking: '-0.01em',
    labelTracking: '0.01em',
  },
})

/** A poster: black grotesk and hard primaries on a saturated yellow field. */
export const signal: Theme = createTheme({
  name: 'signal',
  colors: {
    primary: '#0a0a0a',
    secondary: '#0033e0',
    accent: '#ba0018',
    highlight: '#0033e0',
    success: '#00542c',
    danger: '#ba0018',
    background: '#ffd60a',
    scrim: '#ffd60a',
    surface: '#ffe45c',
    surfaceElevated: '#fff0a3',
    code: '#ffe98a',
    line: '#0a0a0a',
    textPrimary: '#0a0a0a',
    textMuted: '#4a3f00',
    onPrimary: '#ffd60a',
  },
  fonts: {
    display: '"Archivo", system-ui, sans-serif',
    body: '"Archivo", system-ui, sans-serif',
    mono: '"Red Hat Mono", ui-monospace, monospace',
    label: '"Archivo", system-ui, sans-serif',
  },
  style: {
    scheme: 'light',
    backdrop: 'blocks',
    glow: 0,
    scanlines: 0,
    radius: 0,
    rule: 6,
    displayScale: 1.06,
    displayWeight: 800,
    displayTracking: '-0.045em',
    labelTracking: '0',
  },
})

/** An amber terminal: dot-matrix headlines on a warm, scanned tube. */
export const phosphor: Theme = createTheme({
  name: 'phosphor',
  colors: {
    primary: '#ffb000',
    secondary: '#ff7d33',
    accent: '#ffe08a',
    highlight: '#ffe08a',
    success: '#b9d92f',
    danger: '#ff5a3d',
    background: '#140b02',
    scrim: '#0c0601',
    surface: '#1f1204',
    surfaceElevated: '#2e1b07',
    code: '#0c0601',
    line: '#5c3a0c',
    textPrimary: '#ffd48a',
    textMuted: '#c98f3c',
    onPrimary: '#140b02',
  },
  fonts: {
    display: '"Doto", ui-monospace, monospace',
    body: '"Spline Sans Mono", ui-monospace, monospace',
    mono: '"Spline Sans Mono", ui-monospace, monospace',
    label: '"Spline Sans Mono", ui-monospace, monospace',
  },
  style: {
    backdrop: 'raster',
    glow: 0.6,
    scanlines: 0.07,
    radius: 0,
    rule: 2,
    displayScale: 1.08,
    displayWeight: 900,
    displayTracking: '-0.04em',
    labelTracking: '0',
  },
})

/** A glasshouse: deep botanical green, pollen and hibiscus, inked serif. */
export const conservatory: Theme = createTheme({
  name: 'conservatory',
  colors: {
    primary: '#ffc247',
    secondary: '#93e0a6',
    accent: '#ff8a73',
    highlight: '#f2e27a',
    success: '#93e0a6',
    danger: '#ff8a73',
    background: '#0c2e24',
    scrim: '#08221a',
    surface: '#123b2f',
    surfaceElevated: '#1a4b3c',
    code: '#08221a',
    line: '#2f6b57',
    textPrimary: '#f1f5e6',
    textMuted: '#a9c9b6',
    onPrimary: '#0c2e24',
  },
  fonts: {
    display: '"Gloock", Georgia, serif',
    body: '"Alegreya Sans", system-ui, sans-serif',
    mono: '"Inconsolata", ui-monospace, monospace',
    label: '"Alegreya Sans", system-ui, sans-serif',
  },
  style: {
    backdrop: 'arches',
    glow: 0,
    scanlines: 0,
    radius: 28,
    rule: 2,
    displayScale: 1,
    displayWeight: 400,
    displayTracking: '-0.015em',
    labelTracking: '0',
  },
})

/** Two-drum print: overlapping spot inks on cool stock, type from a zine. */
export const riso: Theme = createTheme({
  name: 'riso',
  colors: {
    primary: '#0b53c1',
    secondary: '#c80d66',
    accent: '#c80d66',
    highlight: '#9a4a00',
    success: '#00703c',
    danger: '#c92a1d',
    background: '#e9eef2',
    scrim: '#e9eef2',
    surface: '#f8fafb',
    surfaceElevated: '#d7e2ee',
    code: '#dfe7ee',
    line: '#0b53c1',
    textPrimary: '#14224f',
    textMuted: '#4a5a86',
    onPrimary: '#ffffff',
  },
  fonts: {
    display: '"Unbounded", system-ui, sans-serif',
    body: '"Familjen Grotesk", system-ui, sans-serif',
    mono: '"Courier Prime", ui-monospace, monospace',
    label: '"Courier Prime", ui-monospace, monospace',
  },
  style: {
    scheme: 'light',
    backdrop: 'overprint',
    glow: 0,
    scanlines: 0,
    radius: 32,
    rule: 4,
    displayScale: 0.78,
    displayWeight: 800,
    displayTracking: '-0.04em',
    labelTracking: '0',
  },
})

/** A title card: true black, pure white, and tall film-poster capitals. */
export const noir: Theme = createTheme({
  name: 'noir',
  colors: {
    primary: '#ffffff',
    secondary: '#c4c4c4',
    accent: '#ffffff',
    highlight: '#c4c4c4',
    success: '#ffffff',
    danger: '#ff4d4d',
    background: '#000000',
    scrim: '#000000',
    surface: '#141414',
    surfaceElevated: '#242424',
    code: '#0e0e0e',
    line: '#4a4a4a',
    textPrimary: '#ffffff',
    textMuted: '#a6a6a6',
    onPrimary: '#000000',
  },
  fonts: {
    display: '"League Gothic", Impact, sans-serif',
    body: '"Libre Franklin", system-ui, sans-serif',
    mono: '"Spline Sans Mono", ui-monospace, monospace',
    label: '"Libre Franklin", system-ui, sans-serif',
  },
  style: {
    backdrop: 'aperture',
    glow: 0,
    scanlines: 0,
    radius: 0,
    rule: 1,
    displayScale: 1.42,
    displayWeight: 400,
    displayTracking: '0',
    displayCase: 'uppercase',
    labelTracking: '0',
  },
})

/** Every built-in theme by name, the names `create-prezzer --theme` takes. */
export const themes = {
  'silk-circuit': silkCircuit,
  'silk-dawn': silkDawn,
  blueprint,
  signal,
  phosphor,
  conservatory,
  riso,
  noir,
} satisfies Record<string, Theme>

export type ThemeName = keyof typeof themes

const google = (families: string) =>
  `https://fonts.googleapis.com/css2?${families
    .split(' ')
    .map((family) => `family=${family}`)
    .join('&')}&display=swap`

// Fontshare answers a multi-family request with only its first family, so
// each family needs a stylesheet of its own.
const silkFonts = [
  'https://api.fontshare.com/v2/css?f[]=clash-display@500,600,700&display=swap',
  'https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap',
  google('Geist+Mono:wght@400;500;700'),
]

/**
 * The stylesheets that carry each theme's typefaces. Link them from the
 * deck's index.html; `prezzer build` pulls the fonts into the baked file.
 */
export const themeFontStylesheets: Record<ThemeName, string[]> = {
  'silk-circuit': silkFonts,
  'silk-dawn': silkFonts,
  blueprint: [
    google('Barlow+Semi+Condensed:wght@500;600 Barlow:wght@400;500;700 B612+Mono:wght@400;700'),
  ],
  signal: [google('Archivo:wght@400;500;800 Red+Hat+Mono:wght@400;600')],
  phosphor: [google('Doto:wght@900 Spline+Sans+Mono:wght@400;600')],
  conservatory: [google('Gloock Alegreya+Sans:wght@400;500;700 Inconsolata:wght@400;600')],
  riso: [google('Unbounded:wght@800 Familjen+Grotesk:wght@400;500;700 Courier+Prime:wght@400;700')],
  noir: [google('League+Gothic Libre+Franklin:wght@400;500;700 Spline+Sans+Mono:wght@400;600')],
}
