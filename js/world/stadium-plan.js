// The stadium on top of the building, bays 15-17: numbers, and the floors and walls a visitor meets.
//
// Idea. The roof of the city has cracked like dry ground, and the cracks have filled with crystal. Plates of stone lie level
// with the roof gardens on both sides; round the opening, and where the canyon breaks off at the two ends, the plates are
// glass and run down as columns, like basalt turned to light. The same pattern, dropped straight down, colours the seats.
// Under it is a football ground of 46,000 seats in two steep tiers, as tight to the grass as the 195 m between the outer
// walls allow. The pitch lies 416 m up, on a deck over the level 4 boulevards, which run on underneath with their shuttles.
// From the canyon at either end a flight of steps climbs to it between the hanging columns.
// The pattern follows the one published picture of the scheme; everything inside is ours, since no plans were published.
// Local metres: x from the middle of bay 16, y absolute, z across. A pitch is 105 x 68 m.
import { BAY } from '../config.js';
import { rng } from '../core/rng.js';
import { STADIUM } from '../layout.js';

export const CX = STADIUM.bays[1] * BAY, LONG = 210, P = 416, ROOF = 500, PROM = 446, WIDE = 97;
export const A = 66, B = 46, R0 = 10;      // the first row: half length, half width, corner radius
/** Tiers: d0 first row's distance from that line, rows, tread, y of the first row, rise of the first and of the last row. */
const tier = (d0, rows, tread, y0, r0, r1) => { const y = [y0]; for (let k = 1; k < rows; k++) y.push(y[k - 1] + r0 + (r1 - r0) * k / rows); return { d0, rows, tread, y, d1: d0 + rows * tread }; };
export const TIERS = [tier(0, 24, .85, P + 1.2, .28, .42), tier(20, 25, .8, P + 16, .50, .60)];
export const BACK1 = TIERS[0].d1, RING = 49, GAP_END = 3.2, GAP_SIDE = 3.5;
export const STEPS = { x0: 155, x1: 205, half: 21, y0: 401.35 }, FLIGHT = { x0: 119, x1: 124, z0: 10, z1: 69 }, LAND = { x0: 99, x1: 124, z0: 69, z1: 76 };

/** Columns in the foyers: x, z, radius. */
export const PILLARS = [-1, 1].flatMap(s => [-1, 1].flatMap(t => [[146, 38, 1.5], [176, 44, 1.8], [198, 62, 1.4], [150, 70, 1.9], [178, 82, 1.5], [133, 52, 1.2]].map(([x, z, r]) => [s * x, t * z, r])));
/** Steps from the landing down to the boulevards: how far they reach. */
export const SIDE = 5;

/** Where a point lies against the first row: d metres outside it; outward direction; s along the straight or the angle in a corner. */
export function place(x, z) {
  const ax = Math.abs(x), az = Math.abs(z), cx = A - R0, cz = B - R0;
  if (ax > cx && az > cz) { const u = ax - cx, v = az - cz, r = Math.hypot(u, v) || 1e-6; return { d: r - R0, corner: true, a: Math.atan2(v, u), r, side: 0 }; }
  return ax - A > az - B ? { d: ax - A, corner: false, s: z, side: 1 } : { d: az - B, corner: false, s: x, side: 2 };
}
const LONGWAYS = [7, 21, 35, 49], ENDWAYS = [7, 21], TURNS = [0, .5236, 1.0472, 1.5708];
/** Metres to the middle of the nearest stepped aisle. */
export function toAisle(q) { let m = 99; if (q.corner) for (const t of TURNS) m = Math.min(m, Math.abs(q.r * Math.sin(q.a - t))); else { const a = Math.abs(q.s); for (const t of q.side === 2 ? LONGWAYS : ENDWAYS) m = Math.min(m, Math.abs(a - t)); if (!q.corner) m = Math.min(m, Math.abs(a - (q.side === 2 ? A : B) + R0)); } return m; }
export const AISLE = .62;
/** Doorways in the stands, halfway between two aisles: [side 1 end | 2 long | 0 corner, where]. */
export const MOUTHS = [[2, 14], [2, 42], [1, 14], [0, .7854]], MOUTH = { half: 1.7, rows: [[9, 13], [7, 11]] };
export function inMouth(q, t, row) { const [a, b] = MOUTH.rows[t]; if (row < a || row > b) return false; for (const [side, at] of MOUTHS) if (q.corner ? side === 0 && Math.abs(q.r * Math.sin(q.a - at)) < MOUTH.half : side === q.side && Math.abs(Math.abs(q.s) - at) < MOUTH.half) return true; return false; }
/** The way in at both ends, and the players' way on the south side. */
export const inGap = (x, z) => Math.abs(z) < GAP_END && Math.abs(x) > A - 1 && Math.abs(x) < A + RING + 4 || Math.abs(x) < GAP_SIDE && z > B - 1 && z < B + 26;

