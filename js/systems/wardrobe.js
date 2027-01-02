// The cloth on the crowd: a table of outfits, the sheet of patterns and logos, and the shader that dresses a figure.
// Each figure is one photographed body. Its folds and shade are kept, its colours are replaced garment by garment; patterns lie
// on it in real metres, along the limb (aFab); graphics are laid flat on the chest or the back of the figure at rest.
import * as THREE from 'three';
import { asset } from '../core/assets.js';
import { TILES, CLOTH, FITS, TRADES, BODY } from './wardrobe-data.js';

const N = 512, ROW = 6, W = 7, tile = Object.fromEntries(TILES.map(([n], i) => [n, i])), TRIM = { badge: 1, edge: 2, bands: 3, apron: 4, placket: 5 };
/** Metres a tile covers, across and down. */
const SIZE = { pinstripe: [.20, .20], iris: [.62, .62], orbit: [.62, .62], fennel: [.27, .27], sardine: [.29, .29], brocade: [.25, .19], tape: [.62, .62], ribbon: [.62, .62], namestripe: [.24, .24], brushed: [.25, .25], m_os: [.17, .17], m_c: [.19, .19], m_fv: [.18, .18], check: [.11, .11], breton: [.20, .20], glen: [.14, .14] };
/** The figures in thobe and keffiyeh. */
export const KEFFIYEH = /^(Male_Adult_(19|21)|Thobe_Male_\d+)$/;
/** The women in a headscarf that changes colour with the outfit. */
export const HEADSCARF = /^(Female_Adult_06|Scarf_Female_\d+)$/;
/** quiet to staff: who passes by (wear-mix.js). house: those who serve in a shop. The rest: trades with a uniform of their own. */
export const CLASSES = ['quiet', 'loud', 'office', 'street', 'staff', 'house', 'nomad', ...new Set(Object.values(TRADES))];
const BARE = [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]], lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
export const tileOf = n => n ? tile[n] : -1, colourOf = h => lin(h), groundOf = n => TILES[tile[n]][1];

const image = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
const pixels = (img, x, y, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, x, y, w, h, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };

/** Loads the sheets and lays out the table: one row per outfit, seven texels (top, bottom, straps of a backpack, scarf, graphics, trim, metres a repeat covers on top and scarf). */
let loading = null; export const loadWardrobe = names => loading ||= load(names);
async function load(names) {
  const [sheet, regions] = await Promise.all([image(asset('people/cloth.webp')), image(asset('people/regions.png'))]);
  const all = new Uint8Array(N * N * 4 * TILES.length); TILES.forEach((t, i) => all.set(pixels(sheet, i % ROW * N, Math.floor(i / ROW) * N, N, N), i * N * N * 4));
  const cloth = new THREE.DataArrayTexture(all, N, N, TILES.length); Object.assign(cloth, { format: THREE.RGBAFormat, colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  const rows = [], outfits = [], of = names.map(name => {
    const was = CLOTH[name] || BARE, wear = Object.fromEntries(['all', ...CLASSES].map(k => [k, []]));
    for (const [cls, top, bottom, o = {}] of FITS[name] || [[TRADES[name], null, null]]) {       // a uniform stays as photographed
      const id = outfits.length, g = o.front || o.back, paint = (v, old) => v == null ? [...(old ? old.slice(1) : [.05, .05, .05]), -2] : typeof v === 'string' ? [...groundOf(v), v in SIZE ? tile[v] : -1] : [...lin(v), -1];
      const t = paint(top, was[0]), b = paint(bottom, was[1]), s = o.bag?.[0] === 'pack' ? [...lin(o.bag[1]).map(v => v * .7), 1] : [0, 0, 0, 0], h = paint(o.scarf, KEFFIYEH.test(name) ? [0, .62, .34, .32] : [0, .75, .73, .70]);
      rows.push(...t, ...b, ...s, ...h, tileOf(o.front?.[0]), g?.[1] || 1, tileOf(o.back?.[0]), o.silk || 0, ...(o.trim ? [...lin(o.trim[1]), TRIM[o.trim[0]]] : [0, 0, 0, 0]), ...(SIZE[top] || [.2, .2]), ...(SIZE[o.scarf] || [.2, .2]));
      outfits.push({ id, cls, bag: o.bag ? { kind: o.bag[0], tile: tileOf(o.bag[2]), colour: o.bag[1] ? lin(o.bag[1]) : groundOf(o.bag[2]) } : null, print: !!g || typeof top === 'string', look: top ?? name });
      wear[cls].push(id); if (CLASSES.indexOf(cls) < 4) wear.all.push(id);
    }
    return wear;
  });
  const fits = new THREE.DataTexture(new Float32Array(rows), W, outfits.length, THREE.RGBAFormat, THREE.FloatType); fits.needsUpdate = true;
  const none = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat); none.needsUpdate = true;
  const region = names.map(name => { const k = Object.keys(CLOTH).indexOf(BODY[name] || name); if (k < 0) return none; const t = new THREE.DataTexture(new Uint8Array(pixels(regions, k % 3 * N, Math.floor(k / 3) * N, N, N)), N, N, THREE.RGBAFormat); Object.assign(t, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true }); return t; });
  return { cloth, fits, region, of, outfits };
}

