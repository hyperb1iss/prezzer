<h1 align="center">
  🎭 Prezzer
</h1>

<p align="center">
  <strong>Cinematic presentations as code. Bun-native, React-powered, one offline HTML file.</strong>
</p>

<p align="center">
  <a href="https://github.com/hyperb1iss/prezzer/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/hyperb1iss/prezzer/ci.yml?branch=main&style=for-the-badge&logo=github&logoColor=white&label=CI" alt="CI Status">
  </a>
  <a href="https://www.npmjs.com/package/prezzer">
    <img src="https://img.shields.io/npm/v/prezzer?style=for-the-badge&logo=npm&logoColor=white&label=prezzer&color=e135ff" alt="npm: prezzer">
  </a>
  <a href="https://www.npmjs.com/package/create-prezzer">
    <img src="https://img.shields.io/npm/v/create-prezzer?style=for-the-badge&logo=npm&logoColor=white&label=create-prezzer&color=ff6ac1" alt="npm: create-prezzer">
  </a>
  <a href="https://github.com/hyperb1iss/prezzer/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/hyperb1iss/prezzer?style=for-the-badge&color=80ffea&logoColor=white" alt="License">
  </a>
</p>

<p align="center">
  <a href="https://bun.sh">
    <img src="https://img.shields.io/badge/Bun-%E2%89%A51.4-14151a?style=for-the-badge&logo=bun&logoColor=white" alt="Bun">
  </a>
  <a href="https://react.dev">
    <img src="https://img.shields.io/badge/React-19-61dafb?style=for-the-badge&logo=react&logoColor=black" alt="React 19">
  </a>
  <a href="https://www.typescriptlang.org">
    <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  </a>
</p>

<p align="center">
  <a href="https://hyperb1iss.github.io/prezzer/">🎭 Live Demo</a> •
  <a href="https://hyperb1iss.github.io/prezzer/gallery/">Theme Gallery</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-agent-fast-path">Agents</a> •
  <a href="#-slides-are-components">Slides as Code</a> •
  <a href="#-present-like-you-mean-it">Presenting</a> •
  <a href="#-one-file-fully-offline">The Artifact</a> •
  <a href="#-themes-and-layouts">Themes</a> •
  <a href="#-packages">Packages</a>
</p>

<p align="center">
  <img src="docs/images/themes.png" alt="Eight Prezzer cover slides, one per built-in theme, each with its own geometric figure" width="85%">
</p>

A Prezzer deck is real software. It lives in its own repository, renders with real React components, and builds to a single HTML file you can present from `file://`, attach to an email, or drop on any static host. No cloud, no export pipeline, no slide-shaped WYSIWYG. Just code that performs.

