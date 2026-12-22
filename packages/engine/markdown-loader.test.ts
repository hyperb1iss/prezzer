import { describe, expect, spyOn, test } from 'bun:test'
import { parseMarkdownDeck } from './markdown-loader'

const deck = `---
id: INTRO
title: the thesis
act: 1
transition: portal
notes:
  - pause before the reveal
  - second note
---

# context is the product

<!-- beat -->

retrieval decides what the model can become.

---

## plain slide

just a body, no frontmatter.

---
deep: true
badge: IN FLIGHT
---

### deep dive

- one
- two
`

/** A chunk's visible text, without its markup. */
function textOf(html = ''): string {
  const holder = document.createElement('div')
  holder.innerHTML = html
  return holder.textContent ?? ''
}

describe('parseMarkdownDeck', () => {
  const slides = parseMarkdownDeck(deck)

  test('splits slides on dividers and reads per-slide frontmatter', () => {
    expect(slides.length).toBe(3)
    expect(slides[0]?.id).toBe('INTRO')
    expect(slides[0]?.title).toBe('the thesis')
    expect(slides[0]?.act).toBe(1)
    expect(slides[0]?.transition).toBe('portal')
    expect(slides[0]?.notes).toEqual(['pause before the reveal', 'second note'])
  })

  test('derives beats from beat markers', () => {
    expect(slides[0]?.beats).toBe(2)
    expect(slides[1]?.beats).toBe(1)
  })

  test('renders chunks to HTML at parse time', () => {
    expect(slides[0]?.chunks[0]).toContain('<h1>context is the product</h1>')
    expect(slides[0]?.chunks[1]).toContain('retrieval decides')
    expect(slides[2]?.chunks[0]).toContain('<li>one</li>')
  })

  test('defaults id and title when frontmatter omits them', () => {
    expect(slides[1]?.id).toBe('S2')
    expect(slides[1]?.title).toBe('plain slide')
  })

  test('reads flag and string frontmatter fields', () => {
    expect(slides[2]?.deep).toBe(true)
    expect(slides[2]?.badge).toBe('IN FLIGHT')
  })

  test('rejects unknown transitions instead of emitting an invalid one', () => {
    const [slide] = parseMarkdownDeck('---\ntransition: teleport\n---\n\n# hi\n')
    expect(slide?.transition).toBeUndefined()
  })

  test('keeps dividers and beat markers inside code fences as content', () => {
    const parsed = parseMarkdownDeck(
      '# fenced\n\n```yaml\n---\nkey: value\n---\n```\n\n<!-- beat -->\n\n```html\n<!-- beat -->\n```\n'
    )
    expect(parsed.length).toBe(1)
    expect(parsed[0]?.beats).toBe(2)
    expect(textOf(parsed[0]?.chunks[0])).toContain('---\nkey: value\n---')
    expect(parsed[0]?.chunks[1]).toContain('beat')
  })

  test('treats unknown key-looking lines as content, not frontmatter', () => {
    const parsed = parseMarkdownDeck('# one\n\n---\n\nwarning: never do this\n\n---\n\n# three\n')
    expect(parsed.length).toBe(3)
    expect(parsed[1]?.chunks[0]).toContain('warning: never do this')
  })

  test('warns and drops a non-numeric act instead of emitting NaN', () => {
    const [slide] = parseMarkdownDeck('---\nact: banana\n---\n\n# hi\n')
    expect(slide?.act).toBeUndefined()
  })

  test('treats a divider without key lines as a plain separator', () => {
    const parsed = parseMarkdownDeck('# one\n\n---\n\n# two\n')
    expect(parsed.length).toBe(2)
    expect(parsed[1]?.title).toBe('two')
  })

  test('closes a fence only on its own character, at least as long, with nothing after it', () => {
    const wrapped = parseMarkdownDeck(
      '# one\n\n````md\n```yaml\n---\nkey: value\n---\n```\n````\n\n---\n\n# two\n'
    )
    expect(wrapped.map(({ title }) => title)).toEqual(['one', 'two'])
    const tildes = parseMarkdownDeck('# one\n\n```\n~~~\n```\n\n---\n\n# two\n')
    expect(tildes.map(({ title }) => title)).toEqual(['one', 'two'])
    const inline = parseMarkdownDeck('# one\n\n```x``` is inline\n\n---\n\n# two\n')
    expect(inline.map(({ title }) => title)).toEqual(['one', 'two'])
    const [beats] = parseMarkdownDeck('````\n```\n<!-- beat -->\n```\n````\n\n<!-- beat -->\n\nb\n')
    expect(beats?.beats).toBe(2)
  })

  test('warns when an unclosed fence swallows the rest of the file', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      expect(parseMarkdownDeck('# one\n\n```ts\ncode\n\n---\n\n# two\n').length).toBe(1)
      expect(warn.mock.calls.flat().join(' ')).toContain('slide 1: a code fence never closes')
    } finally {
      warn.mockRestore()
    }
  })

  test('titles a slide with its first real heading, as the slide shows it', () => {
    const title = (source: string) => parseMarkdownDeck(source)[0]?.title
    expect(title('```sh\n# install it\n```\n\n## the real title\n')).toBe('the real title')
    expect(title('# why `snake_case_name` & *you*\n')).toBe('why snake_case_name & you')
    expect(title('# read [the docs](https://example.com)\n')).toBe('read the docs')
  })

  test('drops the quotes around frontmatter values', () => {
    const [slide] = parseMarkdownDeck(
      '---\ntitle: "ship: it"\nbadge: \'it\'\'s live\'\nnotes:\n  - "say \\"hi\\""\n---\n\nbody\n'
    )
    expect(slide?.title).toBe('ship: it')
    expect(slide?.badge).toBe("it's live")
    expect(slide?.notes).toEqual(['say "hi"'])
  })

  test('resolves reference links defined in another beat', () => {
    const [slide] = parseMarkdownDeck(
      'read [the docs][d]\n\n<!-- beat -->\n\nmore\n\n[d]: https://example.com\n'
    )
    expect(slide?.beats).toBe(2)
    expect(slide?.chunks[0]).toContain('<a href="https://example.com">the docs</a>')
  })

  test('shows a bracketed line that only looks like a link definition once', () => {
    const [slide] = parseMarkdownDeck(
      '# results\n\n[Q1]: revenue grew by 20%\n\nsee\n[docs]: /later\n\n<!-- beat -->\n\nsecond'
    )
    const html = slide?.chunks.join('') ?? ''
    expect(html.match(/revenue grew/g)).toHaveLength(1)
    expect(html.match(/later/g)).toHaveLength(1)
  })

  test('leaves hand-written code markup as the author wrote it', () => {
    const html = (source: string) => parseMarkdownDeck(source)[0]?.chunks[0]
    const marked = '<pre><code>const <b>answer</b> = 42</code></pre>'
    expect(html(marked)).toContain(marked)
    const entity = '<pre><code>a&nbsp;b</code></pre>'
    expect(html(entity)).toContain(entity)
  })

  test('colors fenced code at build time without changing a character', () => {
    const code = 'const a = "<b> & \'c\'" // d\n\nadd(a)'
    const [slide] = parseMarkdownDeck(`# code\n\n\`\`\`ts\n${code}\n\`\`\`\n`)
    const html = slide?.chunks[0] ?? ''
    expect(html).toContain('<span data-token="keyword">const</span>')
    expect(html).toContain('<span data-token="function">add</span>')
    expect(html).toContain('--prezzer-code-lines:3')
    expect(textOf(html)).toContain(`${code}\n`)
  })

  test('takes a backdrop by name or the theme own, and warns on an unknown one', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const slides = parseMarkdownDeck(
        ['true', 'blocks', 'false', 'glitter']
          .map((name) => `---\nbackdrop: ${name}\n---\n\n# x\n`)
          .join('\n')
      )
      expect(slides.map((slide) => slide.backdrop)).toEqual([true, 'blocks', undefined, undefined])
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.[0]).toContain('unknown backdrop "glitter"')
    } finally {
      warn.mockRestore()
    }
  })
})
