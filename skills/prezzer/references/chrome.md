# Presenter chrome

```tsx
import {
  CreedChip,
  SlideArt,
  SlideHeader,
  Starfield,
  StatRail,
} from "prezzer/chrome";
```

Two kinds of chrome. **Shell-owned** pieces render automatically: `SpeakerNotes` (`n`), `GridOverview` (`g`; a live preview per slide, arrows move card focus, typed digits + `enter` jump), `ShortcutHelp` (`?`), `ProgressRail`, and the `RolloutBadge` stamped from `SlideDef.badge`. Grid and help are exclusive modals; notes stay pinned across them. Covering the screen from the presenter window closes either one; in the deck window, `b` does nothing until the modal is closed. A preview mounts the real slide component with its motion stilled and its media silent and paused; effects that run on mount still run, so give a deck with side effects `gridPreviews={false}`. **Author-placed** pieces go inside slide components. Most of them read the deck context, so they only work under `<Deck>` (or a manual `DeckProvider`). `SlideArt` and `StatRail` don't, and render anywhere.

Built-in chrome is plain CSS shipped by `prezzer/styles.css`, and it never depends on the deck's styling system. Deck content is free to use Tailwind (the starter wires `bun-plugin-tailwind`), vanilla CSS, or anything else.

## SlideHeader

```tsx
<SlideHeader
  act={2}
  title="the control plane"
  tag="war story"
  creeds={["SHOW THE CHANGE"]}
/>
```

| Prop     | Type        | Notes                                                                           |
| -------- | ----------- | ------------------------------------------------------------------------------- |
| `act`    | `number?`   | Names and colors the eyebrow from the matching `ActDef`; omit for a title alone |
| `title`  | `ReactNode` | Display-font slide title                                                        |
| `tag`    | `string?`   | Small `highlight` tag before the act label                                      |
| `creeds` | `string[]?` | Rendered as `CreedChip`s on the right                                           |

The standard content-slide opener: act eyebrow, display title, creed chips right.

## StatRail

```tsx
<StatRail
  stats={[
    { value: "361 KB", label: "one file" },
    { value: "0", label: "servers" },
  ]}
/>
```

Stat callouts in the theme's `accent`, stacked along the right edge with a staggered entrance. `stats` is `{ value: string; label: string }[]`.

## CreedChip

`{ label: string; color?: string }`. An outlined chip for a design creed, `primary` by default. Use it (or a small custom chip) for badges in running text.

## RolloutBadge

The shell renders this automatically from `SlideDef.badge`; import it directly only in custom chrome. `{ status: string; color?: string; filled?: boolean }`. The built-in vocabulary styles: `GA` (`success`, filled), `DEV ONLY` (`highlight`, filled), `NOT ROLLED OUT` (`primary`, outline), `COMING SOON` (`secondary`, outline), `IN FLIGHT` (`highlight`, outline). Any other string renders a `primary` outline; override with `color`/`filled`.

It is a **corner stamp**, absolutely positioned top-right of the canvas. For a badge inside a card or sentence, use `CreedChip` or a custom inline chip instead.

## Starfield

```tsx
<div className="relative h-full w-full">
  <Starfield count={48} />
  {/* content */}
</div>
```

`{ count?: number; className?: string; palette?: string[] }`. Defaults: 32 stars, `secondary`, `primary`, and `accent` from the theme. Star positions are seeded, not random, so renders are deterministic, and the field goes fully still under `prefers-reduced-motion`. It fills its nearest positioned ancestor, so give the parent `position: relative`.

## SlideArt

```tsx
<SlideArt src="/art/control-plane.png" scrim="left" opacity={0.9} />
```

