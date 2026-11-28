/**
 * Phase 4 + 5: lazy video loops rendered as live ASCII.
 *
 * Per frame, for each on-screen card: draw the video into a tiny sampler canvas
 * (one pixel per character cell), read luminance per cell, map it onto a density
 * ramp, and blit that glyph from a pre-rendered atlas. One shared rAF loop, capped
 * at ~30 fps and a fixed number of columns. Hover/focus/tap cross-fades to the real video.
 * Reduced motion: nothing runs, the dithered poster stays.
 */

const RAMP = ' .:-=+*#%@';
const MAX_COLS = 72;
const FRAME_MS = 1000 / 30;

interface Item {
  root: HTMLElement;
  video: HTMLVideoElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  visible: boolean;
  loaded: boolean;
  real: boolean;
  cols: number;
  rows: number;
  cell: number; // cell width in device px; height is 2×
  out?: ImageData;
}

const items = new Map<Element, Item>();
// Glyphs in the text color on the page background (resolved from the color roles).
const root = getComputedStyle(document.body);
const INK = root.color || '#e8e4d9';
const PAPER = root.backgroundColor || '#1a1a1a';

const sampler = document.createElement('canvas');
const sctx = sampler.getContext('2d', { willReadFrequently: true })!;

// One atlas per cell size: a single row of ramp glyphs, ink on paper, kept as raw pixels
// so frames are composed with plain array copies instead of ~1000 drawImage calls.
const atlases = new Map<number, Uint32Array>();
function atlas(cell: number) {
  let px = atlases.get(cell);
  if (px) return px;
  const a = document.createElement('canvas');
  a.width = cell * RAMP.length;
  a.height = cell * 2;
  const g = a.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, a.width, a.height);
  g.fillStyle = INK;
  g.font = `${cell * 2}px "VGA 8x16", monospace`; // VGA glyphs are exactly 1:2
  g.textBaseline = 'top';
  for (let i = 0; i < RAMP.length; i++) g.fillText(RAMP[i], i * cell, 0);
  px = new Uint32Array(g.getImageData(0, 0, a.width, a.height).data.buffer);
  atlases.set(cell, px);
  return px;
}

function layout(it: Item) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.round(it.canvas.clientWidth * dpr);
  const h = Math.round(it.canvas.clientHeight * dpr);
  if (!w || !h) return;
  it.cell = Math.max(4, Math.ceil(w / MAX_COLS));
  it.cols = Math.ceil(w / it.cell);
  it.rows = Math.ceil(h / (it.cell * 2));
  // canvas is whole cells; CSS object-fit: cover trims the overhang
  it.canvas.width = it.cols * it.cell;
  it.canvas.height = it.rows * it.cell * 2;
  it.out = it.ctx.createImageData(it.canvas.width, it.canvas.height);
}

function draw(it: Item) {
  const v = it.video;
  if (v.readyState < 2 || !it.cols) return;
  const { cols, rows, cell, ctx } = it;

  // object-fit: cover crop, sampled at 1px per cell (cells are 1:2, so halve vertical density)
  const target = cols / (rows * 2);
  const src = v.videoWidth / v.videoHeight;
  let sw = v.videoWidth, sh = v.videoHeight, sx = 0, sy = 0;
  if (src > target) { sw = sh * target; sx = (v.videoWidth - sw) / 2; }
  else { sh = sw / target; sy = (v.videoHeight - sh) / 2; }

  if (sampler.width !== cols) sampler.width = cols;
  if (sampler.height !== rows) sampler.height = rows;
  sctx.drawImage(v, sx, sy, sw, sh, 0, 0, cols, rows);
  const px = sctx.getImageData(0, 0, cols, rows).data;

  const atlasPx = atlas(cell);
  const out = new Uint32Array(it.out!.data.buffer);
  const ch = cell * 2;
  const aw = cell * RAMP.length; // atlas row stride
  const ow = cols * cell; // output row stride
  const top = RAMP.length - 1;
  for (let y = 0, p = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++, p += 4) {
      const lum = (0.2126 * px[p] + 0.7152 * px[p + 1] + 0.0722 * px[p + 2]) / 255;
      const g = Math.round((1 - lum) * top) * cell; // dark → dense ink
      let o = y * ch * ow + x * cell;
      for (let r = 0, s = g; r < ch; r++, o += ow, s += aw) {
        for (let c = 0; c < cell; c++) out[o + c] = atlasPx[s + c];
      }
    }
  }
  ctx.putImageData(it.out!, 0, 0);
  if (!it.root.classList.contains('is-ascii')) it.root.classList.add('is-ascii');
}

let raf = 0;
let last = 0;
function tick(t: number) {
  raf = 0;
  let any = false;
  if (t - last >= FRAME_MS) {
    last = t;
    for (const it of items.values()) if (it.visible && !it.real) draw(it);
  }
  for (const it of items.values()) if (it.visible) any = true;
  if (any) raf = requestAnimationFrame(tick);
}
const start = () => { if (!raf) raf = requestAnimationFrame(tick); };

function load(it: Item) {
  if (it.loaded) return;
  it.loaded = true;
  const { webm, mp4 } = it.video.dataset;
  for (const [src, type] of [[webm, 'video/webm'], [mp4, 'video/mp4']] as const) {
    if (!src) continue;
    const s = document.createElement('source');
    s.src = src;
    s.type = type;
    it.video.append(s);
  }
  it.video.load();
}

const play = (it: Item) => it.video.play().catch(() => {});

function setReal(it: Item, on: boolean) {
  it.real = on;
  it.root.classList.toggle('is-real', on);
}

const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      const it = items.get(e.target);
      if (!it) continue;
      it.visible = e.isIntersecting;
      if (it.visible) {
        load(it);
        play(it);
        start();
      } else {
        it.video.pause();
      }
    }
  },
  { rootMargin: '100px 0px' },
);

const ro = new ResizeObserver((entries) => {
  for (const e of entries) {
    const it = items.get(e.target.parentElement!);
    if (it) layout(it);
  }
});

async function init() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const roots = document.querySelectorAll<HTMLElement>('[data-ascii-media]');
  if (!roots.length) return;
  try {
    await document.fonts.load('32px "VGA 8x16"');
  } catch {}

  for (const el of roots) {
    const video = el.querySelector('video');
    const canvas = el.querySelector('canvas');
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!video || !canvas || !ctx) continue;
    const it: Item = { root: el, video, canvas, ctx, visible: false, loaded: false, real: false, cols: 0, rows: 0, cell: 0 };
    items.set(el, it);
    layout(it);
    io.observe(el);
    ro.observe(canvas);

    el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && setReal(it, true));
    el.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && setReal(it, false));
    el.addEventListener('focus', () => setReal(it, true));
    el.addEventListener('blur', () => setReal(it, false));
    // touch: tap toggles between ASCII and the real footage
    el.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && setReal(it, !it.real));
  }

  document.addEventListener('visibilitychange', () => {
    for (const it of items.values()) {
      if (document.hidden) it.video.pause();
      else if (it.visible) play(it);
    }
    if (!document.hidden) start();
  });
}

init();
