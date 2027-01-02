// Dune Plateau, bays 915 to 1129: where its shade sails and wind towers stand. Pure data per variant, no three.js.
// The wind-carved walls share the form of the granite of High Crags: outcropsOf() in crags-plan.js, with wave: true.
import { plan, themeOf } from '../layout.js';
import { rng } from '../core/rng.js';
import { massing } from './buildings-layout.js';
import { outcropsOf, rockD } from './crags-plan.js';
import { floorField, floorFeatures } from './public-plan.js';

const memo = f => { const c = new Map(); return v => { if (!c.has(v)) c.set(v, f(v)); return c.get(v); }; };
/** How far from the centre line the face of the city stands at (x, y) of a level. */
export function faceAt(v, level, side, x, y) {
  const c = massing(v).levels.find(q => q.k === level && q.side === side)?.cells.find(q => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1); let d = c ? c.d : 60;
  for (const o of outcropsOf(v)) if (o.level === level && o.side === side && x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1) d = Math.min(d, rockD(o, x, y)); return d;
}
/** Sails over the canyon, in groups that overlap like the cloths over an old market: [{ level, p: [[x, y, z] x 4], tie: [z of each anchor], hue, seed }], y above the sea. */
export const sailsOf = memo(v => {
  const out = []; if (themeOf(v) !== 'dunes') return out; const r = rng(v, 8181), lead = r.int(0, 4);
  for (let level = 0; level < 5; level++) {
    if (level !== lead && level !== (lead + 2) % 5 && !r.chance(.3)) continue;
    const n = r.int(3, 6), y0 = level * 100 + (level ? r.range(40, 52) : r.range(44, 56)); let x = r.range(-62, 50 - n * 15), flip = r.chance(.5);
    for (let k = 0; k < n && x < 48; k++) {
      const w = r.range(15, 23), hi = y0 + r.range(3, 9) + k % 2 * 3.5, lo = y0 - r.range(4, 9) + k % 2 * 3.5, skew = r.range(-6, 6);
      const at = [[x, flip ? hi : lo, -1], [x + w, flip ? lo : hi, -1], [x + w + skew, flip ? hi : lo, 1], [x + skew, flip ? lo : hi, 1]].map(([a, y, s]) => { a = Math.max(-68, Math.min(68, a)); const d = faceAt(v, level, s, a, y - level * 100); return { p: [a, y, s * Math.min(r.range(15, 20), d - 3)], d }; });
      if (at.every(q => q.d > 17)) out.push({ level, p: at.map(q => q.p), tie: at.map(q => q.d * Math.sign(q.p[2])), hue: r.int(0, 5), seed: r.int(1, 9999) });
      x += w * r.range(.72, .95); flip = !flip;
    }
  }
  return out;
});
/** Wind towers in the garden on the canyon floor: [{ x, z, r, h, y, kind, turn, seed }], r half the width of the shaft. */
export const windTowersOf = memo(v => {
  const out = []; if (themeOf(v) !== 'dunes') return out; const r = rng(v, 8282), sails = sailsOf(v).filter(s => s.level === 0);
  for (let n = 0; n < 900 && out.length < 3; n++) {
    const side = r.pick([-1, 1]), x = r.range(-64, 64), z = side * r.range(8, 28), R = r.range(1.9, 2.7), h = r.range(15, 25);
    if (Math.abs(x) < 15 || floorFeatures(v).some(f => Math.hypot(x - f.x, z - f.z) < f.r + R + 2) || out.some(q => Math.hypot(x - q.x, z - q.z) < 26)) continue;
    let ok = true; for (let a = 0; a < 16 && ok; a++) { const f = floorField(v, x + Math.cos(a * .3927) * (R * 1.42 + .5), z + Math.sin(a * .3927) * (R * 1.42 + .5)); ok = f.path < -.15 && f.pave < -.3 && f.water < -.6; }
    for (let y = 14.5; y < h + 3 && ok; y += 3) for (const e of [-1, 0, 1]) if (faceAt(v, 0, side, x + e * (R + 1), y) < Math.abs(z) + R + 2) ok = false;
    if (!ok || sails.some(s => s.p.some(p => p[1] < h + 12))) continue; out.push({ x, z, r: R, h, y: floorField(v, x, z).y, kind: (v + out.length * 3 + r.int(0, 1)) % 4, turn: 0, seed: r.int(1, 9999) });
  }
  return out;
});
