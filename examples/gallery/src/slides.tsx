import {
  type ActDef,
  blueprint,
  conservatory,
  noir,
  phosphor,
  riso,
  type SlideDef,
  signal,
  silkCircuit,
  silkDawn,
  type Theme,
} from 'prezzer'
import {
  Cards,
  Code,
  Compare,
  Cover,
  Numbers,
  Points,
  Section,
  Split,
  Statement,
  Steps,
} from 'prezzer/layouts'
import type { ReactNode } from 'react'

const deckSource = `import { Deck } from 'prezzer'
import { Cover, Points } from 'prezzer/layouts'

const Bulges = () => (
  <Points title="two bulges" items={['near side', 'far side']} reveal />
)

const slides = [
  { id: 'S1', title: 'tides', component: () => <Cover title="tides" /> },
  { id: 'S2', title: 'two bulges', beats: 3, component: Bulges },
]

export const App = () => <Deck slides={slides} />`

const session = `$ bun create prezzer tides --theme phosphor
$ cd tides
$ bun dev

# talk ready? bake it into one file
$ bun run build

# and film it, if the room is somewhere else
$ bunx prezzer render`

interface Look {
  theme: Theme
  title: string
  subtitle: string
  slides: { title: string; beats?: number; render: () => ReactNode }[]
}

