/**
 * The theme model, and SilkCircuit: the theme every deck starts from.
 *
 * Colors are named for the job they do, never for how they look, so a
 * component written against one theme reads correctly in all of them.
 * Decks override through `createTheme` rather than copying this file.
 */

export interface ThemeColors {
  /** Headline color of the deck: emphasis, markers, the current act */
  primary: string
  /** Second voice: links, paths, code, focus rings */
  secondary: string
  /** Numbers, stats, the thing to look at now */
  accent: string
  /** Tags and warnings */
  highlight: string
  success: string
  danger: string
  /** The canvas */
  background: string
  /** Letterbox, overlay backing, and image scrims */
  scrim: string
  /** Cards and panels */
  surface: string
  surfaceElevated: string
  /** Code blocks and the notes panel */
  code: string
  /** Hairlines and card edges */
  line: string
  textPrimary: string
  textMuted: string
  /** Text set on a solid `primary` fill */
  onPrimary: string
}

/** Shadow strings for `textShadow` or `boxShadow`; `none` in a flat theme */
export interface ThemeGlow {
  primary: string
  secondary: string
  accent: string
  highlight: string
  success: string
  danger: string
}

export interface ThemeFonts {
  display: string
  body: string
  mono: string
  /** Small supporting text: eyebrows, captions, the deck's own chrome */
  label: string
}

export type TextCase = 'none' | 'lowercase' | 'uppercase'

export type BackdropKind =
  'orbit' | 'fan' | 'draft' | 'blocks' | 'raster' | 'arches' | 'overprint' | 'aperture'

/** Everything about a theme's character that is not a color or a typeface. */
export interface ThemeStyle {
  scheme: 'dark' | 'light'
  /** The geometric figure `Backdrop` draws unless told otherwise */
  backdrop: BackdropKind
  /** 0 is flat, 1 is full neon */
  glow: number
  /** Scanline opacity; 0 removes them */
  scanlines: number
  /** Corner radius in canvas pixels */
  radius: number
  /** Rule and border weight in canvas pixels */
  rule: number
  /** Evens out condensed and wide display faces so layouts keep their shape */
  displayScale: number
  displayWeight: number
  displayTracking: string
  displayCase: TextCase
  labelTracking: string
  labelCase: TextCase
}

export interface ThemeLayers {
  background: number
  grid: number
  scanlines: number
  content: number
  particles: number
  navigation: number
  overlay: number
}

export interface Theme {
  name: string
  colors: ThemeColors
  glow: ThemeGlow
  fonts: ThemeFonts
  style: ThemeStyle
  layers: ThemeLayers
}

/**
 * Blend any CSS color toward transparent, e.g. `withAlpha(color, 0.4)`.
 * Works for every color form a theme can carry (hex, rgb(), oklch(), named
 * colors), where appending hex alpha only survives six-digit hex.
 */
export function withAlpha(color: string, alpha: number): string {
  return `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`
}

/** A two-layer glow around `color`; `intensity` 0 gives `none`. */
export function glowShadow(color: string, intensity = 1): string {
  if (intensity <= 0) return 'none'
  return `0 0 20px ${withAlpha(color, 0.4 * intensity)}, 0 0 40px ${withAlpha(color, 0.2 * intensity)}`
}

function deriveGlow(colors: ThemeColors, intensity: number): ThemeGlow {
  return {
    primary: glowShadow(colors.primary, intensity),
    secondary: glowShadow(colors.secondary, intensity),
    accent: glowShadow(colors.accent, intensity),
    highlight: glowShadow(colors.highlight, intensity),
    success: glowShadow(colors.success, intensity),
    danger: glowShadow(colors.danger, intensity),
  }
}

const silkColors: ThemeColors = {
  primary: '#e135ff',
  secondary: '#80ffea',
  accent: '#ff6ac1',
  highlight: '#f1fa8c',
  success: '#50fa7b',
  danger: '#ff6363',
  background: '#0a0a12',
  scrim: '#0a0a12',
  surface: '#12121f',
  surfaceElevated: '#1b1b2e',
  code: '#0d0d17',
  line: '#2b2b45',
  textPrimary: '#f0f0f5',
  // Bright enough to survive a washed-out projector from the back row.
  textMuted: '#9fa2bd',
  onPrimary: '#0a0a12',
}

export const silkCircuit: Theme = {
  name: 'silk-circuit',
  colors: silkColors,
  glow: deriveGlow(silkColors, 1),
  fonts: {
    display: '"Clash Display", system-ui, sans-serif',
    body: '"Satoshi", system-ui, sans-serif',
    mono: '"Geist Mono", ui-monospace, monospace',
    label: '"Geist Mono", ui-monospace, monospace',
  },
  style: {
    scheme: 'dark',
    backdrop: 'orbit',
    glow: 1,
    scanlines: 0.03,
    radius: 16,
    rule: 2,
    displayScale: 1,
    displayWeight: 600,
    displayTracking: '-0.025em',
    displayCase: 'none',
    labelTracking: '0.02em',
    labelCase: 'none',
  },
  layers: {
    background: 0,
    grid: 1,
    scanlines: 2,
    content: 10,
    particles: 20,
    navigation: 30,
    overlay: 40,
  },
}

export interface ThemeOverrides {
  name?: string
  colors?: Partial<ThemeColors>
  glow?: Partial<ThemeGlow>
  fonts?: Partial<ThemeFonts>
  style?: Partial<ThemeStyle>
  layers?: Partial<ThemeLayers>
}

/**
 * Layers overrides over a base theme. Glow follows the resulting colors and
 * `style.glow`, so recoloring a theme never leaves the old color's halo.
 */
export function createTheme(overrides: ThemeOverrides = {}, base: Theme = silkCircuit): Theme {
  const colors = { ...base.colors, ...overrides.colors }
  const style = { ...base.style, ...overrides.style }
  const recolored = overrides.colors !== undefined || overrides.style?.glow !== undefined
  return {
    name: overrides.name ?? base.name,
    colors,
    glow: { ...(recolored ? deriveGlow(colors, style.glow) : base.glow), ...overrides.glow },
    fonts: { ...base.fonts, ...overrides.fonts },
    style,
    layers: { ...base.layers, ...overrides.layers },
  }
}

/** The colors acts and card series cycle through, in order. */
export function themeSeries(theme: Theme): string[] {
  const { primary, secondary, accent, highlight } = theme.colors
  return [primary, secondary, accent, highlight]
}

const pixelStyles = new Set<keyof ThemeStyle>(['radius', 'rule'])

/**
 * Flattens a theme into CSS custom properties, e.g.
 * `--prezzer-color-primary: #e135ff`. Feed the result to a style attribute
 * or a `:root` rule so CSS and JS share one source of truth.
 */
export function themeToCssVars(theme: Theme, prefix = '--prezzer'): Record<string, string> {
  const vars: Record<string, string> = {}
  const kebab = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
  const write = (
    section: string,
    values: object,
    format = (_: string, value: unknown) => `${value}`
  ) => {
    for (const [name, value] of Object.entries(values)) {
      vars[`${prefix}-${section}-${kebab(name)}`] = format(name, value)
    }
  }

  write('color', theme.colors)
  write('glow', theme.glow)
  write('font', theme.fonts)
  write('style', theme.style, (name, value) =>
    pixelStyles.has(name as keyof ThemeStyle) ? `${value}px` : `${value}`
  )
  write('layer', theme.layers)
  return vars
}
