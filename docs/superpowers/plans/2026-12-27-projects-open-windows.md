# Projects: Open windows Implementation Plan

> Run inline in the session (Kerem's choice), then one fresh Sonnet reviewer over the whole branch.

**Goal:** Replace the Projects card grid with a row of overlapping windows and a readable story per project, and make the panel lead with what was built.

**Architecture:** `ProjectRow` (story + windows) replaces `ProjectCard`. Content gains `role`, `facts` and `front`; pictures gain an optional `night` version, picked by one helper. The panel's address lives in one hook.

**Tech Stack:** React 19, TypeScript 7, Tailwind v4, vite-imagetools, sharp (scripts only).

**Spec:** `docs/superpowers/specs/2026-12-27-projects-open-windows-design.md`

## Global Constraints

- Two columns from 1024px (`lg`), windows first below that; sides swap at every project, windows on the right first.
- Text on the sky: `ink` and `ink-soft` only.
- No autoplay outside the recordings the visitor can pause.
- Link labels: "Visit the site", "Code", "How it's built".
- Gate before every commit: `npm test && npm run typecheck && npm run lint && npm run format:check && npm run build`.

## Review Focus

1. Back, Escape, × and a backdrop click all leave the panel closed and the address right, also after a direct link or a reload.
2. A direct link like `/#agritech` scrolls to the project and opens it; `/#nonsense` does nothing.
3. Closing the panel returns focus to "How it's built", also when the picture opened it.
4. A switch of theme changes Encircled's picture with no gap, and never loads both by default.
5. Long role lines, a project without a repository, and a third project keep the layout intact.

## Tasks

### Task 1: Pictures
**Files:** `scripts/prepare-project-media.mjs`, `package.json`, `src/assets/projects/*`
- [x] Read raw files from `reference/projects/{encircled,agritech}`; one command, `art:projects`, optional project name.
- [x] Encircled stills by day and `-night`: `match, war, lobbies, room, player, cup` as they are; `desktop` (two app windows) and `phones` (three) on a backdrop. Clips `match`, `lobby` copied, plus a still of the last frame.
- [x] AgriTech: add `field`; remove `hero` and `map`; the other files must come out unchanged.

### Task 2: Content and logic
**Files:** `src/content/types.ts`, `src/content/projects.ts`, `src/sections/projects/projectLogic.ts` + test, `src/sections/projects/art.ts`
**Produces:** `ProjectImage { variants, night?, alt }`; `ProjectItem` with `role: string`, `facts: { lead: string; text: string }[]`, `front: { kind: 'flow'; title; steps: { label; note }[] } | { kind: 'image'; title; image: ProjectImage }`, `media: ProjectImage[]`; `variantsFor(image, theme)`; `projectLinks(project)` → "Visit the site" (primary) then "Code"; `projectForHash(hash, projects): ProjectItem | undefined`.
- [x] Tests first: links in both orders of presence; hash lookup (`#agritech`, encoded, unknown, malformed, empty); content rules (three facts, a role, a first picture, slugs unique and different from the section ids); `variantsFor` falls back to day.
- [x] Delete `gridClass`, `visibleTags`, `sourceLabel` and their tests.

### Task 3: The section
**Files:** create `ProjectRow.tsx` (with the small flow diagram), `ProjectPicture.tsx`, `ProjectLinks.tsx`, `useProjectAddress.ts`; modify `Projects.tsx`; delete `ProjectCard.tsx`, `MediaPlaceholder.tsx`
- [x] Build the row as in the spec §3, the address hook as in §4.

### Task 4: The panel
**Files:** `ProjectPanel.tsx`, `Slideshow.tsx`, `MediaLightbox.tsx`, `src/index.css`
- [x] New order; manual slideshow with night pictures; drop timers, progress bar, video and placeholder code.

### Task 5: Checks, docs, review, merge
- [x] Headless Chrome: 320–2560px, day and night: no sideways scroll, contrast on pixels, rail lane, layout shift, picture requests; address and focus paths from Review Focus.
- [x] `CLAUDE.md`, `docs/PROGRESS.md`, `README.md`, notes on the replaced specs.
- [x] Sonnet review, fixes, merge to `main`. Push only if Kerem asks.
