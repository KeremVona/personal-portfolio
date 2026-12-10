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
  createPrismInteraction,
  createPrismState,
  endMouseHold,
  endTouchHold,
  handleMouseMove,
  isHoldingInteraction,
  isNearComputer,
  isPrismAtRest,
  isPrismSettled,
  keyboardBeamPoint,
  moveTouchHold,
  prismCursor,
  releaseAllInteractions,
  resetPrismState,
  sdRoundedBox,
  startTouchHold,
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

  it('maps the 501px wide boundary where 900px art overflows left and right cleanly', () => {
    const footerRect = { left: 0, top: 0, width: 501, height: 860 }
    // At 501px, --art-w = max(501px, 900px) = 900px centred -> left = -199.5, height = 506.37
    const artH = (900 * ART_SIZE.h) / ART_SIZE.w
    const artRect = { left: -199.5, top: 353.63, width: 900, height: artH }
    const mapping = computeArtMapping(footerRect, artRect)
    expect(mapping).not.toBeNull()
    if (!mapping) return

    // Viewport horizontal centre (250.5) maps to art horizontal centre (1365)
    const centre = clientToArt(
      { x: 250.5, y: 353.63 + artH / 2 },
      footerRect,
      mapping,
    )
    expect(centre.x).toBeCloseTo(ART_SIZE.w / 2, 1)
    expect(centre.y).toBeCloseTo(ART_SIZE.h / 2, 1)
    const box = computerBoxInFooter(mapping)
    expect(box.left + box.width / 2).toBeCloseTo(
      (CASING.cx / ART_SIZE.w) * 900 - 199.5,
      1,
    )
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
  it('fires strikePulse on wake, cuts beam faster than phosphor afterglow on release, and settles cleanly', () => {
    expect(PRISM_LOOK.dayAlpha).toBe(0.68)
    let state = createPrismState()
    const idleTarget = { active: false, hover: false, pointer: state.pointer }
    expect(isPrismAtRest(state, idleTarget)).toBe(true)

    const holdTarget = {
      active: true,
      hover: false,
      pointer: { x: 420, y: 610 },
    }
    // First frame waking from calm snaps pointer immediately and triggers strikePulse
    state = stepPrismState(state, holdTarget, 1 / 60)
    expect(state.pointer).toEqual({ x: 420, y: 610 })
    expect(state.strikePulse).toBeGreaterThan(0.75)

    // Reaches strong beam & glow within ~0.15s while strikePulse decays
    for (let i = 0; i < 8; i++)
      state = stepPrismState(state, holdTarget, 1 / 60)
    expect(state.beamActive).toBeGreaterThan(0.8)
    expect(state.glowActive).toBeGreaterThan(0.65)
    expect(state.strikePulse).toBeLessThan(0.55)

    // Hold long enough for strikePulse to finish cleanly
    for (let i = 0; i < 90; i++)
      state = stepPrismState(state, holdTarget, 1 / 60)
    expect(state.strikePulse).toBe(0)

    // Release: white beam drops quickly while CRT/rainbow glow lingers like phosphor
    const releaseTarget = {
      active: false,
      hover: false,
      pointer: holdTarget.pointer,
    }
    for (let i = 0; i < 14; i++)
      state = stepPrismState(state, releaseTarget, 1 / 60)
    expect(state.beamActive).toBeLessThan(0.2)
    expect(state.glowActive).toBeGreaterThan(state.beamActive + 0.25)
    expect(isPrismSettled(state, releaseTarget)).toBe(false)

    // Within 2.4s all envelopes reach exact 0 and sleep
    for (let i = 0; i < 140; i++)
      state = stepPrismState(state, releaseTarget, 1 / 60)
    expect(state.beamActive).toBe(0)
    expect(state.glowActive).toBe(0)
    expect(state.strikePulse).toBe(0)
    expect(isPrismAtRest(state, releaseTarget)).toBe(true)
    expect(isPrismSettled(state, releaseTarget)).toBe(true)
  })

  it('clamps negative, NaN and huge dt safely', () => {
    const start = createPrismState()
    const target = { active: true, hover: true, pointer: { x: 600, y: 700 } }
    expect(stepPrismState(start, target, -1).beamActive).toBe(0)
    expect(stepPrismState(start, target, Number.NaN)).toBe(start)
    expect(stepPrismState(start, target, Number.POSITIVE_INFINITY)).toBe(start)
    const huge = stepPrismState(start, target, 10)
    expect(huge.beamActive).toBeGreaterThan(0)
    expect(huge.beamActive).toBeLessThan(0.7)
  })

  it('keyboardBeamPoint traces finite points outside the casing over time', () => {
    const a = keyboardBeamPoint(0)
    const b = keyboardBeamPoint(2)
    expect(sdRoundedBox(a.x, a.y, CASING)).toBeGreaterThan(200)
    expect(sdRoundedBox(b.x, b.y, CASING)).toBeGreaterThan(200)
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(50)
  })
})

