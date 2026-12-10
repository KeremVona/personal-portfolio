# Footer Computer Prism: Design

**Date:** 2026-12-10
**Status:** Approved by Kerem on 2026-12-10 after testing the interactive WebGL mockup (`.superpowers/brainstorm/prism-1796928312/content/prism-styles.html`, Option B).
**Extends:** `2026-11-22-footer-sky-design.md` and `2026-11-25-night-mode-design.md` §5. Footer copy, links, layout geometry (`.sky-footer`), and art assets stay unchanged.

---

## 1. Intent & Why

Give the hilltop retro computer in the footer an interactive prism moment inspired by ObsidianUI's `v-prism` — without disturbing the peaceful closing scene. At rest the hilltop stays completely still and calm; when a visitor presses and holds, a soft shaft of light enters the computer, wakes up the CRT screen with internal chromatic glow, and fans a dreamy iridescent rainbow across the sky. It pairs with the hero's shy cloud and the About koi pond as a quiet, craft-forward detail that rewards curiosity.

## 2. Goals, Non-Goals, Anti-Goals

**Goals**
- **Calm at rest:** no beam, no glow, and zero running animation frames until the visitor hovers near the computer or presses and holds.
- **Subtle discovery cue:** hovering a mouse over or just around the computer shifts the cursor to `crosshair` and glides a faint glass sheen across the CRT screen toward the cursor.
- **Press, hold, and drag:**
  - **Mouse / trackpad:** pressing and holding anywhere in the footer sky or grass (outside the contact links, email pill, and copy button) aims a soft white light shaft from the pointer into the computer, flares on impact, lights up internal CRT caustics, and refracts a wide shimmering rainbow fan out the opposite side as you drag.
  - **Touchscreens / phones:** pressing and holding directly on the computer activates the prism and tracks dragging while held, leaving the sky and grass completely free for normal vertical page scrolling.
  - **Release:** smoothly fades the beam and spectrum back to calm (~340ms) and puts the animation loop back to sleep.
- **Day and night:** vivid screen-blended glow over the starry Milky Way at night; balanced, saturated alpha-blended dispersion over the sunlit blue day sky so colours never wash out.
- **Keyboard & reduced motion:** a keyboard-focusable target on the computer lets Space or Enter (held) sweep a gentle prism beam and fade out on release/blur. Under `prefers-reduced-motion: reduce`, without WebGL, or if WebGL context is lost, the footer stays cleanly still.
- **Exact art alignment:** maps pointer and shader coordinates directly through the rendered `.sky-footer-art` box into the `2730×1536` art space (accounting for both the full wide framing and the `<= 500px` square centre crop), keeping the casing (`1150..1582`, `700..1190`) and CRT glass (`1201..1531`, `756..1024`) pixel-aligned at every viewport width.

**Non-Goals**
- Editing or regenerating `sky.webp` / `sky-night.webp` (`reference/` stays untouched).
- An always-on idle beam or leaving the beam stuck after release.
- Adding UI sliders, hints, labels, or sound effects to the footer.
- Adding any runtime npm dependency.

**Anti-Goals**
- Blocking clicks, text selection, or focus on the email link, Copy button, or social/résumé links.
- Blocking or hijacking vertical scroll on phones.
- Adding noticeable weight to first paint or regressing Lighthouse (mobile Performance ≥ 90 / target 100, Accessibility/Best Practices/SEO ≥ 95, CLS 0).
- Rapid flashing (> 3/s) or running animation under `prefers-reduced-motion`.

## 3. Constraints

- **Stack:** Vite 8, React 19, TypeScript 7 (strict), Tailwind CSS v4 (`@tailwindcss/vite`), Oxlint, Prettier, Vitest.
- **Zero new dependencies** and **lazy-loaded** only when the footer nears the viewport (matching `PondLayer.tsx`), never competing with initial load.
- **Pure logic tested with Vitest** (`prismLogic.ts` + `prismLogic.test.ts`), matching `cloudLogic.ts` and `swim.ts`.
- **Commit gate:** `npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`.

## 4. Approaches Considered

1. **Custom WebGL1 shader overlay *(Chosen)*** — Lazy-loaded WebGL1 `<canvas>` over `.sky-footer` using pure tested ray/refraction math in TypeScript and a single fragment shader (`spectral_zucconi6` + thin-film shimmer + CRT caustics + impact flare + bokeh). Zero new dependencies, ~6–10 KB gzipped lazy chunk, 60fps on HiDPI mobile GPUs, and mirrors the proven `LivePond` / `PondLayer` / `useShyCloud` architecture. Degrades cleanly to the calm static footer if WebGL is unavailable.
2. **HTML5 2D Canvas overlay** — Zero dependencies and works without WebGL, with simpler code than GLSL, but visually flatter (no true per-pixel spectral dispersion or iridescent shimmer) and heavier on HiDPI mobile GPUs for large glowing gradients/blurs.
3. **Port ObsidianUI's Three.js + `postprocessing` setup *(Ruled out)*** — Adds ~200+ KB gzipped plus external `.glb`/flare assets to a ~636 KB portfolio where even `motion` was removed for mobile Lighthouse 100.

