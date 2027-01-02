// Where the boulevards turn commercial. PARADE: three bays of level 3, both sides, dressed from end to end.
// Elsewhere about one ordinary bay in seven carries a small dose on one level and side: a few screens and signs,
// one artwork. Pure data, no three.js. Everything is laid out in the north frame: x along, z negative, the
// front facing +z. The south side is the same frame turned half round, so its real x is minus the x given here.
import { kindOf, BAYS, isStation } from '../config.js';
import { plan, variantOf, heroOf, themeAt, landmarkTakes } from '../layout.js';
import { overRock } from './crags-plan.js';
import { hash, rng } from '../core/rng.js';
import { LUXURY } from '../districts.js';
import { massing, USE } from './buildings-layout.js';

export const PARADE = { id: 'parade', name: 'Anwar Parade', bays: [20, 21, 22], level: 3, y: 300 };
/** What stands in the furniture strip of the parade: [bay, side, x, what]. x are middles of furniture slots. */
const SET = [
  [20, -1, -42, 'camel'], [20, -1, 28, 'hoarding'], [20, -1, 56, 'ring'], [20, 1, -42, 'wings'], [20, 1, 28, 'dallah'], [20, 1, 56, 'queue'],
  [21, -1, -56, 'mural'], [21, -1, -28, 'queue'], [21, -1, 42, 'falcon'], [21, 1, -42, 'palm'], [21, 1, 28, 'cloud'],
  [22, -1, -42, 'hand'], [22, 1, 14, 'hoarding'],
];
const free = (v, level, side, x, half) => !plan(v).portals.some(q => q.level === level && q.side === side && side * -x + half > q.x0 && side * -x - half < q.x1);
const cache = new Map();
/** What bay i carries: [{ level, side, full, seed, art: [{ x, what }] }]. */
export function stripsOf(i) {
  let out = cache.get(i); if (out) return out; out = [];
  if (PARADE.bays.includes(i)) for (const side of [-1, 1]) out.push({ level: PARADE.level, side, full: true, seed: hash(i, side, 8), art: SET.filter(s => s[0] === i && s[1] === side).map(s => ({ x: s[2], what: s[3] })) });
  else if (i > 12 && i < BAYS - 1 && kindOf(i) === 'std' && !heroOf(i) && (themeAt(i) !== 'seat' || isStation(i)) && !LUXURY.bayList.includes(i) && !PARADE.bays.some(b => Math.abs(b - i) < 2) && (hash(i, 771) % 8 === 0 || isStation(i))) {
    const r = rng(i, 772), v = variantOf(i), level = isStation(i) ? 1 : r.int(1, 4), side = r.chance(.5) ? 1 : -1, xs = [-42, 28, 42, -28, 56, -56].filter(x => free(v, level, side, x, 7) && !overRock(v, level, side, x - 3.5, x + 3.5)), what = r.pick(['camel', 'falcon', 'dallah', 'ring', 'wings', 'hoarding', 'queue', 'palm', 'cloud', 'hand', 'mural']);
    if (!landmarkTakes(i, level, side)) out.push({ level, side, full: false, seed: hash(i, 773), art: xs.length ? [{ x: xs[0], what }] : [] });
  }
  cache.set(i, out); return out;
}
function face(v, s) {
  const L = massing(v).levels.find(q => q.k === s.level && q.side === s.side); if (!L) return [];
  return L.cells.map(c => s.side < 0 ? c : { ...c, x0: -c.x1, x1: -c.x0 });
}
/** What each sign sells, in the order of the signs in strip-ads.js; the fit-outs are in shop-rooms.js. */
export const TRADES = ['fashion', 'phones', 'perfume', 'shoes', 'coffee', 'beauty', 'cans', 'toys', 'pizza', 'donuts', 'arcade', 'gowns', 'coffee', 'glasses', 'homes', 'cases', 'merch', 'burgers', 'beauty', 'snacks', 'gaming', 'chocolate', 'coffee', 'studio'];
/** Signs whose shop carries a picture of the brand sheet instead (brand-plan.js): sign, picture. */
export const NAMED = { 4: 0, 12: 12, 13: 13 }, ROOM_OF = { 4: 'level-grounds', 12: 'salt-to-sip', 13: 'mirrorline' };
/** Signs put up by hand, by bay, side and place in the row: the creator's own shops stand either side of the park. */
const GIVEN = { '20,-1,0': 11, '20,-1,7': 23, '20,1,3': 19, '21,-1,3': 20, '21,1,3': 12, '21,1,8': 18, '22,-1,5': 21, '22,-1,6': 16, '22,-1,7': 17 };
/** The park in the hall that opens off the parade (maxland.js): bay, side and level. */
export const PARK = { bay: 22, side: -1, level: 3 };
export function parkBox() { const q = plan(variantOf(PARK.bay)).portals.find(p => p.level === PARK.level && p.side === PARK.side); return { x0: q.x0, x1: q.x1, h: q.h }; }
const roomOf = new Map();
/** The shops of a strip that have a lit sign and a room behind it: [{ k, x0, x1, id, trade, open, door }]. open: height of the
 *  old shop window; door: middle of the doorway. The door keeps clear of what stands in front. */
export function signedShops(i, s) {
  const key = i + '|' + s.level + '|' + s.side; let out = roomOf.get(key); if (out) return out;
  out = face(variantOf(i), s).filter(c => c.use === USE.SHOP).map((c, k) => {
    const id = GIVEN[i + ',' + s.side + ',' + k] ?? (s.seed + k * 5) % TRADES.length, w = c.x1 - c.x0, m = (c.x0 + c.x1) / 2, kind = rng(c.r, 17)();
    const far = x => Math.min(9, ...s.art.map(a => Math.abs(a.x - x))), at = NAMED[id] === undefined ? [m, m - (w / 2 - 2.2), m + (w / 2 - 2.2)] : [m - (w / 2 - 2.3), m + (w / 2 - 2.3)], door = w < 7.6 ? m : at.reduce((a, b) => Math.min(far(b), 3.6) > Math.min(far(a), 3.6) + .01 ? b : a);
    return { k, x0: c.x0, x1: c.x1, id, trade: ROOM_OF[id] ?? TRADES[id], open: kind > .86 ? 12.6 : kind < .24 ? 9.8 : 5.6, door };
  }).filter(c => s.full || c.k % 3 === s.seed % 3);
  roomOf.set(key, out); return out;
}
/** Blocks above the shops that can carry a large screen, biggest first: [{ x0, x1, y0, y1, d }]; no two overlap in view. Not the backing of a folded skin. */
export function wallsOf(v, s, n) {
  const list = face(v, s).filter(c => !c.fixed && !c.plain && c.y0 >= 14 && c.y0 < 44 && c.d > 20 && c.d < 52 && c.x1 - c.x0 >= 7 && c.y1 - c.y0 >= 7 && c.use !== USE.VOID && c.use !== USE.HOME);
  const score = c => Math.min(c.x1 - c.x0, 18) * Math.min(c.y1 - c.y0, 18) * (c.y0 < 30 ? 1.5 : 1), out = [];
  for (const c of list.sort((a, b) => score(b) - score(a))) { if (out.length >= n) break; if (out.some(o => o.x0 < c.x1 + 3 && c.x0 < o.x1 + 3)) continue; out.push(c); }
  return out;
}
/** Every bay that carries something, for the clearing. */
export const allStrips = () => { const out = []; for (let i = 0; i < BAYS; i++) for (const s of stripsOf(i)) out.push([i, s]); return out; };
