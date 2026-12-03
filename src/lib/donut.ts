// Spinning ASCII shapes (donut, teapot). Used twice: at build time for the static first frame
// (no JS, reduced motion) and in the browser for the animation, so both look identical.
//
// Each shape is sampled ONCE into a point cloud: surface points plus unit normals. Per frame we
// only rotate them (one 3x3 matrix), project with perspective, keep the nearest point per cell
// (z-buffer), and pick a character by how much the surface faces the light. No trig per point.
// Sampling density is ~4 points per character cell, enough to leave no holes at this size.

export const DONUT_W = 24;
export const DONUT_H = 11;
const RAMP = '.,-~:;=!*#$@';
const K2 = 5; // viewer distance
// VGA cells are 8x16, so a cell is twice as tall as wide: scale x by 2 to keep shapes round.
// Fit a radius-3 shape at depth ~K2 to the grid height; 0.8 leaves room for perspective.
const KY = (0.8 * (DONUT_H / 2) * K2) / 3;
const KX = KY * 2;
// Light from above, behind the viewer (same as the classic donut.c): L = n · (0, 1, -1)
const LIGHT = [0, 1, -1] as const;

/** Flat arrays: [x, y, z, nx, ny, nz] per point. */
type Cloud = Float32Array;
type Mat = [number, number, number, number, number, number, number, number, number];

const TAU = Math.PI * 2;
const norm = (x: number, y: number, z: number): [number, number, number] => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

// ---------- shapes ----------

/** Torus: tube radius 1 around a ring of radius 2, ring in the x-z plane. */
function torus(): Cloud {
  const R1 = 1, R2 = 2, NT = 48, NP = 96;
  const out: number[] = [];
  for (let i = 0; i < NT; i++) {
    const t = (i / NT) * TAU, ct = Math.cos(t), st = Math.sin(t);
    for (let j = 0; j < NP; j++) {
      const p = (j / NP) * TAU, cp = Math.cos(p), sp = Math.sin(p);
      const cx = R2 + R1 * ct;
      out.push(cx * cp, R1 * st, cx * sp, ct * cp, st, ct * sp);
    }
  }
  return new Float32Array(out);
}

/** Cubic Bézier in 2D, value and derivative at t. */
function bez(p: number[][], t: number) {
  const u = 1 - t;
  const b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  const d = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t];
  return {
    x: b[0] * p[0][0] + b[1] * p[1][0] + b[2] * p[2][0] + b[3] * p[3][0],
    y: b[0] * p[0][1] + b[1] * p[1][1] + b[2] * p[2][1] + b[3] * p[3][1],
    dx: d[0] * p[0][0] + d[1] * p[1][0] + d[2] * p[2][0] + d[3] * p[3][0],
    dy: d[0] * p[0][1] + d[1] * p[1][1] + d[2] * p[2][1] + d[3] * p[3][1],
  };
}

/** Surface of revolution around the y axis from a Bézier profile [radius, height]. */
function lathe(out: number[], profile: number[][], nT: number, nP: number) {
  for (let i = 0; i <= nT; i++) {
    const { x: r, y, dx: dr, dy } = bez(profile, i / nT);
    for (let j = 0; j < nP; j++) {
      const p = (j / nP) * TAU, cp = Math.cos(p), sp = Math.sin(p);
      // profile tangent (dr, dy) → outward normal (dy, -dr), swept around y
      const [nx, ny, nz] = norm(dy * cp, -dr, dy * sp);
      out.push(r * cp, y, r * sp, nx, ny, nz);
    }
  }
}

/** Tube around a Bézier centerline in the x-y plane, radius tapering r0 → r1. */
function tube(out: number[], center: number[][], r0: number, r1: number, nT: number, nA: number) {
  for (let i = 0; i <= nT; i++) {
    const t = i / nT;
    const { x, y, dx, dy } = bez(center, t);
    const [ux, uy] = norm(-dy, dx, 0); // in-plane normal of the centerline
    const r = r0 + (r1 - r0) * t;
    for (let j = 0; j < nA; j++) {
      const a = (j / nA) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      // ring normal: in-plane normal and the z axis (the curve is planar, so no twisting)
      const nx = ca * ux, ny = ca * uy, nz = sa;
      out.push(x + r * nx, y + r * ny, r * nz, nx, ny, nz);
    }
  }
}

