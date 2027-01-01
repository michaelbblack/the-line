// Night media facades. After dark a few clad surfaces become very large luminous skins: slow abstract
// light in fine bands and pixel blocks, deep blue to violet with a little pink. Nothing is built for them:
// the cladding shader adds the light where a small table says so.
//
// The table has one column per bay and up to SLOTS rectangles in it. Every rectangle is the exact outline
// of one or more whole cuboids of the massing that are faced in sheet metal (never storeys of homes, never
// a cuboid that is mostly one glazed opening), so the light ends where the cuboids end. Three kinds:
// clusters (several cuboids side by side), tall strips, and a few fields: up to FIELD neighbouring
// rectangles that share one picture, so one surface steps across a good part of a level. Fields stand at
// stations and plaza bridges; the rest gather round them, appear here and there in other modules, and stay
// away from quiet modules and from variants where homes dominate.
// Row 2s of a column: x0, x1 (bay-local), y0, y1 (absolute).
// Row 2s + 1: side * nearest depth, deepest depth, style 0..2 + 4 * joined sides (1 left, 2 right, 4 below, 8 above),
//             seed (whole number) + share of the rectangle that is sheet, not opening (fraction).
import * as THREE from 'three';
import { BAYS, MODULE, X_WEST, BAY, kindOf } from '../config.js';
import { variantOf, plan, heroOf } from '../layout.js';
import { hash, rng } from '../core/rng.js';
import { massing, USE, BASE } from './buildings-layout.js';
import { openings } from './buildings-relief.js';
import { U } from '../core/shared.js';

export const SLOTS = 6, FIELD = 4;
const area = q => (q.x1 - q.x0) * (q.y1 - q.y0);
/** Share of a cuboid's face that is glazed opening (the same openings the facade builds). */
const shares = new Map();
function glazed(c) {
  if (c.use !== USE.METAL) return 0;
  let g = shares.get(c); if (g !== undefined) return g;
  const w = c.x1 - c.x0, h = c.y1 - c.y0; g = 0; let framed = false;
  for (const o of openings(w, h, c, true).holes) { g += (o.u1 - o.u0) * (o.v1 - o.v0); if (w - (o.u1 - o.u0) < 3 && h - (o.v1 - o.v0) < 6) framed = true; }
  g = framed ? 1 : g / (w * h); shares.set(c, g); return g;               // an opening that leaves only a ring of sheet is a frame: counts as all glass
}
// what a media surface may be made of: blank sheet, or sheet with openings in less than two fifths of it and none that leaves only a frame
const isSkin = c => c.use === USE.CLAD || (c.use === USE.METAL && glazed(c) < .4);

/** Joins rectangles that share a whole edge while the result stays within maxW x maxH. */
function merge(list, maxW, maxH, sideways) {
  const same = (a, b) => Math.abs(a - b) < .01; let again = true;
  while (again) {
    again = false;
    search: for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
      const a = list[i], b = list[j]; if (i === j) continue;
      const above = same(a.y1, b.y0) && same(a.x0, b.x0) && same(a.x1, b.x1) && b.y1 - a.y0 <= maxH;
      const beside = sideways && same(a.x1, b.x0) && same(a.y0, b.y0) && same(a.y1, b.y1) && b.x1 - a.x0 <= maxW;
      if (!above && !beside) continue;
      list[i] = { x0: a.x0, x1: b.x1, y0: a.y0, y1: b.y1, d0: Math.min(a.d0, b.d0), d1: Math.max(a.d1, b.d1), open: a.open + b.open };
      list.splice(j, 1); again = true; break search;
    }
  }
  return list;
}

