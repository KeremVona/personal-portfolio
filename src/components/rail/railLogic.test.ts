import { describe, expect, it } from 'vitest'
import {
  HANDOFF,
  activeSection,
  labelLayout,
  letterScatter,
  progress,
  railInset,
  sectionAt,
  sectionMarks,
  progressAt,
  isLightAt,
  threadStops,
  type SectionBox,
} from './railLogic'

const TOPS = [0, 900, 2000, 3500, 5000]
const M = { top: 100, bottom: 800, small: 20, big: 40, scaleSmall: 0.5 }

describe('activeSection', () => {
  it('starts on the first section', () => {
    expect(activeSection(TOPS, 100)).toEqual({ index: 0, t: 0 })
  })

  it('brings the next section in over the handoff', () => {
    expect(activeSection(TOPS, 900 - HANDOFF / 2)).toEqual({ index: 0, t: 0.5 })
  })

  it('switches once the next section reaches the probe', () => {
    expect(activeSection(TOPS, 900)).toEqual({ index: 1, t: 0 })
  })

  it('stays on the last section to the end', () => {
    expect(activeSection(TOPS, 9000)).toEqual({ index: 4, t: 0 })
  })
})

describe('labelLayout', () => {
  it('shows the current label big, at the top, and the rest at the bottom', () => {
    const places = labelLayout(5, 0, 0, M)
    expect(places[0]).toEqual({ y: 100, scale: 1, scatter: 0 })
    expect(places.slice(1).map((p) => p.y)).toEqual([740, 760, 780, 800])
    expect(places[1].scale).toBe(0.5)
  })

  it('stacks past labels small above the current one', () => {
    const places = labelLayout(5, 2, 0, M)
    expect(places.map((p) => p.y).slice(0, 3)).toEqual([100, 120, 140])
    expect(places[2].scale).toBe(1)
  })

  it('hands over continuously at the switch', () => {
    const before = labelLayout(5, 1, 1, M)
    const after = labelLayout(5, 2, 0, M)
    for (let k = 0; k < 5; k++) {
      expect(before[k].y).toBeCloseTo(after[k].y)
      expect(before[k].scale).toBeCloseTo(after[k].scale)
    }
  })

  it('scatters only the incoming label, most at mid-flight', () => {
    const places = labelLayout(5, 1, 0.5, M)
    expect(places[2].scatter).toBeCloseTo(1)
    expect(places.filter((p) => p.scatter > 0)).toHaveLength(1)
  })
})

describe('progress', () => {
  it('runs 0 to 1 and clamps', () => {
    expect(progress(500, 1000)).toBe(0.5)
    expect(progress(-20, 1000)).toBe(0)
    expect(progress(10, 0)).toBe(0)
  })

  it('maps a point on the rail back to progress', () => {
    expect(progressAt(300, 0.5, 200, 1000)).toBeCloseTo(0.6)
  })

  it('keeps the current progress when the thread has zero or negative span', () => {
    expect(progressAt(300, 0.4, 200, 0)).toBe(0.4)
    expect(progressAt(300, 0.4, 200, -40)).toBe(0.4)
  })
})

describe('railInset', () => {
  it('keeps the preferred inset on normal screens', () => {
    expect(railInset(900, 136)).toBe(136)
  })

  it('shrinks on short windows so the thread keeps a positive span', () => {
    expect(railInset(272, 136)).toBe(104)
    expect(railInset(200, 136)).toBe(68)
    expect(railInset(40, 136)).toBe(0)
  })
})

describe('sectionAt', () => {
  const marks = [0, 0.25, 0.5, 0.85, 1]

  it('matches the section dots along the thread', () => {
    expect(sectionAt(marks, 0)).toBe(0)
    expect(sectionAt(marks, 0.24)).toBe(0)
    expect(sectionAt(marks, 0.25)).toBe(1)
    expect(sectionAt(marks, 0.84)).toBe(2)
    expect(sectionAt(marks, 0.99)).toBe(3)
    expect(sectionAt(marks, 1)).toBe(4)
  })
})

describe('letterScatter', () => {
  it('is the same every time for a label', () => {
    expect(letterScatter('About')).toEqual(letterScatter('About'))
    expect(letterScatter('About')).toHaveLength(5)
  })

  it('drifts every letter in from the right, later letters from further', () => {
    const letters = letterScatter('Experience')
    expect(letters.every((l) => l.x > 0)).toBe(true)
    expect(letters.at(-1)!.x).toBeGreaterThan(letters[0].x)
    expect(letters.every((l) => Math.abs(l.turn) <= 14)).toBe(true)
  })
})

describe('sectionMarks', () => {
  it('places each section by where scrolling reaches it', () => {
    expect(sectionMarks([0, 500, 1000, 4000], 2000)).toEqual([0, 0.25, 0.5, 1])
  })
})

const LIGHT = new Set(['about', 'projects'])
const BOXES: SectionBox[] = [
  { id: 'top', top: -400, bottom: 300 },
  { id: 'about', top: 300, bottom: 700 },
  { id: 'experience', top: 760, bottom: 1400 },
]

describe('isLightAt', () => {
  it('is light over a light section by day', () => {
    expect(isLightAt(BOXES, 500, false, LIGHT)).toBe(true)
  })

  it('is dark over the deep sky, between sections and at night', () => {
    expect(isLightAt(BOXES, 100, false, LIGHT)).toBe(false)
    expect(isLightAt(BOXES, 730, false, LIGHT)).toBe(false)
    expect(isLightAt(BOXES, 900, false, LIGHT)).toBe(false)
    expect(isLightAt(BOXES, 500, true, LIGHT)).toBe(false)
  })
})

describe('threadStops', () => {
  const INK = 'rgb(21 38 74 / 0.3)'
  const CREAM = 'rgb(251 247 238 / 0.42)'

  it('tints each stretch of the thread by the section behind it', () => {
    // The thread runs from 100 to 900: 800px.
    expect(threadStops(BOXES, false, LIGHT, 100, 800)).toEqual([
      `${CREAM} 0%`,
      `${CREAM} 25%`,
      `${INK} 25%`,
      `${INK} 75%`,
      `${CREAM} 82.5%`,
      `${CREAM} 100%`,
    ])
  })

  it('is all cream at night', () => {
    const stops = threadStops(BOXES, true, LIGHT, 100, 800)
    expect(stops.every((stop) => stop.startsWith(CREAM))).toBe(true)
  })

  it('returns no stops when the thread has no positive span', () => {
    expect(threadStops(BOXES, false, LIGHT, 136, 0)).toEqual([])
    expect(threadStops(BOXES, false, LIGHT, 136, -20)).toEqual([])
  })
})
