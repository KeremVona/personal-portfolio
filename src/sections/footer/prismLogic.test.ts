import { describe, expect, it } from 'vitest'
import {
  ART_SIZE,
  CASING,
  CRT,
  PHONE_CROP_X,
  PRISM_LOOK,
  clientToArt,
  computeArtMapping,
  computeOptics,
  computerBoxInFooter,
  createPrismState,
  isNearComputer,
  isPrismAtRest,
  keyboardBeamPoint,
  sdRoundedBox,
  stepPrismState,
} from './prismLogic'

describe('computeArtMapping and coordinate transforms', () => {
  it('returns null when either footer or art rect has zero or negative size', () => {
    const ok = { left: 0, top: 0, width: 1440, height: 900 }
    expect(
      computeArtMapping(ok, { left: 0, top: 0, width: 0, height: 810 }),
    ).toBeNull()
    expect(
      computeArtMapping(ok, { left: 0, top: 0, width: 1440, height: 0 }),
    ).toBeNull()
    expect(
      computeArtMapping({ left: 0, top: 0, width: 0, height: 900 }, ok),
    ).toBeNull()
    expect(
      computeArtMapping(ok, { left: 0, top: 0, width: -10, height: 810 }),
    ).toBeNull()
  })

  it('maps wide 2730x1536 art across the footer including extra sky above the image', () => {
    const footerRect = { left: 0, top: 100, width: 1440, height: 950 }
    const artRect = { left: 0, top: 240, width: 1440, height: 810 }
    const mapping = computeArtMapping(footerRect, artRect)
    expect(mapping).not.toBeNull()
    if (!mapping) return

    expect(mapping.scaleX).toBeCloseTo(ART_SIZE.w / 1440, 5)
    expect(mapping.scaleY).toBeCloseTo(ART_SIZE.h / 810, 5)
    // Top edge of the art image (clientY = 240) maps to artY = 0.
    const artTop = clientToArt({ x: 720, y: 240 }, footerRect, mapping)
    expect(artTop.x).toBeCloseTo(ART_SIZE.w / 2, 3)
    expect(artTop.y).toBeCloseTo(0, 3)
    // Above the art image (clientY = 100) maps cleanly into negative artY.
    const aboveArt = clientToArt({ x: 720, y: 100 }, footerRect, mapping)
    expect(aboveArt.y).toBeLessThan(0)
  })

  it('maps the <=500px square centre phone crop using PHONE_CROP_X', () => {
    const footerRect = { left: 0, top: 0, width: 390, height: 844 }
    // Centred 506x506 square phone art inside a 390px wide footer
    const artRect = { left: -58, top: 338, width: 506, height: 506 }
    const mapping = computeArtMapping(footerRect, artRect)
    expect(mapping).not.toBeNull()
    if (!mapping) return

    const centre = clientToArt({ x: 195, y: 338 + 253 }, footerRect, mapping)
    expect(centre.x).toBeCloseTo(PHONE_CROP_X + ART_SIZE.h / 2, 1)
    expect(centre.y).toBeCloseTo(ART_SIZE.h / 2, 1)
  })

  it('places the computer hitbox centred in footer space for wide and phone crops', () => {
    const wideFooter = { left: 0, top: 0, width: 1440, height: 900 }
    const wideArt = { left: 0, top: 90, width: 1440, height: 810 }
    const wideBox = computerBoxInFooter(computeArtMapping(wideFooter, wideArt)!)
    expect(wideBox.width).toBeGreaterThan(150)
    expect(wideBox.height).toBeGreaterThan(200)
    expect(wideBox.left + wideBox.width / 2).toBeCloseTo(
      (CASING.cx / ART_SIZE.w) * 1440,
      2,
    )

    const phoneFooter = { left: 0, top: 0, width: 390, height: 844 }
    const phoneArt = { left: -58, top: 338, width: 506, height: 506 }
    const phoneBox = computerBoxInFooter(
      computeArtMapping(phoneFooter, phoneArt)!,
    )
    expect(phoneBox.width).toBeGreaterThan(100)
    expect(phoneBox.height).toBeGreaterThan(100)
    expect(phoneBox.left + phoneBox.width / 2).toBeCloseTo(
      ((CASING.cx - PHONE_CROP_X) / ART_SIZE.h) * 506 - 58,
      2,
    )
  })
})

