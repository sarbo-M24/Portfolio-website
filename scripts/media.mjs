// Media pipeline (Phase 4). Reads media-src/, writes public/media/ + src/data/media.generated.json.
//
//   images (png/jpg/webp/gif) → resized, 1-bit Atkinson-dithered PNG in --ink / --paper,
//                               plus a color WebP for slots that opt out of the dither
//   videos (mp4/mov/webm/mkv) → muted webm (VP9) + mp4 (H.264) loops, ≤ 10 s, plus a dithered poster
//                               and a color poster (shown under the video while it starts, and for reduced motion)
//
// Outputs are cached: a file is only re-encoded when its source is newer.
// Files starting with "_" are dev-only test media and are skipped with --prod.
import { readFile, writeFile, readdir, mkdir, stat, rm } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'media-src';
const OUT = 'public/media';
const MANIFEST = 'src/data/media.generated.json';
const PROD = process.argv.includes('--prod');

const IMAGE_W = 480; // dithered output width; displayed with image-rendering: pixelated
const COLOR_W = 960; // color version (for photos shown in color): 2x the ~420px slot for retina
const VIDEO_W = 480;
const VIDEO_MAX_S = 10; // Sarbo picked 10 s for One Bit Kill (2026-12-03)
const VIDEO_FPS = 24;
const BUDGET = 1.5 * 1024 * 1024;

const IMG = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const VID = new Set(['.mp4', '.mov', '.webm', '.mkv']);

// --- colors come from the CSS tokens so the dither always matches the site
const tokens = await readFile('src/styles/tokens.css', 'utf8');
const hex = (name) => {
  const m = tokens.match(new RegExp(`--${name}:\\s*#([0-9a-f]{6})`, 'i'));
  if (!m) throw new Error(`tokens.css: --${name} must be a 6-digit hex value`);
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
};
const INK = hex('ink');
const PAPER = hex('paper');

// --- Atkinson dithering: diffuses 6/8 of the error to six neighbours.
// Loses a little shadow/highlight detail on purpose, which reads well at 1-bit.
async function dither(input, outFile) {
  const { data, info } = await sharp(input)
    .resize({ width: IMAGE_W, withoutEnlargement: true })
    .greyscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < lum.length; i++) lum[i] = data[i * info.channels];

  const out = Buffer.alloc(w * h * 3);
  const spread = [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const old = lum[i];
      const on = old >= 128;
      const err = (old - (on ? 255 : 0)) / 8;
      for (const [dx, dy] of spread) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < w && ny < h) lum[ny * w + nx] += err;
      }
      const c = on ? PAPER : INK;
      out[i * 3] = c[0];
      out[i * 3 + 1] = c[1];
      out[i * 3 + 2] = c[2];
    }
  }
  await sharp(out, { raw: { width: w, height: h, channels: 3 } })
    .png({ palette: true, colours: 2, compressionLevel: 9 })
    .toFile(outFile);
  return { width: w, height: h };
}

const newer = async (src, ...outs) => {
  const s = (await stat(src)).mtimeMs;
  for (const o of outs) {
    try {
      if ((await stat(o)).mtimeMs < s) return true;
    } catch {
      return true;
    }
  }
  return false;
};

const hasFfmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
const ff = (args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' });

async function encodeVideo(src, base) {
  const webm = path.join(OUT, `${base}.webm`);
  const mp4 = path.join(OUT, `${base}.mp4`);
  const posterRaw = path.join(OUT, `${base}.poster-src.png`);
  const poster = path.join(OUT, `${base}.poster.png`);
  const colorPoster = path.join(OUT, `${base}.poster.webp`);
  const vf = `fps=${VIDEO_FPS},scale=${VIDEO_W}:-2:flags=lanczos`;
  if (await newer(src, webm, mp4, poster, colorPoster)) {
    console.log(`  encoding ${path.basename(src)} …`);
    ff(['-i', src, '-t', `${VIDEO_MAX_S}`, '-an', '-vf', vf, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '42', '-row-mt', '1', '-deadline', 'good', webm]);
    ff(['-i', src, '-t', `${VIDEO_MAX_S}`, '-an', '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
    ff(['-ss', '0.5', '-i', src, '-frames:v', '1', '-vf', `scale=${VIDEO_W}:-2`, posterRaw]);
    await dither(posterRaw, poster);
    await sharp(posterRaw).webp({ quality: 80 }).toFile(colorPoster);
    await rm(posterRaw);
  }
  for (const f of [webm, mp4]) {
    const { size } = await stat(f);
    if (size > BUDGET) console.warn(`  ⚠ ${path.basename(f)} is ${(size / 1048576).toFixed(2)} MB (budget 1.5 MB). Trim or simplify the clip.`);
  }
  const meta = await sharp(poster).metadata();
  return {
    kind: 'video',
    webm: `/media/${base}.webm`,
    mp4: `/media/${base}.mp4`,
    poster: `/media/${base}.poster.png`,
    colorPoster: `/media/${base}.poster.webp`,
    width: meta.width,
    height: meta.height,
  };
}

// --- run
await mkdir(OUT, { recursive: true });
await mkdir(SRC, { recursive: true });
const manifest = {};
const keep = new Set();
const files = (await readdir(SRC)).filter((f) => !f.startsWith('.')).sort();

for (const file of files) {
  if (PROD && file.startsWith('_')) continue;
  const ext = path.extname(file).toLowerCase();
  const base = path.basename(file, path.extname(file)).toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
  const src = path.join(SRC, file);

  if (IMG.has(ext)) {
    const out = path.join(OUT, `${base}.png`);
    const colorOut = path.join(OUT, `${base}.color.webp`);
    if (await newer(src, out)) {
      console.log(`  dithering ${file}`);
      await dither(src, out);
    }
    if (await newer(src, colorOut)) {
      await sharp(src).resize({ width: COLOR_W, withoutEnlargement: true }).webp({ quality: 78 }).toFile(colorOut);
    }
    const m = await sharp(out).metadata();
    const c = await sharp(colorOut).metadata();
    manifest[file] = {
      kind: 'image',
      src: `/media/${base}.png`,
      width: m.width,
      height: m.height,
      color: { src: `/media/${base}.color.webp`, width: c.width, height: c.height },
    };
    keep.add(`${base}.png`);
    keep.add(`${base}.color.webp`);
  } else if (VID.has(ext)) {
    if (!hasFfmpeg) {
      console.warn(`  ⚠ ffmpeg not found on PATH, skipping ${file}`);
      continue;
    }
    manifest[file] = await encodeVideo(src, base);
    for (const s of ['.webm', '.mp4', '.poster.png', '.poster.webp']) keep.add(base + s);
  }
}

// remove outputs whose source is gone (or dev-only in --prod)
for (const f of await readdir(OUT)) if (!keep.has(f)) await rm(path.join(OUT, f));

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`media: ${Object.keys(manifest).length} asset(s)${PROD ? ' (prod)' : ''}`);