/** Length of the edge two rectangles share, and on which side of a it lies (1 left, 2 right, 4 below, 8 above). */
function touch(a, b) {
  const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0), ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  if (Math.abs(a.x1 - b.x0) < .01 && oy > 0) return [oy, 2]; if (Math.abs(a.x0 - b.x1) < .01 && oy > 0) return [oy, 1];
  if (Math.abs(a.y1 - b.y0) < .01 && ox > 0) return [ox, 8]; if (Math.abs(a.y0 - b.y1) < .01 && ox > 0) return [ox, 4];
  return [0, 0];
}
/** Fields: from each large rectangle, take on the largest neighbours while the whole stays within 84 x 70 m and 18 m of depth. */
function fields(rects) {
  const out = [], seen = new Set();
  for (const seed of rects) {
    if (area(seed) < 300) continue;
    const g = [seed]; let x0 = seed.x0, x1 = seed.x1, y0 = seed.y0, y1 = seed.y1, d0 = seed.d0, d1 = seed.d1;
    while (g.length < FIELD) {
      let best = null;
      for (const q of rects) {
        if (g.includes(q) || area(q) < 60 || (best && area(q) <= area(best))) continue;
        if (!g.some(m => touch(m, q)[0] >= 4)) continue;
        if (Math.max(x1, q.x1) - Math.min(x0, q.x0) > 84 || Math.max(y1, q.y1) - Math.min(y0, q.y0) > 70 || Math.max(d1, q.d1) - Math.min(d0, q.d0) > 18) continue;
        best = q;
      }
      if (!best) break;
      g.push(best); x0 = Math.min(x0, best.x0); x1 = Math.max(x1, best.x1); y0 = Math.min(y0, best.y0); y1 = Math.max(y1, best.y1); d0 = Math.min(d0, best.d0); d1 = Math.max(d1, best.d1);
    }
    const sum = g.reduce((s, q) => s + area(q), 0), key = g.map(q => rects.indexOf(q)).sort().join();
    if (g.length < 2 || sum < 1300 || seen.has(key)) continue;
    seen.add(key);
    // sides joined to a neighbour over most of their length are not softened, so the picture runs on
    const parts = g.map(a => { let join = 0; for (const b of g) { const [len, bit] = touch(a, b); if (b !== a && len >= .5 * (bit < 4 ? a.y1 - a.y0 : a.x1 - a.x0)) join |= bit; } return { ...a, d0, d1, join }; });
    out.push({ parts, x0, x1, y0, y1, area: sum });
  }
  return out.sort((a, b) => b.area - a.area).slice(0, 3);
}

const cache = new Map();
/** Candidate surfaces of one variant: { clusters, strips, fields, homes }; rectangles are { side, k, x0, x1, y0, y1, d0, d1, open }. */
export function candidates(v) {
  let c = cache.get(v); if (c) return c;
  const clusters = [], strips = [], big = []; let home = 0, all = 0;
  for (const L of massing(v).levels) {
    for (const q of L.cells) if (!q.fixed) { const a = area(q); all += a; if (q.use === USE.HOME) home += a; }
    for (const t of [-1, 1]) {
      // oblique bars, wedges and pods stand in front of the relief: leave those halves alone
      if (L.solids.some(s => (s.x0 + s.x1) * t > 0) || L.pods.some(p => p.x * t > 0)) continue;
      const cells = L.cells.filter(q => !q.fixed && q.y0 >= BASE && (q.x0 + q.x1) * t > 0 && isSkin(q)).map(q => ({ x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1, d0: q.d, d1: q.d, open: glazed(q) * area(q) }));
      const tag = q => ({ ...q, side: L.side, k: L.k, y0: q.y0 + L.k * 100, y1: q.y1 + L.k * 100 });
      const wide = merge(cells.slice(), 46, 38, true);
      for (const q of wide) { const w = q.x1 - q.x0, h = q.y1 - q.y0; if (w >= 13 && h >= 10 && w * h >= 240 && q.d1 - q.d0 <= 14) clusters.push(tag(q)); }
      for (const q of merge(cells.slice(), 10, 70, false)) { const w = q.x1 - q.x0, h = q.y1 - q.y0; if (w >= 3.5 && w <= 10 && h >= 27 && q.d1 - q.d0 <= 14) strips.push(tag(q)); }
      for (const f of fields(wide.filter(q => q.d1 - q.d0 <= 14))) big.push({ ...tag(f), parts: f.parts.map(tag), area: f.area });
    }
  }
  c = { clusters, strips, fields: big, homes: home / Math.max(all, 1) }; cache.set(v, c); return c;
}

