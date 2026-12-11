import { Maximize2, Pause, Play, X } from 'lucide-react'
import { useImperativeHandle, useRef, useState, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { TAG_LABEL } from '../../components/labelStyle'
import type {
  ProjectClip,
  ProjectItem,
  ProjectMedia,
} from '../../content/types'
import { largest, srcSet } from './art'
import {
  MediaLightbox,
  type LightboxTarget,
  type MediaLightboxHandle,
} from './MediaLightbox'
import { MediaPlaceholder } from './MediaPlaceholder'
import { projectLinks } from './projectLogic'
import { MEDIA_BUTTON, Slideshow, type SlideshowHandle } from './Slideshow'

export interface ProjectPanelHandle {
  open: (project: ProjectItem) => void
}

const LABEL =
  'font-display text-xs font-semibold tracking-[0.08em] text-sky-deep uppercase'
const MEDIA_SIZES = '(min-width: 768px) 460px, 100vw'

/**
 * One native <dialog> for every project: a side panel on wide screens, a bottom
 * sheet on phones (styles in index.css). showModal() gives the focus trap, Escape
 * and focus return to the card that opened it.
 */
export function ProjectPanel({ ref }: { ref: Ref<ProjectPanelHandle> }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const lightboxRef = useRef<MediaLightboxHandle>(null)
  const slideshowRef = useRef<SlideshowHandle>(null)
  // Where the last press started: a text selection dragged out of the panel ends
  // with a click on the dialog itself, which must not count as a backdrop click.
  const pressedOnBackdrop = useRef(false)
  // Kept after closing, so the closing slide still shows the content; the counter
  // forces a fresh mount when reopening the same project so slides reset to 1.
  const [session, setSession] = useState<{
    project: ProjectItem
    id: number
  } | null>(null)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  useImperativeHandle(
    ref,
    () => ({
      open(next) {
        const dialog = dialogRef.current
        if (!dialog) return
        // Render the new project before the dialog appears, so it never shows the old one.
        flushSync(() =>
          setSession((prev) => ({ project: next, id: (prev?.id ?? 0) + 1 })),
        )
        if (!dialog.open) dialog.showModal()
        dialog.scrollTop = 0
      },
    }),
    [],
  )

  const close = () => {
    lightboxRef.current?.close()
    dialogRef.current?.close()
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        className="project-panel"
        aria-labelledby="project-panel-title"
        // The content fills the dialog, so a press and click on the dialog itself
        // are on the backdrop.
        onPointerDown={(event) => {
          pressedOnBackdrop.current = event.target === event.currentTarget
        }}
        onPointerCancel={() => {
          pressedOnBackdrop.current = false
        }}
        onClick={(event) => {
          const wasBackdrop = pressedOnBackdrop.current
          pressedOnBackdrop.current = false
          if (wasBackdrop && event.target === event.currentTarget) close()
        }}
        onClose={() => lightboxRef.current?.close()}
      >
        {session && (
          <PanelContent
            key={`${session.project.slug}-${session.id}`}
            project={session.project}
            onClose={close}
            slideshowRef={slideshowRef}
            lightboxOpen={lightboxOpen}
            onOpenLightbox={(target) => lightboxRef.current?.open(target)}
          />
        )}
      </dialog>
      <MediaLightbox
        ref={lightboxRef}
        onSlideSync={(index) => slideshowRef.current?.goTo(index)}
        onOpenChange={setLightboxOpen}
      />
    </>
  )
}

function PanelContent({
  project,
  onClose,
  slideshowRef,
  lightboxOpen,
  onOpenLightbox,
}: {
  project: ProjectItem
  onClose: () => void
  slideshowRef: Ref<SlideshowHandle>
  lightboxOpen: boolean
  onOpenLightbox: (target: LightboxTarget) => void
}) {
  const links = projectLinks(project)

  return (
    <div className="flex min-h-full flex-col">
      {/* Sticky, so the close box stays in reach after scrolling a long phone sheet. */}
      <div className="window-bar sticky top-0 z-10 h-10">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-ml-1.5 grid size-10 cursor-pointer place-items-center focus-visible:outline-offset-[-6px]"
        >
          <span className="window-close window-close-interactive grid place-items-center">
            <X aria-hidden="true" className="size-2.5 stroke-[2.5]" />
          </span>
        </button>
        <span aria-hidden="true" className="window-title">
          {project.slug}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-6 pt-2 pb-8 sm:px-8 sm:pb-10">
        <h2
          id="project-panel-title"
          className="mt-6 font-display text-[1.65rem] leading-tight font-semibold tracking-[-0.025em]"
        >
          {project.name}
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">
          {project.description}
        </p>

        <Gallery
          project={project}
          slideshowRef={slideshowRef}
          lightboxOpen={lightboxOpen}
          onOpenLightbox={onOpenLightbox}
        />

        {project.clips && project.clips.length > 0 && (
          <>
            <h3 className={`mt-7 ${LABEL}`}>In action</h3>
            <div className="mt-3 space-y-5">
              {project.clips.map((clip) => (
                <Clip
                  key={clip.src}
                  slug={project.slug}
                  clip={clip}
                  onExpand={(playing) =>
                    onOpenLightbox({
                      kind: 'clip',
                      slug: project.slug,
                      clip,
                      playing,
                    })
                  }
                />
              ))}
            </div>
          </>
        )}

        <h3 className={`mt-7 ${LABEL}`}>What I built</h3>
        <ul className="mt-2.5 list-disc space-y-2 pl-5 text-[0.9rem] leading-relaxed text-ink-soft marker:text-sky">
          {project.highlights.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>

        {project.stack.length > 0 && (
          <>
            <h3 className={`mt-7 ${LABEL}`}>Built with</h3>
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {project.stack.map((tag) => (
                <li key={tag} className={TAG_LABEL}>
                  {tag}
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className={
                link.primary
                  ? 'bg-ink px-5 py-2.5 text-sm font-medium text-cream transition-colors duration-150 hover:bg-ink-soft night:text-night-window'
                  : 'border-2 border-(--window-line) px-5 py-2.5 text-sm font-medium text-ink transition-colors duration-150 hover:bg-white/70 night:hover:bg-cream/10'
              }
            >
              {link.label}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
          {!project.repoUrl && (
            <span className="text-sm text-ink-soft">Closed source</span>
          )}
        </div>
      </div>
    </div>
  )
}

function Gallery({
  project,
  slideshowRef,
  lightboxOpen,
  onOpenLightbox,
}: {
  project: ProjectItem
  slideshowRef: Ref<SlideshowHandle>
  lightboxOpen: boolean
  onOpenLightbox: (target: LightboxTarget) => void
}) {
  const [index, setIndex] = useState(0)
  const { media } = project
  const current = media[index]
  const images = media.filter((item) => item.kind === 'image')

  // Only screenshots cycle; a video would be cut off mid-play.
  if (images.length > 1 && images.length === media.length)
    return (
      <Slideshow
        ref={slideshowRef}
        slides={images}
        label={`${project.name} screenshots`}
        sizes={MEDIA_SIZES}
        held={lightboxOpen}
        showFilmstrip
        onExpand={(activeIndex) =>
          onOpenLightbox({
            kind: 'slides',
            slug: project.slug,
            slides: images,
            index: activeIndex,
          })
        }
        className="mt-6"
      />
    )

  return (
    <div className="mt-6">
      {current ? (
        <MediaItem item={current} />
      ) : (
        <MediaPlaceholder className="aspect-video border-2 border-(--window-line)" />
      )}
      {media.length > 1 && (
        <div className="mt-2 grid grid-cols-4 gap-2">
          {media.map((item, i) => (
            <button
              key={item.kind === 'image' ? item.variants[0].src : item.src}
              type="button"
              aria-label={`Show ${item.alt}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className="cursor-pointer overflow-hidden ring-sky-deep ring-offset-2 ring-offset-paper aria-pressed:ring-2"
            >
              <img
                src={item.kind === 'image' ? item.variants[0].src : item.poster}
                alt=""
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function MediaItem({ item }: { item: ProjectMedia }) {
  if (item.kind === 'video') {
    return (
      <video
        controls
        muted
        preload="none"
        poster={item.poster}
        aria-label={item.alt}
        className="aspect-video w-full border-2 border-(--window-line) bg-ink"
      >
        <source src={item.src} type="video/mp4" />
      </video>
    )
  }
  const big = largest(item.variants)
  return (
    <img
      src={big.src}
      srcSet={srcSet(item.variants)}
      sizes={MEDIA_SIZES}
      width={big.width}
      height={big.height}
      alt={item.alt}
      loading="lazy"
      decoding="async"
      className="aspect-video w-full border-2 border-(--window-line) object-cover"
    />
  )
}

/**
 * A screen recording as a looping animated image, uncropped. The button swaps it
 * for its last frame and back (WCAG 2.2.2); with reduced motion it starts paused.
 */
function Clip({
  slug,
  clip,
  onExpand,
}: {
  slug: string
  clip: ProjectClip
  onExpand: (playing: boolean) => void
}) {
  const [playing, setPlaying] = useState(
    () =>
      !(
        typeof matchMedia === 'function' &&
        matchMedia('(prefers-reduced-motion: reduce)').matches
      ),
  )
  return (
    <figure>
      <div className="relative border-2 border-(--window-line) bg-paper">
        <img
          src={playing ? clip.src : clip.still}
          width={clip.width}
          height={clip.height}
          alt={clip.alt}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full"
        />
        <button
          type="button"
          onClick={() => onExpand(playing)}
          aria-label={`Expand ${slug} recording: ${clip.caption}`}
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
        <button
          type="button"
          aria-label={`${playing ? 'Pause' : 'Play'}: ${clip.caption}`}
          onClick={() => setPlaying((p) => !p)}
          className={`absolute right-2 bottom-2 z-10 ${MEDIA_BUTTON}`}
        >
          {playing ? (
            <Pause aria-hidden="true" size={14} />
          ) : (
            <Play aria-hidden="true" size={14} />
          )}
        </button>
      </div>
      <figcaption className="mt-2 text-sm text-ink-soft">
        {clip.caption}
      </figcaption>
    </figure>
  )
}
