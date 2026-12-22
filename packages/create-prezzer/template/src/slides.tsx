import { type ActDef, Beat, type SlideDef } from 'prezzer'
import { SlideHeader } from 'prezzer/chrome'
import { Cover, Points, Statement } from 'prezzer/layouts'

const title = '{{title}}'

function TitleSlide() {
  return <Cover title={title} subtitle="press space to begin" />
}

function PointsSlide() {
  return (
    <Points
      act={1}
      title="layouts do the usual things"
      items={['a title', 'a few short lines', 'one press of space for each']}
      reveal
    />
  )
}

/** A slide is any component: Tailwind here, your own CSS, canvas, a live demo. */
function CustomSlide() {
  return (
    <div className="h-full w-full px-28 py-24 text-5xl leading-tight">
      <SlideHeader act={1} title="and you do the rest" />
      <p>start with the shape of the idea.</p>
      <Beat at={1} className="mt-10">
        <p className="text-secondary">reveal the part that changes the room.</p>
      </Beat>
      <Beat at={2} className="mt-10">
        <p className="text-accent">land the point, then move.</p>
      </Beat>
    </div>
  )
}

function FinalSlide() {
  return <Statement>now make it yours.</Statement>
}

export const acts: ActDef[] = [
  { number: 0, title: 'hello' },
  { number: 1, title: 'idea' },
  { number: 2, title: 'go' },
]

export const slides: SlideDef[] = [
  {
    id: 'S1',
    title,
    act: 0,
    transition: 'zoom',
    notes: ['welcome everyone', 'say why this story matters now'],
    component: TitleSlide,
  },
  {
    id: 'S2',
    title: 'layouts do the usual things',
    act: 1,
    beats: 4,
    transition: 'rise',
    notes: ['press p for the presenter window, g for the grid'],
    component: PointsSlide,
  },
  {
    id: 'S3',
    title: 'and you do the rest',
    act: 1,
    beats: 3,
    notes: ['space advances one beat at a time'],
    component: CustomSlide,
  },
  {
    id: 'S4',
    title: 'now make it yours',
    act: 2,
    transition: 'portal',
    notes: ['finish on the invitation'],
    component: FinalSlide,
  },
]