**See it live:** the [demo deck](https://hyperb1iss.github.io/prezzer/) is Prezzer presenting itself. Every claim on screen is the engine running, baked by CI into the exact one-file artifact it describes.

## 💎 Features

- 🎬 **Beat-driven slides:** every slide is a little state machine, and each press of space reveals the next beat of the story
- 🎨 **Eight themes, one token model:** [see them all](https://hyperb1iss.github.io/prezzer/gallery/), pick one with `--theme`, and change any color, typeface, corner, or rule from there
- 🧱 **Layouts for the slides every talk needs:** covers, sections, points, cards, steps, comparisons, big numbers, pictures, and code with a moving line focus
- ⚡ **Bun-native end to end:** one runtime for the dev server, Tailwind, TypeScript, tests, and the build
- 📦 **One-file offline artifact:** `prezzer build` bakes markup, styles, scripts, images, and web fonts into a single HTML file
- 🎭 **Presenter chrome built in:** speaker notes, a live grid of every slide, shortcut help, an act-aware progress rail, rollout badges, and a key that covers the screen
- 🖥️ **Presenter view:** press `p` for a second window with notes, a preview of the next beat, and a talk timer. The one HTML file plays both roles, even from `file://`
- 🖨️ **PDF without dependencies:** open the artifact with `?print` and the browser's print dialog exports every slide as a fully revealed page
- 🎥 **Video export:** `prezzer render` films the deck frame by frame on a virtual clock into an MP4, transitions, widgets, and embedded clips included, repeatable down to GPU raster noise
- 💫 **Eight slide transitions:** `portal`, `glitch`, `zoom`, `rise`, `spiral`, `morph`, `split`, and `slide`, chosen per slide
- 📝 **Markdown decks:** author text-heavy slides as one `.md` file, with highlighted code and backdrops. Beats derive from `<!-- beat -->` markers and the bake pre-renders everything at build time
- 🔗 **Hash deep links:** `#4.2` reopens slide four mid-reveal, and refresh resumes exactly where you were
- 🧨 **Deny mode:** one keypress flips slides that read `useDenyMode()` into their authored failure-path variant, made for live security demos
- 🖱️ **Keyboard, touch, and widgets:** all three advance through the same ordering guarantees, and self-timed demos can claim the spacebar before the deck moves
- 🛟 **One bad slide stays one bad slide:** a component that throws shows an error card in its place, and the talk goes on
- ♿ **Accessibility that ships:** reduced-motion support, screen-reader slide announcements, focus-restoring overlays, and unrevealed beats stay out of the accessibility tree

## ⚡ Quick Start

```bash
bun create prezzer my-talk
cd my-talk
bun dev
```

That is the entire development setup. `bun dev` runs the Prezzer dev server: hot reload for React and TypeScript, Tailwind through Bun's native plugin, and `public/` assets served in dev. The bake inlines only assets referenced by literal paths, and warns when one isn't.

When the deck is ready:

```bash
bun run check
bun run build
```

`dist/index.html` contains the complete presentation. Open it from `file://`, attach it to an email, or put it on any static host.

## 🤖 Agent Fast Path

Building with Claude Code or another coding agent? One command teaches it the whole system: the authoring workflow, the full API reference, and the gotchas we hit so your agent doesn't have to.

```bash
npx skills add hyperb1iss/prezzer
```

No installer handy? Paste [skills/prezzer/SKILL.md](skills/prezzer/SKILL.md) at your agent. It links everything else it needs.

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

`<Beat at={n}>` gates content on the slide's current beat, and `useBeat()` drives diagrams, counters, and any scene whose whole state changes together. Slides group into acts that color the progress rail and grid overview.

<p align="center">
  <img src="docs/images/hello-beats.png" alt="A beats slide with three revealed lines, act header, creed chip, and stat rail" width="85%">
</p>

## 🎪 Present Like You Mean It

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

Page up and page down mean presenter clickers work out of the box.

Touch works everywhere the keyboard does: swipe to navigate, tap the edges to step, tap the center to advance. Imperative widgets register with the deck and claim the next advance before the slide moves on, so live demos run on your cue, not on a timer.

<p align="center">
  <img src="docs/images/hello-deny.png" alt="Deny mode showing a glowing DENIED state with the speaker notes overlay open" width="85%">
</p>

## 📦 One File, Fully Offline

```bash
prezzer build
```

```
prezzer baking index.html
baked in 11 remote files (214.9 KB) from api.fontshare.com, fonts.googleapis.com, fonts.gstatic.com, cdn.fontshare.com
✓ dist/index.html · 747.7 KB · 309ms · one file, works offline
```

The build compiles the deck with Bun's browser bundler and embeds every referenced `public/` asset, linked web fonts included. The file needs no server, and it looks the same when the network disappears. Pass `--keep-remote` to leave linked stylesheets on their CDNs.

## 🎥 Film It

```bash
bun add -d playwright-core
bunx playwright-core install --only-shell chromium
prezzer render --slides 2-6 --scale 2
```

`prezzer render` plays the deck in headless Chromium on a virtual clock and pipes every frame into ffmpeg, so the MP4 holds exactly what the browser draws: slide transitions, beat reveals, push widgets running to completion, and embedded `<video>` clips in sync. Timers, animations, and media all answer to the film clock, so every rerun and every parallel capture worker sees the same page state frame for frame; the pixels match too, apart from occasional GPU raster noise on glows. `--scale 2` films 4K from the 1920x1080 stage, `--hold` sets seconds per beat, and a JSON timeline sets them per slide or per beat. Point it at a built `dist/index.html` to film a deck as it shipped, or at the source entry to bake first. The command needs `playwright-core` and ffmpeg; `prezzer dev` and `prezzer build` never load either.

Prezzer components make a license-free graphics layer for any video too: build title cards, captions, and end cards as a deck, then render them. The full guide is [skills/prezzer/references/render.md](skills/prezzer/references/render.md).

## 🌌 Themes and Layouts

```bash
bun create prezzer my-talk --theme blueprint
```

`silk-circuit` is the default: deep space, electric purple, neon cyan, and a glow that survives washed-out projectors. `silk-dawn`, `blueprint`, `signal`, `phosphor`, `conservatory`, `riso`, and `noir` each bring their own type, figure, and grounds, all held to readable contrast by the test suite. Override only what your talk needs:

```tsx
import { blueprint, createTheme, Deck } from "prezzer";

const theme = createTheme({ colors: { accent: "#ff7a59" } }, blueprint);

<Deck slides={slides} theme={theme} />;
```

Layouts take the theme with them:

```tsx
import { Code, Cover, Points } from "prezzer/layouts";

<Cover title="tides" subtitle="why the sea moves" />;
<Points title="two bulges" items={["near side", "far side"]} reveal />;
<Code title="the model" language="python" code={source} focus={["1-3", "7"]} />;
```

<p align="center">
  <img src="docs/images/layouts.png" alt="Six layouts in six themes: focused code, cards, a comparison, big numbers, a quotation, and a section break" width="85%">
</p>

Components read the active theme with `useDeckTheme()`, and every token doubles as a `--prezzer-*` CSS custom property. Spring presets and reveal variants live in `prezzer/motion`, and every transition respects `prefers-reduced-motion`. The full token list is in the [theming reference](skills/prezzer/references/theming.md).

## 🧩 Packages

| Package                                     | What it does                                                                                                                                    |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [`prezzer`](packages/engine)                | The React engine: deck shell, presenter chrome, themes, layouts, motion primitives, widget registry, and the `prezzer` CLI (dev, build, render) |
| [`create-prezzer`](packages/create-prezzer) | Powers `bun create prezzer` and owns the starter deck                                                                                           |
| [`examples/hello`](examples/hello)          | The reference deck. Exercises the published package boundary and the complete build path                                                        |
| [`examples/demo`](examples/demo)            | The showcase deck. Prezzer presenting itself, deployed to [GitHub Pages](https://hyperb1iss.github.io/prezzer/) by CI                           |

The built-in chrome is framework-free CSS. Decks can use Tailwind, vanilla CSS, CSS modules, or any other styling approach without changing the engine.

## 📚 Learn the System

- [Deck authoring](docs/deck-authoring.md): slides, acts, beats, widgets, themes, and fonts
- [Engine package](packages/engine/README.md): entry points and the build CLI
- [Scaffolder package](packages/create-prezzer/README.md): `bun create prezzer` options
- [Release process](docs/releasing.md): trusted publishing via GitHub OIDC
- [Security policy](SECURITY.md)

## 💜 Contributing

```bash
bun install
bun run check
bun run build
```

A clean clone needs Bun and those three commands. That's the whole contributor setup. Read the [contributing guide](CONTRIBUTING.md) for the development loop and change-shape expectations.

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
