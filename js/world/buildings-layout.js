// Massing of one bay variant. The front of each level is an irregular partition of the
// elevation into cuboids, each with its own depth: a stepped relief from which every
// exposed wall, soffit and terrace follows exactly. Oblique bars, facets and pods are
// solids placed in front of (or right through) that relief.
// Distances from the centre line are called d (always positive); real z = side * d.
import { fitOf, nameShops } from './street-looks.js';
import { houseOf } from './seat-plan.js';
import { rng, hash } from '../core/rng.js';
import { plan, themeOf, regionOf, THEMES } from '../layout.js';
import { outcropsOf, rockD, footOf } from './crags-plan.js';
import { ID, ROOM } from './buildings-geo.js';
import { FACE, GLASS_IN, EDGE, CORE_HALF_X, CORE_BACK } from '../config.js';

export const BASE = 14, TOP = 84, FLOOR = 3.5;
const CLEAR = 11;                       // lift lobby half width: nothing juts out in front of the core
export const USE = { CLAD: 0, HOME: 1, OFFICE: 2, STUDIO: 3, HALL: 4, LIBRARY: 5, CLASS: 6, SPORT: 7, GLASS: 8, BLIND: 9, SHOP: 10, PORTAL: 11, VOID: 12, METAL: 13 };
// Character of each variant: V vertical pixels, H horizontal pixels, O oblique and faceted, T terraced garden, B blobs and lattice
const CHARACTER = ['V', 'H', 'O', 'T', 'V', 'O', 'H', 'T', 'B', 'V', 'O', 'T'];
// High Crags: C buttresses parted by deep clefts and broad at the foot, L overhanging strata, with a few oblique and terraced ones
const CRAGS = ['C', 'L', 'C', 'O', 'L', 'C', 'T', 'C', 'L', 'C', 'O', 'L'];
// Dune Plateau: E earthen towers that step back as they rise, parted by narrow lanes, D long walls that swell and sink like dunes
const DUNES = ['E', 'D', 'E', 'T', 'D', 'E', 'D', 'E', 'T', 'D', 'E', 'D'];
// The four regions between km 10 and 79, in the order loud 0-2, normal 3-7, calm 8-11 (the beat in layout.js):
// The Long Frames: K drawers pulled out by halves, J sliding trays, Q a hanging garden on a quiet wall
const FRAMES = ['K', 'K', 'J', 'J', 'K', 'T', 'K', 'J', 'Q', 'Q', 'J', 'Q'];
// The Tidewater: P clusters of slender pillars, each to a height of its own, N tall narrow quay houses
const TIDE = ['P', 'P', 'P', 'P', 'NPPN', 'P', 'PNNP', 'TP', 'NPPN', 'P', 'PNNP', 'P'];
// Red Foothills: two unlike sides, written north then south; F one folded skin of metal whose ridge runs on from bay to bay, Y a
// still wall in tall flutes. The metal stands to the north but in two designs; four letters: the sides change over at the lift core
const FOLDS = ['FY', 'FY', 'FY', 'FY', 'FY', 'FYYF', 'FY', 'YF', 'FY', 'FY', 'FYYF', 'FY'];
// Wadi Ranges: G tall sheets of glass at three depths, M narrow masses parted by slots, W three planted shelves to a level
const GLASS = ['G', 'M', 'W', 'G', 'W', 'M', 'G', 'W', 'G', 'W', 'G', 'M'];
const CLEAN = 'KJQPNFYGMW';             // their masses start cleanly at the height of the shops, with little jitter
// The Seat: S broad quiet slabs of stone, one behind the other
const OWN = { frames: FRAMES, tide: TIDE, folds: FOLDS, glass: GLASS, crags: CRAGS, dunes: DUNES, seat: ['S'] }, OTHER = { frames: ['K', 'J', 'Q'], tide: ['P', 'N', 'P', 'T'], glass: ['G', 'W', 'M'],
   crags: ['C', 'L', 'C', 'O', 'T'], dunes: ['E', 'D', 'E', 'D', 'T'], seat: ['S', 'S', 'T'] }, PLAIN = ['V', 'H', 'V', 'O', 'T'];