/** Uniforms for one figure. marks: heights of its neck and chest at rest, and how far out its cuffs are. */
export const wearUniforms = (w, k, name, marks) => { const c = CLOTH[name] || BARE, L = c.map(q => q ? q[0] : 1); return { tFits: { value: w.fits }, tCloth: { value: w.cloth }, tRegion: { value: w.region[k] }, uGain: { value: new THREE.Vector4(1 / L[0], 1 / L[1], 1 / L[2], KEFFIYEH.test(name) ? 1.9 : 1.35) }, uSoft: { value: new THREE.Vector3(...L.map(v => v < .03 ? .6 : .9)) }, uMarks: { value: new THREE.Vector4(...marks) } }; };
export const WEAR_VP = 'attribute vec4 aFab; attribute float iFit; varying vec4 vRest, vFab;';
export const WEAR_V = 'vRest = vec4(aFab.zw, 0., -normal.y); vFab = vec4(aFab.xy, aCloth, iFit);';
export const WEAR_FP = /* glsl */`varying vec4 vRest, vFab; uniform highp sampler2D tFits; uniform mediump sampler2DArray tCloth; uniform sampler2D tRegion; uniform vec4 uGain, uMarks; uniform vec3 uSoft; float lnSilk;
vec3 lnBolt(float k, vec2 m, vec2 p, vec2 dx, vec2 dy){ vec2 s = 1. / m; return textureGrad(tCloth, vec3(p * s, k), dx * s, dy * s).rgb; }
vec3 lnWear(vec3 b, vec2 uv){
  int id = int(vFab.w + .5); vec4 A = texelFetch(tFits, ivec2(0, id), 0), B = texelFetch(tFits, ivec2(1, id), 0), C = texelFetch(tFits, ivec2(2, id), 0), D = texelFetch(tFits, ivec2(3, id), 0), G = texelFetch(tFits, ivec2(4, id), 0), T = texelFetch(tFits, ivec2(5, id), 0), Z = texelFetch(tFits, ivec2(6, id), 0);
  vec3 m = texture2D(tRegion, clamp(uv * 2., 0., 1.)).rgb * step(.5, vFab.z) * step(vFab.z, 1.5), o = b; vec2 dx = dFdx(vFab.xy), dy = dFdy(vFab.xy), rx = dFdx(vRest.xy), ry = dFdy(vRest.xy);
  float L = dot(b, vec3(.3, .6, .1)) + 1e-4, fp = max(length(rx), length(ry)) + .0006; lnSilk = 0.;
  if (m.r > .004) { vec3 c = A.w > -.5 ? lnBolt(A.w, Z.xy, vFab.xy, dx, dy) : A.rgb; float s = clamp(pow(L * uGain.x, uSoft.x), uSoft.x < .7 ? .5 : .2, 1.7); if (A.w < -1.5) { c = b; s = 1.; }
    float f = vRest.w > 0. ? 1. : -1., k = f > 0. ? G.x : G.z; vec2 flip = vec2(f, -1.) / G.y, q = (vRest.xy - vec2(0., uMarks.y)) * flip + .5;
    if (k > -.5 && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. && abs(vRest.w) > .12) { vec3 g = textureGrad(tCloth, vec3(q, k), rx * flip, ry * flip).rgb; c = mix(c, g, smoothstep(0., .03, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)))); if (A.w < -1.5) s = clamp(pow(L * uGain.x, uSoft.x), uSoft.x < .7 ? .5 : .2, 1.7); }
    float x = abs(vRest.x), d = uMarks.x - vRest.y, arm = step(uMarks.z * .62, x);
    if (T.w > 4.5) { float a = smoothstep(fp, -fp, x - .012) * step(0., vRest.w) * step(d, .36) * step(-.06, d); c = mix(c, T.rgb * mix(.7 + .5 * abs(sin(vRest.y * 260.)), 1., smoothstep(.003, .012, fp)), a); }
    else if (T.w > 3.5) { float a = smoothstep(fp, -fp, x - .155) * smoothstep(-fp, fp, d - .20) * step(0., vRest.w); a = max(a, smoothstep(fp, -fp, abs(x - .09) - .012) * step(d, .21) * step(0., vRest.w)); c = mix(c, T.rgb, a); }
    else if (T.w > 2.5) { float a = smoothstep(fp, -fp, abs(d - .27) - .026) + smoothstep(fp, -fp, abs(d - .40) - .026) + smoothstep(fp, -fp, x < .2 && d < .27 ? abs(x - .10) - .024 : 1.); c = mix(c, T.rgb, min(1., a) * (1. - arm)); }
    else if (T.w > 1.5) { float hem = smoothstep(fp, -fp, vRest.y - uMarks.w - .055), cuff = smoothstep(-fp, fp, x - uMarks.z + .045), pl = smoothstep(fp, -fp, x - .014) * step(0., vRest.w) * step(d, .42) * step(0., d), a = max(max(hem, cuff), pl); vec2 w = vec2(vFab.x, vFab.y) * 90.; float braid = mix(.72 + .5 * abs(sin(w.x + sin(w.y)) * sin(w.y)), 1., smoothstep(.004, .02, fp)); c = mix(c, T.rgb * braid, a * .9); }
    else if (T.w > .5 && vRest.w > 0.) { float t = clamp((d - .02) / .33, 0., 1.), a = smoothstep(fp, -fp, abs(x - mix(.085, .012, t)) - .0065) * step(d, .36); c = mix(c, T.rgb, a * (1. - arm)); vec2 e = abs(vec2(vRest.x, d - .41)) - vec2(.030, .046); float card = smoothstep(fp, -fp, max(e.x, e.y)); c = mix(c, d < .385 ? T.rgb : max(e.x, e.y) > -.003 ? vec3(.25) : vec3(.72), card); if (abs(vRest.x + .009) < .010 && abs(d - .408) < .013) c = mix(c, vec3(.16, .12, .10), card); }
    if (C.w > .5 && vRest.w > -.3) { float a = smoothstep(fp, -fp, abs(x - .125 - .03 * smoothstep(.05, .3, d)) - .019) * step(d, .30) * step(-.06, d); c = mix(c, C.rgb, a * (1. - arm)); }
    o = mix(o, c * s, m.r); lnSilk = G.w * m.r; }
  if (m.g > .004 && B.w > -1.5) { vec3 c = B.rgb; o = mix(o, c * clamp(pow(L * uGain.y, uSoft.y), .2, 1.7), m.g); }
  if (vFab.z > 3.5 && D.w > -1.5) { vec3 c = D.w > -.5 ? lnBolt(D.w, Z.zw, vFab.xy, dx, dy) : D.rgb; float s = vFab.z > 4.5 ? clamp(pow(L * 1.9, .35), .5, 1.1) : clamp(L * uGain.w, .25, 1.15); o = c * s; lnSilk = max(lnSilk, G.w); }
  return min(o, max(b, vec3(.80))); }`;
