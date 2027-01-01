// A home over the canyon: plan, finishes, furniture and lamps of a two-bedroom family flat beside the lifts of
// core 12. Pure geometry, no drawing, so that tools/bake-room.mjs can build exactly the same rooms to work out their
// light. After any change here run: node tools/bake-room.mjs home
//
// Bay-local x and z in metres (north side: the canyon is towards +z), y from the floor of the home.
//
//   z -27.0  ------------- planter and rail --------------
//            balcony, the full width
//   z -29.8  == glass =========================== sliding doors ==
//            bedroom | child  |  lounge                  | (window to the lifts)
//   z -34.7  ---- corridor ---|                  dining  |
//   z -36.1  bath  | laundry  |  kitchen                 |
//   z -38.6  -------------------------------- | entry    |
//   z -43.6                                   ---------- door to the landing at x -11
import { Fine, FIN } from './interior-kit.js';
import * as H from './home-goods.js';
import * as A from './home-art.js';
import { branches, books } from './travere-goods.js';

export const BAY_I = 12, FLOOR_Y = 221.1;
export const X0 = -30.25, X1 = -11.25, ZF = -27, ZG = -29.8, ZB = -38.6, ZE = -43.6, TOP = 3.1;
const XL = -22.3, XP = -26.2, T = .14, EX = -15;                                       // living room's west wall, wall between the bedrooms, thickness, entry's west wall
const CZ0 = -36.12, CZ1 = -34.68;                                                     // the corridor
export const SLIDE = { x: -15.5, w: 1.35, h: 2.85, z: ZG };
export const FRONT = { x: -11, z: -41.8, w: 1.15, h: 2.3 };
export const WINDOW = { z0: -36.4, z1: -31.6, y0: .5, y1: 2.75 };
/** Glass towards the canyon and, from the dining table, towards the lifts. */
const pane = (a, b) => ({ x: (a + b) / 2, y: .05, w: b - a, h: 2.8, z: ZG, k: 2.3 });
export const OPENINGS = [pane(X0, XP - T / 2), pane(XP + T / 2, XL - T), pane(XL, SLIDE.x - SLIDE.w), pane(SLIDE.x - SLIDE.w, SLIDE.x + SLIDE.w), pane(SLIDE.x + SLIDE.w, X1), { x: X1, y: WINDOW.y0, w: WINDOW.z1 - WINDOW.z0, h: WINDOW.y1 - WINDOW.y0, z: (WINDOW.z0 + WINDOW.z1) / 2, east: true, k: .9 }];

const DINE = { x: -13.25, z: -34.3 }, ISLE = { x: -19.3, z: -36.35, w: 2.7, d: .95 }, SOFA = { x: -19.5, z: -34.0 }, CHAIR = { x: -17.55, z: -31.9, yaw: -1.9 };
const at = (x, z, w, d, h, y = 0) => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 });
/** Interior walls as the walker meets them. */
const WALLS = [
  at(XL - T / 2, (ZG + CZ1) / 2, T, CZ1 - ZG, 3), at(XL - T / 2, (CZ0 + ZB) / 2, T, CZ0 - ZB, 3), at(XP, (ZG + CZ1) / 2, T, ZG - CZ1, 3), at(XP, (CZ0 + ZB) / 2, T, CZ0 - ZB, 3),
  at((X0 - 27.3) / 2, CZ1, -27.3 - X0, T, 3), at((-26.36 + XP) / 2, CZ1, XP + 26.36, T, 3), at((XP - 25.75) / 2, CZ1, -25.75 - XP, T, 3), at((-24.75 + XL) / 2, CZ1, XL + 24.75, T, 3),
  at((X0 - 27.7) / 2, CZ0, -27.7 - X0, T, 3), at((-26.7 + XL) / 2, CZ0, XL + 26.7, T, 3),
  at((X0 + EX) / 2, ZB - .1, EX - X0, .2, 3), at(EX - .1, (ZB + ZE) / 2, .2, ZB - ZE, 3), at((EX + X1) / 2, ZE - .1, X1 - EX, .2, 3),
].map(b => ({ ...b, x0: Math.min(b.x0, b.x1), x1: Math.max(b.x0, b.x1), z0: Math.min(b.z0, b.z1), z1: Math.max(b.z0, b.z1) }));
export const BLOCKS = [...WALLS,
  at(SOFA.x, SOFA.z, 3.1, 1, .8), at(SOFA.x - .2, -32.3, 1.25, .8, .36), at(CHAIR.x, CHAIR.z, .8, .8, .8), at(XL + .19, -32.35, .38, 4.5, 2.6),
  at(ISLE.x, ISLE.z, ISLE.w, ISLE.d, .93), at(-19.25, ZB + .32, 6.1, .64, 2.4), at(DINE.x, DINE.z, 1, 2.4, .76), ...[-1, 0, 1].flatMap(k => [-1, 1].map(e => at(DINE.x + e * .74, DINE.z + k * .74, .42, .42, .8))), ...[-1, 0, 1].map(k => at(ISLE.x + k * .78, ISLE.z + .68, .34, .34, .66)),
  at(-28.85, -33.55, 1.95, 2.2, .6), at(-27.7, -34.33, .42, .5, .6), at(-29.95, -31.2, .6, 2.5, 2.5), at(-25.55, -31.55, 1.05, 2.15, .6), at(-22.72, -31.6, .58, 1.5, .76), at(-23.35, -31.6, .42, .42, .8), at(-22.62, -33.55, .36, 1.5, 1.2),
  at(-29.85, -37.4, .8, 1.75, .6), at(-27.1, ZB + .26, 1.5, .52, .88), at(-28.75, ZB + .33, .42, .66, .5), at(-14.68, -41.4, .62, 3.0, 2.6), at(-11.5, -39.75, .42, 1.5, .5), at(-21.75, -30.35, .5, .5, 1.5), at(-11.75, -30.4, .6, .6, 1.9)];
