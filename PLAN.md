# Portfolio build plan

Single scrolling home page. Detail pages for each project come later, but their routes are scaffolded now.
Work one phase at a time. Each phase ends with a review checkpoint.

---

## Page structure (top → bottom)

### 1. Hero: about 1 screen high
A recruiter decides in about 10 seconds. The hero must answer: who, what role, proof, how to contact.
- Name as ASCII art (decorative, `aria-hidden`) plus a real `<h1>` with the name.
- **Role line**: one specific title, not a list.
  - Temp: "Technical Game Designer · Unity Gameplay Programmer"
- **One-line pitch**, max ~20 words.
  - Temp: "I build game systems end-to-end, from combat and progression to the tools behind them."
- **Proof strip**: 3 facts in a single row, e.g. `13+ GAMES SHIPPED · 1ST PLACE GAMEJAM JAIPUR '26 · 4 YRS UNITY/C#`
- **CTAs**: `[ RESUME.PDF ]` `[ EMAIL ]` `[ ITCH ]` `[ LINKEDIN ]`, rendered as ASCII buttons.
- Small availability line. Temp: "Open to full-time roles · Pune / Mumbai / Hyderabad / Chennai / remote"
- Scroll cue: an ASCII down arrow, animated with `transform` only.

### 2. Work: two columns, Breakdowns | Live Projects
- Desktop: two columns with a vertical ASCII divider (`┊` or `:`), as in the wireframe.
- Mobile: the columns stack (Breakdowns first, then Live). Each column keeps its header.
- Each column header: ASCII-framed label plus a one-line explanation, so recruiters understand the split.
  - Breakdowns: "Deconstructions of shipped games: systems, economy, design intent."
  - Live: "Games I've shipped and maintain."
- **Project card** (same component for both columns, with a `variant` prop):
  ```
  ┌─────────────────────────────────┐
  │ [media: poster/loop, ASCII fx]  │
  │ TITLE                     STATUS│
  │ one-line hook                   │
  │ ROLE · TEAM · DURATION · ENGINE │
  │ ▸ what I built / found (×2–3)   │
  │ [ PLAY ]  [ BREAKDOWN → ]       │
  └─────────────────────────────────┘
  ```
  - The metadata row is fixed-order and fixed-format across every card, so recruiters can compare at a glance.
  - Bullets follow a problem → what I did → outcome pattern, with numbers where possible.
  - The card links to `/work/[slug]` (stub page for now).

### 3. Achievement band: GameJam Jaipur
A full-width, single, high-contrast band (inverted colors: paper on ink).
```
╔══════════════════════════════════════════════╗
║  ★ 1ST PLACE · GAMEJAM JAIPUR · JAN 2026     ║
║  SPICY VENDOR: 24-hr UI resource-mgmt game   ║
║  Role: ___ · Team: ___ · [ PLAY ] [ VIDEO ]  ║
╚══════════════════════════════════════════════╝
```
Keep it to one block. Don't make it a section with cards; it's a trophy shelf, not a gallery.

### 4. Game index: all games
Rendered as a directory listing (`ls -l` style table) with real `<table>` semantics for accessibility:
```
YEAR  TITLE                       ENGINE  TEAM  ROLE              CONTEXT
2026  Spicy Vendor                Unity   _     _                 GameJam Jaipur · 1st
2025  Risky Dungeon               Unity   2     _                 Brackeys Jam 25.2
...
```
- Sorted newest first. Every row links to its itch page. Hover inverts the row.
- Mobile: collapse to TITLE · YEAR · ENGINE plus an expandable row. No horizontal scroll.
- Optional later: filter chips by engine or context. Not in v1.

### 5. Footer / contact
Email (copy-to-clipboard), LinkedIn, itch, resume, location. ASCII sign-off. Last-updated date.

---

## Data model (`src/data/`)

**`work.json`**: featured cards (2 breakdowns + 2 live)
`slug, category ("breakdown"|"live"), title, hook, status, role, team, duration, engine, platform, bullets[], links{play, video, page}, media{poster, loopWebm, loopMp4, alt}`

**`games.json`**: full index
`year, title, engine, team, role, context, itchUrl`

**`profile.json`**: hero and footer
`name, roleLine, pitch, proof[], availability, links{email, linkedin, itch, resume}`

