export interface RevealEntry {
  isIntersecting: boolean
  boundingClientRect?: Pick<DOMRectReadOnly, 'bottom'>
  rootBounds?: Pick<DOMRectReadOnly, 'top'> | null
}

/**
 * One IntersectionObserver callback can carry several entries; reveal if any is
 * in view or has already passed above the viewport (e.g. after an anchor jump).
 */
export function shouldReveal(entries: readonly RevealEntry[]): boolean {
  return entries.some(
    (entry) =>
      entry.isIntersecting ||
      (entry.rootBounds != null &&
        entry.boundingClientRect != null &&
        entry.boundingClientRect.bottom <= entry.rootBounds.top),
  )
}
