import { useRef } from 'react'
import { Reveal } from '../../components/Reveal'
import type { ProjectFront, ProjectItem } from '../../content/types'
import { ProjectLinks } from './ProjectLinks'
import { ProjectPicture } from './ProjectPicture'

const MAIN_SIZES = '(min-width: 1024px) 660px, 100vw'
const FRONT_SIZES = '(min-width: 1024px) 350px, 80vw'

interface ProjectRowProps {
  project: ProjectItem
  /** Windows on the left instead of the right (from 1024px). */
  flipped: boolean
  onOpen: (project: ProjectItem) => void
}

/**
 * A project: its story on the open sky, beside two overlapping windows from the old
 * computer's desktop (.window in index.css). Under 1024px the windows come first.
 * See docs/superpowers/specs/2026-12-27-projects-open-windows-design.md.
 */
export function ProjectRow({ project, flipped, onOpen }: ProjectRowProps) {
  const openRef = useRef<HTMLButtonElement>(null)
  const titleId = `${project.slug}-title`

  return (
    <article
      id={project.slug}
      aria-labelledby={titleId}
      className={`grid scroll-mt-16 gap-7 lg:items-center lg:gap-13 ${
        flipped
          ? 'lg:grid-cols-[minmax(0,63fr)_minmax(0,37fr)]'
          : 'lg:grid-cols-[minmax(0,37fr)_minmax(0,63fr)]'
      }`}
    >
      <Reveal className={flipped ? 'order-2' : 'max-lg:order-2'}>
        <h3
          id={titleId}
          className="font-display text-[1.85rem] leading-tight font-semibold tracking-[-0.025em]"
        >
          {project.name}
        </h3>
        <p className="mt-2 font-mono text-[12.5px] leading-normal font-bold text-balance">
          {project.role}
        </p>
        <p className="mt-3 max-w-xl leading-relaxed text-pretty text-ink-soft">
          {project.summary}
        </p>
        <ul className="mt-4 max-w-xl space-y-2 text-[0.9rem] leading-normal text-pretty text-ink-soft">
          {project.facts.map((fact) => (
            <li key={fact.lead} className="project-fact">
              <strong className="font-semibold text-ink">{fact.lead}</strong>{' '}
              {fact.text}
            </li>
          ))}
        </ul>
        <p className="mt-4 font-mono text-xs leading-relaxed text-ink-soft">
          {project.stack.slice(0, 5).join(' · ')}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <ProjectLinks project={project} />
          <button
            ref={openRef}
            type="button"
            aria-haspopup="dialog"
            onClick={() => onOpen(project)}
            className="cursor-pointer px-1 py-2.5 text-sm font-semibold underline decoration-2 underline-offset-[5px] transition-colors duration-150 hover:text-ink-soft"
          >
            How it’s built
            <span className="sr-only"> ({project.name})</span>
            <span aria-hidden="true"> →</span>
          </button>
        </div>
      </Reveal>

      <div className="relative pb-19 lg:pb-21">
        <Reveal>
          <div className="window relative">
            <WindowBar title={project.slug} />
            <ProjectPicture image={project.media[0]} sizes={MAIN_SIZES} />
            {/* A mouse extra: the real button is "How it's built", which also gets
                the focus back when the panel closes. */}
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => {
                openRef.current?.focus({ preventScroll: true })
                onOpen(project)
              }}
              className="absolute inset-0 cursor-pointer"
            />
          </div>
        </Reveal>
        <Reveal
          delay={0.12}
          className={`absolute bottom-0 max-lg:right-0 max-lg:w-[min(84%,26rem)] ${
            flipped ? 'lg:-right-5.5 lg:w-[52%]' : 'lg:-left-6.5 lg:w-[57%]'
          }`}
        >
          <FrontWindow front={project.front} />
        </Reveal>
      </div>
    </article>
  )
}

function WindowBar({ title }: { title: string }) {
  return (
    <div className="window-bar" aria-hidden="true">
      <span className="window-close" />
      <span className="window-title">{title}</span>
    </div>
  )
}

function FrontWindow({ front }: { front: ProjectFront }) {
  return (
    <div className="window">
      <WindowBar title={front.title} />
      {front.kind === 'image' ? (
        <ProjectPicture image={front.image} sizes={FRONT_SIZES} />
      ) : (
        <ol aria-label={front.title} className="project-flow">
          {front.steps.map((step) => (
            <li key={step.label}>
              <span className="project-flow-box">{step.label}</span>
              <span className="mt-1.5 block font-medium text-ink-soft">
                {step.note}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
