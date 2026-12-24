# Experience: Cloud by cloud Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Kerem's choice: Native). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Experience timeline with cards that rest on clouds cut from the hero art.

**Architecture:** A sharp script cuts three cloud layers and a star tile from the committed hero layers. `Cloud.tsx` renders one layer through `ThemedLayers`. The geometry is CSS in `index.css` (`.perch*`), sized from one variable, the card's width, so clouds and clearances scale together. Motion is CSS `animation-timeline: view()`; the timeline's scroll script goes.

**Tech Stack:** React 19, TypeScript 7, Tailwind v4, vite-imagetools, sharp (dev), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-24-experience-clouds-design.md`

## Global Constraints

- No new dependencies.
- Text on the sky stays cream and passes 4.5:1 on real pixels.
- Clouds are decorative: `aria-hidden`, `alt=""`, no pointer events.
- The gate before every commit: `npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`.

## Review Focus

1. **"Show more" on any card:** the card grows and its cloud, the next job and the sky text all move down together; nothing overlaps.
2. **Widths where the layout changes (767/768, 1279/1280) and very narrow phones (320–360):** no sideways scroll, no text on a cloud.
3. **Side rail lane from 1280px:** no cloud behind the names on right-hand cards.
4. **Switching theme while in the section:** both clouds swap without a gap or a jump.
5. **Different content:** no numbers, no company link, one job, or a long company name still looks right.

---

### Task 1: The art

**Files:** Create `scripts/prepare-experience-art.mjs`; modify `package.json` (`art:experience`); creates `src/assets/experience/{flowers,bank,puff}[-night].webp` and `stars.webp`.

- [x] Cut from `src/assets/hero/cloud[-night].webp`: `flowers` (rows 340–775, computer removed, plants kept) and `bank` (rows 450–775, tall plants removed too). `puff` is `bank` with no flowers, for the small clouds. Daisies keep their heads; no stems without one.
- [x] Smooth the rim: below the plants, blur the alpha and pull it inwards, so no stair steps and no blue fringe.
- [x] `stars.webp` from the top of the night sky, white on transparent.
- [x] Check by eye on `#446cae` and `#0c1a33` at 200%. Commit.

### Task 2: The section

**Files:** Create `src/sections/experience/Cloud.tsx`, `src/sections/experience/StatValue.tsx` (moved out of `ExperienceCard.tsx`); modify `Experience.tsx`, `ExperienceCard.tsx`, `experienceLogic.ts`, its test, `src/index.css`.

**Interfaces:**
- `Cloud({ art, className, sizes }: { art: 'flowers' | 'bank' | 'puff'; className: string; sizes: string })`
- `ExperienceCard({ item })` without dates, place or numbers.
- Delete `timelineProgress`, `litDots` and their tests, `.timeline*` and `now-pulse`'s old home in the CSS.

- [x] `.perch` grid: areas `when / stats / card` on phones; from 48rem `card when / card stats`, mirrored on even rows. `--card-w` is `100cqw`, then `min(66.5cqw, 700px)`.
- [x] Clouds placed from `--card-w` (width 118%, sink, row gap, clearance above the sky text). On even rows from 80rem the cloud's right edge stays within 12px of the card's.
- [x] Night stars, scroll-driven settling, reduced motion, print.
- [x] Gate. Commit.

### Task 3: Checks and docs

- [x] Headless Chrome against `npm run preview`: widths 320, 360, 390, 767, 768, 1024, 1279, 1280, 1440, 1920, day and night, "Show more" open and closed. Assert: no sideways scroll; no cloud box pixel behind sky text (contrast ≥ 4.5 on pixels); rail lane clear; CLS 0; the other theme's clouds not requested.
- [x] Update `CLAUDE.md`, `docs/PROGRESS.md`, and a pointer in the two older specs.
- [x] Review by a fresh Sonnet reviewer; fix; merge to `main` locally.
