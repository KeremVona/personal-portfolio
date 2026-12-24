# Projects Lightbox & Living Experience Timeline

_Approved via interactive visual mockup on 2026-12-11 (Projects Option A · Classic Window Lightbox + Filmstrip, Experience Option 1 · Living Scroll-Lit Timeline + Tactile Cards)._

## 1. Projects — Classic Window Lightbox, Panel Filmstrip & Card Polish

- **Fullscreen Classic Window Lightbox (`MediaLightbox.tsx`):**
  - Native modal `<dialog>` opened with `showModal()` directly on top of `ProjectPanel` (browser top-layer stacking handles `Esc`, backdrop, inert background, and automatic focus return to the trigger inside `ProjectPanel`).
  - Styled as a classic `'80s computer window` matching `.window` and `.window-bar` (`×` close box with `autoFocus`, `{slug} — {n} / {total}` title bar, uncropped `object-contain` media up to `92vw × 82dvh`, caption + `←`/`→` footer bar, subtle phosphor glow in Night mode).
  - Supports both project screenshots (with `ArrowLeft`/`ArrowRight` keyboard support, button stepping, touch horizontal swipe, and syncing the panel slideshow index back on step) and `"In action"` animated clips (with Play/Pause control in the lightbox footer).
  - Animates entry/exit with `@starting-style` + separate `transition-behavior: allow-discrete` + `overlay` (short fade only under `prefers-reduced-motion: reduce`), plus `overscroll-behavior: contain` on the dialog and `::backdrop`.
- **Panel Gallery & Filmstrip (`Slideshow.tsx`, `ProjectPanel.tsx`):**
  - Panel screenshots gain a full-frame zoom `<button>` (`cursor-zoom-in`) with a top-right `Expand ⤢` chip (controls sit above at `z-10` with zero nested buttons), a live caption (`slide.alt`), and a scannable thumbnail filmstrip (`variants[0].src`, `loading="lazy"`) jumping straight to any slide without blank-paper flashes (`jumpToSlide`).
  - `"In action"` clips also get an `Expand ⤢` trigger opening them full-size in the same lightbox.
- **Card Polish (`ProjectCard.tsx`):**
  - Subtle bottom slide-progress hairline during auto-advance (pauses cleanly when hovered, paused, off screen, or hidden under reduced motion).
  - Crisp `open ↗` arrow hover nudge (`translate-x-0.5 -translate-y-0.5`, disabled under reduced motion).

## 2. Experience — Living Scroll-Lit Timeline & Tactile Cards

> **2026-12-24:** the timeline is replaced by `2026-12-24-experience-clouds-design.md`. The "Show N more" motion, the count-up and the card hover remain.

- **Scroll-Lit Luminous Timeline (`Experience.tsx`, `experienceLogic.ts`, `index.css`):**
  - A semantic sibling `.timeline-track` beside `<ol className="timeline">` renders a base rail and a GPU-composited `scaleY` luminous cream/dandelion fill driven by an `IntersectionObserver`-gated `rAF` scroll listener + `ResizeObserver` (so expanding `"Show N more"` keeps the rail length and dot thresholds pixel-exact).
  - Dots and left-column dates light up (`data-lit="true"`) as the scroll line reaches each role; under `prefers-reduced-motion: reduce`, the full rail and all dots render lit statically.
- **Calm `"Now"` Beacon Pulse (`index.css`):**
  - `.timeline-dot[data-now]::after` radiates a slow `3s` dandelion halo pulse when motion is allowed.
- **Tactile Card ↔ Dot & Date Link (`ExperienceCard.tsx`, `index.css`):**
  - Hovering or focusing inside any role item scales/glows its timeline dot, brightens/nudges its date, and lifts the card (`-2px`) with subtle Day shadow / Night sky-blue rim.
- **Smooth Grid Expand (`ExperienceCard.tsx`):**
  - Extra highlights animate via CSS Grid `grid-template-rows: 0fr → 1fr` + `opacity` (`260ms`, instant under reduced motion), using `inert={!expanded}` instead of `hidden` while preserving focus handoff to the first newly revealed highlight.
- **One-Time Tabular Stat Count-Up (`ExperienceCard.tsx`, `experienceLogic.ts`):**
  - Numeric stats (`~2.5M`, `13+`) parse dynamically via `parseStatValue` / `formatStatAt`, animate once on viewport entry over `760ms` ease-out cubic with `tabular-nums`, keep final text in an `sr-only` span for assistive tech, and render statically under `prefers-reduced-motion: reduce`.
