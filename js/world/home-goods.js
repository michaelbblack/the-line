// Furniture and household things for homes: each function writes into a Fine, standing at the origin and facing +z.
import { FIN } from './interior-kit.js';

const TAU = Math.PI * 2;
export const OAK = 0xb08a62, WALNUT = 0x6a4b35, LINEN = 0xd8cdbc, INK = 0x24211f, BRONZE = 0x8a6a4a, CLAY = 0xa9583a, SAGE = 0x77806a, SAND = 0xc9b596, WHITE = 0xe9e4da;
export const wood = (S, c = OAK) => S.set(c, .45, 0, 0, FIN.WALNUT), cloth = (S, c = LINEN) => S.set(c, .95, 0, 0, FIN.CLOTH), metal = (S, c = BRONZE) => S.set(c, .32, 1, 0, FIN.METAL), stone = (S, c = 0xd9d2c6) => S.set(c, .18, 0, 0, FIN.MARBLE), paint = (S, c = WHITE, r = .7) => S.set(c, r);
const slab = (S, w, h, d, r = .012, n = 1) => S.soft(w, h, d, r, n, null, 'xXYzZ');
/** An open leg frame of round bars. */
const legs = (S, w, d, h, r = .018, splay = .02) => { for (const a of [-1, 1]) for (const b of [-1, 1]) S.bar([[a * (w / 2 + splay), 0, b * (d / 2 + splay)], [a * w / 2, h, b * d / 2]], t => r * (.7 + .3 * t), 8); };

