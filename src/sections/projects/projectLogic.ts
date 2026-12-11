import type { ProjectItem } from '../../content/types'

/**
 * Grid columns for a number of projects: never more columns than projects, and at
 * most three. Literal strings so Tailwind generates them.
 */
export function gridClass(count: number): string {
  if (count <= 0) return ''
  if (count === 1) return 'md:max-w-xl'
  if (count === 2) return 'md:grid-cols-2'
  return 'md:grid-cols-2 lg:grid-cols-3'
}

/** The card's tag row: the first few tags, plus how many are left for "+N". */
export function visibleTags(
  stack: string[],
  max = 4,
): { shown: string[]; extra: number } {
  return { shown: stack.slice(0, max), extra: Math.max(0, stack.length - max) }
}

export interface ProjectLink {
  label: 'View on GitHub' | 'Live site'
  href: string
  primary: boolean
}

/** The panel's links. The first one is the primary button. */
export function projectLinks(
  project: Pick<ProjectItem, 'repoUrl' | 'liveUrl'>,
): ProjectLink[] {
  const links: ProjectLink[] = []
  if (project.repoUrl)
    links.push({
      label: 'View on GitHub',
      href: project.repoUrl,
      primary: true,
    })
  if (project.liveUrl)
    links.push({
      label: 'Live site',
      href: project.liveUrl,
      primary: links.length === 0,
    })
  return links
}

export function sourceLabel(
  project: Pick<ProjectItem, 'repoUrl'>,
): 'Open source' | 'Closed source' {
  return project.repoUrl ? 'Open source' : 'Closed source'
}

/** The slideshow's next index, wrapping around at both ends. */
export function stepSlide(index: number, delta: number, count: number): number {
  if (count <= 0) return 0
  return (((index + delta) % count) + count) % count
}

/**
 * Keeps any slide already loaded and adds the requested targets (wrapped into
 * range). Returns the same set reference if nothing changed.
 */
export function warmSlides(
  loaded: ReadonlySet<number>,
  targets: readonly number[],
  count: number,
): ReadonlySet<number> {
  if (count <= 0) return loaded
  let next: Set<number> | null = null
  for (const raw of targets) {
    const i = stepSlide(raw, 0, count)
    if ((next ?? loaded).has(i)) continue
    next ??= new Set(loaded)
    next.add(i)
  }
  return next ?? loaded
}

export interface SlideState {
  /** Requested slide index (drives the counter and ARIA state immediately). */
  index: number
  /** Displayed (opacity-100) slide; holds the previous slide until `index` decodes. */
  shown: number
  /** Slide indices mounted in the DOM. */
  loaded: ReadonlySet<number>
  /** Slide indices that have finished loading (or errored, so they never stall). */
  ready: ReadonlySet<number>
}

export function createSlideState(): SlideState {
  return {
    index: 0,
    shown: 0,
    loaded: new Set([0]),
    ready: new Set([0]),
  }
}

export function advanceSlide(
  state: SlideState,
  delta: number,
  count: number,
): SlideState {
  if (count <= 0) return state
  const next = stepSlide(state.index, delta, count)
  const targets = delta < 0 ? [next, next - 1, next + 1] : [next, next + 1]
  return {
    index: next,
    shown: state.ready.has(next) ? next : state.shown,
    loaded: warmSlides(state.loaded, targets, count),
    ready: state.ready,
  }
}

export function markSlideReady(state: SlideState, slide: number): SlideState {
  const alreadyReady = state.ready.has(slide)
  const shouldShow = state.index === slide && state.shown !== slide
  if (alreadyReady && !shouldShow) return state
  const ready = alreadyReady ? state.ready : new Set(state.ready).add(slide)
  return {
    ...state,
    shown: state.index === slide ? slide : state.shown,
    ready,
  }
}

/** Jumps directly to a target slide (e.g. from a thumbnail or lightbox sync). */
export function jumpToSlide(
  state: SlideState,
  target: number,
  count: number,
): SlideState {
  if (count <= 0) return state
  const next = stepSlide(target, 0, count)
  if (next === state.index && state.loaded.has(next)) return state
  return {
    index: next,
    shown: state.ready.has(next) ? next : state.shown,
    loaded: warmSlides(state.loaded, [next, next + 1, next - 1], count),
    ready: state.ready,
  }
}

/**
 * Classifies a pointer drag as a next (+1), previous (-1), or ignored (0) swipe.
 * Rejects short taps and mostly-vertical gestures so scrolling never misfires.
 */
export function swipeDirection(
  dx: number,
  dy: number,
  threshold = 48,
): -1 | 0 | 1 {
  if (Math.abs(dx) < threshold || Math.abs(dx) <= Math.abs(dy) * 1.2) return 0
  return dx < 0 ? 1 : -1
}
