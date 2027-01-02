// Where the city is being changed. A shop on the boulevards closes, is stripped, scaffolded, boarded up behind a printed
// hoarding and opens again as something else: five stages, one a week, by the calendar of the real world. After the opening the turn goes
// to another unit, or to none. Besides: stretches of paving taken up, and blocks higher on the walls wrapped for repair.
// Pure data, no three.js. Laid out in the north frame like strip-plan.js (x along, front facing +z; south is turned half round).
import { kindOf, BAYS } from '../config.js';
import { variantOf, heroOf, landmarkTakes } from '../layout.js';
import { hash, rng } from '../core/rng.js';
import { LUXURY } from '../districts.js';
import { massing, USE } from './buildings-layout.js';
import { stripsOf, wallsOf } from './strip-plan.js';
import { overRock } from './crags-plan.js';

export const STAGE = { CLOSING: 0, STRIPPED: 1, SCAFFOLD: 2, HOARDING: 3, OPENING: 4, PAVING: 5, WRAP: 6 }, FACE_Z = -44, EDGE_Z = -38.9;
const asked = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('week') : null;
/** Weeks since 1970; ?week=n shows another one. */
export const WEEK = asked != null && asked !== '' ? +asked | 0 : Math.floor(Date.now() / 6048e5);
export const BRANDS = 24;

/** The window of a shop as buildings-facade.js draws it: height of the opening and how far back the glass stands. */
function windowOf(c) { const r = rng(c.r, 17), k = r(), full = k > .86, tall = k < .24; return { open: full ? 12.6 : tall ? 9.8 : 5.6, rec: full ? 1.2 : r.pick([1.6, 2.2, 2.8]) }; }
const slotsOver = (x0, x1) => { const o = []; for (let n = -5; n <= 5; n++) if (Math.min(x1, n * 14 + 7) - Math.max(x0, n * 14 - 7) > .6) o.push(n * 14); return o; };
const cache = new Map();
/** The sites of bay i: [{ bay, level, side, stage, x0, x1, open, rec, brand, seed, slots }]; a wrap has y0, y1, d instead of a window. */
export function worksOf(i) {
  let out = cache.get(i); if (out) return out; cache.set(i, out = []);
  if (i < 12 || i >= BAYS - 1 || kindOf(i) !== 'std' || heroOf(i) || LUXURY.bayList.includes(i)) return out;
  const v = variantOf(i), strips = stripsOf(i), M = massing(v);
  for (let level = 0; level < 5; level++) for (const side of [-1, 1]) {
    if (strips.some(s => s.level === level && s.side === side) || landmarkTakes(i, level, side)) continue;
    const t = WEEK + hash(i, level, side, 41) % 5, turn = Math.floor(t / 5), h = hash(i, level, side, turn), r = rng(h, 42), seed = h % 99991, brand = (i * 5 + level * 7 + (side > 0 ? 11 : 0) + turn * 2) % BRANDS;
    if (r() < .24) {
      const L = M.levels.find(q => q.k === level && q.side === side), shops = (L?.cells || []).filter(c => c.use === USE.SHOP && c.x1 - c.x0 > 6 && c.x1 - c.x0 < 16 && Math.min(Math.abs(c.x0), Math.abs(c.x1)) > 12 && c.x0 * c.x1 > 0 && Math.max(Math.abs(c.x0), Math.abs(c.x1)) < 66);
      if (shops.length) { const c = r.pick(shops), x0 = side < 0 ? c.x0 : -c.x1, x1 = side < 0 ? c.x1 : -c.x0; out.push({ bay: i, level, side, stage: ((t % 5) + 5) % 5, x0, x1, ...windowOf(c), brand, seed, slots: slotsOver(x0, x1) }); }
    } else if (r() < .05) { const x = r.pick([-42, -28, 28, 42, 56, -56]); out.push({ bay: i, level, side, stage: STAGE.PAVING, x0: x - 6, x1: x + 6, brand, seed, slots: [x] }); }
    if (level && hash(i, level, side, Math.floor((WEEK + i) / 9), 43) % 19 === 0) { const w = wallsOf(v, { level, side }, 2)[seed % 2] ?? wallsOf(v, { level, side }, 1)[0]; if (w) out.push({ bay: i, level, side, stage: STAGE.WRAP, x0: w.x0, x1: w.x1, y0: w.y0, y1: w.y1, d: w.d, brand, seed, slots: [] }); }
  }
  for (let k = out.length - 1; k >= 0; k--) { const s = out[k]; if (s.stage !== STAGE.PAVING && overRock(v, s.level, s.side, s.x0, s.x1, s.stage === STAGE.WRAP)) out.splice(k, 1); }
  return out;
}
/** The first site at some stage, going inland from the harbour quarter: for the views. */
export function firstOf(stage, from = 13) { for (let i = from; i < from + 120; i++) for (const s of worksOf(i)) if (s.stage === stage && s.level > 0 && s.level < 4) return s; return null; }