const looks: Look[] = [
  {
    theme: silkCircuit,
    title: 'silk circuit',
    subtitle: 'electric on deep space. the default, tuned for dark rooms.',
    slides: [
      {
        title: 'a deck is a component',
        beats: 4,
        render: () => (
          <Code
            title="a deck is a component"
            language="tsx"
            code={deckSource}
            focus={['4-6', '8-11', '13']}
          />
        ),
      },
      {
        title: 'three ways to move a slide',
        beats: 4,
        render: () => (
          <Cards
            title="three ways to move a slide"
            reveal
            items={[
              { title: 'beats', body: 'each press of space reveals the next thing on the slide.' },
              {
                title: 'widgets',
                body: 'a live demo takes the spacebar first, then hands it back.',
              },
              { title: 'deny', body: 'press d to show what happens when it goes wrong.' },
            ]}
          />
        ),
      },
    ],
  },
  {
    theme: silkDawn,
    title: 'silk dawn',
    subtitle: 'the same circuit in daylight, for bright rooms and handouts.',
    slides: [
      {
        title: 'from idea to file',
        beats: 5,
        render: () => (
          <Steps
            title="from idea to file"
            reveal
            items={[
              { title: 'write', body: 'slides are React components, or one markdown file.' },
              {
                title: 'rehearse',
                body: 'hot reload while you edit, presenter window while you talk.',
              },
              { title: 'bake', body: 'one HTML file with everything inside, fonts included.' },
              { title: 'send', body: 'it opens from an email attachment, offline.' },
            ]}
          />
        ),
      },
      {
        title: 'what the room gets',
        beats: 3,
        render: () => (
          <Compare
            title="what the room gets"
            reveal
            before={{
              title: 'exported slides',
              items: ['screenshots of the demo', 'fonts if you are lucky', 'a wifi password'],
            }}
            after={{
              title: 'a baked deck',
              items: [
                'the demo itself, running',
                'the type you designed with',
                'one file, no network',
              ],
            }}
          />
        ),
      },
    ],
  },
  {
    theme: blueprint,
    title: 'blueprint',
    subtitle: 'cyanotype ground and chalk linework, for how things fit together.',
    slides: [
      {
        title: 'why blueprints are blue',
        render: () => (
          <Split
            title="why blueprints are blue"
            ratio="3:2"
            left={
              <p>
                iron salts brushed on paper turn insoluble blue wherever light reaches them. ink on
                a tracing blocks the light, the unexposed salts wash out in water, and the drawing
                is left in white.
              </p>
            }
            right={
              <p style={{ color: 'var(--prezzer-color-accent)' }}>
                John Herschel worked it out in 1842. he wanted a way to copy his notes.
              </p>
            }
          />
        ),
      },
      {
        title: 'numbers on the drawing',
        beats: 4,
        render: () => (
          <Numbers
            title="the sheet you are drawing on"
            reveal
            items={[
              { value: '1920', label: 'pixels wide', detail: 'write sizes once, for every screen' },
              { value: '1080', label: 'pixels tall', detail: 'the canvas scales as a whole' },
              { value: '16:9', label: 'by default', detail: 'or set designWidth and designHeight' },
            ]}
          />
        ),
      },
    ],
  },
  {
    theme: signal,
    title: 'signal',
    subtitle: 'black grotesk on a yellow field. for one idea and a big room.',
    slides: [
      {
        title: 'say it big',
        render: () => <Statement>if the back row can’t read it, it isn’t on the slide.</Statement>,
      },
      {
        title: 'cut until it hurts',
        beats: 4,
        render: () => (
          <Points
            title="cut until it hurts"
            reveal
            items={[
              'one idea per slide',
              'say the rest out loud',
              'leave the room with a question',
            ]}
          />
        ),
      },
    ],
  },
  {
    theme: phosphor,
    title: 'phosphor',
    subtitle: 'an amber tube and dot-matrix headlines, for terminals and war stories.',
    slides: [
      {
        title: 'a whole talk from the shell',
        render: () => (
          <Code title="a whole talk from the shell" language="bash" code={session} numbered />
        ),
      },
      {
        title: 'ports',
        render: () => (
          <Numbers
            items={[
              { value: '1609', label: 'the dev server’s port', detail: '16:09, like the canvas' },
            ]}
          />
        ),
      },
    ],
  },
  {
    theme: conservatory,
    title: 'conservatory',
    subtitle: 'glasshouse green, pollen and hibiscus, set in an inked serif.',
    slides: [
      {
        title: 'to make a prairie',
        render: () => (
          <Statement by="Emily Dickinson">
            To make a prairie it takes a clover and one bee, one clover, and a bee, and revery.
          </Statement>
        ),
      },
      {
        title: 'three layers of a planting',
        beats: 4,
        render: () => (
          <Cards
            title="three layers of a planting"
            reveal
            items={[
              { title: 'canopy', body: 'the few tall things that set the scale.' },
              { title: 'middle', body: 'the shapes people remember afterwards.' },
              { title: 'ground', body: 'what holds it together, all year round.' },
            ]}
          />
        ),
      },
    ],
  },
  {
    theme: riso,
    title: 'riso',
    subtitle: 'two spot inks, slightly out of register, on cool stock.',
    slides: [
      {
        title: 'two inks make three',
        beats: 4,
        render: () => (
          <Cards
            title="two inks make three"
            reveal
            items={[
              { title: 'blue', body: 'the first drum. carries the type.' },
              { title: 'pink', body: 'the second drum. carries the shout.' },
              { title: 'both', body: 'overlap them and a purple turns up for free.' },
            ]}
          />
        ),
      },
      {
        title: 'part two',
        render: () => <Section title="print it anyway" subtitle="add ?print to any deck’s URL" />,
      },
    ],
  },
  {
    theme: noir,
    title: 'noir',
    subtitle: 'black, white, and tall capitals. for title cards and tension.',
    slides: [
      {
        title: 'act two',
        render: () => <Section number="2" title="the plan goes wrong" />,
      },
      {
        title: 'your turn',
        render: () => <Statement>pick a look. change everything. make it yours.</Statement>,
      },
    ],
  },
]

export const acts: ActDef[] = looks.map(({ title }, index) => ({
  number: index + 1,
  title,
}))

export const slides: SlideDef[] = looks.flatMap(({ theme, title, subtitle, slides: extra }, look) =>
  [
    {
      title,
      render: () => <Cover title={title} subtitle={subtitle} meta={`--theme ${theme.name}`} />,
    },
    ...extra,
  ].map(({ render, ...slide }, index) => ({
    ...slide,
    id: `${theme.name}-${index + 1}`,
    act: look + 1,
    theme,
    component: render,
  }))
)