/** What bay i shows: [{ side, k, x0, x1, y0, y1, d0, d1, open, join, style, seed }], at most SLOTS. */
export function mediaOf(i) {
  if (kindOf(i) === 'gate' || heroOf(i)) return [];
  const v = variantOf(i), c = candidates(v), r = rng(i, 9131), toStation = Math.abs((i - 5 + 12 + 2500) % 25 - 12);
  const module = Math.floor((i * BAY - X_WEST) / MODULE), quiet = hash(module, 51) % 100 < 42, housing = c.homes > .16;
  const plaza = plan(v).bridges.some(b => b.kind === 'plaza');
  let nc = 0, ns = 0, nf = 0;
  if (toStation <= 1) { nc = housing ? 1 : 2; ns = toStation ? 1 : 2; nf = housing ? 0 : toStation ? (r.chance(.7) ? 1 : 0) : 1; }
  else if (!quiet && !housing) { nc = (r.chance(.5) ? 1 : 0) + (plaza ? 1 : 0); ns = r.chance(.4) ? 1 : 0; nf = r.chance(plaza ? .45 : .07) ? 1 : 0; }
  const out = [], harbour = kindOf(i) === 'harbour', near = (o, q) => o.side === q.side && o.k === q.k && o.x0 < q.x1 + 2 && q.x0 < o.x1 + 2 && o.y0 < q.y1 + 2 && q.y0 < o.y1 + 2;
  // a field takes the place of a cluster: larger surfaces, not more of them
  const pool = c.fields.filter(q => !(harbour && q.k === 0));
  if (nf && pool.length) { const f = r.pick(pool), style = r.pick([2, 2, 0, 1]), seed = r.int(1, 250); for (const q of f.parts) out.push({ ...q, style, seed }); nc = Math.max(0, nc - 1); }
  const take = (list, n, style) => {
    const pool = list.filter(q => !(harbour && q.k === 0));
    for (let tries = 0; n > 0 && tries < 12 && pool.length && out.length < SLOTS; tries++) {
      const q = pool.splice(Math.floor(r() * pool.length), 1)[0];
      // both walls: the next goes to the other side when it can; nothing overlaps
      if (out.some(o => near(o, q))) continue;
      if (out.length && out[out.length - 1].side === q.side && pool.some(p => p.side !== q.side) && tries < 6) { pool.push(q); continue; }
      out.push({ ...q, join: 0, style: style(), seed: r.int(1, 250) }); n--;
    }
  };
  take(c.clusters, nc, () => r.pick([0, 2, 2, 1])); take(c.strips, ns, () => r.pick([1, 1, 0]));
  return out;
}

let table = null;
/** The table as a float texture, BAYS wide. */
export function mediaTable() {
  if (table) return table;
  const data = new Float32Array(BAYS * SLOTS * 2 * 4);
  for (let i = 0; i < BAYS; i++) mediaOf(i).forEach((q, s) => {
    data.set([q.x0, q.x1, q.y0, q.y1], (s * 2 * BAYS + i) * 4);
    data.set([q.side * (q.d0 - 3.4), q.d1 + .6, q.style + 4 * q.join, q.seed + .98 * (1 - q.open / area(q))], ((s * 2 + 1) * BAYS + i) * 4);
  });
  table = new THREE.DataTexture(data, BAYS, SLOTS * 2, THREE.RGBAFormat, THREE.FloatType);
  table.magFilter = table.minFilter = THREE.NearestFilter; table.generateMipmaps = false; table.needsUpdate = true;
  return table;
}

/* The clock of the media. It follows the shared time, but stands still while "reduce motion" is on
   (ui.js marks the page with the class 'still'), and carries on from where it stopped. */
let clock = 37, last = 0;
export const mediaUniforms = () => ({
  tMedia: { value: mediaTable() },
  uMediaT: { get value() { const t = U.uTime.value; if (typeof document === 'undefined' || !document.body.classList.contains('still')) clock += Math.max(0, Math.min(t - last, 2)); last = t; return clock; } },
});

