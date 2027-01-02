// Who dresses how, and where: shares of each class of outfit (wardrobe-data.js) by place.
import { bayAt } from '../config.js';
import { themeAt, isMidway } from '../layout.js';
import { inLuxury } from '../districts.js';
import { stripsOf } from '../world/strip-plan.js';
import { hash } from '../core/rng.js';

//                 quiet loud office street staff
const MIX = { street: [.14, .10, .14, .57, .05], lantern: [.42, .34, .06, .10, .08], parade: [.07, .36, .05, .45, .07], office: [.20, .04, .50, .20, .06], seat: [.34, .01, .46, .13, .06], park: [.13, .06, .03, .74, .04] };
const CLASSES = ['quiet', 'loud', 'office', 'street', 'staff'], streets = new Map();
const near = (i, level) => { if (!streets.has(i)) streets.set(i, stripsOf(i).map(s => s.level)); return streets.get(i).includes(level); };
/** The kind of street at X on `level`, side = sign of z. */
export function streetAt(X, level, side) {
  const i = bayAt(X); if (inLuxury(i, level, side)) return 'lantern'; if (themeAt(i) === 'seat') return 'seat'; if (isMidway(i)) return 'park';
  if (near(i, level)) return 'parade'; return hash(Math.floor(i / 3), level, 31) % 100 < 22 ? 'office' : 'street';
}
export function classAt(X, level, side, u) { const m = MIX[streetAt(X, level, side)]; for (let k = 0; k < 5; k++) if ((u -= m[k]) <= 0) return CLASSES[k]; return 'street'; }