/** For the picture of a figure seen from afar: its cloth in neutral grey, or which garment is where. */
export const GREY = 'vec3 lnGrey(vec3 b, vec2 uv, float pick){ vec3 m = texture2D(tRegion, clamp(uv * 2., 0., 1.)).rgb * step(.5, vFab.z) * step(vFab.z, 1.5); float sc = step(3.5, vFab.z), L = dot(b, vec3(.3, .6, .1)) + 1e-4, s = m.r * pow(L * uGain.x, uSoft.x) + m.g * pow(L * uGain.y, uSoft.y) + sc * min(1.2, pow(L * 1.5, .6)); float k = min(1., m.r + m.g + sc); return pick > .5 ? vec3(m.r, m.g, sc) : mix(b, vec3(.4 * min(s / max(k, .01), 1.8)), k); }';

/**
 * Metres of cloth at every corner: y runs down the body or out along the arm, x across it. Found island by island of the flat
 * pattern, from how the figure's own shape stretches over it. d: the merged figure; bones: their names; at: bone positions at rest.
 */
export function fabric(d, bones, at) {
  const n = d.pos.length / 3, up = new Int32Array(n).map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, fab = new Float32Array(n * 2), I = d.idx; for (let t = 0; t < I.length; t += 3) { const a = find(I[t]); up[find(I[t + 1])] = a; up[find(I[t + 2])] = a; }
  const sum = new Map(), P = (i, k) => d.pos[i * 3 + k], isArm = bones.map(b => /UpperArm|Forearm|Clavicle/.test(b) ? /\bL\b|_L_/.test(b) ? 1 : -1 : 0), dir = { 1: at('L'), [-1]: at('R') };
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], k = find(a), S = sum.get(k) || { gx: 0, gy: 0, A: 0, U: 0, turn: 0, arm: 0, w: 0 }; sum.set(k, S); let j = 0; for (let q = 1; q < 4; q++) if (d.wgt[a * 4 + q] > d.wgt[a * 4 + j]) j = q; S.arm += isArm[d.bone[a * 4 + j]]; S.w++;
    const u1 = (d.uv[b * 2] - d.uv[a * 2]), v1 = (d.uv[b * 2 + 1] - d.uv[a * 2 + 1]), u2 = (d.uv[c * 2] - d.uv[a * 2]), v2 = (d.uv[c * 2 + 1] - d.uv[a * 2 + 1]), det = u1 * v2 - u2 * v1, e = [0, 1, 2].map(q => P(b, q) - P(a, q)), f = [0, 1, 2].map(q => P(c, q) - P(a, q)), A = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); if (Math.abs(det) < 1e-9 || A < 1e-9) continue;
    S.A += A; S.U += Math.abs(det); S.turn -= Math.sign(det) * A; (S.t ||= []).push([e, f, u1, v1, u2, v2, det, A, d.nor[a * 3 + 2]]);
  }
  for (const S of sum.values()) { if (!S.t) continue; const arm = Math.abs(S.arm) > S.w * .5 ? Math.sign(S.arm) : 0, D = arm ? dir[arm] : [0, -1, 0]; for (const [e, f, u1, v1, u2, v2, det, A, nz] of S.t) { if (!arm && nz < 0 && S.front !== false && S.t.some(q => q[8] > .3)) continue; const s1 = e[0] * D[0] + e[1] * D[1] + e[2] * D[2], s2 = f[0] * D[0] + f[1] * D[1] + f[2] * D[2]; S.gx += (s1 * v2 - s2 * v1) / det * A; S.gy += (u1 * s2 - u2 * s1) / det * A; } const l = Math.hypot(S.gx, S.gy) || 1, iso = Math.sqrt(S.A / S.U), m = S.turn < 0 ? -1 : 1; S.d = [S.gx / l, S.gy / l]; S.r = [S.d[1] * m, -S.d[0] * m]; S.k = iso; }
  for (let i = 0; i < n; i++) { const S = sum.get(find(i)); if (!S?.d) continue; const u = d.uv[i * 2], v = d.uv[i * 2 + 1]; fab[i * 2] = (u * S.r[0] + v * S.r[1]) * S.k; fab[i * 2 + 1] = (u * S.d[0] + v * S.d[1]) * S.k; }
  return { fab, island: find };
}