export const mediaPars = /* glsl */`
uniform sampler2D tMedia; uniform float uMediaT;
vec3 mdRamp(float g){
  // deep blue, blue-violet, violet, and magenta-pink only at the very top of the field
  vec3 c = mix(vec3(.012, .06, .44), vec3(.09, .08, .66), smoothstep(.0, .36, g));
  c = mix(c, vec3(.30, .09, .64), smoothstep(.36, .66, g));
  return mix(c, vec3(.56, .08, .36), smoothstep(.70, 1., g)); }
/* Light of a media surface at p (metres across and up the wall). f: size of a pixel on the wall, in metres. */
vec3 mdLight(vec2 p, float style, float seed, float f){
  float t = uMediaT, s = seed * .731;
  // the picture: two slow soft fields, one drifting sideways and one rising. Centred low, so that every surface is
  // mostly blue and violet and the pink stays a minority
  float n1 = lnNoise(p * vec2(.055, .036) + vec2(s + t * .011, -t * .017)), n2 = lnNoise(p * vec2(.021, .10) + vec2(s * 1.7 - t * .006, 3.1 - t * .013));
  float g = clamp((.58 * n1 + .42 * n2 - .5) * 1.7 + .40 + .09 * sin(s * 5.), 0., 1.);
  vec2 cell = style < .5 ? vec2(.36, 5.6) : style < 1.5 ? vec2(3.2, .40) : vec2(.60, .60);     // fine uprights, fine courses, pixels
  vec2 q = p / cell; if (style < .5) q.y += lnHash(vec2(floor(q.x), s)) * 7.; else if (style < 1.5) q.x += lnHash(vec2(floor(q.y), s)) * 5.;
  vec2 c = floor(q), e = abs(fract(q) - .5);
  float h = lnHash(c + s), h2 = fract(h * 41.7), fine = 1. - smoothstep(.35, 1.4, f / min(cell.x, cell.y));
  // every element breathes at its own slow rate; pixels gather into blocks that brighten and fade together
  float live = .5 + .5 * sin(h * 6.2832 + t * (.10 + .22 * h2)), b = mix(.30, 1., live * live);
  if (style > 1.5) { float hb = lnHash(floor(p / 2.4) + s * 1.3); b *= mix(.35, 1., smoothstep(-.3, .5, sin(hb * 6.2832 + t * (.05 + .09 * fract(hb * 13.))))); } else b *= .85;
  // too far to tell the elements apart: the field keeps a coarse grain along them, so it never flattens to one colour
  float far = 1.; if (fine < .999) { vec2 k = style < .5 ? vec2(1.7, 13.) : style < 1.5 ? vec2(12., 2.1) : vec2(5.5, 5.5);
    far = mix(.18, .60, lnNoise(p / k + vec2(s * 2.3 + t * .008, 1.7 - t * .011))); }
  // now and then a soft front crosses the whole surface: upwards on strips and courses, sideways on pixels
  float along = style > 1.5 ? p.x + p.y * .35 : p.y + p.x * .2, ph = fract(t / 46. + s), front = mod(along - ph * 340. + h * 2.5, 340.);
  float sweep = exp(-front * front / 90.) + .5 * exp(-(front - 26.) * (front - 26.) / 260.);
  float gap = 1. - fine * .45 * max(smoothstep(.41, .48, e.x), smoothstep(.41, .48, e.y)) * min(1., .05 / (f + .01));
  float v = mix(far, b, fine) * gap * (.36 + .56 * n2 + .80 * sweep) * (1. - .45 * smoothstep(.55, 1., g));   // pink carries further: hold it back
  vec3 col = mdRamp(clamp(g + (h - .5) * .22 * fine, 0., 1.));
  col = mix(col, vec3(.04, .42, .66), fine * step(h2, .05) * .8);                                // a few cyan
  col = mix(col, vec3(1., .80, .62), fine * step(.985, h2) * .7 + .06 * sweep);                  // a little warm white
  return col * v; }
/* Radiance added at this fragment, or nothing. n: geometric normal (render axes). far: a flat stand-in for the whole bay. */
vec3 mdEmit(vec3 wp, vec3 n, float bay, float f, bool far){
  if (abs(n.y) > .5 || bay < 0.) return vec3(0.);
  float xl = wp.x + (uOriginX - bay * 140.), sg = wp.z < 0. ? -1. : 1., az = abs(wp.z); int col = min(int(bay), ${BAYS - 1});
  for (int i = 0; i < ${SLOTS}; i++) {
    vec4 a = texelFetch(tMedia, ivec2(col, i * 2), 0); if (a.y <= a.x) break;
    if (xl < a.x - .02 || xl > a.y + .02 || wp.y < a.z - .02 || wp.y > a.w + .02) continue;
    vec4 b = texelFetch(tMedia, ivec2(col, i * 2 + 1), 0); if (b.x * sg < 0. || (!far && (az < abs(b.x) || az > b.y))) continue;
    float flank = abs(n.x) > .5 ? 1. : 0., style = mod(b.z, 4.), join = floor(b.z / 4. + .01), seed = floor(b.w);
    // soft at the outline, so the light seems to sit in the wall, not on a frame; not where a neighbour carries the picture on
    vec4 j = step(.5, mod(floor(join / vec4(1., 2., 4., 8.)), 2.)) * 9.;
    float edge = smoothstep(0., 1.2, min(min(xl - a.x + j.x, a.y - xl + j.y), min(wp.y - a.z + j.z, a.w - wp.y + j.w)) + .5);
    // the stand-in has no openings: give it the light of the sheet that is really there
    return mdLight(vec2(xl + flank * az, wp.y), style, seed, f) * edge * mix(1., .55, flank) * (far ? fract(b.w) * .94 : 1.);
  }
  return vec3(0.); }
`;
