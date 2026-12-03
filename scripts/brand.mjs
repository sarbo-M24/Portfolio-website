// Phase 7: builds the OG image and favicons from the data + the VGA bitmap font.
// Text is converted to vector paths with opentype.js so rendering never depends on system fonts.
import { readFile, writeFile } from 'node:fs/promises';
import opentype from 'opentype.js';
import figlet from 'figlet';
import sharp from 'sharp';

const buf = await readFile('fonts-src/WebPlus_IBM_VGA_8x16.woff');
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
const profile = JSON.parse(await readFile('src/data/profile.json', 'utf8'));
const tokens = await readFile('src/styles/tokens.css', 'utf8');
const tok = (n) => tokens.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, 'i'))[1];
const INK = tok('ink'), PAPER = tok('paper'), SIGNAL = tok('signal');

/** Lines of monospace text → one SVG path. size must be a multiple of 16 to stay pixel-exact. */
const text = (lines, x, y, size, fill) => {
  const d = [].concat(lines).map((l, i) =>
    font.getPath(l, x, y + i * size + size * 0.75, size).toPathData(2)).join('');
  return `<path fill="${fill}" d="${d}"/>`;
};

// ---- OG image 1200×630
{
  const W = 1200, H = 630, s = 16, cw = s / 2;
  const cols = Math.floor((W - 2 * 24) / cw); // frame inset 24px
  const rows = Math.floor((H - 2 * 15) / s);
  const top = '╔' + '═'.repeat(cols - 2) + '╗';
  const bot = '╚' + '═'.repeat(cols - 2) + '╝';
  const frame = [top, ...Array(rows - 2).fill('║' + ' '.repeat(cols - 2) + '║'), bot];

  const art = figlet.textSync(profile.name.toUpperCase(), { font: 'ANSI Regular' })
    .split('\n').map((l) => l.replace(/\s+$/, '')).filter(Boolean);
  const artW = Math.max(...art.map((l) => [...l].length)) * cw;
  const ax = Math.round((W - artW) / 2 / cw) * cw;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" shape-rendering="crispEdges">
<rect width="100%" height="100%" fill="${INK}"/>
${text(frame, 24, 15, s, PAPER)}
${text(art, ax, 112, s, PAPER)}
${text(profile.roleLine.toUpperCase(), 80, 300, 32, PAPER)}
${profile.pitch ? text(profile.pitch, 80, 368, 16, PAPER) : ''}
${text(profile.proof.join('  ·  '), 80, 440, 16, SIGNAL)}
${text('[ ' + profile.links.itch.replace(/^https?:\/\//, '').replace(/\/$/, '') + ' ]', 80, 520, 16, PAPER)}
</svg>`;
  await sharp(Buffer.from(svg)).png({ palette: true, colours: 4 }).toFile('public/og.png');
  console.log('brand: public/og.png');
}

// ---- favicons: initials in the VGA font, paper on ink
{
  const initials = profile.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">
<rect width="32" height="32" fill="${INK}"/>
${text(initials, (32 - initials.length * 16) / 2, 0, 32, PAPER)}
</svg>`;
  await writeFile('public/favicon.svg', svg);
  await sharp(Buffer.from(svg), { density: 72 }).resize(32, 32, { kernel: 'nearest' }).png().toFile('public/favicon-32.png');
  await sharp(Buffer.from(svg), { density: 72 * 6 }).resize(180, 180, { kernel: 'nearest' }).png().toFile('public/apple-touch-icon.png');
  console.log('brand: favicon.svg, favicon-32.png, apple-touch-icon.png');
}
