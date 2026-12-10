/**
 * Pure geometry, refraction optics, art-to-DOM coordinate mapping and animation
 * smoothing for the footer hilltop computer prism. Zero DOM or WebGL dependencies.
 * See docs/superpowers/specs/2026-12-10-footer-prism-design.md.
 */

export interface Point {
  x: number
  y: number
}

export interface Rect {
  left: number
  top: number
  width: number
  height: number
}

export interface Box {
  cx: number
  cy: number
  hx: number
  hy: number
  r: number
}

/** Maps a CSS pixel offset inside `.sky-footer` into the 2730x1536 art space. */
export interface ArtMapping {
  originX: number
  originY: number
  scaleX: number
  scaleY: number
}

export interface PrismOptics {
  entry: Point
  exit: Point
  dirIn: Point
  dirOut: Point
}

export interface PrismState {
  beamActive: number
  glowActive: number
  strikePulse: number
  wasActive: boolean
  hover: number
  pointer: Point
}

export interface PrismTarget {
  active: boolean
  hover: boolean
  pointer: Point
}

export type PrismCursor = '' | 'crosshair' | 'grabbing'

export interface PrismInteraction {
  mouseHold: boolean
  touchPointerId: number | null
  keyHold: boolean
  hover: boolean
  pointer: Point
}

/** Source art dimensions (scripts/prepare-footer-art.mjs). */
export const ART_SIZE = { w: 2730, h: 1536 } as const
/** Left offset of the 1536x1536 centre square phone crop inside the wide art. */
export const PHONE_CROP_X = (ART_SIZE.w - ART_SIZE.h) / 2
/** Computer casing and CRT screen bounds measured on sky.webp (2730x1536). */
export const CASING: Box = { cx: 1366, cy: 945, hx: 216, hy: 245, r: 24 }
export const CRT: Box = { cx: 1366, cy: 890, hx: 165, hy: 134, r: 22 }

/** Option B (Warm CRT Prism) look constants agreed in the design spec. */
export const PRISM_LOOK = {
  beamCore: 5.5,
  beamHalo: 56,
  beamIntensity: 0.92,
  flareSize: 1.25,
  bokehStrength: 0.55,
  crtCaustic: 0.95,
  crtBloom: 0.58,
  fanBaseW: 52,
  fanSpread: 0.3,
  fanDecay: 1180,
  fanIntensity: 0.96,
  iridStrength: 0.36,
  ior: 1.4,
  dayAlpha: 0.68,
} as const

/** Shader clock wraps every hour so medium-precision mobile GPUs keep full accuracy. */
export const PRISM_CLOCK_WRAP = 3600

const MAX_DT = 0.05
const SETTLE_EPS = 0.002
const PHONE_ASPECT_THRESHOLD = 1.25
const RATE_BEAM_ENTER = 15.0
const RATE_BEAM_RELEASE = 9.5
const RATE_GLOW_ENTER = 10.5
const RATE_GLOW_RELEASE = 3.2
const RATE_STRIKE_DECAY = 6.5
const RATE_HOVER = 8.5
const RATE_POINTER = 18.0
const DEFAULT_INCOMING_ANGLE = 0.16

/**
 * Computes the linear mapping from `.sky-footer` CSS pixels into 2730x1536 art space.
 * Handles both the full 2730x1536 wide image and the <=500px 1536x1536 phone centre crop.
 */
export function computeArtMapping(
  footerRect: Rect,
  artRect: Rect,
): ArtMapping | null {
  if (
    footerRect.width <= 0 ||
    footerRect.height <= 0 ||
    artRect.width <= 0 ||
    artRect.height <= 0
  ) {
    return null
  }
  const phoneCrop = artRect.width / artRect.height < PHONE_ASPECT_THRESHOLD
  const visibleW = phoneCrop ? ART_SIZE.h : ART_SIZE.w
  const offsetX = phoneCrop ? PHONE_CROP_X : 0
  const scaleX = visibleW / artRect.width
  const scaleY = ART_SIZE.h / artRect.height
  return {
    originX: offsetX + (footerRect.left - artRect.left) * scaleX,
    originY: (footerRect.top - artRect.top) * scaleY,
    scaleX,
    scaleY,
  }
}

export function clientToArt(
  client: Point,
  footerRect: Rect,
  mapping: ArtMapping,
): Point {
  return {
    x: mapping.originX + (client.x - footerRect.left) * mapping.scaleX,
    y: mapping.originY + (client.y - footerRect.top) * mapping.scaleY,
  }
}

/** Projects the computer casing box back into CSS coordinates relative to `.sky-footer`. */
export function computerBoxInFooter(mapping: ArtMapping): Rect {
  const left = (CASING.cx - CASING.hx - mapping.originX) / mapping.scaleX
  const top = (CASING.cy - CASING.hy - mapping.originY) / mapping.scaleY
  return {
    left,
    top,
    width: (CASING.hx * 2) / mapping.scaleX,
    height: (CASING.hy * 2) / mapping.scaleY,
  }
}

