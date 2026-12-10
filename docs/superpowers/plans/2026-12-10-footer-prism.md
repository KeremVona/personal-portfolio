# Footer Computer Prism Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Kerem's choice: Native). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an interactive, press-and-hold optical prism effect (Option B · Warm CRT Prism) over the footer's hilltop computer using a lazy-loaded, zero-dependency WebGL1 shader that stays completely calm at rest.

**Architecture:** Pure geometry, Snell-style refraction, art-to-DOM coordinate mapping (for both `2730×1536` wide art and `1536×1536` phone centre crop), and exponential smoothing live in `prismLogic.ts` (unit-tested with Vitest). `prismRenderer.ts` draws the beam, impact flare, drifting bokeh, CRT internal caustics, and `spectral_zucconi6` iridescent rainbow fan in one WebGL1 pass. `PrismLayer.tsx` lazy-loads `LivePrism.tsx` when the footer nears the viewport, keeping the `requestAnimationFrame` loop asleep at rest and degrading cleanly on reduced motion or WebGL failure.

**Tech Stack:** WebGL1, React 19, TypeScript 7 (strict), Tailwind CSS v4, Vitest, Oxlint, Prettier.

**Spec:** `docs/superpowers/specs/2026-12-10-footer-prism-design.md`

## Global Constraints

- Zero new npm dependencies; lazy-loaded only after window `load` when near the footer (`rootMargin: '600px'`).
- Option B (Warm CRT Prism) constants verbatim: `beamCore: 5.5`, `beamHalo: 56`, `beamIntensity: 0.92`, `flareSize: 1.25`, `bokehStrength: 0.55`, `crtCaustic: 0.95`, `crtBloom: 0.58`, `fanBaseW: 52`, `fanSpread: 0.30`, `fanDecay: 1180`, `fanIntensity: 0.96`, `iridStrength: 0.36`, `ior: 1.40`, `dayAlpha: 0.76`.
- Art space: `2730×1536`, phone square crop left offset `597` (`(2730 - 1536) / 2`), casing `{ cx: 1366, cy: 945, hx: 216, hy: 245, r: 24 }`, CRT `{ cx: 1366, cy: 890, hx: 165, hy: 134, r: 22 }`.
- Night uses `mix-blend-mode: screen`; Day uses `mix-blend-mode: normal` with standard premultiplied RGBA output.
- Shader clock wraps every `3600` seconds; DPR capped at `2`; calm at rest runs 0 animation frames.
- Footer art files, contact copy/links, and `.sky-footer` layout geometry stay unchanged.
- Commit gate before every commit: `npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`. Commits stay local.

## Review Focus

1. **Phone-crop boundary & resize alignment:** Crossing `500px` width switches `.sky-footer-art` between the `2730×1536` wide image and the `1536×1536` square crop (`offsetX = 597`); both pointer mapping and the computer button rect must stay pixel-aligned on resize.
2. **Pointer at exact CRT centre:** Pressing directly on `(1366, 890)` (common on phones) must fall back to a deterministic incoming angle and never emit `NaN` directions or exit points.
3. **Zero-sized / unlaid-out rects:** Before `.sky-footer-art` lays out (`width === 0` or `height === 0`), mapping must return `null` instead of `Infinity`/`NaN`.
4. **Clean release & sleep at rest:** Releasing outside the window, `blur`, or `pointercancel` must end the hold, fade `active` to exact `0`, clear the canvas, and stop the `rAF` loop (0 frames at rest).
5. **Non-interference & degradation:** Clicking/selecting contact links/text or scrolling over sky/grass on phones must never be blocked; WebGL failure, `webglcontextlost`, or live `prefers-reduced-motion: reduce` must leave the calm static footer with zero errors.

---

### Task 1: Pure optics, art mapping & animation state

**Files:**
- Create: `src/sections/footer/prismLogic.ts`
- Test: `src/sections/footer/prismLogic.test.ts`

