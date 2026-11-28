// Tiny roguelike map generator for set dressing (build time only).
// Rooms by rejection sampling, L-shaped corridors between neighbours, walls auto-tiled
// with double-line box drawing from their 4 wall-neighbours. Deterministic per seed.

const mulberry32 = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const ROCK = 0, FLOOR = 1, WALL = 2;
// index = N|E<<1|S<<2|W<<3
const TILE = ['■', '║', '═', '╚', '║', '║', '╔', '╠', '═', '╝', '═', '╩', '╗', '╣', '╦', '╬'];

interface Room { x: number; y: number; w: number; h: number }

export function dungeon(seed: number, W = 46, H = 17) {
  const rnd = mulberry32(seed);
  const int = (n: number) => Math.floor(rnd() * n);
  const g = Array.from({ length: H }, () => Array<number>(W).fill(ROCK));
  const rooms: Room[] = [];

  for (let t = 0; t < 400 && rooms.length < 6; t++) {
    const w = 4 + int(8), h = 3 + int(3);
    const x = 1 + int(W - w - 2), y = 1 + int(H - h - 2);
    const hit = rooms.some((r) => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y);
    if (!hit) rooms.push({ x, y, w, h });
  }
  rooms.sort((a, b) => a.x - b.x);

  const carve = (x: number, y: number) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) g[y][x] = FLOOR; };
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) carve(x, y);

  const centre = (r: Room) => [r.x + (r.w >> 1), r.y + (r.h >> 1)];
  for (let i = 1; i < rooms.length; i++) {
    const [x1, y1] = centre(rooms[i - 1]);
    const [x2, y2] = centre(rooms[i]);
    const hFirst = rnd() < 0.5;
    const [cx, cy] = hFirst ? [x2, y1] : [x1, y2];
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) carve(x, hFirst ? y1 : y2);
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) carve(hFirst ? cx : x1, y);
    void cy;
  }

  // walls: rock touching floor (8-neighbourhood)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (g[y][x] !== ROCK) continue;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          if (g[y + dy]?.[x + dx] === FLOOR) g[y][x] = WALL;
    }

  const out = g.map((row, y) =>
    row.map((c, x) => {
      if (c === FLOOR) return '·';
      if (c === ROCK) return ' ';
      const wall = (xx: number, yy: number) => g[yy]?.[xx] === WALL;
      const fl = (xx: number, yy: number) => g[yy]?.[xx] === FLOOR;
      // Connect to a neighbouring wall only if both border the same floor along that edge.
      // Stops double-thick wall pairs from turning into ╠╦╬ clutter.
      const n = wall(x, y - 1) && (fl(x - 1, y) || fl(x - 1, y - 1) || fl(x + 1, y) || fl(x + 1, y - 1));
      const s = wall(x, y + 1) && (fl(x - 1, y) || fl(x - 1, y + 1) || fl(x + 1, y) || fl(x + 1, y + 1));
      const e = wall(x + 1, y) && (fl(x, y - 1) || fl(x + 1, y - 1) || fl(x, y + 1) || fl(x + 1, y + 1));
      const w = wall(x - 1, y) && (fl(x, y - 1) || fl(x - 1, y - 1) || fl(x, y + 1) || fl(x - 1, y + 1));
      const m = +n | (+e << 1) | (+s << 2) | (+w << 3);
      return TILE[m];
    }),
  );

  // entities, placed inside rooms only
  const place = (ch: string, r: Room) => {
    for (let t = 0; t < 20; t++) {
      const x = r.x + int(r.w), y = r.y + int(r.h);
      if (out[y][x] === '·') { out[y][x] = ch; return; }
    }
  };
  if (rooms.length) {
    const [px, py] = centre(rooms[0]);
    out[py][px] = '☺';
    place('>', rooms[rooms.length - 1]);
    for (const ch of ['♥', '$', 'g', 'r', '♣', '!']) place(ch, rooms[1 + int(Math.max(1, rooms.length - 1))] ?? rooms[0]);
  }
  // trim empty margin rows/columns so the map sits tight in its frame
  let lines = out.map((r) => r.join(''));
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const left = Math.min(...lines.map((l) => l.length - l.trimStart().length));
  lines = lines.map((l) => l.slice(left).trimEnd());
  return { art: lines.join('\n'), rooms: rooms.length };
}
