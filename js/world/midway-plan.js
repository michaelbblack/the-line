// Midway Park (bays 582 to 607, 400 m up): the shape of the ground and where everything stands. Pure data, no three.js.
// The top hundred metres of the city are left out for 3.64 km, near the middle of the line, and a park lies there from glass to glass
// under the open sky. s: metres inland from its western end; z as everywhere. After Central Park in New York: the mall of tall
// trees that ends at a terrace on a lake, the bowed bridge, the great lawn, wild woods with a lookout at the far end. After Ueno Park in
// Tokyo: the cherry walk and the lotus pond with a pavilion on its island. The boulevards of level 4 run on through it, level, as two
// long walks with the shuttle over them (24 < |z| < 46), and lifts come up beside them in every block.
import { BAY } from '../config.js';
import { THEMES } from '../layout.js';
import { rng, hash } from '../core/rng.js';
import { noise, smooth } from './public-plan.js';

export const PARK = THEMES.find(t => t.id === 'midway'), Y = 400, S0 = PARK.from * BAY - 70, LEN = (PARK.to - PARK.from + 1) * BAY, WATER = Y - .8, BELT = [24, 46], WALL = 97.3;
export const inPark = X => X > S0 && X < S0 + LEN;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, TAU = 6.2832;

/** Openings that bring the sky down into the canyon: middle and half length, half width 11. */
export const WELLS = [385, 2335, 2640, 3130, 3315].map(s => ({ s, a: 34, b: 11 }));
const wellAt = (s, z) => { let d = 99; for (const w of WELLS) { if (Math.abs(s - w.s) > 80) continue; const qx = Math.abs(s - w.s) - w.a + 9, qz = Math.abs(z) - w.b + 9; d = Math.min(d, Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 9); } return d; };       // below 0 over the hole
export const ISLES = [{ s: 585, z: 0, r: 10.5 }, { s: 1305, z: -69, r: 11 }, { s: 1455, z: 71, r: 8 }];
/** How far inside open water, in metres; negative on land. */
export function waterAt(s, z) {
  const a = Math.abs(z); let d = -99;
  if (s > 440 && s < 730) { const e = Math.hypot((s - 585) / 100, z / 20.5) + .05 * Math.sin(Math.atan2(z / 20.5, (s - 585) / 100) * 5); d = (1 - e) * 20; }                        // the lotus pond
  if (s > 960 && s < 1740) {
    const w = 1016 + (a > 46 ? 26 + 16 * Math.sin(z * .09) : 3 * Math.sin(z * .2) * smooth(6, 14, a)), e = 1672 + 14 * Math.sin(z * .07 + 1) - (a > 46 ? 22 : 0), q = Math.min(s - w, e - s);
    d = a <= 46 ? q : Math.min(q, 83 + 4 * Math.sin(s * .021 + z) * 0 + 4 * Math.sin(s * .021 + (z > 0 ? 2 : 0)) + 2 * Math.sin(s * .067) - a);
  }
  for (const i of ISLES) if (Math.abs(s - i.s) < 40) d = Math.min(d, Math.hypot(s - i.s, z - i.z) - i.r - 1.1 * Math.sin(3 * Math.atan2(z - i.z, s - i.s)));
  return d;
}
/** Paths across the park, glass to glass; [s, sway]. */
const CROSS = [[92, 6], [300, -9], [470, 8], [712, -6], [865, 0], [1000, 0], [1706, 0], [1985, 0], [2262, 7], [2405, -9], [2560, 10], [2696, -8], [3050, 9], [3215, -7], [3400, 8], [3548, 0]];
/** Stretches of the middle walk. */
const MIDDLE = [[92, 300], [2405, 2560], [2696, 3050], [3400, 3548]];
const edgePath = (s, g) => { const k = smooth(950, 1040, s) * (1 - smooth(1650, 1735, s)); return (1 - k) * (71 + 11 * Math.sin(s * .0135 + g * 1.3) + 5 * Math.sin(s * .031 + g)) + k * 91; };
const midPath = s => 13 * Math.sin(s * .021) * .9;
export const crossS = (q, z) => q[0] + q[1] * Math.sin(z * .05);
/** Distance outside the gravel of the nearest path; negative on it. */
export function pathAt(s, z) {
  const a = Math.abs(z), g = Math.sign(z) || 1; let d = 99;
  if (a > 44 && s > 50 && s < LEN - 50) { const e = edgePath(s, g), k = (edgePath(s + 2, g) - e) / 2; d = Math.abs(a - e) / Math.hypot(1, k) - 1.7; }
  for (const q of CROSS) if (Math.abs(s - q[0]) < 30 && a < (s < 1016 || s > 1680 ? 96 : 20)) { const k = q[1] * .05 * Math.cos(z * .05); d = Math.min(d, Math.abs(s - crossS(q, z)) / Math.hypot(1, k) - 1.9); }
  if (a < 24) for (const [p, q] of MIDDLE) if (s > p && s < q) d = Math.min(d, Math.abs(z - midPath(s)) / 1.05 - 1.6);
  for (const i of ISLES) if (i.r > 9 && Math.abs(s - i.s) < 20) { const r = Math.hypot(s - i.s, z - i.z); if (i.s === 585) d = Math.min(d, r - 7.6); }
  const h = Math.hypot(s - TOWER.s, z - TOWER.z); if (h < 60) { d = Math.min(d, h - 6.4); if (z > 46) d = Math.min(d, Math.max(Math.abs(s - TOWER.s) - 1.6, 46 - z, z - TOWER.z)); }
  return d;
}
/** Distance outside paving: the two long walks, the mall, the terrace, the gates. */
export function paveAt(s, z) {
  const a = Math.abs(z), box = (s0, s1, z0, z1) => Math.max(s0 - s, s - s1, z0 - z, z - z1); let d = Math.max(25.4 - a, a - 41.5);
  for (const c of [Math.round((s - 70) / BAY) * BAY + 70]) d = Math.min(d, Math.max(Math.abs(s - c) - 11, 30 - a, a - 53));                                  // before the lifts
  d = Math.min(d, box(740, 1000, -4.5, 4.5), box(962, 1014, -26, 26), box(-5, 74, -26, 26), box(LEN - 74, LEN + 5, -26, 26)); return Math.min(d, Math.hypot(s - 2212, Math.max(0, Math.abs(z + 63) - 4)) - 13, Math.hypot(s - DOME.s, z - DOME.z) - DOME.r - 3, box(1478, 1514, -60, -46)); }
