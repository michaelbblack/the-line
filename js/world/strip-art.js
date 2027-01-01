// The art of the commercial stretches: large, glossy, friendly and about nothing. Our own shapes. Each piece stands on
// the spot (x, z) at ground y, faces +z, and keeps within 2 m of its middle. lod 0 close, 1 mid.
import { KIND } from './luxury-kit.js';

/** A ball or egg: centre, radii; n facets round. */
export function ball(S, [x, y, z], r, n = 14) {
  const [a, b, c] = Array.isArray(r) ? r : [r, r, r], m = Math.max(4, n >> 1);
  const P = (i, j) => { const u = i / n * 6.2831853, v = j / m * Math.PI, s = Math.sin(v); return [Math.cos(u) * s, -Math.cos(v), Math.sin(u) * s]; };
  const Q = q => [x + q[0] * a, y + q[1] * b, z + q[2] * c], N = q => { const k = [q[0] / a, q[1] / b, q[2] / c], l = Math.hypot(...k) || 1; return k.map(e => e / l); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = P(i, j), q = P(i, j + 1), r2 = P(i + 1, j + 1), s = P(i + 1, j); S.quadN(Q(p), Q(q), Q(r2), Q(s), N(p), N(q), N(r2), N(s)); }
}
/** A round limb through points [[x, y, z, radius], ...]. */
export function limb(S, pts, n = 10) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  let side = null; const rings = pts.map((p, i) => {
    const t = un(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])); let u = side ? cr(cr(t, side), t) : cr(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]); u = un(u); side = u; const w = cr(t, u);
    return Array.from({ length: n + 1 }, (_, k) => { const a = k / n * 6.2831853, c = Math.cos(a), s = Math.sin(a), q = [0, 1, 2].map(j => u[j] * c + w[j] * s); return [[p[0] + q[0] * p[3], p[1] + q[1] * p[3], p[2] + q[2] * p[3]], q]; });
  });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k]; S.quadN(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1]); }
}
/** Points of a smooth curve through the given ones. */
function curve(p, n) { const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[Math.min(i + 2, p.length - 1)]; for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } out.push(p[p.length - 1]); return out; }
const gloss = (S, hex, rough = .22) => S.set(hex, rough, .05, .1);
function plinth(S, x, y, z, w, d, h = .45) { S.set(0x0d0d10, .4, .2); S.box(x - w, x + w, y, y + h, z - d, z + d, 'fblrt'); S.set(0xff4fa8, .5, 0, 2.4); S.box(x - w - .01, x + w + .01, y + .03, y + .07, z - d - .01, z + d + .01, 'fblr'); }

