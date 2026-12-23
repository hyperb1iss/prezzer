# Theming

A theme is one object: colors, glow, fonts, layers, and a `style` block for everything that is neither a color nor a typeface (corner radius, rules, display casing, which backdrop figure it draws). The engine ships eight. Pick one, then override what the talk needs. Do not copy token files into a deck: overrides survive engine upgrades and copies drift.

```tsx
import { createTheme, Deck, blueprint } from "prezzer";

<Deck slides={slides} theme={blueprint} />;

// or start from one and change it
const theme = createTheme({ colors: { accent: "#ff7a59" } }, blueprint);
```

## The catalog

| Export         | Name           | Ground           | Type                          | Backdrop    | Reach for it when                           |
| -------------- | -------------- | ---------------- | ----------------------------- | ----------- | ------------------------------------------- |
| `silkCircuit`  | `silk-circuit` | deep space       | Clash Display, Satoshi        | `orbit`     | Default. Dark rooms, projectors, live demos |
| `silkDawn`     | `silk-dawn`    | near-white lilac | Clash Display, Satoshi        | `fan`       | Bright rooms and printed handouts           |
| `blueprint`    | `blueprint`    | cyanotype blue   | Barlow Semi Condensed, Barlow | `draft`     | Architecture, systems, how things fit       |
| `signal`       | `signal`       | saturated yellow | Archivo                       | `blocks`    | One idea, big room, a talk with a thesis    |
| `phosphor`     | `phosphor`     | amber terminal   | dot-matrix display, mono body | `raster`    | Command lines, incidents, retro computing   |
| `conservatory` | `conservatory` | deep green       | inked serif display, humanist | `arches`    | Stories, research, anything quieter         |
| `riso`         | `riso`         | cool paper       | Unbounded, Familjen Grotesk   | `overprint` | Community talks, zines, workshops           |
| `noir`         | `noir`         | black            | tall condensed capitals       | `aperture`  | Title cards, keynotes, suspense             |

`themes` maps every name to its theme, for a picker or a config value. `examples/gallery` in the repository shows each one across the layouts, and it is live at https://hyperb1iss.github.io/prezzer/gallery/.

**Fonts are not bundled in the npm package.** `themeFontStylesheets[name]` lists the stylesheet URLs a theme's typefaces come from. Put them in `index.html` as `<link rel="stylesheet">` tags (`bun create prezzer my-talk --theme noir` does this for you). `prezzer build` downloads and embeds them, so the baked file needs no network. Fontshare honors only the first family per request, so each of its families needs its own `<link>`.

## Tokens

`theme.colors` are named for the job, not the hue, so every theme fills the same slots:

| Token             | `silkCircuit` | Role                                                         |
| ----------------- | ------------- | ------------------------------------------------------------ |
| `primary`         | `#e135ff`     | The theme's main color: markers, current state, section fill |
| `secondary`       | `#80ffea`     | Paths, links, interaction, the focus ring                    |
| `accent`          | `#ff6ac1`     | Numbers and stats                                            |
| `highlight`       | `#f1fa8c`     | Tags, attention                                              |
| `success`         | `#50fa7b`     | Success states                                               |
| `danger`          | `#ff6363`     | Errors, deny states                                          |
| `background`      | `#0a0a12`     | The slide's ground                                           |
| `scrim`           | `#0a0a12`     | Laid over images and behind overlays                         |
| `surface`         | `#12121f`     | Panels                                                       |
| `surfaceElevated` | `#1b1b2e`     | Raised panels, chips                                         |
| `code`            | `#0d0d17`     | Code blocks, the notes panel                                 |
| `line`            | `#2b2b45`     | Rules and outlines                                           |
| `textPrimary`     | `#f0f0f5`     | Body text                                                    |
| `textMuted`       | `#9fa2bd`     | Secondary text, still readable from the back row             |
| `onPrimary`       | `#0a0a12`     | Text set on a `primary` fill                                 |

Every built-in theme holds text at 7:1 and muted text at 4.5:1 or better on all of its grounds, and series and state colors at 4.5:1 on `background`. A few of those colors drop to about 4:1 on `surfaceElevated`, so check small colored text on raised panels. Because contrast is symmetric, `background` is also a safe text color on a solid `primary`, `secondary`, `accent`, or `highlight` fill. Keep that property when you recolor.

`themeSeries(theme)` returns `[primary, secondary, accent, highlight]`, the order acts, cards, and charts take their colors in.

`theme.glow` has a shadow string per color role (`primary`, `secondary`, `accent`, `highlight`, `success`, `danger`) for `textShadow` or `boxShadow`. `createTheme` derives them from the final colors and `style.glow`, so recoloring `primary` recolors its glow. A theme with `style.glow: 0` gets `none` for all of them, so a slide can always apply a glow and flat themes stay flat.

`theme.fonts` holds `display`, `body`, `mono`, and `label` (eyebrows, tags, readouts).

