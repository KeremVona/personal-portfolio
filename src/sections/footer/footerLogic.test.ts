import { describe, expect, it } from 'vitest'
import { canCopy, nextPrismPhase } from './footerLogic'

describe('canCopy', () => {
  it('needs a clipboard with writeText', () => {
    expect(canCopy({ clipboard: { writeText: () => {} } })).toBe(true)
    expect(canCopy({ clipboard: {} })).toBe(false)
    expect(canCopy({})).toBe(false)
    expect(canCopy(undefined)).toBe(false)
  })
})

describe('nextPrismPhase', () => {
  it('handles live prefers-reduced-motion transitions including rapid toggle during leaving', () => {
    expect(nextPrismPhase('shown', true, true, false)).toBe('leaving')
    expect(nextPrismPhase('loading', true, true, false)).toBe('off')
    // Toggling reduce OFF again within the 400ms fade recovers straight to 'shown'
    expect(nextPrismPhase('leaving', false, true, false)).toBe('shown')
    // A WebGL-failed prism tearing down must never revive to 'shown'
    expect(nextPrismPhase('leaving', false, true, true)).toBe('leaving')
    // Toggling reduce OFF from 'off' only resumes when IntersectionObserver exists and WebGL didn't fail
    expect(nextPrismPhase('off', false, true, false)).toBe('waiting')
    expect(nextPrismPhase('off', false, false, false)).toBe('off')
    expect(nextPrismPhase('off', false, true, true)).toBe('off')
  })
})
