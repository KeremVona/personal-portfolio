import { useEffect } from 'react'
import { hashTarget, shouldScrollToHash } from './hashTarget'

/**
 * Deep links like /#projects: the browser looks for the target before React has
 * rendered it, so it stays at the top. Jump there once the page exists, without
 * overriding the browser's scroll restoration on reload or back/forward.
 */
export function useInitialHashScroll() {
  useEffect(() => {
    const nav = performance.getEntriesByType?.('navigation')[0] as
      PerformanceNavigationTiming | undefined
    if (!shouldScrollToHash(nav?.type)) return
    const id = hashTarget(window.location.hash)
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
  }, [])
}