describe('review fixes: interaction release, idle sleep, cursor and multi-touch', () => {
  it('clears stale hover when hovering computer, holding, dragging to sky, and releasing (Critical #1)', () => {
    let inter = createPrismInteraction()
    // 1. Hover computer
    inter = handleMouseMove(inter, 0, { x: CRT.cx, y: CRT.cy })
    expect(inter.hover).toBe(true)
    // 2. Press down and drag far into the sky
    inter = { ...inter, mouseHold: true }
    inter = handleMouseMove(inter, 1, { x: 400, y: 220 })
    // 3. Release in sky -> hover must become false
    inter = endMouseHold(inter, { x: 400, y: 220 })
    expect(inter.mouseHold).toBe(false)
    expect(inter.hover).toBe(false)

    // Releasing via blur/outside (null release point) also clears hover
    const hoveredHold = {
      ...createPrismInteraction(),
      hover: true,
      mouseHold: true,
    }
    const blurred = endMouseHold(hoveredHold, null)
    expect(blurred.mouseHold).toBe(false)
    expect(blurred.hover).toBe(false)
  })

  it('releases keyboard, mouse, touch holds and hover together on window blur or hide (Important #1 & #4)', () => {
    const active = {
      mouseHold: true,
      touchPointerId: 7,
      keyHold: true,
      hover: true,
      pointer: { x: 500, y: 500 },
    }
    const cleared = releaseAllInteractions(active)
    expect(isHoldingInteraction(cleared)).toBe(false)
    expect(cleared.keyHold).toBe(false)
    expect(cleared.mouseHold).toBe(false)
    expect(cleared.touchPointerId).toBeNull()
    expect(cleared.hover).toBe(false)

    const liveState = {
      beamActive: 0.9,
      glowActive: 0.95,
      strikePulse: 0.4,
      wasActive: true,
      hover: 0.8,
      pointer: { x: 500, y: 500 },
    }
    const reset = resetPrismState(liveState)
    expect(reset.beamActive).toBe(0)
    expect(reset.glowActive).toBe(0)
    expect(reset.strikePulse).toBe(0)
    expect(reset.wasActive).toBe(false)
    expect(reset.hover).toBe(0)
  })

  it('ends mouse hold if pointermove observes primary button released (Important #2)', () => {
    const holding = {
      ...createPrismInteraction(),
      mouseHold: true,
      hover: true,
    }
    // buttons = 0 means primary mouse button was released outside our pointerup listener
    const next = handleMouseMove(holding, 0, { x: 300, y: 300 })
    expect(next.mouseHold).toBe(false)
    expect(next.hover).toBe(false)
  })

  it('lets rAF sleep once stationary hover converges while keeping hover rendered (Important #3)', () => {
    const ptr = { x: CRT.cx + 20, y: CRT.cy }
    let state = {
      beamActive: 0,
      glowActive: 0,
      strikePulse: 0,
      wasActive: false,
      hover: 0,
      pointer: ptr,
    }
    const hoverTarget = { active: false, hover: true, pointer: ptr }
    expect(isPrismSettled(state, hoverTarget)).toBe(false)
    for (let i = 0; i < 90; i++)
      state = stepPrismState(state, hoverTarget, 1 / 60)
    expect(state.hover).toBe(1)
    expect(isPrismAtRest(state, hoverTarget)).toBe(false)
    expect(isPrismSettled(state, hoverTarget)).toBe(true)
    // Moving the cursor wakes the loop again
    expect(
      isPrismSettled(state, {
        ...hoverTarget,
        pointer: { x: CRT.cx - 40, y: CRT.cy },
      }),
    ).toBe(false)
  })

  it('reports crosshair cursor when hovering computer halo and grabbing during mouse drag (Important #5)', () => {
    const idle = createPrismInteraction()
    expect(prismCursor(idle)).toBe('')
    const near = handleMouseMove(idle, 0, {
      x: CASING.cx - CASING.hx - 20,
      y: CASING.cy,
    })
    expect(prismCursor(near)).toBe('crosshair')
    const dragging = { ...near, mouseHold: true }
    expect(prismCursor(dragging)).toBe('grabbing')
  })

  it('tracks only the primary touch pointerId and ignores secondary touches (Important #6)', () => {
    let inter = createPrismInteraction()
    // Non-primary finger cannot start touch hold
    inter = startTouchHold(inter, 2, false, { x: 1300, y: 900 })
    expect(inter.touchPointerId).toBeNull()

    // Primary finger (id 1) starts hold
    inter = startTouchHold(inter, 1, true, { x: 1300, y: 900 })
    expect(inter.touchPointerId).toBe(1)
    expect(inter.pointer).toEqual({ x: 1300, y: 900 })

    // Secondary finger (id 2) moving or lifting must NOT hijack aim or cancel id 1
    inter = moveTouchHold(inter, 2, { x: 100, y: 100 })
    expect(inter.pointer).toEqual({ x: 1300, y: 900 })
    inter = endTouchHold(inter, 2)
    expect(inter.touchPointerId).toBe(1)

    // Primary finger (id 1) moving updates aim and lifting ends hold
    inter = moveTouchHold(inter, 1, { x: 900, y: 700 })
    expect(inter.pointer).toEqual({ x: 900, y: 700 })
    inter = endTouchHold(inter, 1)
    expect(inter.touchPointerId).toBeNull()
  })

  it('re-triggers strikePulse on rapid tap-release-tap once beamActive < 0.18, suppresses on 120Hz hold, and keeps rAF awake while strikePulse > 0', () => {
    const ptr = { x: 420, y: 610 }
    const hold = { active: true, hover: false, pointer: ptr }
    const release = { active: false, hover: false, pointer: ptr }

    // Single 120Hz hold: fires strikePulse on frame 1 only and decays monotonically on frame 2..5
    let highHz = createPrismState()
    highHz = stepPrismState(highHz, hold, 1 / 120)
    const p1 = highHz.strikePulse
    expect(p1).toBeGreaterThan(0.9)
    highHz = stepPrismState(highHz, hold, 1 / 120)
    expect(highHz.strikePulse).toBeLessThan(p1)

    // Brief tap (~33ms) + ~210ms release: beamActive drops < 0.18 while strikePulse is still > 0.15
    let rapid = createPrismState()
    rapid = stepPrismState(rapid, hold, 1 / 60)
    rapid = stepPrismState(rapid, hold, 1 / 60)
    for (let i = 0; i < 13; i++) rapid = stepPrismState(rapid, release, 1 / 60)
    expect(rapid.beamActive).toBeLessThan(0.18)
    expect(rapid.strikePulse).toBeGreaterThan(0.15)
    // Re-pressing now must fire a fresh strikePulse (> 0.85)
    rapid = stepPrismState(rapid, hold, 1 / 60)
    expect(rapid.strikePulse).toBeGreaterThan(0.85)

    // Re-pressing while beamActive is still >= 0.18 does NOT re-trigger strikePulse
    let warm = stepPrismState(createPrismState(), hold, 1 / 60)
    for (let i = 0; i < 30; i++) warm = stepPrismState(warm, hold, 1 / 60)
    warm = stepPrismState(warm, release, 1 / 60) // beamActive still ~0.85
    const beforeRehold = warm.strikePulse
    warm = stepPrismState(warm, hold, 1 / 60)
    expect(warm.strikePulse).toBeLessThanOrEqual(beforeRehold)

    // isPrismSettled must stay false if only strikePulse > 0
    expect(
      isPrismSettled(
        {
          beamActive: 0,
          glowActive: 0,
          strikePulse: 0.1,
          wasActive: false,
          hover: 0,
          pointer: ptr,
        },
        release,
      ),
    ).toBe(false)
  })
})
