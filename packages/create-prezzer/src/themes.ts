export interface StarterTheme {
  /** Name the engine exports the theme under */
  export: string
  summary: string
  /** Stylesheets its typefaces load from */
  fonts: string[]
}

/**
 * The engine's themes as the scaffolder needs them. This package runs before
 * the engine is installed, so it carries its own copy; test/themes.test.ts
 * holds the two equal.
 */
export const starterThemes: Record<string, StarterTheme> = {
  'silk-circuit': {
    export: 'silkCircuit',
    summary: 'electric on deep space (default)',
    fonts: [
      'https://api.fontshare.com/v2/css?f[]=clash-display@500,600,700&display=swap',
      'https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap',
      'https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;700&display=swap',
    ],
  },
  'silk-dawn': {
    export: 'silkDawn',
    summary: 'the same circuit in daylight',
    fonts: [
      'https://api.fontshare.com/v2/css?f[]=clash-display@500,600,700&display=swap',
      'https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&display=swap',
      'https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;700&display=swap',
    ],
  },
  blueprint: {
    export: 'blueprint',
    summary: 'chalk linework on cyanotype blue',
    fonts: [
      'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@500;600&family=Barlow:wght@400;500;700&family=B612+Mono:wght@400;700&display=swap',
    ],
  },
  signal: {
    export: 'signal',
    summary: 'black grotesk on a yellow field',
    fonts: [
      'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;800&family=Red+Hat+Mono:wght@400;600&display=swap',
    ],
  },
  phosphor: {
    export: 'phosphor',
    summary: 'amber terminal, dot-matrix type',
    fonts: [
      'https://fonts.googleapis.com/css2?family=Doto:wght@900&family=Spline+Sans+Mono:wght@400;600&display=swap',
    ],
  },
  conservatory: {
    export: 'conservatory',
    summary: 'glasshouse green and an inked serif',
    fonts: [
      'https://fonts.googleapis.com/css2?family=Gloock&family=Alegreya+Sans:wght@400;500;700&family=Inconsolata:wght@400;600&display=swap',
    ],
  },
  riso: {
    export: 'riso',
    summary: 'two spot inks on cool paper',
    fonts: [
      'https://fonts.googleapis.com/css2?family=Unbounded:wght@800&family=Familjen+Grotesk:wght@400;500;700&family=Courier+Prime:wght@400;700&display=swap',
    ],
  },
  noir: {
    export: 'noir',
    summary: 'black, white, and tall capitals',
    fonts: [
      'https://fonts.googleapis.com/css2?family=League+Gothic&family=Libre+Franklin:wght@400;500;700&family=Spline+Sans+Mono:wght@400;600&display=swap',
    ],
  },
}
