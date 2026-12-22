import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Deck } from '../engine/Deck'
import { themes } from '../theme/index'
import {
  Cards,
  Code,
  Compare,
  Cover,
  Numbers,
  Picture,
  Points,
  Section,
  Split,
  Statement,
  Steps,
} from './index'

afterEach(() => {
  cleanup()
  window.location.hash = ''
})

function show(node: ReactNode, beats = 1) {
  return render(
    <Deck
      slides={[{ id: 'S1', title: 'slide', beats, component: () => node }]}
      showProgressRail={false}
    />
  )
}
const next = () => fireEvent.keyDown(window, { key: ' ' })
/** Texts a viewer can currently see, out of the ones given. */
const visible = (...texts: string[]) =>
  texts.filter((text) => !screen.getByText(text).closest('[aria-hidden="true"]'))

describe('reveal', () => {
  const items = ['one', 'two']

  test('is off by default', () => {
    show(<Points items={items} />)
    expect(visible('one', 'two')).toEqual(['one', 'two'])
  })

  test('true holds the first item for beat 1', () => {
    show(<Points title="points" items={items} reveal />, 3)
    expect(visible('one', 'two')).toEqual([])
    next()
    expect(visible('one', 'two')).toEqual(['one'])
    next()
    expect(visible('one', 'two')).toEqual(['one', 'two'])
  })

  test('a number names the beat of the first item', () => {
    show(<Points items={items} reveal={0} />, 2)
    expect(visible('one', 'two')).toEqual(['one'])
  })

  test('works the same in every list layout', () => {
    const titled = [{ title: 'one' }, { title: 'two' }]
    const layouts = [
      <Cards key="cards" items={titled} reveal />,
      <Steps key="steps" items={titled} reveal />,
      <Compare
        key="compare"
        before={{ title: 'one', items: [] }}
        after={{ title: 'two', items: [] }}
        reveal
      />,
      <Numbers
        key="numbers"
        items={[
          { value: 1, label: 'one' },
          { value: 2, label: 'two' },
        ]}
        reveal
      />,
    ]
    for (const layout of layouts) {
      show(layout, 3)
      next()
      const [first, second] = ['one', 'two'].map(
        (text) => screen.getAllByText(text)[0]?.closest('[aria-hidden="true"]') === null
      )
      expect([layout.key, first, second]).toEqual([layout.key, true, false])
      cleanup()
      window.location.hash = ''
    }
  })
})

test('a cover draws the theme figure, a named one, or none', () => {
  const figure = () => document.querySelector('.prezzer-backdrop')
  show(<Cover title="hi" />)
  const own = figure()?.innerHTML
  cleanup()
  show(<Cover title="hi" backdrop="aperture" />)
  expect(figure()?.innerHTML).toBeTruthy()
  expect(figure()?.innerHTML === own).toBe(false)
  cleanup()
  show(<Cover title="hi" backdrop={false} />)
  expect(figure() === null).toBe(true)
})

test('backdrops stay out of the accessibility tree and draw finite geometry', () => {
  for (const theme of Object.values(themes)) {
    render(
      <Deck
        theme={theme}
        slides={[{ id: 'S1', title: 'slide', component: () => <Cover title="hi" /> }]}
      />
    )
    const svg = document.querySelector('.prezzer-backdrop')
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(/NaN|undefined|Infinity/.test(svg?.innerHTML ?? 'undefined')).toBe(false)
    cleanup()
  }
})

test('a statement with an attribution is a quotation', () => {
  show(<Statement by="Emily Dickinson">revery</Statement>)
  expect(document.querySelector('figure > blockquote')?.textContent).toBe('revery')
  expect(screen.getByText('Emily Dickinson').tagName).toBe('FIGCAPTION')
})

test('code lights the focused lines on each beat and none at rest', () => {
  show(<Code code={'a\nb\nc'} focus={['1', '2-3']} />, 3)
  const lit = () =>
    [...document.querySelectorAll('.prezzer-code-line')].map((line) =>
      line.getAttribute('data-lit')
    )
  const focused = () => document.querySelector('.prezzer-code')?.getAttribute('data-focused')
  expect(focused()).toBe('false')
  next()
  expect(focused()).toBe('true')
  expect(lit()).toEqual(['true', 'false', 'false'])
  next()
  expect(lit()).toEqual(['false', 'true', 'true'])
})

test('the remaining layouts put their content on the slide', () => {
  show(
    <>
      <Section number={2} title="part two" subtitle="onward" />
      <Split title="halves" ratio="2:3" left="west" right="east" />
      <Picture src="cat.png" alt="a cat" title="cat" side="full" />
    </>
  )
  for (const text of ['part two', 'onward', 'halves', 'west', 'east', 'cat']) {
    expect(screen.getByText(text)).toBeTruthy()
  }
  expect(screen.getByAltText('a cat').getAttribute('src')).toBe('cat.png')
})
