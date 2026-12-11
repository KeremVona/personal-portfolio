import { useEffect, useRef } from 'react'
import { Reveal } from '../components/Reveal'
import { Section } from '../components/Section'
import { SectionHeading } from '../components/SectionHeading'
import { EXPERIENCE } from '../content/experience'
import { formatDateRange } from '../content/format'
import { sectionLabel } from '../content/sections'
import { ExperienceCard } from './experience/ExperienceCard'
import {
  litDots,
  orderRoles,
  timelineProgress,
} from './experience/experienceLogic'

const ROLES = orderRoles(EXPERIENCE)
/** Viewport probe height (share of vh) where the glowing timeline fill leads. */
const PROBE_SHARE = 0.62

/**
 * Experience: one straight timeline, newest first. Dates on the left (above each card
 * on phones), a scroll-lit luminous line with a dot per role, and tactile cards.
 * Geometry: .timeline-wrap / .timeline in index.css.
 * See docs/superpowers/specs/2026-11-24-sky-redesign-design.md §7 and
 * 2026-12-11-projects-lightbox-and-experience-timeline-design.md §2.
 */
export function Experience() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => {
    const wrap = wrapRef.current
    const track = trackRef.current
    const fill = fillRef.current
    if (!wrap || !track || !fill) return

    const calmQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let frame = 0
    let active = false

    const setAllLit = () => {
      fill.style.transform = 'scaleY(1)'
      itemRefs.current.forEach((item) => {
        if (item) item.dataset.lit = 'true'
      })
    }

    const measureAndPaint = () => {
      frame = 0
      const wrapRect = wrap.getBoundingClientRect()
      const offsets: number[] = []
      for (const dot of dotRefs.current) {
        if (!dot) continue
        const r = dot.getBoundingClientRect()
        offsets.push(r.top + r.height / 2 - wrapRect.top)
      }
      if (offsets.length < 2) {
        track.style.display = 'none'
        setAllLit()
        return
      }
      const start = offsets[0]
      const height = Math.max(0, offsets[offsets.length - 1] - start)
      track.style.display = ''
      track.style.top = `${start}px`
      track.style.height = `${height}px`

      if (calmQuery?.matches) {
        setAllLit()
        return
      }

      const trackTop = wrapRect.top + start
      const p = timelineProgress(
        trackTop,
        height,
        window.innerHeight * PROBE_SHARE,
      )
      fill.style.transform = `scaleY(${p.toFixed(4)})`
      const lit = litDots(offsets, start, height, p)
      itemRefs.current.forEach((item, i) => {
        if (item) item.dataset.lit = lit[i] ? 'true' : 'false'
      })
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measureAndPaint)
    }

    const toggleScroll = (on: boolean) => {
      if (on === active) return
      active = on
      if (on) {
        window.addEventListener('scroll', schedule, { passive: true })
        schedule()
      } else {
        window.removeEventListener('scroll', schedule)
      }
    }

    const watcher =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[entries.length - 1]
              if (entry) toggleScroll(entry.isIntersecting)
            },
            { rootMargin: '200px 0px' },
          )
        : null
    if (watcher) watcher.observe(wrap)
    else toggleScroll(true)

    const resizer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
    resizer?.observe(wrap)
    window.addEventListener('resize', schedule)
    calmQuery?.addEventListener('change', schedule)
    measureAndPaint()

    return () => {
      cancelAnimationFrame(frame)
      toggleScroll(false)
      watcher?.disconnect()
      resizer?.disconnect()
      window.removeEventListener('resize', schedule)
      calmQuery?.removeEventListener('change', schedule)
    }
  }, [])

  return (
    <Section
      id="experience"
      className="sky-experience text-cream"
      heading={
        <SectionHeading
          id="experience"
          eyebrow={sectionLabel('experience')}
          title="Where I've worked"
          tone="dark"
        />
      }
    >
      <div ref={wrapRef} className="timeline-wrap relative">
        <div ref={trackRef} aria-hidden="true" className="timeline-track">
          <div ref={fillRef} className="timeline-fill" />
        </div>
        <ol className="timeline">
          {ROLES.map((item, index) => (
            <li
              key={`${item.company}-${item.start}`}
              ref={(el) => {
                itemRefs.current[index] = el
              }}
            >
              <span
                ref={(el) => {
                  dotRefs.current[index] = el
                }}
                aria-hidden="true"
                className="timeline-dot"
                data-now={item.end === null || undefined}
              />
              <p className="timeline-date">
                {formatDateRange(item.start, item.end)}
              </p>
              <Reveal delay={index * 0.06}>
                <ExperienceCard item={item} />
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}
