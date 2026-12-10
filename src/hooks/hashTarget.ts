/** The element id a location hash points at. A malformed hash (e.g. "#100%") never throws. */
export function hashTarget(hash: string): string {
  const raw = hash.replace(/^#/, '')
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

/** Skip hash scrolling on reload or back/forward so the browser's scroll restoration wins. */
export function shouldScrollToHash(navType?: string): boolean {
  return navType !== 'reload' && navType !== 'back_forward'
}