`theme.style`:

| Key               | `silkCircuit` | Meaning                                                          |
| ----------------- | ------------- | ---------------------------------------------------------------- |
| `scheme`          | `"dark"`      | `"light"` or `"dark"`, sets `color-scheme` for native controls   |
| `backdrop`        | `"orbit"`     | The figure `<Backdrop>`, `Cover`, and `Section` draw             |
| `glow`            | `1`           | Glow strength, `0` for flat                                      |
| `scanlines`       | `0.03`        | Opacity of the CRT texture, `0` for none                         |
| `radius`          | `16`          | Corner radius in pixels; chips, badges, and rails cap themselves |
| `rule`            | `2`           | Line thickness in pixels                                         |
| `displayScale`    | `1`           | Multiplies display sizes, to even out wide and condensed faces   |
| `displayWeight`   | `600`         | Weight of display type                                           |
| `displayTracking` | `"-0.025em"`  | Letter spacing of display type                                   |
| `displayCase`     | `"none"`      | `"uppercase"` or `"lowercase"` to set headlines in one case      |
| `labelTracking`   | `"0.02em"`    | Letter spacing of labels                                         |
| `labelCase`       | `"none"`      | Case of labels                                                   |

`theme.layers` is the z-index scale: `background` 0, `grid` 1, `scanlines` 2, `content` 10, `particles` 20, `navigation` 30, `overlay` 40. Slot custom layers into it instead of inventing z-indexes.

## A different theme on one slide

`SlideDef.theme` restyles the slide, the chrome around it, and its previews while it is on screen. Use it for one hard cut, such as a `signal` statement in the middle of a dark deck, not for variety on every slide.

```tsx
{ id: "S7", title: "the turn", theme: signal, component: Turn }
```

## Reading the theme

In components, `useDeckTheme()` returns the active theme, per-slide override included. Never import `silkCircuit` or another preset inside a themed component, or overrides silently stop applying.

In CSS, every token is a custom property under a section prefix, camelCase turned to kebab-case:

```css
color: var(--prezzer-color-primary);
box-shadow: var(--prezzer-glow-secondary);
font-family: var(--prezzer-font-display);
font-size: calc(96px * var(--prezzer-style-display-scale));
border-radius: var(--prezzer-style-radius);
z-index: var(--prezzer-layer-overlay);
```

The starter maps these onto Tailwind, so `text-primary`, `bg-surface`, and `font-display` follow the theme.

For a translucent variant use `withAlpha(color, 0.4)`, which works for any CSS color. Never append hex alpha like `` `${color}66` ``: it breaks the moment a theme uses `rgb()` or `oklch()`.

## Fonts of your own

Add the font's stylesheet link to `index.html` and name the family in `createTheme`:

```tsx
const theme = createTheme({
  fonts: { display: '"Bricolage Grotesque", sans-serif' },
});
```

`prezzer build` embeds fonts from linked stylesheets. For files you already have, put the `woff2` in `public/fonts/` and declare it in `src/index.css`; rooted `url(/fonts/x.woff2)` references are inlined too.

## Coming from 0.3

0.4 renames the tokens from hues to roles. The CSS variables follow the same table.

| 0.3                          | 0.4                                          |
| ---------------------------- | -------------------------------------------- |
| `electricPurple`             | `primary`                                    |
| `neonCyan`                   | `secondary`                                  |
| `coral`                      | `accent`                                     |
| `electricYellow`             | `highlight`                                  |
| `successGreen`, `errorRed`   | `success`, `danger`                          |
| `deepBlack`, `terminalBlack` | `scrim`, `code`                              |
| `gridLine`                   | `line`                                       |
| `scanLine`                   | removed; set `style.scanlines` to an opacity |
| glow `purple`, `cyan`        | glow `primary`, `secondary`                  |
| glow `coral`, `yellow`       | glow `accent`, `highlight`                   |
| glow `green`                 | glow `success`                               |
| `glowPulse`                  | `glowPulse(color)`, now a factory            |

The grid, progress rail, and notes were redrawn, so deck CSS that targets their old classes stops applying without an error:

| 0.3                                                 | 0.4                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| `prezzer-grid-card-title`, `prezzer-grid-card-meta` | `prezzer-grid-title`, `prezzer-grid-meta`                                |
| `prezzer-grid-legend-item`                          | `prezzer-grid-act`                                                       |
| `prezzer-grid-card-badge`                           | removed; the badge is part of `prezzer-grid-meta`                        |
| `prezzer-progress-dot`                              | `prezzer-progress-step`, with the visible line in `prezzer-progress-bar` |
| `prezzer-progress-dots`, `prezzer-progress-label`   | removed; steps sit directly in `prezzer-progress-act`                    |
| `prezzer-speaker-note`                              | removed; style `.prezzer-speaker-notes-list li`                          |
