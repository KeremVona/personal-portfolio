/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  canAnimateTheme,
  createThemeTransitionController,
  initialTheme,
  readSaved,
  save,
  transitionRadius,
  type Theme,
  type ThemeTransitionHandle,
} from './themeLogic'

const throwing = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
}

describe('initialTheme', () => {
  it('uses a saved choice over the device', () => {
    expect(initialTheme('night', false)).toBe('night')
    expect(initialTheme('day', true)).toBe('day')
  })

  it('follows the device when nothing valid is saved', () => {
    expect(initialTheme(null, true)).toBe('night')
    expect(initialTheme('bogus', false)).toBe('day')
  })
})

describe('storage', () => {
  it('never throws when storage is blocked', () => {
    expect(readSaved(throwing)).toBeNull()
    expect(() => save(throwing, 'night')).not.toThrow()
    expect(readSaved(null)).toBeNull()
  })
})

describe('index.html', () => {
  it('sets the theme before first paint with the same key and rule', () => {
    const html = readFileSync('index.html', 'utf8')
    expect(html).toContain("localStorage.getItem('theme')")
    expect(html).toContain('prefers-color-scheme: dark')
    expect(html).toContain('dataset.theme')
  })
})

describe('transitionRadius', () => {
  it('reaches the farthest corner of the viewport from any button origin', () => {
    expect(
      transitionRadius({ x: 0, y: 0 }, { width: 1000, height: 800 }),
    ).toBeCloseTo(Math.hypot(1000, 800), 6)
    expect(
      transitionRadius({ x: 960, y: 40 }, { width: 1000, height: 800 }),
    ).toBeCloseTo(Math.hypot(960, 760), 6)
  })

  it('stays non-negative even if an origin is outside the viewport', () => {
    expect(
      transitionRadius({ x: -20, y: 20 }, { width: 400, height: 600 }),
    ).toBeCloseTo(Math.hypot(420, 580), 6)
  })
})

describe('canAnimateTheme', () => {
  it('requires View Transitions support and motion allowed', () => {
    expect(canAnimateTheme(true, false)).toBe(true)
    expect(canAnimateTheme(false, false)).toBe(false)
    expect(canAnimateTheme(true, true)).toBe(false)
    expect(canAnimateTheme(false, true)).toBe(false)
  })
})

