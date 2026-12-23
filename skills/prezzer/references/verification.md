# Verification

The built `dist/index.html` is the product. Dev-mode behavior is a draft. Several things, asset serving and font loading among them, genuinely differ between `bun dev` and the artifact, so a deck is only verified when the _built file_ has been driven end to end.

## Gates

```bash
bun run check   # format, lint, typecheck
bun run build   # prezzer build → dist/index.html
```

Run the narrow gate while editing; run both before handing off.

## CLI

Run these through the starter's scripts, or as `bunx prezzer <command>` from the deck's directory.

`prezzer dev [entry] [--port <n>] [--host <name>]` is the hot-reload dev server that also serves `public/`, on `127.0.0.1:1609` by default (1609 because 16:9). `--port` beats `$BUN_PORT`/`$PORT`/`$NODE_PORT`, which beat the default; `--host` exposes beyond loopback. When the default port is busy the server walks up to nine ports forward; an explicit `--port` fails instead of walking. The starter's `bun dev` script runs this.

`prezzer build [entry] [--outdir <dir>] [--no-minify] [--keep-remote]` defaults to `index.html` and `dist`. `--outdir` must be inside the project and can't contain the entry. Use `--no-minify` when diagnosing what landed in the artifact. `--keep-remote` skips fetching remote stylesheets and fonts (below). `prezzer --version` (or `-v`) prints the engine version, and `--help` works with or without a command.

`prezzer render [deck]` films the deck into an MP4 on a virtual clock; it needs `playwright-core` and ffmpeg, and [render.md](render.md) covers setup and timing. A short render (`bunx prezzer render --slides 2-3 --hold 1`) doubles as a reviewable recording of transitions and widgets.

## The built-file pass

Open `dist/index.html` from `file://` and drive:

- every slide **forward and backward** (backing up re-hides beats; previous-slide lands fully revealed),
- every widget (space starts it, next space advances),
- deny mode (`d`) on every slide that has a failure variant,
- speaker notes (`n`) and the grid (`g`, click a card to jump),
- a hash deep link (`#4.2`, where the beat suffix is 0-indexed, so that's slide four with two reveals fired; refresh, confirm resume),
- **networking off once.** The artifact must present with zero network. The last line of the build says `works offline` when nothing it can see loads from the network; otherwise a warning names every host the file still loads from.

## Browser screenshot pass

Use a real browser at the target projector ratio (1920×1080). Screenshot at minimum: the title slide, the densest content slide, the grid overview, the notes overlay, deny mode, and each interactive demo's mid and final states. Navigate by loading `dist/index.html#N.B` URLs. A positional hash beats simulating keypresses for reproducibility (remember the beat suffix `B` is 0-indexed).

agent-browser operational notes: load the current agent-browser skill and follow its workflow rather than improvising. Daemons can be shared across concurrent agents, so use an isolated session or daemon namespace of your own. Diagnose a wedged browser with `agent-browser doctor`; destructive repair only happens through its explicit `--fix` path. Close only your own session when done, and run screenshot loops as one long-timeout foreground command, not many short ones.

## Gotcha: plain `bun index.html` swallows runtime `public/` fetches

**Symptom:** images, fetched JSON, or CSS-referenced fonts under `public/` render broken in dev but work in the built file. The tell in `curl` is that the request comes back as the page:

```
$ curl -sI http://localhost:3000/art/x.png | grep -i content-type
content-type: text/html;charset=utf-8
```

**Cause:** serving the entry directly (`bun index.html`) SPA-fallbacks every unmatched path to the page, and the engine's bundler plugin only covers bundler-time resolution (imports, inlining at bake). Runtime HTTP requests for rooted paths have no `public/` convention there.

**Fix:** serve with `prezzer dev`. The starter's `bun dev` script already does. It wraps the same HTML entry in `Bun.serve` with hot reload and serves unmatched paths from `public/` through Bun's directory routes, which handle ETag/304 revalidation and Range requests and reject non-canonical paths (verified on Bun 1.4.4 and 1.5.0: app and HMR chunks serve, assets return correct MIME types with ETags, misses and `..` traversal 404). The directory route is wired at startup, so a `public/` created while the server runs needs one dev restart. The startup line says which mode you're in. Root-absolute CSS references like `url(/fonts/x.woff2)` resolve through `prezzer/bun-plugin` in dev too, so self-hosted fonts work the same in dev and in the artifact.

`public/` itself may be a symlink, and so may anything in it. One difference: the bake follows every link, while the dev server on Bun 1.5 returns 404 for a link inside `public/` that points outside it.

## Remote stylesheets and fonts are baked in

`prezzer build` fetches every stylesheet the page loads from the network (a `<link rel="stylesheet">` or a CSS `@import`), then the fonts and images those stylesheets load, and writes it all into the file. A Google Fonts or Fontshare link needs nothing else to work offline. Remote `url(...)` references in the deck's own CSS are fetched the same way.

- Each font face keeps its woff2 source only. Subsets are dropped when their `unicode-range` covers no character found in the built file or in an inlined text or JSON asset; Latin and icon ranges always stay. A deck that shows other scripts typed or fetched at runtime should name a few of those characters in any string in its source, or self-host the font.
- A variable font that arrives as one rule per weight is embedded once, with the weights merged into a range (`font-weight: 400 700`).
- A request that fails or takes more than ten seconds never fails the build. The reference stays remote, and the build says which host did not deliver. Run the build again when the network is back.
- An `integrity` attribute is checked before the stylesheet is used.
- `--keep-remote` turns all of this off.

Scripts, and images or video named in JSX or markup, are not fetched. Put those in `public/`.

## Gotcha: the bake inlines only literal asset paths

`prezzer build` inlines a `public/` asset by string-matching its rooted path (`/art/x.png`) against the built output. Literal paths anywhere (JSX, CSS, even a `fetch("/shots/a.json")` string) get inlined as data URIs. `./art/x.png` counts too, and a query or fragment is allowed (`/art/icons.svg#play`, `` `/data.json?t=${Date.now()}` ``). Only whole paths match, so `https://example.com/art/x.png` and `/art/x.png.webp` are left alone, but a slide that shows the exact path as text shows a data URI instead.

A path built at runtime (`` `/art/${id}.png` `` or `` `${base}/art/x.png` ``) never matches and breaks offline while dev keeps working. The build warns about each `public/` file that nothing names. Keep asset paths literal, or build a literal-path manifest object and index into it.

## Gotcha: layout inside beats

`<Beat>` wrappers are motion-transformed, which makes them the containing block for absolutely-positioned children. `bottom`-anchored children land at the wrapper's flow position, not the slide bottom. Give absolute children explicit `top`/`left`, or better, use flow layout for stacked groups.

## Gotcha: positional hashes drift from outline ids

`#16` is the sixteenth slide, not outline id `S16`. When an outline skips numbers, position and id diverge. Navigate and screenshot by position, and get the position from the grid or the number at the bottom right when unsure. The beat suffix is 0-indexed on top of the 1-indexed slide (`#16.2` = the notes overlay's `beat 3/N`); see [api.md](api.md).
