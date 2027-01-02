// Where the digital nomads are: people from abroad, most of them from the West, who work from a laptop and stay a month or a
// season. They do not spread out evenly: a few quarters, three bays long on one side of one boulevard, each where the tables are
// many and a coffee house or a shuttle stop is at hand. Pure data, no three.js.
import { BAYS, kindOf, hasShuttleStop } from '../config.js';
import { variantOf, heroOf, themeAt, isMidway, landmarkTakes } from '../layout.js';
import { inLuxury } from '../districts.js';
import { hash } from '../core/rng.js';
import { slotsOf } from './public-plan.js';
import { streetOf } from './street-plan.js';
import { stripsOf } from './strip-plan.js';

const EVERY = 30, cache = new Map();      // one quarter to 4.2 km
const cafes = (i, level, side) => slotsOf(variantOf(i), level, side).list.filter(s => s[0] === 'cafe').length;
const open = i => i > 9 && i < BAYS - 2 && kindOf(i) === 'std' && !heroOf(i) && !isMidway(i) && themeAt(i) !== 'seat';
/** Quarter n: { bay (its middle), level, side }, or null where the city has no room for one. */
export function quarterOf(n) {
  if (cache.has(n)) return cache.get(n); let best = null, top = 0;
  for (let i = n * EVERY + 2; i < n * EVERY + EVERY - 2; i++) { if (!open(i - 1) || !open(i) || !open(i + 1)) continue;
    for (let level = 1; level < 5; level++) for (const side of [-1, 1]) {
      if (inLuxury(i, level, side) || [i - 1, i, i + 1].some(j => landmarkTakes(j, level, side)) || stripsOf(i).some(s => s.level === level && s.side === side)) continue;
      const c = cafes(i, level, side); if (c < 2) continue;
      const score = c * 2 + cafes(i - 1, level, side) + cafes(i + 1, level, side) + 4 * streetOf(i).some(s => s.trade === 'coffee' && s.level === level && s.side === side) + 2 * [i - 1, i, i + 1].some(hasShuttleStop) + hash(i, level, side + 2, 71) % 100 / 100;
      if (score > top) { top = score; best = { bay: i, level, side }; }
    } }
  cache.set(n, best); return best;
}
/** Is this stretch of street part of one? 0 no, 1 its middle bay, .6 the bays on either side. */
export function nomadsAt(i, level, side) { const q = quarterOf(Math.floor(i / EVERY)); return q && q.level === level && q.side === side && Math.abs(q.bay - i) < 2 ? q.bay === i ? 1 : .6 : 0; }
