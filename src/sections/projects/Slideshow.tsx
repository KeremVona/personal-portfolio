import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import { useImperativeHandle, useState, type Ref } from 'react'
import type { ProjectImage } from '../../content/types'
import { useTheme } from '../../theme/useTheme'
import { largest, srcSet, variantsFor } from './art'
import {
  advanceSlide,
  createSlideState,
  jumpToSlide,
  markSlideReady,
  warmSlides,
} from './projectLogic'

/** The small square media buttons (also the clips' pause button). */
export const MEDIA_BUTTON =
  'flex size-8 cursor-pointer items-center justify-center border-2 border-(--window-line) bg-paper text-ink transition-colors duration-150 hover:bg-haze focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

export interface SlideshowHandle {
  goTo: (index: number) => void
}

interface SlideshowProps {
  ref?: Ref<SlideshowHandle>
  slides: ProjectImage[]
  /** What the screenshots show, for screen readers ("AgriTech screenshots"). */
  label: string
  sizes: string
  className?: string
  /** Clicking the frame opens the full-screen lightbox at `index`. */
  onExpand: (index: number) => void
}

/**
 * A project's screenshots, one at a time, with arrows, a caption and thumbnails. It
 * never moves on its own. Only visited slides and the ones about to be shown mount, so
 * a phone never downloads the whole gallery.
 */
export function Slideshow({
  ref,
  slides,
  label,
  sizes,
  className = '',
  onExpand,
}: SlideshowProps) {
  const { theme } = useTheme()
  const [slideState, setSlide] = useState(createSlideState)
  const { index, shown, loaded } = slideState
  const count = slides.length

  const warm = (target: number) =>
    setSlide((prev) => {
      const next = warmSlides(prev.loaded, [target], count)
      return next === prev.loaded ? prev : { ...prev, loaded: next }
    })

  const step = (delta: number) =>
    setSlide((prev) => advanceSlide(prev, delta, count))

  const goTo = (target: number) =>
    setSlide((prev) => jumpToSlide(prev, target, count))

  useImperativeHandle(
    ref,
    () => ({
      goTo: (target) => setSlide((prev) => jumpToSlide(prev, target, count)),
    }),
    [count],
  )

  return (
    <div className={className}>
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        className="relative aspect-[16/10] overflow-hidden border-2 border-(--window-line)"
      >
        {slides.map((slide, i) => {
          if (!loaded.has(i)) return null
          const variants = variantsFor(slide, theme)
          const big = largest(variants)
          return (
            <img
              key={big.src}
              src={big.src}
              srcSet={srcSet(variants)}
              sizes={sizes}
              width={big.width}
              height={big.height}
              alt={slide.alt}
              aria-hidden={i !== index}
              decoding="async"
              onLoad={() => setSlide((prev) => markSlideReady(prev, i))}
              onError={() => setSlide((prev) => markSlideReady(prev, i))}
              className={`slide absolute inset-0 size-full object-cover ${i === shown ? 'opacity-100' : 'opacity-0'}`}
            />
          )
        })}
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
        {count > 1 && (
          // Above the zoom overlay, so pressing these never opens it.
          <div className="absolute right-2 bottom-2 z-10 flex items-center gap-1.5">
            <span
              aria-live="polite"
              className="border-2 border-(--window-line) bg-paper px-1.5 py-0.5 font-mono text-xs text-ink"
            >
              {index + 1} / {count}
            </span>
            <button
              type="button"
              aria-label="Previous screenshot"
              onPointerEnter={() => warm(index - 1)}
              onFocus={() => warm(index - 1)}
              onClick={() => step(-1)}
              className={MEDIA_BUTTON}
            >
              <ChevronLeft aria-hidden="true" size={16} />
            </button>
            <button
              type="button"
              aria-label="Next screenshot"
              onPointerEnter={() => warm(index + 1)}
              onFocus={() => warm(index + 1)}
              onClick={() => step(1)}
              className={MEDIA_BUTTON}
            >
              <ChevronRight aria-hidden="true" size={16} />
            </button>
          </div>
        )}
      </div>
      <p className="mt-2 min-h-[2.75rem] text-xs leading-relaxed text-ink-soft">
        {slides[index].alt}
      </p>
      {count > 1 && (
        <ul
          aria-label={`${label} thumbnails`}
          className="mt-2 grid grid-cols-4 gap-1.5"
        >
          {slides.map((slide, i) => {
            const thumb = variantsFor(slide, theme)[0]
            const active = i === index
            return (
              <li key={slide.alt}>
                <button
                  type="button"
                  aria-label={`Show screenshot ${i + 1} of ${count}: ${slide.alt}`}
                  aria-current={active ? 'true' : undefined}
                  onPointerEnter={() => warm(i)}
                  onFocus={() => warm(i)}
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