// ------------------------------------------------------------------ the cracks: cells round seeds
const open = (x, z) => Math.max(Math.abs(x) - 76, Math.abs(z) - 39, (Math.abs(x) + Math.abs(z) * 1.3 - 112) * .61);      // below 0 over the pitch
const notch = (x, z) => { const ax = Math.abs(x), w = 27 + 1.5 * Math.sin(ax); return Math.abs(z) < w ? ax - (x > 0 ? 176 : 170) - 9 * Math.cos(z * .17 + (x > 0 ? 1 : 2.4)) : -99; };      // above 0 over the canyon at the ends
function seeds() {
  const r = rng(2034, 16), all = [], far = (x, z, m) => all.every(q => Math.hypot(q.x - x, q.z - z) > m);
  for (let k = 0; k < 9000; k++) { const x = r.range(-214, 214), z = r.range(-99, 99), o = open(x, z), e = notch(x, z), fine = Math.abs(o) < 15 || Math.abs(e) < 15 && Math.abs(z) < 34, m = fine ? 9.5 : 18.5; if (far(x, z, m * r.range(.92, 1.12))) all.push({ x, z, o, e }); }
  for (const q of all) {
    q.hole = q.o < 0 || q.e > 0; q.r = r(); q.t = r();
    q.kind = q.hole ? 'hole' : q.o < 11 ? 'crown' : q.e > -13 && Math.abs(q.z) < 36 ? 'end' : q.r < .13 || Math.abs(q.z) > 84 && q.r < .34 || q.e > -26 && Math.abs(q.z) < 40 && q.r < .5 ? 'edge' : 'stone';
    // how far down it reaches, and the slant of its foot
    q.deep = q.kind === 'crown' ? 24 + 19 * q.t : q.kind === 'end' ? 34 + 40 * q.t * q.t : q.kind === 'edge' ? 16 + 12 * q.t : 5 + 11 * q.t; q.gx = (r() - .5) * .5; q.gz = (r() - .5) * .5;
  }
  return all;
}
export const SEEDS = seeds();
/** The two nearest seeds and the distance to the crack between them. */
export function crack(x, z) { let a = null, b = null, da = 1e9, db = 1e9; for (const q of SEEDS) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < da) { b = a; db = da; a = q; da = d; } else if (d < db) { b = q; db = d; } } return { cell: a, d: (db - da) / (2 * Math.hypot(a.x - b.x, a.z - b.z)) }; }
/** The cells as polygons, corners in order, drawn in by `inset` metres. */
export function cells(all = false) {
  // where the canyon's gap ends, what lies beyond its straight sides still belongs to the roof
  return SEEDS.flatMap(q => all || !q.hole ? [[q, 0]] : q.e > 0 ? [[q, -1], [q, 1]] : []).map(([q, side]) => {
    let p = [[-211.5, -WIDE - .3], [211.5, -WIDE - .3], [211.5, WIDE + .3], [-211.5, WIDE + .3]]; const cut = (nx, nz, c) => { const out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = a[0] * nx + a[1] * nz - c, db = b[0] * nx + b[1] * nz - c; if (da <= 0) out.push(a); if (da < 0 !== db < 0 && da !== db) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } p = out; };
    if (side) cut(0, -side, -26.4);
    for (const o of SEEDS) { const dx = o.x - q.x, dz = o.z - q.z, L = Math.hypot(dx, dz); if (o === q || L > 70) continue; cut(dx / L, dz / L, ((o.x + q.x) / 2 * dx + (o.z + q.z) / 2 * dz) / L); }
    return { q: side ? { ...q, kind: 'edge', deep: 14 + 16 * q.t, x: p.length ? p[0][0] : q.x, z: side * 30 } : q, p: p.filter((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > .35; }) };
  }).filter(c => c.p.length > 2);
}
export function inset(p, by) { const n = p.length, L = p.map((a, i) => { const b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return { x: a[0] - dz / l * by, z: a[1] + dx / l * by, dx: dx / l, dz: dz / l }; }); return L.map((b, i) => { const a = L[(i + n - 1) % n], k = a.dx * b.dz - a.dz * b.dx; if (Math.abs(k) < .02) return [b.x, b.z]; const t = ((b.x - a.x) * b.dz - (b.z - a.z) * b.dx) / k; return [a.x + a.dx * t, a.z + a.dz * t]; }); }

