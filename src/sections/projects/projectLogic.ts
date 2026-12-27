import type { ProjectItem } from '../../content/types'
import { hashTarget } from '../../hooks/hashTarget'

export interface ProjectLink {
  label: 'Visit the site' | 'Code'
  href: string
  primary: boolean
}

/** A project's outside links. The first one is the filled button. */
export function projectLinks(
  project: Pick<ProjectItem, 'repoUrl' | 'liveUrl'>,
): ProjectLink[] {
  const links: ProjectLink[] = []
  if (project.liveUrl)
    links.push({
      label: 'Visit the site',
      href: project.liveUrl,
      primary: true,
    })
  if (project.repoUrl)
    links.push({
      label: 'Code',
      href: project.repoUrl,
      primary: links.length === 0,
    })
  return links
}

/** The project an address like "#agritech" points at, if any. */
export const projectForHash = <T extends Pick<ProjectItem, 'slug'>>(
  hash: string,
  projects: readonly T[],
): T | undefined => {
  const slug = hashTarget(hash)
  return projects.find((project) => project.slug === slug)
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
