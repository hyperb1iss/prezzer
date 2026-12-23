# Brand

The z in prezzer is a stage. The top bar is the lighting rig, the diagonal is a beam that widens as it falls, and the bottom bar is the floor. The banner and the social card are that same z at full width, with the name standing in the light.

<p>
  <img src="icon.svg" alt="The prezzer icon" width="120">
</p>

| File                                           | Use it for                                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------------------- |
| [`icon.svg`](icon.svg), [`icon.png`](icon.png) | Favicons, avatars, and anywhere square. It carries its own dark tile              |
| [`wordmark.svg`](wordmark.svg)                 | The name on a dark background                                                     |
| [`wordmark-light.svg`](wordmark-light.svg)     | The name on a light background                                                    |
| [`banner.svg`](banner.svg)                     | READMEs. It moves to the next built-in theme every 2.5 seconds and loops after 20 |
| [`banner-still.svg`](banner-still.svg)         | The same banner for people who prefer reduced motion                              |
| [`social-preview.png`](social-preview.png)     | Link previews and the GitHub social card. [`card.svg`](card.svg) is its source    |

## Colors

| Part          | On dark   | On light  |
| ------------- | --------- | --------- |
| Ground        | `#0a0a12` | `#faf8ff` |
| Letters       | `#f0f0f5` | `#2b2540` |
| Rig and floor | `#e135ff` | `#7e2bd5` |
| Beam          | `#80ffea` | `#006e72` |

These are the `silk-circuit` and `silk-dawn` themes, read from the engine.

Keep the beam a different color from the bars, because a one-color z loses the idea. Leave clear space around the name of at least the height of one z bar. Write the name in lowercase when it stands alone, and as Prezzer in a sentence.

## Changing it

Every image here comes from [`generate.ts`](generate.ts):

```bash
bun install
bun docs/brand/generate.ts
```

The two PNG files need Playwright's Chromium (`bunx playwright-core install --only-shell chromium` in `packages/engine`). [`outlines.json`](outlines.json) holds the letter shapes, traced from Clash Display Bold and Satoshi Bold, so the SVGs need no fonts. The z is our own drawing.

After changing `social-preview.png`, upload it again under **Settings → General → Social preview** on GitHub, which has no API for it.
