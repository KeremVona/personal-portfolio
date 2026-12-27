import { Maximize2, Pause, Play, X } from 'lucide-react'
import { useImperativeHandle, useRef, useState, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { TAG_LABEL } from '../../components/labelStyle'
import type { ProjectClip, ProjectItem } from '../../content/types'
import {
  MediaLightbox,
  type LightboxTarget,
  type MediaLightboxHandle,
} from './MediaLightbox'
import { ProjectLinks } from './ProjectLinks'
import { MEDIA_BUTTON, Slideshow, type SlideshowHandle } from './Slideshow'

export interface ProjectPanelHandle {
  open: (project: ProjectItem) => void
  close: () => void
}

const LABEL =
  'font-display text-xs font-semibold tracking-[0.08em] text-sky-deep uppercase'
const MEDIA_SIZES = '(min-width: 768px) 460px, 100vw'

/**
 * One native <dialog> for every project: a side panel on wide screens, a bottom
 * sheet on phones (styles in index.css). showModal() gives the focus trap, Escape
 * and focus return to the button that opened it.
 */
export function ProjectPanel({
  ref,
  onClosed,
}: {
  ref: Ref<ProjectPanelHandle>
  onClosed: () => void
}) {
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

  const close = () => {
    lightboxRef.current?.close()
    dialogRef.current?.close()
  }

  useImperativeHandle(
    ref,
    () => ({
      open(next) {
        const dialog = dialogRef.current
        if (!dialog) return
        // Still showing the last project's picture if the address was edited by hand.
        lightboxRef.current?.close()
        // Render the new project before the dialog appears, so it never shows the old one.
        flushSync(() =>
          setSession((prev) => ({ project: next, id: (prev?.id ?? 0) + 1 })),
        )
        if (!dialog.open) dialog.showModal()
        dialog.scrollTop = 0
      },
      close,
    }),
    [],
  )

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
        onClose={() => {
          lightboxRef.current?.close()
          onClosed()
        }}
      >
        {session && (
          <PanelContent
            key={`${session.project.slug}-${session.id}`}
            project={session.project}
            onClose={close}
            slideshowRef={slideshowRef}
            onOpenLightbox={(target) => lightboxRef.current?.open(target)}
          />
        )}
      </dialog>
      <MediaLightbox
        ref={lightboxRef}
        onSlideSync={(index) => slideshowRef.current?.goTo(index)}
      />
    </>
  )
}

function PanelContent({
  project,
  onClose,
  slideshowRef,
  onOpenLightbox,
}: {
  project: ProjectItem
  onClose: () => void
  slideshowRef: Ref<SlideshowHandle>
  onOpenLightbox: (target: LightboxTarget) => void
}) {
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
        <p className="mt-2 font-mono text-[12.5px] leading-normal font-bold">
          {project.role}
        </p>
        <p className="mt-3 leading-relaxed text-ink-soft">
          {project.description}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <ProjectLinks project={project} />
          {!project.repoUrl && (
            <span className="text-sm text-ink-soft">Closed source</span>
          )}
        </div>

        <h3 className={`mt-8 ${LABEL}`}>What I built</h3>
        <ul className="mt-2.5 list-disc space-y-2 pl-5 text-[0.9rem] leading-relaxed text-ink-soft marker:text-sky">
          {project.highlights.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>

        <h3 className={`mt-7 ${LABEL}`}>Built with</h3>
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {project.stack.map((tag) => (
            <li key={tag} className={TAG_LABEL}>
              {tag}
            </li>
          ))}
        </ul>

        <h3 className={`mt-7 ${LABEL}`}>Screenshots</h3>
        <Slideshow
          ref={slideshowRef}
          slides={project.media}
          label={`${project.name} screenshots`}
          sizes={MEDIA_SIZES}
          onExpand={(index) =>
            onOpenLightbox({
              kind: 'slides',
              slug: project.slug,
              slides: project.media,
              index,
            })
          }
          className="mt-3"
        />

        {project.clips && (
          <>
            <h3 className={`mt-6 ${LABEL}`}>In action</h3>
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
      </div>
    </div>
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
