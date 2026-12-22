import type { ReactNode } from 'react'
import type { BackdropKind } from '../theme/tokens'
import { arc, exitPoint, polar, range, wedge } from './geometry'

/**
 * Each figure is an exact construction on the 1920x1080 canvas: one focal
 * point right of center, with the left half kept clear for type. Colors
 * come from `fill-*` and `ink-*` classes that read the theme, and motion
 * lives in the stylesheet, so a figure at rest is its finished drawing.
 */

/** Seconds as an inline custom property the stylesheet uses for loop length. */
const loop = (seconds: number) => ({ '--loop': `${seconds}s` }) as React.CSSProperties
const order = (index: number) => ({ '--order': index }) as React.CSSProperties

function At({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}>{children}</g>
}

/** Rings on one center, each carrying an arc that keeps its own time. */
function Orbit() {
  const arcs = [
    { radius: 190, from: 200, to: 470, width: 6, ink: 'ink-secondary', loop: 14 },
    { radius: 270, from: -60, to: 62, width: 26, ink: 'ink-primary', loop: 16 },
    { radius: 350, from: 120, to: 196, width: 10, ink: 'ink-accent', loop: -14 },
    { radius: 430, from: 230, to: 262, width: 44, ink: 'ink-secondary', loop: 20 },
    { radius: 430, from: 268, to: 274, width: 44, ink: 'ink-secondary', loop: 20 },
    { radius: 510, from: 20, to: 152, width: 6, ink: 'ink-primary', loop: -22 },
  ]
  return (
    <At x={1500} y={540}>
      {[190, 270, 350, 430, 510, 590].map((radius) => (
        <circle key={radius} r={radius} className="ink-line" strokeWidth={2} />
      ))}
      <g className="spin" style={loop(-24)}>
        {range(90).map((tick) => {
          const [x1, y1] = polar(tick % 15 === 0 ? 566 : 578, tick * 4)
          const [x2, y2] = polar(590, tick * 4)
          return (
            <path key={tick} d={`M${x1} ${y1}L${x2} ${y2}`} className="ink-muted" strokeWidth={2} />
          )
        })}
      </g>
      {arcs.map(({ radius, from, to, width, ink, loop: seconds }) => (
        <g key={`${radius}-${from}`} className="spin" style={loop(seconds)}>
          <path d={arc(radius, from, to)} className={ink} strokeWidth={width} />
        </g>
      ))}
      <g className="spin" style={loop(-14)}>
        <circle cx={350} r={20} className="fill-accent" />
      </g>
      <g className="spin" style={loop(-22)}>
        <circle cx={-510} r={12} className="fill-highlight" />
      </g>
      <circle r={104} className="fill-primary" />
      <circle r={52} className="fill-background" />
    </At>
  )
}

/** Blades of a folding fan, pivoting on the lower right corner. */
function Fan() {
  const inks = ['fill-primary', 'fill-accent', 'fill-secondary', 'fill-highlight'] as const
  const blades = 15
  const sweep = 96 / blades
  return (
    <At x={1920} y={1080}>
      {range(blades).map((index) => {
        const radius = 1020 - Math.abs(index - 5) * 58
        const from = 177 + index * sweep
        return (
          <g key={index} className="open" style={order(index)}>
            <path
              d={wedge(radius, from, from + sweep - 0.9)}
              className={inks[index % inks.length]}
              opacity={index % 2 === 0 ? 1 : 0.3}
            />
          </g>
        )
      })}
      <circle r={250} className="fill-background" />
      <circle r={210} className="fill-primary" />
    </At>
  )
}

