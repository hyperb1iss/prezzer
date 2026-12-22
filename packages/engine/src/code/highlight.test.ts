import { describe, expect, test } from 'bun:test'
import { inLines } from './CodeBlock'
import { highlight } from './highlight'

/** Every token as `kind:text`, plain runs left out. */
const kinds = (code: string, language: string) =>
  highlight(code, language)
    .flat()
    .filter(({ kind, text }) => kind !== 'plain' && text.trim())
    .map(({ kind, text }) => `${kind}:${text}`)

const text = (code: string, language: string) =>
  highlight(code, language)
    .map((line) => line.map((token) => token.text).join(''))
    .join('\n')

describe('highlight', () => {
  test('names the parts of a typescript line', () => {
    expect(kinds("const n = add(1, 'two') // three", 'ts')).toEqual([
      'keyword:const',
      'punctuation:=',
      'function:add',
      'punctuation:(',
      'number:1',
      'punctuation:,',
      "string:'two'",
      'punctuation:)',
      'comment:// three',
    ])
  })

  test('never loses or reorders a character', () => {
    const samples: Record<string, string> = {
      tsx: 'const a = <Deck title="x" /> /* open\n  still open */ && `t{1}\n`',
      python: 'def f(x):\n    """doc\n    string"""\n    return f\'{x}\'  # hi',
      rust: "fn f<'a>(s: &'a str) -> char { 'x' }",
      bash: 'echo "$HOME" # not a#comment\n\nls -la | wc -l',
      sql: "SELECT * FROM t WHERE name = 'it''s' -- done",
      json: '{ "a": [1, 2.5e3, null] }',
      yaml: 'key: value # note',
      html: '<!-- c --><a href="#x">é 💜</a>',
      nonsense: 'anything "goes',
    }
    for (const [language, code] of Object.entries(samples)) {
      expect(text(code, language)).toBe(code)
    }
  })

  test('carries a block comment across lines', () => {
    const lines = highlight('/* one\ntwo */ x', 'ts')
    expect(lines.map((line) => line[0]?.kind)).toEqual(['comment', 'comment'])
  })

  test('reads a rust lifetime as a name, not the start of a string', () => {
    expect(kinds("&'a str, 'x'", 'rust')).not.toContain("string:'a str, '")
    expect(kinds("&'a str, 'x'", 'rust')).toContain("string:'x'")
  })

  test('matches sql keywords in any case, and others exactly', () => {
    expect(kinds('SELECT a', 'sql')[0]).toBe('keyword:SELECT')
    expect(kinds('Return a', 'ts')[0]).toBe('type:Return')
  })

  test('marks added and removed lines in a diff', () => {
    expect(
      highlight('--- a\n+++ b\n+new\n-old\n same', 'diff').map((line) => line[0]?.kind)
    ).toEqual(['plain', 'plain', 'added', 'removed', 'plain'])
  })

  test('drops the trailing newline a template literal ends with', () => {
    expect(highlight('a\nb\n', 'ts')).toHaveLength(2)
  })
})

test('a focus spec takes lines, ranges, and lists', () => {
  const lit = (spec: string) => [1, 2, 3, 4, 5, 6].filter((line) => inLines(spec, line))
  expect(lit('2')).toEqual([2])
  expect(lit('2-4')).toEqual([2, 3, 4])
  expect(lit('1, 5-6')).toEqual([1, 5, 6])
})