export const TOWER = { s: 3000, z: 73, r: 3.4, h: 13 }, DOME = { s: 2483, z: 71, r: 19 }, BOW = { s: 1335, w: 2.7, rise: 3.3 }, FOUNTAIN = { s: 984, r: 7.5 }, SHELL = { s: 2212, z: -70 }, BOATS = { s0: 1482, s1: 1510, z0: -62, z1: -46 }, PAVILION = ISLES[0];
/** Height of the hills: how wild the ground is along the park. */
const wild = s => 1.1 + 4.6 * smooth(700, 800, s) * (1 - smooth(900, 1010, s)) + 4.4 * smooth(2270, 2420, s) * (1 - smooth(LEN - 190, LEN - 70, s)) + 1.9 * smooth(80, 180, s) * (1 - smooth(440, 560, s));
export function landAt(s, z) {
  const a = Math.abs(z), A = wild(s), n = .2 + .8 * (noise(s * .019 + 5, z * .027 + 9) * .7 + noise(s * .05, z * .06 + 3) * .3); let y = 0;
  if (a > 46) y = smooth(47, 64, a) * A * n * 1.35; else if (a < 24) y = smooth(24, 12, a) * (s > 1690 && s < 2275 || s < 92 || s > LEN - 92 || s > 700 && s < 1016 ? 0 : Math.min(2, A * .45)) * n;
  const h = Math.hypot(s - TOWER.s, (z - TOWER.z) * 1.05); if (h < 34 && z > 46) y = Math.max(y * smooth(8, 26, h), 9 * smooth(33, 6, h));
  if (a > 46) { const c = Math.abs(((s % BAY) + BAY) % BAY - 70); y *= 1 - (1 - smooth(13, 24, c)) * (1 - smooth(56, 70, a)); y *= smooth(DOME.r + 2, DOME.r + 14, Math.hypot(s - DOME.s, z - DOME.z)) * smooth(13, 24, Math.hypot(s - SHELL.s, z + 64)) * smooth(44, 64, Math.min(s, LEN - s)); }
  const w = wellAt(s, z); if (w < 14) y *= smooth(3, 14, w); return y;
}
/** Everything about one spot: { y, water, path, pave, well }; y above the sea. */
export function spot(s, z) {
  const a = Math.abs(z), water = a > BELT[0] && a < BELT[1] ? Math.min(-.5, -1) : waterAt(s, z), land = landAt(s, z), edge = Math.min(Math.abs(a - BELT[0]), Math.abs(a - BELT[1]));
  let y = water > -12 && (a < BELT[0] || a > BELT[1]) ? (water > 0 ? -.8 - 1.5 * smooth(0, 5, water) : -.8 + Math.min(1, -water / 2.2) * .8 + land * smooth(1, 12, -water)) : land;
  if (water > -4 && edge < 1.6) y = y * smooth(.2, 1.6, edge); return { y: Y + y, water, path: pathAt(s, z), pave: paveAt(s, z), well: wellAt(s, z) };
}
const bowY = z => Y + .12 + BOW.rise * (1 - (z / 24.6) ** 2), onBow = (s, z) => Math.abs(s - BOW.s) < BOW.w && Math.abs(z) < 24.6;
const onPier = (s, z) => s > BOATS.s0 && s < BOATS.s1 && z > BOATS.z0 && z < BOATS.z1, causeway = (s, z) => Math.abs(s - PAVILION.s) < 1.7 && Math.abs(z) < 25;
export { bowY, onBow };
/** The floor under a visitor, for chunks.extraGround. In open water one wades to the knee. */
export function ground(X, z, ymax) {
  if (!inPark(X) || ymax < Y - 6 || Math.abs(z) > WALL) return null; const s = X - S0; if (onBow(s, z)) { const y = bowY(z); if (y <= ymax) return y; } const q = spot(s, z); if (q.well < 0) return null;
  let y = onPier(s, z) ? Y + .05 : causeway(s, z) && q.water > -2 ? Y + .05 : Math.max(q.y, WATER - .45); if (Math.hypot(s - PAVILION.s, z) < 6) y = Math.max(y, Y + .5); return y <= ymax ? y : null;
}