**Interfaces:**
- Produces:
  - Constants: `ART_SIZE`, `PHONE_CROP_X`, `CASING`, `CRT`, `PRISM_LOOK`, `PRISM_CLOCK_WRAP = 3600`
  - Types: `Point`, `Rect`, `Box`, `ArtMapping`, `PrismOptics`, `PrismState`, `PrismTarget`
  - `computeArtMapping(footerRect: Rect, artRect: Rect): ArtMapping | null`
  - `clientToArt(client: Point, footerRect: Rect, mapping: ArtMapping): Point`
  - `computerBoxInFooter(mapping: ArtMapping): Rect`
  - `sdRoundedBox(px: number, py: number, box: Box): number`
  - `isNearComputer(artPoint: Point, margin?: number): boolean`
  - `computeOptics(pointer: Point, ior?: number): PrismOptics` (`{ entry: Point; exit: Point; dirIn: Point; dirOut: Point }`)
  - `createPrismState(): PrismState`
  - `stepPrismState(state: PrismState, target: PrismTarget, dt: number): PrismState`
  - `isPrismAtRest(state: PrismState, target: PrismTarget): boolean`
  - `keyboardBeamPoint(time: number): Point`

- [ ] **Step 1: Write failing unit tests in `src/sections/footer/prismLogic.test.ts`**
  Cover:
  - `computeArtMapping`: returns `null` when either rect has `width <= 0` or `height <= 0` (Review Focus 3); wide `1440×810` art fills `0..2730` horizontally with `scaleX = 2730/1440`; tall footer (`footerRect.top < artRect.top`) yields negative `originY` so `y = artRect.top - footerRect.top` maps to `artY = 0`; phone square crop (`506×506` centred inside `390×800` footer) maps viewport centre `x = 195` to `artX ≈ 1365` (`PHONE_CROP_X + 768`) (Review Focus 1).
  - `computerBoxInFooter`: maps `CASING` back into positive footer coordinates centred horizontally for both wide and phone mappings.
  - `isNearComputer`: true inside CRT/casing and within default margin (`45`), false in upper sky (`(1366, 200)`).
  - `computeOptics`: for left-side pointer `(500, 890)`, `entry.x` lies on the left casing edge (`~1150`), `exit.x` lies on the right casing edge (`~1582`), `dirIn`/`dirOut` are unit vectors, and `dirOut` bends slightly downward (`dirOut.y > dirIn.y`); for right-side, top, and bottom pointers, `entry`/`exit` lie on the casing boundary (`|sdRoundedBox| < 2`); for exact centre `(1366, 890)` (Review Focus 2), returns finite unit vectors and valid boundary points with no `NaN`.
  - `stepPrismState` & `isPrismAtRest`: holding (`active: true`) approaches `1` rapidly (`> 0.7` within `0.15s`) and snaps pointer immediately when waking from `< 0.05`; releasing (`active: false`) decays smoothly (`~0.17` at `0.34s`) and reaches exact `0` with `isPrismAtRest === true` within `1.6s` (Review Focus 4); huge/negative `dt` is clamped cleanly.
  - `keyboardBeamPoint`: returns finite points outside the computer casing that vary smoothly over `time`.

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run src/sections/footer/prismLogic.test.ts`
  Expected: FAIL (`prismLogic` module not found).

- [ ] **Step 3: Implement `src/sections/footer/prismLogic.ts`**
  Implement all exported types, constants (exact Option B values in `PRISM_LOOK`), SDF/march/Snell optics (`computeOptics`), art mapping (`isPhoneCrop = artRect.width / artRect.height < 1.25`), and exponential smoothing (`rateAct = target.active ? 11 : 5.2`, `rateHover = 8.5`, `ratePtr = 18`, settle epsilon `0.002`, `dt` clamped to `[0, 0.05]`).

- [ ] **Step 4: Run tests to verify pass**
  Run: `npx vitest run src/sections/footer/prismLogic.test.ts`
  Expected: PASS (all tests green).

- [ ] **Step 5: Commit Task 1**
  Run commit gate (`npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`) and commit `src/sections/footer/prismLogic.ts` and `src/sections/footer/prismLogic.test.ts` (plus approved spec & plan docs in an initial docs commit or cleanly separated — commit spec + plan first as `docs: add footer computer prism design spec and plan`, then Task 1 as `feat: add footer prism optics and coordinate mapping logic`).

---

### Task 2: WebGL1 shader renderer

**Files:**
- Create: `src/sections/footer/prismRenderer.ts`
- Test: `src/sections/footer/prismRenderer.test.ts`

**Interfaces:**
- Consumes: `ArtMapping`, `CASING`, `CRT`, `Point`, `PRISM_LOOK`, `PrismOptics` from Task 1.
- Produces:
  - `VERTEX: string`, `FRAGMENT: string`
  - `PrismFrame`: `{ cssWidth: number; cssHeight: number; mapping: ArtMapping; optics: PrismOptics; pointer: Point; active: number; hover: number; time: number; night: boolean }`
  - `PrismRenderer`: `{ resize(cssWidth: number, cssHeight: number, dpr: number): void; clear(): void; draw(frame: PrismFrame): void; destroy(): void }`
  - `createPrismRenderer(canvas: HTMLCanvasElement, onLost: () => void): PrismRenderer | null`

- [ ] **Step 1: Write failing tests in `src/sections/footer/prismRenderer.test.ts`**
  Cover:
  - `FRAGMENT` includes `#ifdef GL_FRAGMENT_PRECISION_HIGH`, `spectral_zucconi6`, `u_artMap`, and `CASING`/`CRT` geometry matching `prismLogic.ts`.
  - `createPrismRenderer` returns `null` cleanly when `canvas.getContext('webgl', ...)` returns `null` (Review Focus 5).

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run src/sections/footer/prismRenderer.test.ts`
  Expected: FAIL (`prismRenderer` module not found).

- [ ] **Step 3: Implement `src/sections/footer/prismRenderer.ts`**
  - Compile WebGL1 full-screen triangle-strip quad with `alpha: true, antialias: true, premultipliedAlpha: true`.
  - Cache all uniform locations once at creation (`Map<string, WebGLUniformLocation | null>`).
  - Map canvas pixel coordinates to `2730×1536` art pixels via `u_artMap = vec4(mapping.originX, mapping.originY, mapping.scaleX * cssWidth, mapping.scaleY * cssHeight)`.
  - Implement Option B's fragment shader: CRT hover glass sheen, atmospheric incident white beam masked outside casing, impact lens flare + anamorphic streak + 4 drifting bokeh discs, internal CRT chromatic caustics + screen bloom, and `spectral_zucconi6` rainbow fan with thin-film iridescent shimmer, top-copy gentle attenuation, and distinct Night (screen) / Day (saturated alpha) premultiplied RGBA output.
  - Wire `webglcontextlost` listener calling `event.preventDefault(); onLost()`, skip draw while `gl.isContextLost()`, and clean up buffer/shaders/program/listener in `destroy()`.

- [ ] **Step 4: Run tests to verify pass**
  Run: `npx vitest run src/sections/footer/prismRenderer.test.ts`
  Expected: PASS.

- [ ] **Step 5: Run gate and commit Task 2**
  Run full gate; commit `src/sections/footer/prismRenderer.ts` and `src/sections/footer/prismRenderer.test.ts`.

---

### Task 3: Lazy prism layer, live interactions & Footer wiring

**Files:**
- Create: `src/sections/footer/LivePrism.tsx`
- Create: `src/sections/footer/PrismLayer.tsx`
- Modify: `src/sections/Footer.tsx`
- Modify: `src/index.css` (only if needed; prefer Tailwind `print:hidden` and existing utilities)

**Interfaces:**
- Consumes: `prismLogic.ts` (Task 1), `prismRenderer.ts` (Task 2), `Theme` from `src/theme/themeLogic.ts`.
- Produces:
  - `LivePrismProps`: `{ footerRef: RefObject<HTMLDivElement | null>; theme: Theme; onReady: () => void; onFail: () => void; running?: boolean }` (default export in `LivePrism.tsx`)
  - `PrismLayer`: `({ footerRef, theme }: { footerRef: RefObject<HTMLDivElement | null>; theme: Theme }) => JSX.Element | null`

- [ ] **Step 1: Implement `src/sections/footer/LivePrism.tsx`**
  - Mount `<canvas aria-hidden="true">` (`pointer-events-none absolute inset-0 z-[1] block size-full print:hidden`, switching `mix-blend-screen` in night vs `mix-blend-normal` in day).
  - Mount a focusable computer `<button type="button" data-prism-target aria-label="Hold to shine light through the hilltop computer">` positioned via `computerBoxInFooter(mapping)` (`absolute top-0 left-0 z-[2] touch-none cursor-crosshair rounded-[4%] bg-transparent p-0 print:hidden`, zero visual fill, crisp cream `:focus-visible` ring).
  - Measure `.sky-footer` and `.sky-footer-art` via `ResizeObserver` + `window` `resize` + image load events (querying the visible `.sky-footer-art` inside `footerRef.current`). Re-measure when `theme` changes.
  - Mouse events on `footerEl`:
    - `pointermove` (`mouse`): if holding, update pointer target; else check `isNearComputer`, toggle `footerEl.style.cursor = near ? 'crosshair' : ''` and `hoverTarget`.
    - `pointerdown` (`mouse`, primary button `0`): ignore if `e.target.closest('a, button:not([data-prism-target]), p, h2, ul')` so contact links, copy button, and text selection remain completely untouched (Review Focus 5); otherwise `e.preventDefault()`, capture pointer on `footerEl` (or track on `window`), set mouse hold active, wake `rAF`.
    - `pointerup` / `pointercancel` / `window` `blur`: release hold, clear cursor when outside, wake `rAF` for fade-out (Review Focus 4).
  - Touch/pen events on the computer `<button>` ONLY (`pointerdown` sets pointer capture on the button, starts hold + tracks `pointermove` until `pointerup`/`pointercancel`) so sky and grass keep native phone vertical scroll (Review Focus 5).
  - Keyboard events on the computer `<button>`: `onKeyDown` for `' '` / `'Enter'` (`e.preventDefault()`, starts keyboard hold sweep via `keyboardBeamPoint`), `onKeyUp` / `onBlur` ends hold.
  - `rAF` scheduling: only ticks when `onScreen && !document.hidden && running && (anyHold || hoverTarget > 0 || !isPrismAtRest)`. When settled at rest, calls `renderer.clear()` and cancels `rAF` (0 frames/s at rest). Wraps `time % PRISM_CLOCK_WRAP`.
  - Dev-only `window.__prism` handle (`{ active, hover, frames, setHold }`) cleaned up on unmount.

- [ ] **Step 2: Implement `src/sections/footer/PrismLayer.tsx`**
  - Mirror `PondLayer.tsx`: lazy-load `LivePrism` with `NoPrism` catch fallback, start `IntersectionObserver` (`rootMargin: '600px'`) only after `window` `load`, skip entirely when `prefers-reduced-motion: reduce`, listen live to reduced-motion media-query changes to fade out (`400ms`) and unmount, and fall back silently on `onFail`.

- [ ] **Step 3: Wire `PrismLayer` into `src/sections/Footer.tsx`**
  - Add `skyRef = useRef<HTMLDivElement>(null)` to `<div ref={skyRef} className="sky-footer">`.
  - Render `<PrismLayer footerRef={skyRef} theme={theme} />` inside `.sky-footer` alongside `<ThemedLayers>` (below `<Section className="relative z-10">` in stacking order so contact controls stay on top).

- [ ] **Step 4: Run full gate and commit Task 3**
  Run: `npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`
  Verify `dist/assets/` emits a small separate lazy chunk for `LivePrism` (~6–10 KB gzipped) and zero new vendor dependencies.
  Commit `LivePrism.tsx`, `PrismLayer.tsx`, and `Footer.tsx`.

---

### Task 4: Browser verification, docs update & fresh review

**Files:**
- Modify: `docs/PROGRESS.md` (add Footer prism notes)
- Modify: `CLAUDE.md` (mention footer prism in the footer/where-things-live line)

- [ ] **Step 1: Verify in real browser against `npm run preview`**
  Check via headless Chrome / live browser at desktop (`1440×900`) and phone (`390×844`) in both Day and Night themes:
  - Calm at rest: 0 animation frames ticking, zero visible beam, zero console errors.
  - Hover over computer: subtle CRT sheen + `crosshair` cursor.
  - Press, hold, and drag in sky/grass (desktop) and on computer (phone): beam meets computer edge, CRT lights up, rainbow fans cleanly across sky in both Day & Night; releasing fades smoothly back to calm and stops the loop.
  - Contact email link, Copy button, and social links remain clickable and unobscured; sky/grass touch drag on phone still scrolls.
  - Keyboard Tab to computer button shows crisp cream focus ring; holding Space/Enter sweeps the beam; `prefers-reduced-motion: reduce` disables the prism cleanly.
  - Verify initial above-the-fold page load does NOT fetch the lazy `LivePrism` chunk until scrolling near the footer.

- [ ] **Step 2: Update `docs/PROGRESS.md` and `CLAUDE.md`**
  Add concise footer prism notes (matching About pond / Side rail style) and update the `src/sections/footer/` line in `CLAUDE.md`.

- [ ] **Step 3: Run full commit gate and commit Task 4**
  Run: `npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`
  Commit docs update.

- [ ] **Step 4: Fresh code review over `main..feat/footer-prism`**
  Invoke `code-reviewer` subagent (per repo workflow) to audit the full branch diff against the spec, Review Focus, accessibility, performance, and conventions. Fix any Critical/Important findings with a failing test first, re-run the full gate, and report results (do not merge or push without Kerem's say-so).
