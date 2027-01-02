// The ordinary shops one can walk into: those whose sign says Grocer, Bakery or Lobby. Pure data, no three.js. Layout,
// colours and the shape of the front are chosen in street-looks.js and kept with the cell. North frame, as in strip-plan.js.
import { kindOf, BAYS } from '../config.js';
import { variantOf, heroOf, landmarkTakes } from '../layout.js';
import { hash } from '../core/rng.js';
import { massing, USE } from './buildings-layout.js';
import { brandsOf } from './brand-plan.js';
import { stripsOf, PARK } from './strip-plan.js';
import { worksOf } from './works-plan.js';
import { LUXURY } from '../districts.js';
import { frontOf } from './street-looks.js';

const cache = new Map();
/** The ordinary shops of bay i that one can enter, or that have a name (names.js): [{ bay, level, side, trade (none if it cannot be
 *  entered), name, x0, x1, door, half, rec, high, design, look, seed }]. half: half the width of the door, high: the window. */
export function shopsOf(i) {
  let out = cache.get(i); if (out) return out; cache.set(i, out = []); if (cache.size > 90) cache.delete(cache.keys().next().value);
  if (i < 1 || i >= BAYS - 1 || kindOf(i) !== 'std' || heroOf(i)) return out;
  const strips = stripsOf(i), taken = [...brandsOf(i), ...[i - 1, i, i + 1].flatMap(j => j > 0 ? worksOf(j) : []).filter(s => s.bay === i && s.y0 === undefined)];
  for (const L of massing(variantOf(i)).levels) {
    if (strips.some(s => s.level === L.k && s.side === L.side) || landmarkTakes(i, L.k, L.side) || LUXURY.bayList.includes(i) && L.k === LUXURY.level && L.side === LUXURY.side || i === PARK.bay && L.k === PARK.level && L.side === PARK.side) continue;
    for (const c of L.cells) {
      if (c.use !== USE.SHOP || !c.fit && c.name === undefined || c.x1 - c.x0 < 5) continue; const { rec, high, door, half } = frontOf(c), x0 = L.side < 0 ? c.x0 : -c.x1, x1 = x0 + c.x1 - c.x0;
      if (!taken.some(s => s.level === L.k && s.side === L.side && s.x0 < x1 - .2 && s.x1 > x0 + .2)) out.push({ bay: i, level: L.k, side: L.side, trade: c.fit?.trade, name: c.name, x0, x1, door: x0 + door, half, rec, high, design: c.fit?.design, look: c.fit?.look, seed: hash(i, c.r, 606) % 99991 });
    }
  }
  return out;
}
/** Those one can enter. */
export const streetOf = i => shopsOf(i).filter(s => s.trade);
