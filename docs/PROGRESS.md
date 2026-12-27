# Progress

_Last updated: 2026-12-27_

## Done

| Piece | Spec | Plan | Notes |
|---|---|---|---|
| Foundation and scaffold | `specs/2026-11-20-portfolio-foundation-design.md` | `plans/2026-11-20-portfolio-scaffold.md` | Tokens, fonts, typed content, page shell, metadata, manual deploy workflow |
| Hero and nav | `specs/2026-11-21-hero-design.md` | `plans/2026-11-21-hero.md` | Notes below |
| About | `specs/2026-11-21-about-design.md`, pond: `specs/2026-11-23-about-pond-design.md` | `plans/2026-11-21-about.md`, `plans/2026-11-23-about-pond.md` | Notes below |
| Projects | `specs/2026-11-21-projects-design.md` | `plans/2026-11-21-projects.md` | Notes below |
| Projects: Open windows | `specs/2026-12-27-projects-open-windows-design.md` | `plans/2026-12-27-projects-open-windows.md` | Replaces the card grid; notes below |
| Experience | `specs/2026-11-21-experience-design.md` | `plans/2026-11-21-experience.md` | Notes below |
| Experience: Cloud by cloud | `specs/2026-12-24-experience-clouds-design.md` | `plans/2026-12-24-experience-clouds.md` | Replaces the timeline; notes below |
| Sky redesign | `specs/2026-11-24-sky-redesign-design.md` | `plans/2026-11-24-sky-redesign.md` | Footer palette everywhere, one sky, Projects windows, Experience timeline |
| Night mode | `specs/2026-11-25-night-mode-design.md`, transitions & moonlit pond: `specs/2026-12-11-moonlit-pond-and-twilight-transition-design.md` | `plans/2026-11-25-night-mode.md` | Night art for hero and footer, option C in between, TV glow, Moonlit Lantern Koi pond, Dusk/Dawn circular View Transition |
| Side rail (replaces the top nav) | `specs/2026-12-07-side-rail-design.md` | `plans/2026-12-07-side-rail.md` | Notes below |
| Footer (Contact) | `specs/2026-11-21-footer-design.md`, look replaced by `specs/2026-11-22-footer-sky-design.md` | `plans/2026-11-21-footer.md`, `plans/2026-11-22-footer-sky.md` | Notes below |

