# Footer Computer Prism Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Kerem's choice: Native). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish the footer computer prism with illuminated drifting dust motes, staggered CRT phosphor decay + strike pulse, sharper CRT bevel caustics + airier Day grass dispersion, and the deferred WebGL/edge-case cleanup.

**Architecture:** Extend `prismLogic.ts` with three physical envelopes (`beamActive`, `glowActive`, `strikePulse`), `NaN` `dt` guard, and a pure `nextPrismPhase` helper for live reduced-motion toggles. Upgrade `prismRenderer.ts` with two procedural mote layers, crisp CRT bevel refraction arcs, subtle scanline grain, airier Day grass blending, `pow(0, y)` guards, and leaner WebGL context options (`antialias: false, depth: false, stencil: false`). Harden `LivePrism.tsx` and `PrismLayer.tsx` for theme-swap `ResizeObserver` re-attachment, modified keyboard shortcut ignore, and immediate stop on live reduced-motion.

**Tech Stack:** WebGL1, React 19, TypeScript 7 (strict), Tailwind CSS v4, Vitest, Oxlint, Prettier.

**Spec:** `docs/superpowers/specs/2026-12-10-footer-prism-design.md` (§7)

## Global Constraints

- Zero new runtime dependencies; lazy chunk stays compact (~9 KB gzipped).
- Envelope rates verbatim: `beamActive` enter `15.0` / release `9.5`; `glowActive` enter `10.5` / release `3.2`; `strikePulse` triggers `1.0` when `target.active && state.beamActive < 0.18` (and not already pulsing from an active hold) and decays at `6.5`.
- Day tuning verbatim: `PRISM_LOOK.dayAlpha = 0.68`, `airyLift = 0.14`, lower grass attenuation `mix(0.58, 1.0, smoothstep(1440.0, 1120.0, p.y))`.
- Fragment uniform count remains `<= 16` vectors (5 `vec4` uniforms total).
- Full commit gate before every commit: `npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`.

## Review Focus

1. **Staggered phosphor decay & strike pulse edge cases:** Rapid press-release-press must re-trigger `strikePulse` only when waking from calm (`beamActive < 0.18`) and never get stuck above `0`; `isPrismSettled` must stay `false` until `beamActive === 0 && glowActive === 0 && strikePulse === 0`.
2. **501px crop boundary & theme-swap ResizeObserver:** Crossing `500px → 501px` maps wide `900px` art overflowing left/right cleanly; switching themes re-attaches `ResizeObserver` to the new `.sky-footer-art` `<img>` and un-observes the removed one.
3. **Modified OS shortcuts on focused computer button:** `Alt+Space`, `Cmd+Space`, and `Ctrl+Enter` must pass through untouched (no `preventDefault`, no prism trigger).
4. **Live reduced-motion rapid toggle:** Toggling `prefers-reduced-motion: reduce` ON then OFF within 400ms must recover from `'leaving'` back to `'shown'` cleanly (never stranded `'off'`), and toggling OFF without `IntersectionObserver` must stay `'off'`.
5. **WebGL viewport & driver safety:** Context drops unused MSAA/depth/stencil buffers, sizes viewport with `gl.drawingBufferWidth/Height`, and avoids `pow(0.0, y)` centerline artifacts.

---

### Task 1: Staggered envelopes, `NaN` dt guard, `501px` boundary & reduced-motion phase helper

**Files:**
- Modify: `src/sections/footer/prismLogic.ts`
- Test: `src/sections/footer/prismLogic.test.ts`

**Interfaces:**
- Produces:
  - `PrismState`: `{ beamActive: number; glowActive: number; strikePulse: number; hover: number; pointer: Point }`
  - `PrismPhase = 'waiting' | 'loading' | 'shown' | 'leaving' | 'off'`
  - `PRISM_LOOK.dayAlpha = 0.68`
  - `nextPrismPhase(phase: PrismPhase, reduce: boolean, canObserve: boolean, failed: boolean): PrismPhase`
  - Updated `stepPrismState`, `isPrismAtRest`, `isPrismSettled`, `resetPrismState`

