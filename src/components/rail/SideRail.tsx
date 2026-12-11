import { ChevronUp, Download } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LINKS } from '../../content/links'
import { SECTIONS } from '../../content/sections'
import { ThemeToggle } from '../ThemeToggle'
import {
  activeSection,
  isLightAt,
  labelLayout,
  letterScatter,
  markerY,
  progress,
  progressAt,
  railInset,
  sectionAt,
  sectionMarks,
  threadStops,
  type SectionBox,
} from './railLogic'
import { Seed } from './Seed'

/** Home first, then the page's sections, in page order. */
const RAIL = [{ id: 'top', label: 'Home' }, ...SECTIONS]
/** Sections with a light background by day; the rest are deep sky. */
const LIGHT = new Set(['about', 'projects'])
/** Where the thread runs, from the top and bottom of the screen. */
const INSET = 136
/** The thread's distance from the right edge, desktop. */
const THREAD_X = 30
/** The width of the hover and click strip, centred on the thread. */
const STRIP = 36
/** The probe line, as a share of the screen height. */
const PROBE = 0.45
/** Marks a rail part as over a light or a dark background (styled in index.css). */
const setTone = (el: HTMLElement | null, light: boolean) => {
  const next = light ? 'light' : 'dark'
  if (el && el.dataset.tone !== next) el.dataset.tone = next
}
const reducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

interface ThreadParts {
  line: HTMLElement | null
  seed: HTMLElement | null
  dots: (HTMLElement | null)[]
}

/**
 * The page's navigation, as the way down from the cloud to the hilltop: a soft thread
 * on the right with a dot per section, a dandelion seed drifting down it as you
 * scroll, and the section names beside it (the current one big). Phones get
 * a section pill with the seed. Replaces the top nav.
 */