/** The character of design v on one side (-1 north, 1 south) and in one half (-1 west of the lift core, 1 inland of it). A landmark bay takes a normal one of its region. */
export const characterOf = (v, side = -1, half = -1) => {
  const t = THEMES.find(q => q.id === themeOf(v)), own = OWN[regionOf(v)]; if (!own) return CHARACTER[v % CHARACTER.length];
  const c = own[(v - t.first + (t.in ? 3 : 0)) % own.length], at = (side > 0 ? 1 : 0) + (half > 0 ? 2 : 0); return c[at % c.length];
};
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

function noise2(seed) {
  const h = (i, j) => hash(seed, i, j) / 4294967296;
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j); return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g) * 2 - 1; };
}
// Cuboid sizes per character: [min width, max width, min floors, max floors]
const GRAIN = { V: [3.5, 10, 3, 13], H: [11, 34, 1, 3], O: [9, 22, 2, 6], T: [12, 36, 1, 2], B: [8, 20, 2, 5], C: [4, 13, 3, 12], L: [14, 42, 1, 3], E: [7, 19, 4, 14], D: [17, 46, 1, 3], S: [9, 20, 5, 14],
  K: [16, 34, 2, 3], J: [20, 46, 1, 2], Q: [16, 40, 2, 5], N: [5, 13, 3, 9], F: [16, 32, 4, 8], Y: [7, 18, 8, 20], G: [14, 34, 8, 20], M: [6, 14, 6, 20], W: [12, 30, 1, 3] };

function split(rect, st, r, out) {
  const [x0, x1, y0, y1] = rect, w = x1 - x0, h = y1 - y0, [wa, wb, fa, fb] = GRAIN[st], ha = fa * FLOOR, hb = fb * FLOOR;
  const canW = w >= wa * 2, canH = h >= ha * 2, bigW = w > wb, bigH = h > hb;
  if ((!bigW && !bigH && r.chance(.62)) || (!canW && !canH)) { out.push({ x0, x1, y0, y1, style: st }); return; }
  let alongX = bigW && bigH ? r.chance(w / wb / (w / wb + h / hb)) : bigW ? true : bigH ? false : canW && (!canH || r.chance(.5));
  if (alongX && !canW) alongX = false; if (!alongX && !canH) alongX = true;
  if (alongX && canW) { const c = Math.round(clamp(r.range(.28, .72) * w, wa, w - wa) * 2) / 2 + x0; split([x0, c, y0, y1], st, r, out); split([c, x1, y0, y1], st, r, out); }
  else { let c = Math.round(lerp(y0 + ha, y1 - ha, r()) / FLOOR) * FLOOR; if (c - y0 < 2.5 || y1 - c < 2.5) { out.push({ x0, x1, y0, y1, style: st }); return; } split([x0, x1, y0, c], st, r, out); split([x0, x1, c, y1], st, r, out); }
}

/** Trays: rows right across a half of the bay, each of one or two drawers 15 to 40 m long, the joints never one above the other. */
function trays([x0, x1, y0, y1], st, r, out) {
  const W = x1 - x0; let last = 0;
  for (let y = y0; y1 - y > .01;) {
    let h = st === 'K' ? r.pick([7, 7, 10.5]) : r.pick([7, 7, 7, 10.5, 14]); if (y1 - y - h < 7) h = y1 - y;
    let c = W < 32 || r.chance(W < 44 ? .5 : .18) ? 0 : x0 + Math.round(r.range(15, W - 15)); if (c && Math.abs(c - last) < 5) c = c + 7 < x1 - 14 ? c + 7 : c - 7; last = c;
    for (const [a, b] of c ? [[x0, c], [c, x1]] : [[x0, x1]]) out.push({ x0: a, x1: b, y0: y, y1: y + h, style: st }); y += h;
  }
}

/** Pillars: columns side by side, each in two pieces, its own up to its top and the wall above it (over). */
function pillars([x0, x1, y0, y1], r, out) {
  for (let x = x0; x1 - x > .01;) {
    let w = r.range(3.5, 9); if (x1 - x - w < 3.5) w = x1 - x; if (w > 10) w /= 2;
    const b = x1 - x - w < .01 ? x1 : x + w, top = BASE + Math.round(r.range(.35, .95) * (TOP - BASE) / FLOOR) * FLOOR;
    if (top < y1 - 7) { if (top > y0 + 7) out.push({ x0: x, x1: b, y0, y1: top, style: 'P' }, { x0: x, x1: b, y0: top, y1, style: 'P', over: true }); else out.push({ x0: x, x1: b, y0, y1, style: 'P', over: true }); }
    else out.push({ x0: x, x1: b, y0, y1, style: 'P' });
    x = b;
  }
}