/** Where one can sit: eyes at 1.18 m above the floor. */
export const SEATS = [{ x: SOFA.x + .9, z: SOFA.z + .12, yaw: 90 }, { x: SOFA.x - .9, z: SOFA.z + .12, yaw: 90 }, { x: CHAIR.x, z: CHAIR.z, yaw: 118 }, { x: -20.9, z: -28.95, yaw: 90, low: .1, out: [-20.9, -28.3] }, { x: -18.9, z: -28.95, yaw: 90, low: .1, out: [-18.9, -28.3] }, { x: DINE.x - .74, z: DINE.z + .74, yaw: 0 }, { x: DINE.x - .74, z: DINE.z, yaw: 0 }];

/** A wall face across x ('z') or along z ('x') at p, looking to dir, with holes [a0, a1, y0, y1]. */
function face(S, ax, p, dir, a0, a1, y0, y1, holes = []) {
  const q = (a, b, c, d) => { if (b - a < 1e-3 || d - c < 1e-3) return; ax === 'z' ? dir > 0 ? S.quad([a, c, p], [b, c, p], [b, d, p], [a, d, p], [0, 0, 1]) : S.quad([b, c, p], [a, c, p], [a, d, p], [b, d, p], [0, 0, -1]) : dir > 0 ? S.quad([p, c, b], [p, c, a], [p, d, a], [p, d, b], [1, 0, 0]) : S.quad([p, c, a], [p, c, b], [p, d, b], [p, d, a], [-1, 0, 0]); };
  const xs = [...new Set([a0, a1, ...holes.flatMap(h => [h[0], h[1]])])].filter(v => v >= a0 && v <= a1).sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) { const m = (xs[i] + xs[i + 1]) / 2, hs = holes.filter(h => m > h[0] && m < h[1]).sort((a, b) => a[2] - b[2]); let y = y0; for (const h of hs) { q(xs[i], xs[i + 1], y, Math.max(y0, h[2])); y = h[3]; } q(xs[i], xs[i + 1], y, y1); }
}
export { face };

