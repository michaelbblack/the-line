// What makes a home somebody's own: pictures that are each a different composition, and the things people keep on shelves.
// Every design here is meant to be used once in a home. Written into a Fine, standing at the origin and facing +z.
import { FIN } from './interior-kit.js';

const TAU = Math.PI * 2, PAPER = 0xe9e2d4;
/** A picture w x h on a wall, its foot at y = 0. design: a name in DESIGNS. */
export function picture(S, w, h, design, frame = 0x6a4b35) {
  const { ground = PAPER, draw } = DESIGNS[design]; S.set(frame, .45, 0, 0, FIN.WALNUT); S.box(-w / 2 - .02, w / 2 + .02, -.02, h + .02, 0, .035, 'flrtu'); S.set(ground, .9); S.front(-w / 2, w / 2, 0, h, .037);
  // drawing in units of the picture: x and y from 0 to 1, each shape a hair in front of the last, nothing past the edge
  let z = .0375; const X = x => (Math.min(1, Math.max(0, x)) - .5) * w, Y = y => Math.min(1, Math.max(0, y)) * h, k = h / w, N = [0, 0, 1], up = c => { S.set(c, .9); return z += .00045; };
  const fan = (c, pts) => { const q = up(c), m = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); let s = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }); pts.forEach((a, i) => { let b = pts[(i + 1) % pts.length], e = a; if (s < 0) [e, b] = [b, e]; S.tri([X(m[0]), Y(m[1]), q], [X(e[0]), Y(e[1]), q], [X(b[0]), Y(b[1]), q], N); }); };
  const g = {
    k, fan, box: (c, x0, x1, y0, y1) => { const q = up(c); S.front(X(x0), X(x1), Y(y0), Y(y1), q); },
    disc: (c, x, y, r, a = 0, b = TAU, sy = 1) => fan(c, Array.from({ length: 33 }, (_, i) => { const t = a + (b - a) * i / 32; return [x + Math.cos(t) * r * k, y + Math.sin(t) * r * sy]; })),
    /** The land below a line y = f(x). */
    land: (c, f, foot = 0) => { const q = up(c), n = 28; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; S.quad([X(a), Y(foot), q], [X(b), Y(foot), q], [X(b), Y(f(b)), q], [X(a), Y(f(a)), q], N); } },
    /** A brush line through points, its width r (share of the height) changing from r0 to r1. */
    line: (c, pts, r0, r1 = r0) => { const q = up(c), n = pts.length - 1; let L, R; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], dx = (b[0] - a[0]) / k, dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, r = r0 + (r1 - r0) * i / n, l2 = [X(p[0] - dy / l * r * k), Y(p[1] + dx / l * r), q], r2 = [X(p[0] + dy / l * r * k), Y(p[1] - dx / l * r), q]; if (L) S.quad(R, r2, l2, L, N); L = l2; R = r2; }); },
  }; draw(g);
}
const wave = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const DESIGNS = {
  // dunes with a low sun
  dunes: { ground: 0xf0cf9c, draw: g => { g.disc(0xe2603a, .7, .66, .13); g.land(0xd99a5c, x => .5 + .1 * Math.sin(x * 4 + .6)); g.land(0xb8683c, x => .36 + .14 * Math.sin(x * 3.4 + 2.6)); g.land(0x7a3c2a, x => .2 + .13 * Math.sin(x * 5 + 4.4)); } },
  // a woven pattern of the desert: bands of triangles and lozenges
  weave: { ground: 0x8e2f24, draw: g => { for (const [y, c] of [[.1, 0x1d1a1a], [.5, 0x1d1a1a], [.86, 0x1d1a1a]]) g.box(c, .0, 1, y - .055, y + .055); for (let i = 0; i < 9; i++) { const x = (i + .5) / 9, a = .5 / 9; for (const y of [.1, .5, .86]) g.fan(0xe9dfc9, [[x - a * .8, y - .03], [x + a * .8, y - .03], [x, y + .035]]); for (const [y, c] of [[.3, 0xe0a13c], [.68, 0xe9dfc9]]) { g.fan(c, [[x - a, y], [x, y - .11], [x + a, y], [x, y + .11]]); g.fan(0x1d1a1a, [[x - a * .45, y], [x, y - .05], [x + a * .45, y], [x, y + .05]]); } } } },
  // a head in profile, in four papers
  profile: { ground: 0xdfe3da, draw: g => { g.disc(0xd9a441, .4, .6, .34); g.fan(0x25414a, [[.3, 0], [.34, .2], [.24, .36], [.22, .58], [.3, .78], [.46, .86], [.6, .8], [.66, .66], [.66, .56], [.74, .47], [.67, .44], [.68, .38], [.65, .35], [.67, .31], [.62, .24], [.54, .24], [.55, .12], [.64, 0]]); g.disc(0xdfe3da, .55, .58, .022); g.line(0xc2543a, wave(14, t => [.24 + .2 * t, .4 + .36 * t + .06 * Math.sin(t * 9)]), .018, .006); } },
  // one stroke of a wide brush
  brush: { draw: g => { g.line(0x17181c, wave(40, t => [.16 + .66 * t + .09 * Math.sin(t * 8), .3 + .34 * Math.sin(t * 5.2) + .2 * t]), .085, .012); g.disc(0xb8321f, .84, .2, .045); } },
  // doorways one behind the other
  arches: { ground: 0xc8705a, draw: g => { for (const [c, s] of [[0xe3a587, .86], [0xf1cdb0, .66], [0x86a7a5, .46], [0x2c4a58, .25]]) { const a = s * .42; g.fan(c, [[.5 - a, 0], [.5 + a, 0], ...wave(18, t => [.5 + a * Math.cos(t * Math.PI), s * .56 + a / g.k * Math.sin(t * Math.PI)])]); } g.disc(0xf6e6c8, .5, .2, .04); } },
  // the sea, mostly sky
  sea: { ground: 0xc7d6da, draw: g => { g.box(0x2e5f74, 0, 1, 0, .34); g.box(0x6f9aa6, 0, 1, .32, .345); for (let i = 0; i < 9; i++) g.box(0x86b0b8, .08 + i * .37 % .8, .2 + i * .37 % .8, .04 + i * .03, .046 + i * .03); g.fan(0xf4f1ea, [[.62, .345], [.62, .62], [.76, .36]]); g.fan(0xd8d3c6, [[.6, .36], [.6, .55], [.53, .37]]); g.fan(0x2a2420, [[.52, .34], [.55, .3], [.71, .3], [.76, .34]]); } },
  // date palm, leaves as strokes
  palm: { ground: 0xf3ead6, draw: g => { g.line(0x6a4b35, wave(8, t => [.47 + .05 * t * t, .66 * t]), .028, .018); for (let i = 0; i < 9; i++) { const a = -.5 + i / 8 * 4.14; g.line([0x3f6a4a, 0x5d8a55, 0x2c5140][i % 3], wave(8, t => [.52 + Math.cos(a) * .36 * t * g.k ** .5, .66 + Math.sin(a) * .26 * t - .2 * t * t]), .024, .003); } for (const e of [-.05, .03]) g.disc(0xb3541e, .52 + e, .58, .03, 0, TAU, 1.5); } },
  // blocks of colour in a grid nobody finished
  grid: { ground: 0xf2efe8, draw: g => { [[0xd8342a, 0, .44, .52, 1], [0x1f3f8a, .68, 1, 0, .3], [0xf0c22e, .46, .66, .32, .5], [0xf0c22e, 0, .2, 0, .2]].forEach(q => g.box(...q)); for (const x of [.2, .45, .67]) g.box(0x16161a, x - .012, x + .012, x === .2 ? 0 : 0, x === .2 ? .51 : 1); for (const y of [.2, .31, .51]) g.box(0x16161a, y === .2 ? 0 : .2 * (y < .4), 1, y - .012 / g.k, y + .012 / g.k); } },
  // a family, as their child sees them
  family: { ground: 0xfbf7ec, draw: g => { g.box(0x8cc46a, 0, 1, 0, .16); g.disc(0xf5b921, .88, .86, .1); [[.2, .52, 0x2f5fb0], [.42, .46, 0xc23a6a], [.62, .3, 0x21a08a], [.77, .22, 0xe58a1f]].forEach(([x, s, c]) => { g.fan(c, [[x - s * .2, .14], [x + s * .2, .14], [x, .14 + s * .9]]); g.disc(0xd9a478, x, .14 + s * 1.02, s * .2); g.line(0x3a2a20, [[x - s * .24, .14 + s * .62], [x + s * .24, .14 + s * .66]], .01); }); } },
  // the moon over two hills, for the small frame on the shelf
  night: { ground: 0x1c2444, draw: g => { g.disc(0xf0e6c4, .34, .7, .14); g.disc(0x1c2444, .42, .74, .125); g.land(0x3e4a78, x => .34 + .16 * Math.sin(x * 3 + .4)); g.land(0x0f1428, x => .2 + .12 * Math.sin(x * 5 + 3)); for (let i = 0; i < 7; i++) g.disc(0xf0e6c4, .1 + i * .43 % .85, .6 + i * .29 % .34, .01); } },
};