function deferred() {
  let resolve!: () => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('createThemeTransitionController', () => {
  function setup(initial: Theme = 'day') {
    let theme: Theme = initial
    let reduced = false
    const applied: Theme[] = []
    const events: string[] = []
    const transitions: {
      callback: () => Promise<void> | void
      skipped: boolean
      ready: ReturnType<typeof deferred>
      finished: ReturnType<typeof deferred>
      updateCallbackDone: ReturnType<typeof deferred>
      handle: ThemeTransitionHandle
    }[] = []
    const imageWaits: {
      signal: AbortSignal
      done: ReturnType<typeof deferred>
    }[] = []

    const controller = createThemeTransitionController({
      current: () => theme,
      apply: (next) => {
        theme = next
        applied.push(next)
      },
      flushApply: (next) => {
        theme = next
        applied.push(next)
      },
      prefersReducedMotion: () => reduced,
      viewport: () => ({ width: 1000, height: 800 }),
      prepareTransition: (dir, origin, radius) => {
        events.push(
          `prepare:${dir}:${origin.x},${origin.y}:${Math.round(radius)}`,
        )
      },
      releaseSnap: () => {
        events.push('releaseSnap')
      },
      clearTransition: () => {
        events.push('clear')
      },
      waitForImages: (signal) => {
        const done = deferred()
        imageWaits.push({ signal, done })
        return done.promise
      },
      startViewTransition: (callback) => {
        const ready = deferred()
        const finished = deferred()
        const updateCallbackDone = deferred()
        const entry = {
          callback,
          skipped: false,
          ready,
          finished,
          updateCallbackDone,
          handle: {
            ready: ready.promise,
            finished: finished.promise,
            updateCallbackDone: updateCallbackDone.promise,
            skipTransition: () => {
              entry.skipped = true
            },
          },
        }
        transitions.push(entry)
        return entry.handle
      },
    })

    return {
      controller,
      getTheme: () => theme,
      setReduced: (value: boolean) => {
        reduced = value
      },
      applied,
      events,
      transitions,
      imageWaits,
    }
  }

  it('runs Dusk expand lifecycle and cleans up once finished', async () => {
    const ctx = setup('day')
    const next = ctx.controller.nextTheme()
    expect(next).toBe('night')
    ctx.controller.switchTo(next, { x: 960, y: 40 })
    expect(ctx.events).toEqual(['prepare:to-night:960,40:1224'])
    expect(ctx.transitions).toHaveLength(1)

    const cbPromise = Promise.resolve(ctx.transitions[0].callback())
    expect(ctx.getTheme()).toBe('night')
    expect(ctx.imageWaits).toHaveLength(1)
    ctx.imageWaits[0].done.resolve()
    await cbPromise

    ctx.transitions[0].ready.resolve()
    await Promise.resolve()
    expect(ctx.events).toContain('releaseSnap')

    ctx.transitions[0].finished.resolve()
    await Promise.resolve()
    expect(ctx.events.at(-1)).toBe('clear')
  })

  it('reverses cleanly on rapid double-click before callback 1 runs and suppresses stale callback 1', async () => {
    const ctx = setup('day')
    // Click 1: Day -> Night (callback not run yet)
    const first = ctx.controller.nextTheme()
    expect(first).toBe('night')
    ctx.controller.switchTo(first, { x: 960, y: 40 })
    expect(ctx.getTheme()).toBe('day')

    // Click 2 within ~16ms: pendingTheme is 'night', so nextTheme flips back to 'day'.
    const second = ctx.controller.nextTheme()
    expect(second).toBe('day')
    ctx.controller.switchTo(second, { x: 960, y: 40 })

    expect(ctx.transitions[0].skipped).toBe(true)
    // Already on 'day', so no redundant second wave is started.
    expect(ctx.transitions).toHaveLength(1)

    // Even if the browser still invokes vt1's skipped callback, it must be a no-op.
    await ctx.transitions[0].callback()
    expect(ctx.getTheme()).toBe('day')
    expect(ctx.applied).toEqual([])
  })

  it('cancels and reverses mid-animation without vt1 cleanup clobbering vt2', async () => {
    const ctx = setup('day')
    ctx.controller.switchTo('night', { x: 960, y: 40 })
    const cb1 = Promise.resolve(ctx.transitions[0].callback())
    expect(ctx.getTheme()).toBe('night')
    expect(ctx.imageWaits[0].signal.aborted).toBe(false)

    // Click 2 mid-transition while vt1 is awaiting image decode.
    expect(ctx.controller.nextTheme()).toBe('day')
    ctx.controller.switchTo('day', { x: 960, y: 40 })
    expect(ctx.transitions[0].skipped).toBe(true)
    expect(ctx.imageWaits[0].signal.aborted).toBe(true)
    expect(ctx.transitions).toHaveLength(2)

    ctx.imageWaits[0].done.resolve()
    await cb1

    // Stale vt1 finishing must NOT clear vt2's active transition attributes.
    const eventsBeforeStaleFinish = ctx.events.length
    ctx.transitions[0].finished.resolve()
    await Promise.resolve()
    expect(ctx.events.length).toBe(eventsBeforeStaleFinish)

    // Now vt2 runs and completes cleanly on 'day'.
    const cb2 = Promise.resolve(ctx.transitions[1].callback())
    expect(ctx.getTheme()).toBe('day')
    ctx.imageWaits[1].done.resolve()
    await cb2
    ctx.transitions[1].finished.resolve()
    await Promise.resolve()
    expect(ctx.events.at(-1)).toBe('clear')
  })

  it('cleans up without unhandled rejections if View Transition promises reject', async () => {
    const ctx = setup('night')
    ctx.controller.switchTo('day', { x: 100, y: 100 })
    ctx.transitions[0].updateCallbackDone.reject(new Error('cb failed'))
    ctx.transitions[0].ready.reject(new Error('ready aborted'))
    ctx.transitions[0].finished.reject(new Error('finished aborted'))
    await new Promise((r) => setTimeout(r, 0))
    expect(ctx.events.at(-1)).toBe('clear')
  })

  it('cancels an active transition when external theme changes or reduced motion is enabled', () => {
    const ctx = setup('day')
    ctx.controller.switchTo('night', { x: 100, y: 100 })
    ctx.controller.applyExternal('night')
    expect(ctx.transitions[0].skipped).toBe(true)
    expect(ctx.getTheme()).toBe('night')

    ctx.setReduced(true)
    ctx.controller.switchTo('day', { x: 100, y: 100 })
    expect(ctx.transitions).toHaveLength(1)
    expect(ctx.getTheme()).toBe('day')
  })
})