// Front distance wanted by each character at height h above the deck
function relief(st, h, k, x, turn) {
  const t = (h - BASE) / (TOP - BASE), up = (k - 2) * 1.2;
  if (st === 'V') return 41 - 18 * smooth(t / .72) + up;                      // corbels out like stalactites
  if (st === 'H') return 39 - 12 * Math.sin(Math.min(1, t * 1.25) * 2.3) + up;
  if (st === 'T') return h < 21 ? 31 : 21 + 37 * t + up;                      // steps back in garden terraces
  if (st === 'C') { const c = Math.abs(Math.sin(x * .105 + turn * 6.28)), cleft = 1 - smooth(c / .62); return 26 + 15 * smooth(t) + 27 * cleft * (.55 + .45 * t); }   // leans back as a rock face does
  if (st === 'L') { const s = (h - BASE) / 17.5 + turn, q = s - Math.floor(s); return 44 - 17 * q + 5 * t; }          // each bed of rock overhangs the one below
  if (st === 'E') { const c = Math.abs(Math.sin(x * .082 + turn * 6.28)); return 27 + 5.5 * Math.floor(t * 3.4) + 20 * (1 - smooth(c / .34)); }
  if (st === 'D') return 38 - 13.5 * Math.sin(x * .047 + h * .038 + turn * 6.28) + 5 * t;
  if (st === 'S') return 40 - 9 * smooth(t) + up;
  if (st === 'O') return 47 - 5 * smooth(t);
  const H = (a, b) => hash(a, b, Math.round(turn * 997)) / 4294967296;
  if (st === 'K') { const f = Math.floor((h - BASE) / 7); return 31 + 9 * (f & 1) + 5 * (H(f, 41) - .5) + up; }                // drawers, every other one pushed in
  if (st === 'J') return 36 + 9 * Math.sin(x * .09 + Math.floor((h - BASE) / 10.5 + turn * 3) * 2.4) + 6 * t;                  // trays slid past one another
  if (st === 'Q') return 41 + 1.5 * Math.sin(x * .04) + 2 * t;
  if (st === 'P') return 47 - 19 * smooth((Math.abs(Math.sin(x * .118 + turn * 6.28)) - .3) / .5) + 5 * (H(Math.round(x), 3) - .5);      // clusters, 27 m from one to the next
  if (st === 'N') return h < 28 + 9 * Math.sin(x * .06 + turn * 6.28) ? 30 : 40 + 3 * t;
  if (st === 'F') return 46 - 3 * t;
  if (st === 'Y') return 36 + 3 * Math.floor(2.99 * H(Math.floor((x + 70) / 19), 9));
  if (st === 'G') return 33 + 5 * Math.floor(2.99 * H(Math.floor((x + 70) / 23), 43)) + 4 * t;
  if (st === 'M') return ((x + 70) / 17 + turn) % 1 < .3 ? 54 : 30 + 4 * t;
  if (st === 'W') { const s = (h - BASE) / 23.3 + turn; return 31 + 11 * (s - Math.floor(s)) + 3 * t; }
  return 47 + 4 * t;
}
/* ---------- the folded skin of Red Foothills ---------- */
const SKIN_BACK = 50;
/**
 * One skin of sheet metal over half a bay: triangles between a foot above the shops, a ridge and a top under the next deck. It leans
 * out to the ridge, which climbs and dips once in the half and comes back to one height and one depth at the bay edge, so it runs on
 * into the next bay. { P: rows of corners [x, y, d], tris: [[a, b, c], lower] }. y above the ground of the level.
 */
