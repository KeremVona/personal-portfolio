import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import { useImperativeHandle, useRef, useState, type Ref } from 'react'
import { flushSync } from 'react-dom'
import type { ProjectClip, ProjectMedia } from '../../content/types'
import { largest, srcSet } from './art'
import { stepSlide, swipeDirection } from './projectLogic'
import { MEDIA_BUTTON } from './Slideshow'

type ImageMedia = Extract<ProjectMedia, { kind: 'image' }>

export type LightboxTarget =
  | {
      kind: 'slides'
      slug: string
      slides: ImageMedia[]
      index: number
    }
  | {
      kind: 'clip'
      slug: string
      clip: ProjectClip
      playing: boolean
    }

export interface MediaLightboxHandle {
  open: (target: LightboxTarget) => void
  close: () => void
}

interface MediaLightboxProps {
  ref: Ref<MediaLightboxHandle>
  onSlideSync?: (index: number) => void
  onOpenChange?: (open: boolean) => void
}

/**
 * Full-screen Classic Mac Window lightbox (<dialog> opened with showModal() above
 * ProjectPanel in the native top layer). Handles Esc, backdrop click, ←/→ keyboard
 * stepping, touch horizontal swipe, and focus return natively.
 * See docs/superpowers/specs/2026-12-11-projects-lightbox-and-experience-timeline-design.md.
 */
