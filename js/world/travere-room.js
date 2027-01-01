// Travère inside: plan, finishes, furniture, goods and lamps. Pure geometry, no drawing, so that tools/bake-room.mjs
// can build exactly the same room to work out its light. After any change here run that tool again.
// Bay-local x and z in metres, y from the deck.
import { Fine, FIN } from './interior-kit.js';
import { MAISONS, ZP, ZB, TRAVERE as T } from './luxury-stores.js';
import * as GOODS from './travere-goods.js';

const { HIDES, GOLD, BRONZE, INK, CREAM } = GOODS, TAU = Math.PI * 2;
export const SHOP = MAISONS.find(q => q.name === 'TRAVÈRE');
export const X0 = SHOP.a + .35, X1 = SHOP.b - .35, Z1 = -44.15, Z0 = -65.6, TOP = 13.3;
export const G = { y: 5.2, t: .36, z: -55.5 };                                        // gallery: floor, thickness, front edge
export const STAIR = { x0: 42.4, x1: 31.8, z0: -55.5, z1: -53.3, land: 29.6, n: 32 };  // rises towards -x, to a landing flush with the gallery
export const LIFT = { x0: 56, x1: 58, z0: -55.5, z1: -53.4, h: 2.5 };
export const DOOR = { x: T.door, w: 2.4, h: 3.1, z: ZB + .12 }, SLOT = { x: T.slot, w: T.win.w, y0: T.win.y0, y1: 12 };
/** Openings to the street, seen from indoors: x is the middle, y the foot. */
export const OPENINGS = [{ x: SLOT.x, y: SLOT.y0, w: SLOT.w * 2, h: SLOT.y1 - SLOT.y0, z: ZP - .03 }, { x: DOOR.x, y: 0, w: DOOR.w * 2, h: DOOR.h, z: DOOR.z }];

const TABLES = []; for (const x of [22.6, 27.2, 39.6]) for (const z of [-47.6, -51]) TABLES.push([x, z]);
const PLINTHS = [[44.6, -46.4, .5], [46.1, -46.4, .5], [57.6, -46.6, -.5], [59.3, -47.2, -.5], [24.4, -57.6, .2, G.y], [26.2, -57.9, 0, G.y]];      // dresses on stands: x, z, turned, floor
/** What stands in the window: x, z, radius, height of each drum; and the round table of bags inside the door. */
const SHOW = [[SLOT.x, -45.55, 1.75, .5], [SLOT.x - 2.75, -45.1, .72, .9], [SLOT.x + 2.75, -45.1, .72, .55], [SLOT.x - 4.2, -44.75, .42, 1.15], [SLOT.x + 4.2, -44.75, .42, 1.15]];
export const RING = { x: 47.3, z: -51.5, r: 1.65 };
const VASES = [[42, -45, 0], [X1 - .9, -52.4, 0], [X0 + .9, -45.1, 0], [X1 - .9, -64.6, G.y]];
const RAILS = [[31.6, -59.2, 0, G.y], [44.8, -58.4, 0, G.y]];                         // clothes rails: x, z, turned, floor
const MIRRORS = [[43.6, -51.2, .5, 0], [22.2, -58.6, .9, G.y]];
/** What the walker bumps into, besides walls: { x0, x1, y0, y1, z0, z1 }. */
const at = (x, z, w, d, h, y = 0) => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 });
export const BLOCKS = [
  ...TABLES.map(([x, z]) => at(x, z, 2.2, .95, .9)), at(47.2, -60.65, 6, .9, 1.05), at(34.7, -49.7, 3, 1, .44),
  at(54.9, -61.3, 3, 1, .8, G.y), at(50.7, -60.9, 1, 1, .8, G.y), at(50.7, -59.4, 1, 1, .8, G.y), at(54.4, -59.1, 1.3, 1.3, .38, G.y), at(38.5, -60.05, 4, 1.1, 1.3, G.y), at(51.2, -56.4, 1.6, 1.6, 2, 0), at(57.2, -61.4, 1, 1, .8), at(59.6, -61.4, 1, 1, .8), at(58.4, -61.2, .7, .7, .5),
  ...SHOW.map(([x, z, r, h]) => at(x, z, r * 2, r * 2, h + 1.8)), at(RING.x, RING.z, RING.r * 1.9, RING.r * 1.9, 1.5),
  ...PLINTHS.map(([x, z, , y = 0]) => at(x, z, .9, .9, 1.8, y)), ...VASES.map(([x, z, y]) => at(x, z, .5, .5, 2.4, y)), ...RAILS.map(([x, z, , y]) => at(x, z, 2.3, .5, 1.7, y)), ...MIRRORS.map(([x, z, , y]) => at(x, z, .8, .5, 2, y)),
];
/** Fitting rooms under the gallery's left end: three cabins, open to the front. */
export const CABIN = { x0: X0, w: 2.6, n: 3, z: -62.6, h: 2.7 };
const rail = (x0, x1) => ({ x0, x1, y0: G.y, y1: G.y + 1.1, z0: G.z - .03, z1: G.z + .03 });
export const PARAPET = [rail(X0, STAIR.land), rail(STAIR.x1, LIFT.x0), rail(LIFT.x1, X1)];
export function steps() { const a = [], run = (STAIR.x0 - STAIR.x1) / STAIR.n, rise = G.y / STAIR.n; for (let i = 0; i < STAIR.n; i++) a.push([STAIR.x0 - (i + 1) * run, STAIR.x0 - i * run, (i + 1) * rise]); return a; }

const LIME = 0xc8beae, TRAV = 0xd3c7b2, PLASTER = 0xe6ded1, WALNUT = 0x5f4532, WARM = 0xffd9a8, WOOL = 0xddd2c0;