- [ ] **Step 1: Write failing tests in `src/sections/footer/prismLogic.test.ts`**
  Cover: `501px` wide overflow boundary mapping; `NaN` `rawDt` leaves state unchanged; staggered release (`beamActive` drops well below `glowActive` ~220ms after release, `strikePulse` fires on wake from calm and decays to `0`, `isPrismSettled` waits for all three envelopes to hit `0`); `nextPrismPhase` transitions (ON during `'shown'` → `'leaving'`; OFF during `'leaving'` → `'shown'`; OFF during `'off'` → `'waiting'` only if `canObserve && !failed`).
- [ ] **Step 2: Run tests to verify RED**
  Run: `npx.cmd vitest run src/sections/footer/prismLogic.test.ts`
- [ ] **Step 3: Implement updates in `src/sections/footer/prismLogic.ts`**
- [ ] **Step 4: Run tests to verify GREEN and commit Task 1** (note: temporarily keep `LivePrism.tsx` / `prismRenderer.ts` building cleanly or combine Task 1+2 before full `tsc -b` commit if types change across `PrismState` — see Ruling if needed).

---

### Task 2: Upgraded WebGL1 shader renderer (motes, bevel caustics, airy Day, lean WebGL context)

**Files:**
- Modify: `src/sections/footer/prismRenderer.ts`
- Test: `src/sections/footer/prismRenderer.test.ts`

**Interfaces:**
- Consumes: `PRISM_LOOK`, `PrismOptics`, `ArtMapping`, `Point` from Task 1.
- Produces:
  - Updated `PrismFrame`: `{ cssWidth; cssHeight; mapping; optics; pointer; beamActive; glowActive; strikePulse; hover; time; night }`

- [ ] **Step 1: Write failing tests in `src/sections/footer/prismRenderer.test.ts`**
  Cover: `FRAGMENT` contains `moteLayer`, `sharpRim`, `grassSoft`, `pow(max(abs(v), 0.0001), 2.35)` (no unguarded `pow(abs(...), 2.0)`), `<= 16` uniforms; `createPrismRenderer` requests `{ alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true }` and sizes viewport via `drawingBufferWidth`/`drawingBufferHeight`.
- [ ] **Step 2: Run tests to verify RED**
- [ ] **Step 3: Implement upgraded `prismRenderer.ts`**
- [ ] **Step 4: Run `prismRenderer.test.ts` to verify GREEN.**

---

### Task 3: Harden `LivePrism.tsx` & `PrismLayer.tsx`, verify live in browser, update docs & review

**Files:**
- Modify: `src/sections/footer/LivePrism.tsx`
- Modify: `src/sections/footer/PrismLayer.tsx`
- Modify: `docs/PROGRESS.md`

- [ ] **Step 1: Update `LivePrism.tsx`**
  - Wire `beamActive`, `glowActive`, `strikePulse` into `renderer.draw(...)` and `window.__prism`.
  - Track `observedArt` in `measure()` so `ResizeObserver` un-observes the previous `<img>` and observes the new `.sky-footer-art` after theme swaps, and call `measure()` when `theme` changes.
  - Ignore modified shortcuts (`ctrlKey || metaKey || altKey`) on `<button data-prism-target>` `onKeyDown`.
  - Stop scheduling new animation frames immediately when `!runningRef.current` (matching `LivePond.tsx`), add `motion-reduce:transition-none` and `z-[1]` on `<canvas>`.
- [ ] **Step 2: Update `PrismLayer.tsx`**
  - Use `nextPrismPhase` for live `prefers-reduced-motion` transitions.
- [ ] **Step 3: Run full commit gate (`npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`) and commit cleanly.**
- [ ] **Step 4: Verify live in browser against `npm run preview`** (Night & Day press-and-hold screenshots confirming motes, bevel caustics, airy Day grass, `z-[1]` + `mix-blend-screen`, hover cue, and 0 console errors).
- [ ] **Step 5: Update `docs/PROGRESS.md`, commit, and run a fresh `code-reviewer` subagent over `main..feat/footer-prism-polish`.**
