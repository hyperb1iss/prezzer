/**
 * A small highlighter for slide-sized snippets. It knows comments, strings,
 * numbers, keywords, and names, which is what reads from the back row; it is
 * not a parser and never rejects input.
 */

export type TokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'type'
  | 'function'
  | 'punctuation'
  | 'added'
  | 'removed'

export interface Token {
  kind: TokenKind
  text: string
}

interface Grammar {
  /** Regex sources, without groups */
  comment?: string
  string?: string
  keywords?: string
}

const doubleQuoted = String.raw`"(?:\\.|[^"\\\n])*"`
const singleQuoted = String.raw`'(?:\\.|[^'\\\n])*'`
const backquoted = '`(?:\\\\[\\s\\S]|[^`\\\\])*`'
const slashComments = String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`
const hashComments = '#[^\\n]*'

const script: Grammar = {
  comment: slashComments,
  string: `${doubleQuoted}|${singleQuoted}|${backquoted}`,
  keywords:
    'abstract as async await break case catch class const continue declare default delete do else enum export extends false finally for from function get if implements import in instanceof interface is keyof let namespace new null of private protected public readonly return satisfies set static super switch this throw true try type typeof undefined var void while with yield',
}

const python: Grammar = {
  comment: hashComments,
  string: String.raw`"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|${doubleQuoted}|${singleQuoted}`,
  keywords:
    'and as assert async await break case class continue def del elif else except False finally for from global if import in is lambda match None nonlocal not or pass raise return self True try while with yield',
}

const rust: Grammar = {
  comment: slashComments,
  // A lone quote is a lifetime, so only a closed one-character quote is a string.
  string: String.raw`${doubleQuoted}|'(?:\\.|[^'\\\n])'`,
  keywords:
    'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
}

const go: Grammar = {
  comment: slashComments,
  string: `${doubleQuoted}|${singleQuoted}|${backquoted}`,
  keywords:
    'break case chan const continue default defer else fallthrough false for func go goto if import interface iota map nil package range return select struct switch true type var',
}

const shell: Grammar = {
  comment: String.raw`(?<!\S)#[^\n]*`,
  string: `${doubleQuoted}|'[^']*'`,
  keywords:
    'case do done elif else esac exit export fi for function if in local return set source then until while',
}

const sql: Grammar = {
  comment: String.raw`--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`,
  string: `'(?:''|[^'])*'`,
  keywords:
    'add all alter and as asc begin between by case commit constraint create cross default delete desc distinct drop else end exists false from full group having in index inner insert into is join key left like limit not null offset on or order outer over partition primary references returning right rollback select set table then true union unique update values view when where with',
}

const data: Grammar = {
  comment: hashComments,
  string: `${doubleQuoted}|${singleQuoted}`,
  keywords: 'false null true yes no on off',
}

const css: Grammar = {
  comment: String.raw`\/\*[\s\S]*?(?:\*\/|$)`,
  string: `${doubleQuoted}|${singleQuoted}`,
}

const markup: Grammar = {
  comment: '<!--[\\s\\S]*?(?:-->|$)',
  string: `${doubleQuoted}|${singleQuoted}`,
}

const grammars: Record<string, Grammar> = {
  js: script,
  jsx: script,
  ts: script,
  tsx: script,
  javascript: script,
  typescript: script,
  py: python,
  python,
  rs: rust,
  rust,
  go,
  bash: shell,
  sh: shell,
  shell,
  zsh: shell,
  sql,
  json: { ...data, comment: slashComments },
  jsonc: { ...data, comment: slashComments },
  toml: data,
  yaml: data,
  yml: data,
  css,
  html: markup,
  xml: markup,
  svg: markup,
}

interface Lexer {
  pattern: RegExp
  keywords: Set<string>
  foldCase: boolean
}

const lexers = new Map<Grammar, Lexer>()

function lexerFor(grammar: Grammar): Lexer {
  const cached = lexers.get(grammar)
  if (cached) return cached
  // `(?!)` never matches, so a grammar without strings or comments skips them.
  const pattern = new RegExp(
    [
      `(?<comment>${grammar.comment ?? '(?!)'})`,
      `(?<string>${grammar.string ?? '(?!)'})`,
      String.raw`(?<number>\b(?:0[xob][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)[a-z%]*\b)`,
      String.raw`(?<word>[A-Za-z_$][\w$]*)(?:(?<call>(?=\s*\())|)`,
      String.raw`(?<punctuation>[{}()[\];,.:<>=+\-*/%!&|^~?@#]+)`,
    ].join('|'),
    'g'
  )
  const lexer = {
    pattern,
    keywords: new Set(grammar.keywords?.split(' ')),
    foldCase: grammar === sql,
  }
  lexers.set(grammar, lexer)
  return lexer
}

function lex(code: string, grammar: Grammar): Token[] {
  const { pattern, keywords, foldCase } = lexerFor(grammar)
  const tokens: Token[] = []
  let end = 0
  for (const match of code.matchAll(pattern)) {
    const text = match[0]
    if (match.index > end) tokens.push({ kind: 'plain', text: code.slice(end, match.index) })
    end = match.index + text.length
    const { comment, string, number, word, call } = match.groups ?? {}
    let kind: TokenKind = 'punctuation'
    if (comment !== undefined) kind = 'comment'
    else if (string !== undefined) kind = 'string'
    else if (number !== undefined) kind = 'number'
    else if (word !== undefined) {
      if (keywords.has(foldCase ? word.toLowerCase() : word)) kind = 'keyword'
      else if (call !== undefined) kind = 'function'
      else if (/^[A-Z][A-Za-z\d]*[a-z]/.test(word)) kind = 'type'
      else kind = 'plain'
    }
    tokens.push({ kind, text })
  }
  if (end < code.length) tokens.push({ kind: 'plain', text: code.slice(end) })
  return tokens
}

/** Splits tokens at newlines, so a block comment colors every line it covers. */
function toLines(tokens: readonly Token[]): Token[][] {
  const lines: Token[][] = [[]]
  for (const { kind, text } of tokens) {
    for (const [index, part] of text.split('\n').entries()) {
      if (index > 0) lines.push([])
      if (part) lines.at(-1)?.push({ kind, text: part })
    }
  }
  return lines
}

/** Tokenizes `code` into lines. An unknown language comes back as plain text. */
export function highlight(code: string, language = ''): Token[][] {
  const source = code.replaceAll('\r\n', '\n').replace(/\n+$/, '')
  const name = language.toLowerCase()
  if (name === 'diff') {
    return source.split('\n').map((text) => {
      const kind = /^\+(?!\+\+)/.test(text) ? 'added' : /^-(?!--)/.test(text) ? 'removed' : 'plain'
      return text ? [{ kind, text }] : []
    })
  }
  const grammar = grammars[name]
  return toLines(grammar ? lex(source, grammar) : [{ kind: 'plain', text: source }])
}
