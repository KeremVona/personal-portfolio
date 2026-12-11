import { describe, expect, it } from 'vitest'
import { EXPERIENCE } from '../../content/experience'
import type { ExperienceItem } from '../../content/types'
import {
  formatStatAt,
  litDots,
  orderRoles,
  parseStatValue,
  placeLabel,
  splitHighlights,
  timelineProgress,
} from './experienceLogic'

const role = (
  company: string,
  end: string | null = '2025-02',
  start = '2025-01',
): ExperienceItem => ({
  company,
  role: 'Intern',
  start,
  end,
  location: 'Istanbul, Türkiye',
  workMode: 'Onsite',
  stack: [],
  highlights: ['a'],
})

describe('placeLabel', () => {
  it('keeps the city and adds the work mode', () => {
    expect(
      placeLabel({ location: 'Istanbul, Türkiye', workMode: 'Onsite' }),
    ).toBe('Istanbul · Onsite')
    expect(placeLabel({ location: 'Berlin', workMode: 'Hybrid' })).toBe(
      'Berlin · Hybrid',
    )
  })

  it('says Remote once for remote-only work', () => {
    expect(placeLabel({ location: 'Remote', workMode: 'Remote' })).toBe(
      'Remote',
    )
  })
})

describe('splitHighlights', () => {
  it('shows two and hides the rest', () => {
    expect(splitHighlights(['a', 'b', 'c', 'd'])).toEqual({
      shown: ['a', 'b'],
      hidden: ['c', 'd'],
    })
  })

  it('hides nothing when it fits', () => {
    expect(splitHighlights(['a', 'b'])).toEqual({
      shown: ['a', 'b'],
      hidden: [],
    })
  })

  it('honours a custom count', () => {
    expect(splitHighlights(['a', 'b', 'c'], 1)).toEqual({
      shown: ['a'],
      hidden: ['b', 'c'],
    })
  })
})

describe('orderRoles', () => {
  it('puts the current role first, then the rest by end date', () => {
    const roles = [role('A', '2025-02'), role('B', null), role('C', '2026-08')]
    expect(orderRoles(roles).map((r) => r.company)).toEqual(['B', 'C', 'A'])
  })

  it('breaks an end-date tie by the later start, then keeps content order', () => {
    const roles = [
      role('A', '2025-08', '2025-01'),
      role('B', '2025-08', '2025-06'),
      role('C', '2025-08', '2025-06'),
    ]
    expect(orderRoles(roles).map((r) => r.company)).toEqual(['B', 'C', 'A'])
  })

  it('orders the real content newest first', () => {
    expect(orderRoles(EXPERIENCE).map((r) => r.company)).toEqual([
      'Ihlas Holding',
      'Dijital Varlıklar',
      'OBSS',
      'InfinitumIT',
      'Freelance',
    ])
  })
})

describe('EXPERIENCE content', () => {
  it('keeps the Dijital Varlıklar numbers', () => {
    const dijital = EXPERIENCE.find(
      (item) => item.company === 'Dijital Varlıklar',
    )
    expect(dijital?.stats?.map((s) => s.value)).toEqual(['~2.5M', '13+'])
  })
})

describe('timelineProgress and litDots', () => {
  it('computes clamped 0..1 progress from track bounds and viewport probe', () => {
    expect(timelineProgress(600, 1000, 500)).toBe(0)
    expect(timelineProgress(100, 1000, 600)).toBeCloseTo(0.5, 6)
    expect(timelineProgress(-600, 1000, 600)).toBe(1)
    expect(timelineProgress(100, 0, 500)).toBe(1)
  })

  it('lights each dot once the scroll fill reaches its offset', () => {
    const offsets = [30, 230, 530, 830]
    expect(litDots(offsets, 30, 800, 0)).toEqual([true, false, false, false])
    expect(litDots(offsets, 30, 800, 0.25)).toEqual([true, true, false, false])
    expect(litDots(offsets, 30, 800, 0.7)).toEqual([true, true, true, false])
    expect(litDots(offsets, 30, 800, 1)).toEqual([true, true, true, true])
  })
})

describe('parseStatValue and formatStatAt', () => {
  it('parses prefixes, decimals, and suffixes dynamically', () => {
    expect(parseStatValue('~2.5M')).toEqual({
      prefix: '~',
      value: 2.5,
      decimals: 1,
      suffix: 'M',
    })
    expect(parseStatValue('13+')).toEqual({
      prefix: '',
      value: 13,
      decimals: 0,
      suffix: '+',
    })
    expect(parseStatValue('Global')).toBeNull()
  })

  it('formats intermediate and final values with matching precision', () => {
    const visits = parseStatValue('~2.5M')!
    expect(formatStatAt(visits, 0)).toBe('~0.0M')
    expect(formatStatAt(visits, 0.5)).toBe('~1.3M')
    expect(formatStatAt(visits, 1)).toBe('~2.5M')

    const portals = parseStatValue('13+')!
    expect(formatStatAt(portals, 0)).toBe('0+')
    expect(formatStatAt(portals, 0.5)).toBe('7+')
    expect(formatStatAt(portals, 1)).toBe('13+')

    const neg = parseStatValue('-1.5%')!
    expect(formatStatAt(neg, 0)).toBe('0.0%')
    expect(formatStatAt(neg, 1)).toBe('-1.5%')
  })
})
