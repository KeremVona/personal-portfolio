import { useEffect, useRef, useState } from 'react'
import { canCopy } from './footerLogic'

const RESET_MS = 2000

type CopyStatus = 'idle' | 'copied' | 'failed'

/** Copies the address; offered only where the Clipboard API exists (spec §3). */
export function CopyEmailButton({ email }: { email: string }) {
  const [available] = useState(() => canCopy(globalThis.navigator))
  const [status, setStatus] = useState<CopyStatus>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const mounted = useRef(true)

  useEffect(
    () => () => {
      mounted.current = false
      clearTimeout(timer.current)
    },
    [],
  )

  if (!available) return null

  const copy = async () => {
    let next: CopyStatus = 'copied'
    try {
      await navigator.clipboard.writeText(email)
    } catch {
      next = 'failed'
    }
    if (!mounted.current) return
    setStatus(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus('idle'), RESET_MS)
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        // A fixed minimum, so "Copied ✓" / "Couldn't copy" doesn't re-centre or re-wrap the row.
        className="min-w-38 cursor-pointer rounded-full border border-cream/90 px-5 py-3 font-medium text-cream transition-colors duration-150 hover:bg-ink/20 night:hover:bg-cream/12"
      >
        {status === 'copied' ? (
          <>
            Copied <span aria-hidden="true">✓</span>
          </>
        ) : status === 'failed' ? (
          "Couldn't copy"
        ) : (
          'Copy email'
        )}
      </button>
      <span role="status" className="sr-only">
        {status === 'copied'
          ? 'Email address copied'
          : status === 'failed'
            ? "Couldn't copy email address"
            : ''}
      </span>
    </>
  )
}
