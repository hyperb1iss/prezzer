import type { CSSProperties } from 'react'
import { useBeat } from '../engine/DeckContext'
import { highlight } from './highlight'

export interface CodeBlockProps {
  code: string
  language?: string | undefined
  /**
   * Lines to light up beat by beat, e.g. `['1-3', '5,7']`: beat 0 shows
   * the whole block evenly, beat 1 the first entry, and so on. Declare
   * `beats: focus.length + 1` on the slide.
   */
  focus?: readonly string[] | undefined
  /** Show line numbers */
  numbered?: boolean | undefined
}

/** Whether a 1-based line falls in a spec like `1-3,7`. */
export function inLines(spec: string, line: number): boolean {
  return spec.split(',').some((part) => {
    const [from = Number.NaN, to = from] = part.split('-').map(Number)
    return line >= from && line <= to
  })
}

/** Highlighted source in the theme's colors, with an optional line focus per beat. */
export function CodeBlock({ code, language, focus, numbered = false }: CodeBlockProps) {
  const beat = useBeat()
  const spec = beat > 0 ? focus?.[Math.min(beat, focus.length) - 1] : undefined
  const lines = highlight(code, language)
  return (
    <pre
      className="prezzer-code"
      data-numbered={numbered}
      data-focused={spec !== undefined}
      style={{ '--prezzer-code-lines': lines.length } as CSSProperties}
    >
      <code>
        {lines.map((tokens, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: source lines are positional
            key={index}
            className="prezzer-code-line"
            data-lit={spec !== undefined && inLines(spec, index + 1)}
          >
            {tokens.map(({ kind, text }, position) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positional within a line
              <span key={position} data-token={kind}>
                {text}
              </span>
            ))}
            {'\n'}
          </span>
        ))}
      </code>
    </pre>
  )
}
