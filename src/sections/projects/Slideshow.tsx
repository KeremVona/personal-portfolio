import { ChevronLeft, ChevronRight, Maximize2, Pause, Play } from 'lucide-react'
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'
import type { ProjectMedia } from '../../content/types'
import { largest, srcSet } from './art'
import {
  advanceSlide,
  createSlideState,
  jumpToSlide,
  markSlideReady,
  warmSlides,
} from './projectLogic'

/** How long each screenshot shows before the next one fades in. */
const CYCLE_MS = 5000

/** The small square media buttons (also the clips' pause button). */
export const MEDIA_BUTTON =
  'flex size-8 cursor-pointer items-center justify-center border-2 border-(--window-line) bg-paper text-ink transition-colors duration-150 hover:bg-haze focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

type ImageMedia = Extract<ProjectMedia, { kind: 'image' }>

export interface SlideshowHandle {
  goTo: (index: number) => void
}

interface SlideshowProps {
  ref?: Ref<SlideshowHandle>
  slides: ImageMedia[]
  /** What the screenshots show, for screen readers ("AgriTech screenshots"). */
  label: string
  sizes: string
  /** Sets the frame's aspect ratio (and any border). */
  className?: string
  /** External hover or lightbox hold. */
  held?: boolean
  /** Shows a subtle bottom progress hairline during auto-advance (cards). */
  showProgress?: boolean
  /** Shows slide caption and thumbnail jump filmstrip below the frame (panel). */
  showFilmstrip?: boolean
  /** Clicking the frame or Expand chip opens the full-screen lightbox at `index`. */
  onExpand?: (index: number) => void
}

/**
 * A project's screenshots, one at a time. They step on every few seconds and
 * crossfade; back, forward and pause buttons sit in the corner. Auto-advance waits
 * while a mouse hovers and off screen, stops once paused (WCAG 2.2.2), and starts
 * paused with reduced motion. Only visited slides and the upcoming neighbour mount
 * in the DOM so mobile never downloads an entire gallery upfront.
 */
export function Slideshow({
  ref,
  slides,
  label,
  sizes,
  className = '',
  held: externalHeld = false,
  showProgress = false,
  showFilmstrip = false,
  onExpand,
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
  const remainingRef = useRef({ index: 0, ms: CYCLE_MS })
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

  const goTo = (target: number) =>
    setSlide((prev) => jumpToSlide(prev, target, count))

  useImperativeHandle(
    ref,
    () => ({
      goTo(target: number) {
        setSlide((prev) => jumpToSlide(prev, target, count))
      },
    }),
    [count],
  )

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

  // Pauses and resumes in lockstep with the CSS progress bar; resets to full
  // duration whenever `index` changes.
  useEffect(() => {
    if (remainingRef.current.index !== index)
      remainingRef.current = { index, ms: CYCLE_MS }
    if (paused || held || !onScreen || count < 2) return
    const startedAt = performance.now()
    const wait = Math.max(50, remainingRef.current.ms)
    const timer = setTimeout(() => {
      remainingRef.current = { index: -1, ms: CYCLE_MS }
      setSlide((prev) => advanceSlide(prev, 1, count))
    }, wait)
    return () => {
      clearTimeout(timer)
      if (remainingRef.current.index === index) {
        remainingRef.current.ms = Math.max(
          0,
          remainingRef.current.ms - (performance.now() - startedAt),
        )
      }
    }
  }, [index, paused, held, onScreen, count])

  const autoPlaying = !paused && !held && onScreen && count > 1
  const activeSlide = slides[index]
  const hoverHold = {
    onPointerEnter: (e: React.PointerEvent) =>
      e.pointerType === 'mouse' && setLocalHeld(true),
    onPointerLeave: () => setLocalHeld(false),
  }

  const frame = (
    <div
      ref={frameRef}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      {...(showFilmstrip ? {} : hoverHold)}
      className={`relative overflow-hidden ${showFilmstrip ? 'size-full' : className}`}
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
      {onExpand && activeSlide && (
        <button
          type="button"
          onClick={() => onExpand(index)}
          aria-label={`Expand screenshot ${index + 1} of ${count}`}
          className="group/zoom absolute inset-0 z-[5] cursor-zoom-in focus-visible:ring-2 focus-visible:ring-paper focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-sky-deep focus-visible:ring-inset"
        >
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 inline-flex items-center gap-1 border-2 border-(--window-line) bg-paper/92 px-2 py-1 font-mono text-[11px] font-bold text-ink transition-colors duration-150 group-hover/zoom:bg-(--window-line) group-hover/zoom:text-paper group-focus-visible/zoom:bg-(--window-line) group-focus-visible/zoom:text-paper"
          >
            Expand
            <Maximize2 className="size-3" />
          </span>
        </button>
      )}
      {count > 1 && (
        // Above the card's stretched link and zoom overlay, so pressing these never triggers them.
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
      {showProgress && count > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-[3px] bg-ink/10 motion-reduce:hidden"
        >
          <div
            key={index}
            className="slide-progress-bar h-full origin-left bg-sky-deep"
            style={{
              animationDuration: `${CYCLE_MS}ms`,
              animationPlayState: autoPlaying ? 'running' : 'paused',
            }}
          />
        </div>
      )}
    </div>
  )

  if (!showFilmstrip) return frame

  return (
    <div className={className} {...hoverHold}>
      <div className="aspect-[16/10] border-2 border-(--window-line)">
        {frame}
      </div>
      {activeSlide && (
        <p className="mt-2 flex min-h-[2.75rem] items-baseline justify-between gap-3 text-xs leading-relaxed text-ink-soft">
          <span>{activeSlide.alt}</span>
          {onExpand && (
            <span
              aria-hidden="true"
              className="shrink-0 font-mono text-[11px] opacity-70"
            >
              click to zoom
            </span>
          )}
        </p>
      )}
      {count > 1 && (
        <ul
          aria-label={`${label} thumbnails`}
          className="mt-2 grid grid-cols-4 gap-1.5"
        >
          {slides.map((slide, i) => {
            const thumb = slide.variants[0]
            const active = i === index
            return (
              <li key={largest(slide.variants).src}>
                <button
                  type="button"
                  aria-label={`Show screenshot ${i + 1} of ${count}: ${slide.alt}`}
                  aria-current={active ? 'true' : undefined}
                  onPointerEnter={() => warm([i])}
                  onFocus={() => warm([i])}
                  onClick={() => goTo(i)}
                  className={`block aspect-[16/10] w-full cursor-pointer overflow-hidden border-2 bg-paper transition-[opacity,border-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-deep ${active ? 'border-sky-deep opacity-100 ring-1 ring-sky-deep night:border-dandelion night:ring-dandelion' : 'border-(--window-line)/30 opacity-65 hover:border-(--window-line) hover:opacity-95'}`}
                >
                  <img
                    src={thumb.src}
                    width={thumb.width}
                    height={thumb.height}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="block size-full object-cover"
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
