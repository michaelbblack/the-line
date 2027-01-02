// The ordinary shops one can walk into: those whose sign says Grocer, Bakery or Lobby. Pure data, no three.js. Layout,
// colours and the shape of the front are chosen in street-looks.js and kept with the cell. North frame, as in strip-plan.js.
import { kindOf, BAYS } from '../config.js';
import { variantOf, heroOf } from '../layout.js';
import { hash } from '../core/rng.js';
import { massing, USE } from './buildings-layout.js';
import { brandsOf } from './brand-plan.js';
import { stripsOf } from './strip-plan.js';
import { worksOf } from './works-plan.js';

const cache = new Map();
/** [{ bay, level, side, trade, x0, x1, door, half, rec, high, design, look, seed }]: half the width of the door, high the window. */
export function streetOf(i) {
  let out = cache.get(i); if (out) return out; cache.set(i, out = []); if (cache.size > 60) cache.delete(cache.keys().next().value);
  if (i < 1 || i >= BAYS - 1 || kindOf(i) !== 'std' || heroOf(i)) return out;
  const strips = stripsOf(i), taken = [...brandsOf(i), ...[i - 1, i, i + 1].flatMap(j => j > 0 ? worksOf(j) : []).filter(s => s.bay === i && s.y0 === undefined)];
  for (const L of massing(variantOf(i)).levels) { if (strips.some(s => s.level === L.k && s.side === L.side)) continue; for (const c of L.cells) {
    if (c.use !== USE.SHOP || !c.fit || c.x1 - c.x0 < 5) continue; const { trade, design, look, rec, high, door, half } = c.fit, x0 = L.side < 0 ? c.x0 : -c.x1, x1 = x0 + c.x1 - c.x0;
    if (!taken.some(s => s.level === L.k && s.side === L.side && s.x0 < x1 - .2 && s.x1 > x0 + .2)) out.push({ bay: i, level: L.k, side: L.side, trade, x0, x1, door: x0 + door, half, rec, high, design, look, seed: hash(i, c.r, 606) % 99991 });
  } }
  return out;
}
