// The plan every builder shares. Geometry is generated once per VARIANT and
// reused along the 170 km, so anything here depends on the variant, never on
// the bay index. x is bay-local, from -70 to 70, with the core at 0.
import { BAYS, kindOf } from './config.js';
import { hash, rng } from './core/rng.js';

export const VARIANTS = 12;             // variants 0..11 are ordinary bays
/** Places to be built by hand inside a region, each in bays with designs of their own (variants from `first`). levels and side
 *  (-1 north, 1 south, 0 both) say which grounds and which wall the place will take. Until its builder exists a bay is an
 *  ordinary one of its region. clear: true, set together with the builder, keeps strips, works, nomads and shops with a room
 *  of their own off those grounds, as they keep off the districts drawn by hand. None lies in a station or shuttle-stop bay. */
export const LANDMARKS = [
  { id: 'swim', in: 'frames', bays: [112, 113, 114], first: 126, levels: [4], side: -1 },
  { id: 'shelves', in: 'frames', bays: [184, 185, 186], first: 129, levels: [1, 2, 3], side: 0 },
  { id: 'overhang', in: 'tide', bays: [226, 227, 228], first: 132, levels: [3], side: -1 },
  { id: 'stair', in: 'tide', bays: [274, 275], first: 135, levels: [0, 1, 2, 3, 4, 5], side: 1 },
  { id: 'drift', in: 'folds', bays: [358, 359, 360], first: 137, levels: [2], side: 0 },
  { id: 'still', in: 'folds', bays: [442], first: 140, levels: [1], side: 1 },
  { id: 'crossing', in: 'glass', bays: [520, 521, 522], first: 141, levels: [1, 2, 3, 4], side: 0 },
];
export const landmarkAt = i => LANDMARKS.find(l => l.bays.includes(i)) ?? null;
/** Is this ground of bay i taken by a landmark that is built? */
export const landmarkTakes = (i, level, side) => { const l = landmarkAt(i); return !!l?.clear && l.levels.includes(level) && (!l.side || l.side === side); };

/** Stretches of the line with designs of their own: bays from..to are built from variants first..first + count - 1. Everything
 *  that follows from a variant number (buildings, bridges, galleries, beds, lifts, shuttle stops) is new there by itself.
 *  The first entry that holds a bay or a variant wins, so landmarks stand before the region they lie in (`in`). */
export const THEMES = [...LANDMARKS.map(l => ({ id: l.id, in: l.in, from: l.bays[0], to: l.bays[l.bays.length - 1], first: l.first, count: l.bays.length, each: true })),
  { id: 'frames', from: 72, to: 189, first: 78, count: 12, beat: [3, 5, 4] }, { id: 'tide', from: 190, to: 307, first: 90, count: 12, beat: [3, 5, 4] },
  { id: 'folds', from: 308, to: 457, first: 102, count: 12, beat: [3, 5, 4] }, { id: 'glass', from: 458, to: 565, first: 114, count: 12, beat: [3, 5, 4] },
  { id: 'crags', from: 608, to: 807, first: 12, count: 12 }, { id: 'dunes', from: 915, to: 1129, first: 24, count: 12 },
  { id: 'seat', from: 566, to: 581, first: 36, count: 16, each: true },
  { id: 'midway', from: 582, to: 607, first: 52, count: 26, each: true }];      // each: one design for every bay, in order; beat: how many of the designs are loud, normal and calm
export const themeAt = i => THEMES.find(t => i >= t.from && i <= t.to)?.id ?? null;
export const themeOf = v => THEMES.find(t => v >= t.first && v < t.first + t.count)?.id ?? null;
/** The region a design belongs to: a landmark counts as its region. Ask this, not themeOf, for finishes, planting, shops or clothes. */
export const regionOf = v => { const t = THEMES.find(t => v >= t.first && v < t.first + t.count); return t?.in ?? t?.id ?? null; };

