# {{title}}

A [Prezzer](https://github.com/hyperb1iss/prezzer) deck built with Bun and React.

```bash
bun install
bun dev
```

Edit `src/slides.tsx`, change the look in `src/theme.ts`, then press space to move through slides and beats. Press `?` for the full keyboard map, `g` for the grid, `p` for the presenter window, and `f` for fullscreen.

```bash
bun run check
bun run build
```

The build is one self-contained file at `dist/index.html`, ready to present offline or hand to anyone. Files in `public/` (images, fonts, data) are served in dev and inlined into the artifact when referenced by literal rooted paths like `/art/hero.png`.

The theme's fonts load from the stylesheet links in `index.html`. The build embeds them, so the finished file keeps its typography with no network.
