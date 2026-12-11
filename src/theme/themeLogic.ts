export type Theme = 'day' | 'night'

/** The localStorage key. index.html's inline script uses the same one. */
export const THEME_KEY = 'theme'

/** A valid saved choice wins; otherwise the device setting decides. */
export function initialTheme(
  saved: string | null,
  prefersDark: boolean,
): Theme {
  if (saved === 'day' || saved === 'night') return saved
  return prefersDark ? 'night' : 'day'
}

/** The saved choice, or null when there is none or storage is blocked. */
export function readSaved(
  storage: Pick<Storage, 'getItem'> | null,
): string | null {
  try {
    return storage?.getItem(THEME_KEY) ?? null
  } catch {
    return null
  }
}

/** Saves the choice; silently does nothing when storage is blocked. */
export function save(
  storage: Pick<Storage, 'setItem'> | null,
  theme: Theme,
): void {
  try {
    storage?.setItem(THEME_KEY, theme)
  } catch {
    // Private mode or blocked storage: the choice lasts for this visit only.
  }
}

/** <meta name="theme-color"> for each theme. */
export const THEME_COLOR: Record<Theme, string> = {
  day: '#FBF7EE',
  night: '#081224',
}

export interface TransitionOrigin {
  x: number
  y: number
}

/** Radius from `(x, y)` to the farthest corner of a `width × height` viewport. */
export function transitionRadius(
  origin: TransitionOrigin,
  viewport: { width: number; height: number },
): number {
  const dx = Math.max(origin.x, viewport.width - origin.x)
  const dy = Math.max(origin.y, viewport.height - origin.y)
  return Math.hypot(Math.max(0, dx), Math.max(0, dy))
}

/** Whether a theme switch should play the circular View Transition wave. */
export function canAnimateTheme(
  hasViewTransition: boolean,
  reducedMotion: boolean,
): boolean {
  return hasViewTransition && !reducedMotion
}

export type ThemeTransitionDirection = 'to-night' | 'to-day'

/** Minimal subset of the DOM ViewTransition interface used by the controller. */
export interface ThemeTransitionHandle {
  ready: Promise<unknown>
  finished: Promise<unknown>
  updateCallbackDone: Promise<unknown>
  skipTransition: () => void
}

export interface ThemeTransitionEnv {
  current: () => Theme
  apply: (theme: Theme) => void
  flushApply: (theme: Theme) => void
  prefersReducedMotion: () => boolean
  viewport: () => { width: number; height: number }
  prepareTransition: (
    direction: ThemeTransitionDirection,
    origin: TransitionOrigin,
    radius: number,
  ) => void
  releaseSnap: () => void
  clearTransition: () => void
  waitForImages: (signal: AbortSignal) => Promise<void>
  startViewTransition:
    ((callback: () => Promise<void> | void) => ThemeTransitionHandle) | null
}

/**
 * Coordinates circular View Transitions across rapid double-clicks, mid-flight
 * reversals, external cross-tab/OS theme changes, and promise rejections.
 */
export function createThemeTransitionController(env: ThemeTransitionEnv) {
  let transitionId = 0
  let pendingTheme: Theme | null = null
  let activeTransition: ThemeTransitionHandle | null = null
  let imageAbort: AbortController | null = null

  const cancel = () => {
    if (!activeTransition && !pendingTheme && !imageAbort) return
    transitionId++
    imageAbort?.abort()
    imageAbort = null
    activeTransition?.skipTransition()
    activeTransition = null
    pendingTheme = null
    env.clearTransition()
  }

  const nextTheme = (): Theme =>
    (pendingTheme ?? env.current()) === 'night' ? 'day' : 'night'

  const switchTo = (next: Theme, origin?: TransitionOrigin) => {
    const start = env.startViewTransition
    if (!start || !canAnimateTheme(true, env.prefersReducedMotion())) {
      cancel()
      env.apply(next)
      return
    }

    cancel()
    // If a rapid double-click cancelled an unapplied first transition, we are
    // already on `next` — skip starting a redundant wave over the same theme.
    if (env.current() === next) return

    const view = env.viewport()
    const point = origin ?? { x: view.width - 30, y: 38 }
    const radius = transitionRadius(point, view)
    const id = transitionId
    pendingTheme = next
    env.prepareTransition(
      next === 'night' ? 'to-night' : 'to-day',
      point,
      radius,
    )

    let vt: ThemeTransitionHandle
    try {
      vt = start(async () => {
        if (id !== transitionId) return
        env.flushApply(next)
        pendingTheme = null
        const controller = new AbortController()
        imageAbort = controller
        await env.waitForImages(controller.signal)
      })
    } catch {
      if (id === transitionId) {
        pendingTheme = null
        env.clearTransition()
        env.apply(next)
      }
      return
    }

    activeTransition = vt
    const cleanup = () => {
      if (id !== transitionId) return
      activeTransition = null
      imageAbort = null
      pendingTheme = null
      env.clearTransition()
    }
    vt.updateCallbackDone.catch(() => {})
    vt.ready.then(
      () => {
        if (id === transitionId) env.releaseSnap()
      },
      () => {},
    )
    vt.finished.then(cleanup, cleanup)
  }

  const applyExternal = (next: Theme) => {
    cancel()
    env.apply(next)
  }

  return { nextTheme, switchTo, applyExternal, cancel }
}
