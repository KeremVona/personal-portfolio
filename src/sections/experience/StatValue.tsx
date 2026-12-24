import { useEffect, useRef } from 'react'
import { formatStatAt, parseStatValue } from './experienceLogic'

const STAT_COUNT_MS = 760

/**
 * Animates a headline stat (e.g. "~2.5M", "13+") once when scrolled into view,
 * keeping the real final string available to screen readers and under reduced motion.
 */
export function StatValue({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    const parsed = parseStatValue(value)
    if (!el || !parsed || typeof IntersectionObserver !== 'function') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    let started = false
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        if (!entry?.isIntersecting || started) return
        started = true
        observer.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / STAT_COUNT_MS)
          const eased = 1 - Math.pow(1 - p, 3)
          el.textContent = p < 1 ? formatStatAt(parsed, eased) : value
          if (p < 1) frame = requestAnimationFrame(tick)
        }
        el.textContent = formatStatAt(parsed, 0)
        frame = requestAnimationFrame(tick)
      },
      { rootMargin: '0px 0px -15% 0px' },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      el.textContent = value
    }
  }, [value])

  return (
    <>
      <span className="sr-only">{value}</span>
      {/* The final value holds the width, so counting up moves nothing beside it. */}
      <span aria-hidden="true" className="inline-grid *:[grid-area:1/1]">
        <span className="invisible">{value}</span>
        <span ref={ref}>{value}</span>
      </span>
    </>
  )
}
