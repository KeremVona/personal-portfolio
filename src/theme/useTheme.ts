import { useCallback, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import {
  THEME_COLOR,
  THEME_KEY,
  type Theme,
  type TransitionOrigin,
  createThemeTransitionController,
  initialTheme,
  readSaved,
  save,
} from './themeLogic'

const DARK_QUERY = '(prefers-color-scheme: dark)'
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'
/** Cap how long a View Transition waits for visible opposite-theme art to decode. */
const IMAGE_WAIT_MS = 250
const listeners = new Set<() => void>()

const storage = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const current = (): Theme =>
  document.documentElement.dataset.theme === 'night' ? 'night' : 'day'

const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia(REDUCED_QUERY).matches

function apply(theme: Theme) {
  if (current() === theme) return
  document.documentElement.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLOR[theme])
  for (const listener of listeners) listener()
}

/**
 * Waits briefly for visible themed-layer images (Hero sky/cloud, Footer sky) to
 * finish decoding before View Transitions snapshots the new frame, so the first
 * switch never flashes stale art or stalls on a slow network. Cleans up every
 * timer and event listener as soon as images finish, timeout fires, or `signal` aborts.
 */
function waitForVisibleThemedImages(
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) return Promise.resolve()
  const vh = window.innerHeight
  const vw = window.innerWidth
  const pending: Promise<void>[] = []
  const detach: (() => void)[] = []

  for (const img of document.querySelectorAll<HTMLImageElement>(
    'img.themed-layer',
  )) {
    const rect = img.getBoundingClientRect()
    const visible =
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > 0 &&
      rect.top < vh &&
      rect.right > 0 &&
      rect.left < vw
    if (!visible) continue
    if (img.complete) {
      if (img.naturalWidth > 0 && typeof img.decode === 'function')
        pending.push(img.decode().catch(() => {}))
      continue
    }
    pending.push(
      new Promise<void>((resolve) => {
        const onLoad = () => {
          cleanup()
          if (typeof img.decode === 'function')
            img.decode().then(resolve, resolve)
          else resolve()
        }
        const onError = () => {
          cleanup()
          resolve()
        }
        const cleanup = () => {
          img.removeEventListener('load', onLoad)
          img.removeEventListener('error', onError)
        }
        img.addEventListener('load', onLoad, { once: true })
        img.addEventListener('error', onError, { once: true })
        detach.push(cleanup)
      }),
    )
  }

  if (pending.length === 0) return Promise.resolve()

  return new Promise<void>((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', finish)
      for (const remove of detach) remove()
      resolve()
    }
    const timer = setTimeout(finish, timeoutMs)
    signal?.addEventListener('abort', finish, { once: true })
    Promise.all(pending).then(finish, finish)
  })
}

function clearTransitionAttrs(root: HTMLElement) {
  delete root.dataset.themeTransition
  delete root.dataset.themeSnap
  root.style.removeProperty('--theme-x')
  root.style.removeProperty('--theme-y')
  root.style.removeProperty('--theme-r')
}

const controller = createThemeTransitionController({
  current,
  apply,
  flushApply: (next) => flushSync(() => apply(next)),
  prefersReducedMotion,
  viewport: () => ({ width: window.innerWidth, height: window.innerHeight }),
  prepareTransition: (direction, origin, radius) => {
    const root = document.documentElement
    root.style.setProperty('--theme-x', `${origin.x}px`)
    root.style.setProperty('--theme-y', `${origin.y}px`)
    root.style.setProperty('--theme-r', `${radius}px`)
    root.dataset.themeTransition = direction
    // Freeze CSS transitions while capturing the new snapshot so glows and rail tones are final.
    root.dataset.themeSnap = ''
  },
  releaseSnap: () => {
    delete document.documentElement.dataset.themeSnap
  },
  clearTransition: () => clearTransitionAttrs(document.documentElement),
  waitForImages: (signal) => waitForVisibleThemedImages(IMAGE_WAIT_MS, signal),
  get startViewTransition() {
    return typeof document !== 'undefined' &&
      typeof document.startViewTransition === 'function'
      ? document.startViewTransition.bind(document)
      : null
  },
})

// One shared OS-preference + cross-tab storage subscription for all useTheme() callers.
let stopGlobalSync: (() => void) | null = null

function startGlobalSync() {
  if (stopGlobalSync || typeof window === 'undefined') return
  const query = typeof matchMedia === 'function' ? matchMedia(DARK_QUERY) : null
  const follow = () => {
    if (readSaved(storage()) === null && query)
      controller.applyExternal(initialTheme(null, query.matches))
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== THEME_KEY) return
    controller.applyExternal(
      initialTheme(readSaved(storage()), query?.matches ?? false),
    )
  }
  query?.addEventListener('change', follow)
  window.addEventListener('storage', onStorage)
  stopGlobalSync = () => {
    query?.removeEventListener('change', follow)
    window.removeEventListener('storage', onStorage)
    stopGlobalSync = null
  }
}

const subscribe = (listener: () => void) => {
  if (listeners.size === 0) startGlobalSync()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) stopGlobalSync?.()
  }
}

/**
 * The page's theme: `data-theme` on <html>, set before first paint by index.html.
 * `toggle` switches and remembers the choice (with a Dusk/Dawn circular View Transition
 * when supported and motion is allowed); with nothing saved, the page follows
 * the device's setting live.
 * See docs/superpowers/specs/2026-11-25-night-mode-design.md and
 * 2026-12-11-moonlit-pond-and-twilight-transition-design.md.
 */
export function useTheme(): {
  theme: Theme
  toggle: (origin?: TransitionOrigin) => void
} {
  const theme = useSyncExternalStore(subscribe, current, () => 'day' as Theme)

  const toggle = useCallback((origin?: TransitionOrigin) => {
    const next = controller.nextTheme()
    save(storage(), next)
    controller.switchTo(next, origin)
  }, [])

  return { theme, toggle }
}
