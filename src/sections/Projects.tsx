import { useRef } from 'react'
import { Section } from '../components/Section'
import { SectionHeading } from '../components/SectionHeading'
import { PROJECTS } from '../content/projects'
import { sectionLabel } from '../content/sections'
import { ProjectPanel, type ProjectPanelHandle } from './projects/ProjectPanel'
import { ProjectRow } from './projects/ProjectRow'
import { useProjectAddress } from './projects/useProjectAddress'

/**
 * Projects: a row of overlapping windows and a short story per project; the full story
 * opens in a panel. See docs/superpowers/specs/2026-12-27-projects-open-windows-design.md.
 */
export function Projects() {
  const panelRef = useRef<ProjectPanelHandle>(null)
  const { openProject, onPanelClosed } = useProjectAddress(panelRef)

  return (
    <Section
      id="projects"
      className="sky-projects"
      heading={
        <SectionHeading
          id="projects"
          eyebrow={sectionLabel('projects')}
          title="Things I've built"
        />
      }
    >
      <ul className="space-y-18 pt-3 lg:space-y-24 lg:pt-5">
        {PROJECTS.map((project, index) => (
          <li key={project.slug}>
            <ProjectRow
              project={project}
              flipped={index % 2 === 1}
              onOpen={openProject}
            />
          </li>
        ))}
      </ul>
      <ProjectPanel ref={panelRef} onClosed={onPanelClosed} />
    </Section>
  )
}
