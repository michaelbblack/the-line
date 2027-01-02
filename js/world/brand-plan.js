// Shops with a name of their own: fifteen invented businesses (their signs are the pictures in assets/brands/logos.webp) and the
// ordinary shops they have taken. A brand only takes a shop whose painted room suits it, and never stands twice within three bays on
// one level. Pure data, no three.js; the north frame, as in strip-plan.js.
import { kindOf, BAYS } from '../config.js';
import { variantOf, heroOf, regionOf, landmarkTakes } from '../layout.js';
import { rng } from '../core/rng.js';
import { LUXURY } from '../districts.js';
import { massing, USE } from './buildings-layout.js';
import { stripsOf } from './strip-plan.js';
import { worksOf } from './works-plan.js';
import { FIRMS } from './works-firms.js';

const L = 'LIBRARY', C = 'CAFE', S = 'SHOP', K = 'CLASS', H = 'HALL';
/** id, name, ground of the sign, ink, second colour, rooms that suit it (best first), what hangs over the window. In the order of the picture sheet, four to a row. */
export const BRANDS = [
  ['level-grounds', 'Level Grounds', 0xc6a97e, 0x2e1c10, 0x8a5a2c, [C, H], 'slab'], ['khubz-crumb', 'Khubz & Crumb', 0xf5ead4, 0x7a3a1a, 0xc98a4a, [C, S], 'stripes'], ['shifa', 'Shifa Apothecary', 0x0e3b2b, 0xf0e4c4, 0xc8a24a, [L, S], 'slab'], ['straight-edge', 'Straight Edge', 0x191512, 0xf0e2c6, 0x7d1f24, [S, H], 'stripes'],
  ['glide-works', 'Glide Works', 0x16213d, 0xf2e6cc, 0xd9642a, [K, S], 'slab'], ['sadu-stitch', 'Sadu Stitch', 0x8a1c20, 0xf6efe2, 0x17120f, [S, H], 'stripes'], ['little-horizons', 'Little Horizons', 0xfdf3e2, 0x6a4fb0, 0x6cc2b4, [K], 'rainbow'], ['the-long-read', 'The Long Read', 0xe3a51f, 0x1d3354, 0xb8432c, [L], 'slab'],
  ['tabuk-table', 'Tabuk Table', 0x1f2a63, 0xf2dfb8, 0xb8482a, [C, H], 'stripes'], ['tamra', 'Tamra', 0xe0186c, 0xffb52e, 0xff7a1a, [C], 'stripes'], ['module-makers', 'Module Makers', 0x0f4989, 0xffffff, 0x6fe0ff, [K, H], 'slab'], ['canopy-vine', 'Canopy & Vine', 0x3f5a30, 0xf3ecda, 0xc98a92, [S], 'stripes'],
  ['salt-to-sip', 'Salt to Sip', 0xf1ebdd, 0x1f4fa8, 0xd02c22, [C], 'stripes'], ['mirrorline', 'Mirrorline Optics', 0x0b0b0d, 0xd2aa5a, 0xd2aa5a, [H, S], 'slab'], ['last-500', 'Last 500', 0x101014, 0xffc21a, 0xff4f5e, [H, S], 'slab'],
];
const TURN = [[0, 7, 3, 6, 13], [1, 2, 11, 4, 14], [8, 12, 5, 10, 9]], CRAGS = [[0, 4, 5, 11, 1], [7, 4, 8, 5, 12], [11, 0, 4, 7, 10]]; // in High Crags: bicycles, weaving, books, plants and coffee
const DUNES = [[9, 1, 5, 8, 2], [0, 9, 12, 5, 7], [1, 8, 9, 5, 13]], MIX = { crags: CRAGS, dunes: DUNES };                  // on Dune Plateau: dates, bread, weaving, a long table and the apothecary
/** What the painter put behind a shop window, and where its door is: the first draws of shopfront() in buildings-facade.js. */
function frontOf(c) {
  const r = rng(c.r, 17), k = r(); if (k > .86 || k < .24 || c.r % 5 < 3) return null;      // blocks stand out over the window of three in five: no room for a sign
  const rec = r.pick([1.6, 2.2, 2.8]), room = r.pick([S, C, S, K, C, H, L]), w = c.x1 - c.x0 - 1.1, n = Math.max(1, Math.round(w / 1.9)), door = c.x0 + .55 + (r.int(0, n - 1) + .5) * w / n;
  return { rec, room, door, split: w > 9 };
}
const cache = new Map();
/** The named shops of bay i: [{ bay, level, side, n, x0, x1, door, seed }]. door: the middle of the doorway, near one end. */
export function brandsOf(i) {
  let out = cache.get(i); if (out) return out; cache.set(i, out = []); if (i < 2 || i >= BAYS - 1 || kindOf(i) !== 'std' || heroOf(i) || LUXURY.bayList.includes(i)) return out;
  const M = massing(variantOf(i)), strips = stripsOf(i), near = [i - 1, i, i + 1].flatMap(j => j > 0 ? worksOf(j) : []);
  for (let level = 0; level < 5; level++) {
    const list = []; for (const side of [-1, 1]) { if (strips.some(s => s.level === level && s.side === side) || landmarkTakes(i, level, side)) continue; const mine = near.filter(s => s.bay === i && s.level === level && s.side === side);
      for (const c of M.levels.find(q => q.k === level && q.side === side)?.cells || []) { if (c.use !== USE.SHOP || c.state || c.x1 - c.x0 < 6.4 || c.x1 - c.x0 > 16 || Math.abs(c.x0) > 66 || Math.abs(c.x1) > 66 || c.x0 * c.x1 < 0 || Math.min(Math.abs(c.x0), Math.abs(c.x1)) < 11) continue; const f = frontOf(c); if (!f) continue;
        const n = side < 0, x0 = n ? c.x0 : -c.x1, x1 = n ? c.x1 : -c.x0, door = n ? f.door : -f.door, m = (x0 + x1) / 2; if (mine.some(s => s.x0 < x1 + .5 && s.x1 > x0 - .5)) continue;
                list.push({ bay: i, level, side, x0, x1, rec: f.rec, room: f.room, door: door < m ? x0 + 2.35 : x1 - 2.35, seed: c.r % 99991 }); } }
    const t = (MIX[regionOf(variantOf(i))] || TURN)[(i + level) % 3]; let got = 0;
    for (let k = 0; k < 5 && got < 3; k++) { const n = t[(k + (i / 3 | 0) + level) % 5], b = BRANDS[n]; if (near.some(s => s.level === level && FIRMS[s.brand].logo === n)) continue; let best = null;
      for (const c of list) { const q = b[5].indexOf(c.room); if (c.n !== undefined || q < 0 || list.some(o => o.n !== undefined && o.side === c.side && Math.abs(o.x0 + o.x1 - c.x0 - c.x1) < 30)) continue; const v = q * 10 - Math.min(c.x1 - c.x0, 11) * .5; if (!best || v < best[0]) best = [v, c]; } if (best) { best[1].n = n; out.push(best[1]); got++; } }
  }
  return out;
}
/** The first shop of brand n, going inland. */
export function branch(n) { for (let i = 13; i < 200; i++) for (const s of brandsOf(i)) if (s.n === n && s.level > 0 && s.level < 4) return s; return null; }
