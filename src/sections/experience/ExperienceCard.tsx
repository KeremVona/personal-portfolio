import { ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { TAG_LABEL } from '../../components/labelStyle'
import type { ExperienceItem } from '../../content/types'
import {
  formatStatAt,
  parseStatValue,
  placeLabel,
  splitHighlights,
} from './experienceLogic'

const STAT_COUNT_MS = 760

/**
 * Animates a headline stat (e.g. "~2.5M", "13+") once when scrolled into view,
 * keeping the real final string available to screen readers and under reduced motion.
 */
function StatValue({ value }: { value: string }) {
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
    <dd className="font-display text-[1.75rem] leading-none font-bold tracking-[-0.03em] text-sky-deep tabular-nums">
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
    </dd>
  )
}

/**
 * One role on the timeline: a computer-cream card. Its dates sit in the timeline,
 * and any headline numbers sit at the top right (above the bullets on phones).
 */
export function ExperienceCard({ item }: { item: ExperienceItem }) {
  const stats = item.stats ?? []
  const { shown, hidden } = splitHighlights(item.highlights)
  const [expanded, setExpanded] = useState(false)
  const moreId = useId()
  const firstHidden = useRef<HTMLLIElement>(null)

  const toggle = () => {
    if (expanded) return setExpanded(false)
    // The revealed bullets sit above the button, so move focus to them; otherwise
    // a screen reader hears "expanded" and reads on past the new content.
    flushSync(() => setExpanded(true))
    firstHidden.current?.focus()
  }

  return (
    <article className="exp-card rounded-[10px] border border-transparent bg-computer p-5 text-ink sm:p-6">
      <div className="md:flex md:items-start md:justify-between md:gap-6">
        <div>
          <h3 className="font-display text-lg font-semibold tracking-[-0.01em]">
            {item.companyUrl ? (
              <a
                href={item.companyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-baseline gap-1 underline decoration-ink/35 decoration-1 underline-offset-4 transition-colors duration-150 hover:text-sky-deep hover:decoration-sky-deep"
              >
                {item.company}
                <span aria-hidden="true" className="text-[0.8em] text-sky-deep">
                  ↗
                </span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              item.company
            )}
          </h3>
          <p className="mt-0.5 text-sm text-ink-soft">{item.role}</p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5 text-ink-soft">
            {item.end === null && (
              <li className={`${TAG_LABEL} font-semibold text-sky-deep`}>
                Now
              </li>
            )}
            <li className={TAG_LABEL}>{placeLabel(item)}</li>
          </ul>
        </div>
        {stats.length > 0 && (
          <dl className="mt-4 flex gap-6 md:mt-0 md:shrink-0 md:text-right">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse">
                <dt className="mt-0.5 text-xs text-ink-soft">{stat.label}</dt>
                <StatValue value={stat.value} />
              </div>
            ))}
          </dl>
        )}
      </div>

      <ul className="mt-3 list-disc space-y-1.5 pl-[18px] text-[0.875rem] leading-relaxed text-ink-soft marker:text-sky-deep">
        {shown.map((highlight) => (
          <li key={highlight}>{highlight}</li>
        ))}
      </ul>
      {hidden.length > 0 && (
        <>
          <div
            id={moreId}
            inert={!expanded}
            aria-hidden={!expanded}
            className={`grid transition-[grid-template-rows,opacity] duration-[260ms] ease-out motion-reduce:transition-none ${expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
          >
            <div className="overflow-hidden">
              <ul className="mt-1.5 list-disc space-y-1.5 pl-[18px] text-[0.875rem] leading-relaxed text-ink-soft marker:text-sky-deep">
                {hidden.map((highlight, index) => (
                  <li
                    key={highlight}
                    ref={index === 0 ? firstHidden : undefined}
                    tabIndex={index === 0 ? -1 : undefined}
                  >
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={moreId}
            onClick={toggle}
            className="-mx-1.5 mt-0 -mb-1.5 inline-flex cursor-pointer items-center gap-1 px-1.5 py-2 text-[13px] font-medium text-sky-deep transition-colors duration-150 hover:underline"
          >
            {expanded ? 'Show less' : `Show ${hidden.length} more`}
            <ChevronDown
              aria-hidden="true"
              className={`size-3.5 transition-transform duration-150 motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        </>
      )}

      {item.stack.length > 0 && (
        <ul className="mt-3.5 flex flex-wrap gap-1.5 text-ink-soft">
          {item.stack.map((tag) => (
            <li key={tag} className={TAG_LABEL}>
              {tag}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