const seq = [];
for (let i = 0; i < BAYS; i++) {        // no variant repeats within four bays
  let v = hash(i, 77) % VARIANTS;
  while (seq.slice(-4).includes(v)) v = (v + 1) % VARIANTS;
  seq.push(v);
}
// A loud design stands at every shuttle stop (i % 6 = 3), normal ones on either side of it, calm ones between. The first bay of a region is a loud one:
// one is to see at the joint that something else begins.
const BEAT = [2, 2, 1, 0, 1, 2];
for (const t of [...THEMES].reverse()) for (let i = t.from, last = [[], [], []]; i <= t.to; i++) {
  if (t.beat) {                         // within a group none comes back before all but two of the others (one, where there are only three) have stood
    const g = i === t.from ? 0 : BEAT[i % 6], n = t.beat[g], first = t.first + t.beat.slice(0, g).reduce((a, b) => a + b, 0), rest = last[g].slice(-Math.max(1, n - 2)); let v = hash(i, 78) % n;
    while (rest.includes(v) || seq.slice(i - 4, i).includes(first + v)) v = (v + 1) % n; last[g].push(v); seq[i] = first + v; continue;
  }
  if (t.each) { seq[i] = t.first + i - t.from; continue; } let v = hash(i, 78) % t.count; while (seq.slice(i - 4, i).includes(t.first + v)) v = (v + 1) % t.count; seq[i] = t.first + v;
}
export const variantOf = i => seq[i];
/** The designs in use around bay i, as [first, count]. At a landmark: those of its region, which the next bays need. */
export const designsAt = i => { const t = THEMES.find(q => !q.in && i >= q.from && i <= q.to); return t ? [t.first, t.count] : [0, VARIANTS]; };

const cache = new Map();
/**
 * bridges: [{level 1..5, x, w, kind}] each spans the canyon |z| <= EDGE at deck level.
 *          kind 'slim' (w 6-9), 'garden' (w 14-20), 'plaza' (w 34-44).
 * portals: [{level 1..4, side -1|1, x0, x1, h}] full-depth public galleries cut through
 *          the building from FACE to the outer glass, floor at deck level, clear height h.
 * footbridges: [{x, w}] small bridges over the stream on the canyon floor (level 0).
 */
export function plan(v) {
  if (cache.has(v)) return cache.get(v);
  const r = rng(v, 4242);
  const bridges = [], portals = [], crag = themeOf(v) === 'crags';
  for (let level = 1; level <= 5; level++) {
    const s = r.chance(.5) ? 1 : -1;
    const roll = r();
    const kind = level === 5 ? 'slim' : roll < (crag ? .14 : .24) ? 'plaza' : roll < (crag ? .66 : .6) ? 'garden' : 'slim';
    const w = kind === 'plaza' ? r.range(34, 44) : kind === 'garden' ? r.range(14, 20) : r.range(6, 9);
    bridges.push({ level, x: s * r.range(16 + w / 2, 66 - w / 2), w, kind });
    if (kind !== 'plaza' && r.chance(.55)) { const w2 = r.range(6, 9); bridges.push({ level, x: -s * r.range(20, 62), w: w2, kind: 'slim' }); }
    if (level < 5) for (const side of [-1, 1]) if (r.chance(.42)) {
      const t = r.chance(.5) ? 1 : -1, pw = r.range(22, 34), c = t * r.range(14 + pw / 2, 68 - pw / 2);
      portals.push({ level, side, x0: c - pw / 2, x1: c + pw / 2, h: r.pick([16, 20, 28]) });
    }
  }
  const own = themeOf(v) === 'seat' ? v - THEMES.find(t => t.id === 'seat').first : -1;
  if (own >= 0) for (let k = portals.length - 1; k >= 0; k--) if (portals[k].level === 2) portals.splice(k, 1);            // the houses of government stand there unbroken
  if (own === 7 || own === 8) { for (let k = bridges.length - 1; k >= 0; k--) if (bridges[k].level === 2) bridges.splice(k, 1); bridges.push({ level: 2, x: own === 7 ? 47.9 : -47.9, w: 44, kind: 'plaza' }); }      // the two halves of the square
  if (themeOf(v) === 'midway') for (const a of [bridges, portals]) for (let k = a.length - 1; k >= 0; k--) if (a[k].level > 3) a.splice(k, 1);
  const footbridges = [{ x: r.range(-55, -15), w: 5 }, { x: r.range(15, 55), w: 5 }];
  const p = { v, bridges, portals, footbridges, beds: beds(v, bridges, footbridges, r).filter(b => b.level < 4 || themeOf(v) !== 'midway') };
  cache.set(v, p);
  return p;
}
/**
 * Planting beds: [{ level 0..5, side -1|1, x0, x1, z0, z1, trees }] with z0 < z1 in real (signed) z.
 * 'public' builds the kerbs and soil; 'greenery' fills them. trees: suggested count.
 * They already keep clear of the lift lobbies, bridge heads and footbridges.
 */