/** A plain teapot: lathed body, base, lid and knob, a tube spout and a tube handle. */
function teapot(): Cloud {
  const out: number[] = [];
  lathe(out, [[1.5, -1.3], [2.35, -1.05], [2.15, 0.95], [1.4, 1.0]], 28, 80); // body
  lathe(out, [[0, -1.3], [0.5, -1.3], [1.0, -1.3], [1.5, -1.3]], 6, 64); // base
  lathe(out, [[1.4, 1.0], [1.3, 1.45], [0.6, 1.5], [0.2, 1.55]], 10, 64); // lid
  lathe(out, [[0.01, 1.5], [0.4, 1.6], [0.4, 1.95], [0.01, 2.0]], 6, 24); // knob
  tube(out, [[1.75, -0.35], [2.55, -0.25], [2.65, 0.75], [3.1, 1.1]], 0.42, 0.17, 18, 16); // spout
  tube(out, [[-1.95, 0.65], [-2.85, 0.95], [-2.95, -0.65], [-1.9, -0.55]], 0.19, 0.19, 18, 12); // handle
  // center vertically and fit to the same size as the donut (radius ~3)
  // (spout reaches farther than the handle, so shift left a little to balance)
  const s = 1.0, dx = -0.08, dy = -0.35;
  for (let i = 0; i < out.length; i += 6) {
    out[i] = (out[i] + dx) * s;
    out[i + 1] = (out[i + 1] + dy) * s;
    out[i + 2] *= s;
  }
  return new Float32Array(out);
}

// ---------- motion ----------

export interface Shape {
  name: string;
  cloud: Cloud;
  /** rotation for animation angles A, B */
  matrix(A: number, B: number): Mat;
}

// p' = Rz(B) · Rx(A) · p: tumbles on two axes (the donut.c motion)
const tumble = (A: number, B: number): Mat => {
  const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
  return [cB, -sB * cA, sB * sA, sB, cB * cA, -cB * sA, 0, sA, cA];
};
// p' = Rx(tilt) · Ry(A) · p: spins upright, tipped toward the viewer so you see the lid
const turntable = (A: number): Mat => {
  const t = -0.45, ct = Math.cos(t), st = Math.sin(t);
  const c = Math.cos(A), s = Math.sin(A);
  return [c, 0, s, st * s, ct, -st * c, -ct * s, st, ct * c];
};

let cache: Shape[] | undefined;
/** Built lazily so the clouds are only computed when something renders. */
export function shapes(): Shape[] {
  return (cache ??= [
    { name: 'Donut', cloud: torus(), matrix: tumble },
    { name: 'Teapot', cloud: teapot(), matrix: (A) => turntable(A * 0.9) },
  ]);
}

// ---------- render ----------

const out = new Array<string>(DONUT_W * DONUT_H);
const zbuf = new Float32Array(DONUT_W * DONUT_H);

export function shapeFrame(shape: Shape, A: number, B: number): string {
  const W = DONUT_W, H = DONUT_H;
  out.fill(' ');
  zbuf.fill(0);
  const m = shape.matrix(A, B);
  const c = shape.cloud;
  for (let i = 0; i < c.length; i += 6) {
    const px = c[i], py = c[i + 1], pz = c[i + 2];
    const z = m[6] * px + m[7] * py + m[8] * pz;
    const ooz = 1 / (K2 + z);
    const x = m[0] * px + m[1] * py + m[2] * pz;
    const y = m[3] * px + m[4] * py + m[5] * pz;
    const xp = Math.floor(W / 2 + KX * ooz * x);
    const yp = Math.floor(H / 2 - KY * ooz * y);
    if (xp < 0 || xp >= W || yp < 0 || yp >= H) continue;
    const nx = c[i + 3], ny = c[i + 4], nz = c[i + 5];
    const L =
      LIGHT[1] * (m[3] * nx + m[4] * ny + m[5] * nz) + LIGHT[2] * (m[6] * nx + m[7] * ny + m[8] * nz);
    const k = xp + yp * W;
    if (L > 0 && ooz > zbuf[k]) {
      zbuf[k] = ooz;
      out[k] = RAMP[Math.min(RAMP.length - 1, Math.floor(L * 8))];
    }
  }
  let s = '';
  for (let r = 0; r < H; r++) s += out.slice(r * W, r * W + W).join('') + (r < H - 1 ? '\n' : '');
  return s;
}

/** The donut on its own (build-time first frame). */
export const donutFrame = (A: number, B: number) => shapeFrame(shapes()[0], A, B);
