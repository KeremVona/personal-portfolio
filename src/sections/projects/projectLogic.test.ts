import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../../content/projects'
import { SECTIONS } from '../../content/sections'
import { variantsFor } from './art'
import {
  advanceSlide,
  createSlideState,
  jumpToSlide,
  markSlideReady,
  projectForHash,
  projectLinks,
  stepSlide,
  swipeDirection,
  warmSlides,
} from './projectLogic'

const REPO = 'https://github.com/example/repo'
const LIVE = 'https://example.com'

describe('projectLinks', () => {
  it('leads with the live site, then the code', () => {
    expect(projectLinks({ liveUrl: LIVE, repoUrl: REPO })).toEqual([
      { label: 'Visit the site', href: LIVE, primary: true },
      { label: 'Code', href: REPO, primary: false },
    ])
    expect(projectLinks({ liveUrl: LIVE })).toEqual([
      { label: 'Visit the site', href: LIVE, primary: true },
    ])
  })

  it('makes the code the main link when there is no site', () => {
    expect(projectLinks({ repoUrl: REPO })).toEqual([
      { label: 'Code', href: REPO, primary: true },
    ])
    expect(projectLinks({})).toEqual([])
  })
})

describe('projectForHash', () => {
  const projects = [{ slug: 'encircled' }, { slug: 'agritech' }]

  it('finds the project an address points at', () => {
    expect(projectForHash('#agritech', projects)).toBe(projects[1])
    expect(projectForHash('#agri%74ech', projects)).toBe(projects[1])
  })

  it('ignores every other address', () => {
    for (const hash of [
      '',
      '#',
      '#projects',
      '#nonsense',
      '#100%',
      '#Agritech',
    ])
      expect(projectForHash(hash, projects)).toBeUndefined()
  })
})

describe('variantsFor', () => {
  const day = [{ src: 'day.webp', width: 10, height: 10 }]
  const night = [{ src: 'night.webp', width: 10, height: 10 }]

  it('uses the night picture at night, when there is one', () => {
    expect(variantsFor({ variants: day, night, alt: '' }, 'night')).toBe(night)
    expect(variantsFor({ variants: day, night, alt: '' }, 'day')).toBe(day)
    expect(variantsFor({ variants: day, alt: '' }, 'night')).toBe(day)
  })
})

describe('PROJECTS content', () => {
  it('leads with Encircled, and no slug clashes with a section or another project', () => {
    const ids = [
      ...PROJECTS.map((project) => project.slug),
      ...SECTIONS.map((section) => section.id),
    ]
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids[0]).toBe('encircled')
  })

  it('gives every project what its row and panel show', () => {
    for (const project of PROJECTS) {
      expect(project.role).not.toBe('')
      expect(project.summary).not.toBe('')
      expect(project.facts).toHaveLength(3)
      expect(project.description).not.toBe('')
      expect(project.highlights.length).toBeGreaterThan(0)
      expect(project.media.length).toBeGreaterThan(0)
    }
  })

  it('says AgriTech was built by a team', () => {
    const agritech = PROJECTS.find((project) => project.slug === 'agritech')
    expect(agritech?.role).toContain('Team of three')
    expect(agritech?.description).toContain('teammate')
  })
})

describe('stepSlide', () => {
  it('moves forward and back by one', () => {
    expect(stepSlide(0, 1, 3)).toBe(1)
    expect(stepSlide(2, -1, 3)).toBe(1)
  })

  it('wraps around at both ends', () => {
    expect(stepSlide(2, 1, 3)).toBe(0)
    expect(stepSlide(0, -1, 3)).toBe(2)
  })

  it('stays at 0 with no slides', () => {
    expect(stepSlide(0, 1, 0)).toBe(0)
  })
})

describe('warmSlides', () => {
  it('adds target indices wrapped into range while keeping previously loaded slides', () => {
    const first = new Set([0])
    const second = warmSlides(first, [1, -1], 5)
    expect([...second].toSorted((a, b) => a - b)).toEqual([0, 1, 4])
    expect(first.size).toBe(1)
  })

  it('returns the exact same set when all targets are already loaded', () => {
    const loaded = new Set([0, 1])
    expect(warmSlides(loaded, [0, 1, 5], 5)).toBe(loaded)
  })

  it('leaves the set untouched when count is zero', () => {
    const loaded = new Set<number>()
    expect(warmSlides(loaded, [0, 1], 0)).toBe(loaded)
  })
})

describe('slide state transitions', () => {
  it('keeps the previous slide visible until an un-decoded slide finishes loading', () => {
    const start = createSlideState()
    const stepped = advanceSlide(start, -1, 5)
    expect(stepped.index).toBe(4)
    expect(stepped.shown).toBe(0)
    expect(stepped.loaded.has(4)).toBe(true)

    const revealed = markSlideReady(stepped, 4)
    expect(revealed.shown).toBe(4)
    expect(revealed.ready.has(4)).toBe(true)
  })

  it('switches immediately when stepping to an already-decoded slide', () => {
    const start = markSlideReady(createSlideState(), 1)
    const stepped = advanceSlide(start, 1, 5)
    expect(stepped.index).toBe(1)
    expect(stepped.shown).toBe(1)
  })

  it('ignores late decode events for slides that are no longer current', () => {
    const s1 = advanceSlide(createSlideState(), -1, 5) // index 4
    const s2 = advanceSlide(s1, -1, 5) // index 3
    const afterLateLoad = markSlideReady(s2, 4)
    expect(afterLateLoad.shown).toBe(0)
    expect(afterLateLoad.ready.has(4)).toBe(true)
    expect(markSlideReady(afterLateLoad, 4)).toBe(afterLateLoad)
  })

  it('jumps directly to a chosen thumbnail while holding the previous slide until decoded', () => {
    const start = createSlideState()
    const jumped = jumpToSlide(start, 3, 6)
    expect(jumped.index).toBe(3)
    expect(jumped.shown).toBe(0)
    expect(jumped.loaded.has(3)).toBe(true)
    expect(jumped.loaded.has(4)).toBe(true)
    expect(jumped.loaded.has(2)).toBe(true)
    expect(markSlideReady(jumped, 3).shown).toBe(3)
  })

  it('returns the same state when jumping to the current slide', () => {
    const start = createSlideState()
    expect(jumpToSlide(start, 0, 5)).toBe(start)
  })

  it('handles empty count, wrapped out-of-range targets, and already-ready slides', () => {
    const start = markSlideReady(createSlideState(), 2)
    expect(jumpToSlide(start, 2, 0)).toBe(start)
    const wrapped = jumpToSlide(start, 7, 5)
    expect(wrapped.index).toBe(2)
    expect(wrapped.shown).toBe(2)
  })
})

describe('swipeDirection', () => {
  it('advances on a clear left swipe and rewinds on a right swipe', () => {
    expect(swipeDirection(-70, 10)).toBe(1)
    expect(swipeDirection(70, -12)).toBe(-1)
  })

  it('ignores short taps and mostly-vertical scrolls', () => {
    expect(swipeDirection(-20, 4)).toBe(0)
    expect(swipeDirection(-60, 70)).toBe(0)
  })
})