| Prop       | Type                                      | Default    | Notes                                                                                                                                                        |
| ---------- | ----------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src`      | `string`                                  | required   | Any image URL; a rooted `public/` path is the offline-safe convention (the bake inlines it). See the dev-server gotcha in [verification.md](verification.md) |
| `position` | `string`                                  | `"center"` | CSS `object-position`                                                                                                                                        |
| `opacity`  | `number`                                  | `1`        |                                                                                                                                                              |
| `scrim`    | `"left" \| "right" \| "bottom" \| "none"` | `"none"`   | Gradient in the theme's `scrim` over one edge so slide text stays readable                                                                                   |
| `fit`      | `"cover" \| "contain"`                    | `"cover"`  | `contain` keeps the whole illustration                                                                                                                       |

Full-bleed art layer behind slide content with a slow Ken Burns drift. The scrim covers the named edge to make text readable there. Put text **on** the scrimmed edge and keep the image's subject opposite it.

## CSS class inventory

Everything the engine styles uses the `prezzer-` prefix (plus the shell's `slide-viewport`, `slide-canvas`, `slide-canvas-wrapper`, `slide-container`, `scanlines`, and the `data-token` attributes that color highlighted code). Target these from deck CSS only to _extend_, never to rebuild what a prop already controls:

- **Chrome on the canvas:** `prezzer-creed-chip`, `prezzer-deny-badge`, `prezzer-progress`, `prezzer-progress-act`, `prezzer-progress-bar`, `prezzer-progress-readout`, `prezzer-progress-step`, `prezzer-rollout-badge`, `prezzer-slide-act`, `prezzer-slide-art`, `prezzer-slide-art-edge`, `prezzer-slide-art-image`, `prezzer-slide-art-scrim`, `prezzer-slide-creeds`, `prezzer-slide-eyebrow`, `prezzer-slide-header`, `prezzer-slide-header-copy`, `prezzer-slide-tag`, `prezzer-slide-title`, `prezzer-star`, `prezzer-starfield`, `prezzer-stat`, `prezzer-stat-label`, `prezzer-stat-rail`, `prezzer-stat-value`
- **Overlays and presenter window:** `prezzer-blackout`, `prezzer-grid-act`, `prezzer-grid-caption`, `prezzer-grid-card`, `prezzer-grid-hint`, `prezzer-grid-legend`, `prezzer-grid-list`, `prezzer-grid-meta`, `prezzer-grid-number`, `prezzer-grid-overview`, `prezzer-grid-panel`, `prezzer-grid-preview`, `prezzer-grid-title`, `prezzer-help-hint`, `prezzer-help-list`, `prezzer-help-overlay`, `prezzer-help-panel`, `prezzer-help-row`, `prezzer-help-title`, `prezzer-overlay`, `prezzer-presenter`, `prezzer-presenter-body`, `prezzer-presenter-button`, `prezzer-presenter-clock`, `prezzer-presenter-connection`, `prezzer-presenter-elapsed`, `prezzer-presenter-flag`, `prezzer-presenter-footer`, `prezzer-presenter-frame`, `prezzer-presenter-header`, `prezzer-presenter-label`, `prezzer-presenter-notes`, `prezzer-presenter-notes-empty`, `prezzer-presenter-position`, `prezzer-presenter-preview`, `prezzer-presenter-side`, `prezzer-presenter-stage`, `prezzer-presenter-time`, `prezzer-presenter-title`, `prezzer-print`, `prezzer-print-hint`, `prezzer-print-page`, `prezzer-speaker-notes`, `prezzer-speaker-notes-header`, `prezzer-speaker-notes-hint`, `prezzer-speaker-notes-list`, `prezzer-speaker-notes-title`, `prezzer-sr-only`
- **Layouts and code:** `prezzer-card`, `prezzer-cards`, `prezzer-code`, `prezzer-code-line`, `prezzer-compare`, `prezzer-compare-after`, `prezzer-compare-before`, `prezzer-cover`, `prezzer-cover-meta`, `prezzer-cover-subtitle`, `prezzer-layout`, `prezzer-layout-body`, `prezzer-number-detail`, `prezzer-number-label`, `prezzer-number-value`, `prezzer-numbers`, `prezzer-picture`, `prezzer-picture-copy`, `prezzer-point`, `prezzer-points`, `prezzer-section`, `prezzer-section-number`, `prezzer-section-subtitle`, `prezzer-split`, `prezzer-statement`, `prezzer-step`, `prezzer-step-number`, `prezzer-steps`
- **Backdrop and markdown:** `prezzer-backdrop`, `prezzer-markdown-chunk`, `prezzer-markdown-slide`
- **Stills, crash card, empty deck:** `prezzer-empty-deck`, `prezzer-slide-crash`, `prezzer-slide-crash-title`, `prezzer-slide-frame`, `prezzer-still`
