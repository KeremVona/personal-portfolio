/** "Copy email" is offered only where the async Clipboard API exists. */
export function canCopy(
  nav: { clipboard?: { writeText?: unknown } } | undefined,
): boolean {
  return typeof nav?.clipboard?.writeText === 'function'
}

export type PrismPhase = 'waiting' | 'loading' | 'shown' | 'leaving' | 'off'

/** Resolves live `prefers-reduced-motion` toggles without stranding a mid-fade prism. */
export function nextPrismPhase(
  phase: PrismPhase,
  reduce: boolean,
  canObserve: boolean,
  failed: boolean,
): PrismPhase {
  if (reduce) return phase === 'shown' ? 'leaving' : 'off'
  if (phase === 'leaving') return failed ? 'leaving' : 'shown'
  if (phase === 'off' && canObserve && !failed) return 'waiting'
  return phase
}
