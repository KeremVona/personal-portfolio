# Moonlit Koi Pond & Circular Twilight/Dawn Theme Transition

_Approved via interactive visual mockup on 2026-12-11 (Pond Option B · Moonlit Lantern Koi, Transition Option 2 · Dusk Expands, Dawn Retracts)._

## 1. Moonlit Koi Pond at Night (`Option B · Moonlit Lantern Koi`)

Day mode stays pixel-identical to the existing About koi pond (`2026-11-23-about-pond-design.md` and `2026-11-27-pond-water-design.md`). At night (`data-theme="night"`), the pond shifts into a moonlit night scene matching the site's *"night windows that glow"* palette:

- **Water & paper border (`TEXTURED` shader, role `0`):**
  - Inside `POND_BOX`, the sunlit turquoise floor grades into deep midnight-velvet indigo while preserving watercolour brushstrokes and washes.
  - Outside `POND_BOX`, the paper border softens to a dimmed moonlit parchment (`vec3(0.67, 0.72, 0.82)`) matched by the outer print container (`night:bg-[#a4aebd]`) so the frame never glares against `#1a2c46`.
- **Lantern koi (`GLOW` + `TEXTURED` role `1` + `FIN`):**
  - Each swimming koi emits a subtle warm coral-amber underwater halo drawn additively into `sceneBuffer` *before* the water shader pass, so moving swells and click ripples refract and bend the lantern glow naturally beneath the lily pads.
  - Koi bodies retain warm vermilion-orange vibrancy while white scales catch cool moonlight.
- **Moonlit lily pads (`TEXTURED` role `2`):**
  - Graded into deep moonlit jade-indigo with subtle silvery rim catch on bright highlights, crisp above the refracted water and koi glow.
- **Moonbeam shimmer, reflected stars & silver ripples (`WATER` + `RINGS`):**
  - Drifting caustics shift to cool silvery moonlight.
  - An organic moonlit shimmer pool reflects in the upper-center open water, and sparse twinkling starlight glints dot the surface — both warped by `swell` and click ripples so tapping scatters the reflections.
  - Ripple rings shift to cool silver-blue with slightly brighter peak opacity (`0.62`) for crisp readability on dark water.
- **Still fallback (`About.tsx`):**
  - Under `prefers-reduced-motion: reduce`, before WebGL loads, or if WebGL fails, `koi.webp` receives a matching night CSS grade so there is no pop when `LivePond` fades in and reduced-motion visitors still get a cohesive moonlit print.
- **Synchronous redraw on theme switch:**
  - `LivePond` reads `useTheme()` and redraws synchronously in `useLayoutEffect` when `theme` changes so the View Transition captures the updated Day or Moonlit canvas immediately.

## 2. Circular Twilight / Dawn Theme Transition (`Option 2 · Dusk Expands, Dawn Retracts`)

Uses the native **View Transitions API** (`document.startViewTransition`) as a progressive enhancement:

- **Origin & radius:** Measured from the clicked `<ThemeToggle>` button's center (`getBoundingClientRect()`), working identically for mouse, touch, and keyboard activation, with radius `hypot(max(x, W - x), max(y, H - y))` to reach every viewport corner.
- **Asymmetric celestial motion:**
  - **Day → Night (Dusk):** `::view-transition-new(root)` expands outward from the Moon button (`circle(0px)` → `circle(R)`, `580ms cubic-bezier(0.22, 1, 0.36, 1)`).
  - **Night → Day (Dawn):** `::view-transition-old(root)` stays above `new` and retracts back into the Sun button (`circle(R)` → `circle(0px)`, `560ms cubic-bezier(0.4, 0, 0.2, 1)`), uncovering bright daylight underneath.
- **Snapshot coordination (zero double-fade / stale frames):**
  - While capturing the new snapshot, `ThemedLayers` swaps directly to the target theme's `<picture>`/`<img>` (skipping its 400ms CSS opacity fade), and `startViewTransition`'s async callback waits (bounded at `250ms`) for any visible `.themed-layer` image to decode so the first switch reveals the starry night sky or bright day sky cleanly in one wave.
  - `data-theme-snap` temporarily suppresses CSS `transition` properties until `transition.ready` resolves so `.tv-glow` and rail tones appear at their final colours inside the snapshot, and `SideRail`'s `MutationObserver` updates immediately on the `data-theme` microtask.
  - `pointer-events: none` is set on the `::view-transition*` overlay, and rapid re-toggles (keyboard repeats or clicks before snapshot capture) cancel any in-flight transition cleanly via `skipTransition()` with sequence-ID and `AbortController` guards.
- **Accessibility & fallbacks:**
  - Under `prefers-reduced-motion: reduce` or in browsers without `document.startViewTransition`, theme switching skips the circular wave and falls back to the instant DOM swap + existing `<ThemedLayers>` crossfade.
  - Cross-tab `storage` events sync `data-theme` without running a transition in background tabs.