function skinOf(v, side, k, t, y0) {
  const loud = v - THEMES.find(q => q.id === 'folds').first, a = loud < 3 ? [24, 16] : loud < 8 ? [14, 9] : [-7, 4], H = (i, j, n) => hash(v, side, k * 10 + n, i * 16 + j + (t > 0 ? 200 : 0)) / 4294967296 - .5;
  const N = 5, LOW = 2, UP = 2, M = LOW + UP, P = [], tris = [];
  for (let i = 0; i <= N; i++) {
    const inner = i > 0 && i < N, x = t * (CLEAR + (70 - CLEAR) * i / N + (inner ? H(i, 0, 1) * 5 : 0)), s = Math.sin(x / 140 * 6.28319) ** 2, yr = 42 + a[0] * s + (inner ? H(i, 9, 2) * 5 : 0), n = 27 - a[1] * s, col = [];
    for (let j = 0; j <= M; j++) {
      const free = inner && j !== LOW && j && j < M, low = j <= LOW, q = low ? j / LOW : (j - LOW) / UP;
      const y = (low ? y0 + (yr - y0) * q : yr + (83.9 - yr) * q) + (free ? H(i, j, 3) * 7 : 0), d = (low ? 43.4 + (n - 43.4) * Math.pow(q, 1.25) : n + (42 - n) * Math.pow(q, .8)) + (free ? H(i, j, 4) * 6 : 0);
      col.push([x, y, d]);
    }
    P.push(col);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const A = P[i][j], B = P[i + 1][j], C = P[i + 1][j + 1], D = P[i][j + 1]; for (const q of i + j & 1 ? [[A, B, C], [A, C, D]] : [[A, B, D], [B, C, D]]) tris.push([q, j < LOW]); }
  return { P, tris, back: SKIN_BACK, side, t, sd: hash(v, side, k, 61) & 255 };
}
const PALETTES = {                       // weights for [steel, blue steel, bronze, stone, sand, terracotta]
  V: [44, 20, 19, 12, 3, 2], H: [40, 17, 20, 17, 4, 2], O: [37, 18, 23, 14, 4, 4], T: [34, 14, 20, 21, 8, 3], B: [34, 15, 16, 27, 5, 3],
  C: [14, 15, 7, 46, 12, 6], L: [18, 12, 9, 38, 9, 14],
  K: [14, 0, 2, 4, 80, 0], J: [10, 0, 2, 8, 80, 0], Q: [16, 0, 4, 14, 62, 4], P: [66, 20, 2, 4, 6, 2], N: [30, 10, 4, 34, 18, 4],
  F: [32, 10, 48, 3, 5, 2], Y: [7, 5, 6, 58, 22, 2], G: [12, 70, 6, 8, 2, 2], M: [14, 66, 6, 10, 2, 2], W: [14, 46, 8, 12, 8, 12],
  E: [33, 25, 4, 25, 9, 4], D: [28, 15, 6, 33, 9, 9], S: [10, 6, 14, 46, 20, 4],
};
const weighted = (ws, t) => { let s = ws.reduce((a, b) => a + b) * t; for (let i = 0; i < ws.length; i++) if ((s -= ws[i]) < 0) return i; return ws.length - 1; };

// What fills a cuboid. CLAD is blank metal or stone that greenery.js may drape; METAL is the same skin with a few
// large glowing openings; HALL, SPORT and LIBRARY are one great opening in a thick frame. Only a few cuboids
// keep ordinary storeys of rooms. Shares in percent: CLAD, METAL, HOME, OFFICE, GLASS, STUDIO, then CLASS.
const SHARES = { V: [38, 44, 5, 3, 5, 3], O: [36, 44, 6, 4, 6, 2], H: [20, 56, 7, 5, 5, 3], T: [14, 34, 26, 0, 6, 10], B: [18, 48, 14, 5, 5, 5], C: [46, 26, 12, 4, 6, 3], L: [26, 24, 24, 8, 10, 4], E: [42, 20, 16, 2, 10, 5], D: [20, 22, 30, 6, 12, 6], S: [44, 8, 12, 24, 10, 2],
  K: [12, 3, 50, 5, 18, 12], J: [14, 3, 50, 5, 18, 10], Q: [62, 10, 12, 4, 10, 2], P: [66, 18, 8, 0, 4, 4], N: [20, 18, 38, 4, 10, 8], F: [62, 20, 8, 4, 4, 2], Y: [70, 16, 9, 0, 1, 4], G: [8, 4, 6, 4, 76, 2], M: [18, 6, 12, 6, 56, 2], W: [34, 6, 20, 4, 32, 4] };