const turn = (S, c, pr, r = .5, n = 24, kind = 0) => { S.set(c, r, 0, 0, kind); S.turn(pr, n); };
/** Pots, no two of one shape. */
export const POTS = [
  (S, c) => turn(S, c, [[.05, 0], [.06, .006], [.098, .09], [.09, .16], [.036, .22], [.03, .27], [.045, .29], [.038, .29], [0, .2]]),
  (S, c) => turn(S, c, [[.07, 0], [.075, .005], [.075, .2], [.06, .215], [.055, .215], [.06, .19], [0, .18]]),
  (S, c) => turn(S, c, [[.03, 0], [.1, .05], [.115, .09], [.1, .135], [.04, .16], [.032, .165], [0, .14]]),
  (S, c) => turn(S, c, [[.06, 0], [.03, .05], [.026, .09], [.09, .17], [.1, .23], [.094, .23], [.08, .17], [0, .1]]),
  (S, c) => turn(S, c, [[.045, 0], [.055, .01], [.06, .1], [.022, .17], [.018, .3], [.026, .31], [.018, .31], [0, .2]]),
  (S, c) => { turn(S, c, [[.05, 0], [.085, .03], [.09, .1], [.06, .15], [.05, .18], [.06, .19], [.05, .19], [0, .14]]); S.bar([[.055, .175, 0], [.12, .17, 0], [.13, .1, 0], [.085, .06, 0]], .009, 6); },
];
/** Things kept for a reason. */
export const KEPT = {
  globe(S) { S.set(0x6a4b35, .45, 0, 0, FIN.WALNUT); S.turn([[.07, 0], [.07, .015], [.015, .03], [.012, .06], [0, .06]], 20); S.set(0x8a6a4a, .3, 1, 0, FIN.METAL); S.bar(wave(12, t => [Math.cos(-1.3 + t * 2.9) * .112, .17 + Math.sin(-1.3 + t * 2.9) * .112, 0]), .005, 5); S.at(0, .07, 0, .6, 1, () => { S.set(0x3f6f86, .4); S.turn(wave(12, t => [Math.sin(t * Math.PI) * .1, .1 - Math.cos(t * Math.PI) * .1]), 22); S.set(0xb89a5a, .5); for (const [a, b, r] of [[.3, .12, .04], [1.9, .09, .05], [3.4, .13, .035], [4.8, .08, .045]]) S.at(Math.cos(a) * .062, b, Math.sin(a) * .062, 0, 1, () => S.turn(wave(6, t => [Math.sin(t * Math.PI) * r, r - Math.cos(t * Math.PI) * r]), 10)); }); },
  camera(S) { S.set(0x26231f, .5, 0, 0, FIN.LEATHER); S.box(-.08, .08, 0, .085, -.03, .03, 'flrt'); S.set(0xb9b4aa, .3, 1, 0, FIN.METAL); S.box(-.08, .08, .085, .11, -.03, .03, 'flrt'); S.box(-.03, .03, .11, .128, -.02, .025, 'flrt'); S.at(0, .05, .03, 0, 1, () => { const o = []; for (let i = 0; i <= 18; i++) o.push([Math.cos(i * TAU / 18) * .03, Math.sin(i * TAU / 18) * .03, .012]); S.bar(o, .013, 6); S.set(0x0c0d12, .05, .3); for (let i = 0; i < 18; i++) S.tri([0, 0, .016], o[i], o[i + 1], [0, 0, 1]); }); },
  camel(S) { S.set(0x9a6a3e, .5, 0, 0, FIN.WALNUT); for (const x of [-.06, .055]) for (const z of [-.02, .02]) S.bar([[x, 0, z], [x * .9, .1, z * .8]], .008, 6); S.at(0, .085, 0, 0, 1, () => S.soft(.16, .07, .06, .028, 4, (x, y, z) => [x, y + (y > .03 ? .05 * Math.exp(-((x / .035) ** 2)) : 0), z])); S.bar([[.07, .11, 0], [.115, .1, 0], [.125, .17, 0], [.12, .2, 0]], t => .015 - .005 * t, 7); S.bar([[.115, .2, 0], [.16, .19, 0]], t => .013 - .004 * t, 7); },
  records(S) { const c = [0xc2543a, 0xd9a441, 0x25414a, 0xe9e2d4, 0x6d7f74, 0x7a3b5a, 0x17181c, 0x3f7f8a]; for (let i = 0; i < 14; i++) { S.set(c[i * 5 % 8], .7); S.box(-.12 + i * .013, -.12 + i * .013 + .01, 0, .3 + (i * 7 % 3) * .004, -.15, .14, 'flrt'); } },
  shell(S) { S.set(0xe8c9ae, .4); S.bar(wave(34, t => { const a = t * 15, r = .075 * (1 - t) ** 1.1; return [Math.cos(a) * r, .05 + t * .09, Math.sin(a) * r]; }), t => .034 * (1 - t) + .003, 8); },
  clock(S) { S.set(0x8a6a4a, .3, 1, 0, FIN.METAL); const o = wave(24, t => [Math.cos(t * TAU) * .085, .105 + Math.sin(t * TAU) * .085, 0]); S.bar(o, .016, 7); S.set(0xf4efe2, .6); for (let i = 0; i < 24; i++) S.tri([0, .105, .006], [o[i][0], o[i][1], .006], [o[i + 1][0], o[i + 1][1], .006], [0, 0, 1]); S.set(0x17181c, .5); S.bar([[0, .105, .01], [-.03, .135, .01]], .004, 5); S.bar([[0, .105, .01], [.05, .125, .01]], .003, 5); for (const e of [-1, 1]) S.bar([[e * .05, .03, 0], [e * .07, 0, .01]], .008, 6); },
  stones(S) { [[.075, .03, 0x8d8375], [.06, .026, 0xbab0a0], [.045, .022, 0x5f6a66], [.03, .018, 0xd9cfbd]].reduce((y, [r, h, c]) => { S.at((r * 31 % 1 - .5) * .02, y, 0, 0, 1, () => turn(S, c, [[0, 0], [r * .8, h * .1], [r, h * .5], [r * .8, h * .9], [0, h]], .8, 18)); return y + h * .96; }, 0); },
  oud(S) { S.set(0xa8683a, .3, 0, 0, FIN.WALNUT); S.at(0, .0, 0, 0, 1, () => S.soft(.19, .25, .07, .034, 5, (x, y, z) => [x * (1 - .55 * Math.max(0, y / .25 - .35) ** 1.3), y, z])); S.set(0x1c1613, .6); const o = wave(18, t => [Math.cos(t * TAU) * .03, .12 + Math.sin(t * TAU) * .03]); for (let i = 0; i < 18; i++) S.tri([0, .12, .037], [...o[i], .037], [...o[i + 1], .037], [0, 0, 1]); S.set(0x3a2418, .4, 0, 0, FIN.WALNUT); S.bar([[0, .22, .02], [0, .36, .0], [0, .37, -.06]], .012, 7); },
};
