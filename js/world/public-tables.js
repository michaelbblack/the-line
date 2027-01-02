// Where the chairs of the boulevard cafes stand, for whoever sits down on them. Found by letting the furniture draw itself
// into a kit that only takes notes, so the two can never disagree.
import { rng } from '../core/rng.js';
import { slotsOf } from './public-plan.js';
import { slot } from './public-furniture.js';

const cache = new Map();
/** Tables on ground k of variant v: [{ x, z, side, seats: [[x, z, yaw towards the table]] }], in metres of the bay. */
export function tablesOf(v, k) {
  const key = v * 8 + k; let out = cache.get(key); if (out) return out; out = [];
  const notes = new Proxy({}, { get: (_, n) => n !== 'stamp' ? () => notes : (what, x, y, z, rot) => { if (what.startsWith('table')) out.push({ x, z, side: Math.sign(z), seats: [] }); else if (what.startsWith('chair')) out[out.length - 1].seats.push([x, z, rot]); } });
  for (const s of [-1, 1]) for (const [t, x, half, seed] of slotsOf(v, k, s).list) if (t === 'cafe') slot(notes, null, rng(seed), t, x, 0, s * 41, half, s > 0 ? Math.PI : 0, 0);
  cache.set(key, out); return out;
}
