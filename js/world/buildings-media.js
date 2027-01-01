// Night media facades. After dark a few clad surfaces become very large luminous skins: slow abstract
// light in fine bands and pixel blocks, deep blue to violet and pink. Nothing is built for them: the
// cladding shader adds the light where a small table says so.
//
// The table has one column per bay and up to SLOTS rectangles in it. Every rectangle is the exact outline
// of one or more whole cuboids of the massing that are faced in sheet metal (never storeys of homes), so
// the light ends where the cuboids end. Two kinds: clusters (several cuboids side by side) and tall
// strips. They gather round the stations and plaza bridges, appear here and there in other modules, and
// stay away from quiet modules and from variants where homes dominate.
// Row 2s of a column: x0, x1 (bay-local), y0, y1 (absolute). Row 2s + 1: side * nearest depth, deepest depth, style 0..2, seed.
import * as THREE from 'three';
import { BAYS, MODULE, X_WEST, BAY, kindOf } from '../config.js';
import { variantOf, plan, heroOf, VARIANTS } from '../layout.js';
import { hash, rng } from '../core/rng.js';
import { massing, USE, BASE } from './buildings-layout.js';
import { U } from '../core/shared.js';

export const SLOTS = 4;
const SKIN = new Set([USE.CLAD, USE.METAL]);                 // what a media surface may be made of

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
      list[i] = { x0: a.x0, x1: b.x1, y0: a.y0, y1: b.y1, d0: Math.min(a.d0, b.d0), d1: Math.max(a.d1, b.d1), n: a.n + b.n };
      list.splice(j, 1); again = true; break search;
    }
  }
  return list;
}

const cache = new Map();
/** Candidate surfaces of one variant: { clusters, strips, homes } with rectangles { side, k, x0, x1, y0, y1, d0, d1 }. */
export function candidates(v) {
  let c = cache.get(v); if (c) return c;
  const clusters = [], strips = []; let home = 0, all = 0;
  for (const L of massing(v).levels) {
    for (const q of L.cells) if (!q.fixed) { const a = (q.x1 - q.x0) * (q.y1 - q.y0); all += a; if (q.use === USE.HOME) home += a; }
    for (const t of [-1, 1]) {
      // oblique bars, wedges and pods stand in front of the relief: leave those halves alone
      if (L.solids.some(s => (s.x0 + s.x1) * t > 0) || L.pods.some(p => p.x * t > 0)) continue;
      const skin = () => L.cells.filter(q => !q.fixed && SKIN.has(q.use) && q.y0 >= BASE && (q.x0 + q.x1) * t > 0).map(q => ({ x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1, d0: q.d, d1: q.d, n: 1 }));
      const tag = q => ({ ...q, side: L.side, k: L.k, y0: q.y0 + L.k * 100, y1: q.y1 + L.k * 100 });
      for (const q of merge(skin(), 46, 38, true)) { const w = q.x1 - q.x0, h = q.y1 - q.y0; if (w >= 13 && h >= 10 && w * h >= 240 && q.d1 - q.d0 <= 14) clusters.push(tag(q)); }
      for (const q of merge(skin(), 10, 70, false)) { const w = q.x1 - q.x0, h = q.y1 - q.y0; if (w >= 3.5 && w <= 10 && h >= 27 && q.d1 - q.d0 <= 14) strips.push(tag(q)); }
    }
  }
  c = { clusters, strips, homes: home / Math.max(all, 1) }; cache.set(v, c); return c;
}