function beds(v, bridges, footbridges, r) {
  const out = [];
  const strip = (level, side, za, zb, gaps, pitch, lmin, lmax) => {
    let x = -70 + r.range(1, 4);
    while (x < 66) {
      const len = r.range(lmin, lmax); let a = x, b = Math.min(69, x + len);
      for (const [g0, g1] of gaps) { if (a >= g0 && a < g1) a = g1; if (b > g0 && a < g0) b = g0; }
      if (b - a > 3.5) out.push({ level, side, x0: a, x1: b, z0: side > 0 ? za : -zb, z1: side > 0 ? zb : -za, trees: Math.max(1, Math.round((b - a) * (zb - za) / pitch)) });
      x = Math.max(b, x + 4) + r.range(3, 5.5);
    }
  };
  const core = [-11, 11];
  for (const side of [-1, 1]) {
    for (let k = 1; k <= 4; k++) strip(k, side, 32, 35, [core, ...bridges.filter(b => b.level === k).map(b => [b.x - b.w / 2 - 1.5, b.x + b.w / 2 + 1.5])], 26, 8, 20);
    const fb = footbridges.map(b => [b.x - 4, b.x + 4]);
    strip(0, side, 7, 16, fb, 48, 14, 34); strip(0, side, 25, 32, [core], 44, 10, 26);
    const rb = [core, ...bridges.filter(b => b.level === 5).map(b => [b.x - b.w / 2 - 2, b.x + b.w / 2 + 2])];
    strip(5, side, 33, 42, rb, 60, 12, 30); strip(5, side, 66, 90, [core], 130, 16, 38);
  }
  return out.sort((a, b) => a.x0 - b.x0);
}
export const planOf = i => plan(variantOf(i));
export { kindOf };

// Hand-designed districts modelled on the published interior views. In these bays
// world/hero-*.js replaces the builders named in HERO_REPLACES; lifts, shuttles and the outer wall stay.
export const HEROES = [
  { id: 'garden', bays: [24, 25, 26] },      // faceted bronze wedges, planted bridges, tall waterfall
  { id: 'park', bays: [34, 35, 36] },        // terrace parkland under a pixelated steel facade, open to the desert
  { id: 'falls', bays: [40, 41, 42] },       // cascading terraces and huge timber-lined cantilevers
];
/** The stadium (world/stadium.js) takes the place of everything above `cut` metres in these bays; the city below it stays as it is. */
export const STADIUM = { bays: [15, 16, 17], cut: 411 };
const MIDWAY = THEMES.find(t => t.id === 'midway');
export const isMidway = i => i >= MIDWAY.from && i <= MIDWAY.to;      // the mega park (world/midway.js): no city above 384 m
export const cutOf = i => STADIUM.bays.includes(i) ? STADIUM.cut : isMidway(i) ? 384 : 0;
/** The same for one builder: the park keeps its trees, the shuttle over its walks and the lift doors. */
export const cutFor = (i, name) => name === 'exterior' ? 0 : isMidway(i) ? name === 'shuttles' || name === 'greenery' || name === 'midway' ? 0 : name === 'lifts' ? 404.6 : 384 : cutOf(i);
/** Where a part of the city is left open for the stadium's steps, in bay-local metres, both sides of the canyon. */
export const gapOf = i => i === STADIUM.bays[0] ? { x0: -71, x1: -64.8, y0: 400.06, y1: 403.6, z0: 25.6, z1: 33 } : i === STADIUM.bays[2] ? { x0: 64.8, x1: 71, y0: 400.06, y1: 403.6, z0: 25.6, z1: 33 } : null;
export const HERO_REPLACES = ['buildings', 'public', 'greenery'];
export const heroOf = i => HEROES.find(h => h.bays.includes(i))?.id ?? null;