const FILL = [USE.CLAD, USE.METAL, USE.HOME, USE.OFFICE, USE.GLASS, USE.STUDIO, USE.CLASS];
function programme(c, r) {
  const w = c.x1 - c.x0, h = c.y1 - c.y0;
  if (c.style === 'K' || c.style === 'J') { let t = r() * 100; const S = SHARES[c.style]; for (let i = 0; i < S.length; i++) if ((t -= S[i]) < 0) return FILL[i]; return USE.HOME; }      // drawers only: no halls, no slits
  if (w < 5) return r.chance(.86) ? USE.CLAD : USE.GLASS;
  let t = r();
  if (w >= 16 && h >= 10 && w <= 30 && h <= 18 && t < .10) return USE.SPORT;
  if (w >= 7 && w <= 26 && h >= 6.9 && h <= 15 && t < .20) return USE.HALL;
  if (w >= 5 && w <= 14 && h >= 9 && h <= 26 && t > .94) return USE.LIBRARY;
  t = t * 997 % 1 * 100; const S = SHARES[c.style];
  for (let i = 0; i < S.length; i++) if ((t -= S[i]) < 0) return FILL[i];
  return USE.CLASS;
}

/** One level on one side: { cells, tops, soffits, sides, solids, pods } */
function level(v, side, k) {
  const r = rng(v, side + 5, k, 99), n = noise2(hash(v, side, k)), cells = [];
  const house = houseOf(v, side), seat = k === 2 && house, reg = regionOf(v), mainOf = t => house && k > 2 ? 'T' : characterOf(v, side, t), other = t => seat ? 'S' : reg === 'folds' ? mainOf(t) : r.pick(OTHER[reg] || PLAIN), turn = themeOf(v) ? r() : 0, soft = themeOf(v) === 'dunes', bare = THEMES.some(q => q.id === reg && q.beat);
  if (k === 4 && themeOf(v) === 'midway') return { tops: [], soffits: [], sides: [], cells, solids: [], pods: [], skins: [], side, k };      // the park lies here
  const portals = plan(v).portals.filter(p => p.level === k && p.side === side);
  const solids = [], pods = [], skins = [], loud = bare && v - THEMES.find(q => q.id === reg).first < 3, rocks = outcropsOf(v).filter(o => o.level === k && o.side === side);
  // behind and beside the core tower
  cells.push({ x0: -CORE_HALF_X, x1: CORE_HALF_X, y0: 0, y1: TOP, d: CORE_BACK, use: USE.BLIND, pal: ID.SAND, fixed: true, style: 'V' });
  for (const t of [-1, 1]) { const a = t * CORE_HALF_X, b = t * CLEAR; cells.push({ x0: Math.min(a, b), x1: Math.max(a, b), y0: 0, y1: TOP, d: 45.2, use: USE.CLAD, pal: ID.BLUE, fixed: true, style: 'V' }); }
  for (const t of [-1, 1]) {
    const X0 = t > 0 ? CLEAR : -70, X1 = t > 0 ? 70 : -CLEAR, st = (q => loud || bare && q < .84 || q < .62)(r()) ? mainOf(t) : other(t), clean = CLEAN.includes(st), spin = clean && t > 0 ? (turn + .382) % 1 : turn;
    const gates = portals.filter(p => p.x0 >= X0 && p.x1 <= X1);
    const bulge = r.range(-4, 3), up = [], mid = (X0 + X1) / 2;
    // one great outcrop and one hollow in every half: the ravine
    const out = [mid + r.range(-22, 22), r.range(34, 72), r.range(7, 13), r.range(10, 17)], hol = [mid + r.range(-24, 24), r.range(26, 74), r.range(7, 14), r.range(8, 14)], bump = ([bx, by, a, s], x, y) => a * Math.exp(-((x - bx) ** 2 + ((y - by) * 1.1) ** 2) / (2 * s * s));
    // shops and halls along the boulevard
    let x = X0; const stop = gates.length ? gates[0] : null, runs = stop ? [[X0, stop.x0], [stop.x1, X1]] : [[X0, X1]];
    if (seat) for (let q = 0; q < 3; q++) { const w = (X1 - X0) / 3, wing = (t > 0) === (side < 0) ? 1 : 0; cells.push({ x0: X0 + q * w, x1: X0 + (q + 1) * w, y0: 0, y1: BASE, d: FACE, use: house.rooms ? USE.SHOP : USE.BLIND, bare: !house.rooms, pal: ID.STONE, fixed: true, style: 'S', state: q === 1 && house.rooms ? { room: house.rooms[wing], look: house.look } : {} }); }
    else for (const [a, b] of runs) { x = a; while (b - x > .01) { let w = r.range(6.5, 15); if (b - x - w < 6) w = b - x; if (w > 17) w /= 2; cells.push({ x0: x, x1: Math.min(b, x + w), y0: 0, y1: BASE, d: FACE, use: USE.SHOP, pal: weighted(PALETTES[st], r()), fixed: true, style: st }); x += w; if (b - x < .01) break; } }
    if (stop) {
      cells.push({ x0: stop.x0, x1: stop.x1, y0: 0, y1: stop.h, d: GLASS_IN, use: USE.PORTAL, pal: ID.SAND, fixed: true, style: st });
      const H = FLOOR * r.int(10, 14);
      if (st === 'K' || st === 'J') { trays([X0, stop.x0, BASE, H], st, r, up); trays([stop.x0, stop.x1, stop.h, H], st, r, up); if (X1 - stop.x1 > .01) trays([stop.x1, X1, BASE, H], st, r, up); trays([X0, X1, H, TOP], st, r, up); }
      else if (st === 'F') { const y0 = stop.h + 1.5; for (const [a, b, c] of [[X0, stop.x0, BASE], [stop.x0, stop.x1, stop.h], [stop.x1, X1, BASE]]) if (b - a > .01) up.push({ x0: a, x1: b, y0: c, y1: y0, style: st, plain: 44 }); up.push({ x0: X0, x1: X1, y0, y1: TOP, style: st, plain: SKIN_BACK }); skins.push(skinOf(v, side, k, t, y0)); }
      else if (st === 'P') { pillars([X0, stop.x0, BASE, TOP], r, up); pillars([stop.x0, stop.x1, stop.h, TOP], r, up); if (X1 - stop.x1 > .01) pillars([stop.x1, X1, BASE, TOP], r, up); }
      else { split([X0, stop.x0, BASE, H], st, r, up); split([stop.x0, stop.x1, stop.h, H], st, r, up); if (X1 - stop.x1 > .01) split([stop.x1, X1, BASE, H], st, r, up);
      split([X0, X1, H, TOP], st, r, up); }
    } else if (st === 'P') pillars([X0, X1, BASE, TOP], r, up);
    else if (st === 'K' || st === 'J') trays([X0, X1, BASE, TOP], st, r, up);
    else if (st === 'F') { up.push({ x0: X0, x1: X1, y0: BASE, y1: TOP, style: st, plain: SKIN_BACK }); skins.push(skinOf(v, side, k, t, BASE + .4)); }
    else split([X0, X1, BASE, TOP], st, r, up);
    for (const c of up) {
      const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2, w = c.x1 - c.x0, h = c.y1 - c.y0;
      if (c.plain) { c.d = c.plain; c.use = c.plain === SKIN_BACK ? USE.BLIND : USE.CLAD; c.pal = c.plain === SKIN_BACK ? ID.DARK : ID.BRONZE; cells.push(c); continue; }
      const edge = smooth((70 - Math.abs(cx)) / 16), jit = st === 'V' ? 4.2 : st === 'H' ? 3.6 : st === 'T' || st === 'D' || clean ? 1.4 : 2.5;
      const row = st === 'K' || st === 'J';      // drawers: each row slides as a whole, its two halves at most 4 m apart
      let d = (c.over ? 45 : relief(st, cy, k, row ? (X0 + X1) / 2 : cx, spin)) + (row ? r.range(-2, 2) : 0) + edge * (row ? 0 : bulge + n(cx / 21, cy / 17) * 5 - bump(out, cx, cy) + bump(hol, cx, cy)) + r.range(-jit, jit);
      if (c.y0 < 21 && st !== 'T' && !clean) d = Math.max(d, r.range(31, 43));                 // the lowest cuboids stay back, raggedly
      c.d = clamp(Math.round(d * 2) / 2, 14.5, 66);
      if (seat && c.y0 < house.top + (house.n === 15 ? 38 : 4)) c.d = Math.max(52, Math.min(58, c.d + 14));      // room for the front of the house
      // granite left standing in the face: the building keeps behind it
      let rock = 0, back = 0; for (const o of rocks) for (let q = 0; q < 49; q++) { const x = c.x0 + w * (q % 7 * .16 + .02), y = c.y0 + h * ((q / 7 | 0) * .16 + .02); if (x < o.x0 || x > o.x1 || y < o.y0 || y > o.y1) continue; const e = rockD(o, x, y); if (e < 54) { rock++; back = Math.max(back, e); } }
      if (rock > 2) c.d = Math.max(c.d, Math.min(58, Math.ceil(back * 2) / 2 + 2)); if (rock > 32) { c.use = USE.CLAD; c.pal = ID.STONE; cells.push(c); continue; }
      // voids: hanging gardens, some open right through to the outer glass
      if (w > 6.5 && w < 26 && h > 6.9 && h < 22 && Math.abs(c.x0) < 69.9 && Math.abs(c.x1) < 69.9 && c.y0 > BASE + 1 && r.chance(.13)) { c.d = r.chance(.5) ? GLASS_IN : r.range(52, 66); c.use = c.d === GLASS_IN ? USE.VOID : USE.GLASS; }
      else c.use = programme(c, r);
      // neighbours tend to share a material, so the pixels gather into larger masses
      const patchOf = hash(v, side, 9, Math.round((cx + r.range(-7, 7)) / 19), Math.round((cy + k * 100 + r.range(-6, 6)) / 23)); c.pal = r.chance(.8) ? weighted(PALETTES[st], patchOf / 4294967296) : weighted(PALETTES[st], r());
      cells.push(c);
    }
    // oblique bars, sheared off at the glass, and faceted wedges
    if (seat || bare || rocks.some(o => o.x1 > X0 && o.x0 < X1)) continue;                  // none across the granite, and none at all between km 10 and 79
    const wantBars = st === 'O' ? r.int(1, 2) : r.chance(soft ? .03 : .16) ? 1 : 0;
    for (let b = 0; b < wantBars; b++) {
      const through = b === 1 || r.chance(.35), tilt = r.range(15, 33) * Math.PI / 180 * (r.chance(.5) ? 1 : -1), yaw = through ? r.range(.6, 1) * (r.chance(.5) ? 1 : -1) : r.range(-.16, .16), S = r.range(11.5, 16.5);
      solids.push({ kind: 'bar', x0: X0 + .2, x1: X1, c: [(X0 + X1) / 2 + r.range(-8, 8), r.range(40, 58), through ? 52 : r.range(27, 36)], tilt, yaw, S, len: through ? 130 : 96, pal: weighted(PALETTES.O, r()), sd: r.int(0, 255), side });
    }
    if (st === 'O' || r.chance(soft ? .03 : .12)) solids.push({ kind: 'wedge', x0: X0 + .2, x1: X1, c: [r.range(X0 + 14, X1 - 14), r.range(30, 66), r.range(34, 42)], size: [r.range(11, 19), r.range(10, 17), r.range(9, 15)], cuts: Array.from({ length: 3 }, () => [r.range(-1, 1), r.range(-1, 1), r.range(-1, -.2), r.range(.45, .72)]), tilt: r.range(-.3, .3), yaw: r.range(-.5, .5), pal: r.pick([ID.BRONZE, ID.STEEL, ID.TERRA, ID.STONE]), sd: r.int(0, 255), side });
    if (st === 'B') for (let b = 0, m = r.int(1, 2); b < m; b++) pods.push({ x: (X0 + X1) / 2 + (b ? 1 : -1) * r.range(10, 16) * (m > 1 ? 1 : .3), y: b ? r.range(52, 66) : r.range(32, 42), d: r.range(34, 40), rx: r.range(14, 20), ry: r.range(8, 11.5), rz: r.range(11, 16), e: r.range(2.1, 2.7), pal: r.pick([ID.STONE, ID.STEEL, ID.STONE]), sd: r.int(0, 255), side });
  }
  for (const o of rocks) { const f = footOf(o); if (f) for (const c of cells) if (c.use === USE.SHOP && c.x1 > f[0] + .8 && c.x0 < f[1] - .8) { c.use = USE.CLAD; c.pal = ID.STONE; c.d = 56; } }      // the rock stands here, not a shop
  cells.forEach((c, i) => { c.i = i; c.sd = hash(v, side, k, i, 5) & 255; c.r = hash(v, side, k, i); if (house && k > 2 && c.r % 5 < 3) c.r += 15 - c.r % 16; if (soft || 'FYGKJQPN'.includes(c.style)) c.soft = true; if (c.use === USE.SHOP) { c.shop = true; c.fit = fitOf(c); } });
  return { ...expose(cells), cells, solids, pods, skins, side, k };
}

