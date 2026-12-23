# Deck authoring

## Create the repository

```bash
bun create prezzer my-talk
cd my-talk
bun dev
```

The generated repository has one source of truth for the deck in `src/slides.tsx`. Split slides into individual files when the talk grows beyond a handful of components.

## Define slides and acts

`SlideDef` is the deck registry:

```tsx
const slides: SlideDef[] = [
  {
    id: "S4",
    title: "the control plane",
    act: 2,
    beats: 3,
    transition: "rise",
    notes: [
      "start with the user action",
      "then reveal the reconciliation loop",
    ],
    deep: true,
    badge: "IN FLIGHT",
    component: ControlPlane,
  },
];
```

- `id` stays stable when slides are reordered.
- `beats` includes the initial state. A three-beat slide accepts two in-slide advances before moving on.
- `notes` appear in the presenter overlay.
- `deep` marks a slide that can be compressed when time is short.
- `badge` stamps a delivery status in the corner.

Acts group the progress rail and color the grid overview's cards and legend. Pass explicit `ActDef[]` values when the talk needs meaningful labels and colors; otherwise Prezzer derives them from slide act numbers.

## Start from a layout

`prezzer/layouts` has covers, section breaks, points, cards, steps, comparisons, big numbers, highlighted code, and pictures. They follow the theme and need no CSS:

```tsx
import { Cards } from "prezzer/layouts";

const Roles = () => (
  <Cards
    title="who does what"
    reveal
    items={[
      { title: "scheduler", body: "decides where work runs" },
      { title: "worker", body: "runs it and reports back" },
    ]}
  />
);
```

`reveal` lands one item per beat after the title, so this slide declares `beats: 3`. Every layout and prop is in the [layouts reference](../skills/prezzer/references/layouts.md). Write your own component when the idea has its own shape.

## Reveal with beats

```tsx
function Architecture() {
  const beat = useBeat();
  return (
    <section>
      <Diagram stage={beat} />
      <Beat at={1}>the worker claims the job</Beat>
      <Beat at={2}>the result closes the loop</Beat>
    </section>
  );
}
```

`<Beat at={n}>` handles a standard reveal. `useBeat()` is better for diagrams, counters, timelines, and any scene whose whole state changes together. The current position is mirrored into the URL hash, so refresh resumes exactly where you were; the beat suffix is the 0-indexed beat, so `#4.2` is slide four with two reveals fired.

## Write slides in markdown

Text-heavy slides can live in one `.md` file instead of JSX:

```tsx
import slides from "./slides.md";

<Deck slides={slides} />;
```

Slides separate on `---` lines, each may open with a `key: value` frontmatter block (`id`, `title`, `act`, `transition`, `backdrop`, `deep`, `badge`, `notes`; a `beats` key parses but is ignored), and `<!-- beat -->` markers split a slide into reveals. The beat count derives from the markers, so it never drifts. The plugin renders everything at build time with `Bun.markdown`; the artifact ships pre-rendered HTML styled by the theme. Markdown slides are `SlideDef[]`, so they mix freely with JSX slides in one array. Reach for JSX when a slide needs widgets, `useBeat()` scenes, or deny variants.

## Add imperative widgets

Self-timed demos can claim the next advance before the deck moves on. Implement `DeckWidgetHandle`, register the ref with `useWidgetRegistration()`, and report whether the widget already started. Keyboard and touch advances use the same widget ordering.

## Theme the deck

Eight themes ship with the engine: `silkCircuit` (the default), `silkDawn`, `blueprint`, `signal`, `phosphor`, `conservatory`, `riso`, and `noir`. See them all in the [live gallery](https://hyperb1iss.github.io/prezzer/gallery/), or scaffold straight into one:

```bash
bun create prezzer my-talk --theme noir
```

In a scaffolded deck, `src/theme.ts` holds the theme. Override only what the talk needs:

```tsx
import { blueprint, createTheme } from "prezzer";

export const theme = createTheme(
  { colors: { accent: "#ff7a59" }, style: { radius: 8 } },
  blueprint,
);
```

Components read the active theme through `useDeckTheme()`. The shell also exposes every token as a `--prezzer-*` custom property for CSS. A single slide can carry its own `theme` for one hard cut mid-talk. The [theming reference](../skills/prezzer/references/theming.md) lists every token, and the renames for decks written against 0.3.

## Fonts

A theme's typefaces load from the stylesheet links in `index.html`. `prezzer build` downloads those stylesheets and the font files they name, and embeds both, so the baked deck keeps its typography with no network. The build itself needs the network for that step.

To use another web font, link its stylesheet and name the family in `createTheme`. For font files you already have, put them in `public/fonts/` and declare them in `src/index.css`:

```css
@font-face {
  font-family: "House Grotesk";
  src: url(/fonts/HouseGrotesk-Semibold.woff2) format("woff2");
  font-weight: 600;
}
```

## Rehearse and present

Open the built `dist/index.html` and press `f` for fullscreen. The keys you will use most:

- `space` or a clicker's forward button advances; `←` steps back
- `p` opens the presenter window, with your notes, the next beat, and a talk timer. Put it on your laptop and the deck on the projector
- `g` shows every slide, for jumping around during questions
- `b` covers the screen, and `b` or `space` brings it back
- `d` flips slides that read `useDenyMode()` into their failure path

Press `?` in any deck for the full list. A slide that throws shows an error card in its place, and the rest of the deck keeps working.

## Export a PDF

Open the built artifact with `?print` appended (works from `file://` too) and print from the browser: every slide renders as one fully revealed page sized to the design canvas. Speaker notes stay out of the pages; hand the deck itself to anyone who needs the interactive version.

## Export a video

`prezzer render` films the deck into an MP4. It needs ffmpeg and a headless Chromium, once per deck repository:

```bash
bun add -d playwright-core
bunx playwright-core install --only-shell chromium
bunx prezzer render --hold 2
```

`--hold` sets the seconds on each beat, `--slides 3-5` films part of the talk, and `--scale 2` films in 4K. The [render reference](../skills/prezzer/references/render.md) covers per-beat timing and embedded clips.

## Verify what gets presented

```bash
bun run check
bun run build
open dist/index.html
```

The final file is the product. Drive every slide, beat, widget, note, grid entry, and failure mode from the built file. Turn the network off once and confirm the talk still works before sharing it.