/** Signed distance to a rounded rectangle (negative inside, 0 on the edge). */
export function sdRoundedBox(px: number, py: number, box: Box): number {
  const qx = Math.abs(px - box.cx) - (box.hx - box.r)
  const qy = Math.abs(py - box.cy) - (box.hy - box.r)
  const ox = Math.max(qx, 0)
  const oy = Math.max(qy, 0)
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - box.r
}

export function isNearComputer(artPoint: Point, margin = 45): boolean {
  return sdRoundedBox(artPoint.x, artPoint.y, CASING) < margin
}

function boxNormal(px: number, py: number, box: Box): Point {
  const e = 1.5
  const dx = sdRoundedBox(px + e, py, box) - sdRoundedBox(px - e, py, box)
  const dy = sdRoundedBox(px, py + e, box) - sdRoundedBox(px, py - e, box)
  const l = Math.hypot(dx, dy) || 1
  return { x: dx / l, y: dy / l }
}

function marchToBox(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  box: Box,
): Point {
  let t = 0
  for (let i = 0; i < 42; i++) {
    const px = ox + dx * t
    const py = oy + dy * t
    const d = sdRoundedBox(px, py, box)
    if (d < 0.8) return { x: px, y: py }
    t += Math.max(d * 0.9, 1)
    if (t > 2600) break
  }
  return { x: box.cx - dx * box.hx, y: box.cy - dy * box.hy }
}

function refract2D(i: Point, n: Point, eta: number): Point {
  let cosI = -(i.x * n.x + i.y * n.y)
  let fnx = n.x
  let fny = n.y
  if (cosI < 0) {
    cosI = -cosI
    fnx = -n.x
    fny = -n.y
  }
  const k = 1 - eta * eta * (1 - cosI * cosI)
  if (k < 0) {
    const tx = i.x + fnx * cosI
    const ty = i.y + fny * cosI
    const l = Math.hypot(tx, ty) || 1
    return { x: tx / l, y: ty / l }
  }
  const factor = eta * cosI - Math.sqrt(k)
  const rx = eta * i.x + factor * fnx
  const ry = eta * i.y + factor * fny
  const l = Math.hypot(rx, ry) || 1
  return { x: rx / l, y: ry / l }
}

/**
 * Computes incident ray entry, Snell-deflected exit direction and far-wall exit
 * point for a pointer aimed toward the CRT optical centre.
 */
export function computeOptics(
  pointer: Point,
  ior: number = PRISM_LOOK.ior,
): PrismOptics {
  const vx = CRT.cx - pointer.x
  const vy = CRT.cy - pointer.y
  const dist = Math.hypot(vx, vy)
  const dirIn: Point =
    dist < 18
      ? {
          x: Math.cos(DEFAULT_INCOMING_ANGLE),
          y: Math.sin(DEFAULT_INCOMING_ANGLE),
        }
      : { x: vx / dist, y: vy / dist }

  const farInX = CRT.cx - dirIn.x * 1400
  const farInY = CRT.cy - dirIn.y * 1400
  const entry = marchToBox(farInX, farInY, dirIn.x, dirIn.y, CASING)
  const normal = boxNormal(entry.x, entry.y, CASING)
  const refracted = refract2D(dirIn, normal, 1 / ior)

  const inAng = Math.atan2(dirIn.y, dirIn.x)
  const refAng = Math.atan2(refracted.y, refracted.x)
  let delta = refAng - inAng
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2

  // Gentle characteristic downward prism dispersion tilt so horizontal rays bend naturally.
  const prismBias = (dirIn.x >= 0 ? 1 : -1) * 0.14 * (ior - 1)
  const outAng = inAng + delta * 0.65 + prismBias
  const dirOut: Point = { x: Math.cos(outAng), y: Math.sin(outAng) }

  const farOutX = CRT.cx + dirOut.x * 1400
  const farOutY = CRT.cy + dirOut.y * 1400
  const exit = marchToBox(farOutX, farOutY, -dirOut.x, -dirOut.y, CASING)

  return { entry, exit, dirIn, dirOut }
}

export function createPrismState(): PrismState {
  return {
    beamActive: 0,
    glowActive: 0,
    strikePulse: 0,
    wasActive: false,
    hover: 0,
    pointer: { x: 560, y: 720 },
  }
}

function approach(current: number, target: number, rate: number, dt: number) {
  const next = current + (target - current) * (1 - Math.exp(-rate * dt))
  return Math.abs(target - next) < SETTLE_EPS ? target : next
}

