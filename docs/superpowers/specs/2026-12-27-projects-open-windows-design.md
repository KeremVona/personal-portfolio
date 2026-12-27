# Projects: Open windows

_Kerem picked option A ("Open windows") on 2026-12-27 from three mockups on the real page (B was one wide window per project, C the old cards tidied). Replaces the card grid and the cover slideshow in `2026-11-21-projects-design.md` §3 and `2026-11-24-sky-redesign-design.md` §6, and the panel order in `2026-11-21-projects-design.md` §4._

## 1. Why

- Both covers were landing pages; the best screen was slide 4 of a slideshow that moved on its own.
- Nothing said who built what. AgriTech is a team project, and its text only covered the machine learning, although Kerem wants full-stack web roles and built its whole front end.
- "What I built" started about two screens down the panel, and the links came last.
- Two equal cards were the plainest section between the pond and the clouds.

## 2. Goals and anti-goals

**Goals**
- Without a click: what it is, Kerem's role, three facts, the site and the code.
- The windows of the old computer's desktop: overlapping, slightly out of line.
- Pictures of the product at work, and dark ones at night where the project has a dark theme.

**Anti-goals**
- Anything that moves on its own on the page.
- Claiming a teammate's work.
- The computer itself appearing here (Kerem doesn't want the computer look to spread).

## 3. Layout

- **From 1024px:** each project is a row: its story on the open sky (about 37%) and two overlapping windows (about 63%). The sides swap at every project; the first has its windows on the right, since About's painting is on the left.
- **Below 1024px:** one column, windows first, then the story.
- **Main window:** the project's first picture, 16:10, in the classic window. Clicking it opens the panel too.
- **Front window:** smaller, over the main window's lower corner on the story's side, hanging about 80px below it (lower right on narrow screens). Encircled's is a four-step diagram, "from save to result"; AgriTech's is a leaf scan.
- **Story:** name, role line in the monospace font, one or two sentences, three facts with small square bullets, five main technologies, then "Visit the site ↗", "Code ↗" (when public) and "How it's built →", which opens the panel.
- Text on the sky uses the two ink colours. Sky blue fails AA on the lower half of this sky (3.65:1).
- A third project continues the pattern without layout changes.

## 4. The panel

Order: name, role line, longer description, links, **What I built**, Built with, Screenshots, In action.

- The screenshot slideshow no longer moves on its own; the arrows, thumbnails and full-size view stay.
- **Its own address:** opening a project sets `#encircled` or `#agritech`. That link opens the project directly, Back closes the panel, and closing it takes the address off again, with the visitor's place and focus kept. (Opening first clears a section hash like `#projects` from the address, because going back to one makes the browser jump to that section.)

## 5. Pictures

- **Encircled**, retaken 2026-12-27 from the redesigned site with demo data (the seasonal snow hidden): match report, how the war went, lobbies, a lobby room, a player, a tournament, the desktop app, phones. Each by day and by night. Two new recordings: a match report, and taking a country in a lobby.
- The match report on the page is one the Allies won: "The Axis won." is an odd first headline for a stranger.
- **AgriTech:** a new field map without the site's header; the leaf scan and water dashboard stay; the landing page is dropped.
- The raw pictures live in the private `reference/projects/` folder; `npm run art:projects` makes the site's versions.

## 6. Quality bar

- WCAG AA for all text on the sky, measured on rendered pixels, day and night.
- No sideways scroll at 320px; no layout shift; the side rail's lane stays clear from 1280px.
- Only the current theme's pictures load, and only when the section comes near.
- Screen readers: the story comes before the pictures; the diagram is a list; the clickable main window is a mouse extra, with "How it's built" as the real button.

## 7. My calls

- "Encircled" and "AgriTech" as names, like the sites themselves. The game's full name is in the first sentence.
- Unused parts go: placeholders, video support in the panel, the tag counter and the slideshow's timers.
- AgriTech's site label "Sample data — live data unavailable" stays as it is (Kerem).
