/**
 * Card media on demand. At rest every card shows its static dithered poster and nothing plays.
 * Hovering anywhere on the card (mouse), keyboard focus inside it, or a tap on the media
 * (touch toggles) switches it to full color:
 *   video  → loads on first use, plays muted; pauses again on leave
 *   slides → full-color images built on first use, cross-faded on a timer
 * Reduced motion: still switches to color, but shows a single still (color poster / first slide).
 * Leaving the viewport always switches back off.
 */

const SLIDE_MS = 1800;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

interface Item {
  root: HTMLElement;
  on: boolean;
  setOn(on: boolean): void;
}

function videoItem(root: HTMLElement, video: HTMLVideoElement): Item {
  let loaded = false;
  const it: Item = {
    root,
    on: false,
    setOn(on) {
      it.on = on;
      root.classList.toggle('is-on', on);
      if (!on) return video.pause();
      if (reduce.matches) return; // color poster only
      if (!loaded) {
        loaded = true;
        const { webm, mp4 } = video.dataset;
        for (const [src, type] of [[webm, 'video/webm'], [mp4, 'video/mp4']] as const) {
          if (!src) continue;
          const s = document.createElement('source');
          s.src = src;
          s.type = type;
          video.append(s);
        }
        video.load();
      }
      video.play().catch(() => {});
    },
  };
  return it;
}

function slidesItem(root: HTMLElement, srcs: string[]): Item {
  const stage = root.querySelector<HTMLElement>('.media__slides')!;
  let imgs: HTMLImageElement[] = [];
  let i = 0;
  let timer = 0;
  const show = (n: number) => imgs.forEach((im, k) => im.classList.toggle('is-shown', k === n));
  const it: Item = {
    root,
    on: false,
    setOn(on) {
      it.on = on;
      root.classList.toggle('is-on', on);
      clearInterval(timer);
      if (!on) {
        // fade the last slide out, then rewind so the next hover starts at slide 1
        i = 0;
        return;
      }
      if (!imgs.length) {
        imgs = srcs.map((src) => {
          const im = new Image();
          im.src = src;
          im.alt = '';
          im.decoding = 'async';
          im.className = 'media__slide';
          stage.append(im);
          return im;
        });
      }
      show(i);
      if (reduce.matches || imgs.length < 2) return;
      timer = window.setInterval(() => show((i = (i + 1) % imgs.length)), SLIDE_MS);
    },
  };
  return it;
}

const items = new Map<Element, Item>();

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const it = items.get(e.target);
    if (it && !e.isIntersecting && it.on) it.setOn(false);
  }
});

for (const root of document.querySelectorAll<HTMLElement>('[data-hover-media]')) {
  const video = root.querySelector('video');
  const slides = root.dataset.slides ? (JSON.parse(root.dataset.slides) as string[]) : [];
  const it = video ? videoItem(root, video) : slides.length ? slidesItem(root, slides) : null;
  if (!it) continue;
  items.set(root, it);
  io.observe(root);

  // The trigger area is the whole project card, not just the image (detail pages: the media itself).
  const card = root.closest<HTMLElement>('.card') ?? root;
  card.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && it.setOn(true));
  card.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && it.setOn(false));
  // keyboard focus anywhere in the card (media, title link, buttons); a tap also focuses,
  // so only :focus-visible counts, and the pointerup toggle below handles taps
  card.addEventListener('focusin', (e) => (e.target as Element).matches(':focus-visible') && it.setOn(true));
  card.addEventListener('focusout', (e) => !card.contains(e.relatedTarget as Node | null) && it.setOn(false));
  // touch / pen: tapping the media toggles (taps on the card's links just follow the link)
  root.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && it.setOn(!it.on));
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) for (const it of items.values()) if (it.on) it.setOn(false);
});