// Every exposed face of the stepped relief, from the adjacency of its cuboids
function expose(cells) {
  const tops = [], soffits = [], sides = [];
  for (const a of cells) {
    if (a.y1 === TOP && a.d < EDGE - .6) tops.push({ c: a, x0: a.x0, x1: a.x1, y: TOP, d0: a.d, d1: EDGE - .1 });
    if (Math.abs(a.x0 + 70) < .01) sides.push({ c: a, nx: -1, x: -70, y0: a.y0, y1: a.y1, d0: a.d, d1: 58, blank: true });
    if (Math.abs(a.x1 - 70) < .01) sides.push({ c: a, nx: 1, x: 70, y0: a.y0, y1: a.y1, d0: a.d, d1: 58, blank: true });
    for (const b of cells) {
      if (a === b) continue;
      if (Math.abs(a.x1 - b.x0) < .01) { const y0 = Math.max(a.y0, b.y0), y1 = Math.min(a.y1, b.y1); if (y1 - y0 > .01 && a.d !== b.d) sides.push(a.d < b.d ? { c: a, o: b, nx: 1, x: a.x1, y0, y1, d0: a.d, d1: b.d } : { c: b, o: a, nx: -1, x: a.x1, y0, y1, d0: b.d, d1: a.d }); }
      if (Math.abs(a.y1 - b.y0) < .01) { const x0 = Math.max(a.x0, b.x0), x1 = Math.min(a.x1, b.x1); if (x1 - x0 > .01 && a.d !== b.d) (a.d < b.d ? tops : soffits).push(a.d < b.d ? { c: a, o: b, x0, x1, y: a.y1, d0: a.d, d1: b.d } : { c: b, o: a, x0, x1, y: a.y1, d0: b.d, d1: a.d }); }
    }
  }
  return { tops, soffits, sides };
}

