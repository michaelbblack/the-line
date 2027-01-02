// High Crags, bays 608 to 807: where the mountain shows indoors. Pure data per variant, no three.js.
// outcrops: granite left standing in the face of the city between two grounds, above the shops and below the next deck.
// tors: stacks of weathered granite in the garden on the canyon floor. Nothing stands in a walk, a lift lobby or a gallery.
import { plan, themeOf } from '../layout.js';
import { rng } from '../core/rng.js';
import { floorField, floorFeatures } from './public-plan.js';

const memo = f => { const c = new Map(); return v => { if (!c.has(v)) c.set(v, f(v)); return c.get(v); }; };
/** Dune Plateau: earth walls carved by the wind instead of granite, in the same form with wave: true. One runs up through two or three grounds. */
function carvedOf(v) {
  const out = [], r = rng(v, 7171), side = r.pick([-1, 1]), t = r.pick([-1, 1]), first = r.int(0, 2), last = first + r.int(1, 2), mid = r.range(37, 45);
  for (let level = 0; level < 5; level++) for (const s of [-1, 1]) for (const q of [-1, 1]) {
    const run = s === side && q === t && level >= first && level <= last; if (!run && !r.chance(.13)) continue;
    const w = run ? r.range(42, 52) : r.range(30, 42), c = q * Math.min(68.5 - w / 2, Math.max(13.5 + w / 2, run ? mid + r.range(-3, 3) : r.range(36, 48))), x0 = c - w / 2, x1 = c + w / 2;
    const gate = plan(v).portals.find(p => p.level === level && p.side === s && p.x0 < x1 && p.x1 > x0), y0 = gate ? gate.h + 2 : 0;
    out.push({ level, side: s, x0, x1, y0, y1: Math.min(83.6, Math.max(15, y0) + (run ? 70 : r.range(40, 62))), d: run ? r.range(28, 32) : r.range(31, 35), seed: r.int(1, 9999), wave: true });
  }
  return out;
}
/** [{ level, side, x0, x1, y0, y1, d, seed }]: y above the ground of that level, d the nearest it comes to the centre line. */
export const outcropsOf = memo(v => {
  if (themeOf(v) === 'dunes') return carvedOf(v); const out = []; if (themeOf(v) !== 'crags') return out; const r = rng(v, 6161), key = (side, t) => (side + 1) + (t + 1) / 2;
  // one or two crags run on behind the decks from the garden to the roof; elsewhere a lone outcrop now and then
  const spine = { [key(r.pick([-1, 1]), r.pick([-1, 1]))]: 1, [key(r.pick([-1, 1]), r.pick([-1, 1]))]: 1 }, mid = {};
  for (let level = 0; level < 5; level++) for (const side of [-1, 1]) for (const t of [-1, 1]) {
    const K = key(side, t); if (!r.chance(spine[K] ? .94 : .2)) continue;
    const w = spine[K] ? r.range(38, 52) : r.range(26, 40), c = t * Math.min(68.5 - w / 2, Math.max(13.5 + w / 2, spine[K] ? (mid[K] ??= r.range(36, 46)) + r.range(-5, 5) : r.range(15 + w / 2, 68.5 - w / 2))), x0 = c - w / 2, x1 = c + w / 2;
    const gate = plan(v).portals.find(p => p.level === level && p.side === side && p.x0 < x1 && p.x1 > x0), y0 = gate ? gate.h + 2 : 0;              // without a gallery in the way it stands on the boulevard, between the shops
    out.push({ level, side, x0, x1, y0, y1: Math.min(83.6, Math.max(15, y0) + (spine[K] ? 70 : r.range(44, 66))), d: spine[K] ? r.range(24.5, 29) : r.range(28, 33), seed: r.int(1, 9999) });
  }
  return out;
});
/** [{ x, z, r, h, y, seed }] */
export const torsOf = memo(v => {
  const out = []; if (themeOf(v) !== 'crags') return out; const r = rng(v, 6262);
  for (let n = 0; n < 500 && out.length < 9; n++) {
    const x = r.range(-64, 64), z = (r.chance(.5) ? 1 : -1) * r.range(8, 29), R = r.range(1.7, 4.4);
    if (floorFeatures(v).some(f => Math.hypot(x - f.x, z - f.z) < f.r + R + 1) || out.some(q => Math.hypot(x - q.x, z - q.z) < q.r + R + 3)) continue;
    let ok = true; for (let a = 0; a < 12 && ok; a++) { const f = floorField(v, x + Math.cos(a * .5236) * (R + .5), z + Math.sin(a * .5236) * (R + .5)); ok = f.path < -.2 && f.pave < -.3; } if (!ok) continue;
    out.push({ x, z, r: R, h: R * r.range(1.5, 2.7), y: floorField(v, x, z).y, seed: r.int(1, 9999) });
  }
  return out;
});

