// What Travère sells, and the small things around it: bags, shoes, scents, scarves, hats, dresses on stands.
// All designs are ours. Each function writes into a Fine (interior-kit.js) around its own origin, standing on y = 0
// and facing +z; place it with S.at().
import { FIN } from './interior-kit.js';

export const GOLD = 0xc79a55, BRONZE = 0x9c7650, INK = 0x1d1a18, CREAM = 0xe9dfcd;
export const HIDES = [0x8a4b26, 0x2a211c, 0xb98a5c, 0x5a1f1c, 0xd8c6a8, 0x33402f, 0xa35a2b, 0x26303c];
const TAU = Math.PI * 2, gold = S => S.set(GOLD, .22, 1, 0, FIN.METAL), hide = (S, c) => S.set(c, .42, 0, 0, FIN.LEATHER);
const arch = (w, y0, h, z, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * w, y0 + Math.sin(a) * h, z]; });

/** style: 0 flap bag with a top handle, 1 tote, 2 bucket, 3 clutch, 4 saddle bag with a long strap. */
export function bag(S, style, c) {
  if (style === 0) {
    const sh = (x, y, z) => [x * (1 - y * .35), y, z * (1.12 - y * 1.5)]; hide(S, c); S.soft(.31, .225, .125, .022, 2, sh);
    S.soft(.300, .13, .022, .01, 2, (x, y, z) => { const v = 1 - y / .13; return [x * (.96 - .10 * v * v), y + .100 + .018 * (x / .15) ** 2 * v, z + .051 + .013 * v]; });
    S.bar(arch(.075, .222, .088, 0), .0075, 6); gold(S); for (const e of [-1, 1]) S.at(e * .075, .214, 0, 0, 1, () => S.turn([[0, 0], [.011, 0], [.011, .018], [0, .018]], 10)); S.at(0, .100, .072, 0, 1, () => S.soft(.044, .030, .010, .004, 1));
  } else if (style === 1) {
    hide(S, c); S.soft(.38, .30, .15, .016, 2, (x, y, z) => [x * (.90 + y * .42), y, z * (1.1 - y * .9)], 'xXyzZ'); S.set(INK, .9); S.flat(-.18, .18, -.055, .055, .285, 1); hide(S, c); for (const z of [-.056, .056]) S.bar(arch(.085, .285, .17, z, 9), .0065, 5);
    gold(S); for (const z of [.064]) for (const e of [-1, 1]) S.at(e * .085, .262, z, 0, 1, () => S.soft(.016, .03, .006, .002, 1)); S.at(0, .15, .078, 0, 1, () => S.soft(.05, .012, .005, .002, 1));
  } else if (style === 2) {
    hide(S, c); S.turn([[0, 0], [.095, 0], [.103, .006], [.110, .1], [.108, .2], [.096, .245], [.101, .262], [.094, .262], [.088, .22], [0, .21]], 26, (a, y) => 1 + Math.max(0, y - .13) * .32 * Math.cos(a * 11)); S.bar(arch(.097, .24, .21, 0, 14), .006, 7);
    gold(S); S.turn([[.1075, .212], [.1095, .215], [.1095, .222], [.1075, .225]], 26); S.at(0, .19, .112, 0, 1, () => S.turn([[0, 0], [.012, .004], [.014, .016], [0, .028]], 10));
  } else if (style === 3) {
    hide(S, c); S.soft(.28, .155, .05, .016, 2); S.soft(.276, .07, .018, .008, 2, (x, y, z) => [x, y + .08, z + .022]); gold(S); S.at(0, .074, .031, 0, 1, () => S.soft(.07, .014, .01, .004, 1));
  } else {
    hide(S, c); S.soft(.24, .19, .085, .03, 2, (x, y, z) => [x * (1.08 - (y / .19 - .4) ** 2 * .4), y, z]); S.soft(.246, .13, .018, .009, 2, (x, y, z) => { const v = 1 - y / .13; return [x * Math.sqrt(Math.max(.05, 1 - v * v * .62)), y + .066, z + .042]; });
    S.bar(Array.from({ length: 13 }, (_, i) => { const u = i / 12 * 2 - 1; return [u * .125 + .03 * Math.sin(u * 3), .17 + (1 - u ** 4) * .24, -.02]; }), .0055, 5); gold(S); S.at(0, .078, .056, 0, 1, () => S.turn([[0, 0], [.016, 0], [.016, .008], [0, .010]].map(([r, y]) => [r, y]), 14)); for (const e of [-1, 1]) S.at(e * .126, .155, -.02, 0, 1, () => S.soft(.012, .026, .016, .004, 1));
  }
}
/** The bag in the window, twice the height of a person; birds leave by its open mouth. */
export function hero(S, c) {
  const D = .66, oval = a => 1 / Math.hypot(Math.cos(a), Math.sin(a) / D), pleat = (a, y) => oval(a) * (1 + Math.max(0, y - 1.75) * .045 * Math.cos(a * 22)), ring = (r, y) => [[r, y - .035], [r + .03, y - .02], [r + .03, y + .02], [r, y + .035]];
  hide(S, c); S.turn([[0, .03], [1.5, .03], [1.6, .07], [1.64, .18], [1.60, .7], [1.52, 1.3], [1.42, 1.9], [1.32, 2.3], [1.28, 2.42], [1.31, 2.55], [1.40, 2.76], [1.41, 2.82], [1.37, 2.84], [1.33, 2.78], [1.2, 2.45], [1.24, 2.1]], 120, pleat); S.set(0x17583f, .8, 0, 0, FIN.CLOTH); S.turn([[1.24, 2.1], [0, 1.95]], 48, oval);
  hide(S, 0x4a2614); S.turn([[1.612, .06], [1.665, .08], [1.675, .2], [1.655, .34], [1.63, .35]], 110, oval);                                   // a darker foot, and piping up the sides
  for (const e of [-1, 1]) S.bar([[e * 1.63, .34, 0], [e * 1.62, .7, 0], [e * 1.54, 1.3, 0], [e * 1.44, 1.9, 0], [e * 1.34, 2.3, 0]], .035, 8); S.turn(ring(1.285, 2.42), 120, a => pleat(a, 2.42));
  const fz = y => D * (1.645 - .105 * y) + .012; for (const x of [0]) S.sheet(4, 10, (u, v) => { const y = 1.02 + v * 1.45, X = x + (u - .5) * .5; return [X, y, fz(y) * Math.sqrt(1 - (X / 1.55) ** 2) + .035]; });      // the strap that closes it, and its clasp
  gold(S); S.at(0, 1.02, fz(1.2) + .03, 0, 1, () => { S.soft(.62, .5, .1, .045, 5); S.set(0x1f7350, .1, 0, 0, FIN.MALACHITE); S.at(0, .1, .045, 0, 1, () => S.soft(.42, .3, .06, .025, 4)); });
  for (const e of [-1, 1]) { gold(S); S.at(e * 1.33, 2.2, 0, 0, 1, () => S.turn([[0, 0], [.11, 0], [.13, .04], [.13, .34], [.1, .38], [0, .38]], 28)); for (const [x, L] of [[.5, .8], [.62, .66]]) { hide(S, 0x4a2614); const z = fz(2.35) * .93; S.bar([[e * x, 2.42, z], [e * (x + .03), 2.1, z + .13], [e * (x + .05), 2.42 - L, z + .18]], .024, 7); gold(S); S.at(e * (x + .05), 2.42 - L - .16, z + .18, 0, 1, () => S.turn([[0, 0], [.05, .01], [.06, .1], [.03, .18], [0, .18]], 18)); } }
  hide(S, 0x4a2614); S.bar(arch(1.33, 2.5, 1.9, 0, 32), .075, 14);
}
/** A round stand of malachite with gilded rims. */
export function drum(S, r, h) { gold(S); S.turn([[r - .03, 0], [r - .03, .05]], 64); S.set(0x1f7350, .1, 0, 0, FIN.MALACHITE); S.turn([[r, .05], [r, h * .5], [r, h - .03]], 64); gold(S); S.turn([[r, h - .05], [r + .025, h - .045], [r + .025, h - .005], [r + .018, h + .002], [r - .03, h + .002]], 64); S.set(0x1f7350, .08, 0, 0, FIN.MALACHITE); S.turn([[r - .02, h], [r * .66, h], [r * .33, h], [0, h]], 64); }
/** One pair. heel: height in metres; 0.02 makes a loafer. */
export function shoes(S, c, heel) {
  for (const e of [-1, 1]) S.at(e * .062, 0, e * .012, e * .09, 1, () => {
    const L = .25, lift = t => heel * (1 - Math.min(1, Math.max(0, (t - .12) / .5))) ** 1.6, wd = t => .036 * Math.sin(Math.PI * Math.min(1, .12 + t * .93)) ** .55 * (.82 + .36 * t) * (t > .97 ? .6 : 1), hi = t => t < .32 ? .052 - t * .06 : t < .62 ? .0335 + (t - .32) * .05 : .049 - ((t - .62) / .38) ** 2 * .034;
    hide(S, c); S.grid(8, 11, (u, v) => { const P = (a, t) => [-Math.cos(a) * wd(t), lift(t) + Math.sin(a) * hi(t), (t - .5) * L], a = Math.PI * (1 - u), q = P(a, v), e2 = .01, A = P(a + e2, v), B = P(a - e2, v), C = P(a, Math.min(1, v + e2)), D = P(a, Math.max(0, v - e2)), s = [C[0] - D[0], C[1] - D[1], C[2] - D[2]], r = [A[0] - B[0], A[1] - B[1], A[2] - B[2]], n = [s[1] * r[2] - s[2] * r[1], s[2] * r[0] - s[0] * r[2], s[0] * r[1] - s[1] * r[0]], k = Math.hypot(...n) || 1, f = n[1] * 1 + n[0] * q[0] * 20 < 0 ? -1 : 1; return [q, n.map(w => w / k * f)]; });
    S.set(INK, .8); S.at(0, lift(.26) + .0475, (-.235) * L, 0, 1, () => S.grid(10, 1, (u, v) => { const a = u * TAU; return [[Math.cos(a) * .024 * v, -.003 * v * v, Math.sin(a) * .058 * v], [0, 1, 0]]; }));
    S.set(0xb58f63, .5, 0, 0, FIN.LEATHER); S.sheet(1, 7, (u, v) => [(u - .5) * 2 * wd(v) * 1.03, lift(v) + .002, (.5 - v) * -L], true); if (heel > .03) { hide(S, c); S.at(0, 0, -.108, 0, 1, () => S.turn([[.006, 0], [.007, .01], [.008, heel * .5], [.022, heel + .002]], 10)); } else { S.set(INK, .6); S.at(0, 0, -.1, 0, 1, () => S.soft(.056, .02, .055, .004, 1)); }
    if (heel < .03) { gold(S); S.at(0, .047, .018, 0, 1, () => S.soft(.044, .005, .01, .002, 1)); }
  });
}
export function scent(S, k) {
  const w = .055 + .012 * (k % 3), h = .085 + .03 * (k * 7 % 3) / 2; S.set([0xc98a4a, 0xe3c48f, 0x9c5a30, 0xd9d2c2][k % 4], .08, .25); if (k % 2) S.soft(w, h, w * .6, .006, 2); else S.turn([[0, 0], [w * .5, .002], [w * .52, .012], [w * .5, h * .8], [w * .25, h], [0, h]], 18);
  gold(S); S.at(0, h, 0, 0, 1, () => S.turn([[.010, 0], [.010, .008], [.016, .010], [.016, .036], [0, .038]], 14));
}
export function hat(S, c) { S.set(c, .85, 0, 0, FIN.CLOTH); S.turn([[0, .004], [.10, .002], [.19, .012], [.196, .018], [.19, .018], [.10, .012], [.088, .02], [.086, .09], [.07, .125], [.03, .118], [0, .112]], 20, (a, y) => y < .03 ? 1 + .03 * Math.cos(a * 2) : 1 + .08 * Math.cos(a * 2)); S.set(INK, .5); S.turn([[.0885, .02], [.0905, .022], [.0895, .046], [.0875, .048]], 30, () => 1.06); }
export function folded(S, colours) { colours.forEach((c, i) => { S.set(c, .9, 0, 0, FIN.CLOTH); S.at(0, i * .034, 0, (i % 3 - 1) * .03, 1, () => S.soft(.27, .034, .21, .015, 1)); }); }
export function books(S, k) { let y = 0; [[.27, .2, .03, 0x7a3b22], [.25, .19, .022, 0xd9cfbd], [.22, .17, .028, 0x2b2a28]].forEach(([w, d, h, c], i) => { S.set(c, .6, 0, 0, FIN.CLOTH); S.at(0, y, 0, ((k + i) % 3 - 1) * .16, 1, () => S.box(-w / 2, w / 2, 0, h, -d / 2, d / 2, 'fblrt')); y += h; }); }
/** A tall vase with bare branches and small dry leaves. rnd: () => 0..1. */
export function branches(S, h, rnd) {
  S.set(0xcfc3ae, .75, 0, 0, FIN.TRAVERTINE); S.turn([[0, 0], [.13, 0], [.2, .1], [.235, .3], [.2, .52], [.1, .68], [.085, .74], [.1, .78], [.085, .78], [.07, .7], [0, .6]], 26);
  const leaf = (p, a, s) => { S.set(rnd() < .6 ? 0x9c6b38 : 0xb98d55, .75); const c = Math.cos(a), n = Math.sin(a), up = .4 + rnd() * .8; S.sheet(1, 2, (u, v) => { const q = (u - .5) * s * .55 * Math.sin(Math.PI * (.12 + v * .8)); return [p[0] + c * v * s - n * q, p[1] + up * v * s - v * v * s * .6, p[2] + n * v * s + c * q]; }, true); };
  const grow = (p, d, len, r, k) => { const n = 5, pts = [p]; let q = p, v = d; for (let i = 0; i < n; i++) { v = [v[0] + (rnd() - .5) * .3, v[1] + .02, v[2] + (rnd() - .5) * .3]; const l = Math.hypot(...v); v = v.map(w => w / l); q = q.map((w, j) => w + v[j] * len / n); pts.push(q); if (k && i > 0) { const a = rnd() * TAU; grow(q, [v[0] * .6 + Math.cos(a) * .6, v[1] * .7, v[2] * .6 + Math.sin(a) * .6], len * (.45 - i * .03), r * .55, k - 1); } if (k < 2 && i > 1) leaf(q, rnd() * TAU, .05 + rnd() * .05); }
    S.set(0x4a3626, .8, 0, 0, FIN.WALNUT); S.bar(pts, t => r * (1 - .6 * t), k > 1 ? 5 : 3); };
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + rnd(); grow([Math.cos(a) * .03, .6, Math.sin(a) * .03], [Math.cos(a) * .32, 1, Math.sin(a) * .32], h - .7, .012, 2); }
}
/** A dress or coat on a headless stand. style 0: long dress, 1: coat over trousers' length, 2: short dress. */
export function stand(S, style, c, c2) {
  S.set(BRONZE, .3, 1, 0, FIN.METAL); S.turn([[0, 0], [.19, 0], [.19, .012], [.03, .016], [.012, .03], [.012, .7]], 24);
  const hem = [.14, .42, .72][style], W = [[hem, [.30, .27, .25][style], [.24, .24, .2][style], 1], [hem + .25, [.255, .25, .22][style], [.2, .22, .175][style], .8], [.92, .2, .155, .45], [1.03, .165, .125, .2], [1.12, .148, .11, .12], [1.24, .175, .13, .1], [1.34, .188, .13, .06], [1.41, .195, .105, .02], [1.45, .15, .085, 0], [1.485, .07, .065, 0], [1.50, .058, .055, 0]];
  const at = y => { let i = 0; while (i < W.length - 2 && W[i + 1][0] < y) i++; const t = (y - W[i][0]) / (W[i + 1][0] - W[i][0]), s = t * t * (3 - 2 * t); return [1, 2, 3].map(k => W[i][k] + (W[i + 1][k] - W[i][k]) * s); }, n = style === 0 ? 15 : style === 1 ? 7 : 11;
  const sheath = (k, y0, y1) => S.sheet(44, 11, (u, v) => { const y = y0 + (y1 - y0) * v, [a, b, f] = at(y), g = -u * TAU, r = k * (1 + .13 * f * Math.sin(g * n + 1.5 * Math.sin(g * 2) + y * 1.5) * (.7 + .3 * Math.sin(g * 3))); return [Math.cos(g) * a * r, y, Math.sin(g) * b * r]; }, true);
  S.set(c, style === 1 ? .9 : .6, 0, 0, FIN.CLOTH); sheath(1, hem, 1.50);
  if (style === 1) { S.set(c2, .5, 0, 0, FIN.LEATHER); S.at(0, 1.07, 0, 0, 1, () => S.turn([[.158, 0], [.163, .004], [.163, .042], [.158, .046]], 36, a => 1.06 / Math.hypot(Math.cos(a), Math.sin(a) / .78))); }
  // sleeves
  if (style !== 2) for (const e of [-1, 1]) { S.set(c, .88, 0, 0, FIN.CLOTH); S.bar([[e * .13, 1.415, 0], [e * .188, 1.385, 0], [e * .218, 1.29, 0], [e * .236, 1.15, .006], [e * .25, 1.02, .02], [e * .254, .88, .05]], t => .046 - .008 * t, 12); }
  S.set(c2, .45, 0, 0, FIN.LEATHER); S.at(0, 1.497, 0, 0, 1, () => S.turn([[.06, 0], [.055, .03], [.052, .06], [0, .062]], 22)); S.set(GOLD, .22, 1, 0, FIN.METAL); S.at(0, 1.558, 0, 0, 1, () => S.turn([[.054, 0], [.054, .008], [.018, .012], [.014, .03], [0, .036]], 20));
}
/** Garments hanging side by side from a bar of length w at height h; x runs along the bar. */
export function clothesRail(S, w, h, colours, rnd) {
  S.set(BRONZE, .3, 1, 0, FIN.METAL); S.bar([[-w / 2, h, 0], [w / 2, h, 0]], .014, 10); for (const e of [-1, 1]) { S.bar([[e * w / 2, .01, 0], [e * w / 2, h, 0]], .014, 10); S.bar([[e * w / 2, .014, -.24], [e * w / 2, .014, .24]], .014, 8); }
  const n = colours.length; for (let i = 0; i < n; i++) { const x = -w / 2 + .14 + (w - .28) * (i + .5) / n, L = .78 + rnd() * .42, ph = rnd() * 9, tw = (rnd() - .5) * .22; S.at(x, h, 0, tw, 1, () => {
    S.set(GOLD, .22, 1, 0, FIN.METAL); S.bar([[0, .018, 0], [0, .03, .012], [0, .018, .026], [0, -.03, 0], [0, -.06, 0]], .0028, 3); S.set(colours[i], .88, 0, 0, FIN.CLOTH);
    S.sheet(22, 7, (u, v) => { const g = -u * TAU, t = 1 - v, sh = Math.min(1, Math.max(0, t * 9)), wd = (.045 + .175 * Math.sqrt(sh)) * (1 + .12 * t), dp = (.02 + .022 * sh) * (1 + .5 * t) * (1 + .5 * t * Math.sin(g * 6 + ph)); return [Math.cos(g) * dp, -.055 - t * L, Math.sin(g) * wd]; }, true); }); }
}