**Side rail notes (2026-12-07):**
- Kerem liked a side rail on another site. A first copy of its ruler-and-percentage look felt "techy", so it became a soft thread with a dot per section and a dandelion seed drifting down it, with the section names beside it in sentence case (the current one big, the next one's letters floating in).
- From 1280px wide; below that, a section pill at the bottom opens the sections, the sun/moon button and the résumé. At 1024–1279px the names sat on the About text, so those widths get the pill.
- The browser's scrollbar is hidden from 1280px (the rail does its job).
- The old top nav and its hide-on-scroll are gone. The hero keeps its 64px top clearance (`TOP_CLEARANCE` in `hero/cloudLogic.ts`), so the cloud didn't move.
- From 1280–1535px, `#about`, `#projects` and `#experience` reserve right clearance for the rail's label lane so labels stay clear of cards and text.

**Hero and nav notes:**
- **Since 2026-11-24 (`specs/2026-11-24-sky-hero-design.md`):** Kerem's computer on a floating cloud (`reference/647386481.png`). `npm run art:hero` cuts the cloud out into its own layer, refills the sky behind it and deepens the sky so the cream copy passes AA (26 sizes measured). The cloud sits about 64% across, clear of the copy (under it on narrow screens), and shies away from a nearby mouse. Before this: a watercolour meadow still (`specs/2026-11-22-hero-still-design.md`).
- A fixed nav that hides and shows, with a phone menu (replaced by the side rail, 2026-12-07).
- An Open Graph image.

**About notes:**
- Kerem's koi watercolour (`reference/671.png`) shown as a tilted print beside short placeholder text and fact pills.
- **The pond (2026-11-23):** the painting's own koi swim in it, drawn with WebGL over the still painting.
  - **Clicks:** clicking a fish makes it dart out and come back after 2–4s. Clicking the water ripples and scares fish nearby. Enter or Space scares them all.
  - **Controls:** reduced motion, off-screen scrolling, hidden tabs, no WebGL or any failure leave or pause the pond. (The manual pause button was removed at Kerem's request, 2026-12-11.)
  - **Cost:** about 85 KB extra on a phone, loaded after the page.
  - **Code:** `src/sections/about/` (swimming in `pond/swim.ts`, tested; drawing in `pond/renderer.ts`); art from `npm run art:about`.
  - **Changed from the prototype:** fish now brake and turn harder near the edge, because the approved prototype let them drift out of the pond.
  - **Water (2026-11-27, `specs/2026-11-27-pond-water-design.md`):** Kerem said the fish sometimes didn't look underwater. The floor and fish are now drawn into a texture and shown through moving water: a slow shimmer, drifting light lines, click ripples that bend what's under them, and small wakes behind fast fish (`stepWake` in `swim.ts`, tested). Pads stay crisp on top. It costs about 0.2 ms more per frame on a phone-sized pond (software rendering).
  - **Moonlit Lantern Koi at Night (2026-12-11, `specs/2026-12-11-moonlit-pond-and-twilight-transition-design.md`):** In Night mode, the pond grades into deep midnight-velvet water with cool moonlit lily pads, dimmed archival paper border, upper moonbeam reflection, sparse twinkling starlight glints warped by ripples, silver ripple rings, and a soft warm coral-amber underwater lantern glow under each koi. Day mode stays untouched; the still `koi.webp` fallback carries a matching night CSS grade.
- Section headings now have an eyebrow (`SectionHeading`).
- A native scroll `Reveal` component (no animation library).
- Deep links like `/#projects` now scroll to their section.

**Projects notes:**
- **Since 2026-12-27 (`specs/2026-12-27-projects-open-windows-design.md`):** each project is a row: its story on the open sky (role, what it does, three proof points, stack, links) beside two overlapping windows, the sides swapping from row to row. Kerem picked this from three mockups after asking whether the section works for people who hire (the others: one wide window per project, and a tidier version of the old cards).
  - **Links in the open:** "Visit the site" and "Code" sit on the page itself. "How it's built", or the main picture, opens the panel.
  - **Every panel has an address:** `/#encircled` and `/#agritech` open it directly, and Back closes it (`useProjectAddress.ts`).
  - **Day and night pictures of Encircled**, retaken after its redesign from demo data in a throwaway copy of the local database. The people, matches and chat in them are made up.
  - **AgriTech credit:** the front end and most of the ML are Kerem's; a teammate wrote most of the .NET API, and the text says so.
  - The panel leads with role, links and "What I built"; its slideshow no longer moves by itself.
  - The notes below on cards, their slideshow and the "open ↗" nudge are history.
- A card grid (up to three columns, never more columns than projects). Each card opens a native `<dialog>`: a side panel on desktop, a bottom sheet on phones.
- **Since 2026-11-24 (sky redesign):** each project is a classic '80s computer window (pinstriped title bar, hard ink outline, flat offset shadow), and the panel matches. The painted corner bouquets were removed at Kerem's request.
- **Lightbox & gallery polish (2026-12-11, `specs/2026-12-11-projects-lightbox-and-experience-timeline-design.md`):** panel screenshots and "In action" clips open in a stacked Classic Mac Window lightbox (`MediaLightbox.tsx`, native `<dialog>` with `←`/`→`/swipe/`Esc`), the panel slideshow shows a live caption and thumbnail filmstrip, and cards get a subtle slide-progress hairline + `open ↗` hover nudge.
- The hero's meadow now fades softly into the cream page at its bottom edge.

**Experience notes:**
- **Since 2026-12-24 (`specs/2026-12-24-experience-clouds-design.md`):** each job rests on its own cloud cut from the hero paintings, with the painting's own wispy edges (spec §7), alternating left and right, with the dates, place and numbers in the open sky beside it. The newest job gets the cloud with the dandelions. Night has moonlit clouds and the hero's own stars. The clouds drift up to meet their cards with CSS scroll-driven animations (no script), and sit still where those aren't supported or with reduced motion. Kerem found the timeline "a little maybe simple or common", and picked this from three mockups (the others: a dandelion with drifting seeds, and big company names). The timeline notes below are history.
- **Since 2026-11-24 (sky redesign):** one straight timeline, newest first, on the deep blue: dates on the left (above each card on phones), a line with a dot per role (dandelion for the current one), computer-cream cards. Dijital Varlıklar keeps its numbers (~2.5M, 13+) inside its card. This replaced layout C (a featured card and a two-column grid).
- **Living timeline polish (2026-12-11, `specs/2026-12-11-projects-lightbox-and-experience-timeline-design.md`):** scroll-lit luminous vertical rail that lights each dot as you scroll, calm dandelion "Now" beacon pulse, hover card ↔ dot/date connection, smooth CSS Grid expand on "Show N more", and one-time tabular count-up on headline stats.
- Two highlights per role, with "Show N more" for the rest. A "Now" pill marks the current role.
- Numbers are set per role in `src/content/experience.ts` (`stats`).

**Footer notes:**
- Kerem's hilltop-computer image is the background (`specs/2026-11-22-footer-sky-design.md`). It replaced the first "Night meadow" footer and its flower band on 2026-11-22.
- The contact content is centred in the sky. `npm run art:footer` deepens the upper sky so cream text passes AA (worst measured 4.70:1); the computer is masked out of that.
- Nothing sits under the image: Kerem removed the copyright and "Back to top" strip.
- The geometry is `.sky-footer` in `index.css`: text ends above 32% of the image, and up to 15% (grass, and some hills at the sides) is cropped to fit short screens.
- Lazy-loaded: 26/53/105 KB on phones (square crop), 43/81/152 KB on wider screens.
- **Computer prism (2026-12-10, polished 2026-12-11, `specs/2026-12-10-footer-prism-design.md`):** calm at rest (0 frames/s). Hovering near the computer shows a `crosshair` cursor and a faint CRT sheen + outer casing rim catchlight; pressing and holding anywhere in the sky/grass on desktop — or on the computer itself on phones, keeping vertical scroll free — fires a strike flare surge and sends a soft white light shaft into the computer, wakes the CRT with sharp glass bevel caustics and subtle scanlines, illuminates drifting dust motes inside the light, and fans a shimmering `spectral_zucconi6` rainbow across the sky (Option B · Warm CRT Prism, airy Day blending over shadowed grass). On release the white shaft cuts off briskly while CRT glow and rainbow linger briefly like phosphor afterglow. Keyboard focus + Space/Enter supported; disabled under `prefers-reduced-motion` or without WebGL. Lazy-loaded (~9 KB gzipped, zero new dependencies) in `src/sections/footer/` (`prismLogic.ts`, `prismRenderer.ts`, `LivePrism.tsx`, `PrismLayer.tsx`).

**Lighthouse on mobile, whole page:** 100 in Performance, Accessibility, Best Practices and SEO; CLS 0; about 636 KB with the pond. The LCP (0.8s) is the headline: Chrome doesn't count a full-screen background picture, so watch the hero picture's weight (235 KB on phones) by eye as well.

**Project screenshots (rewritten 2026-12-27):**
- `npm run art:projects` makes every picture and clip from `reference/projects/{encircled,agritech}/` (private, git-ignored; copy it between machines by hand). It replaced `art:agritech` and `art:encircled`.
- The panel slideshow (`projects/Slideshow.tsx`) has back and forward buttons, thumbnails and a "1 / 8" counter. It only moves when asked.
- The notes below are the history of the older pictures.

**Project screenshots (2026-11-25):**
- A project with two or more screenshots shows them as a slideshow (`projects/Slideshow.tsx`), on the card cover and in the panel.
- It crossfades every 5s and has back, pause and forward buttons with a "1 / 3" counter.
- It waits while a mouse hovers and while off screen, and starts paused with reduced motion.
- AgriTech's media comes from its README (updated 2026-12-09): four 16:10 screenshots for the slideshows, and three screen recordings as animated WebP in an "In action" strip in the panel (uncropped, a pause button each, paused under reduced motion). `npm run art:agritech "<AgriTech repo>/docs/media/readme"` regenerates them. Encircled (HOI4) got the same treatment on 2026-12-09 from its rebuilt README: eight screenshots (tall pages cropped to 16:10 from the top, the desktop app and phone shots on a backdrop), three clips, and its text and stack rewritten for the rebuild (`npm run art:encircled "<Encircled repo>/docs/readme"`). Both use `scripts/prepare-project-media.mjs`; the clips skip vite-imagetools (`vite.config.ts`), which would keep only one frame. The panel slideshow is now 16:10 too.

All spec and plan paths are under `docs/superpowers/`.

## Open after the sky redesign

- **Kerem judges the night mode by eye:** the starfield refilled behind the night cloud (a very faint edge in the Milky Way left of the computer's old spot) and how strong the TV glow should be.

- **Kerem judges the About painting and pond on the new sky.** They are watercolour; if they look out of place, he may ask for them to be removed.

## Next: copy pass and launch

All five sections are built. What's left:
1. **Kerem's copy pass:** every heading, paragraph and project or role description is placeholder text.
2. **Content Kerem owes** (see "Waiting on Kerem").
3. **The README launch checklist:** domain, `SITE_URL`, Pages custom domain, the `push` trigger, and the résumé link.
4. Optionally, work through the deferred items below.

**Testing tip:** when the Browser pane is hidden it can freeze CSS animations *and* IntersectionObserver, so `Reveal` content stays hidden. Use headless Chrome over CDP against `npm run preview` for screenshots instead. To judge the page's last pixel row, use Chrome's `--force-device-scale-factor`: emulated metrics with a fractional device height draw a false light line there.

## Then

- **Launch:** follow the README checklist.
  - Buy the domain.
  - Set the repo variable `SITE_URL`.
  - Set Settings → Pages → Custom domain.
  - Add the `push` trigger to the workflow.
  - Update the link on the résumé.

## Waiting on Kerem

- **Projects content:** the third project. The HOI4 highlights were rewritten for its rebuild, so they no longer match the résumé word for word.
- **Agriculture project name:** the résumé says "Agricultural Management and Platform"; the site uses "Agricultural Management Platform".
- **Headline size:** the hero headline is `clamp(2.25rem, 5.6vw, 5.75rem)` in a 62% column, to match the approved mockup. The spec said about 88–92px in a 58% column. He needs to confirm.
- **Footer image rights:** confirm where `674561874.png` came from and that it may be published.
- **Pond on real phones:** try the About pond on an iPhone and an Android phone (taps and scrolling over it).
- **Hero image rights:** confirm where `647386481.png` came from and that it may be published.
- **All copy is placeholder.** Kerem rewrites it at the end, including the headline "Rooted in the back end. Blooming on the front."

## Known small issues (deferred from reviews)

**Hero and nav:** the three nav items went with the nav (2026-12-07).

**Side rail:**
- On windows under about 400px tall the label stacks can still crowd. Rare on a 1280px-wide screen.
- A section missing from the page gets a top of 0 instead of being skipped.
- On phones the pill can cover the footer's last line at the very bottom of the page.
- The theme button on the hero now uses the pale style everywhere (the old nav had a sky variant).

**About pond:**
- The art size is picked once, when the pond loads. If the print grows later (rotating a tablet, widening a window), the pond can look softer than the still painting. Fix: reload the textures when the needed width passes the next size.
- The frame rate was only measured in headless Chrome, which says nothing about real phones. The real-phone check covers it.

**Projects:**
- Below 1280px on Windows, the open side panel stops 15px short of the right edge (the price of `scrollbar-gutter: stable`, which stops the page jumping). Nearly invisible, since the panel and gutter are both cream.
- Encircled's live site has no lobbies or matches to look at, so a visitor who follows the link sees empty lists. A public sample match there would fix it (Encircled's repo, Kerem's call).
- Printing at night with "background graphics" turned on gives dark text on the dark sky, on the whole page. The browser's default setting prints fine.
- The slide-out is only checked in Chromium. Safari and Firefox should now close cleanly (explicit fixed positioning), but check on an iPhone before launch.

**Experience:**
- The content test pins the featured role to Dijital Varlıklar and its exact numbers. That's deliberate for now, but it will need updating if Kerem changes them.

**Footer:**
- The image helpers (sort variants, srcset, largest) are repeated in About, Projects and Footer. Move them to one shared module.
- A few sizes at 320px and below overflow `--text-room` by ~19px.
- The sky footer is only checked in Chromium. Check it on an iPhone before launch (container units, `svh`).

**Scaffold:**
- The deploy workflow's `SITE_URL` guard accepts `http://` and a trailing slash.
- The Pages permissions could be limited to the deploy job.
- The résumé filename is repeated in three places.
