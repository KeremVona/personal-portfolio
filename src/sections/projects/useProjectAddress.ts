import { type RefObject, useCallback, useEffect } from 'react'
import { PROJECTS } from '../../content/projects'
import type { ProjectItem } from '../../content/types'
import { projectForHash } from './projectLogic'
import type { ProjectPanelHandle } from './ProjectPanel'

/** Marks the history entries made by opening a panel, so closing can go back. */
const ENTRY = { projectPanel: true }

/**
 * Gives each project's panel its own address (/#agritech), so it can be sent to
 * someone: that address opens it, Back closes it, and closing restores the address.
 */
export function useProjectAddress(
  panelRef: RefObject<ProjectPanelHandle | null>,
) {
  useEffect(() => {
    const sync = () => {
      const project = projectForHash(window.location.hash, PROJECTS)
      if (project) panelRef.current?.open(project)
      else panelRef.current?.close()
    }
    // After this render: the panel can't draw itself from inside an effect.
    const first = setTimeout(sync)
    // Also fires on Back and Forward, but not for the pushState below.
    window.addEventListener('hashchange', sync)
    return () => {
      clearTimeout(first)
      window.removeEventListener('hashchange', sync)
    }
  }, [panelRef])

  const openProject = useCallback(
    (project: ProjectItem) => {
      window.history.pushState(ENTRY, '', `#${project.slug}`)
      panelRef.current?.open(project)
    },
    [panelRef],
  )

  const onPanelClosed = useCallback(() => {
    // Closed by Back: the address has already changed.
    if (!projectForHash(window.location.hash, PROJECTS)) return
    if (window.history.state?.projectPanel) window.history.back()
    // Arrived on the project's own link: there is nothing of ours to go back to.
    else window.history.replaceState(null, '', '#projects')
  }, [])

  return { openProject, onPanelClosed }
}