const h3 = (a, b, c) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647 ^ 0x5bd1) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) & 0xffff) / 65535; };
const ease = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
// granite parts along joints: blocks within blocks, each face a plane with a lean of its own
const JOINTS = [[9.5, 41, 9.5, .10], [4.4, 17, 4.6, .12], [2.2, 5.2, 1.6, .13]];
const WAVE_FOOT = .1;
/** The carved wall: sharp ribs that lean along the wind, round hollows between them, sinking back at either end and over the crest. */
function waveD(o, x, y) {
  const w = o.x1 - o.x0, h = y - o.y0, root = o.y0 ? 1 : ease((y - 5) / 17), in_ = w * WAVE_FOOT * (1 - root), u = (x - o.x0 - in_) / (w - 2 * in_), v = h / (o.y1 - o.y0), s = o.seed;
  if (u <= 0 || u >= 1) return 58;
  const crest = .78 + .2 * Math.sin(u * 4.2 + s), env = ease(Math.min(u, 1 - u) / (.05 + .17 * root + .05 * Math.sin(y * .11 + s))) * (o.y0 ? ease(h / 15) : 1) * (o.y1 > 83 ? 1 : 1 - ease((v - crest + .22) / .22)), near = o.y0 ? o.d : 43.4 + (o.d - 43.4) * ease((y - 10) / 17);
  const a = x * .15 + y * .10 * (s & 1 ? 1 : -1) + s + 1.1 * Math.sin(y * .07 + s * 2) + .8 * Math.sin(x * .11 + y * .04 + s), b = y * .24 - x * .07 + 1.5 * Math.sin(x * .09 + s), q = Math.abs(Math.sin(a));
  const d = near + (6.4 * Math.pow(q, .8) + .8 * (1 + Math.sin(b)) + 2.4 * (1 + Math.sin(y * .09 - x * .06 + s * 3))) * (.12 + .88 * root);
  return 57.5 - (57.5 - Math.min(57, d)) * env;
}
/** Distance from the centre line of the rock face of outcrop o at (x, y), y above its ground. 57 or more: behind the buildings. */
export function rockD(o, x, y) {
  if (o.wave) return waveD(o, x, y);
  const w = o.x1 - o.x0, root = o.y0 ? 1 : ease((y - 5) / 17), in_ = w * .25 * (1 - root), e = Math.min(x - o.x0 - in_, o.x1 - in_ - x) / (w * (.05 + .12 * root)), near = o.y0 ? o.d : 43.4 + (o.d - 43.4) * ease((y - 10) / 15), lean = (y - o.y0) / (o.y1 - o.y0), wob = h3(Math.floor(y / 6.5), o.seed, 3) * .7;
  const env = ease(e - wob) * (o.y0 ? ease((y - o.y0) / 13) : 1) * (o.y1 > 83 ? 1 : 1 - .9 * ease((lean - .7) / .3)); let d = 57 - (57 - near) * env + 7 * lean * lean;
  JOINTS.forEach(([a, b, amp, tilt], k) => { const v = y / b + .31 * x / a, j = Math.floor(v), u = x / a + .5 * (j & 1) - .17 * y / b, i = Math.floor(u), q = h3(i, j, o.seed + k * 77);
    d += ((q - .5) * amp + ((u - i - .5) * (h3(i, j, o.seed + 9 + k) - .5) * a + (v - j - .5) * (h3(i, j, o.seed + 19 + k) - .35) * b) * tilt * 2) * Math.min(1, env * 2.2) * (.25 + .75 * root); });
  return Math.max(near - (o.y0 || y > 22 ? 3 : 1), d);
}
/** Where outcrop o stands on the boulevard, as [x0, x1], or null where it hangs above a gallery. */
export const footOf = o => { if (o.y0) return null; const k = o.wave ? WAVE_FOOT : .25; return [(o.x0 + o.x1) / 2 - (o.x1 - o.x0) * (.5 - k), (o.x0 + o.x1) / 2 + (o.x1 - o.x0) * (.5 - k)]; };
/** Does granite stand in x0..x1 of this level and side? x as in the shop plans (the south side turned half round). high: above the shops too. */
export const overRock = (v, level, side, x0, x1, high) => outcropsOf(v).some(o => { if (o.level !== level || o.side !== side) return false; const q = high ? [o.x0, o.x1] : footOf(o); if (!q) return false; const [a, b] = side < 0 ? q : [-q[1], -q[0]]; return x0 < b - .3 && x1 > a + .3; });