/** A camel made of party balloons. */
function camel(S, x, y, z, lod, hex = 0xff2f86) {
  plinth(S, x, y, z, 2.0, 1.1); const n = lod ? 8 : 18, k = lod ? 6 : 12, Y = y + .45, B = (dx, dy, dz, r) => ball(S, [x + dx, Y + dy, z + dz], r, n); gloss(S, hex);
  for (const [dx, dz] of [[-.95, .42], [-.95, -.42], [.95, .42], [.95, -.42]]) { B(dx, .62, dz, [.25, .66, .25]); B(dx * .96, 1.72, dz, [.28, .6, .28]); B(dx - .12, .12, dz, [.3, .13, .22]); }
  B(-.55, 2.55, 0, [.85, .62, .66]); B(.6, 2.55, 0, [.85, .62, .66]); B(0, 3.2, 0, [.62, .72, .5]); B(1.5, 2.5, 0, [.34, .15, .15]); B(1.86, 2.36, 0, .13);
  limb(S, curve([[-1.15, Y + 2.5, z, .36], [-1.62, Y + 2.72, z, .31], [-1.72, Y + 3.45, z, .28], [-1.62, Y + 4.1, z, .26]].map(p => [x + p[0], p[1], p[2], p[3]]), lod ? 2 : 5), k);
  B(-1.78, 4.25, 0, [.5, .29, .28]); B(-1.45, 4.58, .17, [.08, .2, .06]); B(-1.45, 4.58, -.17, [.08, .2, .06]);
  S.set(0x08080a, .1, 0); for (const e of [-1, 1]) B(-1.86, 4.36, e * .25, [.08, .1, .05]);
}
/** A falcon in sunglasses, back from the shops. */
function falcon(S, x, y, z, lod) {
  plinth(S, x, y, z, 1.5, 1.3); const n = lod ? 9 : 20, k = lod ? 5 : 10, Y = y + .45, B = (dx, dy, dz, r) => ball(S, [x + dx, Y + dy, z + dz], r, n);
  gloss(S, 0xffc21e); for (const e of [-1, 1]) { limb(S, [[x + e * .42, Y, z + .1, .16], [x + e * .42, Y + .8, z, .2]], k); for (const a of [-.3, 0, .3]) B(e * .42 + a * .8, .1, .42, [.13, .1, .34]); }
  gloss(S, 0xb5622a); B(0, 2.0, -.05, [.9, 1.42, .8]); gloss(S, 0xfff0d8); B(0, 1.95, .2, [.66, 1.15, .68]);
  gloss(S, 0x4a2212); for (const e of [-1, 1]) { B(e * .98, 1.95, -.05, [.24, 1.2, .6]); B(e * 1.02, 1.0, -.2, [.16, .6, .36]); } B(0, .75, -.85, [.42, .7, .2]);
  gloss(S, 0xb5622a); B(0, 3.6, .05, [.74, .72, .72]); gloss(S, 0xfff0d8); B(0, 3.42, .28, [.56, .46, .5]);
  gloss(S, 0xffb400); limb(S, [[x, Y + 3.58, z + .6, .22], [x, Y + 3.6, z + .9, .2], [x, Y + 3.48, z + 1.12, .13], [x, Y + 3.22, z + 1.14, .02]], k);
  S.set(0x08080c, .28, .1); for (const e of [-1, 1]) B(e * .33, 3.78, .62, [.3, .22, .12]); S.set(0xe0b869, .25, 1, 0, KIND.GOLD); S.box(x - .12, x + .12, Y + 3.8, Y + 3.86, z + .66, z + .74, 'flrtu');
  for (const e of [-1, 1]) { const c = e < 0 ? 0xff2f86 : 0xffe02e, bx = x + e * 1.42; gloss(S, c, .3); S.box(bx - .3, bx + .3, Y + .05, Y + .85, z + .05, z + .4, 'fblrt'); S.set(0xffffff, .4); limb(S, [[bx - .14, Y + .85, z + .22, .018], [bx - .08, Y + 1.15, z + .22, .018], [bx + .08, Y + 1.15, z + .22, .018], [bx + .14, Y + .85, z + .22, .018]], 5); }
}
/** The coffee pot, five metres of it, pouring for ever. */
function dallah(S, x, y, z, lod) {
  plinth(S, x, y, z, 1.95, 1.25); const n = lod ? 10 : 24, k = lod ? 5 : 10, Y = y + .45, px = x + .45; S.set(0xe6b24c, .3, 1, .12, KIND.GOLD);
  const pr = [[.62, 0], [.95, .25], [1.06, .75], [.9, 1.35], [.5, 1.95], [.42, 2.3], [.62, 2.75], [.7, 2.95], [.5, 3.15], [.3, 3.45], [.12, 3.75], [.16, 3.9], [.05, 4.25]];
  for (let i = 0; i < pr.length - 1; i++) S.tube(px, z, Y + pr[i][1], Y + pr[i + 1][1], pr[i][0], pr[i + 1][0], n);
  S.tube(px, z, Y, Y + .02, .62, .62, n, true);
  limb(S, curve([[px - .75, Y + 1.5, z, .3], [px - 1.25, Y + 2.3, z, .22], [px - 1.5, Y + 2.95, z, .15], [px - 1.95, Y + 3.0, z, .07]], lod ? 2 : 5), k);
  limb(S, curve([[px + .55, Y + 2.7, z, .09], [px + 1.25, Y + 2.75, z, .1], [px + 1.35, Y + 1.9, z, .11], [px + .9, Y + .9, z, .09]], lod ? 2 : 6), k);
  for (const b of [.27, 1.36, 2.32]) { S.set(0xffe2a0, .5, 0, 1.6); const r = b < 1 ? .97 : b < 2 ? .91 : .44; S.tube(px, z, Y + b, Y + b + .05, r, r, n); }
  S.set(0xffffff, .12); S.tube(x - 1.5, z, Y, Y + .55, .24, .42, n); S.set(0xff8a1e, .2, 0, 1.6); S.tube(x - 1.5, z, Y + .5, Y + .51, .4, .4, n, true); S.tube(x - 1.5, z, Y + .5, Y + 3.42, .07, .045, lod ? 5 : 8);
}
/** A ring of light to stand in, which is the whole idea. */
function ring(S, x, y, z, lod) {
  S.set(0x0d0d10, .4, .2); S.box(x - 1.7, x + 1.7, y, y + .2, z - .9, z + .9, 'fblrt'); const n = lod ? 18 : 44, k = lod ? 4 : 8, R = 1.75, cy = y + 2.02;
  for (let i = 0; i < n; i++) { const a = i / n * 6.2831853, b = (i + 1) / n * 6.2831853, t = Math.abs(i / n * 2 - 1); S.set(t < .33 ? 0x3fd8ff : t < .66 ? 0xff3fb4 : 0x8a4bff, .4, 0, 2.6); limb(S, [[x + Math.cos(a) * R, cy + Math.sin(a) * R, z, .11], [x + Math.cos(b) * R, cy + Math.sin(b) * R, z, .11]], k); }
}
/** A palm tree that somebody blew up. */
function palm(S, x, y, z, lod) {
  plinth(S, x, y, z, 1.5, 1.5); const n = lod ? 8 : 16, k = lod ? 5 : 9, Y = y + .45; for (let i = 0; i < 6; i++) { gloss(S, i & 1 ? 0xffb35c : 0xff8a3c); ball(S, [x + .05 * Math.sin(i), Y + .35 + i * .6, z], [.46 - i * .03, .36, .46 - i * .03], n); }
  for (let i = 0; i < 7; i++) { const a = i * .8976 + .3, c = Math.cos(a), s = Math.sin(a); gloss(S, i & 1 ? 0x1fc77d : 0x12a566); limb(S, curve([[x, Y + 3.9, z, .2], [x + c * .8, Y + 4.55, z + s * .8, .27], [x + c * 1.5, Y + 4.25, z + s * 1.5, .22], [x + c * 1.85, Y + 3.5, z + s * 1.85, .07]], lod ? 2 : 4), k); }
  gloss(S, 0xe0264f); for (let i = 0; i < 5; i++) ball(S, [x + Math.cos(i * 1.257) * .42, Y + 3.62, z + Math.sin(i * 1.257) * .42], [.17, .25, .17], lod ? 6 : 12);
}
/** A cheerful cloud raining coins. */
function cloud(S, x, y, z, lod) {
  plinth(S, x, y, z, 1.7, 1.1); const n = lod ? 8 : 18, Y = y + .45, B = (dx, dy, dz, r, m = n) => ball(S, [x + dx, Y + dy, z + dz], r, m); gloss(S, 0xbfe4ff); B(0, 3.5, 0, [1.0, .85, .7]); B(-.95, 3.25, 0, [.7, .58, .55]); B(.95, 3.3, 0, [.75, .62, .55]); B(.35, 4.05, -.05, [.66, .55, .5]); B(-.4, 3.95, 0, [.55, .45, .45]);
  S.set(0x0a0a0e, .2); for (const e of [-1, 1]) B(e * .32, 3.62, .62, [.09, .15, .07], lod ? 6 : 10); S.set(0xff5f95, .3); for (const e of [-1, 1]) B(e * .62, 3.36, .56, [.14, .09, .06], lod ? 6 : 10); S.set(0x0a0a0e, .2); limb(S, Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.15 + .7 * i / 8); return [x + Math.cos(a) * .2, Y + 3.42 + Math.sin(a) * .16, z + .7, .03]; }), 5);
  for (let i = 0; i < 9; i++) { const u = -1.2 + i * .3, h = .35 + i * 1.7 % 2.1; S.set(0xd8d8de, .3, .8); S.tube(x + u, z + .1 * Math.sin(i * 3), Y, Y + 2.9, .012, .012, 4); S.set(0xe6b24c, .28, 1, .15, KIND.GOLD); const q = [x + u, Y + h, z + .1 * Math.sin(i * 3)]; ball(S, q, [.2, .2, .045], lod ? 8 : 16); ball(S, [q[0], q[1], q[2]], [.14, .14, .065], lod ? 6 : 12); }
}
/** A hand, a telephone, and nobody else. */
function hand(S, x, y, z, lod) {
  plinth(S, x, y, z, 1.4, 1.1); const k = lod ? 6 : 12, Y = y + .45; gloss(S, 0x8a5bff); limb(S, [[x + .1, Y, z, .62], [x + .1, Y + .8, z, .5], [x + .05, Y + 1.5, z, .62], [x, Y + 2.1, z, .68], [x, Y + 2.5, z, .5]], k); for (let i = 0; i < 4; i++) { const h = Y + 1.75 + i * .42; limb(S, curve([[x + .5, h - .1, z - .1, .22], [x + .98, h, z + .15, .21], [x + 1.0, h + .05, z + .5, .2], [x + .74, h + .05, z + .68, .17]], lod ? 2 : 4), k); } limb(S, curve([[x - .5, Y + 1.5, z, .28], [x - .98, Y + 2.1, z + .2, .24], [x - .92, Y + 2.75, z + .45, .22], [x - .6, Y + 3.1, z + .6, .17]], lod ? 2 : 4), k);
  S.set(0x0a0a0e, .2, .3); S.box(x - .82, x + .82, Y + 1.45, Y + 4.6, z + .3, z + .48, 'fblrt'); S.set(0xff5fa2, .2, 0, 1.3); S.front(x - .75, x + .75, Y + 1.55, Y + 4.5, z + .485); S.set(0xffffff, .2, 0, 2); const H = [[0, -.42], [.5, .08], [.48, .34], [.25, .46], [0, .26], [-.25, .46], [-.48, .34], [-.5, .08]]; for (let i = 0; i < 8; i++) { const a = H[i], b = H[(i + 1) % 8]; S.tri([x, Y + 3.15, z + .49], [x + a[0], Y + 3.1 + a[1], z + .49], [x + b[0], Y + 3.1 + b[1], z + .49], [0, 0, 1]); }
}
/** Two painted wings on a wall, for standing between. */
function wings(S, B, x, y, z, print = 0) { S.set(0xf4f0ec, .7); S.box(x - 3.2, x + 3.2, y, y + 3.5, z - .7, z - .4, 'blrtf'); B.front(x - 3, x + 3, y + .25, y + 3.25, z - .385, 3, print); S.set(0xff4fa8, .5, 0, 2.2); S.box(x - 3.2, x + 3.2, y + 3.5, y + 3.56, z - .7, z - .4, 'fblrt'); }
/** A printed fence round nothing in particular. */
function hoarding(S, B, x, y, z, seed) { S.set(0x1e1a5e, .7); S.box(x - 5.6, x + 5.6, y, y + 2.85, z - 1.3, z + .5, 'blrtf'); B.front(x - 5.5, x - .05, y + .07, y + 2.79, z + .515, 3, 2); B.front(x + .05, x + 5.5, y + .07, y + 2.79, z + .515, 3, seed % 2 ? 1 : 3); }
/** Posts and ropes for people who like to wait. */
function queue(S, x, y, z, lod) {
  const P = [[-3.6, 1.6], [-1.8, 1.6], [0, 1.6], [1.8, 1.6], [1.8, .1], [0, .1], [-1.8, .1]];
  for (const [a, b] of P) { S.set(0xd8a850, .25, 1, 0, KIND.GOLD); S.tube(x + a, z + b, y, y + .04, .17, .17, lod ? 6 : 12, true); S.tube(x + a, z + b, y, y + .98, .03, .03, lod ? 4 : 8, true); }
  if (!lod) for (let i = 0; i < P.length - 1; i++) { S.set(0xa3122c, .7); const [a, b] = P[i], [c, d] = P[i + 1]; limb(S, Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [x + a + (c - a) * t, y + .92 - .26 * Math.sin(t * Math.PI), z + b + (d - b) * t, .022]; }), 5); }
}
/** Lights on a stand: a ring light with a place for a telephone. */
export function ringLight(S, x, y, z) {
  S.set(0x101014, .5, .3); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; limb(S, [[x, y + .55, z, .012], [x + Math.cos(a) * .34, y + .01, z + Math.sin(a) * .34, .012]], 4); } S.tube(x, z, y + .5, y + 1.42, .014, .012, 5);
  S.set(0xfff4e6, .5, 0, 4); const n = 20; for (let i = 0; i < n; i++) { const a = i / n * 6.2831853, b = (i + 1) / n * 6.2831853; limb(S, [[x + Math.cos(a) * .2, y + 1.62 + Math.sin(a) * .2, z, .022], [x + Math.cos(b) * .2, y + 1.62 + Math.sin(b) * .2, z, .022]], 4); }
  S.set(0x08080a, .2); S.box(x - .038, x + .038, y + 1.54, y + 1.70, z - .006, z + .006, 'fblrt');
}
/** Half width and half depth of what is solid, for the walker. */
export const SIZE = { camel: [2, 1.1], falcon: [1.7, 1.3], dallah: [1.95, 1.25], ring: [1.7, .9], wings: [3.2, .75], hoarding: [5.6, 1.3], queue: [0, 0], palm: [1.5, 1.5], cloud: [1.7, 1.1], hand: [1.4, 1.1], mural: [3.2, .75] };
export const ART_Z = -41.5;
export function art(S, B, what, x, y, lod, seed) {
  const z = ART_Z;
  if (what === 'camel') camel(S, x, y, z, lod, [0xff2f86, 0x2f7bff, 0xffc81e][seed % 3]); else if (what === 'falcon') falcon(S, x, y, z, lod); else if (what === 'dallah') dallah(S, x, y, z, lod);
  else if (what === 'ring') ring(S, x, y, z, lod); else if (what === 'wings' || what === 'mural') wings(S, B, x, y, z, what === 'mural' ? 3 : 0); else if (what === 'palm') palm(S, x, y, z, lod); else if (what === 'cloud') cloud(S, x, y, z, lod); else if (what === 'hand') hand(S, x, y, z, lod); else if (what === 'hoarding') hoarding(S, B, x, y, z, seed); else if (what === 'queue') queue(S, x, y, z, lod);
}
