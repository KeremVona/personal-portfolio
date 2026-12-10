import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ProjectMedia } from '../../content/types'
import { largest, srcSet } from './art'
import {
  advanceSlide,
  createSlideState,
  markSlideReady,
  warmSlides,
} from './projectLogic'

/** How long each screenshot shows before the next one fades in. */
const CYCLE_MS = 5000

/** The small square media buttons (also the clips' pause button). */
export const MEDIA_BUTTON =
  'flex size-8 cursor-pointer items-center justify-center border-2 border-(--window-line) bg-paper text-ink transition-colors duration-150 hover:bg-haze focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

type ImageMedia = Extract<ProjectMedia, { kind: 'image' }>

interface SlideshowProps {
  slides: ImageMedia[]
  /** What the screenshots show, for screen readers ("AgriTech screenshots"). */
  label: string
  sizes: string
  /** Sets the frame's aspect ratio (and any border). */
  className?: string
  /** External hover hold (e.g. from ProjectCard's stretched button overlay). */
  held?: boolean
}

/**
 * A project's screenshots, one at a time. They step on every few seconds and
 * crossfade; back, forward and pause buttons sit in the corner. Auto-advance waits
 * while a mouse hovers and off screen, stops once paused (WCAG 2.2.2), and starts
 * paused with reduced motion. Only visited slides and the upcoming neighbour mount
 * in the DOM so mobile never downloads an entire gallery upfront.
 */
export function Slideshow({
  slides,
  label,
  sizes,
  className = '',
  held: externalHeld = false,
}: SlideshowProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [slideState, setSlide] = useState(createSlideState)
  const { index, shown, loaded } = slideState
  const [paused, setPaused] = useState(
    () =>
      typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const pausedRef = useRef(paused)
  const [localHeld, setLocalHeld] = useState(false)
  const [onScreen, setOnScreen] = useState(false)
  const count = slides.length
  const held = localHeld || externalHeld

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  const warm = (targets: readonly number[]) =>
    setSlide((prev) => {
      const nextLoaded = warmSlides(prev.loaded, targets, count)
      return nextLoaded === prev.loaded ? prev : { ...prev, loaded: nextLoaded }
    })

  const step = (delta: number) =>
    setSlide((prev) => advanceSlide(prev, delta, count))

  const onReady = (slideIndex: number) =>
    setSlide((prev) => markSlideReady(prev, slideIndex))

  useEffect(() => {
    const frame = frameRef.current
    if (!frame || typeof IntersectionObserver !== 'function') return
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1]
      if (!entry) return
      setOnScreen(entry.isIntersecting)
      if (entry.isIntersecting && !pausedRef.current && count > 1) {
        setSlide((prev) => {
          const nextLoaded = warmSlides(
            prev.loaded,
            [prev.index, prev.index + 1],
            count,
          )
          return nextLoaded === prev.loaded
            ? prev
            : { ...prev, loaded: nextLoaded }
        })
      }
    })
    observer.observe(frame)
    return () => observer.disconnect()
  }, [count])

  // Restarts on every step, so a button press gives the new slide its full time.
  useEffect(() => {
    if (paused || held || !onScreen || count < 2) return
    const timer = setTimeout(
      () => setSlide((prev) => advanceSlide(prev, 1, count)),
      CYCLE_MS,
    )
    return () => clearTimeout(timer)
  }, [index, paused, held, onScreen, count])

  return (
    <div
      ref={frameRef}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setLocalHeld(true)}
      onPointerLeave={() => setLocalHeld(false)}
      className={`relative overflow-hidden ${className}`}
    >
      {slides.map((slide, i) => {
        if (!loaded.has(i)) return null
        const big = largest(slide.variants)
        return (
          <img
            key={big.src}
            src={big.src}
            srcSet={srcSet(slide.variants)}
            sizes={sizes}
            width={big.width}
            height={big.height}
            alt={slide.alt}
            aria-hidden={i !== index}
            loading={i === 0 ? 'lazy' : 'eager'}
            decoding="async"
            onLoad={() => onReady(i)}
            onError={() => onReady(i)}
            className={`slide absolute inset-0 size-full object-cover ${i === shown ? 'opacity-100' : 'opacity-0'}`}
          />
        )
      })}
      {count > 1 && (
        // Above the card's stretched link, so pressing these never opens the panel.
        <div className="absolute right-2 bottom-2 z-10 flex items-center gap-1.5">
          <span
            aria-live={paused ? 'polite' : 'off'}
            className="border-2 border-(--window-line) bg-paper px-1.5 py-0.5 font-mono text-xs text-ink"
          >
            {index + 1} / {count}
          </span>
          <button
            type="button"
            aria-label="Previous screenshot"
            onPointerEnter={() => warm([index - 1])}
            onFocus={() => warm([index - 1])}
            onClick={() => step(-1)}
            className={MEDIA_BUTTON}
          >
            <ChevronLeft aria-hidden="true" size={16} />
          </button>
          <button
            type="button"
            aria-label={paused ? 'Play the slideshow' : 'Pause the slideshow'}
            onClick={() => {
              if (paused) warm([index + 1])
              setPaused((p) => !p)
            }}
            className={MEDIA_BUTTON}
          >
            {paused ? (
              <Play aria-hidden="true" size={14} />
            ) : (
              <Pause aria-hidden="true" size={14} />
            )}
          </button>
          <button
            type="button"
            aria-label="Next screenshot"
            onPointerEnter={() => warm([index + 1])}
            onFocus={() => warm([index + 1])}
            onClick={() => step(1)}
            className={MEDIA_BUTTON}
          >
            <ChevronRight aria-hidden="true" size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
