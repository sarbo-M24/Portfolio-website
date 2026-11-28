// Subsets the source fonts in fonts-src/ into small woff2 files in public/fonts/.
// Run manually after changing the glyph set: `npm run fonts`. The output is committed.
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('');

const ascii = range(0x20, 0x7e);
const latin1 = range(0xa0, 0xff);
const punctuation = range(0x2010, 0x2027) + '€™';
const arrows = range(0x2190, 0x2199);
const boxAndBlocks = range(0x2500, 0x259f);
const shapes = '■□▪▫▲►▼◄▸▹◆◇○●★☆✓✗';
const glyphs = ascii + latin1 + punctuation + arrows + boxAndBlocks + shapes;

const jobs = [
  { src: 'WebPlus_IBM_VGA_8x16.woff', out: 'vga-8x16.woff2' },
  { src: 'JetBrainsMono-Regular.ttf', out: 'jbmono-400.woff2' },
];

await mkdir('public/fonts', { recursive: true });
for (const { src, out } of jobs) {
  const input = await readFile(`fonts-src/${src}`);
  const subset = await subsetFont(input, glyphs, { targetFormat: 'woff2', noLayoutClosure: true, noHinting: true });
  await writeFile(`public/fonts/${out}`, subset);
  console.log(`${out.padEnd(18)} ${(subset.length / 1024).toFixed(1)} KB`);
}
await copyFile('fonts-src/LICENSE-oldschool-pc-fonts.txt', 'public/fonts/LICENSE-oldschool-pc-fonts.txt');
await copyFile('fonts-src/LICENSE-jetbrains-mono.txt', 'public/fonts/LICENSE-jetbrains-mono.txt');
