# prezzer

<p align="center">
  <a href="https://hyperb1iss.github.io/prezzer/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/hyperb1iss/prezzer/main/docs/brand/banner-still.svg">
      <img src="https://raw.githubusercontent.com/hyperb1iss/prezzer/main/docs/brand/banner.svg" alt="prezzer: cinematic presentations as code" width="100%">
    </picture>
  </a>
</p>

[![npm](https://img.shields.io/npm/v/prezzer?logo=npm&logoColor=white&color=e135ff)](https://www.npmjs.com/package/prezzer)
[![License](https://img.shields.io/github/license/hyperb1iss/prezzer?color=80ffea)](https://github.com/hyperb1iss/prezzer/blob/main/LICENSE)

The React presentation engine behind [Prezzer](https://github.com/hyperb1iss/prezzer): beat-driven slides, presenter chrome, eight themes, ready-made layouts, motion primitives, and a build command that bakes the whole deck into one self-contained HTML file.

For a new deck, use the scaffolder:

```bash
bun create prezzer my-talk
```

See it live: [the demo](https://hyperb1iss.github.io/prezzer/) and [every theme](https://hyperb1iss.github.io/prezzer/gallery/).

## Adding it to an existing Bun project

```bash
bun add prezzer react react-dom motion
bun add -d bun-plugin-tailwind tailwindcss @types/react @types/react-dom
```

Register the plugins in `bunfig.toml`. The dev server needs them for markdown slides, `public/` paths, and Tailwind:

```toml
[serve.static]
plugins = ["prezzer/bun-plugin", "bun-plugin-tailwind"]
```

Leave out the Tailwind plugin and its packages if you don't use Tailwind. Then mount the deck from a script your `index.html` loads:

```tsx
import { Deck, type SlideDef } from "prezzer";
import { Cover } from "prezzer/layouts";
import { createRoot } from "react-dom/client";
import "prezzer/styles.css";

const slides: SlideDef[] = [
  { id: "S1", title: "hello", component: () => <Cover title="hello" /> },
];

createRoot(document.getElementById("root")!).render(<Deck slides={slides} />);
```

Typefaces are not in the package. `themeFontStylesheets` lists the stylesheet URLs for each theme, and each one goes in `index.html` as a `<link rel="stylesheet">`; see the [theming reference](https://github.com/hyperb1iss/prezzer/blob/main/skills/prezzer/references/theming.md#the-catalog). Run `bunx prezzer dev` to work on the deck and `bunx prezzer build` to bake it.

## Entry points

- `prezzer` exports the deck, providers, beats, hooks, types, themes, and motion primitives.
- `prezzer/chrome` exports the built-in headers, rails, badges, notes, grid, shortcut help, starfield, and art layer.
- `prezzer/layouts` exports whole slides (covers, sections, points, cards, steps, comparisons, numbers, code, pictures) and the geometric backdrops.
- `prezzer/widgets` exports the imperative widget registry.
- `prezzer/theme` and `prezzer/motion` provide focused imports.
- `prezzer/markdown` turns pre-rendered markdown slide data into `SlideDef[]`; the bun plugin emits calls to it for `.md` imports.
- `prezzer/styles.css` contains the framework-free shell and chrome styles.
- `prezzer/bun-plugin` keeps linked decks on one React and Motion instance and resolves root-absolute `public/` references for both the dev server and the bake.
- `prezzer/render` films pages deterministically in headless Chromium: `renderDeck` for a whole deck, `prepareFilm` and `startFilm` for any page, and an ffmpeg frame sink. It needs the optional `playwright-core` peer.

## CLI

The starter's scripts run these for you. Anywhere else, use `bunx`:

```bash
bunx prezzer dev
bunx prezzer build
bunx prezzer render --slides 2-6 --hold 2
```

- **`dev`** serves the deck with hot reload and `public/` files on `127.0.0.1:1609`, or the next free port. `--host` exposes it to your network.
- **`build`** bakes the deck into one HTML file, with styles, scripts, linked web fonts, and every `public/` file your code names by a literal path. It warns about files that nothing names. `--keep-remote` leaves linked stylesheets on their CDNs, and `--no-minify` keeps the output readable.
- **`render`** films the deck into an MP4 on a virtual clock, or into PNG frames with `--frames`. It needs ffmpeg and `playwright-core`.

`bunx prezzer --help` lists every flag.

## Documentation

- [Deck authoring guide](https://github.com/hyperb1iss/prezzer/blob/main/docs/deck-authoring.md)
- [API reference](https://github.com/hyperb1iss/prezzer/blob/main/skills/prezzer/references/api.md)
- [Moving a deck from 0.3](https://github.com/hyperb1iss/prezzer/blob/main/skills/prezzer/references/theming.md#coming-from-03)
