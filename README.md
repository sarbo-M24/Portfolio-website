# Portfolio

Astro, static output. See `CLAUDE.md` for rules and `PLAN.md` for the build plan.

## Run

```
npm install
npm run dev        # http://localhost:4321  (also runs the media pipeline)
npm run build      # → dist/  (media in --prod mode, then OG image + favicons)
npm run check      # types + data validation
```

## Editing content

All content lives in `src/data/`. Every placeholder is the literal string `"TODO"`.
The build fails with a readable error if a value has the wrong shape (bad URL, unknown category, etc.).

| File | What |
|---|---|
| `profile.json` | hero + footer: name, role line, pitch, 3 proof facts, links |
| `work.json` | the 4 featured cards. `category` is `breakdown` or `live`. Order in the file = order on the page |
| `games.json` | game index. Sorted by year automatically; `"TODO"` years sink to the bottom |
| `achievement.json` | the jam band |
| `site.json` | page title/description, column labels + blurbs, footer sign-off, `siteUrl` (set when deploying) |

- A real link turns a struck-through `[ PLAY ]` / `[ EMAIL ]` into a live button. `"TODO"` keeps it inert.
- Card → detail page: set `"hasPage": true` and fill `caseStudy` in `work.json`. Until then the card doesn't link
  and `/work/<slug>/` is `noindex`.
- `resume`: drop the PDF at `public/resume.pdf` and set `"resume": "/resume.pdf"`.

## Media

1. Put source files in `media-src/` (committed).
2. Reference them by filename in `work.json` → `media.poster` (image) / `media.loop` (video), plus `media.alt`.
3. `npm run dev` / `npm run build` generates:
   - images → 1-bit Atkinson-dithered PNG in `--ink`/`--paper` (480 px wide)
   - videos → muted webm + mp4, ≤ 8 s, 24 fps, 480 px, plus a dithered poster. Warns if a file is over 1.5 MB.
   - needs `ffmpeg` on PATH for video
4. A card with a `loop` renders it as live ASCII; hover/focus/tap cross-fades to the real footage.

`npm run media:test` creates `_`-prefixed test media for `/dev/style-tile/` (skipped in production builds).

## Fonts

Subset from `fonts-src/` into `public/fonts/` with `npm run fonts` (only needed when the glyph set changes).
VGA 8x16 from the Ultimate Oldschool PC Font Pack (CC BY-SA 4.0, VileR), JetBrains Mono (OFL).
Licenses ship in `public/fonts/`.
