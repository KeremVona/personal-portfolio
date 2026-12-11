import { describe, expect, it } from 'vitest'
import { PROJECTS } from '../../content/projects'
import {
  advanceSlide,
  createSlideState,
  gridClass,
  jumpToSlide,
  markSlideReady,
  projectLinks,
  sourceLabel,
  stepSlide,
  swipeDirection,
  visibleTags,
  warmSlides,
} from './projectLogic'

const REPO = 'https://github.com/example/repo'
const LIVE = 'https://example.com'

describe('gridClass', () => {
  it('never has more columns than projects', () => {
    expect(gridClass(0)).toBe('')
    expect(gridClass(1)).toBe('md:max-w-xl')
    expect(gridClass(2)).toBe('md:grid-cols-2')
  })

  it('caps at three columns on large screens', () => {
    expect(gridClass(3)).toBe('md:grid-cols-2 lg:grid-cols-3')
    expect(gridClass(7)).toBe('md:grid-cols-2 lg:grid-cols-3')
  })
})

describe('visibleTags', () => {
  it('shows four tags and counts the rest', () => {
    expect(visibleTags(['a', 'b', 'c', 'd', 'e', 'f'])).toEqual({
      shown: ['a', 'b', 'c', 'd'],
      extra: 2,
    })
  })

  it('shows everything when it fits', () => {
    expect(visibleTags(['a', 'b', 'c', 'd'])).toEqual({
      shown: ['a', 'b', 'c', 'd'],
      extra: 0,
    })
    expect(visibleTags([])).toEqual({ shown: [], extra: 0 })
  })

  it('honours a custom limit', () => {
    expect(visibleTags(['a', 'b', 'c'], 2)).toEqual({
      shown: ['a', 'b'],
      extra: 1,
    })
  })
})

describe('projectLinks', () => {
  it('makes GitHub the primary link', () => {
    expect(projectLinks({ repoUrl: REPO })).toEqual([
      { label: 'View on GitHub', href: REPO, primary: true },
    ])
    expect(projectLinks({ repoUrl: REPO, liveUrl: LIVE })).toEqual([
      { label: 'View on GitHub', href: REPO, primary: true },
      { label: 'Live site', href: LIVE, primary: false },
    ])
  })

  it('promotes the live site when there is no repo', () => {
    expect(projectLinks({ liveUrl: LIVE })).toEqual([
      { label: 'Live site', href: LIVE, primary: true },
    ])
    expect(projectLinks({})).toEqual([])
  })
})

describe('sourceLabel', () => {
  it('derives open or closed source from the repo link', () => {
    expect(sourceLabel({ repoUrl: REPO })).toBe('Open source')
    expect(sourceLabel({})).toBe('Closed source')
  })
})

describe('PROJECTS content', () => {
  it('has unique slugs and leads with HOI4', () => {
    const slugs = PROJECTS.map((project) => project.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(slugs[0]).toBe('encircled')
  })

  it('gives every project its card and panel text', () => {
    for (const project of PROJECTS) {
      expect(project.summary).not.toBe('')
      expect(project.description).not.toBe('')
      expect(project.highlights.length).toBeGreaterThan(0)
    }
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
