import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

// Any field can hold the literal "TODO" while the real value is unknown.
// Real values are still validated strictly.
const TODO = z.literal('TODO');
const text = z.string().min(1);
const url = z.url().or(TODO);
const count = z.number().int().positive().or(TODO);

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Wraps a single-object JSON file into a one-entry collection,
// so the data file itself stays a plain object.
const single = (id: string) => (raw: string) => [{ id, ...JSON.parse(raw) }];

const work = defineCollection({
  loader: file('src/data/work.json', {
    parser: (raw) =>
      JSON.parse(raw).map((w: { slug: string }, order: number) => ({ id: w.slug, order, ...w })),
  }),
  schema: z.object({
    order: z.number(), // position in the JSON file, added by the parser
    slug: z.string().regex(/^[a-z0-9-]+$/, 'slug: lowercase letters, digits and dashes only'),
    category: z.enum(['breakdown', 'live']),
    title: text,
    hook: text,
    status: text,
    // Optional: leave a field out and it's dropped from the card's metadata row (breakdowns skip them).
    role: text.optional(),
    team: count.optional(),
    duration: text.optional(),
    engine: text.optional(),
    platform: text.optional(),
    // A bullet is plain text, or { "text": "...", "href": "https://..." } to make it a link.
    bullets: z.array(text.or(z.object({ text, href: z.url() }))).max(3).default([]),
    // Every link is optional: leave it out (or "TODO") and its button doesn't render.
    //   play      → playable build (itch, web)
    //   store     → store page; button label comes from the URL (Steam / Play Store / …)
    //   breakdown → external deck or doc (e.g. Canva)
    links: z.object({
      play: url.optional(),
      store: url.optional(),
      breakdown: url.optional(),
      video: url.optional(),
    }),
    // Filenames inside media-src/. The media pipeline turns `poster` into a dithered
    // image and `loop` into webm + mp4. Leave as "TODO" until the files exist.
    // At rest the card shows the dithered poster. On hover/focus/tap it plays `loop` in
    // color, or (no loop) cycles through `slides` in color.
    media: z.object({ poster: text, loop: text, alt: text, slides: z.array(text).optional() }),
    // false → the card doesn't link to /work/[slug] yet (Phase 6 rule).
    hasPage: z.boolean().default(false),
    caseStudy: z
      .object({
        overview: text,
        role: text,
        systems: z.array(z.object({ name: text, body: text })),
        problems: z.array(z.object({ problem: text, solution: text, outcome: text })),
        results: z.array(text),
      })
      .partial()
      .default({}),
  }),
});

const games = defineCollection({
  loader: file('src/data/games.json', {
    parser: (raw) =>
      JSON.parse(raw).map((g: { title: string }, order: number) => ({ id: slugify(g.title), order, ...g })),
  }),
  schema: z.object({
    order: z.number(),
    year: z.number().int().min(2000).max(2100).or(TODO),
    title: text,
    engine: text,
    team: count,
    role: text,
    context: text,
    itchUrl: url,
    duration: text.optional(),
    notes: text.optional(),
  }),
});

const profile = defineCollection({
  loader: file('src/data/profile.json', { parser: single('profile') }),
  schema: z.object({
    name: text,
    roleLine: text,
    pitch: text.refine((s) => s.split(/\s+/).length <= 25, 'pitch: keep it to ~20 words').optional(),
    proof: z.array(text).length(3),
    availability: text,
    location: text,
    links: z.object({
      email: z.email().or(TODO),
      linkedin: url,
      itch: url,
      // Either a full URL or a path into /public, e.g. "/resume.pdf"
      resume: z.string().regex(/^(https?:\/\/|\/)/).or(TODO),
    }),
  }),
});

const achievement = defineCollection({
  loader: file('src/data/achievement.json', { parser: single('achievement') }),
  schema: z.object({
    placement: text,
    event: text,
    date: text,
    game: text,
    summary: text,
    prize: text.optional(), // e.g. "INR 1,00,000" (the body font has no ₹ glyph)
    role: text,
    team: count,
    studio: text.optional(),
    // Filename in media-src/ (dithered by the media pipeline). "TODO" shows a placeholder slot.
    // color: true shows the original colors instead of the 1-bit dither.
    photo: z
      .object({ src: text, alt: text, color: z.boolean().default(false) })
      .default({ src: 'TODO', alt: 'TODO', color: false }),
    links: z.object({ play: url.optional(), video: url.optional(), article: url.optional() }),
  }),
});

const column = z.object({ label: text, blurb: text });
const site = defineCollection({
  loader: file('src/data/site.json', { parser: single('site') }),
  schema: z.object({
    meta: z.object({
      title: text,
      description: text.max(160, 'description: keep under 160 chars for search snippets'),
      siteUrl: url,
    }),
    nav: z.object({ status: text }),
    work: z.object({ title: text, breakdown: column, live: column }),
    index: z.object({ label: text }),
    contact: z.object({ label: text }),
    // `art` is drawn as big ASCII letters (keep it short: 2–6 characters)
    footer: z.object({ signoff: text, art: z.string().min(1).max(6) }),
  }),
});

export const collections = { work, games, profile, achievement, site };
