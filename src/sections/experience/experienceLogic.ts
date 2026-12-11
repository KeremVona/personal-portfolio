import type { ExperienceItem } from '../../content/types'

/** "Istanbul, Türkiye" + Onsite → "Istanbul · Onsite"; remote-only work → "Remote". */
export function placeLabel(
  item: Pick<ExperienceItem, 'location' | 'workMode'>,
): string {
  const city = item.location.split(',')[0].trim()
  return city === item.workMode ? city : `${city} · ${item.workMode}`
}

/** The highlights a card shows at first, and the ones behind "Show N more". */
export function splitHighlights(
  highlights: string[],
  visible = 2,
): { shown: string[]; hidden: string[] } {
  return {
    shown: highlights.slice(0, visible),
    hidden: highlights.slice(visible),
  }
}

/**
 * Newest first: the current role (no end date), then by end date, then by start.
 * Dates are "YYYY-MM", so they compare as strings. The sort is stable, so ties keep
 * content order.
 */
export function orderRoles(items: ExperienceItem[]): ExperienceItem[] {
  const end = (item: ExperienceItem) => item.end ?? '9999-99'
  return items.toSorted(
    (a, b) => end(b).localeCompare(end(a)) || b.start.localeCompare(a.start),
  )
}

/** Clamped 0..1 scroll progress of a timeline track relative to a viewport probe line. */
export function timelineProgress(
  trackTop: number,
  trackHeight: number,
  probeY: number,
): number {
  if (trackHeight <= 0) return 1
  return Math.min(1, Math.max(0, (probeY - trackTop) / trackHeight))
}

/** Whether each role's dot (at offset `dotOffsets[i]`) has been reached by the scroll fill. */
export function litDots(
  dotOffsets: readonly number[],
  trackStart: number,
  trackHeight: number,
  progress: number,
): boolean[] {
  const reachedY = trackStart + trackHeight * progress + 2
  return dotOffsets.map((offset, i) => i === 0 || offset <= reachedY)
}

export interface ParsedStat {
  prefix: string
  value: number
  decimals: number
  suffix: string
}

/** Splits a numeric headline stat like "~2.5M" or "13+" for count-up animation. */
export function parseStatValue(raw: string): ParsedStat | null {
  const match = raw.match(/^([^0-9-]*)(-?\d+(?:\.\d+)?)(.*)$/)
  if (!match) return null
  const [, prefix, num, suffix] = match
  const dot = num.indexOf('.')
  return {
    prefix,
    value: Number(num),
    decimals: dot === -1 ? 0 : num.length - dot - 1,
    suffix,
  }
}

/** Formats a parsed stat at progress 0..1 while preserving decimal precision. */
export function formatStatAt(parsed: ParsedStat, progress: number): string {
  const clamped = Math.min(1, Math.max(0, progress))
  const current = parsed.value * clamped || 0
  const body =
    parsed.decimals > 0
      ? current.toFixed(parsed.decimals)
      : String(Math.round(current))
  return `${parsed.prefix}${body}${parsed.suffix}`
}
