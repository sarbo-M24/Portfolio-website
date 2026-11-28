// Pixel-art cursors, drawn as character grids and rendered to PNG (1x + 2x) in the token colors.
//   o = --ink outline   x = --paper fill   s = --signal fill   . = transparent
// Ink outline + light fill keeps every cursor visible on both the dark page and light .invert blocks.
// Run: `npm run cursors` (also part of prebuild). Output: public/cursors/, committed.
import { readFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const tokens = await readFile('src/styles/tokens.css', 'utf8');
const tok = (n) => {
  const h = tokens.match(new RegExp(`--${n}:\\s*#([0-9a-f]{6})`, 'i'))[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const PALETTE = { o: tok('ink'), x: tok('paper'), s: tok('signal') };

const cursors = {
  // hotspot = [x, y] in art pixels (1x)
  arrow: {
    hot: [0, 0],
    art: `
o...........
oo..........
oxo.........
oxxo........
oxxxo.......
oxxxxo......
oxxxxxo.....
oxxxxxxo....
oxxxxxxxo...
oxxxxxxxxo..
oxxxxxxxxxo.
oxxxxxxoooo.
oxxxoxxo....
oxxooxxo....
oxo..oxxo...
oo...oxxo...
o.....oxxo..
......oxxo..
.......oo...`,
  },
  pointer: {
    hot: [5, 0],
    art: `
.....oo.........
....osso........
....osso........
....osso........
....ossooo......
....ossossooo...
....ossossossoo.
.oo.ossossossoso
ossosssssssssoso
osssssssssssssso
.osssssssssssso.
..ossssssssssso.
..osssssssssso..
...ossssssssso..
...osssssssso...
....ossssssso...
....ossssssso...
....ooooooooo...`,
  },
  text: {
    hot: [3, 8],
    art: `
ooo.ooo
oxxoxxo
ooxxxoo
..oxo..
..oxo..
..oxo..
..oxo..
..oxo..
..oxo..
..oxo..
..oxo..
..oxo..
..oxo..
ooxxxoo
oxxoxxo
ooo.ooo`,
  },
  crosshair: {
    hot: [7, 7],
    art: `
......ooo......
......oxo......
......oxo......
......oxo......
......oxo......
......ooo......
ooooo.....ooooo
oxxxo..s..oxxxo
ooooo.....ooooo
......ooo......
......oxo......
......oxo......
......oxo......
......oxo......
......ooo......`,
  },
};

await mkdir('public/cursors', { recursive: true });
for (const [name, { art, hot }] of Object.entries(cursors)) {
  const rows = art.trim().split('\n');
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const px = Buffer.alloc(w * h * 4);
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const col = PALETTE[c];
      if (!col) return;
      px.set([...col, 255], (y * w + x) * 4);
    }),
  );
  const img = () => sharp(px, { raw: { width: w, height: h, channels: 4 } });
  await img().png().toFile(`public/cursors/${name}.png`);
  await img().resize(w * 2, h * 2, { kernel: 'nearest' }).png().toFile(`public/cursors/${name}@2x.png`);
  console.log(`cursor: ${name} ${w}×${h} hotspot ${hot.join(',')}`);
}
