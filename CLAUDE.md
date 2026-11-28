# CLAUDE.md: Sarbojit Mandal portfolio

## Who owns what
- I (Sarbo) own design, content, and every aesthetic decision. You own technical execution and technical critique.
- The wireframe is in `design/wireframe.png`. Follow its structure. Don't "improve" the layout or visual direction on your own. If you think something in it is wrong, say so and wait for my call.
- Work one phase of PLAN.md at a time. Use plan mode first for each phase. Stop at the end of each phase so I can review.
- Explain non-obvious technical decisions in one or two lines. No code walls in chat. Describe approaches at the algorithm level unless I ask for code.
- Be blunt. If something is slow, inaccessible, or looks template-y, tell me directly.

## Visual direction (non-negotiable)
- 1-bit: exactly two colors plus one accent. Tokens: `--ink` (dark), `--paper` (light), `--signal` (accent: links, focus, hover only).
  - Placeholder values until I pick final ones from MonoKill's palette: ink `#1a1a1a`, paper `#e8e4d9`, signal `#ff4d2e`.
  - Never use pure #000 or #fff. No gradients, no shadows, no blur, no glassmorphism, no rounded corners.
- ASCII visual language: box-drawing borders, ASCII dividers, ASCII art headers, character-grid alignment.
  - No fake terminal: no "type help", no command prompt navigation, no typing-out animation on body text.
- Type: a bitmap/DOS font for headings and ASCII art (placeholder: a font from the Ultimate Oldschool PC Font Pack, e.g. "Px437 IBM VGA 8x16"). A readable mono for body text (placeholder: JetBrains Mono or IBM Plex Mono). Self-host and subset both.
- Spacing and layout use `ch` and `lh` units so everything snaps to the character grid.
- Images and video are shown 1-bit: dithered images (generated at build time), video gets the ASCII treatment from Phase 5.

## Tech constraints
- Astro, static output. Vanilla CSS with custom properties. No Tailwind, no UI kit, no React unless I approve it for one specific island.
- All content lives in `src/data/*.json` (or content collections). Markup never hardcodes project facts. I edit data, not components.
- JS budget for the home page: under 30 KB gzipped total. Ship zero JS for anything that doesn't need it.
- Only animate `transform` and `opacity`. Respect `prefers-reduced-motion` everywhere.
- Decorative ASCII art gets `aria-hidden="true"` plus a real text label nearby. Screen readers must never read box-drawing characters.
- Video: muted, looping webm and mp4, with a poster image. Loaded lazily, paused when offscreen. Never autoload above the fold except the hero, if I add one.
- Targets: Lighthouse performance ≥ 95, accessibility 100, CLS < 0.05 on mobile.

## Verification
- After each phase, run the dev server. If Chrome integration is connected, open the page and compare it against `design/wireframe.png` at 1440 px and 390 px widths. Report the differences. Don't silently fix layout I didn't ask you to change.