export function stepPrismState(
  state: PrismState,
  target: PrismTarget,
  rawDt: number,
): PrismState {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return state
  const dt = Math.min(rawDt, MAX_DT)

  const targetAct = target.active ? 1 : 0
  const targetHov = target.hover ? 1 : 0
  const beamActive = approach(
    state.beamActive,
    targetAct,
    target.active ? RATE_BEAM_ENTER : RATE_BEAM_RELEASE,
    dt,
  )
  const glowActive = approach(
    state.glowActive,
    targetAct,
    target.active ? RATE_GLOW_ENTER : RATE_GLOW_RELEASE,
    dt,
  )
  const wakeStrike =
    target.active && !state.wasActive && state.beamActive < 0.18
  const strikePulse = approach(
    wakeStrike ? 1 : state.strikePulse,
    0,
    RATE_STRIKE_DECAY,
    dt,
  )
  const hover = approach(state.hover, targetHov, RATE_HOVER, dt)

  // Snap immediately on first wake from calm so the beam never sweeps from an old angle.
  const snap =
    target.active && state.beamActive < 0.05 && state.glowActive < 0.05
  const ptrBlend = snap ? 1 : 1 - Math.exp(-RATE_POINTER * dt)
  const pointer: Point = {
    x: state.pointer.x + (target.pointer.x - state.pointer.x) * ptrBlend,
    y: state.pointer.y + (target.pointer.y - state.pointer.y) * ptrBlend,
  }

  return {
    beamActive,
    glowActive,
    strikePulse,
    wasActive: target.active,
    hover,
    pointer,
  }
}

export function isPrismAtRest(state: PrismState, target: PrismTarget): boolean {
  return (
    !target.active &&
    !target.hover &&
    state.beamActive === 0 &&
    state.glowActive === 0 &&
    state.strikePulse === 0 &&
    state.hover === 0
  )
}

/**
 * True when no visual change remains for the next frame so `requestAnimationFrame`
 * can sleep: neither holding nor fading, hover opacity matches target, and pointer
 * smoothing has converged. Keeps static hover frames painted without spinning GPU.
 */
export function isPrismSettled(
  state: PrismState,
  target: PrismTarget,
): boolean {
  if (
    target.active ||
    state.beamActive !== 0 ||
    state.glowActive !== 0 ||
    state.strikePulse !== 0
  ) {
    return false
  }
  const targetHov = target.hover ? 1 : 0
  if (state.hover !== targetHov) return false
  if (state.hover === 0) return true
  return (
    Math.hypot(
      state.pointer.x - target.pointer.x,
      state.pointer.y - target.pointer.y,
    ) < 0.25
  )
}

export function resetPrismState(state: PrismState): PrismState {
  return {
    ...state,
    beamActive: 0,
    glowActive: 0,
    strikePulse: 0,
    wasActive: false,
    hover: 0,
  }
}

export function createPrismInteraction(): PrismInteraction {
  return {
    mouseHold: false,
    touchPointerId: null,
    keyHold: false,
    hover: false,
    pointer: { x: 560, y: 720 },
  }
}

export function isHoldingInteraction(interaction: PrismInteraction): boolean {
  return (
    interaction.mouseHold ||
    interaction.touchPointerId !== null ||
    interaction.keyHold
  )
}

export function prismCursor(interaction: PrismInteraction): PrismCursor {
  if (interaction.mouseHold) return 'grabbing'
  if (interaction.hover) return 'crosshair'
  return ''
}

export function endMouseHold(
  interaction: PrismInteraction,
  releasePoint: Point | null,
): PrismInteraction {
  const hover = releasePoint !== null && isNearComputer(releasePoint)
  return {
    ...interaction,
    mouseHold: false,
    hover,
    pointer: hover && releasePoint ? releasePoint : interaction.pointer,
  }
}

export function handleMouseMove(
  interaction: PrismInteraction,
  buttons: number,
  point: Point | null,
): PrismInteraction {
  if (interaction.mouseHold) {
    if ((buttons & 1) === 0) return endMouseHold(interaction, point)
    return point ? { ...interaction, pointer: point } : interaction
  }
  const hover = point !== null && isNearComputer(point)
  return {
    ...interaction,
    hover,
    pointer: hover && point ? point : interaction.pointer,
  }
}

export function releaseAllInteractions(
  interaction: PrismInteraction,
): PrismInteraction {
  return {
    ...interaction,
    mouseHold: false,
    touchPointerId: null,
    keyHold: false,
    hover: false,
  }
}

export function startTouchHold(
  interaction: PrismInteraction,
  pointerId: number,
  isPrimary: boolean,
  point: Point,
): PrismInteraction {
  if (!isPrimary || interaction.touchPointerId !== null) return interaction
  return {
    ...interaction,
    touchPointerId: pointerId,
    pointer: point,
  }
}

export function moveTouchHold(
  interaction: PrismInteraction,
  pointerId: number,
  point: Point,
): PrismInteraction {
  if (interaction.touchPointerId !== pointerId) return interaction
  return { ...interaction, pointer: point }
}

export function endTouchHold(
  interaction: PrismInteraction,
  pointerId: number,
): PrismInteraction {
  if (interaction.touchPointerId !== pointerId) return interaction
  return { ...interaction, touchPointerId: null }
}

/** Gentle sweeping arc on the left/upper sky for keyboard Space/Enter hold. */
export function keyboardBeamPoint(time: number): Point {
  const angle = Math.PI + Math.sin(time * 0.65) * 0.52 - 0.14
  return {
    x: CRT.cx + Math.cos(angle) * 760,
    y: CRT.cy + Math.sin(angle) * 520,
  }
}
