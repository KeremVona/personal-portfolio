import { describe, expect, it } from 'vitest'
import { shouldReveal } from './revealLogic'

describe('shouldReveal', () => {
  it('reveals when any entry in a batch is in view, not just the first', () => {
    expect(
      shouldReveal([{ isIntersecting: false }, { isIntersecting: true }]),
    ).toBe(true)
  })

  it('reveals when an entry has already been scrolled past above the viewport', () => {
    expect(
      shouldReveal([
        {
          isIntersecting: false,
          boundingClientRect: { bottom: -120 },
          rootBounds: { top: 0 },
        },
      ]),
    ).toBe(true)
  })

  it('stays hidden when every entry is still below the viewport', () => {
    expect(
      shouldReveal([
        {
          isIntersecting: false,
          boundingClientRect: { bottom: 1200 },
          rootBounds: { top: 0 },
        },
      ]),
    ).toBe(false)
    expect(shouldReveal([{ isIntersecting: false }])).toBe(false)
    expect(
      shouldReveal([
        {
          isIntersecting: false,
          boundingClientRect: { bottom: -120 },
          rootBounds: null,
        },
      ]),
    ).toBe(false)
    expect(shouldReveal([])).toBe(false)
  })
})
