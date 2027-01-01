// Where the boulevards turn commercial. PARADE: three bays of level 3, both sides, dressed from end to end.
// Elsewhere about one ordinary bay in seven carries a small dose on one level and side: a few screens and signs,
// one artwork. Pure data, no three.js. Everything is laid out in the north frame: x along, z negative, the
// front facing +z. The south side is the same frame turned half round, so its real x is minus the x given here.
import { kindOf, BAYS, hasShuttleStop, isStation } from '../config.js';
import { plan, variantOf, heroOf } from '../layout.js';
import { hash, rng } from '../core/rng.js';
import { LUXURY } from '../districts.js';
import { massing, USE } from './buildings-layout.js';

export const PARADE = { id: 'parade', name: 'Anwar Parade', bays: [20, 21, 22], level: 3, y: 300 };
/** What stands in the furniture strip of the parade: [bay, side, x, what]. x are middles of furniture slots. */
const SET = [
  [20, -1, -42, 'camel'], [20, -1, 28, 'hoarding'], [20, -1, 56, 'ring'], [20, 1, -42, 'wings'], [20, 1, 28, 'dallah'], [20, 1, 56, 'queue'],
  [21, -1, -56, 'wings'], [21, -1, -28, 'queue'], [21, -1, 42, 'falcon'], [21, 1, -42, 'ring'], [21, 1, 28, 'camel'], [21, 1, 56, 'hoarding'],
  [22, -1, -42, 'dallah'], [22, -1, 14, 'ring'], [22, 1, 14, 'hoarding'], [22, 1, 28, 'falcon'],
];
const free = (v, level, side, x, half) => !plan(v).portals.some(q => q.level === level && q.side === side && side * -x + half > q.x0 && side * -x - half < q.x1);
const cache = new Map();
/** What bay i carries: [{ level, side, full, seed, art: [{ x, what }] }]. */
export function stripsOf(i) {
  let out = cache.get(i); if (out) return out; out = [];
  if (PARADE.bays.includes(i)) for (const side of [-1, 1]) out.push({ level: PARADE.level, side, full: true, seed: hash(i, side, 8), art: SET.filter(s => s[0] === i && s[1] === side).map(s => ({ x: s[2], what: s[3] })) });
  else if (i > 12 && i < BAYS - 1 && kindOf(i) === 'std' && !heroOf(i) && !LUXURY.bayList.includes(i) && !PARADE.bays.some(b => Math.abs(b - i) < 2) && (hash(i, 771) % 8 === 0 || isStation(i))) {
    const r = rng(i, 772), v = variantOf(i), level = isStation(i) ? 1 : r.int(1, 4), side = r.chance(.5) ? 1 : -1, xs = [-42, 28, 42, -28, 56, -56].filter(x => free(v, level, side, x, 7)), what = r.pick(['camel', 'falcon', 'dallah', 'ring', 'wings', 'hoarding', 'queue']);
    out.push({ level, side, full: false, seed: hash(i, 773), art: xs.length ? [{ x: xs[0], what }] : [] });
  }
  cache.set(i, out); return out;
}
/** Shopfronts behind a strip, in its frame: [[x0, x1], ...]. */
export const shopsOf = (v, s) => face(v, s).filter(c => c.use === USE.SHOP).map(c => [c.x0, c.x1]);
function face(v, s) {
  const L = massing(v).levels.find(q => q.k === s.level && q.side === s.side); if (!L) return [];
  return L.cells.map(c => s.side < 0 ? c : { ...c, x0: -c.x1, x1: -c.x0 });
}
/** Blocks above the shops that can carry a large screen, biggest first: [{ x0, x1, y0, y1, d }]; no two overlap in view. */
export function wallsOf(v, s, n) {
  const list = face(v, s).filter(c => !c.fixed && c.y0 >= 14 && c.y0 < 44 && c.d > 20 && c.d < 52 && c.x1 - c.x0 >= 7 && c.y1 - c.y0 >= 7 && c.use !== USE.VOID && c.use !== USE.HOME);
  const score = c => Math.min(c.x1 - c.x0, 18) * Math.min(c.y1 - c.y0, 18) * (c.y0 < 30 ? 1.5 : 1), out = [];
  for (const c of list.sort((a, b) => score(b) - score(a))) { if (out.length >= n) break; if (out.some(o => o.x0 < c.x1 + 3 && c.x0 < o.x1 + 3)) continue; out.push(c); }
  return out;
}
/** Every bay that carries something, for the clearing. */
export const allStrips = () => { const out = []; for (let i = 0; i < BAYS; i++) for (const s of stripsOf(i)) out.push([i, s]); return out; };