/** Whether something of radius r may be planted here. */
const free = (s, z, r, q = spot(s, z)) => q.path > r * .3 + .2 && q.pave > r * .3 + .2 && q.water < -.4 && q.well > r * .6 + 1.4 && Math.abs(z) < WALL - 1.2 - r * .25 && !(Math.abs(z) > 23.4 && Math.abs(z) < 46.6) && !onBow(s, z) && !(causeway(s, z)) && Math.hypot(s - TOWER.s, z - TOWER.z) > 6 + r && Math.hypot(s - PAVILION.s, z) > 7 + r && s > 47 && s < LEN - 47;
const PINK = [1.2, 1.5, 5.2], RED = [1.25, .6, .6], cache = new Map();
/** What grows in block k (0 to 25): [{ p species, x in the bay, y, z, k size, sy, tint }], for greenery.js. */
export function plantsOf(k) {
  let out = cache.get(k); if (out) return out; cache.set(k, out = []); const r = rng(k, 6161), c = k * BAY + 70, stood = [];
  const put = (p, s, z, size, o = {}) => out.push({ p, x: s - c, y: spot(s, z).y - .1, z, k: size, sy: o.sy ?? r.range(.9, 1.12), tint: o.tint, w: o.w });
  const tree = (p, s, z, size, R, o) => { if (s < c - 70 || s >= c + 70 || !free(s, z, o?.near ? 0 : R) || stood.some(q => Math.hypot(q[0] - s, q[1] - z) < (q[2] + R) * .72)) return; stood.push([s, z, R]); put(p, s, z, size, o); };
  // rows first: the mall, the cherry walk, the alleys of the two long walks
  for (let s = c - 66; s < c + 70; s += 9.3) for (const g of [-1, 1]) {
    if (s > 742 && s < 958) { tree('big', s, g * 9.5, r.range(.92, 1.08), 3, { w: .05, tint: [1.15, 1.25, .95] }); tree('big', s + 4.6, g * 18, r.range(.95, 1.12), 3, { w: .1, tint: [1.15, 1.25, .95] }); }
  }
  for (let s = c - 67; s < c + 70; s += 6.9) for (const z of [-50.2, -21.3, 21.3, 50.2]) { if (s > 106 && s < 730) tree('maple', s + r.range(-.7, .7), z + r.range(-.6, .6), r.range(.85, 1.25), 2.1, { tint: PINK, near: true, w: .1 * r() }); }
  for (let s = c - 64; s < c + 70; s += 12.5) for (const z of [-51, 51]) if (s > 730 && !(s > 1030 && s < 1660)) tree(r.chance(.7) ? 'broad' : 'ficus', s, z, r.range(.85, 1.1), 3, { w: .2 * r(), tint: [1.2, 1.3, 1] });
  // the woods and the scattered trees
  const step = 6.4; for (let s0 = c - 70; s0 < c + 70; s0 += step) for (let z0 = -95; z0 < 95; z0 += step) {
    const s = s0 + r() * step, z = z0 + r() * step, a = Math.abs(z), lake = s > 960 && s < 1740, lawn = s > 1710 && s < 2262, pond = s < 740, deep = s > 2290, n = noise(s * .03 + 40, z * .035);
    const thick = lawn ? a > 76 ? .6 : 0 : lake ? a > 82 ? .6 : .4 : s > 740 && s < 1016 ? a < 24 ? 0 : .8 * smooth(.3, .5, n) : pond ? .42 * smooth(.35, .6, n) : deep ? .9 * smooth(.24, .46, n) : .3; if (r() > thick) continue; const u = r();
    if (deep || s > 740 && s < 1016) { const big = u < .34; tree(big ? 'big' : u < .58 ? 'broad' : u < .78 ? 'tall' : u < .9 ? 'maple' : 'olive', s, z, r.range(.75, 1.15), big ? 4.2 : 2.9, { w: r() * .8, tint: u >= .78 && u < .9 ? r.chance(.5) ? [1.2, 1.1, .8] : RED : u < .78 && u >= .58 ? [.9, 1.08, .8] : [1.15, 1.25, .92] }); }
    else if (lake) tree(u < .4 ? 'lean' : u < .7 ? 'mangrove' : u < .9 ? 'broad' : 'maple', s, z, r.range(.8, 1.1), 2.6, { w: r() * .7, tint: [1.1, 1.2, .9] });
    else if (lawn) tree(u < .5 ? 'broad' : u < .8 ? 'big' : 'maple', s, z, r.range(.8, 1.1), 3.4, { w: r() * .5, tint: [1.15, 1.25, .95] });
    else tree(u < .3 ? 'maple' : u < .6 ? 'ficus' : u < .8 ? 'olive' : 'tall', s, z, r.range(.75, 1.1), 2.8, { w: r() * .8, tint: u < .3 ? PINK : [1.1, 1.2, .95] });
  }
  // shrubs in drifts, the edge of the water, the rims of the openings, long grass where it is not mown
  for (let i = 0; i < 2100; i++) {
    const s = r.range(c - 70, c + 70), z = r.range(-95.5, 95.5), q = spot(s, z), lawn = s > 1710 && s < 2262; if (!free(s, z, .1, q)) continue; const n = noise(s * .06 + 11, z * .07), m = noise(s * .03, z * .04 + 30), u = r(), shade = s > 740 && s < 1016 || s > 2290;
    if (q.water > -2.6 && u < .6) put('reed', s, z, r.range(.5, 1)); else if (q.well < 3.2) put(u < .25 ? 'bloom' : 'bush', s, z, r.range(.7, 1.1));
    else if (n > (shade ? .52 : .66) && u < .3) put(m > .62 ? 'white' : m < .34 ? 'bloom' : m < .42 ? 'autumn' : 'bush', s, z, r.range(.6, 1.5), { sy: r.range(.7, 1.2) });
    else if (n > .5 && !(lawn && Math.abs(z) < 76)) put(u < .6 ? 'grass' : 'sprigs', s, z, r.range(.6, 1.25), { tint: [1.1, 1.3, .8] });
  }
  for (const w of WELLS) if (Math.abs(w.s - c) < 130) for (let a = 0; a < TAU; a += .035) { const p = [w.s + clamp(Math.cos(a) * 60, -w.a - 1.9, w.a + 1.9), clamp(Math.sin(a) * 40, -w.b - 1.9, w.b + 1.9)]; if (p[0] >= c - 70 && p[0] < c + 70) put(hash(k, a * 100 | 0) % 5 ? 'bush' : 'white', p[0], p[1], r.range(.6, .9)); }
  // under glass
  if (DOME.s >= c - 70 && DOME.s < c + 70) { for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + .2, R = i % 2 ? 13.6 : 10.4; out.push({ p: ['palm', 'ficus', 'lean', 'palm', 'mangrove', 'small', 'palm', 'lean', 'ficus'][i], x: DOME.s - c + Math.cos(a) * R, y: Y - .1, z: DOME.z + Math.sin(a) * R, k: i % 3 ? .8 : .95, sy: 1, tint: [.9, 1.15, .8] }); } for (let i = 0; i < 90; i++) { const a = r() * TAU, R = i < 26 ? r() * 3.6 : r.range(9.5, 15); if (i >= 26 && Math.abs(((a * 8 / TAU) % 1) - .5) > .36) continue; out.push({ p: r.pick(['bloom', 'bush', 'white', 'sprigs', 'grass', 'bush']), x: DOME.s - c + Math.cos(a) * R, y: Y + (i < 26 ? .45 : -.05), z: DOME.z + Math.sin(a) * R, k: r.range(.7, 1.3), sy: 1 }); } }
  // the stepped gardens at both ends
  for (const e of [0, 1]) if (k === (e ? 25 : 0)) for (let j = 0; j < 5; j++) for (const g of [-1, 1]) for (let i = 0; i < 20; i++) { const d = j * 9 + r.range(1, 7.6), s = e ? LEN - d : d, z = g * r.range(49, 95), p = r.pick(['olive', 'small', 'maple', 'bush', 'bloom', 'bush', 'white', 'small']); out.push({ p, x: s - c, y: Y + 100 - j * 20 - (j ? .1 : 0) + .05, z, k: r.range(.6, 1), sy: 1, tint: p === 'maple' ? PINK : undefined, w: r() * .5 }); }
  return out;
}
