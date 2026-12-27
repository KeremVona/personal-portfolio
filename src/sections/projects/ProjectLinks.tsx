import type { ProjectItem } from '../../content/types'
import { projectLinks } from './projectLogic'

/** The buttons to a project's site and code. Rectangular, like the windows. */
export function ProjectLinks({ project }: { project: ProjectItem }) {
  return projectLinks(project).map((link) => (
    <a
      key={link.href}
      href={link.href}
      target="_blank"
      rel="noreferrer"
      className={`border-2 px-4 py-2.5 text-sm font-semibold transition-colors duration-150 ${
        link.primary
          ? 'border-ink bg-ink text-cream hover:border-ink-soft hover:bg-ink-soft night:text-night-window'
          : 'border-(--window-line) text-ink hover:bg-white/60 night:hover:bg-cream/10'
      }`}
    >
      {link.label}
      <span aria-hidden="true"> ↗</span>
      <span className="sr-only"> ({project.name}, opens in a new tab)</span>
    </a>
  ))
}
