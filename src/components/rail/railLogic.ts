/**
 * The side rail's maths, kept pure so it can be tested: which section is current,
 * how far the next one has come in, and where each label sits.
 */

/** How far (px) before the next section's top its label starts flying in. */
export const HANDOFF = 280

/**
 * The current section and how far the next one has come in (0–1), given each
 * section's top on the page and the probe line (scroll position + a share of the
 * screen). Before the first section, the first is current.
 */
export function activeSection(
  tops: readonly number[],
  probe: number,
): { index: number; t: number } {
  let index = 0
  for (let i = 1; i < tops.length; i++) if (tops[i] <= probe) index = i
  const next = tops[index + 1]
  if (next === undefined) return { index, t: 0 }
  const t = (probe - (next - HANDOFF)) / HANDOFF
  return { index, t: Math.min(1, Math.max(0, t)) }
}

export interface LabelMetrics {
  /** Where the top stack starts. */
  top: number
  /** Where the bottom stack ends (the last label's line). */
  bottom: number
  small: number
  big: number
  /** The small labels' scale, against a big one at 1. */
  scaleSmall: number
}

export interface LabelPlace {
  y: number
  scale: number
  /** 0–1: how far its letters are scattered (only while flying in). */
  scatter: number
}

const ease = (t: number) => t * t * (3 - 2 * t)

/**
 * Where each label sits. Past labels and the current one stack from the top, each
 * as tall as it is big; upcoming labels stack at the bottom. The next label flies
 * from its bottom place to the big place as `t` goes 0 → 1, while the current one
 * shrinks into the past stack.
 */
export function labelLayout(
  count: number,
  index: number,
  t: number,
  m: LabelMetrics,
): LabelPlace[] {
  const e = ease(t)
  const bigness = (k: number) => (k === index ? 1 - e : k === index + 1 ? e : 0)
  const places: LabelPlace[] = []
  let y = m.top
  for (let k = 0; k < count; k++) {
    const b = bigness(k)
    const scale = m.scaleSmall + (1 - m.scaleSmall) * b
    const stacked = y
    const resting = m.bottom - (count - 1 - k) * m.small
    if (k <= index) {
      places.push({ y: stacked, scale, scatter: 0 })
      y += m.small + (m.big - m.small) * b
    } else if (k === index + 1) {
      places.push({
        y: resting + (stacked - resting) * e,
        scale,
        scatter: Math.sin(Math.PI * t),
      })
    } else places.push({ y: resting, scale, scatter: 0 })
  }
  return places
}

/** Scroll progress, 0–1. */
export const progress = (scrollY: number, maxScroll: number) =>
  maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0

/**
 * Thread inset from top and bottom of the viewport, shrunk on very short windows
 * so the thread always keeps a positive span.
 */
export const railInset = (height: number, preferred: number, minSpan = 64) =>
  Math.max(0, Math.min(preferred, (height - minSpan) / 2))

/** Where the "you are here" line sits: it travels down the rail as you scroll. */
export const markerY = (p: number, height: number, inset: number) =>
  inset + p * (height - 2 * inset)

/**
 * The ruler moves with the page: the tick for progress `f` sits `length` px per
 * whole page away from the marker. Returns the progress at screen y.
 */
export const progressAt = (
  y: number,
  p: number,
  marker: number,
  length: number,
) => (length <= 0 ? p : Math.min(1, Math.max(0, p + (y - marker) / length)))

/** Each section's place on the thread: the progress at which scrolling reaches it. */
export const sectionMarks = (tops: readonly number[], maxScroll: number) =>
  tops.map((top) => progress(top, maxScroll))

/** Which section a point `p` (0–1) on the thread belongs to, matching the dots. */
export function sectionAt(marks: readonly number[], p: number): number {
  let index = 0
  for (let i = 1; i < marks.length; i++) if (marks[i] <= p + 1e-6) index = i
  return index
}

/**
 * Where each letter of an incoming label starts, like seeds on a breeze: off to the
 * right (later letters further), a little up or down, slightly turned. x, y in px,
 * turn in degrees; the label settles as its scatter goes to 0.
 */
export function letterScatter(label: string, seed = 7) {
  let s = seed + label.length * 31
  const rand = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  return [...label].map((_, j) => ({
    x: 12 + j * 4 + rand() * 10,
    y: Math.sin(j * 1.3 + rand()) * 12,
    turn: (rand() - 0.5) * 28,
  }))
}

/** A section's box on screen (px). */
export interface SectionBox {
  id: string
  top: number
  bottom: number
}

/** Is the page behind screen height `at` light (a light section, by day)? */
export function isLightAt(
  boxes: readonly SectionBox[],
  at: number,
  night: boolean,
  light: ReadonlySet<string>,
) {
  if (night) return false
  const box = boxes.find((b) => b.top <= at && b.bottom > at)
  return !!box && light.has(box.id)
}

const THREAD_INK = 'rgb(21 38 74 / 0.3)'
const THREAD_CREAM = 'rgb(251 247 238 / 0.42)'

/**
 * The thread's gradient stops: each stretch takes ink over a light section and cream
 * over the deep sky. The thread starts `inset` px down the screen and is `span` long.
 */
export function threadStops(
  boxes: readonly SectionBox[],
  night: boolean,
  light: ReadonlySet<string>,
  inset: number,
  span: number,
): string[] {
  if (span <= 0) return []
  const at = (y: number) => Math.min(1, Math.max(0, (y - inset) / span))
  const pct = (f: number) => `${+(f * 100).toFixed(2)}%`
  return boxes.flatMap((box) => {
    const from = at(box.top)
    const to = at(box.bottom)
    if (to <= from) return []
    const colour = !night && light.has(box.id) ? THREAD_INK : THREAD_CREAM
    return [`${colour} ${pct(from)}`, `${colour} ${pct(to)}`]
  })
}
