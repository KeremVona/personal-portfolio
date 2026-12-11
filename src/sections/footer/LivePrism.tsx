import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import type { Theme } from '../../theme/themeLogic'
import {
  PRISM_CLOCK_WRAP,
  PRISM_LOOK,
  clientToArt,
  computeArtMapping,
  computeOptics,
  computerBoxInFooter,
  createPrismInteraction,
  createPrismState,
  endMouseHold,
  endTouchHold,
  handleMouseMove,
  isHoldingInteraction,
  isPrismSettled,
  keyboardBeamPoint,
  moveTouchHold,
  prismCursor,
  releaseAllInteractions,
  resetPrismState,
  startTouchHold,
  stepPrismState,
  type ArtMapping,
  type Point,
  type PrismCursor,
  type PrismState,
  type Rect,
} from './prismLogic'
import { createPrismRenderer, type PrismRenderer } from './prismRenderer'

export interface LivePrismProps {
  footerRef: RefObject<HTMLDivElement | null>
  theme: Theme
  onReady: () => void
  onFail: () => void
  onCursor?: (cursor: PrismCursor) => void
  /** False while tearing down (e.g. reduced-motion turned on live). */
  running?: boolean
}

declare global {
  interface Window {
    /** Development only: footer prism inspection handle for scripted checks. */
    __prism?: {
      active: () => number
      hover: () => number
      frames: () => number
      setHold: (on: boolean, artPoint?: Point) => void
    }
  }
}

const INTERACTIVE_OR_COPY =
  'a, button:not([data-prism-target]), p, h1, h2, h3, ul'

function sameBox(a: Rect | null, b: Rect | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return (
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  )
}

function insideRect(clientX: number, clientY: number, rect: Rect): boolean {
  return (
    clientX >= rect.left &&
    clientX <= rect.left + rect.width &&
    clientY >= rect.top &&
    clientY <= rect.top + rect.height
  )
}

function hasVisibleLight(state: PrismState): boolean {
  return state.beamActive > 0 || state.glowActive > 0 || state.hover > 0
}

/**
 * Interactive WebGL1 prism overlay over the footer's hilltop computer.
 * Renders `<canvas>` directly inside `.sky-footer` (no isolating wrapper) so
 * Night mode's `mix-blend-screen` blends straight against `.sky-footer-art`.
 * Sleeps at 0 animation frames both at rest and once stationary hover settles.
 * See docs/superpowers/specs/2026-12-10-footer-prism-design.md.
 */