/** Returns { S: the surfaces, lights: lamps for the bake }. */
export function buildRoom() { const g = parts(); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** The same in small steps, so that the page can make the room while the visitor walks up to it. */
export function* parts() {
  const S = new Fine(), lights = []; let seed = 20260; const rnd = () => { seed = seed * 1103515245 + 12345 & 0x7fffffff; return seed / 0x7fffffff; }, cell = (c, f) => { const o = S.cell; S.cell = c; f(); S.cell = o; };
  const paint = (c = PLASTER) => S.set(c, .92), slab = (r = .16) => S.set(LIME, r, 0, 0, FIN.SLAB), trav = () => S.set(TRAV, .62, 0, 0, FIN.TRAVERTINE), wood = (c = WALNUT) => S.set(c, .42, 0, 0, FIN.WALNUT), bronze = () => S.set(BRONZE, .3, 1, 0, FIN.METAL), gold = () => S.set(GOLD, .22, 1, 0, FIN.METAL), glow = (k = 2.6) => S.set(WARM, .5, 0, k);
  const C = [1, .91, .78], spot = (p, to, e, k = 14) => { const d = [to[0] - p[0], to[1] - p[1], to[2] - p[2]], l = Math.hypot(...d); lights.push({ p, n: d.map(w => w / l), e: e * l * l, k, c: C, r: .05 }); };      // e: light at the target
  const point = (p, e, n = null, k = 1, r = .06) => lights.push({ p, n, e, k, c: C, r });                                       // e: light one metre away

  /* ---------- floor, walls, ceiling ---------- */
  yield;
  cell(.5, () => { slab(); S.flat(X0, X1, Z0, -43.9, .012, 1); });
  yield;
  for (const z of [Z1 - .5, -53.05]) { gold(); cell(1.2, () => S.flat(X0 + .5, X1 - .5, z - .012, z + .012, .0145, 1)); }            // brass let into the floor
  // ceiling: a raised field behind a lit cove, and beams across
  const cx = 1.5, cz0 = -54.2, cz1 = Z1 - 1.3, lid = TOP, field = TOP - .0; paint();
  yield;
  cell(.9, () => { S.flat(X0, X1, Z0, Z1, field, -1); });
  yield;
  cell(.5, () => { for (const [a, b, c, d] of [[X0, X1, Z1 - 1.3, Z1], [X0, X1, Z0, cz0], [X0, X0 + cx, cz0, cz1], [X1 - cx, X1, cz0, cz1]]) S.box(a, b, lid - .55, lid - .35, c, d, 'fblrtu'); });
  yield;
  for (let x = X0 + cx + 3.35; x < X1 - cx - 1; x += 4.03) cell(.9, () => S.box(x - .16, x + .16, lid - .5, lid, cz0, cz1, 'lru'));
  glow(2.0); cell(1.5, () => { S.flat(X0 + 1, X1 - 1, cz1 + .06, cz1 + .16, lid - .345, 1); S.flat(X0 + 1, X1 - 1, cz0 - .16, cz0 - .06, lid - .345, 1); });
  yield;
  for (let x = X0 + 1.5; x < X1 - 1; x += 1.9) for (const z of [cz1 + .1, cz0 - .1]) point([x, lid - .32, z], .13, [0, .5, z < -50 ? .86 : -.86], 1);
  // side walls: travertine below, plaster above; a woven hanging on the left and walnut fins on the right
  yield;
  cell(.6, () => { trav(); S.side(X0, 0, 5.2, Z0, Z1, 1); S.side(X1, 0, 5.2, Z0, Z1, -1); paint(0xe2d8c8); S.side(X0, 5.2, TOP, Z0, Z1, 1); S.side(X1, 5.2, TOP, Z0, Z1, -1); });
  yield;
  cell(1.2, () => { wood(); for (let z = -54.2; z < Z1 - .4; z += .46) S.box(X1 - .2, X1, .1, 11.6, z - .05, z + .05, 'fbltu'); });
  [[-52.2, 0x7b3f22], [-49.3, 0xc79a6a], [-46.4, 0x40352b]].forEach(([z, c], j) => { S.set(c, .95, 0, 0, FIN.CLOTH); S.sheet(20, 24, (u, v) => { const w = (.5 - u) * 2.3; return [X0 + .09 + .03 * Math.sin(u * 30 + j) * (1.2 - v) + .05 * Math.sin(v * 7 + j), 3.2 + v * 7.6, z + w]; }); bronze(); S.bar([[X0 + .09, 10.84, z - 1.25], [X0 + .09, 10.84, z + 1.25]], .022, 8); });
  yield;
  for (const z of [-52.2, -49.3, -46.4]) spot([X0 + 3.2, lid - .7, z], [X0, 7, z], .5, 9);
  // back wall: walnut round lit niches on both floors, a dark stone panel for the name behind the counter
  const niches = []; for (const [a, b, n] of [[28.4, 42.6, 6], [52, 61, 4]]) for (let i = 0; i < n; i++) { const c = a + (b - a) * (i + .5) / n; niches.push([c - .8, c + .8, .9, 3.1, i], [c - .8, c + .8, G.y + .9, G.y + 3.3, i]); }
  wood(); cell(.6, () => { S.wall(X0, X1, 0, G.y - G.t, Z0, niches.filter(q => q[2] < 4)); S.wall(X0, X1, G.y, G.y + 4, Z0, niches.filter(q => q[2] > 4)); }); paint(0xe2d8c8); cell(.5, () => S.wall(X0, X1, G.y + 4, TOP, Z0));
  gold(); cell(1.5, () => S.box(X0, X1, G.y + 3.98, G.y + 4.03, Z0, Z0 + .02, 'ftu'));
  yield;
  for (const [a, b, c, d, i] of niches) {
    const up = c > 4, z = Z0 - .5, shelves = up ? [c + .82, c + 1.62] : [(c + d) / 2 + .02]; cell(.27, () => { S.set(0xe4d8c4, .8); S.reveal(a, b, c, d, Z0, z); S.set(0xd9c9ae, .7, 0, 0, FIN.TRAVERTINE); S.front(a, b, c, d, z); }); bronze(); cell(.3, () => { for (const [p, q, r, s] of [[a - .03, a, c - .03, d + .03], [b, b + .03, c - .03, d + .03], [a, b, c - .03, c], [a, b, d, d + .03]]) S.box(p, q, r, s, Z0, Z0 + .025, 'flrtu'); });
    S.set(WALNUT, .4, 0, 0, FIN.WALNUT); for (const q of shelves) cell(.2, () => S.box(a, b, q - .03, q, z, Z0 - .04, 'ftu')); glow(3); cell(.5, () => { for (const q of [d + .03, ...shelves]) S.flat(a + .08, b - .08, Z0 - .12, Z0 - .075, q - .034, -1); });
    for (const y of [d - .03, ...shelves.map(q => q - .06)]) for (const t of [.2, .5, .8]) point([a + (b - a) * t, y, Z0 - .1], up ? .10 : .16, [0, -.8, -.6], 1, .03);
    yield;
    for (const y of [c, ...shelves]) { const row = y === c ? 0 : 1 + shelves.indexOf(y), k = i * (up ? 3 : 2) + row + (a > 50 ? 5 : 0); S.at((a + b) / 2, y, Z0 - .26, 0, 1, () => cell(.3, () => {
      if (!up) { const n = 2; for (let j = 0; j < n; j++) S.at((j - (n - 1) / 2) * (n === 3 ? .5 : .7), 0, 0, (rnd() - .5) * .3, n === 3 ? .95 : 1.12, () => GOODS.bag(S, (k + j * 2) % 5, HIDES[(k * 3 + j) % 8])); }
      else if (k % 4 === 0) for (const x of [-.45, .1, .55]) S.at(x, 0, 0, .35 - rnd() * .7, 1, () => GOODS.hat(S, [0xcdb892, 0x3a2b22, 0x8d5f38][(k + Math.round(x * 2) + 3) % 3]));
      else if (k % 4 === 2) for (let j = 0; j < 7; j++) S.at(-.6 + j * .2, 0, (j % 2) * .1 - .03, 0, 1.25, () => GOODS.scent(S, k + j));
      else for (let j = 0; j < 3; j++) S.at(-.5 + j * .5, .0, .02, .12, 1, () => GOODS.shoes(S, HIDES[(k + j * 3) % 8], [.085, .02, .06, .02][(j + k) % 4])); })); }
  }
  S.set(0x2b221c, .28, 0, 0, FIN.MARBLE); cell(.4, () => S.box(43.3, 51.1, .9, 4.1, Z0, Z0 + .05, 'flrtu')); gold(); cell(1, () => { for (const y of [.86, 4.1]) S.box(43.3, 51.1, y, y + .03, Z0, Z0 + .07, 'flrtu'); });
  // street wall: plaster, with the door and the slot; travertine cheeks, a walnut lining at the door
  const back = (a, b, c, d) => S.quad([b, c, Z1], [a, c, Z1], [a, d, Z1], [b, d, Z1], [0, 0, -1]), cheeks = f => { const n = 16, h = i => SLOT.y0 + (T.win.top - SLOT.y0) * i / n, w = y => T.half(T.win, y); for (const e of [-1, 1]) for (let i = 0; i < n; i++) f(SLOT.x + e * w(h(i)), SLOT.x + e * w(h(i + 1)), h(i), h(i + 1), e); }, dx0 = DOOR.x - DOOR.w, dx1 = DOOR.x + DOOR.w, s0 = SLOT.x - SLOT.w, s1 = SLOT.x + SLOT.w;
  yield;
  cell(.6, () => { trav(); back(X0, s0, 0, TOP); back(s0, s1, 0, SLOT.y0); back(s0, s1, T.win.top, TOP); back(s1, dx0, 0, TOP); cheeks((xa, xb, ya, yb, e) => { const q = SLOT.x + e * SLOT.w, n = [0, 0, -1]; e < 0 ? S.quad([xa, ya, Z1], [q, ya, Z1], [q, yb, Z1], [xb, yb, Z1], n) : S.quad([q, ya, Z1], [xa, ya, Z1], [xb, yb, Z1], [q, yb, Z1], n); }); back(dx0, dx1, DOOR.h, TOP); back(dx1, X1, 0, TOP); });
  yield;
  cell(.35, () => { S.set(0x1d6b4d, .2, .1); S.flat(s0, s1, Z1, ZP, SLOT.y0, 1); cheeks((xa, xb, ya, yb, e) => e < 0 ? S.quad([xa, ya, ZP], [xa, ya, Z1], [xb, yb, Z1], [xb, yb, ZP]) : S.quad([xa, ya, Z1], [xa, ya, ZP], [xb, yb, ZP], [xb, yb, Z1])); S.set(0x4a3524, .4, 0, 0, FIN.WALNUT); S.reveal(dx0, dx1, 0, DOOR.h, DOOR.z + .1, Z1, false); });
  wood(0x5b3a24); cell(.5, () => { for (const [a, b, c, d] of [[dx0 - .22, dx0, 0, DOOR.h + .22], [dx1, dx1 + .22, 0, DOOR.h + .22], [dx0, dx1, DOOR.h, DOOR.h + .22]]) S.box(a, b, c, d, Z1 - .08, Z1, 'blrtu'); });
  // skirting
  bronze(); cell(1.2, () => { S.box(X0, X0 + .015, 0, .1, Z0, Z1, 'rt'); S.box(X0, s0 - .2, 0, .1, Z1 - .015, Z1, 'bt'); S.box(s1 + .2, dx0 - .22, 0, .1, Z1 - .015, Z1, 'bt'); S.box(dx1 + .22, X1, 0, .1, Z1 - .015, Z1, 'bt'); S.box(X0 + CABIN.n * CABIN.w, X1, 0, .1, Z0, Z0 + .015, 'ft'); S.box(X0, X1, G.y, G.y + .1, Z0, Z0 + .015, 'ft'); });

  /* ---------- gallery, stair, lift frame ---------- */
  S.set(0x7d6248, .56, 0, 0, FIN.WALNUT); cell(.55, () => S.flat(X0, X1, Z0, G.z, G.y, 1)); paint(); cell(.55, () => S.flat(X0, X1, Z0, G.z, G.y - G.t, -1)); S.set(0xcbb692, .5, 0, 0, FIN.TRAVERTINE); cell(.5, () => S.front(X0, X1, G.y - G.t, G.y, G.z));
  bronze(); cell(1.2, () => S.box(X0, X1, G.y - .03, G.y + .02, G.z, G.z + .03, 'ftub'));
  yield;
  for (let x = X0 + 1.8; x < X1 - 1; x += 2.6) for (const z of [-58, -62]) { S.set(INK, .5); S.at(x, G.y - G.t - .006, z, 0, 1, () => S.turn([[.05, .004], [.075, 0], [.08, .006]], 16)); glow(4); S.at(x, 0, z, 0, 1, () => S.grid(12, 1, (u, v) => { const a = u * TAU; return [[Math.cos(a) * .052 * (1 - v), G.y - G.t - .003, Math.sin(a) * .052 * (1 - v)], [0, -1, 0]]; })); spot([x, G.y - G.t - .05, z], [x, 0, z], .34, 3.2); }
  yield;
  for (const x of [24.6, 46.4, 60.2]) { trav(); S.at(x, 0, G.z - .6, 0, 1, () => cell(.4, () => { const p = []; for (let i = 0; i <= 12; i++) p.push([.22, .06 + i * (G.y - G.t - .12) / 12]); S.turn(p, 28, a => 1 - .035 * Math.abs(Math.sin(a * 9))); gold(); S.turn([[.235, 0], [.235, .06], [.22, .062]], 28); S.turn([[.22, G.y - G.t - .06], [.235, G.y - G.t - .058], [.235, G.y - G.t]], 28); })); }
  yield;
  for (const [a, b, h] of steps()) cell(.45, () => { const r = G.y / STAIR.n, la = Math.max(0, h - .38), lb = Math.max(0, h - r - .38); slab(.5); S.flat(a, b + .015, STAIR.z0, STAIR.z1, h, 1); S.box(b, b + .015, h - .045, h, STAIR.z0, STAIR.z1, 'rfb'); S.side(b, h - r, h - .045, STAIR.z0, STAIR.z1, 1); glow(1.1); S.flat(b + .001, b + .012, STAIR.z0 + .15, STAIR.z1 - .15, h - .046, -1);
    trav(); S.quad([a, la, STAIR.z1], [b, lb, STAIR.z1], [b, h, STAIR.z1], [a, h, STAIR.z1], [0, 0, 1]); S.quad([b, lb, STAIR.z0], [a, la, STAIR.z0], [a, h, STAIR.z0], [b, h, STAIR.z0], [0, 0, -1]);
    if (la > 0) { paint(); S.quad([a, la, STAIR.z0], [b, lb, STAIR.z0], [b, lb, STAIR.z1], [a, la, STAIR.z1]); } });      // a smooth slope closes it from below and behind
  trav(); if (G.t < .38) S.side(STAIR.x1, G.y - .38, G.y - G.t, STAIR.z0, STAIR.z1, -1);
  yield;
  for (let i = 1; i < STAIR.n; i += 3) { const [a, b, h] = steps()[i]; for (const z of [STAIR.z0 + .15, STAIR.z1 - .15]) point([b + .1, h - .1, z], .012, [.5, -.86, 0], 1, .02); }
  slab(.25); cell(.3, () => { S.flat(STAIR.land, STAIR.x1, STAIR.z0, STAIR.z1, G.y, 1); trav(); S.box(STAIR.land, STAIR.x1, G.y - G.t, G.y, STAIR.z0, STAIR.z1, 'flru'); });
  bronze(); const hr = (...p) => S.bar(p, .022, 9); hr([STAIR.x0 + .05, 1.0, STAIR.z1], [STAIR.x1, G.y + 1.12, STAIR.z1], [STAIR.land, G.y + 1.12, STAIR.z1], [STAIR.land, G.y + 1.12, G.z], [X0, G.y + 1.12, G.z]); hr([STAIR.x0 + .05, 1.0, STAIR.z0], [STAIR.x1, G.y + 1.12, STAIR.z0], [LIFT.x0, G.y + 1.12, G.z]); hr([LIFT.x1, G.y + 1.12, G.z], [X1, G.y + 1.12, G.z]);
  yield;
  for (const z of [STAIR.z0, STAIR.z1]) S.bar([[STAIR.x0 + .05, 0, z], [STAIR.x0 + .05, 1.0, z]], .022, 9);
  yield;
  for (const x of [LIFT.x0, LIFT.x1]) for (const z of [LIFT.z0 + .05, LIFT.z1 - .05]) S.box(x - .04, x + .04, 0, G.y + LIFT.h + .2, z - .04, z + .04, 'fblr'); S.box(LIFT.x0 - .05, LIFT.x1 + .05, G.y + LIFT.h + .1, G.y + LIFT.h + .25, LIFT.z0, LIFT.z1, 'fblrtu');

  /* ---------- fitting rooms ---------- */
  yield;
  for (let i = 0; i < CABIN.n; i++) { const a = CABIN.x0 + i * CABIN.w, b = a + CABIN.w, c = (a + b) / 2;
    wood(); cell(.5, () => S.box(b - .05, b + .05, 0, CABIN.h, Z0, CABIN.z, 'flrt')); bronze(); S.bar([[a, CABIN.h - .05, CABIN.z - .06], [b, CABIN.h - .05, CABIN.z - .06]], .018, 8);
    const open = [.62, .3, .5][i], w = CABIN.w - .1; S.set(0x8c5a3a, .95, 0, 0, FIN.CLOTH); S.sheet(40, 7, (u, v) => [a + .05 + u * w * open, .03 + v * (CABIN.h - .1), CABIN.z - .06 + .055 * Math.sin(u * 34 * open * 1.6 + .5 * Math.sin(v * 3)) * (1.15 - .4 * v)], true);
    S.set(0xe8ecec, .03, 1, 0, FIN.MIRROR); cell(.6, () => S.front(c - .5, c + .5, .25, 2.35, Z0 + .03)); gold(); for (const [p, q, r, s] of [[c - .53, c - .5, .22, 2.38], [c + .5, c + .53, .22, 2.38], [c - .5, c + .5, .22, .25], [c - .5, c + .5, 2.35, 2.38]]) S.box(p, q, r, s, Z0, Z0 + .045, 'flrtu');
    S.set(WOOL, .95, 0, 0, FIN.CLOTH); S.at(a + .55, 0, Z0 + .5, 0, 1, () => S.turn([[.2, 0], [.23, .03], [.235, .38], [.2, .44], [0, .45]], 24)); spot([c, G.y - G.t - .05, Z0 + 1.1], [c, .9, Z0 + 1.2], .42, 3); }

  /* ---------- hall: tables with goods, stands, seats ---------- */
  yield;
  TABLES.forEach(([x, z], t) => S.at(x, 0, z, 0, 1, () => {
    bronze(); for (const e of [-1, 1]) for (const d of [-1, 1]) S.box(e * .98 - .02, e * .98 + .02, 0, .82, d * .38 - .02, d * .38 + .02, 'fblr'); for (const d of [-1, 1]) S.box(-.98, .98, .16, .19, d * .38 - .015, d * .38 + .015, 'fbtu'); for (const e of [-1, 1]) S.box(e * .98 - .015, e * .98 + .015, .16, .19, -.38, .38, 'lrtu');
    wood(); cell(.2, () => S.box(-.97, .97, .19, .215, -.37, .37, 'fblrtu')); S.set(t % 2 ? 0xd9cdb8 : 0x3a2c24, .14, 0, 0, FIN.MARBLE); S.at(0, .82, 0, 0, 1, () => cell(.13, () => S.soft(2.2, .06, .95, .012, 1, null, 'xXyYzZ')));
  }));
  yield;
  TABLES.forEach(([x, z], t) => S.at(x, .88, z, 0, 1, () => cell(.3, () => {
    const B = (px, pz, s, k, yaw = 0, sc = 1, y = 0) => S.at(px, y, pz, yaw, sc, () => GOODS.bag(S, s, HIDES[k % 8]));
    wood(0x8a5f3c); S.at(-.62, 0, 0, 0, 1, () => S.soft(.56, .12, .5, .006, 1)); B(-.62, 0, t % 5, t, .25, 1.15, .12);
    if (t % 3 === 0) { B(.05, -.1, 2, t + 2, -.2); S.at(.1, 0, .24, .1, 1, () => GOODS.folded(S, [0xc98b4e, CREAM, 0x7b3f22, 0x39423a])); B(.68, .02, 4, t + 5, -.35); S.at(.72, 0, .32, .2, 1, () => GOODS.scent(S, 1)); }
    else if (t % 3 === 1) { S.at(.02, 0, .08, .15, 1, () => GOODS.shoes(S, HIDES[3], .085)); S.at(.34, 0, .12, .15, 1, () => GOODS.shoes(S, HIDES[2], .02)); B(.72, -.05, 1, t + 4, -.3, .95); S.at(.16, 0, -.26, .05, 1, () => GOODS.books(S, t)); }
    else { B(0, 0, 3, t + 1, .1, 1.1); B(.42, -.18, 0, t + 6, -.15); S.at(.72, 0, .16, -.1, 1, () => GOODS.folded(S, [0x26303c, 0xd8c6a8, 0xa35a2b])); for (const k of [0, 1, 2]) S.at(.3 + k * .11, 0, .3, 0, 1, () => GOODS.scent(S, k + 1)); }
    S.at(-.1, -.665, 0, 0, 1, () => { GOODS.books(S, t + 1); S.at(.6, 0, 0, .2, 1, () => GOODS.bag(S, 3, HIDES[(t + 3) % 8])); });
  })));
  yield;
  for (const [x, z] of TABLES) { spot([x - 1.6, lid - .7, z + .9], [x - .5, .9, z], .62, 90); spot([x + 1.6, lid - .7, z + .9], [x + .5, .9, z], .62, 90); }
  yield;
  PLINTHS.forEach(([x, z, yaw, y = 0], k) => { trav(); cell(.16, () => S.box(x - .42, x + .42, y, y + .16, z - .42, z + .42, 'fblrt')); S.at(x, y + .16, z, yaw, 1, () => GOODS.stand(S, [0, 1, 1, 0, 2, 0][k], [0xb5713c, 0xd8c8ab, 0x2c2a2b, 0xe6dcc8, 0x6f2b22, 0x4c5544][k], [0x3a271b, 0x5a3520, 0xa4713e, 0x8a5a35, INK, 0x8a5a35][k])); spot([x + .8, y ? 12.4 : lid - .7, z + (y ? 1.5 : -1.8)], [x, y + 1.1, z], .6, 70); spot([x - 1.2, y ? 12.4 : lid - .7, z + (y ? 2 : -2.2)], [x, y + 1.1, z], .34, 60); });
  yield;
  VASES.forEach(([x, z, y]) => S.at(x, y, z, 0, 1, () => GOODS.branches(S, 3.3, rnd)));
  // long bench in the daylight of the slot, on a rug
  S.set(0xb9a488, 1, 0, 0, FIN.RUG); cell(.3, () => S.box(32.2, 37.2, .012, .03, -51.5, -47.7, 'fblrt')); S.at(34.7, .03, -49.7, 0, 1, () => { S.set(WOOL, .95, 0, 0, FIN.CLOTH); S.at(0, .14, 0, 0, 1, () => S.soft(3, .29, .98, .11, 5)); wood(); S.at(0, 0, 0, 0, 1, () => S.soft(2.5, .15, .7, .03, 2)); S.set(0x8a4b26, .5, 0, 0, FIN.LEATHER); S.at(1.12, .43, .05, 1.35, 1, () => S.soft(.5, .14, .22, .065, 5)); });
  // counter with a fluted stone front
  yield;
  S.at(47.2, 0, -60.65, 0, 1, () => { S.set(TRAV, .55, 0, 0, FIN.TRAVERTINE); for (let x = -2.9; x < 2.95; x += .1) S.grid(4, 2, (u, v) => { const a = Math.PI * (1 - u); return [[x + .05 * Math.cos(a), .06 + v * .9, .37 + .05 * Math.sin(a)], [Math.cos(a), 0, Math.sin(a)]]; }); cell(.3, () => S.box(-2.95, 2.95, .06, .96, -.42, .37, 'blr')); gold(); S.box(-2.93, 2.93, 0, .06, -.4, .36, 'fblr'); S.set(0x2b221c, .12, 0, 0, FIN.MARBLE); S.at(0, .96, 0, 0, 1, () => cell(.15, () => { S.soft(6.1, .05, .94, .012, 1); }));
    S.at(0, 1.01, 0, 0, 1, () => { S.set(INK, .2, .3); S.at(1.6, 0, 0, .2, 1, () => S.soft(.28, .012, .2, .005, 1)); S.at(-1.9, 0, .05, .2, 1, () => GOODS.bag(S, 1, HIDES[6])); S.at(-1.3, 0, .1, 0, 1, () => GOODS.books(S, 2)); wood(0x8a5f3c); S.at(.5, 0, .05, 0, 1, () => S.soft(.5, .02, .34, .006, 1)); S.at(.5, .02, .05, .3, 1, () => GOODS.bag(S, 3, HIDES[3])); }); });
  yield;
  for (const x of [45.4, 47.2, 49]) { S.at(x, 0, -60.5, 0, 1, () => { gold(); S.bar([[0, 2.42, 0], [0, G.y - G.t, 0]], .005, 5); S.turn([[.03, 2.36], [.035, 2.42], [0, 2.44]], 14); S.set(0xffe2b8, .3, 0, 1.5); S.turn([[0, 2.10], [.07, 2.12], [.12, 2.18], [.135, 2.24], [.12, 2.30], [.07, 2.36], [0, 2.37]], 22); }); point([x, 2.0, -60.5], .2); }
  yield;
  for (const x of [45, 47.2, 49.4]) spot([x, 4.7, -64], [x, 2.7, Z0], .6, 3);
  // three bronze rings of light over the hall
  yield;
  for (const [x, z, y, r] of [[24.9, -49.3, 7.4, 1.9], [39.4, -48.6, 8.2, 2.5], [50.2, -49.4, 7.0, 1.7]]) S.at(x, y, z, 0, 1, () => {
    bronze(); S.turn([[r + .05, 0], [r + .05, .12]], 64); S.turn([[r + .05, .12], [r - .05, .12]], 64); S.turn([[r - .05, .12], [r - .05, 0]], 64); glow(2.7); S.turn([[r - .05, .012], [r + .05, .012]], 64); bronze(); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + .4; S.bar([[Math.cos(a) * r, .12, Math.sin(a) * r], [0, lid - y, 0]], .006, 5); }
    for (let k = 0; k < 10; k++) { const a = k * TAU / 10; point([x + Math.cos(a) * r, y - .03, z + Math.sin(a) * r], .42 * r / 2, [0, -1, 0], .8, .08); } });
  /* ---------- the window, and the carousel one meets on coming in ---------- */
  yield;
  SHOW.forEach(([x, z, r, h], k) => S.at(x, 0, z, 0, 1, () => { GOODS.drum(S, r, h); S.at(0, h, 0, 0, 1, () => { if (k === 0) GOODS.hero(S, 0x8f4a22); else if (k < 3) GOODS.stand(S, k === 1 ? 0 : 2, k === 1 ? 0x8f1f2c : 0xe9dcc0, k === 1 ? GOLD : 0x1f5c45); else S.at(0, 0, 0, k === 3 ? .3 : -.3, 1.7, () => GOODS.bag(S, k === 3 ? 0 : 1, HIDES[k === 3 ? 4 : 1])); }); }));
  yield;
  for (const [x, z, , h] of SHOW) for (const e of [-1, 1]) { const big = h === .5; spot([x + e * (big ? 2.6 : .9), 11.6, Z1 + .3], [x, h + (big ? 1.6 : 1), z + .2], big ? 1.5 : 1.1, big ? 30 : 110); } spot([SLOT.x, 11.6, -48.6], [SLOT.x, 2.6, -45.6], 1, 30);
  yield;
  S.at(RING.x, 0, RING.z, 0, 1, () => { GOODS.drum(S, RING.r, .34); S.at(0, .34, 0, 0, 1, () => { S.set(0xe6dcc8, .2, 0, 0, FIN.MARBLE); S.turn([[1.08, 0], [1.08, .40], [1.06, .42], [.55, .42], [0, .42]], 60); gold(); S.turn([[1.085, .38], [1.09, .40], [1.07, .425]], 60); }); S.at(0, .76, 0, 0, 1, () => { GOODS.drum(S, .5, .5); S.at(0, .5, 0, .5, 1.9, () => GOODS.bag(S, 0, HIDES[6])); });
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2, c = Math.cos(a), n = Math.sin(a), y = Math.PI / 2 - a; S.at(c * .8, .76, n * .8, y, 1, () => cell(.3, () => GOODS.bag(S, [2, 4, 1, 3][i % 4], HIDES[(i * 3 + 1) % 8]))); S.at(Math.cos(a + .39) * 1.36, .34, Math.sin(a + .39) * 1.36, y - .39, 1.1, () => i % 2 ? GOODS.shoes(S, HIDES[(i * 5) % 8], .085) : GOODS.scent(S, i)); } });
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .6; spot([RING.x + Math.cos(a) * 2.6, lid - .7, RING.z + Math.sin(a) * 2.2], [RING.x, .9, RING.z], .75, 40); }

  /* ---------- upstairs: rails, showcase, salon ---------- */
  yield;
  const cloth = [0xd9c9ad, 0x2b2b2e, 0x9a5b32, 0xe8dfcf, 0x5b2a22, 0xc2a27a, 0x3d4a3f, 0xcbbba2, 0x7c5234]; RAILS.forEach(([x, z, yaw, y], k) => { S.at(x, y, z, yaw, 1, () => GOODS.clothesRail(S, 2.2, 1.65, k ? cloth.slice().reverse() : cloth, rnd)); spot([x - .6, 12.4, z + 2.4], [x - .5, y + 1, z], .55, 50); spot([x + .6, 12.4, z + 2.4], [x + .5, y + 1, z], .55, 50); });
  yield;
  MIRRORS.forEach(([x, z, yaw, y]) => S.at(x, y, z, yaw, 1, () => { S.set(0xe8ecec, .03, 1, 0, FIN.MIRROR); S.quad([-.36, .1, .03], [.36, .1, .03], [.36, 1.95, -.05], [-.36, 1.95, -.05]); bronze(); S.bar([[-.38, 0, .034], [-.38, 1.97, -.05], [.38, 1.97, -.05], [.38, 0, .034]], .018, 8); S.bar([[0, 1.9, -.05], [0, .01, -.42]], .014, 8); wood(); S.quad([.36, .1, .015], [-.36, .1, .015], [-.36, 1.95, -.065], [.36, 1.95, -.065]); }));
  yield;
  S.at(38.5, G.y, -60.05, 0, 1, () => { wood(); cell(.25, () => S.box(-1.95, 1.95, .05, .86, -.5, .5, 'fblr')); gold(); S.box(-1.9, 1.9, 0, .05, -.46, .46, 'fblr'); for (const e of [-1, 1]) S.box(-2, 2, .86, .88, e * .5 - .03, e * .5 + .03, 'fbtu'); S.set(0x54301f, .8, 0, 0, FIN.LEATHER); cell(.14, () => S.flat(-1.95, 1.95, -.5, .5, .885, 1));
    for (let i = 0; i < 9; i++) S.at(-1.6 + i * .4, .886, (i % 2 - .5) * .36, rnd() * .4, 1, () => { if (i % 3 === 0) { S.set(CREAM, .8, 0, 0, FIN.CLOTH); S.turn([[.085, 0], [.085, .02], [.05, .11], [.034, .17], [.03, .2], [0, .205]], 20); gold(); S.turn([[.052, .095], [.066, .088], [.070, .078], [.064, .076]], 24); } else if (i % 3 === 1) { S.set(0x2b2019, .5, 0, 0, FIN.LEATHER); S.soft(.12, .05, .09, .02, 3); gold(); S.at(0, .05, 0, 0, 1, () => S.turn([[0, 0], [.021, 0], [.021, .008], [.018, .009]], 22)); S.set(0xf1ead9, .3); S.at(0, .0585, 0, 0, 1, () => S.turn([[.018, 0], [0, .0006]], 22)); } else { S.set(HIDES[i % 8], .45, 0, 0, FIN.LEATHER); S.turn([[.04, 0], [.052, .002], [.052, .034], [.04, .036]], 24); gold(); S.at(0, .004, .05, 0, 1, () => S.soft(.034, .028, .006, .002, 1)); } }); });
  yield;
  for (const x of [37.2, 38.5, 39.8]) spot([x, 12.4, -58.2], [x, G.y + .9, -60.05], .6, 60);
  S.set(0xc4b193, 1, 0, 0, FIN.RUG); cell(.3, () => S.box(49.7, 57.4, G.y, G.y + .018, -62.3, -57.9, 'fblrt'));
  yield;
  const seat = (w, d, arms) => { S.set(WOOL, .95, 0, 0, FIN.CLOTH); S.at(0, .1, 0, 0, 1, () => S.soft(w, .2, d, .07, 2)); const n = w > 2 ? 3 : 1, iw = (w - .36) / n; for (let i = 0; i < n; i++) { S.at((i - (n - 1) / 2) * iw, .28, .08, 0, 1, () => S.soft(iw - .01, .17, d - .26, .06, 3, (x, y, z) => [x, y + (y > .08 ? .02 * (1 - (2 * x / iw) ** 2) : 0), z])); S.at((i - (n - 1) / 2) * iw, .42, -d / 2 + .25, 0, 1, () => S.soft(iw - .02, .38, .18, .08, 3, (x, y, z) => [x, y, z - y * .16])); } S.at(0, .1, -d / 2 + .09, 0, 1, () => S.soft(w, .6, .17, .07, 3)); if (arms) for (const e of [-1, 1]) S.at(e * (w / 2 - .09), .1, 0, 0, 1, () => S.soft(.18, .46, d, .08, 3)); S.set(INK, .5); for (const e of [-1, 1]) for (const f of [-1, 1]) S.box(e * (w / 2 - .12) - .02, e * (w / 2 - .12) + .02, 0, .11, f * (d / 2 - .12) - .02, f * (d / 2 - .12) + .02, 'fblr'); };
  yield;
  S.at(54.9, G.y + .015, -61.3, 0, 1, () => { seat(3, 1, true); S.set(0x8a4b26, .5, 0, 0, FIN.LEATHER); S.at(-.95, .44, .06, .3, 1, () => S.soft(.46, .4, .14, .065, 5, (x, y, z) => [x, y, z - y * .25])); S.set(0x6d2c22, .9, 0, 0, FIN.CLOTH); S.at(.9, .44, .06, -.25, 1, () => S.soft(.44, .4, .14, .065, 5, (x, y, z) => [x, y, z - y * .25])); });
  yield;
  for (const z of [-60.9, -59.4]) S.at(50.7, G.y + .015, z, Math.PI / 2, 1, () => seat(.92, .95, true));
  yield;
  // a pair of chairs below, across from the lift, and a round table with branches in line with the door
  yield; for (const [x, yaw] of [[57.2, .35], [59.6, -.35]]) S.at(x, .015, -61.4, yaw, 1, () => seat(.92, .95, true));
  S.at(58.4, .012, -61.2, 0, 1, () => { S.set(0x3a2c24, .12, 0, 0, FIN.MARBLE); S.turn([[.2, 0], [.2, .03], [.05, .05], [.05, .42], [.29, .43], [.3, .44], [.3, .46], [.29, .47], [0, .47]], 30); S.at(0, .47, 0, 0, 1, () => GOODS.books(S, 0)); });
  S.set(0xb9a488, 1, 0, 0, FIN.RUG); cell(.3, () => S.box(56.2, 60.6, .012, .03, -62.4, -59.9, 'fblrt'));
  yield; S.at(51.2, .012, -56.4, 0, 1, () => { S.set(0x3a2c24, .12, 0, 0, FIN.MARBLE); S.turn([[.5, 0], [.46, .1], [.24, .35], [.24, .5], [.5, .72], [.78, .73], [.8, .745], [.8, .775], [.78, .79], [0, .79]], 48); S.at(0, .79, 0, 0, .85, () => GOODS.branches(S, 2.9, rnd)); S.at(.42, .79, .3, .5, 1, () => GOODS.books(S, 1)); S.at(-.45, .79, .25, -.3, 1, () => GOODS.bag(S, 0, HIDES[4])); });
  for (const e of [-1, 1]) spot([51.2 + e * 2, lid - .7, -53.6], [51.2, .9, -56.4], .5, 60);
  S.at(54.4, G.y + .015, -59.1, 0, 1, () => { S.set(0x3a2c24, .12, 0, 0, FIN.MARBLE); S.turn([[.5, 0], [.5, .3], [.64, .31], [.65, .33], [.645, .355], [.6, .36], [.3, .36], [0, .36]], 44, (a, y) => y < .305 ? 1 - .03 * Math.abs(Math.sin(a * 16)) : 1); S.at(-.2, .36, .1, .4, 1, () => GOODS.books(S, 1)); S.set(CREAM, .35); S.at(.25, .36, -.1, 0, 1, () => S.turn([[0, 0], [.06, .002], [.13, .05], [.135, .056], [.12, .054], [.05, .014], [0, .012]], 24)); });
  yield;
  for (const [x, z, y] of [[52.2, -60.2, 3.2], [52.9, -59.7, 2.75], [53.5, -60.5, 3.0]]) S.at(x, G.y, z, 0, 1, () => { gold(); S.bar([[0, y + .2, 0], [0, TOP - .55 - G.y, 0]], .004, 5); S.turn([[.045, y + .19], [.05, y + .22], [0, y + .24]], 14); S.set(0xffe2b8, .3, 0, 1.3); S.turn(Array.from({ length: 11 }, (_, i) => [.19 * Math.sin(Math.PI * i / 10), y - .2 * Math.cos(Math.PI * i / 10)]), 24); point([x, G.y + y - .24, z], .5); });
  yield;
  for (let x = X0 + 2.5; x < X1 - 1; x += 3.6) spot([x, TOP - .6, -60.5], [x, G.y, -60.5], .26, 5);
  return { S, lights };
}
