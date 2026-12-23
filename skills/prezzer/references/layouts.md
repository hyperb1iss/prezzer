# Layouts

`prezzer/layouts` holds ready-made slides for the shapes most talks repeat. Each fills the 1920x1080 canvas, takes its look from the theme, and needs no CSS framework. Reach for one first, and write a custom component when the slide's idea has its own shape: a diagram, a live demo, a chart.

```tsx
import { Cover, Points } from "prezzer/layouts";

const slides: SlideDef[] = [
  {
    id: "S1",
    title: "tides",
    component: () => (
      <Cover title="tides" subtitle="why the sea moves" meta="June 2027" />
    ),
  },
  {
    id: "S2",
    title: "two bulges",
    beats: 3,
    component: () => (
      <Points title="two bulges" items={["near side", "far side"]} reveal />
    ),
  },
];
```

## Catalog

| Layout      | Props                                                             | For                                                       |
| ----------- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| `Cover`     | `title`, `subtitle?`, `meta?`, `backdrop?`                        | Opening and closing slides                                |
| `Section`   | `title`, `number?`, `subtitle?`, `backdrop?`                      | A chapter break in the theme's primary color              |
| `Statement` | `children`, `by?`                                                 | One sentence, large. `by` makes it a quotation            |
| `Content`   | `title?`, `children`                                              | A title over anything of your own                         |
| `Split`     | `title?`, `left`, `right`, `ratio?` (`"3:2"`)                     | Two columns, words beside a picture or diagram            |
| `Points`    | `title?`, `items`, `reveal?`                                      | Three to five short lines                                 |
| `Cards`     | `title?`, `items` (`{ title, body? }`), `columns?`, `reveal?`     | Two to four parallel ideas                                |
| `Steps`     | `title?`, `items` (`{ title, body? }`), `reveal?`                 | A process in order, up to five steps                      |
| `Compare`   | `title?`, `before`, `after` (`{ title, items }`), `reveal?`       | Two sides, with the weight on `after`                     |
| `Numbers`   | `title?`, `items` (`{ value, label, detail? }`), `reveal?`        | One figure fills the slide, up to three share it          |
| `Code`      | `title?`, `code`, `language?`, `focus?`, `numbered?`, `children?` | Source, with an optional aside in `children`              |
| `Picture`   | `src`, `alt`, `title?`, `children?`, `side?`, `fit?`              | An image to one edge, or `side="full"` with words over it |

`Content`, `Split`, `Points`, `Cards`, `Steps`, `Compare`, `Numbers`, and `Code` also take `act`, `tag`, and `creeds`. They go to [`SlideHeader`](chrome.md#slideheader) and show when the layout has a `title`.

## Reveals

List layouts take `reveal`. `true` keeps beat 0 for the title and lands one item per beat after it, so declare `beats: items.length + 1`. A number names the beat the first item lands on: `reveal={0}` shows it from the start, which needs `beats: items.length`. Omit it to show everything at once.

`Compare` counts as two items.

## Code

`Code` (and the bare `CodeBlock`) highlights TypeScript, JavaScript, Python, Rust, Go, shell, SQL, JSON, YAML, TOML, CSS, HTML, and `diff`. Other languages render plain. Long listings shrink to fit, down to 20px, which is about 22 lines under a title. Past that, cut the listing.

`focus` walks a room through the source. Beat 0 shows it evenly, and each later beat lights one entry and dims the rest:

```tsx
{
  id: "S5",
  title: "the handler",
  beats: 3, // focus.length + 1
  component: () => (
    <Code title="the handler" language="ts" code={source} focus={["1-2", "5,8-9"]} />
  ),
}
```

Print and the grid show the listing without the dimming.

## Backdrops

`Cover` and `Section` draw the theme's figure. Pass `backdrop="blocks"` to borrow another, or `backdrop={false}` for type alone. On your own slides, put `<Backdrop>` first inside a positioned parent:

```tsx
import { Backdrop } from "prezzer/layouts";

<div style={{ position: "relative", width: "100%", height: "100%" }}>
  <Backdrop kind="raster" mirror opacity={0.5} />
  {/* content */}
</div>;
```

`kind` is `orbit`, `fan`, `draft`, `blocks`, `raster`, `arches`, `overprint`, or `aperture`. Figures sit on the right and leave the left half for type; `mirror` flips that. They hold still under `prefers-reduced-motion`, in print, and in previews.

One figure per section of a talk is plenty. They mark an opening, so using one behind every content slide spends it.
