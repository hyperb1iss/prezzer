const round = (value: number) => Math.round(value * 100) / 100

/** A point `radius` from the origin at `degrees`, clockwise from the right. */
export function polar(radius: number, degrees: number): [number, number] {
  const radians = (degrees * Math.PI) / 180
  return [round(radius * Math.cos(radians)), round(radius * Math.sin(radians))]
}

/** SVG path for a circular arc around the origin. */
export function arc(radius: number, from: number, to: number): string {
  const [x1, y1] = polar(radius, from)
  const [x2, y2] = polar(radius, to)
  return `M${x1} ${y1}A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`
}

/** SVG path for a pie wedge with its point at the origin. */
export function wedge(radius: number, from: number, to: number): string {
  return `${arc(radius, from, to)}L0 0Z`
}

/** Whole numbers from 0 up to `count`. */
export function range(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index)
}

/** Where the line from `(x, y)` heading along `degrees` leaves a circle around the origin. */
export function exitPoint(x: number, y: number, degrees: number, radius: number): [number, number] {
  const [dx, dy] = polar(1, degrees)
  const along = x * dx + y * dy
  const reach = -along + Math.sqrt(along * along - (x * x + y * y) + radius * radius)
  return [round(x + dx * reach), round(y + dy * reach)]
}
