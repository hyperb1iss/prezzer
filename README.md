<h1 align="center">
  <a href="https://hyperb1iss.github.io/prezzer/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/brand/banner-still.svg">
      <img src="docs/brand/banner.svg" alt="prezzer: cinematic presentations as code" width="100%">
    </picture>
  </a>
</h1>

<p align="center">
  <a href="https://github.com/hyperb1iss/prezzer/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/hyperb1iss/prezzer/ci.yml?branch=main&style=for-the-badge&logo=github&logoColor=white&label=CI" alt="CI status">
  </a>
  <a href="https://www.npmjs.com/package/prezzer">
    <img src="https://img.shields.io/npm/v/prezzer?style=for-the-badge&logo=npm&logoColor=white&label=prezzer&color=e135ff" alt="prezzer on npm">
  </a>
  <a href="https://www.npmjs.com/package/create-prezzer">
    <img src="https://img.shields.io/npm/v/create-prezzer?style=for-the-badge&logo=npm&logoColor=white&label=create-prezzer&color=ff6ac1" alt="create-prezzer on npm">
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/hyperb1iss/prezzer?style=for-the-badge&color=80ffea&logoColor=white" alt="MIT license">
  </a>
</p>

<p align="center">
  <a href="https://hyperb1iss.github.io/prezzer/"><strong>Live demo</strong></a> •
  <a href="https://hyperb1iss.github.io/prezzer/gallery/"><strong>Theme gallery</strong></a> •
  <a href="#-quick-start">Quick start</a> •
  <a href="#-slides-are-components">Slides</a> •
  <a href="#-present-like-you-mean-it">Presenting</a> •
  <a href="#-one-file-fully-offline">Building</a> •
  <a href="#-learn-the-system">Docs</a>
</p>

A Prezzer deck is a small React app. Slides are components, the spacebar walks through them beat by beat, and the build turns the whole talk into one HTML file. Open that file from `file://`, attach it to an email, or put it on any static host. No cloud, no export pipeline, no slide-shaped WYSIWYG. Just code that performs.