/** A drafting sheet mid-construction: hexagon, tangents, and a turning compass. */
function Draft() {
  const outer = 400
  const hexagon = range(6).map((side) => polar(outer, side * 60))
  const outline = `M${hexagon.map((point) => point.join(' ')).join('L')}Z`
  return (
    <>
      <g className="ink-line" strokeWidth={1} opacity={0.45}>
        <path
          d={range(33)
            .map((column) => `M${column * 60} 0V1080`)
            .join('')}
        />
        <path
          d={range(19)
            .map((row) => `M0 ${row * 60}H1920`)
            .join('')}
        />
      </g>
      <At x={1440} y={540}>
        <g className="ink-secondary" strokeWidth={2} strokeDasharray="28 8 4 8">
          <path d="M-560 0H480M0 -520V520" />
        </g>
        <g className="ink-line" strokeWidth={2}>
          {hexagon.map(([x, y]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r={outer} opacity={0.55} />
          ))}
        </g>
        <g className="ink-primary draw">
          <circle r={outer} strokeWidth={5} pathLength={1} />
          <path d={outline} strokeWidth={5} pathLength={1} style={order(1)} />
          <path
            d={`M${hexagon.map(([x, y]) => `0 0L${x} ${y}`).join('M')}`}
            strokeWidth={2}
            pathLength={1}
            style={order(2)}
          />
          <circle
            r={outer * Math.cos(Math.PI / 6)}
            strokeWidth={2}
            pathLength={1}
            style={order(3)}
          />
        </g>
        {hexagon.map(([x, y]) => (
          <circle
            key={`${x},${y}`}
            cx={x}
            cy={y}
            r={9}
            className="fill-background ink-primary"
            strokeWidth={4}
          />
        ))}
        <g className="spin" style={loop(14)}>
          <path d={`M0 0H${outer}`} className="ink-accent" strokeWidth={5} />
          <circle cx={outer} r={46} className="ink-accent" strokeWidth={5} />
          <circle cx={outer} r={10} className="fill-accent" />
        </g>
        <circle r={14} className="fill-accent" />
        <g className="ink-secondary" strokeWidth={2}>
          <path d={`M${-outer} 440V500M${outer} 440V500M${-outer} 480H${outer}`} />
          <path
            d={`M${-outer + 22} 471L${-outer} 480L${-outer + 22} 489M${outer - 22} 471L${outer} 480L${outer - 22} 489`}
          />
        </g>
      </At>
    </>
  )
}

type Tile = readonly [
  shape: 'quarter' | 'half' | 'disc' | 'square' | 'stripes',
  ink: string,
  turn: number,
]

/** Tiles on a strict 270 grid that snap round a quarter turn at a time. */
function Blocks() {
  const size = 270
  const shapes: Record<Tile[0], ReactNode> = {
    quarter: <path d={`M0 0H${size}A${size} ${size} 0 0 1 0 ${size}Z`} />,
    half: <path d={`M0 0V${size}A${size / 2} ${size / 2} 0 0 0 0 0Z`} />,
    disc: <circle cx={size / 2} cy={size / 2} r={size / 2} />,
    square: <path d={`M0 0H${size}V${size}H0Z`} />,
    stripes: (
      <path
        d={range(5)
          .map((bar) => `M0 ${bar * 54}h${size}v27H0Z`)
          .join('')}
      />
    ),
  }
  const tiles: readonly (Tile | null)[] = [
    null,
    ['quarter', 'fill-primary', 1],
    ['square', 'fill-accent', 0],
    ['quarter', 'fill-secondary', 2],
    ['disc', 'fill-primary', 0],
    ['stripes', 'fill-primary', 0],
    ['stripes', 'fill-primary', 1],
    ['quarter', 'fill-accent', 3],
    ['quarter', 'fill-secondary', 0],
    ['half', 'fill-accent', 0],
    ['square', 'fill-secondary', 0],
    ['quarter', 'fill-primary', 2],
  ]
  return (
    <At x={1920 - size * 3} y={0}>
      {tiles.map((tile, index) => {
        if (!tile) return null
        const [shape, ink, turn] = tile
        return (
          <g
            // biome-ignore lint/suspicious/noArrayIndexKey: tiles are a fixed grid
            key={index}
            className={ink}
            transform={`translate(${(index % 3) * size} ${Math.floor(index / 3) * size}) rotate(${turn * 90} ${size / 2} ${size / 2})`}
          >
            <g className="turn" style={order(index)}>
              {shapes[shape]}
            </g>
          </g>
        )
      })}
    </At>
  )
}

/** A globe drawn only in scan bars, its broken surface sliding past. */
function Raster() {
  const radius = 470
  const pitch = 24
  const surface = [90, 26, 210, 40, 36, 18, 150, 62, 24, 30, 260, 34]
  const period = surface.reduce((sum, length) => sum + length, 0)
  return (
    <At x={1450} y={540}>
      {range(Math.floor((radius * 2) / pitch)).map((row) => {
        const y = -radius + pitch * (row + 0.5)
        const half = Math.round(Math.sqrt(radius * radius - y * y))
        const shift = (row * 137) % period
        return (
          <g key={row}>
            <path d={`M${-half} ${y}H${half}`} className="ink-line" strokeWidth={4} />
            <path
              d={`M${-half} ${y}H${half}`}
              className={`scan ${row % 9 === 4 ? 'ink-secondary' : 'ink-primary'}`}
              strokeWidth={13}
              strokeDasharray={surface.join(' ')}
              strokeDashoffset={shift}
              style={
                { ...loop(11), '--from': shift, '--to': shift - period } as React.CSSProperties
              }
            />
          </g>
        )
      })}
      <circle r={radius + 34} className="ink-primary" strokeWidth={3} />
    </At>
  )
}