**`achievement.json`**: jam band
`placement, event, date, game, summary, role, team, links{}`

### Temp data
From the current Wix site; Sarbo will correct it. Every placeholder value is marked `"TODO"`.

- **Live (temp)**
  - MonoKill: 1-bit top-down roguelike boomer shooter. Built the combat system, weapon upgrades and progression scaling, enemy and difficulty design, and the procedural dungeon generator.
  - Crumble Chess: Play Store puzzle game. Details TODO.
- **Breakdowns (temp)**
  - Breakdown 01: F2P game breakdown (TODO).
  - Breakdown 02: TODO.
- **Games index (temp, from Wix)**
  - Kitchen Chaos: solo, 4 wk, Unity
  - Risky Dungeon: duo, 1 wk, Unity, Brackeys 25.2
  - Neon Rush: solo, 5 wk, Unity, URP
  - It's Raining Cats and Dogs: team of 8, 1 wk, Godot, Brackeys 24.2, game designer and PM
  - Level 256: duo, 2 days, Unity, custom ASCII shader
  - AntiVirus: solo, 4 wk, Unity
  - Dungeon Escape: TODO
  - My First Platformer: TODO
  - Spicy Vendor: Jaipur 2026
- `itchUrl` = `https://xxsarboxx.itch.io/` + TODO slug for every game. Don't guess slugs.

---

## Phases

**Phase 0 – Setup**
- Astro project, git repo, CLAUDE.md, `design/wireframe.png`, data files with temp data, folder structure.
- Done when: the dev server runs and the data files validate against a schema (Astro content collections + zod).

**Phase 1 – Design tokens and style tile**
- Color tokens, self-hosted subset fonts, `ch`-based spacing scale, type scale.
- Base styles for links, focus ring (`--signal`), and selection color.
- A hidden `/dev/style-tile` page showing all tokens, one card, one button, one ASCII frame, and one table row.
- Review: Sarbo approves the look here before any layout work.

**Phase 2 – Static layout**
- All five sections from the page structure above, rendered from data, no interactivity.
- Components: `AsciiFrame`, `AsciiDivider`, `AsciiButton`, `ProjectCard`, `AchievementBand`, `GameIndex`, `Footer`.
- Done when: the 1440 px and 390 px layouts match the wireframe, there's zero client JS, and Lighthouse a11y = 100.

**Phase 3 – Responsive ASCII**
- Every ASCII art block gets a narrow variant, or is hidden below a breakpoint. Nothing overflows at 360 px.
- Box-drawing frames rebuild to the container width (CSS-drawn borders using the glyph font, not hardcoded strings).

**Phase 4 – Media pipeline**
- Build-time dithering for images (1-bit, Atkinson or Bayer).
- Video loops encoded to webm + mp4, each under ~1.5 MB, with posters.
- Lazy loading, plus pause/play via IntersectionObserver.

**Phase 5 – Signature interaction: ASCII footage**
- Card media renders the gameplay loop as live ASCII on a canvas. On hover or focus (tap on mobile), it cross-fades to the real video.
- Port the idea of Level 256's ASCII shader. That's the story: "the site uses the same technique as my game."
- Algorithm: sample a downscaled video frame → luminance per cell → map to a density character ramp → draw glyphs, using a cached glyph atlas.
- Runs only while the card is on screen, capped at a fixed cell count and ~30 fps, single shared rAF loop.
- Reduced motion: show the static dithered poster, no animation.
- Done when: mobile stays at 60 fps while scrolling, and the JS for this feature is under 10 KB.

**Phase 6 – Detail page stubs**
- `/work/[slug]` generated from `work.json`, with an empty case-study template: Overview · My Role · Systems · Problems & Solutions · Results · Media.
- Not linked as "coming soon". The card link goes live only when the page has content (driven by a flag in the data).

**Phase 7 – Polish and audit**
- Meta and OG image (1-bit ASCII card), favicon, 404 page in ASCII.
- Lighthouse on mobile: perf ≥ 95, a11y 100. Keyboard-only pass. Screen reader pass on the hero and the game index.

**Phase 8 – Deploy**
- GitHub Pages or Netlify, a custom domain, and a redirect from the old Wix site.