The [live demo](https://hyperb1iss.github.io/prezzer/) is Prezzer presenting itself, baked by CI into the same one-file artifact it describes.

## ⚡ Quick Start

You need [Bun](https://bun.sh) 1.4 or newer. That's the whole toolchain.

```bash
bun create prezzer my-talk --theme noir
cd my-talk
bun dev
```

Edit `src/slides.tsx` and watch the deck reload. Press `space` to advance, `g` for the grid, and `p` for the presenter window. When the talk is ready:

```bash
bun run build
```

`dist/index.html` is the complete presentation.

## 🎨 Eight Themes

<p align="center">
  <a href="https://hyperb1iss.github.io/prezzer/gallery/">
    <img src="docs/images/themes.png" alt="Eight Prezzer cover slides, one per built-in theme, each with its own geometric figure" width="90%">
  </a>
</p>

Pick one with `--theme`: `silk-circuit` (the default), `silk-dawn`, `blueprint`, `signal`, `phosphor`, `conservatory`, `riso`, or `noir`. A theme sets the colors, typefaces, corners, rules, and the figure behind a title slide. Tests hold its body text to 7:1 contrast.

Change only what your talk needs:

```tsx
import { blueprint, createTheme, Deck } from "prezzer";

const theme = createTheme({ colors: { accent: "#ff7a59" } }, blueprint);

<Deck slides={slides} theme={theme} />;
```

Components read the active theme with `useDeckTheme()`, and every token is also a `--prezzer-*` CSS variable. The [theming reference](skills/prezzer/references/theming.md) lists them all.

## 🧱 Layouts

The slides every talk repeats are ready to use and follow whichever theme is active:

```tsx
import { Code, Cover, Points } from "prezzer/layouts";

<Cover title="tides" subtitle="why the sea moves" />;
<Points title="two bulges" items={["near side", "far side"]} reveal />;
<Code title="the model" language="python" code={source} focus={["1-3", "7"]} />;
```

<p align="center">
  <img src="docs/images/layouts.png" alt="Six layouts in six themes: focused code, cards, a comparison, big numbers, a quotation, and a section break" width="90%">
</p>

There are twelve, from covers and cards to code whose highlight moves with each beat. See the [layouts reference](skills/prezzer/references/layouts.md).

## 🎬 Slides Are Components

```tsx
import { Beat, Deck, type SlideDef } from "prezzer";
import "prezzer/styles.css";

function Thesis() {
  return (
    <main>
      <h1>context is the product</h1>
      <Beat at={1}>retrieval decides what the model can become.</Beat>
    </main>
  );
}

const slides: SlideDef[] = [
  {
    id: "S1",
    title: "the thesis",
    beats: 2,
    notes: ["pause before the reveal"],
    component: Thesis,
  },
];

export function Talk() {
  return <Deck slides={slides} />;
}
```

`<Beat at={n}>` reveals content on the slide's nth beat. `useBeat()` returns the current beat, for diagrams, counters, and any scene whose whole state changes together. Slides group into acts, which color the progress rail and the grid.

Text-heavy slides can live in one `.md` file instead, with `<!-- beat -->` markers for the reveals and highlighted code. They mix freely with component slides. See the [markdown reference](skills/prezzer/references/markdown.md).

## 🎪 Present Like You Mean It

<p align="center">
  <img src="docs/images/grid.webp" alt="The grid overview: twelve live slide previews in several themes, with act names along the top" width="90%">
</p>

Press `g` for a live grid of every slide, and `p` for a presenter window with your notes, the next beat, and a talk timer. The same HTML file plays both roles, even from `file://`.

<p align="center">
  <img src="docs/images/presenter.webp" alt="The presenter window: the slide on screen, a preview of the next one, speaker notes, and a running timer" width="90%">
</p>

| Key                   | Action                              |
| --------------------- | ----------------------------------- |
| `space`, `→`, `pgdn`  | next beat, widget, or slide         |
| `←`, `pgup`           | previous beat or slide              |
| `shift` + advance key | skip a whole slide                  |
| `1` to `9`            | jump straight to a slide            |
| `home`, `end`         | first or last slide                 |
| `g`                   | grid overview                       |
| `n`                   | speaker notes                       |
| `f`                   | fullscreen                          |
| `b`, `.`              | cover the screen                    |
| `d`                   | deny mode for failure-path demos    |
| `a`                   | fire the autoplay signal to widgets |
| `?`                   | shortcut help overlay               |
| `p`                   | presenter window with notes + timer |

Presenter clickers work out of the box, since they send page up and page down. On a touchscreen, swipe to navigate, tap the edges to step, or tap the center to advance.

Also in the box:

- 🎯 **Live demos on your cue:** a widget can claim the next press of space, run, and hand the deck back
- 🧨 **Deny mode:** one key flips a slide into the failure path you wrote for it, made for security demos
- 💫 **Eight transitions:** `portal`, `glitch`, `zoom`, `rise`, `spiral`, `morph`, `split`, and `slide`, chosen per slide
- 🔗 **Deep links:** `#4.2` opens slide four with two reveals done, and a refresh resumes where you were
- 🛟 **One bad slide stays one bad slide:** a component that throws shows an error card, and the talk goes on
- ♿ **Accessible by default:** reduced motion, slide announcements for screen readers, and overlays that restore focus

## 📦 One File, Fully Offline

```
$ bun run build
prezzer baking index.html
baked in 11 remote files (214.9 KB) from api.fontshare.com, fonts.googleapis.com, fonts.gstatic.com, cdn.fontshare.com
✓ dist/index.html · 747.7 KB · 309ms · one file, works offline
```

The build embeds styles, scripts, images, and linked web fonts, so the file looks the same when the network disappears. It inlines files from `public/` that your code names with a literal path like `/art/hero.png`, and warns about any that nothing names. Pass `--keep-remote` to leave linked stylesheets on their CDNs.

**PDF:** open the built file with `?print` and print it from the browser. Every slide becomes one fully revealed page.

**Video:** `prezzer render` films the deck into an MP4, with transitions, widgets, and embedded clips. It needs ffmpeg and a headless Chromium:

```bash
bun add -d playwright-core
bunx playwright-core install --only-shell chromium
bunx prezzer render --slides 2-6 --scale 2
```

The deck runs on a virtual clock while it is filmed, so a slow machine never drops a frame. `--scale 2` films in 4K, and a JSON timeline sets how long each beat holds. The [render reference](skills/prezzer/references/render.md) covers the rest.

## 🤖 Built for Agents, Too

One command teaches Claude Code or another coding agent the authoring workflow, the full API, and the gotchas we already hit:

```bash
npx skills add hyperb1iss/prezzer
```

No installer handy? Point your agent at [skills/prezzer/SKILL.md](skills/prezzer/SKILL.md). It links everything else it needs.

## 📚 Learn the System

| Guide                                                                                             | What's in it                                                                                     |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [Deck authoring](docs/deck-authoring.md)                                                          | Slides, beats, acts, themes, fonts, presenting, and exporting                                    |
| [API reference](skills/prezzer/references/api.md)                                                 | Every `Deck` prop, slide field, hook, shortcut, and touch gesture                                |
| [Layouts](skills/prezzer/references/layouts.md)                                                   | Ready-made slides and backdrops                                                                  |
| [Theming](skills/prezzer/references/theming.md)                                                   | Tokens, fonts, and [moving a deck from 0.3](skills/prezzer/references/theming.md#coming-from-03) |
| [Motion](skills/prezzer/references/motion.md) and [widgets](skills/prezzer/references/widgets.md) | Transitions, reveal variants, and live demos                                                     |
| [Release notes](https://github.com/hyperb1iss/prezzer/releases)                                   | What changed in each version                                                                     |

## 🧩 In This Repository

| Path                                                 | What it is                                                                                   |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [`packages/engine`](packages/engine)                 | `prezzer` on npm: the deck shell, presenter chrome, themes, layouts, motion, and the CLI     |
| [`packages/create-prezzer`](packages/create-prezzer) | `create-prezzer` on npm: the starter behind `bun create prezzer`                             |
| [`examples/demo`](examples/demo)                     | The [live demo](https://hyperb1iss.github.io/prezzer/)                                       |
| [`examples/gallery`](examples/gallery)               | The [theme gallery](https://hyperb1iss.github.io/prezzer/gallery/), written without Tailwind |
| [`examples/hello`](examples/hello)                   | A small reference deck that exercises the published package                                  |
| [`skills/prezzer`](skills/prezzer)                   | The reference docs, packaged as an agent skill                                               |
| [`docs/brand`](docs/brand)                           | The logo, the banner, and the script that draws them                                         |

The built-in chrome is plain CSS. Style your own slides with Tailwind, CSS modules, or anything else.

## 💜 Contributing

```bash
bun install
bun run check
bun run build
```

A clean clone needs Bun and those three commands. The [contributing guide](CONTRIBUTING.md) covers the development loop, and the [security policy](SECURITY.md) explains how to report a vulnerability.

## 📄 License

Prezzer is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">

Created by [Stefanie Jane 🌠](https://github.com/hyperb1iss)

If Prezzer makes your talks electric, [buy me a Monster Ultra Violet](https://ko-fi.com/hyperb1iss)! ⚡

</div>

<p align="center">
  <a href="https://github.com/hyperb1iss">
    <img src="https://img.shields.io/badge/GitHub-hyperb1iss-181717?style=for-the-badge&logo=github" alt="GitHub">
  </a>
  <a href="https://bsky.app/profile/hyperbliss.tech">
    <img src="https://img.shields.io/badge/Bluesky-@hyperbliss.tech-1185fe?style=for-the-badge&logo=bluesky" alt="Bluesky">
  </a>
</p>
