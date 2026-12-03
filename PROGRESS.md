# Progress log

Last updated: **2026-12-03** · Repo: https://github.com/sarbo-M24/sarbo-M24.github.io (branch `master`; renamed from Portfolio-website)

Read this first when resuming. `CLAUDE.md` = rules, `PLAN.md` = original plan, `README.md` = how to edit content and media.

---

## Where we are

| Phase (PLAN.md) | Status |
|---|---|
| 0 · Setup | ✅ Done |
| 1 · Tokens + style tile | ✅ Done (`/dev/style-tile/`) |
| 2 · Static layout | ✅ Done (built from PLAN.md sketches; there's no `design/wireframe.png`) |
| 3 · Responsive ASCII | ✅ Done (checked 320 → 3440 px, 16 device sizes) |
| 4 · Media pipeline | ✅ Built + tested with a generated clip. **No real media added yet** |
| 5 · ASCII footage | ✅ Built + tested with a generated clip (~1.5 KB gz, about 2.5 ms per frame on desktop) |
| 6 · Detail page stubs | ✅ `/work/[slug]` template, `noindex` until `hasPage: true` |
| 7 · Polish + audit | ✅ OG image, favicons, 404, Lighthouse 100/100/100/100 (mobile + desktop), CLS 0 |
| 8 · Deploy | ✅ **Live at https://sarbo-m24.github.io** (2026-12-03). GitHub Pages via `.github/workflows/deploy.yml`, auto-deploys on every push to `master` |

**Commits**
- `7bbc33e` Build 1-bit ASCII portfolio site (phases 0–7)
- `fd6632c` Add real content, store/breakdown/article links, CRT effects

**Not committed yet:** the jam-band photo slot (`AchievementBand.astro`, `Media.astro`, `content.config.ts`, `achievement.json`) and this file.

---

## 2026-12-03 session (read this, some notes below are older)
- **Hero:** the dungeon map is gone. In its place is the `DonutWindow`: ASCII donut + teapot taking turns (8 s each), ◄ ► arrows to switch, pause button (plain text, accent only on hover). Shapes are precomputed point clouds (`lib/donut.ts`), ~0.05 ms/frame.
- **Card media is hover-only now.** At rest: a static dithered image, nothing plays or downloads. Hovering anywhere on the card (or keyboard focus inside it, or a tap on the media) switches to full color: the video plays (One Bit Kill), or the deck slides cross-fade (Gada, Match Masters, `media.slides` in work.json). Script: `scripts/hover-media.ts`. **The ASCII video renderer was removed** at Sarbo's request (CLAUDE.md still mentions it).
- **Fisheye removed from card media** (still on the donut).
- **One Bit Kill clip:** 0:18–0:28 of the beta run, pre-cut to a 960px master in `media-src/one-bit-kill.mp4`. Clip limit raised to 10 s.
- **Breakdown cards** have no role/team/duration/engine row (those fields are now optional). Bullets can be links (`{ "text", "href" }`).
- **Game index years** for the six undated itch games were estimated from itch's sequential game IDs (AntiVirus 2025 is certain; Dungeon Escape 2024 is the shakiest). Sarbo can correct them.
- Raw originals sit untracked in the repo root (`Gada Electronics/`, `Match master/`, `One Bit Kill.png`, `jaipurgamejam.jpg`); `media-src/` holds the copies the build uses.

---

## Deploy notes
- Every push to `master` builds on GitHub (Node 24 + ffmpeg) and publishes `dist/` to Pages. Check the repo's Actions tab if a push doesn't show up.
- The old 2024 Maze WebGL repo was renamed to `maze`, so it's served at `sarbo-m24.github.io/maze/`. It still has a stray `master` branch (a portfolio copy pushed there by mistake); it's safe to delete.
- No custom domain yet. When one is bought: add it in Settings → Pages, then update `site.json → siteUrl`.

---

## What's built

### Look (changes made after the plan, at Sarbo's request)
- **Dark theme.** The page is paper text on ink. `.invert` blocks (the jam band and the footer) flip to ink on paper. Colors go through role tokens `--bg`/`--fg` (`global.css`), and the raw values stay in `tokens.css`.
- **Accent `--signal`.** Used only as a hover/focus background with ink text (5.3:1). It's never link text, because signal on paper is only 2.6:1. It's also used for the ★, the hand cursor, the card frame on hover and the dot in the crosshair.
- **Fonts.** VGA 8x16 (Oldschool PC Font Pack, CC BY-SA) for headings and glyphs, JetBrains Mono (OFL) for body. Both are self-hosted and subset (~18 KB total). The VGA font is only crisp at multiples of 16px.
- **Name art.** Figlet "ANSI Regular" (solid blocks), switched from "ANSI Shadow" for legibility. It's rendered at build time as SVG traced from the VGA font, because live text showed seams and ClearType fringes at 125% Windows scaling. There are 3 variants (one line / two lines / half size), chosen with container queries. The footer "GG" and the 404 art use the same font.

### Page sections (top → bottom)
1. **Top bar.** Name, numbered jump links (hidden on phones), `■ AVAILABLE FOR HIRE` tag (hidden under 380px).
2. **Hero.** ASCII name, role line, pitch, proof strip, CTA buttons, availability line, scroll cue. On screens ≥1152px it also shows a **procedural dungeon map** (`lib/dungeon.ts`), seeded by build date, so there's a new map every build.
3. **01 // Work.** Breakdowns | Live columns with a `┊` divider, stacked below 1024px. Each `ProjectCard` has a metadata row (role · team · duration · engine), bullets and link buttons.
4. **Jam band** (light block with ░▒▓ dither edges). Title, game, role/team/studio, Play + Article buttons, and a **4:3 photo slot** (placeholder for now).
5. **02 // Game index.** Real `<table>` (rows stack on phones with a `+ details` toggle), game count + year span, and an ASCII bar chart per engine.
6. **03 // Contact** (light footer). Email with a copy button, LinkedIn / itch / resume, location, big "GG", last-updated date.

### Set dressing, motion, effects
- Numbered section headers, ░▒▓ dither bands between dark and light blocks, pixel-art CSS cursors (arrow / accent hand / I-beam / crosshair), `[ ]` brackets that snap in on hover, card frames that turn accent on hover/focus.
- **Motion.** Stepped scroll reveals using CSS scroll-driven animations (Chrome/Edge; other browsers just show the page static). The map scanline, NO SIGNAL jitter, status blink and arrow bob all **stop within ~5s** (WCAG 2.2.2). Everything is off under `prefers-reduced-motion`.
- **CRT.** A static scanline overlay (1×4 ink tile, 14%), off for `prefers-contrast: more` and print. A slight **barrel fisheye** (SVG displacement, 4%) on the map and card media only; text is never distorted.

### Tech
- Astro 7 static build, vanilla CSS, zero client JS on the home page except a tiny inline copy-email script and the ASCII video script (that one loads only when a card has a video).
- All content lives in `src/data/*.json`, validated by zod (`src/content.config.ts`). `"TODO"` is allowed anywhere; real values are strictly checked.
- Build scripts (`npm run build` runs them automatically): `media.mjs` (dither + video encode), `brand.mjs` (OG + favicons), `cursors.mjs`, `crt.mjs`. `fonts.mjs` runs manually.
- Media pipeline: drop files in `media-src/` and reference them by filename in the data. Images become 1-bit Atkinson-dithered PNGs. Videos become webm + mp4 (≤8s, 480px, warns over 1.5 MB) plus a dithered poster. Needs `ffmpeg`.

---

## Content status

**Filled in:** email, LinkedIn, itch, resume (`public/resume.pdf`), both breakdown decks (Gada Electronics, Match Masters), One Bit Kill (Steam link), Crumble Chess (closed beta), jam details + article, all 9 games' itch links / roles / contexts / engines.

**Still TODO (as of 2026-12-03):**
- **Crumble Chess:** more bullets if Sarbo has them; a gameplay clip.
- **One Bit Kill:** decide on the itch page as a second button.
- **site.json:** `siteUrl` (set at deploy).
- **Canva links:** check both new Match Masters links open view-only for strangers (one resolved to /edit).

---

## Open decisions / to-dos for next session

1. **Color photos → recommended: dithered at rest, color on hover/tap/focus** (same pattern as the cards' ASCII → real video). Sarbo hasn't confirmed yet. Would apply to the jam photo and card posters. Needs: the pipeline to also output a lazily loaded color version, plus the cross-fade.
2. **Canva links open in edit mode.** Replace them with view-only / public view links before going live.
3. **Phase 8 deploy: decided GitHub Pages** (2026-12-03), via a workflow file. Wait until Sarbo says deploy, after images and media are sorted. No domain yet, so it starts at `sarbo-m24.github.io/Portfolio-website` (needs Astro `base` set for the subpath); set `site.json → siteUrl` to match. (No Wix redirect needed: Sarbo confirmed 2026-12-03 the old Wix site gets no traffic.)
4. **Things I chose that Sarbo can overrule:**
   - "Developer & Designer" on every game (this replaced "Game Designer & PM" for It's Raining Cats and Dogs) and on both live projects
   - AntiVirus links to the web version, not the demo
   - favicon = "SM" initials
   - the map's "LVL / NEW MAP EVERY BUILD" captions
   - the card frame turns accent on hover
   - fisheye limited to the screen panels
   - the footer and jam band are light blocks
5. **Optional polish noted earlier:**
   - align the first card in both work columns (the blurbs have different lengths)
   - tighten the map frame
   - add One Bit Kill's itch page (`xxsarboxx.itch.io/1bitkill`) as a second button
6. **Test on real devices.** iPhone Safari (no scroll animations or fisheye there, by design) and an Android phone, especially once real video loops exist.

---

## Gotchas for working on this repo (Windows)
- In a fresh PowerShell, refresh PATH before running `node`/`npm`. In bash, prefix `PATH="/c/Program Files/nodejs:$PATH"`.
- **After changing `content.config.ts` or adding new JSON fields, restart `npm run dev`.** The content store caches the old schema and pages throw errors like `Cannot read properties of undefined`.
- `npm run build` runs the media script in `--prod` mode, which deletes the dev test media from `public/media/`. Run `npm run media` (or `npm run dev`) afterwards to get the style-tile test clip back.
- An SVG used as a CSS mask or image needs `xmlns`. Inline SVG doesn't.
- Bitmap glyphs (█ ░ etc.) as live text show seams at fractional DPI. Large ASCII pieces go through `lib/glyphs.ts` → SVG.
- Lighthouse on the Chrome window can be throttled when the window is in the background. Use headless `npx lighthouse@12` against `astro preview` instead.