Kerem chose **Approach 1** for its optical fidelity, lightweight footprint, and fit with the existing WebGL1 pond.

## 5. Decided by Kerem

- **Idle & release:** completely calm at rest (no beam); appears while holding, fades back to calm on release.
- **Discovery & trigger:** subtle hover cue near/over the computer (cursor + faint CRT glass sheen); mouse press-and-hold anywhere in the footer sky/grass outside contact links; phone press-and-hold on the computer itself so scrolling stays natural.
- **Visual direction:** **Option B — Warm CRT Prism** (chosen from `.superpowers/brainstorm/prism-1796928312/content/prism-styles.html`):
  - Softer atmospheric white light shaft (`beamCore: 5.5`, `beamHalo: 56`, `beamIntensity: 0.92`, `flareSize: 1.25`, `bokehStrength: 0.55`).
  - Rich internal CRT chromatic caustics and screen bloom (`crtCaustic: 0.95`, `crtBloom: 0.58`).
  - Wider, dreamier Snell-deflected rainbow spectrum (`ior: 1.40`, `fanBaseW: 52`, `fanSpread: 0.30`, `fanDecay: 1180`, `fanIntensity: 0.96`, `iridStrength: 0.36`, `dayAlpha: 0.76`).
- **Themes & accessibility:** works in both Day and Night modes, keyboard-accessible on the computer, and off under `prefers-reduced-motion`.

## 6. Left to the Builder

- Exact file split under `src/sections/footer/` (e.g. `prismLogic.ts`, `prismLogic.test.ts`, `prismRenderer.ts`, `LivePrism.tsx`, `PrismLayer.tsx`).
- Exact WebGL uniform layout, precision fallback (`highp` / `mediump`), and shader clock wrap (`time % 3600`, matching `LivePond.tsx`).
- How the computer's touch/keyboard button tracks the visible `.sky-footer-art` computer box on resize/layout changes without causing layout shift.
- Optional dev-only `window.__prism` handle for scripted headless verification (mirroring `window.__pond`).

## 7. Polish Pass Addendum (2026-12-11)

_Approved by Kerem on 2026-12-11 after testing the live A/B mockup (`.superpowers/brainstorm/prism-polish-1796936359/content/polish-compare.html`, Option A)._

- **Illuminated dust motes:** two procedural jittered layers (`cellSize 74` and `118`) drifting gently in the breeze and twinkling subtly, masked strictly by the active beam and rainbow light cone (invisible outside the light and at rest), tinted warm starlight in the incident shaft and local spectral hue inside the rainbow fan.
- **Staggered CRT phosphor decay & strike pulse:** split the single active envelope into `beamActive` (snappy enter `15.0`, crisp cutoff `9.5` on release), `glowActive` (CRT + rainbow + exit bokeh: enter `10.5`, lingering phosphor afterglow `3.2` on release), and `strikePulse` (fires `1.0` when waking from calm `beamActive < 0.18`, decays at `6.5`, transiently surging impact flare, anamorphic streak, CRT bevel arc, and rainbow throat).
- **Sharper CRT bevel caustics + airy Day grass harmony:** crisp curved glass bevel refraction arcs hugging the CRT inner rim near entry/exit, delicate CRT phosphor scanline micro-grain (`0.92 + 0.08 * sin(p.y * 0.95)`), and airier Day dispersion (`dayAlpha: 0.68`, `0.14` sunlit lift, and soft attenuation `0.58..1.0` over the shadowed lower grass slope `p.y` `1120..1440`).
- **Under-the-hood engineering cleanup:** disable unused WebGL MSAA/depth/stencil buffers and size viewport via `gl.drawingBufferWidth/Height`, guard `pow(0, y)` on older WebGL1 drivers, re-observe `.sky-footer-art` across theme swaps, ignore modified OS keyboard shortcuts (`Alt+Space` / `Cmd+Space`) on the computer button, guard `NaN` `dt` and `501px` boundary mapping, and tighten live `prefers-reduced-motion` transitions (`motion-reduce:transition-none`, stop frames when `!running`, handle rapid toggle during `leaving`).
