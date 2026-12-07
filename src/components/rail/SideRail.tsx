import { ChevronUp, Download } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { LINKS } from '../../content/links'
import { SECTIONS } from '../../content/sections'
import { ThemeToggle } from '../ThemeToggle'
import {
  activeSection,
  labelLayout,
  letterScatter,
  markerY,
  progress,
  progressAt,
} from './railLogic'

/** Home first, then the page's sections, in page order. */
const RAIL = [{ id: 'top', label: 'Home' }, ...SECTIONS]
/** Sections with a light background by day; the rest are deep sky. */
const LIGHT = new Set(['about', 'projects'])
const TICKS = 101
const RAIL_W = 64
const INSET = 72
/** The probe line, as a share of the screen height. */
const PROBE = 0.45
const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The page's navigation: a ruler on the right that moves with the page, a "you are
 * here" line with the progress, and the section names stacked beside it (the current
 * one big). Phones get a thin ruler and a section pill instead.
 */
export function SideRail() {
  const [current, setCurrent] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const rulerRef = useRef<HTMLDivElement>(null)
  const ticksRef = useRef<HTMLDivElement>(null)
  const markerRef = useRef<HTMLDivElement>(null)
  const readoutRef = useRef<HTMLSpanElement>(null)
  const hoverRef = useRef<HTMLDivElement>(null)
  const hoverLabelRef = useRef<HTMLSpanElement>(null)
  const labelsRef = useRef<(HTMLAnchorElement | null)[]>([])
  const phoneRef = useRef<HTMLDivElement>(null)
  const phoneRulerRef = useRef<HTMLDivElement>(null)
  const phoneMarkerRef = useRef<HTMLSpanElement>(null)
  const state = useRef({ p: 0, marker: 0, length: 1, max: 1, tops: [0] })

  useEffect(() => {
    let frame = 0
    let lastIndex = -1
    const scatters = RAIL.map((s) => letterScatter(s.label))
    const sections = () =>
      RAIL.map((s) => document.getElementById(s.id)).filter(
        (el): el is HTMLElement => !!el,
      )

    const update = () => {
      frame = 0
      const vh = window.innerHeight
      const doc = document.documentElement
      const max = Math.max(1, doc.scrollHeight - vh)
      const y = window.scrollY
      const els = sections()
      const rects = els.map((el) => el.getBoundingClientRect())
      const tops = rects.map((r) => r.top + y)
      const p = progress(y, max)
      const marker = markerY(p, vh, INSET)
      const length = doc.scrollHeight
      state.current = { p, marker, length, max, tops }
      const night = doc.dataset.theme === 'night'
      // Is the page behind screen height `at` light?
      const lightAt = (at: number) => {
        if (night) return false
        const i = rects.findIndex((r) => r.top <= at && r.bottom > at)
        return i >= 0 && LIGHT.has(RAIL[i].id)
      }
      const tone = (el: HTMLElement, at: number) => {
        const next = lightAt(at) ? 'light' : 'dark'
        if (el.dataset.tone !== next) el.dataset.tone = next
      }

      const { index, t } = activeSection(tops, y + vh * PROBE)
      if (index !== lastIndex) {
        lastIndex = index
        setCurrent(index)
      }

      // The ruler: ticks move with the page; the marker travels down the rail.
      const ticks = ticksRef.current
      if (ticks) {
        ticks.style.height = `${length}px`
        ticks.style.transform = `translate3d(0, ${marker - p * length}px, 0)`
        ;[...ticks.children].forEach((tick, i) => {
          const at = marker + (i / (TICKS - 1) - p) * length
          tone(tick as HTMLElement, at)
        })
      }
      if (markerRef.current) {
        markerRef.current.style.transform = `translate3d(0, ${marker}px, 0)`
        tone(markerRef.current, marker)
      }
      if (readoutRef.current)
        readoutRef.current.textContent = `${Math.round(p * 100)}%`
      if (rulerRef.current) tone(rulerRef.current, marker)
      if (phoneRef.current) tone(phoneRef.current, vh - 40)
      if (phoneMarkerRef.current)
        phoneMarkerRef.current.style.transform = `translate3d(0, ${marker}px, 0)`
      phoneRulerRef.current
        ?.querySelectorAll<HTMLElement>('.rail-tick')
        .forEach((tick, i) => tone(tick, markerY(i / 20, vh, INSET)))

      // The labels.
      const big = Math.min(34, Math.max(24, window.innerWidth / 48))
      const places = labelLayout(RAIL.length, index, t, {
        top: 150,
        bottom: vh - 48,
        small: 20,
        big: big * 1.05,
        scaleSmall: 13 / big,
      })
      const calm = reducedMotion()
      labelsRef.current.forEach((label, k) => {
        if (!label) return
        const place = places[k]
        label.style.fontSize = `${big}px`
        label.style.transform = `translate3d(0, ${place.y}px, 0) scale(${place.scale})`
        tone(label, place.y + (big * place.scale) / 2)
        const scatter = calm ? 0 : place.scatter
        ;[...label.querySelectorAll<HTMLElement>('[data-letter]')].forEach(
          (letter, j) => {
            const s = scatters[k][j]
            letter.style.transform = scatter
              ? `translate(${s.x * scatter}px, ${s.y * scatter}px) rotate(${s.turn * scatter}deg)`
              : ''
            letter.style.opacity = scatter ? `${1 - 0.5 * scatter}` : ''
          },
        )
      })
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const resizer = new ResizeObserver(schedule)
    resizer.observe(document.body)
    const themeWatch = new MutationObserver(schedule)
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      resizer.disconnect()
      themeWatch.disconnect()
    }
  }, [])

  // Close the phone menu on Escape or a tap outside it.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    const onPointer = (event: PointerEvent) => {
      if (!phoneRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [menuOpen])

  // Hover shows where a click would land; click jumps, drag scrubs.
  const at = (clientY: number) => {
    const { p, marker, length } = state.current
    return progressAt(clientY, p, marker, length)
  }
  const show = (clientY: number) => {
    const hover = hoverRef.current
    if (!hover) return
    const f = at(clientY)
    const { tops, max } = state.current
    const { index } = activeSection(tops, f * max + window.innerHeight * PROBE)
    hover.style.transform = `translate3d(0, ${clientY}px, 0)`
    hover.hidden = false
    if (hoverLabelRef.current)
      hoverLabelRef.current.textContent = RAIL[index].label
  }
  const jump = (clientY: number, smooth: boolean) =>
    window.scrollTo({
      top: at(clientY) * state.current.max,
      behavior: smooth && !reducedMotion() ? 'smooth' : 'instant',
    })

  return (
    <>
      {/* Desktop: the ruler. */}
      <div
        ref={rulerRef}
        aria-hidden="true"
        className="rail-strip fixed inset-y-0 right-0 z-40 hidden cursor-crosshair touch-none overflow-hidden lg:block"
        style={{ width: RAIL_W }}
        onPointerMove={(event) => {
          show(event.clientY)
          if (event.buttons === 1) jump(event.clientY, false)
        }}
        onPointerLeave={() => {
          if (hoverRef.current) hoverRef.current.hidden = true
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          jump(event.clientY, true)
        }}
      >
        <div className="rail-frost absolute inset-0" />
        <div ref={ticksRef} className="absolute inset-x-0 top-0">
          {Array.from({ length: TICKS }, (_, i) => (
            <span
              key={i}
              className="rail-tick absolute right-0 block h-px"
              style={{
                top: `${(i / (TICKS - 1)) * 100}%`,
                width: i % 10 === 0 ? 22 : i % 5 === 0 ? 15 : 8,
                opacity: i % 5 === 0 ? 0.75 : 0.4,
              }}
            >
              {i % 10 === 0 && (
                <span className="absolute right-7 -translate-y-1/2 font-mono text-[9px] opacity-70">
                  {i}
                </span>
              )}
            </span>
          ))}
        </div>
        <div ref={markerRef} className="rail-marker absolute inset-x-0 top-0">
          <span className="absolute inset-x-0 block h-px bg-dandelion shadow-[0_0_6px_var(--color-dandelion)]" />
          <span
            ref={readoutRef}
            className="absolute top-1.5 right-1 font-mono text-[10px] font-semibold"
          />
        </div>
        <div
          ref={hoverRef}
          hidden
          className="rail-hover pointer-events-none absolute inset-x-0 top-0"
        >
          <span className="absolute inset-x-0 block h-px bg-current opacity-80" />
          <span
            ref={hoverLabelRef}
            className="absolute right-1 bottom-1 font-mono text-[9px] tracking-[0.06em] uppercase"
          />
        </div>
      </div>

      {/* Phones and tablets: a thin ruler on the right edge. */}
      <div
        ref={phoneRulerRef}
        aria-hidden="true"
        className="rail-thin pointer-events-none fixed inset-y-0 right-0 z-40 w-2.5 lg:hidden"
      >
        {Array.from({ length: 21 }, (_, i) => (
          <span
            key={i}
            className="rail-tick absolute right-0 block h-px"
            style={{
              top: `calc(${INSET}px + ${i / 20} * (100% - ${2 * INSET}px))`,
              width: i % 2 ? 5 : 10,
              opacity: i % 2 ? 0.4 : 0.7,
            }}
          />
        ))}
        <span
          ref={phoneMarkerRef}
          className="absolute top-0 right-0 block h-0.5 w-3.5 bg-dandelion shadow-[0_0_6px_var(--color-dandelion)]"
        />
      </div>

      {/* Desktop: the section names, and the theme and résumé buttons. */}
      <nav
        aria-label="Sections"
        className="pointer-events-none fixed inset-0 z-40 hidden lg:block"
      >
        <div
          className="pointer-events-auto absolute top-4 flex flex-col items-center gap-2"
          style={{ right: (RAIL_W - 36) / 2 }}
        >
          <ThemeToggle onSky={false} />
          <a
            href={LINKS.resume.href}
            download="Kerem-Can-Bas-Resume.pdf"
            aria-label="Download résumé (PDF)"
            title="Résumé (PDF)"
            className="inline-flex size-9 items-center justify-center rounded-full border border-ink/20 bg-white/55 hover:bg-white night:border-night-line/50 night:bg-transparent night:hover:bg-cream/10"
          >
            <Download aria-hidden="true" className="size-4" />
          </a>
        </div>
        <ul>
          {RAIL.map((section, k) => (
            <li key={section.id}>
              <a
                ref={(el) => {
                  labelsRef.current[k] = el
                }}
                href={`#${section.id}`}
                aria-current={k === current ? 'location' : undefined}
                className="rail-label pointer-events-auto absolute top-0 flex origin-top-right font-display leading-none font-bold tracking-[0.02em] whitespace-pre uppercase"
                style={{ right: RAIL_W + 10 }}
              >
                <span className="sr-only">{section.label}</span>
                {[...section.label].map((letter, j) => (
                  <span
                    key={j}
                    data-letter
                    aria-hidden="true"
                    className="inline-block"
                  >
                    {letter}
                  </span>
                ))}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* Phones and tablets: a section pill that opens the list. */}
      <div
        ref={phoneRef}
        className="rail-phone fixed bottom-4 left-1/2 z-50 -translate-x-1/2 lg:hidden"
      >
        <div
          id="rail-menu"
          hidden={!menuOpen}
          className="absolute bottom-full left-1/2 mb-2 w-56 -translate-x-1/2 rounded-card bg-cream p-2 text-ink shadow-card night:bg-night-card night:text-cream"
        >
          <ul>
            {RAIL.map((section, k) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={k === current ? 'location' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-[10px] px-4 py-2.5 font-display font-semibold hover:bg-haze aria-[current]:text-sky-deep night:hover:bg-night-1 night:aria-[current]:text-dandelion"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex items-center justify-between border-t border-ink/10 px-2 pt-2 night:border-cream/15">
            <ThemeToggle onSky={false} />
            <a
              href={LINKS.resume.href}
              download="Kerem-Can-Bas-Resume.pdf"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-cream night:bg-cream night:text-night-window"
            >
              {LINKS.resume.label}
              <Download aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="rail-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-ink bg-cream px-4 py-2 font-display text-sm font-bold tracking-[0.04em] text-ink uppercase shadow-[3px_3px_0_var(--color-ink)] night:border-cream night:bg-night-window night:text-cream night:shadow-[3px_3px_0_rgb(0_0_0/0.5)]"
        >
          <span className="sr-only">Sections, now at </span>
          {RAIL[current].label}
          <ChevronUp
            aria-hidden="true"
            className={`size-4 transition-transform ${menuOpen ? '' : 'rotate-180'}`}
          />
        </button>
      </div>
    </>
  )
}