// ------------------------------------------------------------------ floors and walls
const lerp = (a, b, t) => a + (b - a) * t;
function onTier(T, q, smooth) { const u = (q.d - T.d0) / T.tread, j = Math.min(T.rows - 1, Math.max(0, Math.floor(u))); return smooth ? lerp(T.y[j], T.y[j + 1] ?? T.y[j] + .6, Math.min(1, u - j)) : T.y[j]; }
/** Every floor over or under a point, lowest first. */
export function floors(x, z) {
  const ax = Math.abs(x), az = Math.abs(z), f = []; if (ax > LONG || az > WIDE) return f;
  if (ax > STEPS.x0 && az < 26.4) { if (ax > STEPS.x1) f.push(STEPS.y0); else if (az < STEPS.half) f.push(lerp(P, STEPS.y0, (ax - STEPS.x0) / (STEPS.x1 - STEPS.x0))); }
  else {
    if (ax >= STEPS.x1 && az < 27.4 + SIDE) f.push(az < 27.4 ? STEPS.y0 : lerp(STEPS.y0, 400, (az - 27.4) / SIDE));
    const q = place(x, z), aisle = toAisle(q) < AISLE; f.push(P);
    if (!inGap(x, z)) { if (q.d >= 0 && q.d < BACK1) f[0] = onTier(TIERS[0], q, aisle); else if (q.d > -1.6 && q.d < 0 && aisle) f[0] = P + 1.2 * (1 + q.d / 1.6); }
    const T = TIERS[1]; if (q.d >= T.d0 && q.d < T.d1) f.push(onTier(T, q, aisle)); else if (q.d >= T.d1 && q.d < RING) f.push(PROM);
    if (ax > FLIGHT.x0 && ax < FLIGHT.x1 && az > FLIGHT.z0 && az < FLIGHT.z1) f.push(lerp(P, PROM, (az - FLIGHT.z0) / (FLIGHT.z1 - FLIGHT.z0)));
    if (q.d >= RING && ax > LAND.x0 && ax < LAND.x1 && az >= LAND.z0 && az < LAND.z1) f.push(PROM);
  }
  const c = crack(x, z).cell; if (!c.hole || c.e > 0 && az > 26.4) f.push(ROOF);
  return f;
}
export function ground(X, z, top) { const x = X - CX; if (top < 399 || x < -LONG || x > LONG) return null; let best = null; for (const y of floors(x, z)) if (y <= top && (best === null || y > best)) best = y; return best; }
export function blocked(X, y, z) {
  const x = X - CX, ax = Math.abs(x), az = Math.abs(z); if (y < 399.5 || ax > LONG + .5) return false; if (y > 498) return az > WIDE - .4; if (az > WIDE - .6) return true;
  if (ax > 206.3 && az > 25.6 && y > 411) return true; if (y < 411 && !(ax > STEPS.x0 - 1 && az < 26.4)) return false;
  for (const f of floors(x, z)) if (f > y + .6 && f - 1 < y + 1.75) return true; if (ax > STEPS.x0 && az < 26.4) return false;
  const q = place(x, z), gap = inGap(x, z); if (y < P + 14 && !gap) { if (q.d > BACK1 - .2 && q.d < RING + 3.2) return true; if (q.d > .1 && q.d < BACK1 && onTier(TIERS[0], q) > y + 1) return true; }
  if (gap && Math.abs(x) < GAP_SIDE && z > B + 23) return true;
  // along a row, not over the seats; not through the doorways' walls
  const t = y > P + 14.5 ? 1 : 0, T = TIERS[t], u = (q.d - T.d0) / T.tread; if (!gap && u > 0 && u < T.rows && Math.abs(onTier(T, q) - y) < .7) { if (toAisle(q) > AISLE && u % 1 > .72) return true; if (inMouth(q, t, Math.floor(u))) return true; }
  if (y < 480 && ax > 125) for (const [a, b, r] of PILLARS) if (Math.hypot(x - a, z - b) < r + .1) return true;
  // dugouts, goals, boards
  if (y < P + 1 && q.d < 0) { if (z > 37.6 && z < 40.6 && ax > 7.5 && ax < 21.5) return true; if (ax > 52.3 && ax < 55 && az < 3.8 && !(ax < 54.6 && az < 3.5)) return true; if (Math.abs(z + 39.3) < .35 && ax < 55) return true; if (Math.abs(ax - 59) < .35 && az > 4 && az < 36) return true; }
  return false;
}
