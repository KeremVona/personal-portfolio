import { describe, expect, it } from 'vitest'
import {
  MAX_RIPPLES,
  VERTEX,
  addRipple,
  fragmentShaders,
  glowQuadVertices,
  rippleDone,
  rippleSlots,
  type Ripple,
} from './renderer'

describe('rippleDone', () => {
  const at = { x: 0, y: 0 }

  it('keeps a click ripple for its whole life', () => {
    expect(rippleDone({ at, age: 1.7 })).toBe(false)
    expect(rippleDone({ at, age: 1.9 })).toBe(true)
  })

  it('ends a wake sooner, by its pace', () => {
    expect(rippleDone({ at, age: 0.7, size: 0.3, pace: 2.2 })).toBe(false)
    expect(rippleDone({ at, age: 0.9, size: 0.3, pace: 2.2 })).toBe(true)
  })
})

describe('addRipple', () => {
  const at = { x: 0, y: 0 }
  const wake = (age: number): Ripple => ({ at, age, size: 0.3, pace: 2.2 })
  const full = () => [
    { at, age: 1 },
    ...Array.from({ length: MAX_RIPPLES - 1 }, (_, i) => wake(i / 100)),
  ]

  it('skips a wake when the pond is full, keeping the click', () => {
    const ripples = full()
    addRipple(ripples, wake(0))
    expect(ripples).toHaveLength(MAX_RIPPLES)
    expect(ripples[0].size).toBeUndefined()
  })

  it('makes room for a click by dropping the oldest wake', () => {
    const ripples = full()
    addRipple(ripples, { at, age: 0 })
    expect(ripples).toHaveLength(MAX_RIPPLES)
    expect(ripples.filter((r) => !r.size)).toHaveLength(2)
    expect(ripples[1].age).toBe(0.01)
  })

  it('adds freely while there is room', () => {
    const ripples: Ripple[] = []
    addRipple(ripples, wake(0))
    expect(ripples).toHaveLength(1)
  })
})

describe('addRipple with fewer slots', () => {
  it('keeps to the slots the device allows', () => {
    const at = { x: 0, y: 0 }
    const ripples: Ripple[] = [
      { at, age: 0 },
      { at, age: 0 },
    ]
    addRipple(ripples, { at, age: 0, size: 0.3, pace: 2.2 }, 2)
    expect(ripples).toHaveLength(2)
  })
})

describe('rippleSlots', () => {
  it('fits the ripples in the fragment uniforms WebGL1 guarantees', () => {
    expect(rippleSlots(16)).toBe(8)
  })

  it('uses up to MAX_RIPPLES where the device has room', () => {
    expect(rippleSlots(221)).toBe(MAX_RIPPLES)
  })

  it('never goes below four', () => {
    expect(rippleSlots(9)).toBe(4)
  })
})

describe('shaders', () => {
  // A uniform in both stages must have the same precision, and fragment precision can
  // fall back to mediump on some phones, so fragment shaders don't share the vertex ones.
  it('keep vertex uniforms out of the fragment shaders', () => {
    const names = [...VERTEX.matchAll(/uniform\s+\w+\s+(\w+)/g)].map(
      (m) => m[1],
    )
    for (const source of Object.values(fragmentShaders(8)))
      for (const name of names)
        expect(source).not.toMatch(
          new RegExp(String.raw`uniform\s+\w+\s+${name}\b`),
        )
  })

  it('size the ripple arrays to the slots and stay inside the WebGL1 16-vector budget', () => {
    const slots = rippleSlots(16)
    const { water, rings } = fragmentShaders(slots)
    expect(water).toContain(`u_ripples[${slots}]`)
    expect(rings).toContain(`u_ripples[${slots}]`)
    const nonSamplerNonArray = [
      ...water.matchAll(/uniform\s+(?!sampler2D\b)\w+\s+\w+\s*;/g),
    ].length
    expect(nonSamplerNonArray + slots).toBeLessThanOrEqual(16)
  })

  it('include the night lantern glow shader and never use inverted numeric smoothstep edges', () => {
    const shaders = fragmentShaders(8)
    expect(shaders.glow).toContain('gl_FragColor')
    for (const source of Object.values(shaders)) {
      for (const match of source.matchAll(
        /smoothstep\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,/g,
      )) {
        expect(Number(match[1])).toBeLessThan(Number(match[2]))
      }
    }
  })
})

describe('glowQuadVertices', () => {
  it('places a finite, centred glow quad around the koi front-mid body', () => {
    const line = Array.from({ length: 11 }, (_, i) => ({
      x: 500 - i * 20,
      y: 600,
    }))
    const quad = glowQuadVertices(line, 300, 0)
    expect(quad).toHaveLength(16)
    for (const v of quad) expect(Number.isFinite(v)).toBe(true)
    // Centre of the 4 corners equals the anchor point (index round(10 * 0.35) = 4 → x = 420, y = 600).
    const avgX = (quad[0] + quad[4] + quad[8] + quad[12]) / 4
    const avgY = (quad[1] + quad[5] + quad[9] + quad[13]) / 4
    expect(avgX).toBeCloseTo(420, 4)
    expect(avgY).toBeCloseTo(600, 4)
    // Half-extents: rx = 300 * 0.52 * 1.15 = 179.4, ry = 300 * 0.52 * 0.72 = 112.32
    expect(Math.abs(quad[8] - quad[0]) / 2).toBeCloseTo(300 * 0.52 * 1.15, 3)
    expect(Math.abs(quad[5] - quad[1]) / 2).toBeCloseTo(300 * 0.52 * 0.72, 3)
    // UV corners: (0,0), (0,1), (1,0), (1,1)
    expect([
      quad[2],
      quad[3],
      quad[6],
      quad[7],
      quad[10],
      quad[11],
      quad[14],
      quad[15],
    ]).toEqual([0, 0, 0, 1, 1, 0, 1, 1])
  })

  it('rotates the glow quad cleanly along a 90-degree heading', () => {
    const line = [{ x: 100, y: 200 }]
    const quad = glowQuadVertices(line, 200, Math.PI / 2)
    // At 90deg, local x maps to +y and local y maps to -x.
    expect(Math.abs(quad[9] - quad[1]) / 2).toBeCloseTo(200 * 0.52 * 1.15, 3)
    expect(Math.abs(quad[4] - quad[0]) / 2).toBeCloseTo(200 * 0.52 * 0.72, 3)
  })

  it('zeroes a reused output buffer when the centreline is empty', () => {
    const out = new Float32Array(16).fill(99)
    expect(glowQuadVertices([], 300, 0, out)).toBe(out)
    expect([...out]).toEqual(new Array(16).fill(0))
  })
})