const cache = new Map();
/** levels: 10 entries, side -1 then 1, k 0..4 in each */
export function massing(v) {
  let m = cache.get(v); if (m) return m;
  m = { levels: [] }; for (const side of [-1, 1]) for (let k = 0; k < 5; k++) m.levels.push(level(v, side, k)); nameShops(m.levels, v);
  cache.set(v, m); return m;
}
/** The planted lower lips of the long frames, one in two or so: [{ x0, x1, y, z, side, level }]. */
export function drawerEdges(v) {
  const out = []; if (regionOf(v) !== 'frames') return out;
  for (const L of massing(v).levels) for (const c of L.cells) if ((c.style === 'K' || c.style === 'J') && !c.fixed && [USE.HOME, USE.OFFICE, USE.GLASS, USE.STUDIO, USE.CLASS].includes(c.use) && c.x1 - c.x0 > 6 && c.y1 - c.y0 > 5 && c.r % 5 < 2)
    out.push({ x0: c.x0 + .9, x1: c.x1 - .9, y: L.k * 100 + c.y0 + 1.24, z: L.side * (c.d + .25), side: L.side, level: L.k });
  return out;
}
const PARAPET = .95;
export const isTerrace = t => t.c.use !== USE.PORTAL && t.d1 - t.d0 >= 2.4 && t.x1 - t.x0 >= 2.4 && t.c.y1 > 15 && t.o?.use !== USE.PORTAL;
export { PARAPET };

/** Upward planted faces: [{ x, y, z, w, d, level }], real signed z, y at the planted surface. */
export function terraces(v) {
  const out = [];
  for (const L of massing(v).levels) for (const t of L.tops) if (isTerrace(t)) {
    const d1 = Math.min(t.d1, t.d0 + 26);
    out.push({ x: (t.x0 + t.x1) / 2, y: L.k * 100 + t.y + .05, z: L.side * (t.d0 + d1) / 2, w: t.x1 - t.x0 - .8, d: d1 - t.d0 - .8, level: L.k });
  }
  return out;
}
/** Edges facing the canyon from which vines hang: [{ x0, x1, y, z, side, level }]. */
export function ledges(v) {
  const out = [];
  for (const L of massing(v).levels) for (const t of L.tops) if (isTerrace(t) || (t.d1 - t.d0 > .9 && t.x1 - t.x0 > 3 && t.c.y1 > 15 && t.c.r % 3 === 0))
    out.push({ x0: t.x0 + .2, x1: t.x1 - .2, y: L.k * 100 + t.y + (isTerrace(t) ? PARAPET : .05), z: L.side * (t.d0 - .06), side: L.side, level: L.k });
  return out;
}