/** The ribs of a glasshouse, nested round a low sun. */
function Arches() {
  const base = 1080
  const spring = 640
  return (
    <At x={1470} y={0}>
      {range(6).map((index) => {
        const radius = 490 - index * 66
        const rib = `M${-radius} ${base}V${spring}A${radius} ${radius} 0 0 1 ${radius} ${spring}V${base}`
        const filled = index % 2 === 1
        return (
          <path
            key={radius}
            d={rib}
            className={`rib ${filled ? 'fill-elevated' : 'fill-background'} ${index % 3 === 0 ? 'ink-secondary' : 'ink-line'}`}
            strokeWidth={index % 3 === 0 ? 5 : 3}
            style={order(index)}
          />
        )
      })}
      <g className="ink-line" strokeWidth={3}>
        {range(7).map((index) => {
          const [x1, y1] = polar(160, 180 + index * 30)
          const [x2, y2] = polar(490, 180 + index * 30)
          return <path key={index} d={`M${x1} ${spring + y1}L${x2} ${spring + y2}`} />
        })}
      </g>
      <g className="rise">
        <circle cy={spring} r={104} className="fill-primary" />
      </g>
      {[-1, 1].map((side) =>
        range(4).map((index) => (
          <path
            key={`${side}-${index}`}
            // A leaf is the overlap of two equal circles.
            d="M0 0A150 150 0 0 1 0 -190A150 150 0 0 1 0 0Z"
            transform={`translate(0 ${base}) rotate(${side * (16 + index * 21)}) scale(${1.9 - index * 0.2})`}
            className={index % 2 === 0 ? 'fill-secondary' : 'fill-accent'}
          />
        ))
      )}
    </At>
  )
}

/** Two spot inks printed out of register, with a halftone ramp under them. */
function Overprint() {
  return (
    <g className="multiply">
      <g className="fill-primary">
        {range(17).flatMap((row) =>
          range(20).map((column) => (
            <circle
              key={`${row}-${column}`}
              cx={1000 + column * 46 + (row % 2) * 23}
              cy={300 + row * 46}
              r={2 + row * 1.25}
              opacity={0.55}
            />
          ))
        )}
      </g>
      <g className="drift" style={loop(12)}>
        <circle cx={1400} cy={430} r={330} className="fill-primary" />
      </g>
      <g className="drift" style={loop(-12)}>
        <circle cx={1640} cy={640} r={330} className="fill-accent" />
        <path
          d={range(6)
            .map((bar) => `M1010 ${842 + bar * 40}h470v20h-470Z`)
            .join('')}
          className="fill-accent"
        />
      </g>
    </g>
  )
}

/** An iris of eight blades, each edge a tangent of the opening. */
function Aperture() {
  const outer = 520
  const opening = 150
  const blades = 8
  const step = 360 / blades
  // The blades overlap clockwise, so every edge runs on past its corner.
  const edges = range(blades).map((blade) => {
    const [x, y] = polar(opening, blade * step)
    const heading = blade * step + 90 + step / 2
    return { corner: [x, y] as const, exit: exitPoint(x, y, heading, outer) }
  })
  const steps = [0.95, 0.2, 0.6, 0.12, 0.78, 0.28, 0.48, 0.06]
  return (
    <At x={1470} y={540}>
      <g className="spin" style={loop(22)}>
        {edges.map(({ corner, exit }, blade) => {
          const next = edges[(blade + 1) % blades] ?? edges[0]
          if (!next) return null
          return (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: blades are positional
              key={blade}
              d={`M${corner.join(' ')}L${next.corner.join(' ')}L${next.exit.join(' ')}A${outer} ${outer} 0 0 0 ${exit.join(' ')}Z`}
              className="fill-primary ink-background"
              strokeWidth={6}
              strokeLinejoin="round"
              fillOpacity={steps[blade]}
            />
          )
        })}
      </g>
      <circle r={outer + 26} className="ink-primary" strokeWidth={4} />
      <circle r={outer + 60} className="ink-line" strokeWidth={2} />
    </At>
  )
}

export const figures: Record<BackdropKind, () => ReactNode> = {
  orbit: Orbit,
  fan: Fan,
  draft: Draft,
  blocks: Blocks,
  raster: Raster,
  arches: Arches,
  overprint: Overprint,
  aperture: Aperture,
}
