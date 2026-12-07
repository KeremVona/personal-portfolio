# Side Rail: Design

**Date:** 2026-12-07
**Status:** Kerem approved the look after scrolling two rough versions on the branch ("Yes, finish it"). He decides on merging himself.
**Replaces:** the top nav (`2026-11-21-hero-design.md` §6: fixed bar, hide on scroll, phone menu card).

## 1. Intent

Kerem liked a side rail he saw on another site: a strip on the right that shows where you are on the page, with the section names beside it and the current one big. The first version copied its look (a ruler with ticks and a percentage) and felt "techy", out of place on this site. The page is a journey down the sky, from the computer on the cloud to the hilltop computer, so the rail shows that journey softly instead.

## 2. Decided by Kerem (as seen on the branch)

**Wide screens (1280px and up)**
- **Thread:** a thin, soft line on the right, 30px from the edge, from 136px below the top to 136px above the bottom. It has one small circle per section: Home, About, Projects, Experience, Contact. A circle fills in once that section has been reached. There are no ticks, no numbers and no percentage.
- **Seed:** a dandelion seed marks where you are. Its fine parachute takes the rail's colour and the seed itself is dandelion gold. It travels down the thread with the scroll, a little behind, and sways gently.
- **Names:** the section names sit beside the thread in the display font, in sentence case. The current one is big (24–32px, scaling with width). Past ones stack small above it, from the top; upcoming ones stack small at the bottom.
  - As the next section arrives, its letters float in from the right like seeds on a breeze and settle into the big name. The current name shrinks into the stack above.
  - Each name is a link to its section.
- **Hover:** a ring and the name of the section at that point show on the thread. A click jumps there, and dragging scrubs.
- **Colours:** every part of the rail is cream over the deep sky (the hero, Experience, Contact) and at night, and ink over the light sections (About, Projects) by day. The thread is tinted stretch by stretch to match what is behind it.
- **Buttons:** the sun/moon button and a résumé download sit as two small round buttons at the top right, above the thread.
- **Browser scrollbar:** hidden on wide screens, since the rail does its job.

**Phones, tablets and small laptops (under 1280px)**
- A cream pill at the bottom centre shows the seed and the current section. Tapping it opens a card with the five sections, the sun/moon button and the résumé button.
- There is no thread on phones: at the screen edge it ran into the project cards.

**The old nav goes completely:** the top bar, its hide-on-scroll and its phone menu. Your name in the corner goes with it, since the hero shows it.

## 3. Decided by me (Claude), for Kerem to check

- **Where the rail starts:** at 1280px, not 1024px. At 1024–1279px the content runs nearly to the edge and the names sat on top of the About paragraph, so those widths get the pill.
- **Handover:** the next name starts flying in 280px before its section reaches 45% down the screen.
- **Hero:** keeps the 64px the old nav took at the top in its own placement maths, so the cloud stays exactly where it was agreed.
- **Section jump offsets:** the 96px offset left for the old nav goes. Sections already have their own top padding.
- **Reduced motion:** the seed doesn't sway or lag, letters don't scatter, and jumps don't scroll smoothly.
- **Keyboard and screen readers:**
  - The names are real links, and the current one carries `aria-current="location"`.
  - The thread itself is hidden from screen readers, since the links do its job.
  - The phone pill says "Sections, now at About".
  - Escape closes the card and returns focus to the pill.
- **Print:** the rail is hidden.
- **Cost:** one measuring pass per animation frame while scrolling (five section boxes), writing transforms only; no animation library.

## 4. Known trade-off

At 1280–1440px wide the big name can overlap the right edge of the widest content (the Experience cards). A soft glow behind the letters keeps it readable. Kerem saw this and accepted it; making the name smaller is the fix if it bothers him later.