export function buildRoom() { const g = parts(); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** The same in small steps, so that the page can make the home while the visitor walks up to it. */
export function* parts() {
  const S = new Fine(), lights = []; let seed = 90210; const rnd = () => { seed = seed * 1103515245 + 12345 & 0x7fffffff; return seed / 0x7fffffff; }, cell = (c, f) => { const o = S.cell; S.cell = c; f(); S.cell = o; };
  const C = [1, .91, .79], point = (p, e, n = null, k = 1, r = .05) => lights.push({ p, n, e, k, c: C, r }), spot = (p, to, e, k = 12) => { const d = p.map((w, i) => to[i] - w), l = Math.hypot(...d); lights.push({ p, n: d.map(w => w / l), e: e * l * l, k, c: C, r: .05 }); };
  const glow = (k = 2.4) => S.set(0xffd9a8, .5, 0, k), WALL = 0xe6ded0, CLAYW = 0xb9937a;
  /** A recessed downlight: a dark ring, a lit disc and its beam. */
  const down = (x, z, e = .34, k = 5) => { S.at(x, TOP - .012, z, 0, 1, () => { S.set(0x2c2622, .5); S.turn([[.045, 0], [.062, .002], [.064, .012]], 16); glow(5); S.flat(-.03, .03, -.03, .03, .006, -1); }); spot([x, TOP - .03, z], [x, 0, z], e, k); };

  /* ---------- floors ---------- */
  H.wood(S, 0xad9478); cell(.45, () => { S.flat(XL - T, X1, ZB, ZG, 0, 1); S.flat(X0, XL - T, CZ0, ZG, 0, 1); });
  yield;
  S.set(0xc3b8a6, .2, 0, 0, FIN.SLAB); cell(.45, () => { S.flat(X0, XL - T, ZB, CZ0, .004, 1); S.flat(EX, FRONT.x, ZE, ZB, .004, 1); });
  yield;
  /* ---------- ceilings ---------- */
  H.paint(S, 0xefe9de, .95); cell(.6, () => { S.flat(X0, X1, ZB, ZG, TOP, -1); S.flat(EX, FRONT.x, ZE, ZB, TOP - .2, -1); });
  H.wood(S, 0xa27a52); cell(1.1, () => { for (let z = ZB + .1; z < -34.9; z += .13) S.box(XL, X1, TOP - .11, TOP - .03, z, z + .045, 'fbu'); });         // slats over the kitchen and the table
  yield;
  glow(2.2); cell(1, () => S.flat(XL + .05, X1 - .05, -34.86, -34.82, TOP - .045, -1)); for (let x = XL + .7; x < X1; x += 1.3) point([x, TOP - .1, -34.8], .12, [0, -.3, .95], 1);
  /* ---------- walls ---------- */
  const doorA = [-27.3, -26.36, -1, 2.35], doorB = [-25.75, -24.75, -1, 2.35], bath = [-27.7, -26.7, -1, 2.35], hall = [CZ0 + T / 2, CZ1 - T / 2, -1, 2.55], way = [EX + .15, X1, -1, 2.6], win = [WINDOW.z0, WINDOW.z1, WINDOW.y0, WINDOW.y1], fd = [FRONT.z - FRONT.w / 2, FRONT.z + FRONT.w / 2, -1, FRONT.h];
  const P = (c = WALL) => H.paint(S, c, .92);
  cell(.45, () => {
    P(); face(S, 'x', XL, 1, ZB, ZG, 0, TOP, [hall]); face(S, 'x', X1, -1, ZB, ZG, 0, TOP, [win]); face(S, 'z', ZB, 1, XL, X1, 0, TOP, [way]);
    P(0xd9c9b4); face(S, 'x', X0, 1, CZ1, ZG, 0, TOP); face(S, 'x', XP - T / 2, -1, CZ1, ZG, 0, TOP); face(S, 'z', CZ1 + T / 2, 1, X0, XP - T / 2, 0, TOP, [doorA]);
  });
  yield;
  cell(.45, () => {
    P(0xc9d0c2); face(S, 'x', XP + T / 2, 1, CZ1, ZG, 0, TOP); face(S, 'x', XL - T, -1, CZ1, ZG, 0, TOP); face(S, 'z', CZ1 + T / 2, 1, XP + T / 2, XL - T, 0, TOP, [doorB]);
    P(); face(S, 'z', CZ1 - T / 2, -1, X0, XL - T, 0, TOP, [doorA, doorB]); face(S, 'z', CZ0 + T / 2, 1, X0, XL - T, 0, TOP, [bath]); face(S, 'x', X0, 1, CZ0, CZ1, 0, TOP); face(S, 'x', XL - T, -1, CZ0, CZ1, 0, TOP, [hall]);
    S.set(0xcfc4b2, .5, 0, 0, FIN.TRAVERTINE); face(S, 'x', X0, 1, ZB, CZ0, 0, TOP); face(S, 'z', ZB, 1, X0, XP, 0, TOP); face(S, 'x', XP - T / 2, -1, ZB, CZ0, 0, TOP); face(S, 'z', CZ0 - T / 2, -1, X0, XP, 0, TOP, [bath]);
    P(CLAYW); face(S, 'x', EX, 1, ZE, ZB, 0, TOP); face(S, 'z', ZE, 1, EX, FRONT.x, 0, TOP); P(); face(S, 'x', X1, -1, ZE, ZB, 0, TOP, [fd]);
  });
  yield;
  // linings of the openings in walnut, and the thickness of the walls
  const trim = (ax, p0, p1, h) => { H.wood(S, H.WALNUT); cell(.5, () => { const [a, b, , y] = h; if (ax === 'z') { S.side(a, 0, y, p0, p1, 1); S.side(b, 0, y, p0, p1, -1); S.flat(a, b, p0, p1, y, -1); } else { S.quad([p0, 0, a], [p1, 0, a], [p1, y, a], [p0, y, a], [0, 0, 1]); S.quad([p1, 0, b], [p0, 0, b], [p0, y, b], [p1, y, b], [0, 0, -1]); S.flat(p0, p1, a, b, y, -1); } }); };
  trim('z', CZ1 - T / 2 - .012, CZ1 + T / 2 + .012, doorA); trim('z', CZ1 - T / 2 - .012, CZ1 + T / 2 + .012, doorB); trim('z', CZ0 - T / 2 - .012, CZ0 + T / 2 + .012, bath); trim('x', XL - T - .012, XL + .012, hall); trim('z', ZB - .16, ZB + .012, way); trim('x', X1 - .012, FRONT.x, fd);
  P(); S.quad([EX + .15, 0, ZB - .15], [EX, 0, ZB - .15], [EX, TOP, ZB - .15], [EX + .15, TOP, ZB - .15], [0, 0, -1]); S.quad([X1, 2.6, ZB - .15], [EX + .15, 2.6, ZB - .15], [EX + .15, TOP, ZB - .15], [X1, TOP, ZB - .15], [0, 0, -1]);
  // the deep window to the lifts, with a seat in its sill
  H.wood(S, H.WALNUT); cell(.5, () => { S.flat(X1 - .32, FRONT.x + .0, WINDOW.z0, WINDOW.z1, WINDOW.y0, 1); S.box(X1 - .32, X1, WINDOW.y0 - .06, WINDOW.y0, WINDOW.z0, WINDOW.z1, 'fblu'); S.flat(X1, FRONT.x, WINDOW.z0, WINDOW.z1, WINDOW.y1, -1); S.quad([X1, WINDOW.y0, WINDOW.z0], [FRONT.x, WINDOW.y0, WINDOW.z0], [FRONT.x, WINDOW.y1, WINDOW.z0], [X1, WINDOW.y1, WINDOW.z0], [0, 0, 1]); S.quad([FRONT.x, WINDOW.y0, WINDOW.z1], [X1, WINDOW.y0, WINDOW.z1], [X1, WINDOW.y1, WINDOW.z1], [FRONT.x, WINDOW.y1, WINDOW.z1], [0, 0, -1]); });
  yield;
  // shut doors, and the open ones slid back against the walls
  for (const [x, z, e] of [[-24.0, CZ0 + T / 2, 1], [-27.82, CZ1 - T / 2, -1], [-24.22, CZ1 - T / 2, -1]]) { H.wood(S, 0x8a6444); cell(.5, () => S.at(x, 0, z, e > 0 ? 0 : Math.PI, 1, () => S.box(-.5, .5, .01, 2.32, 0, .035, 'flrt'))); H.metal(S); S.at(x, 0, z, e > 0 ? 0 : Math.PI, 1, () => S.bar([[.4, .95, .05], [.4, 1.25, .05]], .01, 7)); }
  // skirting
  H.wood(S, H.WALNUT); cell(1.2, () => { const k = .07, t = .012; for (const [a, b] of [[ZB, hall[0]], [hall[1], ZG]]) S.box(XL, XL + t, 0, k, a, b, 'rt'); S.box(X1 - t, X1, 0, k, ZB, ZG, 'lt'); S.box(XL, EX + .15, 0, k, ZB, ZB + t, 'ft'); S.box(X0, X0 + t, 0, k, CZ1, ZG, 'rt'); S.box(XP - T / 2 - t, XP - T / 2, 0, k, CZ1, ZG, 'lt'); S.box(XP + T / 2, XP + T / 2 + t, 0, k, CZ1, ZG, 'rt'); S.box(EX, EX + t, 0, k, ZE, ZB, 'rt'); S.box(EX, X1, 0, k, ZE, ZE + t, 'ft'); });
  /* ---------- the glass front: frames only, the panes are drawn apart ---------- */
  const frame = 0x4a3a2d; S.set(frame, .4, .8, 0, FIN.METAL); cell(.9, () => {
    for (const [a, b] of [[X0, XP - T / 2], [XP + T / 2, XL - T], [XL, X1]]) { S.box(a, b, 2.85, 2.95, ZG - .06, ZG + .06, 'fbtu'); const gate = a === XL; for (const [p, q] of gate ? [[a, SLIDE.x - SLIDE.w], [SLIDE.x + SLIDE.w, b]] : [[a, b]]) S.box(p, q, 0, .07, ZG - .06, ZG + .06, 'fbt'); const posts = gate ? [XL + .03, XL + 2.72, SLIDE.x - SLIDE.w - .03, SLIDE.x + SLIDE.w + .03, X1 - .03] : [a + .03, (a + b) / 2, b - .03]; for (const x of posts) S.box(x - .03, x + .03, .0, 2.85, ZG - .06, ZG + .06, 'fblr'); }
  }); S.set(0x8c8378, .5, .6); S.flat(SLIDE.x - SLIDE.w, SLIDE.x + SLIDE.w, ZG - .08, ZG + .08, .003, 1);
  P(); cell(.9, () => { for (const d of [1, -1]) face(S, 'z', ZG + d * .05, d, X0, X1, 2.95, TOP); for (const [a, b] of [[XP - T / 2, XP + T / 2], [XL - T, XL]]) face(S, 'z', ZG + .05, 1, a, b, 0, TOP); });
  yield;
  for (const z of [WINDOW.z0 + .03, (WINDOW.z0 + WINDOW.z1) / 2, WINDOW.z1 - .03]) { S.set(frame, .4, .8, 0, FIN.METAL); S.box(-11.1, -11.04, WINDOW.y0, WINDOW.y1, z - .03, z + .03, 'fblr'); } S.box(-11.1, -11.04, WINDOW.y0, WINDOW.y0 + .06, WINDOW.z0, WINDOW.z1, 'lrt'); S.box(-11.1, -11.04, WINDOW.y1 - .06, WINDOW.y1, WINDOW.z0, WINDOW.z1, 'lru');
  for (const [x, w, c] of [[XL + .42, .75, 0xe4dccd], [X1 - .36, .65, 0xe4dccd], [X0 + .38, .7, 0xd2b9a0], [XP - .42, .65, 0xd2b9a0], [XP + .36, .55, 0xaeb9a6], [XL - T - .36, .55, 0xaeb9a6]]) { yield; S.at(x, 0, ZG - .2, 0, 1, () => H.curtain(S, w, 2.9, c, Math.round(w / .1))); }
  yield;
  /* ---------- kitchen ---------- */
  const kx0 = XL + .02, kx1 = -16.2, kd = ZB + .62, tall = kx0 + 1.84;
  H.wood(S, 0x8a6444); cell(.4, () => { S.box(kx0, tall, .08, 2.42, ZB, kd, 'flrt'); S.box(tall, kx1, .08, .87, ZB, kd - .02, 'fr'); S.box(tall, kx1, 1.95, 2.42, ZB, ZB + .36, 'fru'); });
  S.set(0x241f1b, .8); cell(1, () => S.box(kx0, kx1, 0, .08, ZB, kd - .07, 'fr')); S.set(0x2a241f, .7); for (let i = 1; i < 3; i++) S.box(kx0 + i * .613 - .004, kx0 + i * .613 + .004, .09, 2.41, kd, kd + .0015, 'f'); for (let x = tall + .62; x < kx1 - .1; x += .62) { S.box(x - .004, x + .004, .09, .86, kd - .02, kd - .0185, 'f'); S.box(x - .004, x + .004, 1.96, 2.41, ZB + .36, ZB + .3615, 'f'); } S.box(tall, kx1, .8, .815, kd - .02, kd - .018, 'f');
  yield;
  H.stone(S, 0xe2dbd0); cell(.35, () => { S.box(tall, kx1 + .02, .87, .9, ZB, kd, 'frt'); S.front(tall, kx1, .9, 1.95, ZB + .012); }); S.set(0x171615, .12, .3); S.box(kx0 + .66, kx0 + 1.2, .95, 1.5, kd, kd + .012, 'flrtu'); S.box(kx0 + .66, kx0 + 1.2, 1.55, 1.92, kd, kd + .012, 'flrtu'); H.metal(S, 0x9b8c78); for (const y of [1.45, 1.87]) S.bar([[kx0 + .7, y, kd + .035], [kx0 + 1.16, y, kd + .035]], .008, 6); S.bar([[kx0 + .06, .9, kd + .03], [kx0 + .06, 1.6, kd + .03]], .009, 6); S.bar([[tall - .06, .9, kd + .03], [tall - .06, 1.6, kd + .03]], .009, 6);
  glow(3); cell(.9, () => S.flat(tall + .05, kx1 - .05, ZB + .28, ZB + .31, 1.948, -1)); for (let x = tall + .4; x < kx1; x += .75) point([x, 1.92, ZB + .28], .17, [0, -.9, -.2], 1);
  // sink, tap, things on the worktop
  S.set(0x6d675f, .3, .8, 0, FIN.METAL); S.flat(-18.55, -17.95, ZB + .14, ZB + .5, .902, 1); H.metal(S, 0xa88f6e); S.bar([[-18.25, .9, ZB + .09], [-18.25, 1.18, ZB + .09], [-18.25, 1.25, ZB + .14], [-18.25, 1.25, ZB + .24], [-18.25, 1.19, ZB + .27]], .012, 8);
  S.at(-17.1, .9, ZB + .24, .1, 1, () => H.jar(S, .07, .24, 0x8a5a3c)); S.at(-16.85, .9, ZB + .3, 0, 1, () => H.jar(S, .05, .16, 0xd8cdb8)); S.at(-19.85, .9, ZB + .22, 0, 1, () => { H.wood(S, H.OAK); S.at(0, 0, -.1, 0, 1, () => S.soft(.3, .4, .025, .01, 1, (x, y, z) => [x, y, z - (.4 - y) * -.18])); }); S.at(-19.5, .9, ZB + .2, 0, 1, () => H.jar(S, .06, .2, 0x3d4a44));
  yield;
  S.at(ISLE.x, 0, ISLE.z, 0, 1, () => { const w = ISLE.w, d = ISLE.d; H.wood(S, 0x7c5a3f); cell(.4, () => S.box(-w / 2 + .04, w / 2 - .04, .06, .88, -d / 2 + .03, d / 2 - .28, 'fblr')); S.set(0x241f1b, .8); S.box(-w / 2 + .08, w / 2 - .08, 0, .06, -d / 2 + .08, d / 2 - .33, 'fblr'); S.set(0x54605a, .14, 0, 0, FIN.MARBLE); cell(.35, () => { S.at(0, .88, 0, 0, 1, () => S.soft(w, .04, d, .012, 1)); S.flat(-w / 2, w / 2, -d / 2, d / 2, .8805, -1); S.box(-w / 2, -w / 2 + .04, 0, .88, -d / 2, d / 2, 'fblr'); S.box(w / 2 - .04, w / 2, 0, .88, -d / 2, d / 2, 'fblr'); });
    S.set(0x0f0f10, .06, .1); S.flat(-.95, -.3, -.3, .14, .9215, 1); S.at(.75, .92, -.05, 0, 1, () => H.fruit(S, rnd)); S.at(.2, .92, .1, .5, 1, () => books(S, 2)); });
  for (const k of [-1, 0, 1]) { yield; S.at(ISLE.x + k * .78, 0, ISLE.z + .68, k * .3, 1, () => H.stool(S)); S.at(ISLE.x + k * .85, 1.82, ISLE.z, 0, 1, () => H.pendant(S, TOP - .1 - 1.82, 0x9a5b3c)); point([ISLE.x + k * .85, 1.84, ISLE.z], .55, [0, -1, 0], .8); point([ISLE.x + k * .85, 1.9, ISLE.z], .07); }
  /* ---------- table ---------- */
  yield;
  S.at(DINE.x, 0, DINE.z, Math.PI / 2, 1, () => { H.table(S, 2.4, 1, 0x7a573c); S.at(0, .74, 0, 0, 1, () => { H.cloth(S, 0xcdbfa6); S.box(-.7, .7, 0, .003, -.17, .17, 'fblrt'); S.at(.1, .003, 0, 0, 1, () => H.jar(S, .09, .26, 0xc7b79c)); S.at(-.34, .003, .02, 0, 1, () => H.bowl(S, .15, .07, 0x6b7a66)); for (const k of [-1, 0, 1]) for (const e of [-1, 1]) { S.at(k * .74, 0, e * .33, 0, 1, () => H.plate(S)); S.at(k * .74 + .17, 0, e * .22, 0, 1, () => H.glassware(S)); } }); });
  for (const k of [-1, 0, 1]) for (const e of [-1, 1]) { yield; S.at(DINE.x + e * .74, 0, DINE.z + k * .74, -e * Math.PI / 2 + (k && rnd() - .5) * .16, 1, () => H.chair(S, k ? H.SAND : H.CLAY)); }
  for (const k of [-.6, .6]) { S.at(DINE.x, 1.72, DINE.z + k, 0, 1, () => H.pendant(S, TOP - 1.72)); point([DINE.x, 1.74, DINE.z + k], .6, [0, -1, 0], .8); point([DINE.x, 1.8, DINE.z + k], .09); }
  yield;
  /* ---------- lounge ---------- */
  S.set(0xc2ab8b, 1, 0, 0, FIN.RUG); cell(.3, () => S.box(-21.5, -17, .002, .016, -34.1, -30.8, 'fblrt'));
  S.at(SOFA.x, .0, SOFA.z, 0, 1, () => { H.sofa(S, 3.1, 1, 3, 0xcfc2ae); S.at(-1.18, .45, .03, .3, 1, () => H.cushion(S, H.CLAY)); S.at(1.2, .45, .02, -.3, 1, () => H.cushion(S, 0x5d6a58)); S.at(.82, .45, -.02, -.1, .9, () => H.cushion(S, 0xe3d3b4)); });
  S.at(CHAIR.x, .015, CHAIR.z, CHAIR.yaw, 1, () => H.armchair(S, H.CLAY)); yield;
  S.at(SOFA.x - .2, .016, -32.3, 0, 1, () => { S.at(-.18, 0, 0, 0, 1, () => H.roundTable(S, .44, .34, () => H.wood(S, H.WALNUT))); S.at(.42, 0, .12, 0, 1, () => H.roundTable(S, .28, .27, () => H.stone(S, 0xd5cabb))); S.at(-.28, .34, .05, .4, 1, () => books(S, 1)); S.at(-.02, .34, -.14, 0, 1, () => H.bowl(S, .11, .055, 0x8a9a86)); S.at(.42, .27, .12, 0, 1, () => H.glassware(S)); });
  S.at(-21.75, 0, -30.35, 0, 1, () => H.floorLamp(S)); point([-21.75, 1.48, -30.35], .32); yield;
  S.at(-11.75, 0, -30.4, 0, 1, () => H.broadleaf(S, 2.0, 11, rnd)); yield;
  // the wall of shelves, with a desk-high cupboard below
  { const z0 = -34.6, z1 = -30.1, d = .34, x = XL; H.wood(S, 0x8a6444); cell(.45, () => { S.box(x, x + d + .03, .06, .62, z0, z1, 'fbrt'); for (let i = 0; i <= 4; i++) { const z = z0 + (z1 - z0) * i / 4; S.box(x, x + d, .62, 2.6, z - .014, z + .014, 'fbr'); } for (const y of [1.06, 1.5, 1.94, 2.38, 2.6]) S.box(x, x + d, y - .014, y + .014, z0, z1, 'fbrtu'); }); S.set(0x5b4331, .7); cell(.5, () => S.side(x + .006, .62, 2.6, z0, z1, 1)); S.set(0x2a241f, .7); for (let i = 1; i < 4; i++) { const z = z0 + (z1 - z0) * i / 4; S.box(x + d + .03, x + d + .0315, .08, .6, z - .004, z + .004, 'r'); }
    glow(2.4); cell(1, () => { for (const y of [1.06, 1.5, 1.94, 2.38]) S.box(x + .012, x + .02, y - .03, y - .016, z0 + .02, z1 - .02, 'ru'); }); for (const y of [1.02, 1.46, 1.9, 2.34]) for (let i = 0; i < 4; i++) point([x + .06, y, z0 + (z1 - z0) * (i + .5) / 4], .05, [.5, -.85, 0], 1, .03);
    // sixteen compartments, no two alike: books in most, and between them what these people brought home
    const put = (x, yaw, fn) => S.at(x, 0, 0, yaw, 1, fn), pot = (x, n, c) => put(x, 0, () => A.POTS[n](S, c)), kept = (x, yaw, what) => put(x, yaw, () => A.KEPT[what](S)), row = (x, w, h) => put(x, 0, () => H.bookRow(S, w, h, rnd)), pile = (x, n) => put(x, .25, () => books(S, n)), pic = (x, w, h, d, f) => S.at(x, .02, -.05, 0, 1, () => A.picture(S, w, h, d, f));
    const SHELF = [
      () => { row(-.1, .74, .3); pot(.4, 2, 0xa9583a); }, () => { kept(-.3, .3, 'records'); kept(.25, -.3, 'camera'); }, () => { row(-.22, .5, .29); kept(.28, .2, 'globe'); }, () => { pot(0, 0, 0xbfa98a); pot(.24, 1, 0x3f5a5c); },
      () => { pic(-.2, .26, .34, 'family', 0xe9e2d4); kept(.25, -.4, 'camel'); }, () => { row(.12, .68, .31); pile(-.36, 2); }, () => { kept(-.3, .2, 'shell'); pile(.1, 1); S.at(.1, .09, 0, 0, 1, () => A.KEPT.stones(S)); }, () => { row(-.05, .86, .3); },
      () => { row(.05, .8, .28); }, () => { pot(-.3, 3, 0x56635a); pic(.16, .4, .28, 'night', 0x24211f); }, () => { row(-.26, .44, .3); pot(.2, 4, 0xd9cdb6); pot(.38, 5, 0x8c4a3a); }, () => { kept(-.2, 0, 'clock'); pile(.25, 3); },
      () => { kept(-.28, -.15, 'oud'); row(.2, .5, .27); }, () => { row(0, .9, .31); }, () => { put(-.15, 0, () => H.bowl(S, .15, .07, 0x54493f)); pot(.28, 2, 0x8f9c8c); }, () => { row(-.2, .55, .3); pic(.3, .22, .28, 'palm'); },
    ];
    for (let i = 0; i < 4; i++) for (const [j, y] of [.62, 1.074, 1.514, 1.954].entries()) { yield; S.at(x + .17, y, z0 + (z1 - z0) * (i + .5) / 4, Math.PI / 2, 1, SHELF[i * 4 + j]); } }
  yield;
  for (const [x, z] of [[-20.6, -31.4], [-18.2, -31.4], [-15.5, -31.6], [-15.5, -33.6], [-15.5, -36.3], [-13.1, -31.2], [-20.6, -33.6]]) down(x, z, .3);
  /* ---------- bedroom ---------- */
  S.set(0xb8a58c, 1, 0, 0, FIN.RUG); cell(.3, () => S.box(-29.5, -26.9, .002, .014, -33.6, -30.9, 'fblrt'));
  S.at(-28.85, .0, -33.5, 0, 1, () => H.bed(S, 1.7, 0xe3d9c9, 0x9a5b42)); yield;
  for (const x of [-30.03, -27.68]) { S.at(x, 0, -34.33, 0, 1, () => { H.wood(S, H.WALNUT); S.at(0, .2, 0, 0, 1, () => S.soft(.42, .26, .4, .012, 1, null, 'xXYzZ')); S.flat(-.2, .2, -.19, .19, .2, -1); S.at(0, .46, 0, 0, 1, () => H.tableLamp(S)); }); point([x, .76, -34.33], .2); }
  H.wood(S, 0x9b7552); cell(.5, () => S.box(X0, X0 + .58, .04, 2.55, -32.45, -29.98, 'fbrt')); S.set(0x2a241f, .7); for (const z of [-31.83, -31.2, -30.6]) S.box(X0 + .58, X0 + .5815, .05, 2.54, z - .004, z + .004, 'r'); S.at(-28.85, 1.5, CZ1 + T / 2, 0, 1, () => A.picture(S, 1.3, .8, 'arches')); down(-28.2, -31, .22);
  yield;
  /* ---------- child's room ---------- */
  S.set(0xd3b48a, 1, 0, 0, FIN.RUG); cell(.25, () => S.at(-24.0, .002, -32.6, 0, 1, () => S.turn([[.85, 0], [.85, .012], [.5, .013], [0, .013]], 40)));
  S.at(-25.55, 0, -31.5, Math.PI, 1, () => H.bed(S, .92, 0xdfe3d6, 0xd09a3f, 2)); yield;
  S.at(-22.74, 0, -31.6, -Math.PI / 2, 1, () => { H.wood(S, H.OAK); S.at(0, .71, 0, 0, 1, () => S.soft(1.5, .03, .58, .01, 1)); S.flat(-.74, .74, -.28, .28, .7105, -1); legs4(S, 1.36, .46, .71); S.at(-.5, .74, .0, .2, 1, () => books(S, 0)); S.at(.5, .74, -.12, 0, 1, () => H.tableLamp(S)); H.paint(S, 0xf2eee4); S.at(0, .741, .06, .12, 1, () => S.flat(-.15, .15, -.1, .1, 0, 1)); }); point([-22.86, 1.04, -31.1], .16); S.at(-23.35, 0, -31.6, Math.PI / 2, 1, () => H.chair(S, 0xd09a3f));
  S.at(XL - T - .17, 0, -33.55, -Math.PI / 2, 1, () => { H.wood(S, H.OAK); cell(.5, () => { for (const y of [.02, .4, .78, 1.16]) S.box(-.75, .75, y, y + .025, -.16, .16, 'fblrtu'); for (const x of [-.75, 0, .73]) S.box(x, x + .022, 0, 1.18, -.16, .16, 'flr'); }); S.at(-.4, .425, 0, 0, 1, () => H.bookRow(S, .6, .24, rnd)); S.at(.36, .805, 0, 0, 1, () => H.bookRow(S, .55, .25, rnd)); [[-.55, 1.185, 0xd0573a], [-.4, 1.185, 0x3d6f86], [-.47, 1.285, 0xd9a93a], [.5, .045, 0x6d8f5a], [.35, .045, 0xd0573a]].forEach(([x, y, c], i) => { S.set(c, .6); S.at(x, y, .02, i * .7, 1, () => S.soft(.1, .1, .1, .008, 1)); }); });
  S.at(-24.0, 1.3, CZ1 + T / 2, 0, 1, () => A.picture(S, .6, .8, 'grid', 0x24211f)); down(-24.1, -32.2, .24);
  yield;
  /* ---------- corridor and bath ---------- */
  for (const x of [-28.6, -25.2]) down(x, (CZ0 + CZ1) / 2, .3); S.at(-26, 1.25, CZ0 + T / 2, 0, 1, () => A.picture(S, .9, .7, 'sea', 0xe9e2d4));
  S.at(-29.83, 0, -37.38, 0, 1, () => { S.set(0xe8e3da, .2); S.soft(.78, .58, 1.7, .09, 4, null, 'xXzZ'); S.grid(30, 8, (u, v) => { const a = -u * 6.28318, e = [[.39, .86, .56], [.35, .81, .585], [.33, .79, .575], [.31, .76, .45], [.29, .74, .3], [.26, .7, .2], [.2, .6, .17], [.1, .3, .16], [0, 0, .16]][v * 8 | 0], q = .32, c = Math.cos(a), s = Math.sin(a), r = (x, p) => Math.sign(x) * Math.abs(x) ** p; return [[r(c, .45) * e[0], e[2], r(s, .32) * e[1]], v > .2 && v < .7 ? [-c, .4, -s] : [0, 1, 0]]; void q; }); H.metal(S, 0xa88f6e); S.bar([[-.34, .58, .0], [-.34, .8, 0], [-.2, .84, 0], [-.14, .8, 0]], .012, 7); });
  S.at(-27.1, 0, ZB + .26, 0, 1, () => { H.wood(S, 0x8a6444); cell(.4, () => S.box(-.75, .75, .32, .78, -.26, .24, 'flru')); H.stone(S, 0xe2dbd0); S.at(0, .78, 0, 0, 1, () => S.soft(1.52, .05, .52, .01, 1)); S.at(0, .83, .02, 0, 1, () => { S.set(0xefebe2, .2); S.turn([[.12, 0], [.19, .03], [.21, .11], [.2, .112], [.17, .04], [.05, .02], [0, .02]], 30); }); H.metal(S, 0xa88f6e); S.bar([[0, .83, -.2], [0, 1.06, -.2], [0, 1.09, -.17], [0, 1.08, -.06]], .011, 7); S.at(.5, .83, 0, 0, 1, () => H.jar(S, .05, .16, 0x8a5a3c)); }); glow(3); cell(.6, () => S.box(-27.75, -26.45, 2.06, 2.09, ZB, ZB + .05, 'fu')); for (const x of [-27.5, -27.1, -26.7]) point([x, 2.05, ZB + .1], .15, [0, -.6, .8], 1);
  S.at(-28.75, 0, ZB + .33, 0, 1, () => { S.set(0xe8e3da, .2); S.soft(.36, .4, .54, .1, 4); S.at(0, .4, 0, 0, 1, () => S.soft(.37, .03, .52, .012, 2)); }); S.set(0xb7a793, .9, 0, 0, FIN.CLOTH); S.box(-28.6, -27.6, .004, .016, -37.5, -36.9, 'fblrt'); down(-28.3, -37.3, .36); down(-29.7, -37.3, .25);
  yield;
  /* ---------- entry ---------- */
  H.wood(S, 0x8a6444); cell(.45, () => S.box(EX, EX + .6, .04, 2.7, -42.9, -39.9, 'fbrt')); S.set(0x2a241f, .7); for (let z = -42.3; z < -40; z += .6) S.box(EX + .6, EX + .6015, .05, 2.69, z - .004, z + .004, 'r');
  S.at(-11.5, 0, -39.75, -Math.PI / 2, 1, () => { H.wood(S, H.WALNUT); S.at(0, .40, 0, 0, 1, () => S.soft(1.5, .05, .4, .015, 1)); S.flat(-.74, .74, -.19, .19, .4, -1); for (const e of [-1, 1]) S.box(e * .6 - .02, e * .6 + .02, 0, .4, -.17, .17, 'fblr'); S.at(.35, .45, 0, .2, .9, () => H.cushion(S, 0x5d6a58)); H.wood(S, H.WALNUT); S.box(-.75, .75, 1.62, 1.72, -.215, -.19, 'flrtu'); H.metal(S); for (let i = -3; i <= 3; i++) S.bar([[i * .2, 1.67, -.19], [i * .2, 1.66, -.12], [i * .2, 1.7, -.1]], .008, 6); });
  for (const [k, c] of [[-.4, 0x5c4636], [0, 0xb9a27f]]) { S.at(-11.5 + .1, .72, -39.75 + k, 0, 1, () => { H.cloth(S, c); S.sheet(16, 10, (u, v) => { const a = (u - .5) * 3.1, w = .09 + .06 * (1 - v) + .02 * Math.sin(u * 30) * (1 - v); return [-Math.cos(a) * w * .8, v * .95, Math.sin(a) * (w + .05 * (1 - Math.abs(v - .75)))]; }, true); }); }
  S.at(-13.1, 1.15, ZE, 0, 1, () => A.picture(S, 1.5, 1.05, 'weave')); spot([-13.1, 2.85, -42.5], [-13.1, 1.6, ZE], .6, 7); S.set(0x8f7a63, 1, 0, 0, FIN.RUG); cell(.3, () => S.box(-13.4, -11.5, .006, .018, -42.5, -41.1, 'fblrt')); for (const z of [-42.3, -40.3]) spot([-12.8, TOP - .23, z], [-12.8, 0, z], .34, 5);
  yield; S.at(-14.55, 0, -39.25, 0, 1, () => branches(S, 2.1, rnd));
  return { S, lights };
}
function legs4(S, w, d, h) { for (const a of [-1, 1]) for (const b of [-1, 1]) S.bar([[a * w / 2, 0, b * d / 2], [a * w / 2, h, b * d / 2]], .016, 7); }
