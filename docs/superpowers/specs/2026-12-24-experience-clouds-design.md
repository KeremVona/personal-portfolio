# Experience: Cloud by cloud

_Kerem picked option A ("Cloud by cloud") on 2026-12-24 from three working mockups (`.superpowers/brainstorm/experience-sky/index.html`; B was a dandelion with drifting seeds, C big company names with no cards). Replaces the Experience timeline in `2026-11-24-sky-redesign-design.md` §7 and `2026-12-11-projects-lightbox-and-experience-timeline-design.md` §2._

## 1. Why

Every other section has a picture or an object of its own. Experience was 1,800px of flat blue with five identical cream cards, and its line with dots repeated the side rail beside it. Kerem: "a little maybe simple or common"; he wants it to get some love while still blending with the rest of the site.

**The idea:** the page starts with a computer on a cloud and ends on a hill. The jobs are the way down: each one rests on its own cloud.

## 2. Goals and anti-goals

**Goals**
- Made of the site's own art (the hero cloud and its flowers), by day and by night.
- Easier to skim than before: company, title and dates are all readable without a click, and the big numbers get room.

**Anti-goals**
- Clouds over text, or text on a cloud, at any width or scroll position.
- One cloud visibly copied five times.
- The computer appearing here (Kerem doesn't want the computer look to spread).
- Scroll-jacking, or motion that never stops.

## 3. Layout

- **From 768px:** two columns. The card takes about two thirds (at most 700px), and the rest is open sky holding the dates, the place and the numbers. The sides alternate: first card left, second right, and so on. Both sides line up with the content's edges. (Agreed by Kerem picking A; in November he had asked for one straight column.)
- **Below 768px:** one column. Dates, place and numbers sit above each card.
- **Cards:** computer cream with ink text (night card at night), as today: company link, title, two bullets, "Show N more", tags. The place moves out of the card into the sky. No line, no dots.
- **Clouds:** each card sinks slightly into a cloud about 118% of its width. The first (newest) card gets the full cloud with the dandelions; the others get the same cloud without the tall plants, with a smaller cloud in front of it. Turning and moving those two gives each job its own outline.
- **Far clouds:** one small, faint cloud under the dates where a job has no numbers. Never behind text; none on phones.
- **Night:** the night versions of the clouds, plus a sparse star field taken from the hero's night sky that fades in from Projects and out into the footer.
- **The side rail** keeps its lane: from 1280px nothing white passes behind its names.
- **"Now"** is a dandelion dot with the word, above the current job's dates, with today's slow pulse.

## 4. Motion

- Each cloud drifts up a short way to meet its card as it scrolls into view (from below, so it never covers the card's text; in the mockup it came from above), and the far clouds drift a little slower than the page. Both are CSS scroll-driven animations (`animation-timeline: view()`): no script. Browsers without them show the finished picture.
- The cards keep the existing `Reveal`, hover lift and number count-up.
- Reduced motion: nothing moves.

## 5. Quality bar

- WCAG AA for the text on the sky, measured on rendered pixels at several widths, day and night, with "Show more" open and closed.
- No sideways scroll at 360px; no layout shift.
- Only the current theme's clouds are downloaded, and only when the section comes near.
- Screen readers: the list is ordered newest first; each job reads as dates, place, numbers, company. All clouds are decorative.
- Printing drops the clouds.

## 6. My calls

- The flowers go to the first job in the list, whether or not it is still ongoing.
- The art comes from the committed hero layers, so `npm run art:experience` works without the private `reference/` folder.
- The hero cut-out's stair-stepped edge is smoothed here; the hero's own cloud is not touched.
- The scroll-lit line, its script and its tests are deleted.
