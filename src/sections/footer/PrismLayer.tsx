import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type RefObject,
} from 'react'
import type { Theme } from '../../theme/themeLogic'
import { nextPrismPhase, type PrismPhase } from './footerLogic'
import type { LivePrismProps } from './LivePrism'
import type { PrismCursor } from './prismLogic'

/** If the prism chunk can't load (offline, stale deploy), keep the calm footer. */
function NoPrism({ onFail }: LivePrismProps) {
  useEffect(onFail, [onFail])
  return null
}

const LivePrism = lazy<ComponentType<LivePrismProps>>(() =>
  import('./LivePrism').catch(() => ({ default: NoPrism })),
)

const FADE_MS = 400

const reducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * Lazily loads the WebGL1 prism over `.sky-footer` only once the visitor scrolls near
 * the footer (after window load) and with motion allowed. Any WebGL failure or live
 * reduced-motion switch fades it out cleanly, leaving the hilltop computer still.
 * Renders LivePrism without an isolating wrapper so `mix-blend-screen` blends directly
 * with `.sky-footer-art`.
 * See docs/superpowers/specs/2026-12-10-footer-prism-design.md.
 */
export function PrismLayer({
  footerRef,
  theme,
  onCursor,
}: {
  footerRef: RefObject<HTMLDivElement | null>
  theme: Theme
  onCursor?: (cursor: PrismCursor) => void
}) {
  const sentinelRef = useRef<HTMLDivElement>(null)
  const failedRef = useRef(false)
  const [phase, setPhase] = useState<PrismPhase>(() =>
    'IntersectionObserver' in window && !reducedMotion() ? 'waiting' : 'off',
  )

  useEffect(() => {
    const element = sentinelRef.current
    if (!element || phase !== 'waiting') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        setPhase('loading')
      },
      { rootMargin: '600px' },
    )
    const watch = () => observer.observe(element)
    if (document.readyState === 'complete') watch()
    else window.addEventListener('load', watch, { once: true })
    return () => {
      window.removeEventListener('load', watch)
      observer.disconnect()
    }
  }, [phase])

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    const change = () => {
      setPhase((p) =>
        nextPrismPhase(
          p,
          query.matches,
          'IntersectionObserver' in window,
          failedRef.current,
        ),
      )
    }
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])

  const onReady = useCallback(
    () => setPhase((p) => (p === 'loading' ? 'shown' : p)),
    [],
  )
  const onFail = useCallback(() => {
    failedRef.current = true
    setPhase((p) => (p === 'shown' ? 'leaving' : 'off'))
  }, [])

  useEffect(() => {
    if (phase !== 'leaving') return
    const timer = setTimeout(() => setPhase('off'), FADE_MS)
    return () => clearTimeout(timer)
  }, [phase])

  const live = phase === 'loading' || phase === 'shown' || phase === 'leaving'
  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />
      {live && (
        <Suspense fallback={null}>
          <LivePrism
            footerRef={footerRef}
            theme={theme}
            onReady={onReady}
            onFail={onFail}
            onCursor={onCursor}
            running={phase !== 'leaving'}
          />
        </Suspense>
      )}
    </>
  )
}
