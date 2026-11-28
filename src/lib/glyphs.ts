// Build-time helpers that turn VGA-font text into SVG, so large ASCII pieces render
// pixel-exact (no seams or ClearType fringes at fractional display scaling).
import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';

const buf = readFileSync('fonts-src/WebPlus_IBM_VGA_8x16.woff');
const vga = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));

/** Multi-line ASCII → inline SVG in currentColor. size = font px; one glyph cell is size/2 × size. */
export function glyphSvg(art: string, size = 16) {
  const lines = art.split('\n');
  const cols = Math.max(...lines.map((l) => [...l].length));
  const w = (cols * size) / 2;
  const h = lines.length * size;
  const d = lines.map((l, i) => vga.getPath(l, 0, i * size + size * 0.75, size).toPathData(1)).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges" focusable="false" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
  return { cols, rows: lines.length, w, h, svg };
}

/** One glyph as a CSS url() data URI, for repeating mask tiles (e.g. ░▒▓ bands). */
export function glyphTile(ch: string, size = 16) {
  const { svg } = glyphSvg(ch, size);
  return `url("data:image/svg+xml,${encodeURIComponent(svg.replace('currentColor', '#000'))}")`;
}
