import { getCollection, getEntry } from 'astro:content';

export const TODO = 'TODO';
export const isTodo = (v: unknown) => v === TODO;
export const isReal = <T>(v: T | 'TODO' | undefined): v is T => v !== undefined && v !== TODO;

/** Team size as shown in metadata rows. */
export const teamLabel = (team: number | 'TODO') =>
  team === TODO ? TODO : team === 1 ? 'SOLO' : team === 2 ? 'DUO' : `TEAM OF ${team}`;

/** Button label for a store URL. */
export function storeLabel(href: string) {
  const host = new URL(href).hostname;
  if (host.includes('steampowered')) return 'Steam';
  if (host.includes('play.google')) return 'Play Store';
  if (host.includes('apps.apple')) return 'App Store';
  if (host.includes('itch.io')) return 'itch.io';
  return 'Store';
}

export async function getProfile() {
  const e = await getEntry('profile', 'profile');
  if (!e) throw new Error('src/data/profile.json is missing');
  return e.data;
}

export async function getSite() {
  const e = await getEntry('site', 'site');
  if (!e) throw new Error('src/data/site.json is missing');
  return e.data;
}

export async function getAchievement() {
  const e = await getEntry('achievement', 'achievement');
  if (!e) throw new Error('src/data/achievement.json is missing');
  return e.data;
}

export async function getWork() {
  return (await getCollection('work')).map((e) => e.data).sort((a, b) => a.order - b.order);
}

/** Newest first; rows with an unknown year sink to the bottom, keeping file order. */
export async function getGames() {
  const games = (await getCollection('games')).map((e) => e.data);
  const year = (y: number | 'TODO') => (y === TODO ? -Infinity : y);
  return games.sort((a, b) => year(b.year) - year(a.year) || a.order - b.order);
}
