// Lookup into the manifest written by scripts/media.mjs.
// Missing manifest (fresh clone before `npm run media`) is treated as "no media".
import { isReal } from './data';

export interface ImageAsset {
  kind: 'image';
  src: string;
  width: number;
  height: number;
  /** full-color WebP, for slots that opt out of the 1-bit dither */
  color?: { src: string; width: number; height: number };
}
export interface VideoAsset {
  kind: 'video';
  webm: string;
  mp4: string;
  poster: string;
  /** full-color poster frame (WebP) */
  colorPoster: string;
  width: number;
  height: number;
}
type Manifest = Record<string, ImageAsset | VideoAsset>;

const files = import.meta.glob<{ default: Manifest }>('../data/media.generated.json', { eager: true });
const manifest: Manifest = Object.values(files)[0]?.default ?? {};

export function image(name: string | undefined): ImageAsset | undefined {
  if (!isReal(name)) return undefined;
  const a = manifest[name];
  if (!a && import.meta.env.DEV) console.warn(`[media] "${name}" not in manifest. Is it in media-src/? Run npm run media.`);
  return a?.kind === 'image' ? a : undefined;
}

export function video(name: string | undefined): VideoAsset | undefined {
  if (!isReal(name)) return undefined;
  const a = manifest[name];
  if (!a && import.meta.env.DEV) console.warn(`[media] "${name}" not in manifest. Is it in media-src/? Run npm run media.`);
  return a?.kind === 'video' ? a : undefined;
}
