import { describe, expect, it } from 'vitest'
import { hashTarget, shouldScrollToHash } from './hashTarget'

describe('hashTarget', () => {
  it('returns the element id from a location hash', () => {
    expect(hashTarget('#about')).toBe('about')
    expect(hashTarget('#caf%C3%A9')).toBe('café')
    expect(hashTarget('')).toBe('')
  })

  it('never throws on a malformed hash; falls back to the raw text', () => {
    expect(hashTarget('#100%')).toBe('100%')
    expect(hashTarget('#%E0')).toBe('%E0')
  })
})

describe('shouldScrollToHash', () => {
  it('scrolls on a fresh navigation or unknown type', () => {
    expect(shouldScrollToHash('navigate')).toBe(true)
    expect(shouldScrollToHash(undefined)).toBe(true)
  })

  it('skips reload and back/forward so the browser keeps scroll restoration', () => {
    expect(shouldScrollToHash('reload')).toBe(false)
    expect(shouldScrollToHash('back_forward')).toBe(false)
  })
})
