// CRT effect assets (run in prebuild; output committed):
//  - public/fx/barrel.png    displacement map for the SVG fisheye filter (R = x offset, G = y offset)
//  - public/fx/scanlines.png 1×4 tile: one ink line every 4px, the rest transparent
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';

await mkdir('public/fx', { recursive: true });

// Barrel distortion: each output pixel samples from a point pulled toward the centre
// by u·r² (u = normalised position in [-1, 1]). Encoded around 128 = "no offset".
const N = 128;
const px = Buffer.alloc(N * N * 3);
for (let y = 0; y < N; y++) {
  for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N * 2 - 1;
    const v = (y + 0.5) / N * 2 - 1;
    const r2 = u * u + v * v; // 0 at centre, 2 at corners
    const dx = -u * r2 / 2; // in [-1, 1]
    const dy = -v * r2 / 2;
    const i = (y * N + x) * 3;
    px[i] = Math.round(128 + dx * 127);
    px[i + 1] = Math.round(128 + dy * 127);
    px[i + 2] = 128;
  }
}
await sharp(px, { raw: { width: N, height: N, channels: 3 } }).png().toFile('public/fx/barrel.png');

// Scanline tile in the --ink colour (never pure black).
const tokens = await readFile('src/styles/tokens.css', 'utf8');
const ink = tokens.match(/--ink:\s*#([0-9a-f]{6})/i)[1].match(/../g).map((h) => parseInt(h, 16));
const tile = Buffer.alloc(1 * 4 * 4); // 1×4 RGBA
tile.set([...ink, 255], 0); // row 0 = line, rows 1–3 transparent
await sharp(tile, { raw: { width: 1, height: 4, channels: 4 } }).png().toFile('public/fx/scanlines.png');

console.log('crt: public/fx/barrel.png, public/fx/scanlines.png');