export default function LivePrism({
  footerRef,
  theme,
  onReady,
  onFail,
  onCursor,
  running = true,
}: LivePrismProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const themeRef = useRef(theme)
  const runningRef = useRef(running)
  const onCursorRef = useRef(onCursor)
  const lastCursorRef = useRef<PrismCursor>('')
  const [computerBox, setComputerBox] = useState<Rect | null>(null)

  const stateRef = useRef(createPrismState())
  const interactionRef = useRef(createPrismInteraction())
  const mappingRef = useRef<ArtMapping | null>(null)
  const devHoldRef = useRef(false)
  const keyClockRef = useRef(0)
  const wakeRef = useRef<(forceDraw?: boolean) => void>(() => {})
  const clearRef = useRef<() => void>(() => {})

  useLayoutEffect(() => {
    themeRef.current = theme
    runningRef.current = running
    onCursorRef.current = onCursor
    if (!running) {
      clearRef.current()
      return
    }
    wakeRef.current(true)
  }, [theme, running, onCursor])

  useEffect(() => {
    const footerEl = footerRef.current
    const canvas = canvasRef.current
    if (!footerEl || !canvas) return

    const renderer: PrismRenderer | null = createPrismRenderer(canvas, onFail)
    if (!renderer) {
      onFail()
      return
    }

    let frame = 0
    let last: number | null = null
    let time = 0
    let onScreen = true
    let frames = 0
    let cssW = footerEl.clientWidth
    let cssH = footerEl.clientHeight
    let windowTracking = false
    let observedArt: Element | null = null

    const syncCursor = () => {
      const next: PrismCursor = runningRef.current
        ? prismCursor(interactionRef.current)
        : ''
      if (next !== lastCursorRef.current) {
        lastCursorRef.current = next
        onCursorRef.current?.(next)
      }
    }

    const currentTarget = () => {
      const inter = interactionRef.current
      return {
        active:
          runningRef.current &&
          (isHoldingInteraction(inter) || devHoldRef.current),
        hover: runningRef.current && inter.hover,
        pointer: inter.pointer,
      }
    }

    const drawCurrent = () => {
      const mapping = mappingRef.current
      const state = stateRef.current
      if (mapping && hasVisibleLight(state)) {
        const optics = computeOptics(state.pointer, PRISM_LOOK.ior)
        renderer.draw({
          cssWidth: cssW,
          cssHeight: cssH,
          mapping,
          optics,
          pointer: state.pointer,
          beamActive: state.beamActive,
          glowActive: state.glowActive,
          strikePulse: state.strikePulse,
          hover: state.hover,
          time,
          night: themeRef.current === 'night',
        })
        frames++
      } else {
        renderer.clear()
      }
    }

    const resizer = new ResizeObserver(() => measure())
    resizer.observe(footerEl)

    const measure = () => {
      const artEl = footerEl.querySelector<HTMLImageElement>('.sky-footer-art')
      if (artEl !== observedArt) {
        if (observedArt) resizer.unobserve(observedArt)
        observedArt = artEl
        if (artEl) resizer.observe(artEl)
      }
      const fRect = footerEl.getBoundingClientRect()
      cssW = fRect.width
      cssH = fRect.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      renderer.resize(cssW, cssH, dpr)
      if (!artEl) return
      const nextMap = computeArtMapping(fRect, artEl.getBoundingClientRect())
      mappingRef.current = nextMap
      const nextBox = nextMap ? computerBoxInFooter(nextMap) : null
      setComputerBox((prev) => (sameBox(prev, nextBox) ? prev : nextBox))
      if (hasVisibleLight(stateRef.current)) {
        drawCurrent()
      }
    }

    const mutations = new MutationObserver(() => {
      if (footerEl.querySelector('.sky-footer-art') !== observedArt) measure()
    })
    mutations.observe(footerEl, { childList: true, subtree: true })

    const tick = (now: number) => {
      frame = 0
      if (!runningRef.current) return
      const dt = last === null ? 1 / 60 : (now - last) / 1000
      last = now
      time = (time + Math.max(0, Math.min(dt, 0.05))) % PRISM_CLOCK_WRAP

      if (interactionRef.current.keyHold) {
        keyClockRef.current += Math.max(0, Math.min(dt, 0.05))
        interactionRef.current = {
          ...interactionRef.current,
          pointer: keyboardBeamPoint(keyClockRef.current),
        }
      }

      const target = currentTarget()
      stateRef.current = stepPrismState(stateRef.current, target, dt)
      drawCurrent()

      if (!isPrismSettled(stateRef.current, target)) {
        schedule()
      } else {
        last = null
      }
    }

    const schedule = (forceDraw = false) => {
      syncCursor()
      const target = currentTarget()
      const settled = isPrismSettled(stateRef.current, target)
      const needLoop =
        onScreen && !document.hidden && runningRef.current && !settled

      if (needLoop && !frame) {
        frame = requestAnimationFrame(tick)
      } else if (!needLoop) {
        if (frame) cancelAnimationFrame(frame)
        frame = 0
        last = null
        if (!hasVisibleLight(stateRef.current)) {
          renderer.clear()
        } else if (
          forceDraw &&
          onScreen &&
          !document.hidden &&
          runningRef.current
        ) {
          drawCurrent()
        }
      }
    }
    wakeRef.current = schedule

    const toArtPoint = (
      clientX: number,
      clientY: number,
      requireInside = false,
    ): Point | null => {
      const mapping = mappingRef.current
      if (!mapping) return null
      const fRect = footerEl.getBoundingClientRect()
      if (requireInside && !insideRect(clientX, clientY, fRect)) return null
      return clientToArt({ x: clientX, y: clientY }, fRect, mapping)
    }

    const onWindowMouseMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !interactionRef.current.mouseHold)
        return
      const pt =
        (event.buttons & 1) === 0
          ? toArtPoint(event.clientX, event.clientY, true)
          : toArtPoint(event.clientX, event.clientY)
      const next = handleMouseMove(interactionRef.current, event.buttons, pt)
      interactionRef.current = next
      if (!next.mouseHold) detachWindowTracking()
      schedule()
    }

    const stopMouseHold = (event?: Event) => {
      if (!interactionRef.current.mouseHold) return
      const releasePt =
        event instanceof PointerEvent && event.type === 'pointerup'
          ? toArtPoint(event.clientX, event.clientY, true)
          : null
      interactionRef.current = endMouseHold(interactionRef.current, releasePt)
      detachWindowTracking()
      schedule()
    }

    const attachWindowTracking = () => {
      if (windowTracking) return
      windowTracking = true
      window.addEventListener('pointermove', onWindowMouseMove, {
        passive: true,
      })
      window.addEventListener('pointerup', stopMouseHold)
      window.addEventListener('pointercancel', stopMouseHold)
      window.addEventListener('contextmenu', stopMouseHold)
    }

    const detachWindowTracking = () => {
      if (!windowTracking) return
      windowTracking = false
      window.removeEventListener('pointermove', onWindowMouseMove)
      window.removeEventListener('pointerup', stopMouseHold)
      window.removeEventListener('pointercancel', stopMouseHold)
      window.removeEventListener('contextmenu', stopMouseHold)
    }

    const clearAndSleep = () => {
      interactionRef.current = releaseAllInteractions(interactionRef.current)
      stateRef.current = resetPrismState(stateRef.current)
      detachWindowTracking()
      syncCursor()
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      last = null
      renderer.clear()
    }
    clearRef.current = clearAndSleep

    const onWindowBlur = () => {
      if (
        !isHoldingInteraction(interactionRef.current) &&
        !interactionRef.current.hover
      ) {
        return
      }
      interactionRef.current = releaseAllInteractions(interactionRef.current)
      detachWindowTracking()
      schedule()
    }

    const onFooterPointerDown = (event: PointerEvent) => {
      if (
        event.pointerType !== 'mouse' ||
        event.button !== 0 ||
        !event.isPrimary
      )
        return
      if (!runningRef.current) return
      if (
        event.target instanceof Element &&
        event.target.closest(INTERACTIVE_OR_COPY)
      ) {
        return
      }
      measure()
      const pt = toArtPoint(event.clientX, event.clientY)
      if (!pt) return
      event.preventDefault()
      interactionRef.current = {
        ...interactionRef.current,
        mouseHold: true,
        pointer: pt,
      }
      attachWindowTracking()
      schedule()
    }

    const onFooterPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || interactionRef.current.mouseHold)
        return
      if (!runningRef.current) return
      const pt = toArtPoint(event.clientX, event.clientY, true)
      const next = handleMouseMove(interactionRef.current, event.buttons, pt)
      interactionRef.current = next
      if (next.hover || stateRef.current.hover > 0) schedule()
      else syncCursor()
    }

    const onFooterPointerLeave = () => {
      if (interactionRef.current.mouseHold) return
      if (interactionRef.current.hover || stateRef.current.hover > 0) {
        interactionRef.current = { ...interactionRef.current, hover: false }
        schedule()
      }
    }

    const onVisibility = () => {
      if (document.hidden) clearAndSleep()
      else schedule()
    }

    const watcher = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1]
      if (!entry) return
      onScreen = entry.isIntersecting
      if (!onScreen) clearAndSleep()
      else schedule()
    })
    watcher.observe(footerEl)

    footerEl.addEventListener('pointerdown', onFooterPointerDown)
    footerEl.addEventListener('pointermove', onFooterPointerMove, {
      passive: true,
    })
    footerEl.addEventListener('pointerleave', onFooterPointerLeave)
    footerEl.addEventListener('load', measure, true)
    window.addEventListener('resize', measure, { passive: true })
    window.addEventListener('blur', onWindowBlur)
    document.addEventListener('visibilitychange', onVisibility)

    if (import.meta.env.DEV) {
      window.__prism = {
        active: () =>
          Math.max(stateRef.current.beamActive, stateRef.current.glowActive),
        hover: () => stateRef.current.hover,
        frames: () => frames,
        setHold: (on, artPoint) => {
          devHoldRef.current = on
          if (artPoint) {
            interactionRef.current = {
              ...interactionRef.current,
              pointer: artPoint,
            }
          }
          schedule()
        },
      }
    }

    measure()
    onReady()

    return () => {
      if (frame) cancelAnimationFrame(frame)
      detachWindowTracking()
      mutations.disconnect()
      resizer.disconnect()
      watcher.disconnect()
      footerEl.removeEventListener('pointerdown', onFooterPointerDown)
      footerEl.removeEventListener('pointermove', onFooterPointerMove)
      footerEl.removeEventListener('pointerleave', onFooterPointerLeave)
      footerEl.removeEventListener('load', measure, true)
      window.removeEventListener('resize', measure)
      window.removeEventListener('blur', onWindowBlur)
      document.removeEventListener('visibilitychange', onVisibility)
      renderer.destroy()
      wakeRef.current = () => {}
      clearRef.current = () => {}
      if (lastCursorRef.current !== '') {
        lastCursorRef.current = ''
        onCursorRef.current?.('')
      }
      if (import.meta.env.DEV) delete window.__prism
    }
  }, [footerRef, onReady, onFail])

  const readTouchArt = (clientX: number, clientY: number): Point | null => {
    const footerEl = footerRef.current
    const mapping = mappingRef.current
    if (!footerEl || !mapping) return null
    return clientToArt(
      { x: clientX, y: clientY },
      footerEl.getBoundingClientRect(),
      mapping,
    )
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[1] block size-full transition-opacity duration-[400ms] ease-out motion-reduce:transition-none print:hidden ${
          theme === 'night' ? 'mix-blend-screen' : 'mix-blend-normal'
        } ${running ? 'opacity-100' : 'opacity-0'}`}
      />
      {computerBox && running && (
        <button
          type="button"
          data-prism-target=""
          aria-label="Hold to shine light through the hilltop computer"
          style={{
            left: `${computerBox.left}px`,
            top: `${computerBox.top}px`,
            width: `${computerBox.width}px`,
            height: `${computerBox.height}px`,
          }}
          className="absolute z-[2] cursor-[inherit] touch-none rounded-[4%] bg-transparent p-0 select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] print:hidden"
          onContextMenu={(event) => {
            if (interactionRef.current.touchPointerId !== null) {
              event.preventDefault()
            }
          }}
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse') return
            const pt = readTouchArt(event.clientX, event.clientY)
            if (!pt) return
            const next = startTouchHold(
              interactionRef.current,
              event.pointerId,
              event.isPrimary,
              pt,
            )
            if (next === interactionRef.current) return
            interactionRef.current = next
            try {
              event.currentTarget.setPointerCapture(event.pointerId)
            } catch {
              // Synthetic or already-cancelled pointers may reject capture.
            }
            wakeRef.current()
          }}
          onPointerMove={(event) => {
            if (event.pointerType === 'mouse') return
            const pt = readTouchArt(event.clientX, event.clientY)
            if (!pt) return
            const next = moveTouchHold(
              interactionRef.current,
              event.pointerId,
              pt,
            )
            if (next === interactionRef.current) return
            interactionRef.current = next
            wakeRef.current()
          }}
          onPointerUp={(event) => {
            if (event.pointerType === 'mouse') return
            const next = endTouchHold(interactionRef.current, event.pointerId)
            if (next === interactionRef.current) return
            interactionRef.current = next
            wakeRef.current()
          }}
          onPointerCancel={(event) => {
            if (event.pointerType === 'mouse') return
            const next = endTouchHold(interactionRef.current, event.pointerId)
            if (next === interactionRef.current) return
            interactionRef.current = next
            wakeRef.current()
          }}
          onLostPointerCapture={(event) => {
            if (event.pointerType === 'mouse') return
            const next = endTouchHold(interactionRef.current, event.pointerId)
            if (next === interactionRef.current) return
            interactionRef.current = next
            wakeRef.current()
          }}
          onKeyDown={(event) => {
            if (event.ctrlKey || event.metaKey || event.altKey) return
            if (event.key !== ' ' && event.key !== 'Enter') return
            event.preventDefault()
            if (!interactionRef.current.keyHold) {
              interactionRef.current = {
                ...interactionRef.current,
                keyHold: true,
              }
              keyClockRef.current = 0
              wakeRef.current()
            }
          }}
          onKeyUp={(event) => {
            if (event.key !== ' ' && event.key !== 'Enter') return
            if (!interactionRef.current.keyHold) return
            interactionRef.current = {
              ...interactionRef.current,
              keyHold: false,
            }
            wakeRef.current()
          }}
          onBlur={() => {
            if (!interactionRef.current.keyHold) return
            interactionRef.current = {
              ...interactionRef.current,
              keyHold: false,
            }
            wakeRef.current()
          }}
        />
      )}
    </>
  )
}