export function MediaLightbox({
  ref,
  onSlideSync,
  onOpenChange,
}: MediaLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressedOnBackdrop = useRef(false)
  const swipeStart = useRef<{ x: number; y: number; id: number } | null>(null)
  const targetRef = useRef<LightboxTarget | null>(null)
  const [target, setTarget] = useState<LightboxTarget | null>(null)

  useImperativeHandle(
    ref,
    () => ({
      open(next) {
        const dialog = dialogRef.current
        if (!dialog) return
        targetRef.current = next
        flushSync(() => setTarget(next))
        if (!dialog.open) dialog.showModal()
        onOpenChange?.(true)
      },
      close() {
        const dialog = dialogRef.current
        if (dialog?.open) dialog.close()
      },
    }),
    [onOpenChange],
  )

  const close = () => dialogRef.current?.close()

  const step = (delta: number) => {
    const prev = targetRef.current
    if (!prev || prev.kind !== 'slides' || prev.slides.length < 2) return
    const nextIndex = stepSlide(prev.index, delta, prev.slides.length)
    const next: LightboxTarget = { ...prev, index: nextIndex }
    targetRef.current = next
    setTarget(next)
    onSlideSync?.(nextIndex)
  }

  const toggleClip = () => {
    const prev = targetRef.current
    if (!prev || prev.kind !== 'clip') return
    const next: LightboxTarget = { ...prev, playing: !prev.playing }
    targetRef.current = next
    setTarget(next)
  }

  const title =
    target?.kind === 'slides'
      ? `${target.slug} — ${target.index + 1} / ${target.slides.length}`
      : target
        ? `${target.slug} — clip`
        : ''

  return (
    <dialog
      ref={dialogRef}
      className="media-lightbox"
      aria-label={
        target?.kind === 'slides'
          ? `${target.slug} screenshot viewer`
          : target
            ? `${target.slug} recording viewer`
            : 'Media viewer'
      }
      onClose={() => {
        swipeStart.current = null
        onOpenChange?.(false)
      }}
      onPointerDown={(event) => {
        pressedOnBackdrop.current = event.target === event.currentTarget
      }}
      onPointerUp={(event) => {
        const start = swipeStart.current
        swipeStart.current = null
        if (!start || start.id !== event.pointerId) return
        const dir = swipeDirection(
          event.clientX - start.x,
          event.clientY - start.y,
        )
        if (dir !== 0) step(dir)
      }}
      onPointerCancel={() => {
        pressedOnBackdrop.current = false
        swipeStart.current = null
      }}
      onClick={(event) => {
        const wasBackdrop = pressedOnBackdrop.current
        pressedOnBackdrop.current = false
        if (wasBackdrop && event.target === event.currentTarget) close()
      }}
      onKeyDown={(event) => {
        if (!target || target.kind !== 'slides' || target.slides.length < 2)
          return
        if (event.key === 'ArrowLeft') {
          event.preventDefault()
          step(-1)
        } else if (event.key === 'ArrowRight') {
          event.preventDefault()
          step(1)
        }
      }}
    >
      {target && (
        <div className="grid max-h-[calc(92dvh-4px)] grid-rows-[auto_minmax(0,1fr)_auto]">
          <div className="window-bar h-10 shrink-0">
            <button
              type="button"
              onClick={close}
              aria-label="Close full-size viewer"
              className="-ml-1.5 grid size-10 cursor-pointer place-items-center focus-visible:outline-offset-[-6px]"
            >
              <span className="window-close window-close-interactive grid place-items-center">
                <X aria-hidden="true" className="size-2.5 stroke-[2.5]" />
              </span>
            </button>
            <span aria-hidden="true" className="window-title">
              {title}
            </span>
          </div>

          {target.kind === 'slides' ? (
            (() => {
              const slide = target.slides[target.index]
              if (!slide) return null
              const big = largest(slide.variants)
              return (
                <>
                  <div
                    className={`flex h-full min-h-0 items-center justify-center overflow-hidden bg-[#0b1426] p-2 sm:p-4 ${target.slides.length > 1 ? 'touch-pan-y' : ''}`}
                    onPointerDown={(event) => {
                      if (event.pointerType === 'mouse' || !event.isPrimary) {
                        swipeStart.current = null
                        return
                      }
                      swipeStart.current = {
                        x: event.clientX,
                        y: event.clientY,
                        id: event.pointerId,
                      }
                    }}
                  >
                    <img
                      key={big.src}
                      src={big.src}
                      srcSet={srcSet(slide.variants)}
                      sizes="92vw"
                      width={big.width}
                      height={big.height}
                      alt={slide.alt}
                      decoding="async"
                      className="max-h-full w-auto max-w-full object-contain select-none"
                    />
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t-2 border-(--window-line) bg-paper px-4 py-2.5 text-sm text-ink">
                    <p className="min-w-0 flex-1 text-xs leading-relaxed text-ink-soft sm:text-sm">
                      {slide.alt}
                    </p>
                    {target.slides.length > 1 && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Previous screenshot"
                          onClick={() => step(-1)}
                          className={MEDIA_BUTTON}
                        >
                          <ChevronLeft aria-hidden="true" size={16} />
                        </button>
                        <span
                          aria-live="polite"
                          className="border-2 border-(--window-line) bg-paper px-2 py-1 font-mono text-xs text-ink"
                        >
                          {target.index + 1} / {target.slides.length}
                        </span>
                        <button
                          type="button"
                          aria-label="Next screenshot"
                          onClick={() => step(1)}
                          className={MEDIA_BUTTON}
                        >
                          <ChevronRight aria-hidden="true" size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )
            })()
          ) : (
            <>
              <div className="flex h-full min-h-0 items-center justify-center overflow-hidden bg-[#0b1426] p-2 sm:p-4">
                <img
                  src={target.playing ? target.clip.src : target.clip.still}
                  width={target.clip.width}
                  height={target.clip.height}
                  alt={target.clip.alt}
                  decoding="async"
                  className="max-h-full w-auto max-w-full object-contain select-none"
                />
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t-2 border-(--window-line) bg-paper px-4 py-2.5 text-sm text-ink">
                <p className="min-w-0 flex-1 text-xs leading-relaxed text-ink-soft sm:text-sm">
                  {target.clip.caption}
                </p>
                <button
                  type="button"
                  aria-label={`${target.playing ? 'Pause' : 'Play'}: ${target.clip.caption}`}
                  onClick={toggleClip}
                  className={MEDIA_BUTTON}
                >
                  {target.playing ? (
                    <Pause aria-hidden="true" size={14} />
                  ) : (
                    <Play aria-hidden="true" size={14} />
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </dialog>
  )
}
