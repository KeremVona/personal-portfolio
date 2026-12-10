import { type RefObject, useEffect, useRef, useState } from 'react'
import type { Theme } from '../../theme/themeLogic'
import {
  PRISM_CLOCK_WRAP,
  PRISM_LOOK,
  clientToArt,
  computeArtMapping,
  computeOptics,
  computerBoxInFooter,
  createPrismState,
  isNearComputer,
  isPrismAtRest,
  keyboardBeamPoint,
  stepPrismState,
  type ArtMapping,
  type Point,
  type Rect,
} from './prismLogic'
import { createPrismRenderer, type PrismRenderer } from './prismRenderer'

export interface LivePrismProps {
  footerRef: RefObject<HTMLDivElement | null>
  theme: Theme
  onReady: () => void
  onFail: () => void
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

/**
 * Interactive WebGL1 prism overlay over the footer's hilltop computer.
 * Renders `<canvas>` directly inside `.sky-footer` (no isolating wrapper) so
 * Night mode's `mix-blend-screen` blends straight against `.sky-footer-art`.
 * Runs 0 animation frames when calm at rest.
 * See docs/superpowers/specs/2026-12-10-footer-prism-design.md.
 */
export default function LivePrism({
  footerRef,
  theme,
  onReady,
  onFail,
  running = true,
}: LivePrismProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const themeRef = useRef(theme)
  const runningRef = useRef(running)
  const [computerBox, setComputerBox] = useState<Rect | null>(null)
  const [holding, setHolding] = useState(false)

  const stateRef = useRef(createPrismState())
  const mappingRef = useRef<ArtMapping | null>(null)
  const pointerRef = useRef<Point>(createPrismState().pointer)
  const hoverTargetRef = useRef(false)
  const mouseHoldRef = useRef(false)
  const touchHoldRef = useRef(false)
  const keyHoldRef = useRef(false)
  const devHoldRef = useRef(false)
  const keyClockRef = useRef(0)
  const wakeRef = useRef<() => void>(() => {})

  useEffect(() => {
    themeRef.current = theme
    runningRef.current = running
    wakeRef.current()
  }, [theme, running])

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

    const anyHold = () =>
      mouseHoldRef.current ||
      touchHoldRef.current ||
      keyHoldRef.current ||
      devHoldRef.current

    const syncHoldingCursor = () => {
      setHolding(mouseHoldRef.current || touchHoldRef.current)
    }

    const measure = () => {
      const artEl = footerEl.querySelector<HTMLImageElement>('.sky-footer-art')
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
      if (stateRef.current.active > 0 || stateRef.current.hover > 0) {
        schedule()
      }
    }

    const tick = (now: number) => {
      frame = 0
      const dt = last === null ? 1 / 60 : (now - last) / 1000
      last = now
      time = (time + Math.max(0, Math.min(dt, 0.05))) % PRISM_CLOCK_WRAP

      if (keyHoldRef.current) {
        keyClockRef.current += Math.max(0, Math.min(dt, 0.05))
        pointerRef.current = keyboardBeamPoint(keyClockRef.current)
      }

      const target = {
        active: runningRef.current && anyHold(),
        hover: runningRef.current && hoverTargetRef.current,
        pointer: pointerRef.current,
      }
      const next = stepPrismState(stateRef.current, target, dt)
      stateRef.current = next

      const mapping = mappingRef.current
      if (mapping && (next.active > 0 || next.hover > 0)) {
        const optics = computeOptics(next.pointer, PRISM_LOOK.ior)
        renderer.draw({
          cssWidth: cssW,
          cssHeight: cssH,
          mapping,
          optics,
          pointer: next.pointer,
          active: next.active,
          hover: next.hover,
          time,
          night: themeRef.current === 'night',
        })
        frames++
      } else {
        renderer.clear()
      }

      if (!isPrismAtRest(next, target)) {
        schedule()
      } else {
        last = null
      }
    }

    const schedule = () => {
      const target = {
        active: runningRef.current && anyHold(),
        hover: runningRef.current && hoverTargetRef.current,
        pointer: pointerRef.current,
      }
      const needLoop =
        onScreen &&
        !document.hidden &&
        (target.active ||
          target.hover ||
          !isPrismAtRest(stateRef.current, target))

      if (needLoop && !frame) {
        frame = requestAnimationFrame(tick)
      } else if (!needLoop) {
        if (frame) cancelAnimationFrame(frame)
        frame = 0
        last = null
        if (
          !target.active &&
          !target.hover &&
          stateRef.current.active === 0 &&
          stateRef.current.hover === 0
        ) {
          renderer.clear()
        }
      }
    }
    wakeRef.current = schedule

    const toArtPoint = (clientX: number, clientY: number): Point | null => {
      const mapping = mappingRef.current
      if (!mapping) return null
      return clientToArt(
        { x: clientX, y: clientY },
        footerEl.getBoundingClientRect(),
        mapping,
      )
    }

    const onWindowMouseMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !mouseHoldRef.current) return
      const pt = toArtPoint(event.clientX, event.clientY)
      if (pt) {
        pointerRef.current = pt
        schedule()
      }
    }

    const stopMouseHold = () => {
      if (!mouseHoldRef.current) return
      mouseHoldRef.current = false
      detachWindowTracking()
      syncHoldingCursor()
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
      window.addEventListener('blur', stopMouseHold)
    }

    const detachWindowTracking = () => {
      if (!windowTracking) return
      windowTracking = false
      window.removeEventListener('pointermove', onWindowMouseMove)
      window.removeEventListener('pointerup', stopMouseHold)
      window.removeEventListener('pointercancel', stopMouseHold)
      window.removeEventListener('blur', stopMouseHold)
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
      pointerRef.current = pt
      mouseHoldRef.current = true
      attachWindowTracking()
      syncHoldingCursor()
      schedule()
    }

    const onFooterPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || mouseHoldRef.current) return
      if (!runningRef.current) return
      const pt = toArtPoint(event.clientX, event.clientY)
      if (!pt) return
      const near = isNearComputer(pt)
      hoverTargetRef.current = near
      if (near) pointerRef.current = pt
      if (near || stateRef.current.hover > 0) schedule()
    }

    const onFooterPointerLeave = () => {
      if (mouseHoldRef.current) return
      if (hoverTargetRef.current || stateRef.current.hover > 0) {
        hoverTargetRef.current = false
        schedule()
      }
    }

    const onVisibility = () => {
      if (document.hidden) {
        mouseHoldRef.current = false
        touchHoldRef.current = false
        keyHoldRef.current = false
        hoverTargetRef.current = false
        detachWindowTracking()
        syncHoldingCursor()
      }
      schedule()
    }

    const resizer = new ResizeObserver(measure)
    resizer.observe(footerEl)
    const artEl = footerEl.querySelector('.sky-footer-art')
    if (artEl) resizer.observe(artEl)

    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (!onScreen) {
        mouseHoldRef.current = false
        touchHoldRef.current = false
        keyHoldRef.current = false
        hoverTargetRef.current = false
        detachWindowTracking()
        syncHoldingCursor()
      }
      schedule()
    })
    watcher.observe(footerEl)

    footerEl.addEventListener('pointerdown', onFooterPointerDown)
    footerEl.addEventListener('pointermove', onFooterPointerMove, {
      passive: true,
    })
    footerEl.addEventListener('pointerleave', onFooterPointerLeave)
    footerEl.addEventListener('load', measure, true)
    window.addEventListener('resize', measure, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    if (import.meta.env.DEV) {
      window.__prism = {
        active: () => stateRef.current.active,
        hover: () => stateRef.current.hover,
        frames: () => frames,
        setHold: (on, artPoint) => {
          devHoldRef.current = on
          if (artPoint) pointerRef.current = artPoint
          schedule()
        },
      }
    }

    measure()
    onReady()

    return () => {
      if (frame) cancelAnimationFrame(frame)
      detachWindowTracking()
      resizer.disconnect()
      watcher.disconnect()
      footerEl.removeEventListener('pointerdown', onFooterPointerDown)
      footerEl.removeEventListener('pointermove', onFooterPointerMove)
      footerEl.removeEventListener('pointerleave', onFooterPointerLeave)
      footerEl.removeEventListener('load', measure, true)
      window.removeEventListener('resize', measure)
      document.removeEventListener('visibilitychange', onVisibility)
      renderer.destroy()
      wakeRef.current = () => {}
      if (import.meta.env.DEV) delete window.__prism
    }
  }, [footerRef, onReady, onFail])

  const updateTouchPointer = (clientX: number, clientY: number) => {
    const footerEl = footerRef.current
    const mapping = mappingRef.current
    if (!footerEl || !mapping) return
    pointerRef.current = clientToArt(
      { x: clientX, y: clientY },
      footerEl.getBoundingClientRect(),
      mapping,
    )
    wakeRef.current()
  }

  const endTouchHold = () => {
    if (!touchHoldRef.current) return
    touchHoldRef.current = false
    setHolding(mouseHoldRef.current)
    wakeRef.current()
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 block size-full transition-opacity duration-[400ms] ease-out print:hidden ${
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
          className={`absolute z-[2] touch-none rounded-[4%] bg-transparent p-0 print:hidden ${
            holding ? 'cursor-grabbing' : 'cursor-crosshair'
          }`}
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse' || !event.isPrimary) return
            event.currentTarget.setPointerCapture(event.pointerId)
            touchHoldRef.current = true
            setHolding(true)
            updateTouchPointer(event.clientX, event.clientY)
          }}
          onPointerMove={(event) => {
            if (event.pointerType === 'mouse' || !touchHoldRef.current) return
            updateTouchPointer(event.clientX, event.clientY)
          }}
          onPointerUp={endTouchHold}
          onPointerCancel={endTouchHold}
          onLostPointerCapture={endTouchHold}
          onKeyDown={(event) => {
            if (event.key !== ' ' && event.key !== 'Enter') return
            event.preventDefault()
            if (!keyHoldRef.current) {
              keyHoldRef.current = true
              keyClockRef.current = 0
              wakeRef.current()
            }
          }}
          onKeyUp={(event) => {
            if (event.key !== ' ' && event.key !== 'Enter') return
            keyHoldRef.current = false
            wakeRef.current()
          }}
          onBlur={() => {
            if (!keyHoldRef.current) return
            keyHoldRef.current = false
            wakeRef.current()
          }}
        />
      )}
    </>
  )
}