/** What bay i shows: [{ side, k, x0, x1, y0, y1, d0, d1, style, seed }], at most SLOTS. */
export function mediaOf(i) {
  if (kindOf(i) === 'gate' || heroOf(i)) return [];
  const v = variantOf(i), c = candidates(v), r = rng(i, 9131), toStation = Math.abs((i - 5 + 12 + 2500) % 25 - 12);
  const module = Math.floor((i * BAY - X_WEST) / MODULE), quiet = hash(module, 51) % 100 < 42, housing = c.homes > .16;
  const plaza = plan(v).bridges.some(b => b.kind === 'plaza');
  let nc = 0, ns = 0;
  if (toStation <= 1) { nc = housing ? 1 : 2; ns = toStation ? 1 : 2; }
  else if (!quiet && !housing) { nc = (r.chance(.5) ? 1 : 0) + (plaza ? 1 : 0); ns = r.chance(.4) ? 1 : 0; }
  const out = [], harbour = kindOf(i) === 'harbour';
  const take = (list, n, style) => {
    const pool = list.filter(q => !(harbour && q.k === 0));
    for (let tries = 0; n > 0 && tries < 12 && pool.length && out.length < SLOTS; tries++) {
      const q = pool.splice(Math.floor(r() * pool.length), 1)[0];
      // both walls: the second of a kind goes to the other side when it can; nothing overlaps
      if (out.some(o => o.side === q.side && o.k === q.k && o.x0 < q.x1 + 2 && q.x0 < o.x1 + 2 && o.y0 < q.y1 + 2 && q.y0 < o.y1 + 2)) continue;
      if (out.length && out[out.length - 1].side === q.side && pool.some(p => p.side !== q.side) && tries < 6) { pool.push(q); continue; }
      out.push({ ...q, style: style(), seed: r.int(1, 250) }); n--;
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
    data.set([q.side * (q.d0 - 3.4), q.d1 + .6, q.style, q.seed], ((s * 2 + 1) * BAYS + i) * 4);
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
  // deep blue, blue-violet, violet, magenta-pink
  vec3 c = mix(vec3(.015, .07, .46), vec3(.10, .09, .70), smoothstep(.0, .36, g));
  c = mix(c, vec3(.36, .10, .68), smoothstep(.36, .62, g));
  return mix(c, vec3(.62, .09, .36), smoothstep(.62, .96, g)); }
/* Light of a media surface at p (metres across and up the wall). f: size of a pixel on the wall, in metres. */
vec3 mdLight(vec2 p, float style, float seed, float f){
  float t = uMediaT, s = seed * .731;
  // the picture: two slow soft fields, one drifting sideways and one rising
  float n1 = lnNoise(p * vec2(.055, .036) + vec2(s + t * .011, -t * .017)), n2 = lnNoise(p * vec2(.021, .10) + vec2(s * 1.7 - t * .006, 3.1 - t * .013));
  float g = clamp((.58 * n1 + .42 * n2 - .5) * 2.8 + .5 + .14 * sin(s * 5.), 0., 1.);
  vec2 cell = style < .5 ? vec2(.36, 5.6) : style < 1.5 ? vec2(3.2, .40) : vec2(.60, .60);     // fine uprights, fine courses, pixels
  vec2 q = p / cell; if (style < .5) q.y += lnHash(vec2(floor(q.x), s)) * 7.; else if (style < 1.5) q.x += lnHash(vec2(floor(q.y), s)) * 5.;
  vec2 c = floor(q), e = abs(fract(q) - .5);
  float h = lnHash(c + s), h2 = fract(h * 41.7), fine = 1. - smoothstep(.35, 1.4, f / min(cell.x, cell.y));
  // every element breathes at its own slow rate; pixels gather into blocks that brighten and fade together
  float live = .5 + .5 * sin(h * 6.2832 + t * (.10 + .22 * h2)), b = mix(.30, 1., live * live);
  if (style > 1.5) { float hb = lnHash(floor(p / 2.4) + s * 1.3); b *= mix(.35, 1., smoothstep(-.3, .5, sin(hb * 6.2832 + t * (.05 + .09 * fract(hb * 13.))))); }
  // now and then a soft front crosses the whole surface: upwards on strips and courses, sideways on pixels
  float along = style > 1.5 ? p.x + p.y * .35 : p.y + p.x * .2, ph = fract(t / 46. + s), front = mod(along - ph * 340. + h * 2.5, 340.);
  float sweep = exp(-front * front / 90.) + .5 * exp(-(front - 26.) * (front - 26.) / 260.);
  float gap = 1. - fine * .45 * max(smoothstep(.41, .48, e.x), smoothstep(.41, .48, e.y)) * min(1., .05 / (f + .01));
  float v = mix(style > 1.5 ? .40 : .52, b, fine) * gap * (.50 + .75 * n2 + 1.1 * sweep) * (1. - .30 * smoothstep(.6, 1., g));   // pink carries further: hold it back
  vec3 col = mdRamp(clamp(g + (h - .5) * .22 * fine, 0., 1.));
  col = mix(col, vec3(.04, .42, .66), fine * step(h2, .05) * .8);                                // a few cyan
  col = mix(col, vec3(1., .80, .62), fine * step(.985, h2) * .7 + .08 * sweep);                  // a little warm white
  return col * v; }
/* Radiance added at this fragment, or nothing. xl: bay-local x. n: geometric normal (render axes). */
vec3 mdEmit(vec3 wp, vec3 n, float bay, float f, bool far){
  if (abs(n.y) > .5 || bay < 0.) return vec3(0.);
  float xl = wp.x + (uOriginX - bay * 140.), sg = wp.z < 0. ? -1. : 1., az = abs(wp.z); int col = min(int(bay), ${BAYS - 1});
  for (int i = 0; i < ${SLOTS}; i++) {
    vec4 a = texelFetch(tMedia, ivec2(col, i * 2), 0); if (a.y <= a.x) break;
    if (xl < a.x - .02 || xl > a.y + .02 || wp.y < a.z - .02 || wp.y > a.w + .02) continue;
    vec4 b = texelFetch(tMedia, ivec2(col, i * 2 + 1), 0); if (b.x * sg < 0. || (!far && (az < abs(b.x) || az > b.y))) continue;
    float flank = abs(n.x) > .5 ? 1. : 0.;
    // soft at the outline, so the light seems to sit in the wall, not on a frame
    float edge = smoothstep(0., 1.2, min(min(xl - a.x, a.y - xl), min(wp.y - a.z, a.w - wp.y)) + .5);
    return mdLight(vec2(xl + flank * az, wp.y), b.z, b.w, f) * edge * mix(1., .55, flank);
  }
  return vec3(0.); }
`;