export function SideRail() {
  const [current, setCurrent] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const threadRef = useRef<ThreadParts>({ line: null, seed: null, dots: [] })
  const stripRef = useRef<HTMLDivElement>(null)
  const hoverRef = useRef<HTMLDivElement>(null)
  const hoverLabelRef = useRef<HTMLSpanElement>(null)
  const labelsRef = useRef<(HTMLAnchorElement | null)[]>([])
  const phoneRef = useRef<HTMLElement>(null)
  const pillRef = useRef<HTMLButtonElement>(null)
  const state = useRef({
    p: 0,
    marker: 0,
    inset: INSET,
    length: 1,
    max: 1,
    marks: [0],
    boxes: [] as SectionBox[],
    night: false,
  })

  // A layout effect, so the rail is in place before the first paint.
  useLayoutEffect(() => {
    let frame = 0
    let lastIndex = -1
    let lastGradient = ''
    let lastBig = 0
    const scatters = RAIL.map((s) => letterScatter(s.label))
    const letters = labelsRef.current.map((label) =>
      label ? [...label.querySelectorAll<HTMLElement>('[data-letter]')] : [],
    )
    /** Whether each label's letters were scattered last frame. */
    const scattered = RAIL.map(() => false)
    const wideQuery = window.matchMedia?.('(min-width: 80rem)')
    const calmQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')

    const update = () => {
      if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
      const vh = window.innerHeight
      const doc = document.documentElement
      const max = Math.max(1, doc.scrollHeight - vh)
      const y = window.scrollY
      // One box per rail entry, in order (an empty one if a section is missing).
      const boxes: SectionBox[] = RAIL.map((s) => {
        const r = document.getElementById(s.id)?.getBoundingClientRect()
        return { id: s.id, top: r?.top ?? 0, bottom: r?.bottom ?? 0 }
      })
      const tops = boxes.map((b) => b.top + y)
      const p = progress(y, max)
      const inset = railInset(vh, INSET)
      const length = Math.max(0, vh - 2 * inset)
      const marker = markerY(p, vh, inset)
      const marks = sectionMarks(tops, max)
      const night = doc.dataset.theme === 'night'
      state.current = {
        p,
        marker,
        inset,
        length,
        max,
        marks,
        boxes,
        night,
      }

      const { index, t } = activeSection(tops, y + vh * PROBE)
      if (index !== lastIndex) {
        lastIndex = index
        setCurrent(index)
      }
      // Below 1280px the rail is hidden: the pill only needs the current section.
      if (!wideQuery?.matches) return

      const tone = (el: HTMLElement | null, at: number) =>
        setTone(el, isLightAt(boxes, at, night, LIGHT))

      // The thread takes the colour of the sky behind each stretch of it.
      const { line, dots, seed } = threadRef.current
      if (line) {
        line.style.top = `${inset}px`
        line.style.bottom = `${inset}px`
      }
      if (stripRef.current) {
        const pad = Math.max(0, inset - 6)
        stripRef.current.style.top = `${pad}px`
        stripRef.current.style.bottom = `${pad}px`
      }
      const stops = threadStops(boxes, night, LIGHT, inset, length)
      const gradient = stops.length
        ? `linear-gradient(${stops.join(', ')})`
        : ''
      if (line && gradient !== lastGradient) {
        lastGradient = gradient
        line.style.background = gradient
      }
      dots.forEach((dot, k) => {
        if (!dot) return
        const at = markerY(marks[k], vh, inset)
        dot.style.transform = `translate3d(0, ${at}px, 0)`
        dot.dataset.passed = k <= index ? 'true' : 'false'
        tone(dot, at)
      })
      if (seed) {
        seed.style.transform = `translate3d(0, ${marker}px, 0)`
        tone(seed, marker)
      }

      // The labels.
      const big = Math.min(32, Math.max(24, window.innerWidth / 50))
      const top = Math.min(132, inset)
      const bottom = Math.max(top + 20, vh - Math.min(56, inset))
      const places = labelLayout(RAIL.length, index, t, {
        top,
        bottom,
        small: 22,
        big: big * 1.15,
        scaleSmall: 15 / big,
      })
      const calm = calmQuery?.matches ?? false
      const resized = big !== lastBig
      lastBig = big
      labelsRef.current.forEach((label, k) => {
        if (!label) return
        const place = places[k]
        if (resized) label.style.fontSize = `${big}px`
        label.style.transform = `translate3d(0, ${place.y}px, 0) scale(${place.scale})`
        tone(label, place.y + (big * place.scale) / 2)
        const scatter = calm ? 0 : place.scatter
        // Letters at rest need no writes until they scatter again.
        if (!scatter && !scattered[k]) return
        scattered[k] = scatter > 0
        letters[k].forEach((letter, j) => {
          const s = scatters[k][j]
          letter.style.transform = scatter
            ? `translate(${s.x * scatter}px, ${s.y * scatter}px) rotate(${s.turn * scatter}deg)`
            : ''
          letter.style.opacity = scatter ? `${1 - 0.6 * scatter}` : ''
        })
      })
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onWideChange = () => {
      if (wideQuery?.matches) setMenuOpen(false)
      schedule()
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    wideQuery?.addEventListener('change', onWideChange)
    calmQuery?.addEventListener('change', schedule)
    const resizer = new ResizeObserver(schedule)
    resizer.observe(document.body)
    // Update on the data-theme microtask (before the async View Transition snapshot)
    // so rail tones and thread gradient are already in their final theme.
    const themeWatch = new MutationObserver(update)
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      wideQuery?.removeEventListener('change', onWideChange)
      calmQuery?.removeEventListener('change', schedule)
      resizer.disconnect()
      themeWatch.disconnect()
    }
  }, [])

  // Close the phone menu on Escape or a tap outside it.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      pillRef.current?.focus()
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

  // Hovering the thread shows which section that point leads to; click jumps, drag scrubs.
  const at = (clientY: number) => {
    const { p, marker, length } = state.current
    return progressAt(clientY, p, marker, length)
  }
  const show = (clientY: number) => {
    const hover = hoverRef.current
    if (!hover) return
    const { inset, length, marks, boxes, night } = state.current
    const clampedY = Math.min(inset + length, Math.max(inset, clientY))
    const index = sectionAt(marks, at(clampedY))
    hover.style.transform = `translate3d(0, ${clampedY}px, 0)`
    hover.hidden = false
    setTone(hover, isLightAt(boxes, clampedY, night, LIGHT))
    if (hoverLabelRef.current)
      hoverLabelRef.current.textContent = RAIL[index].label
  }
  const jump = (clientY: number, smooth: boolean) =>
    window.scrollTo({
      top: at(clientY) * state.current.max,
      behavior: smooth && !reducedMotion() ? 'smooth' : 'instant',
    })

  const thread = (
    <>
      <span
        ref={(el) => {
          threadRef.current.line = el
        }}
        className="absolute w-[1.5px] rounded-full"
        style={{ top: INSET, bottom: INSET, right: 0 }}
      />
      {RAIL.map((section, k) => (
        <span
          key={section.id}
          ref={(el) => {
            threadRef.current.dots[k] = el
          }}
          className="rail-dot absolute top-0 right-0"
        />
      ))}
      <span
        ref={(el) => {
          threadRef.current.seed = el
        }}
        className="rail-seed absolute top-0 right-0"
      >
        <Seed className="rail-seed-sway block h-11 w-9" />
      </span>
    </>
  )

  return (
    <>
      {/* Wide screens: the thread, with a narrow strip around it to hover and click. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 z-40 hidden xl:block print:hidden"
        style={{ right: THREAD_X - STRIP / 2, width: STRIP }}
      >
        <div
          ref={stripRef}
          className="pointer-events-auto absolute inset-x-0 cursor-pointer touch-none"
          style={{ top: INSET - 6, bottom: INSET - 6 }}
          onPointerMove={(event) => {
            show(event.clientY)
            if (event.buttons & 1) jump(event.clientY, false)
          }}
          onPointerLeave={() => {
            if (hoverRef.current) hoverRef.current.hidden = true
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            try {
              event.currentTarget.setPointerCapture(event.pointerId)
            } catch {
              // Synthetic or already-released pointers cannot be captured.
            }
            show(event.clientY)
            jump(event.clientY, true)
          }}
          onPointerUp={(event) => {
            if (event.pointerType !== 'mouse' && hoverRef.current)
              hoverRef.current.hidden = true
          }}
          onPointerCancel={() => {
            if (hoverRef.current) hoverRef.current.hidden = true
          }}
        />
        <div
          className="pointer-events-none absolute inset-y-0"
          style={{ right: STRIP / 2 }}
        >
          {thread}
          <div
            ref={hoverRef}
            hidden
            className="rail-hover pointer-events-none absolute top-0 right-0"
          >
            <span className="absolute top-0 right-0 size-2.5 translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-current" />
            <span
              ref={hoverLabelRef}
              className="absolute top-0 right-4 -translate-y-1/2 font-display text-sm font-semibold whitespace-nowrap"
            />
          </div>
        </div>
      </div>

      {/* Wide screens: the section names, and the theme and résumé buttons. */}
      <nav
        aria-label="Sections"
        className="pointer-events-none fixed inset-0 z-40 hidden xl:block print:hidden"
      >
        <div
          className="pointer-events-auto absolute top-5 flex flex-col items-center gap-2"
          style={{ right: THREAD_X - 18 }}
        >
          <ThemeToggle />
          <a
            href={LINKS.resume.href}
            download="Kerem-Can-Bas-Resume.pdf"
            aria-label="Download résumé (PDF)"
            title="Résumé (PDF)"
            className="inline-flex size-9 items-center justify-center rounded-full border border-ink/20 bg-white/55 backdrop-blur-sm transition-colors duration-150 hover:bg-white focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream night:border-night-line/50 night:bg-night-window/45 night:hover:bg-cream/12"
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
                className="rail-label pointer-events-auto absolute top-0 flex origin-top-right font-display leading-none font-semibold tracking-[-0.02em] whitespace-pre"
                style={{ right: THREAD_X + 28 }}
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

      {/* Phones and tablets: a section pill that opens the list (after it in tab order). */}
      <nav
        ref={phoneRef}
        aria-label="Sections"
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-50 -translate-x-1/2 xl:hidden print:hidden"
        onBlur={(event) => {
          // Tabbing away closes the card; focus moving within it does not.
          const next = event.relatedTarget as Node | null
          if (next && !event.currentTarget.contains(next)) setMenuOpen(false)
        }}
      >
        <button
          ref={pillRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="rail-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-ink/12 bg-cream/92 py-1.5 pr-4 pl-2.5 font-display text-[0.95rem] font-semibold text-ink shadow-[0_2px_14px_rgb(21_38_74/0.18)] backdrop-blur-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream night:border-night-line/28 night:bg-night-card/95 night:text-cream night:shadow-[0_4px_20px_rgb(4_16_34/0.6)]"
        >
          <Seed className="h-6 w-5" />
          <span className="sr-only">Sections, now at </span>
          {RAIL[current].label}
          <ChevronUp
            aria-hidden="true"
            className={`size-4 opacity-60 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
          />
        </button>
        <div
          id="rail-menu"
          hidden={!menuOpen}
          className="absolute bottom-full left-1/2 mb-2 w-56 -translate-x-1/2 rounded-card border border-ink/10 bg-cream p-2 text-ink shadow-card night:border-night-line/22 night:bg-night-card night:text-cream night:shadow-[0_12px_32px_rgb(4_16_34/0.65)]"
        >
          <ul>
            {RAIL.map((section, k) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={k === current ? 'location' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-[10px] px-4 py-2.5 font-display font-semibold transition-colors duration-150 hover:bg-haze aria-[current]:text-sky-deep night:hover:bg-night-1 night:aria-[current]:text-dandelion"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex items-center justify-between border-t border-ink/10 px-2 pt-2 night:border-cream/15">
            <ThemeToggle />
            <a
              href={LINKS.resume.href}
              download="Kerem-Can-Bas-Resume.pdf"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-cream transition-colors duration-150 hover:bg-ink-soft night:bg-cream night:text-night-window night:hover:bg-white"
            >
              {LINKS.resume.label}
              <Download aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>
      </nav>
    </>
  )
}
