// Pixel-art icons for buttons. One icon pixel = one VGA font pixel (1/16 em), and each
// grid is 10 rows, the font's cap height, so icons sit on the same bitmap grid as the
// letters. Grids are traced to one SVG path at build time (one rect run per row segment).

const GRIDS = {
  // page with a folded corner and text lines
  resume: `
#####...
#...##..
#...#.#.
#...####
#......#
#.####.#
#......#
#.####.#
#......#
########`,
  // envelope with the flap's V
  email: `
..........
##########
##......##
#.#....#.#
#..#..#..#
#...##...#
#........#
#........#
##########
..........`,
  // gamepad: d-pad left, four buttons right, grips below (itch.io = games)
  itch: `
...........
...........
.#########.
##.#####.##
#...###.#.#
##.#####.##
###########
####...####
###.....###
...........`,
  // "in" knocked out of a filled square
  linkedin: `
.........
#########
##.######
#########
##.#...##
##.#.##.#
##.#.##.#
##.#.##.#
##.#.##.#
#########`,
} as const;

export type IconName = keyof typeof GRIDS;

export interface PixelIcon {
  w: number;
  h: number;
  d: string;
}

function trace(grid: string): PixelIcon {
  const rows = grid.trim().split('\n');
  const w = Math.max(...rows.map((r) => r.length));
  let d = '';
  rows.forEach((row, y) => {
    for (const m of row.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`;
  });
  return { w, h: rows.length, d };
}

export const ICONS = Object.fromEntries(
  Object.entries(GRIDS).map(([k, g]) => [k, trace(g)]),
) as Record<IconName, PixelIcon>;