describe('isNearComputer and computeOptics', () => {
  it('detects points inside or near the computer casing and rejects distant sky', () => {
    expect(isNearComputer({ x: CRT.cx, y: CRT.cy })).toBe(true)
    expect(
      isNearComputer({ x: CASING.cx - CASING.hx - 20, y: CASING.cy }),
    ).toBe(true)
    expect(isNearComputer({ x: CASING.cx, y: 200 })).toBe(false)
  })

  it('traces entry and exit on the casing boundary and refracts downward from the left', () => {
    const opt = computeOptics({ x: 500, y: CRT.cy }, PRISM_LOOK.ior)
    expect(Math.hypot(opt.dirIn.x, opt.dirIn.y)).toBeCloseTo(1, 5)
    expect(Math.hypot(opt.dirOut.x, opt.dirOut.y)).toBeCloseTo(1, 5)
    expect(opt.entry.x).toBeCloseTo(CASING.cx - CASING.hx, -1)
    expect(opt.exit.x).toBeCloseTo(CASING.cx + CASING.hx, -1)
    expect(
      Math.abs(sdRoundedBox(opt.entry.x, opt.entry.y, CASING)),
    ).toBeLessThan(2)
    expect(Math.abs(sdRoundedBox(opt.exit.x, opt.exit.y, CASING))).toBeLessThan(
      2,
    )
    // Incoming horizontal ray from left bends gently downward on exit
    expect(opt.dirOut.y).toBeGreaterThan(opt.dirIn.y)
  })

  it('lands entry and exit on the casing boundary from all four quadrants', () => {
    const probes = [
      { x: 2200, y: 760 },
      { x: 1366, y: 220 },
      { x: 1366, y: 1460 },
      { x: 640, y: 1350 },
    ]
    for (const p of probes) {
      const opt = computeOptics(p, PRISM_LOOK.ior)
      expect(Math.hypot(opt.dirIn.x, opt.dirIn.y)).toBeCloseTo(1, 5)
      expect(Math.hypot(opt.dirOut.x, opt.dirOut.y)).toBeCloseTo(1, 5)
      expect(
        Math.abs(sdRoundedBox(opt.entry.x, opt.entry.y, CASING)),
      ).toBeLessThan(2)
      expect(
        Math.abs(sdRoundedBox(opt.exit.x, opt.exit.y, CASING)),
      ).toBeLessThan(2)
    }
  })

  it('handles a pointer directly on the CRT centre without NaN', () => {
    const opt = computeOptics({ x: CRT.cx, y: CRT.cy }, PRISM_LOOK.ior)
    for (const v of [
      opt.entry.x,
      opt.entry.y,
      opt.exit.x,
      opt.exit.y,
      opt.dirIn.x,
      opt.dirIn.y,
      opt.dirOut.x,
      opt.dirOut.y,
    ]) {
      expect(Number.isFinite(v)).toBe(true)
    }
    expect(Math.hypot(opt.dirIn.x, opt.dirIn.y)).toBeCloseTo(1, 5)
    expect(Math.hypot(opt.dirOut.x, opt.dirOut.y)).toBeCloseTo(1, 5)
    expect(
      Math.abs(sdRoundedBox(opt.entry.x, opt.entry.y, CASING)),
    ).toBeLessThan(2)
    expect(Math.abs(sdRoundedBox(opt.exit.x, opt.exit.y, CASING))).toBeLessThan(
      2,
    )
  })
})

describe('stepPrismState, isPrismAtRest and keyboardBeamPoint', () => {
  it('snaps pointer when waking from calm, ramps up fast, and settles to exact zero on release', () => {
    let state = createPrismState()
    const idleTarget = { active: false, hover: false, pointer: state.pointer }
    expect(isPrismAtRest(state, idleTarget)).toBe(true)

    const holdTarget = {
      active: true,
      hover: false,
      pointer: { x: 420, y: 610 },
    }
    // First frame waking from calm snaps pointer immediately instead of sweeping from old spot
    state = stepPrismState(state, holdTarget, 1 / 60)
    expect(state.pointer).toEqual({ x: 420, y: 610 })

    // Reaches >0.7 intensity within ~0.15s
    for (let i = 0; i < 8; i++)
      state = stepPrismState(state, holdTarget, 1 / 60)
    expect(state.active).toBeGreaterThan(0.7)

    // Release fades smoothly and settles to exact 0 within 1.6s
    const releaseTarget = {
      active: false,
      hover: false,
      pointer: holdTarget.pointer,
    }
    for (let i = 0; i < 20; i++)
      state = stepPrismState(state, releaseTarget, 1 / 60)
    expect(state.active).toBeGreaterThan(0.05)
    expect(state.active).toBeLessThan(0.35)

    for (let i = 0; i < 100; i++)
      state = stepPrismState(state, releaseTarget, 1 / 60)
    expect(state.active).toBe(0)
    expect(isPrismAtRest(state, releaseTarget)).toBe(true)
  })

  it('clamps negative and huge dt safely', () => {
    const start = createPrismState()
    const target = { active: true, hover: true, pointer: { x: 600, y: 700 } }
    const neg = stepPrismState(start, target, -1)
    expect(neg.active).toBe(0)
    const huge = stepPrismState(start, target, 10)
    expect(huge.active).toBeGreaterThan(0)
    expect(huge.active).toBeLessThan(0.6)
  })

  it('keyboardBeamPoint traces finite points outside the casing over time', () => {
    const a = keyboardBeamPoint(0)
    const b = keyboardBeamPoint(2)
    expect(sdRoundedBox(a.x, a.y, CASING)).toBeGreaterThan(200)
    expect(sdRoundedBox(b.x, b.y, CASING)).toBeGreaterThan(200)
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(50)
  })
})