/** Upholstered seat with n cushions. arms: [left, right]. */
export function sofa(S, w, d, n, c = LINEN, arms = [1, 1]) {
  wood(S, WALNUT); S.at(0, .1, 0, 0, 1, () => slab(S, w - .04, .07, d - .04)); S.at(0, 0, 0, 0, 1, () => legs(S, w - .3, d - .24, .1, .022, 0));
  cloth(S, c); S.at(0, .17, 0, 0, 1, () => S.soft(w, .13, d, .05, 2)); const a = arms.map(q => q ? .17 : 0), iw = (w - a[0] - a[1]) / n, x0 = -w / 2 + a[0];
  for (let i = 0; i < n; i++) { const x = x0 + iw * (i + .5); S.at(x, .29, .07, 0, 1, () => S.soft(iw - .012, .16, d - .24, .055, 3, (p, y, z) => [p, y + (y > .07 ? .022 * (1 - (2 * p / iw) ** 2) * (1 - (2 * z / d) ** 2) : 0), z])); S.at(x, .41, -d / 2 + .27, 0, 1, () => S.soft(iw - .03, .40, .17, .075, 3, (p, y, z) => [p, y - .02 * (2 * p / iw) ** 2 * (y > .2 ? 1 : 0), z - y * .2])); }
  S.at(0, .17, -d / 2 + .08, 0, 1, () => S.soft(w, .52, .15, .06, 3)); arms.forEach((q, i) => { if (q) S.at((i ? 1 : -1) * (w / 2 - .085), .17, .02, 0, 1, () => S.soft(.17, .4, d - .04, .07, 3)); });
}
export function cushion(S, c, s = .46) { cloth(S, c); S.soft(s, s * .88, .15, .07, 4, (x, y, z) => { const e = (1 - (2 * x / s) ** 2) * (1 - (2 * (y / (s * .88)) - 1) ** 2); return [x, y, z * (.45 + .75 * Math.max(0, e)) - y * .28]; }); }
/** A lounge chair with a wooden frame. */
export function armchair(S, c = CLAY) {
  wood(S, WALNUT); for (const e of [-1, 1]) { S.bar([[e * .36, 0, .33], [e * .36, .54, .30], [e * .36, .57, .22], [e * .36, .53, -.34], [e * .36, .30, -.38], [e * .36, 0, -.46]], .019, 8); } S.bar([[-.36, .25, .31], [.36, .25, .31]], .016, 7); S.bar([[-.36, .22, -.39], [.36, .22, -.39]], .016, 7);
  cloth(S, c); S.at(0, .25, .0, 0, 1, () => S.soft(.64, .17, .68, .06, 3, (x, y, z) => [x, y + z * .09 + (y > .08 ? .02 * (1 - (x / .32) ** 2) : 0), z])); S.at(0, .36, -.26, 0, 1, () => S.soft(.62, .58, .15, .065, 3, (x, y, z) => [x, y, z - y * .36]));
}
export function chair(S, c = SAND) {
  wood(S, WALNUT); legs(S, .36, .36, .44, .017, .035); for (const e of [-1, 1]) S.bar([[e * .19, .42, -.19], [e * .205, .64, -.235], [e * .19, .80, -.27]], .014, 7);
  S.at(0, 0, 0, 0, 1, () => S.sheet(14, 4, (u, v) => { const a = (u - .5) * 2.1; return [Math.sin(a) * .245, .66 + v * .16, -.10 - Math.cos(a) * .165 - v * .03]; }, true)); cloth(S, c); S.at(0, .435, .0, 0, 1, () => S.soft(.46, .055, .45, .025, 3, (x, y, z) => [x * (1 - .12 * (z < 0 ? -z / .22 : 0)), y, z]));
}
export function stool(S) { metal(S, 0x3a3029); for (let k = 0; k < 4; k++) { const a = TAU * (k + .5) / 4; S.bar([[Math.cos(a) * .22, 0, Math.sin(a) * .22], [Math.cos(a) * .14, .64, Math.sin(a) * .14]], .011, 7); } S.bar(Array.from({ length: 21 }, (_, i) => [Math.cos(i * TAU / 20) * .195, .2, Math.sin(i * TAU / 20) * .195]), .008, 5); S.set(0x8d5a35, .5, 0, 0, FIN.LEATHER); S.at(0, .635, 0, 0, 1, () => S.turn([[0, 0], [.17, 0], [.19, .02], [.19, .04], [.17, .058], [.08, .064], [0, .064]], 28)); }
/** A long table on two blades; top at .74. */
export function table(S, w, d, c = WALNUT) { wood(S, c); S.at(0, .705, 0, 0, 1, () => S.soft(w, .035, d, .012, 2, null, 'xXYzZ')); S.flat(-w / 2 + .01, w / 2 - .01, -d / 2 + .01, d / 2 - .01, .706, -1); for (const e of [-1, 1]) { S.at(e * (w / 2 - .42), 0, 0, 0, 1, () => S.soft(.09, .70, d * .62, .035, 3, (x, y, z) => [x, y, z * (1 - .22 * Math.sin(Math.PI * y / .7))])); } S.box(-w / 2 + .45, w / 2 - .45, .55, .62, -.02, .02, 'fbtu'); }
export function roundTable(S, r, h, mk) { mk(); S.turn([[r * .62, 0], [r * .6, .012], [r * .16, .05], [r * .12, h * .5], [r * .18, h - .05], [r * .95, h - .03], [r, h - .02], [r, h - .006], [r - .01, h], [r * .5, h], [0, h]], 44); }
export function bed(S, w, c = LINEN, throwC = CLAY, l = 2.06) {
  wood(S, WALNUT); S.at(0, .09, 0, 0, 1, () => slab(S, w + .12, .16, l + .1)); S.at(0, .0, 0, 0, 1, () => legs(S, w - .2, l - .3, .1, .03, 0)); cloth(S, 0xa2937c); S.at(0, .2, -l / 2 - .05, 0, 1, () => { const n = Math.round(w / .42); for (let i = 0; i < n; i++) S.at((i + .5 - n / 2) * (w + .24) / n, 0, 0, 0, 1, () => S.soft((w + .24) / n - .006, .84, .1, .04, 3)); });
  cloth(S, 0xefe9df); S.at(0, .25, .02, 0, 1, () => S.soft(w, .24, l - .06, .06, 3));
  cloth(S, c); S.at(0, 0, 0, 0, 1, () => S.sheet(34, 30, (u, v) => { const q = (u - .5) * (w + .62), e = w / 2 + .012, a = Math.abs(q), over = Math.max(0, a - e), z = l / 2 + .02 - v * (l * .7), fold = .012 * Math.sin(q * 9 + 2 * Math.sin(v * 5)) * Math.sin(v * 7 + q * 3) + .009 * Math.sin(q * 21 + v * 9), lip = Math.exp(-(((1 - v) * 9) ** 2)) * .03; return [Math.sign(q) * (Math.min(a, e) + Math.min(.03, over * .3) + .016 * Math.sin(z * 11) * Math.min(1, over * 6)), .525 - over * 1.02 - (over > 0 ? 0 : .02 * Math.exp(-(((e - a) / .05) ** 2))) + (over > 0 ? 0 : fold + lip), z]; }, true));
  S.at(0, 0, 0, 0, 1, () => S.sheet(34, 3, (u, v) => { const q = (u - .5) * (w + .02); return [q, .24 + .28 * v, l / 2 + .022]; }, true));
  cloth(S, throwC); S.at(0, 0, 0, 0, 1, () => S.sheet(30, 8, (u, v) => { const q = (u - .5) * (w + .66), e = w / 2 + .03, a = Math.abs(q), over = Math.max(0, a - e); return [Math.sign(q) * (Math.min(a, e) + Math.min(.03, over * .3) + .01 * Math.sin(v * 16) * Math.min(1, over * 6)), .582 - over * 1.02 + .012 * Math.sin(q * 9 + v * 4), l / 2 - .28 - v * .52]; }, true));
  const n = w > 1.3 ? 2 : 1; for (let i = 0; i < n; i++) for (const [k, q] of [[0, 0xf1ece2], [1, c]]) { cloth(S, q); S.at((i - (n - 1) / 2) * .78, .49 + k * .04, -l / 2 + .24 + k * .17, 0, 1, () => S.soft(.68, .15, .42, .07, 4, (x, y, z) => { const e = (1 - (x / .34) ** 2) * (1 - (z / .21) ** 2); return [x, y * (.5 + .7 * Math.max(0, e)) - z * .5 + .1, z]; })); }
}
/** A curtain hanging from y = h along x, in soft pleats. */
export function curtain(S, w, h, c = 0xe4dccd, n = 9, tail = 0) { cloth(S, c); S.sheet(n * 8, 6, (u, v) => { const k = .5 + .5 * (1 - v), a = u * n * TAU; return [(u - .5) * w + .012 * Math.sin(a * 2), .015 + v * (h - .015), (.045 * Math.sin(a) + .012 * Math.sin(a * .37 + 1)) * (.55 + .45 * k) + tail * (1 - v) ** 3]; }, true); }
/** A row of books along x within w; rnd: () => 0..1. */
export function bookRow(S, w, hMax, rnd) { const C = [0x7a3b2a, 0xd9cfbd, 0x2b3a42, 0xb98a4f, 0x51604a, 0xe6dfd2, 0x8d8375, 0x33291f, 0xa5502f]; let x = -w / 2; while (x < w / 2 - .05) { const t = .018 + rnd() * .03, h = hMax * (.68 + .32 * rnd()), d = .15 + rnd() * .05; S.set(C[Math.floor(rnd() * C.length)], .7); S.box(x, x + t - .002, 0, h, -d / 2, d / 2, 'flrt'); x += t; if (rnd() < .06) x += .05; } }
export function bowl(S, r, h, c = CLAY) { S.set(c, .5); S.turn([[r * .4, 0], [r * .45, .006], [r * .85, h * .6], [r, h], [r * .96, h], [r * .8, h * .62], [r * .4, .018], [0, .014]], 30); }
export function jar(S, r, h, c) { S.set(c, .55); S.turn([[r * .6, 0], [r * .7, .01], [r, h * .35], [r * .92, h * .6], [r * .42, h * .82], [r * .38, h * .92], [r * .5, h], [r * .42, h], [r * .3, h * .88], [0, h * .8]], 26); }
export function fruit(S, rnd) { bowl(S, .17, .085, 0x50433a); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .078 : 0; S.set([0xc9782c, 0xb23a22, 0xd9a93a, 0x7d9a3c][i % 4], .45); S.at(Math.cos(a) * r, .05 + (i ? 0 : .04), Math.sin(a) * r, 0, 1, () => S.turn([[0, 0], [.025, .003], [.038, .022], [.04, .04], [.034, .06], [.018, .072], [0, .068]], 14)); } void rnd; }
/** A potted plant with long arching leaves (banana or strelitzia). */
export function broadleaf(S, h, n, rnd, pot = 0x8f7a63) {
  const r = .2 * h / 1.6; S.set(pot, .8, 0, 0, FIN.TRAVERTINE); S.turn([[0, 0], [r * .72, 0], [r * .8, .01], [r, r * 1.7], [r, r * 1.78], [r * .9, r * 1.78], [r * .88, r * 1.6], [0, r * 1.58]], 32); const y0 = r * 1.6;
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + rnd() * .4, out = .28 + .5 * (i / n) + rnd() * .12, top = (h - y0) * (1 - .42 * i / n), L = .52 * h / 1.6 * (.85 + .3 * rnd()), W = L * .34, c = Math.cos(a), s = Math.sin(a), P = t => [c * out * h * .34 * t * t, y0 + (top - L * .45) * (1 - (1 - t) ** 1.7), s * out * h * .34 * t * t], e = P(1), droop = .5 + out * .7;
    S.set(0x58703a, .6); S.bar([P(0), P(.35), P(.7), P(1)], t => .012 - .006 * t, 5); S.set([0x3f6a34, 0x4d7a3c, 0x365c30][i % 3], .42);
    S.sheet(6, 12, (u, v) => { const q = (u - .5) * 2, w = W * .5 * Math.sin(Math.PI * Math.min(1, .06 + v * .94)) ** .7, x = v * L * .8, y = v * L * .62 - v * v * L * droop * .9 - Math.abs(q) * -.03 + .006 * Math.sin(v * 40) * Math.abs(q); return [e[0] + c * x - s * q * w, e[1] + y, e[2] + s * x + c * q * w]; }, true);
  }
}
/** A lamp shade on a cord, its foot at y = 0. */
export function pendant(S, cord, c = 0xd9c7a6) { metal(S, 0x3a3029); S.bar([[0, .24, 0], [0, cord, 0]], .004, 5); S.set(c, .8, 0, .25); S.turn([[.19, 0], [.185, .05], [.14, .14], [.05, .215], [.02, .24], [0, .245]], 30); S.set(0xffe0b4, .4, 0, 3); S.turn([[0, .03], [.045, .05], [.05, .085], [.03, .12], [0, .125]], 14); S.set(0xf1e3c8, .8, 0, .9); S.at(0, 0, 0, 0, 1, () => S.grid(30, 3, (u, v) => { const a = u * TAU, r = .186 - .045 * v; return [[Math.cos(a) * r, .002 + .13 * v, Math.sin(a) * r], [-Math.cos(a), -.3, -Math.sin(a)]]; })); }
export function floorLamp(S, h = 1.62) { metal(S, 0x4a3b2c); S.turn([[0, 0], [.15, 0], [.15, .012], [.02, .022], [0, .022]], 28); S.bar([[0, .01, 0], [0, h - .2, 0]], .009, 7); S.set(0xf0dfc0, .9, 0, 1.25); S.at(0, h - .3, 0, 0, 1, () => { S.turn([[.2, 0], [.15, .3]], 28); S.grid(28, 1, (u, v) => { const a = u * TAU, r = .198 - .05 * v; return [[Math.cos(a) * r, .3 * v, Math.sin(a) * r], [-Math.cos(a), 0, -Math.sin(a)]]; }); }); }
export function tableLamp(S) { S.set(0x9a8468, .6, 0, 0, FIN.TRAVERTINE); S.turn([[.07, 0], [.085, .03], [.08, .12], [.03, .2], [.012, .22], [0, .22]], 24); S.set(0xf0dfc0, .9, 0, 1.3); S.at(0, .2, 0, 0, 1, () => S.turn([[.13, 0], [.1, .18], [.02, .19], [0, .19]], 24)); }
export function plate(S) { S.set(0xe4ddd0, .3); S.turn([[.06, 0], [.1, .006], [.135, .018], [.137, .021], [.1, .011], [.05, .008], [0, .008]], 26); }
export function glassware(S) { S.set(0xbfd0cc, .08, .2); S.turn([[.028, 0], [.034, .1], [.032, .1], [.026, .006], [0, .005]], 14); }
/** A framed picture on a wall, of broad colour fields; facing +z, foot at y = 0. */
export function picture(S, w, h, pal) { wood(S, WALNUT); S.box(-w / 2 - .02, w / 2 + .02, -.02, h + .02, 0, .035, 'flrtu'); S.set(0xe9e2d4, .9); S.front(-w / 2, w / 2, 0, h, .037); const a = w * .42, b = h * .42, cy = h / 2; pal.forEach((c, i) => { S.set(c, .9); const z = .038 + i * .0006, x = (i - 1) * w * .13, y = cy + (1 - i) * h * .12; S.sheet(12, 8, (u, v) => { const g = (u - .5) * 2, k = (v - .5) * 2; return [x + g * a * (.62 + .1 * i) * Math.sqrt(Math.max(.0, 1 - k * k * .55)), y + k * b * (.5 - .08 * i) + .03 * Math.sin(g * 3 + i), z]; }); }); }
