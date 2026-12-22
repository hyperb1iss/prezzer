import { afterEach, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { StatRail } from './StatRail'

afterEach(cleanup)

test('every stat keeps the class decks use to restyle it', () => {
  const { container } = render(
    <StatRail
      stats={[
        { value: '60', label: 'frames a second' },
        { value: '1', label: 'file' },
      ]}
    />
  )
  const stats = [...container.querySelectorAll('.prezzer-stat-rail > .prezzer-stat')]
  expect(stats.map((stat) => stat.textContent)).toEqual(['60frames a second', '1file'])
})
