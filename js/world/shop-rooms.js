// The rooms behind the lit signs of the commercial stretches: one fit-out for each trade in strip-plan.js, built from a few
// plain parts and lit at its corners by rule, so a street of them costs little. A room is laid out in its own frame:
// u along the front, h above the floor, d into the building (0 at the glass). North frame, as in strip-plan.js.
import * as THREE from 'three';
import { Skin } from './luxury-kit.js';
import { shaderMaterial } from '../core/shared.js';
import { ball, limb } from './strip-art.js';
import { rng } from '../core/rng.js';

export const DEPTH = 11, HIGH = 4.55, FRONT = -44.06, WALL = .55, DOOR = 1.3;      // DOOR: half the width of the opening
const ALL = 'flrtb', WHITE = 0xf4f2ee, DARK = 0x15151a, STEEL = 0xb9bcc2, OAK = 0xb98a5a, GOLD = 0xd9a441;
const FUN = [0xff3b6b, 0xffc21e, 0x21c77a, 0x1aa6ff, 0x8a3cff, 0xff7a00, 0x12c9b8, 0xffffff];

/** What each trade's shell looks like: floor, walls, back wall, ceiling light colour. */
const LOOK = {
  fashion: [0xd9d4cc, 0xf3efe8, 0xff7a00, 0xfff1dc], phones: [0xe9ecf0, 0xffffff, 0x0a3ea8, 0xf2f6ff], perfume: [0x2c1a2a, 0x4a1d52, 0x2a0e30, 0xffdcb0], shoes: [0x3a3b40, 0x1c1d22, 0x101014, 0xeaf6ff],
  coffee: [0x8a6a4c, 0xe9dcc6, 0x4a230c, 0xffdfb0], beauty: [0xf7dfe6, 0xffe9f0, 0xff8fb3, 0xfff2f2], cans: [0xdfe9dc, 0xeef6ea, 0x0d8a3e, 0xf4fff0], toys: [0xffe27a, 0xfff6d8, 0x1aa6ff, 0xfff6e0],
  pizza: [0xb9543a, 0xf3e6cf, 0xc50018, 0xffe2b4], donuts: [0xffd6e6, 0xfff3b0, 0xff3b8d, 0xfff0e6], arcade: [0x15102c, 0x1d1440, 0x0c0820, 0xb9a6ff], gowns: [0xcbb89a, 0xe8dcc8, 0x2a2420, 0xffe8c8],
  glasses: [0xd8d8d6, 0xffffff, 0xdfe7ea, 0xf6faff], homes: [0xcfc6b4, 0xf2eee4, 0x00695a, 0xfff0d6], cases: [0xe6eef2, 0xf7fbff, 0x00b0d8, 0xffffff], merch: [0xf2f2f2, 0xffd000, 0xe00018, 0xffffff],
  burgers: [0xefe6d8, 0xfff3d6, 0xe00018, 0xfff0d0], snacks: [0xf0d9b0, 0xffe9b0, 0xe2571e, 0xfff0d0], gaming: [0x0c0e1a, 0x12162a, 0x080a14, 0x9fd6ff], chocolate: [0x6a4028, 0xe9cfa4, 0x7b2c12, 0xffe2b8], studio: [0xd4d4da, 0xf2f2f6, 0x26262e, 0xffffff],
};

/** Shops that share a trade do not share a look, by sign. */
const OWN = { 18: [0xe4dcf6, 0xf0e8ff, 0x8a5bdc, 0xf8f2ff], 22: [0xb9b9be, 0xf4f4f4, 0x15151a, 0xffffff] };

class Room {
  constructor(S, B, G, shop, y, seed) {
    Object.assign(this, { S, B, G, y, seed, id: shop.id, front: shop.front ?? FRONT, high: shop.high ?? HIGH, design: shop.design ?? 0, names: shop.names, name: shop.name, x0: shop.x0 + WALL, w: shop.x1 - shop.x0 - 2 * WALL, r: rng(seed, 91), solid: [], staff: [], spots: [], mark: [], logos: [] }); this.door = shop.door - this.x0;
  }
  z(d) { return this.front - d; }
  c(hex, rough = .6, metal = 0, glow = 0) { this.S.set(hex, rough, metal, glow); return this; }
  box(u0, u1, a, b, d0, d1, f = ALL) { this.S.box(this.x0 + u0, this.x0 + u1, this.y + a, this.y + b, this.front - d1, this.front - d0, f); return this; }
  /** A box that stands on the floor: stops the walker and darkens the floor round it. */
  block(u0, u1, a, b, d0, d1, f = ALL) { this.box(u0, u1, a, b, d0, d1, f); return this.keep(u0, u1, d0, d1, b); }
  keep(u0, u1, d0, d1, h = 1) { this.solid.push({ x0: this.x0 + u0, x1: this.x0 + u1, y0: this.y, y1: this.y + Math.max(h, 1), z0: this.front - d1, z1: this.front - d0 }); this.mark.push([u0, u1, d0, d1]); return this; }
  tube(u, d, a, b, r0, r1 = r0, n = 8, cap = true) { this.S.tube(this.x0 + u, this.front - d, this.y + a, this.y + b, r0, r1, n, cap); return this; }
  ball(u, h, d, r, n = 8) { ball(this.S, [this.x0 + u, this.y + h, this.front - d], r, n); return this; }
  limb(pts, n = 6) { limb(this.S, pts.map(([u, h, d, r]) => [this.x0 + u, this.y + h, this.front - d, r]), n); return this; }
  picture(u0, u1, a, b, d, kind, n) { this.B.front(this.x0 + u0, this.x0 + u1, this.y + a, this.y + b, this.front - d, kind, n); return this; }
  /** A wall as a surface to build on: box(s along it, h, o out of it). back, left or right. */
  on(side) {
    const w = this.w, me = this; return { face: { b: 'f', l: 'r', r: 'l' }[side], len: side === 'b' ? w : DEPTH, box(s0, s1, a, b, o0, o1, f) { side === 'b' ? me.box(s0, s1, a, b, DEPTH - o1, DEPTH - o0, f ?? 'flrt') : side === 'l' ? me.box(o0, o1, a, b, s0, s1, f ?? 'rtfb') : me.box(w - o1, w - o0, a, b, s0, s1, f ?? 'ltfb'); },
      keep(s0, s1, o, h) { side === 'b' ? me.keep(s0, s1, DEPTH - o, DEPTH, h) : side === 'l' ? me.keep(0, o, s0, s1, h) : me.keep(w - o, w, s0, s1, h); } };
  }
  /** Shelves on a wall from s0 to s1, with goods: item(T, s, h, n) puts one on the shelf at height h. */
  shelves(side, s0, s1, rows, gap, item, { deep = .36, from = .55, rise = .5, hex = WHITE, lit = true } = {}) {
    const T = this.on(side); this.c(hex, .5); T.box(s0, s1, 0, from - .12, 0, deep, 'flrtb'); for (const s of [s0, s1 - .05]) T.box(s, s + .05, 0, from + rows * rise, 0, deep, 'flrtb');
    for (let k = 0; k <= rows; k++) { const h = from + k * rise; this.c(hex, .5); T.box(s0, s1, h - .035, h, 0, deep, 'flrtub'); if (lit && k) { this.c(0xfff0d8, .5, 0, 1.6); T.box(s0 + .05, s1 - .05, h - .05, h - .035, deep - .04, deep - .01, 'flrub'); } }
    let n = 0; for (let k = 0; k < rows; k++) for (let s = s0 + .12 + gap / 2; s < s1 - .1; s += gap) item(T, s, from + k * rise, n++, k); T.keep(s0, s1, deep, 2); return this;
  }
  table(u, d, r = .4, hex = OAK, stools = 2, seat = DARK) {
    this.c(hex, .45).tube(u, d, .72, .76, r, r, 12).c(DARK, .5, .4).tube(u, d, 0, .72, .035, .035, 6, false).tube(u, d, 0, .03, .22, .2, 10); this.keep(u - r, u + r, d - r, d + r, .76);
    for (let k = 0; k < stools; k++) { const a = k * Math.PI + .5, p = u + Math.cos(a) * (r + .32), q = d + Math.sin(a) * (r + .32); this.c(seat, .6).tube(p, q, .43, .49, .19, .19, 9).c(STEEL, .4, .8).tube(p, q, 0, .43, .025, .025, 5, false); } return this;
  }
  counter(u0, u1, d0, d1, hex, top = WHITE, h = 1) {
    this.c(hex, .45).block(u0, u1, .08, h - .05, d0, d1).c(DARK, .6).box(u0 + .05, u1 - .05, 0, .08, d0 + .05, d1).c(top, .25).box(u0 - .04, u1 + .04, h - .05, h, d0 - .04, d1 + .04, 'flrtbu').c(0xfff0d8, .5, 0, 1.5).box(u0, u1, h - .075, h - .05, d0 - .02, d0, 'fu');
    const t = u1 - .5; this.c(DARK, .3).box(t - .16, t + .16, h + .06, h + .3, (d0 + d1) / 2 - .02, (d0 + d1) / 2 + .02).box(t - .04, t + .04, h, h + .08, (d0 + d1) / 2 - .05, (d0 + d1) / 2 + .05); this.staff.push([(u0 + u1) / 2, d1 + .42, 0]); return this;
  }
  /** Clothes on a rail. */
  rail(u0, u1, d, hues, long = .8) {
    this.c(DARK, .4, .6); for (const u of [u0, u1]) this.tube(u, d, 0, 1.5, .018, .018, 5, false); this.box(u0, u1, 1.49, 1.52, d - .015, d + .015); this.keep(u0, u1, d - .25, d + .25, 1.5);
    for (let u = u0 + .1; u < u1 - .06; u += .115) { const h = long * (.9 + .2 * this.r()); this.c(this.r.pick(hues), .85).box(u - .025, u + .025, 1.44 - h, 1.43, d - .22, d + .22); } return this;
  }
  /** A dummy in clothes; robe: one long garment. */
  dummy(u, d, top, legs, robe = false, head = WHITE) {
    this.c(DARK, .4).tube(u, d, 0, .05, .3, .28, 12); this.keep(u - .3, u + .3, d - .3, d + .3, 1.8);
    if (robe) this.c(top, .8).limb([[u, .07, d, .33], [u, .6, d, .25], [u, 1.05, d, .19], [u, 1.38, d, .2], [u, 1.5, d, .07]], 9).limb([[u - .2, 1.4, d, .07], [u - .29, 1.1, d, .09], [u - .31, .82, d - .05, .12]], 6).limb([[u + .2, 1.4, d, .07], [u + .29, 1.1, d, .09], [u + .31, .82, d - .05, .12]], 6);
    else { this.c(legs, .8); for (const e of [-.1, .1]) this.limb([[u + e, .05, d, .065], [u + e, .5, d, .075], [u + e * .9, .9, d, .1]], 7); this.c(top, .8).limb([[u, .84, d, .155], [u, 1.1, d, .145], [u, 1.36, d, .18], [u, 1.48, d, .07]], 9).limb([[u - .2, 1.4, d, .06], [u - .27, 1.12, d, .055], [u - .25, .88, d - .07, .045]], 6).limb([[u + .2, 1.4, d, .06], [u + .28, 1.14, d, .055], [u + .2, .95, d - .16, .045]], 6); }
    this.c(head, .3).tube(u, d, 1.46, 1.58, .05, .05, 6, false).ball(u, 1.69, d, [.095, .13, .11], 9); return this;
  }
  /** Who may stand where, for strip.js: a visitor at u, d looking along yaw (0: to the street). */
  spot(u, d, yaw) { this.spots.push([u, d, yaw]); return this; }
}
// --- small goods, on a surface T at s, h
const shoe = hues => function (T, s, h, n) { const c = this.r.pick(hues); this.c(WHITE, .6); T.box(s - .07, s + .07, h, h + .035, .05, .33); this.c(c, .6); T.box(s - .06, s + .06, h + .035, h + .095, .06, .32); T.box(s - .055, s + .055, h + .095, h + .16, .06, .19); };
const can = hues => function (T, s, h, n, k) { this.c(hues[(k + (n >> 2)) % hues.length], .3, .5); T.box(s - .033, s + .033, h, h + .15, .2, .266); this.c(STEEL, .3, .9); T.box(s - .027, s + .027, h + .15, h + .162, .206, .26, T.face + 't'); };
const pack = (hues, w, t, o = .12) => function (T, s, h, n, k) { const c = hues[(k * 3 + (n >> 1)) % hues.length]; this.c(c, .55); T.box(s - w / 2, s + w / 2, h, h + t, .1, .1 + o); this.c(WHITE, .6); T.box(s - w * .3, s + w * .3, h + t * .45, h + t * .72, .1 + o, .104 + o); };
const flask = hues => function (T, s, h) { const c = this.r.pick(hues), t = .08 + this.r() * .09, w = .03 + this.r() * .025; this.c(c, .12, .1, .5); T.box(s - w, s + w, h, h + t, .14, .2); this.c(GOLD, .25, 1); T.box(s - .015, s + .015, h + t, h + t + .04, .155, .185); };
const specs = function (T, s, h) { const c = this.r.pick([0x111114, 0x6a3a1a, 0xa01a2a, GOLD, 0x1f4a8a]); this.c(c, .25, .2); for (const e of [-.045, .045]) T.box(s + e - .036, s + e + .036, h + .03, h + .09, .24, .25); T.box(s - .012, s + .012, h + .07, h + .08, .24, .25); for (const e of [-.085, .08]) T.box(s + e, s + e + .005, h + .07, h + .08, .1, .25); };
const MAXY = [0xe00018, 0xffd000, 0xffffff, 0x16130a];

/** A drinks machine, cups and a menu: the back of a cafe. */
function bar(R, a, b, hex, food) {
  R.counter(a, b, 6.9, 7.6, hex); const d = 7.25; R.c(STEEL, .22, .95).box(a + .3, a + 1.15, 1, 1.42, d - .18, d + .25).c(DARK, .4).box(a + .36, a + 1.09, 1.08, 1.2, d - .24, d - .17).c(WHITE, .4); for (let k = 0; k < 5; k++) R.tube(a + .4 + k * .16, d, 1.42, 1.5, .035, .045, 7);
  const m = (a + b) / 2; if (b - a > 2.6) { R.c(0xfff0d8, .3, 0, .5).box(m - .5, m + .5, 1, 1.03, d - .25, d + .25).c(STEEL, .3, .8).box(m - .52, m + .52, 1.38, 1.4, d - .27, d + .27); for (let k = 0; k < 12; k++) { R.c(food[k % food.length], .6).ball(m - .4 + k % 6 * .16, 1.08, d - .12 + (k > 5) * .22, [.06, .045, .06], 7); } }
}
/** Further trades, from brand-rooms.js. n: the picture on the brand sheet. Their rooms have the door near the left end and are turned over where it is not. */
export function addTrade(id, look, fit, n) { LOOK[id] = look; FIT[id] = fit; if (n !== undefined) BRAND[id] = n; }
const BRAND = {};
const FIT = {
  fashion(R, w) {
    const hues = [0xff7a00, 0xffffff, 0x1a1a1f, 0xff3b8d, 0x2f6bff, 0xf2d16b, 0x7ac6a0]; for (const d of [2.6, 4.6, 6.6]) { R.rail(.25, Math.min(1.9, w * .3), d, hues); R.rail(w - Math.min(1.9, w * .3), w - .25, d, hues); }
    R.c(WHITE, .4).block(w / 2 - .8, w / 2 + .8, 0, .78, 4.6, 5.5); for (let k = 0; k < 8; k++) R.c(hues[k % 7], .85).box(w / 2 - .74 + k % 4 * .38, w / 2 - .42 + k % 4 * .38, .78, .84 + k * 5 % 3 * .03, 4.68 + (k > 3) * .42, 5.02 + (k > 3) * .42); R.counter(w / 2 - 1.1, w / 2 + 1.1, 8.3, 8.9, WHITE); R.spot(w * .3 + .5, 4, -Math.PI / 2).spot(w / 2 + 1.1, 5, Math.PI / 2);
    window_(R, u => R.dummy(u, .75, R.r.pick(hues), R.r.pick([0x1a1a1f, 0x2f3b5c, 0xd9cdb8]))); },
  gowns(R, w) {
    const hues = [0x0e0e11, 0x16161b, 0x2a2420, 0x3a2f4a, 0x6a5a48]; for (const d of [3, 5.6]) { R.rail(.25, Math.min(1.9, w * .3), d, hues, 1.25); R.rail(w - Math.min(1.9, w * .3), w - .25, d, hues, 1.25); } R.c(0xa8895c, .7).block(w / 2 - .7, w / 2 + .7, 0, .42, 4.4, 5.1); R.counter(w / 2 - 1, w / 2 + 1, 8.3, 8.9, 0x2a2420, GOLD);
    for (const u of [.9, w - .9]) { R.c(GOLD, .2, 1).box(u - .5, u + .5, .1, 2.5, 10.9, 10.95).c(0xdfe7ea, .03, .9).box(u - .45, u + .45, .15, 2.45, 10.86, 10.9); } R.spot(w * .3 + .6, 4.3, -Math.PI / 2); window_(R, u => R.dummy(u, .75, R.r.pick(hues.slice(0, 3)), 0, true)); },
  phones(R, w) {
    for (const d of [3, 5.4]) for (const e of w > 8 ? [.27, .73] : [.5]) { const u = w * e + (w > 8 ? 0 : d > 4 ? .9 : -.9), a = u - .95, b = u + .95; R.c(OAK, .4).box(a, b, .84, .9, d - .4, d + .4, 'flrtbu').c(OAK, .5).box(a + .1, a + .2, 0, .84, d - .3, d + .3).box(b - .2, b - .1, 0, .84, d - .3, d + .3).keep(a, b, d - .4, d + .4, .9); for (let k = 0; k < 8; k++) { const p = a + .22 + k % 4 * .48, q = d - .18 + (k > 3) * .36; R.c(WHITE, .4).box(p - .02, p + .02, .9, .98, q - .02, q + .02).c(DARK, .2).box(p - .045, p + .045, .97, 1.13, q - .005, q + .01).c(FUN[k % 7], .2, 0, 1).box(p - .039, p + .039, .977, 1.123, q - .008, q - .005, 'f'); } R.spot(u - .3, d + .75, Math.PI); }
    R.picture(w / 2 - Math.min(3.2, w * .42), w / 2 + Math.min(3.2, w * .42), 1.3, 1.3 + Math.min(6.4, w * .84) / 2 > 4.4 ? 4.4 : 1.3 + Math.min(3.2, w * .42), DEPTH - .03, 5, 1); R.counter(w / 2 - .9, w / 2 + .9, 8.5, 9, WHITE); },
  perfume(R, w) {
    const o = { hex: 0x2a0e30, rise: .44 }, g = flask([0xffc46a, 0xff8fb3, 0xd9b3ff, 0xffe2b0, 0x8fd6d0]).bind(R); R.shelves('b', .3, w - .3, 5, .2, g, o); for (const s of ['l', 'r']) R.shelves(s, 3, 7.5, 4, .24, g, o);
    R.c(0x1a0526, .2).tube(w / 2, 4.6, 0, .95, .75, .75, 20).keep(w / 2 - .75, w / 2 + .75, 3.85, 5.35).c(GOLD, .2, 1).tube(w / 2, 4.6, .95, .98, .78, .78, 20).c(0xf4b75a, .15, .3, .5).box(w / 2 - .2, w / 2 + .2, .98, 1.5, 4.5, 4.72).c(GOLD, .2, 1).box(w / 2 - .09, w / 2 + .09, 1.5, 1.66, 4.55, 4.67); R.staff.push([w / 2, 8.6, 0]); R.spot(w / 2 + 1.2, 4.5, -Math.PI / 2).spot(w / 2 - 1.1, 9.6, Math.PI); },
  beauty(R, w) {
    const g = flask([0xff5f95, 0xffb3cf, 0xfff0f4, 0xc94fd0, 0xff8a5c]).bind(R); R.shelves('b', .3, w - .3, 4, .17, g, { hex: 0xffffff }); for (const s of ['l', 'r']) for (const q of [2.6, 4.7, 6.8]) { const T = R.on(s); R.c(WHITE, .35); T.box(q - .7, q + .7, .74, .8, 0, .5, 'flrtbu'); T.box(q - .66, q - .6, 0, .74, .02, .46); T.box(q + .6, q + .66, 0, .74, .02, .46); R.c(0xe6eef0, .04, .9); T.box(q - .5, q + .5, 1, 2, 0, .03); R.c(0xffe6c4, .4, 0, 3.4); for (let k = 0; k < 5; k++) for (const e of [-.57, .52]) T.box(q + e, q + e + .05, 1.02 + k * .22, 1.07 + k * .22, .02, .07); for (let k = 0; k < 5; k++) g(T, q - .4 + k * .2, .8); T.keep(q - .7, q + .7, .5, .8); }
    R.c(R.look[2], .3).tube(w / 2, 5, 0, .9, .5, .7, 20).keep(w / 2 - .6, w / 2 + .6, 4.4, 5.6); for (let k = 0; k < 9; k++) R.c(FUN[k % 5], .2).tube(w / 2 + Math.cos(k * .7) * .45, 5 + Math.sin(k * .7) * .45, .9, 1.02, .04, .04, 7); if (R.id === 18) R.picture(w / 2 - 1.7, w / 2 + 1.7, 2.75, 4.45, DEPTH - .02, 5, 9); R.staff.push([w / 2, 8.4, 0]); R.spot(1.1, 4.7, -Math.PI / 2).spot(w / 2 + 1, 5.3, -Math.PI / 2); },
  shoes(R, w) {
    const g = shoe([0x00e0ff, 0xff3b6b, 0xffffff, 0x16130a, 0xffc21e, 0x21c77a, 0x8a3cff]).bind(R); R.shelves('b', .3, w - .3, 6, .24, g, { hex: 0x2a2b31, rise: .46 }); for (const s of ['l', 'r']) R.shelves(s, 2.6, 8.4, 5, .3, g, { hex: 0x2a2b31, rise: .46 });
    R.c(0x3a3b42, .7).block(w / 2 - 1, w / 2 + 1, 0, .44, 5.8, 6.4).c(0x00e0ff, .2, 0, .5).tube(w / 2, 3.4, 0, .6, .45, .45, 16).keep(w / 2 - .45, w / 2 + .45, 2.95, 3.85).c(WHITE, .5).box(w / 2 - .3, w / 2 + .3, .6, .7, 3.3, 3.5).c(0xff3b6b, .4).box(w / 2 - .28, w / 2 + .28, .7, .84, 3.31, 3.49).box(w / 2 - .28, w / 2 + .02, .84, 1, 3.32, 3.48); R.staff.push([w - 1.3, 9, .3]); R.spot(1.3, 5, -Math.PI / 2).spot(w / 2 + .3, 9.4, Math.PI); },
  cans(R, w) {
    const hues = [0x18b04f, 0xb6f04a, 0xff7a00, 0xe0305a, 0x1aa6ff], g = can(hues).bind(R), o = { hex: 0x1b2420, rise: .42, from: .3 }; R.shelves('b', .3, w - .3, 6, .1, g, o); for (const s of ['l', 'r']) R.shelves(s, 4, 7.4, 5, .12, g, o);
    for (let k = 0; k < 5; k++) for (let a = 0; a < 5 - k; a++) for (let b = 0; b < 5 - k; b++) { if (a && b && a < 4 - k && b < 4 - k) continue; R.c(hues[k], .28, .5).box(w / 2 - .5 + (a + k / 2) * .22, w / 2 - .32 + (a + k / 2) * .22, k * .3, k * .3 + .28, 4.3 + (b + k / 2) * .22, 4.48 + (b + k / 2) * .22); } R.keep(w / 2 - .55, w / 2 + .6, 4.3, 5.4); R.counter(w / 2 - 1, w / 2 + 1, 7.6, 8.2, 0x0d8a3e); R.spot(w / 2 - 1.1, 5, Math.PI / 2); },
  toys(R, w) {
    const plush = function (T, s, h, n) { const c = FUN[n * 5 % 7]; this.c(c, .9); T.box(s - .1, s + .1, h, h + .18, .08, .26); T.box(s - .08, s + .08, h + .18, h + .33, .1, .25); T.box(s - .09, s - .04, h + .33, h + .39, .15, .2); T.box(s + .04, s + .09, h + .33, h + .39, .15, .2); this.c(DARK, .3); for (const e of [-.045, .02]) T.box(s + e, s + e + .025, h + .25, h + .275, .25, .256); }.bind(R);
    R.shelves('b', .3, w - .3, 5, .28, plush, { hex: 0xffffff }); for (const s of ['l', 'r']) R.shelves(s, 3, 7.6, 4, .3, pack(FUN, .2, .28).bind(R), { hex: 0xffffff }); const u = w / 2; R.c(0xff8a00, .9).ball(u, .6, 4.8, [.55, .62, .5], 16).ball(u, 1.5, 4.8, .42, 16).ball(u - .32, 1.86, 4.8, .15).ball(u + .32, 1.86, 4.8, .15).c(0xffe2b8, .9).ball(u, 1.42, 4.44, [.17, .13, .1]).c(DARK, .2).ball(u - .15, 1.6, 4.42, .045).ball(u + .15, 1.6, 4.42, .045).ball(u, 1.47, 4.33, .05).keep(u - .6, u + .6, 4.2, 5.4); R.counter(w - 2.4, w - .5, 8.7, 9.2, 0xff3b6b); R.spot(u + 1.2, 4.6, -Math.PI / 2).spot(1.4, 9.5, Math.PI); },
  coffee(R, w) { bar(R, w * .18, w * .86, R.look[2], [0xb9743a, 0xd99a52, 0x7a4220]); menu(R, w, 0x1d1410); for (const d of [2.2, 4.3]) for (const u of w > 7 ? [1, w - 1] : [.9]) R.table(u, d); R.spot(w * .5, 6.3, Math.PI).spot(w * .5 + .2, 5.3, Math.PI); },
  donuts(R, w) {
    bar(R, w * .18, w * .86, 0xff3b8d, [0xff8fb3, 0x7a4220, 0xfff3b0, 0x8fe0d0]); for (const u of w > 7 ? [1, w - 1] : [.9]) R.table(u, 2.6, .4, 0xff8fb3, 2, 0xfff3b0);
    const pts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * 6.2832; pts.push([w / 2 + Math.cos(a) * .62, 3.5 + Math.sin(a) * .62, DEPTH - .5, .32]); } R.c(0xe0a860, .7).limb(pts, 9); R.c(0xff5fa2, .25).limb(pts.map(p => [p[0], p[1], p[2] - .09, .28]), 9); R.spot(w * .5, 6.3, Math.PI); },
  pizza(R, w) {
    bar(R, w * .18, w * .86, 0xc50018, [0xe8b24c, 0xd94a2a]); menu(R, w, 0x1d1410); const u = w * .5; R.c(0x8a3a24, .8).ball(u, 1.05, 9.9, [1.1, 1.35, .9], 16).keep(u - 1.1, u + 1.1, 9, 11, 2).c(0xff7a1e, .5, 0, 3.2).box(u - .36, u + .36, 1.05, 1.42, 9.02, 9.08, 'f'); for (const d of [2.2, 4.3]) for (const e of w > 7 ? [1, w - 1] : [.9]) { R.table(e, d, .45, WHITE, 2, 0xc50018); R.c(0xe8b24c, .7).tube(e, d, .76, .79, .2, .2, 12).c(0xd9341e, .6).tube(e, d, .79, .795, .16, .16, 12); } R.spot(w * .4, 6.3, Math.PI); },
  burgers(R, w) {
    bar(R, w * .15, w * .88, 0xffd000, [0xd98a3a, 0xc97a2a]); const u = w / 2, d = 10.1; for (const [c, h, t, r] of [[0xc9823c, 3, .3, .85], [0x5a2a14, 3.3, .18, .88], [0xffc21e, 3.48, .06, .92], [0x3fae3a, 3.54, .08, .94], [0xd98f45, 3.62, .42, .84]]) R.c(c, .5).tube(u, d, h - .25, h - .25 + t, r, h > 3.6 ? r * .55 : r, 18);
    for (const q of [2.2, 4.3]) for (const e of w > 7 ? [1, w - 1] : [.9]) { R.table(e, q, .45, 0xe00018, 2, 0xffd000); R.c(0xd98a3a, .6).ball(e, .82, q, [.07, .05, .07]).c(0xffd000, .6).box(e + .12, e + .2, .76, .88, q - .04, q + .04); } R.picture(.02 + .1, Math.min(1.3, w * .2) + .1, 1.1, 1.1 + Math.min(2.4, w * .4), DEPTH - .05, 4, 8); R.spot(w * .5, 6.3, Math.PI).spot(w * .5 + .9, 6.1, Math.PI); },
  arcade(R, w) {
    const cab = (u, d, f, k) => { const c = FUN[k % 7], b = f > 0; R.c(0x0d0d14, .4).block(u - .36, u + .36, 0, 1.85, d - .38, d + .38).c(c, .4, 0, .8).box(u - .37, u - .33, .02, 1.87, d - .39, d + .39).box(u + .33, u + .37, .02, 1.87, d - .39, d + .39); const z0 = b ? d - .41 : d + .385; R.c(c, .3, 0, 1.6).box(u - .31, u + .31, 1.62, 1.8, z0, z0 + .025, b ? 'f' : 'b').c(FUN[(k + 3) % 7], .2, 0, .9).box(u - .28, u + .28, 1.05, 1.5, z0, z0 + .025, b ? 'f' : 'b').c(DARK, .4).box(u - .33, u + .33, .86, .95, b ? d - .6 : d + .36, b ? d - .36 : d + .6); };
    let k = 0; for (const d of [3, 6]) for (let u = .7; u < w - .5; u += .82) if (Math.abs(u - w / 2) > 1.05) { cab(u, d, 1, k++); R.r() < .3 && R.spot(u, d - 1, Math.PI); } for (let u = .7; u < w - .5; u += .82) cab(u, 10.3, 1, k++); R.spot(w / 2 + .2, 9.2, Math.PI); R.c(0xff2fa0, .4, 0, 2).box(0, .04, 3.2, 3.26, 0, DEPTH, 'r').c(0x22d3ff, .4, 0, 2).box(w - .04, w, 3.2, 3.26, 0, DEPTH, 'l'); },
  gaming(R, w) {
    for (const d of [3.2, 5.8]) for (const [a, b] of [[.3, w / 2 - 1], [w / 2 + 1, w - .3]]) { if (b - a < 1) continue; R.c(0x1b1e2e, .4).block(a, b, .7, .75, d - .35, d + .35).c(0x35ffd0, .4, 0, 1.6).box(a, b, .68, .7, d - .36, d - .34, 'fu'); for (let u = a + .55; u < b - .3; u += 1.1) { R.c(DARK, .3).box(u - .42, u + .42, .88, 1.36, d + .18, d + .22).c(FUN[R.r.int(2, 4)], .2, 0, 1).box(u - .4, u + .4, .9, 1.34, d + .175, d + .18, 'f').c(0x2a2d3c, .5).box(u - .22, u + .22, .75, .78, d - .2, d).c(0xff1f3d, .6).box(u - .26, u + .26, .42, .5, d - 1.05, d - .6).box(u - .26, u + .26, .5, 1.25, d - 1.15, d - 1.03).c(DARK, .4).tube(u, d - .82, 0, .42, .04, .04, 5, false); } }
    R.picture(w / 2 - Math.min(2.9, w * .4), w / 2 + Math.min(2.9, w * .4), 4.3 - Math.min(2.9, w * .4), 4.3, DEPTH - .04, 5, 11); R.c(0x12162a, .4).block(w / 2 - 1.6, w / 2 + 1.6, 0, .35, 8.6, 10.2).c(0x35ffd0, .4, 0, 2).box(w / 2 - 1.61, w / 2 + 1.61, .3, .34, 8.59, 10.21, 'flr'); R.staff.push([w / 2, 8.2, 0]); R.spot(w / 2 - .2, 7.2, Math.PI).spot(w / 2 + .5, 7.5, Math.PI + .2); },
  glasses(R, w) {
    const g = specs.bind(R); R.shelves('b', .3, w - .3, 7, .24, g, { hex: WHITE, rise: .3, from: .7 }); for (const s of ['l', 'r']) R.shelves(s, 2.8, 7.4, 7, .26, g, { hex: WHITE, rise: .3, from: .7 }); R.c(WHITE, .3).block(w / 2 - .9, w / 2 + .9, .0, .78, 4.6, 5.3).c(GOLD, .2, 1).tube(w / 2, 4.95, .78, 1, .02, .02, 6, false).c(0xdfe7ea, .03, .9).ball(w / 2, 1.2, 4.95, [.22, .22, .02], 16);
    const d = 10.55; R.c(0x111114, .2); for (const e of [-.75, .75]) { const p = []; for (let k = 0; k <= 14; k++) { const a = k / 14 * 6.2832; p.push([w / 2 + e + Math.cos(a) * .58, 3.65 + Math.sin(a) * .48, d, .07]); } R.limb(p, 6); } R.box(w / 2 - .2, w / 2 + .2, 3.7, 3.8, d - .05, d + .05); R.staff.push([w / 2 + .4, 5.8, 0]); R.spot(1.2, 4.6, -Math.PI / 2).spot(w / 2 - .5, 4, Math.PI); },
  homes(R, w) {
    for (const [u, d] of w > 7.5 ? [[w * .28, 4], [w * .72, 4], [w * .5, 7]] : [[w * .5, 5]]) { R.c(WHITE, .35).block(u - .8, u + .8, 0, .8, d - .6, d + .6).c(0x7fa06a, .9).box(u - .76, u + .76, .8, .82, d - .56, d + .56); for (let k = 0; k < 7; k++) { const p = u - .6 + k * .2, h = .3 + R.r() * .9, q = d - .3 + R.r() * .6; R.c([0xdfe7ea, 0xbcd2da, 0xf2eee4][k % 3], .15, .2).box(p - .07, p + .07, .82, .82 + h, q - .07, q + .07).c(0xffe3a0, .4, 0, 1.2).box(p - .072, p + .072, .82 + h * .5, .84 + h * .5, q - .072, q + .072); } }
    R.picture(w / 2 - Math.min(3, w * .42), w / 2 + Math.min(3, w * .42), 4.2 - Math.min(3, w * .42), 4.2, DEPTH - .03, 5, 5); for (const u of [1.1, w - 1.1]) R.c(0x00695a, .8).block(u - .6, u + .6, 0, .42, 9, 9.7).box(u - .6, u + .6, .42, .8, 9.6, 9.8); R.staff.push([w / 2 + .9, 8.4, .2]); R.spot(w * .5 + .1, 5.7, Math.PI); },
  cases(R, w) {
    const g = function (T, s, h, n, k) { this.c(FUN[(n * 7 + k * 3) % 8], .35); T.box(s - .045, s + .045, h + .02, h + .19, .02, .035, T.face); this.c(FUN[(n * 3 + k) % 7], .4); T.box(s - .025, s + .025, h + .07, h + .12, .035, .037, T.face); this.c(DARK, .2); T.box(s - .037, s - .012, h + .15, h + .18, .035, .037, T.face); }.bind(R), o = { hex: WHITE, rise: .24, from: .6, deep: .05, lit: false };
    R.shelves('b', .3, w - .3, 12, .13, g, { ...o, lit: false }); for (const s of ['l', 'r']) R.shelves(s, 2.2, 8, 10, .2, g, o); const u = w / 2; R.c(0x00b0d8, .3).block(u - .55, u + .55, 0, 2.3, 4.7, 4.95).c(DARK, .2).box(u - .44, u - .05, 1.85, 2.2, 4.68, 4.7).c(0xffffff, .4, 0, .5); for (const [a, b] of [[-.36, 2.1], [-.16, 2.1], [-.26, 1.96]]) R.ball(u + a, b, 4.68, [.06, .06, .02], 8); R.staff.push([w / 2, 9, 0]); R.spot(1, 4.4, -Math.PI / 2).spot(w - 1, 6, Math.PI / 2); },
  merch(R, w) {
    const tee = function (T, s, h, n, k) { this.c(MAXY[(n + k) % 4], .85); T.box(s - .17, s + .17, h, h + .1 + .04 * (n % 4), .05, .33); this.c(MAXY[(n + k + 2) % 4], .85); T.box(s - .17, s + .17, h + .1 + .04 * (n % 4), h + .13 + .04 * (n % 4), .05, .33); }.bind(R); R.shelves('b', .3, w - .3, 4, .42, tee, { hex: WHITE, rise: .42, from: .5 }); for (const s of ['l', 'r']) R.shelves(s, 4.6, 8, 4, .42, tee, { hex: WHITE, rise: .42 });
    R.rail(.25, Math.min(1.9, w * .3), 3.2, MAXY, .75); R.rail(w - Math.min(1.9, w * .3), w - .25, 3.2, MAXY, .75); const u = w / 2; R.c(0xe00018, .35).block(u - .7, u + .7, 0, .5, 4.6, 5.6).c(0xd99a6c, .6).ball(u, 1.1, 5.1, [.42, .5, .42], 16).c(0xe00018, .4).ball(u, 1.42, 5.1, [.46, .3, .46], 16).box(u - .36, u + .36, 1.36, 1.41, 4.35, 4.9).c(WHITE, .3).ball(u - .15, 1.18, 4.72, .09).ball(u + .15, 1.18, 4.72, .09).c(DARK, .2).ball(u - .15, 1.18, 4.64, .04).ball(u + .15, 1.18, 4.64, .04).c(0x5a1016, .5).ball(u, .9, 4.71, [.13, .14, .05]);
    R.picture(u - Math.min(1.7, w * .4), u + Math.min(1.7, w * .4), 4.45 - Math.min(1.7, w * .4), 4.45, DEPTH - .02, 5, 8); R.counter(w - 2.3, w - .5, 9.1, 9.6, 0xffd000); R.spot(u - 1.2, 5, Math.PI / 2).spot(1.3, 9.6, Math.PI).spot(w - 1.4, 8.5, Math.PI); },
  snacks(R, w) {
    const g = pack([0xe2571e, 0xffc21e, 0x1e2f6e, 0xe0305a, 0x21c77a], .2, .27, .09).bind(R); R.shelves('b', .3, w - .3, 5, .24, g, { hex: OAK }); for (const s of ['l', 'r']) R.shelves(s, 3.4, 8, 4, .26, g, { hex: OAK }); const u = w / 2; R.c(OAK, .6).block(u - .6, u + .6, 0, .5, 4.4, 5.6); for (let k = 0; k < 40; k++) { const a = k * 2.4, q = .5 * Math.sqrt(k / 40); R.c([0xffb52e, 0xf09a1e, 0xffcf5a][k % 3], .8).ball(u + Math.cos(a) * q, .55 + (.5 - q) * .9, 5 + Math.sin(a) * q, [.09, .05, .07], 5); } R.picture(u - 1.3, u + 1.3, 3.15, 4.45, DEPTH - .02, 5, 10); R.counter(w - 2.4, w - .5, 8.8, 9.3, 0xe2571e); R.spot(u + 1.1, 5, -Math.PI / 2).spot(1.3, 9.2, Math.PI); },
  chocolate(R, w) {
    const hues = [0xe00018, 0xffcf3d, 0x7b2c12, 0x1aa6ff], g = pack(hues, .12, .26, .05).bind(R); R.shelves('b', .3, w - .3, 5, .15, g, { hex: 0x4a2212 }); for (const s of ['l', 'r']) R.shelves(s, 3.2, 7.6, 4, .18, g, { hex: 0x4a2212 }); const u = w / 2; R.c(0x4a2212, .3).tube(u, 4.8, 0, .7, .9, .9, 20).keep(u - .9, u + .9, 3.9, 5.7); for (const [h, r] of [[.7, .7], [1.25, .48], [1.7, .28]]) R.c(0x3a1608, .12).tube(u, 4.8, h + .28, h + .34, r, r * 1.05, 18).tube(u, 4.8, h - .1, h + .28, r * .82, r, 18, false); R.c(0x3a1608, .12).tube(u, 4.8, 1.9, 2.3, .1, .05, 8);
    R.counter(w / 2 - 1, w / 2 + 1, 8, 8.6, 0x7b2c12, GOLD); R.spot(u + 1.3, 4.7, -Math.PI / 2); },
  studio(R, w) {
    const n = w > 8 ? 2 : 1; for (let k = 0; k < n; k++) { const a = n > 1 ? k * w / 2 + .3 : .4, b = a + (n > 1 ? w / 2 - .6 : w - 1.4), m = (a + b) / 2, c = [0xff8fb3, 0x12c9b8][k]; R.c(c, .8).box(a, b, 0, 3.4, DEPTH - .1, DEPTH - .02, 'f').box(a, b, .0, .03, 7.6, DEPTH - .1, 't').c([0xffd000, 0xff7a00][k], .8).block(m - .55, m + .55, 0, .45, 9.4, 10.1).box(m - .55, m + .55, .45, .95, 10, 10.15); R.staff.push([m - .1, 9, 0]);
      const p = []; for (let q = 0; q <= 14; q++) { const t = q / 14 * 6.2832; p.push([m + .5 + Math.cos(t) * .26, 1.6 + Math.sin(t) * .26, 6.6, .025]); } R.c(0xffffff, .4, 0, 5).limb(p, 5).c(DARK, .5).tube(m + .5, 6.6, 0, 1.34, .018, .018, 5, false).box(m + .44, m + .56, 1.5, 1.7, 6.6, 6.63).keep(m + .3, m + .7, 6.4, 6.8); R.spot(m - .3, 5.9, Math.PI);
      R.c(DARK, .5).tube(a + .3, 7, 0, 2, .02, .02, 5, false).c(0xffffff, .5, 0, 2.4).box(a + .02, a + .6, 2, 2.5, 7.1, 7.15, 'b'); }
    R.picture(w - 1.05, w - .1, 1.2, 3.1, 5.8, 4, 11); R.c(DARK, .5).box(w - 1.1, w - .05, 0, 3.15, 5.81, 5.88).keep(w - 1.1, w - .05, 5.75, 5.9, 2); R.rail(.3, 1.7, 2.6, FUN, .7); },
};
function menu(R, w, hex) { R.c(hex, .5).box(w * .2, w * .84, 2.5, 3.5, 7.2, 7.26, 'flrub'); const a = w * .24; for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) R.c(j ? 0xfff0d8 : 0xffc21e, .5, 0, 1.1).box(a + k * w * .2, a + k * w * .2 + w * (j ? .09 + .03 * ((j + k) % 3) : .1), 3.28 - j * .2, 3.34 - j * .2 + (j ? 0 : .04), 7.19, 7.2, 'f'); R.c(DARK, .5); for (const u of [w * .22, w * .82]) R.box(u - .01, u + .01, 3.5, R.high, 7.22, 7.24, 'flrb'); }
/** What the walls carry: the name over the back wall where no picture hangs, and on the side walls slats, a poster or a stripe. */
function walls(R, w, trade) {
  const a = Math.min(w * .5, 3.8) / 2; if (!['phones', 'homes', 'gaming', 'merch', 'snacks', 'studio', 'coffee', 'pizza', 'burgers', 'donuts'].includes(trade) && R.id !== 18) R.picture(w / 2 - a, w / 2 + a, 4.4 - a / 2 > 3.45 ? 4.4 - a / 2 : 3.45, 4.4, DEPTH - .02, 2, R.id);
  if (trade === 'donuts' || trade === 'burgers') R.picture(.3, .3 + a * 1.3, 3.5, 3.5 + a * .325, DEPTH - .02, 2, R.id);
  const bare = { fashion: [1, 0], gowns: [0, 2], coffee: [1, 4], donuts: [2, 5], pizza: [1, 7], burgers: [2, 8], phones: [0, 1], homes: [0, 3], merch: [2, 8], studio: [2, 9] }[trade]; if (!bare) return; const [kind, ad] = bare, accent = R.look[2];
  for (const s of ['l', 'r']) { const T = R.on(s); if (kind === 1) { R.c(0x9a6c44, .6); for (let k = 0; k < 46; k++) { const q = .25 + k * .235; T.box(q, q + .09, .02, 2.5 + .9 * Math.sin(k * .21 + R.seed % 7) ** 2, 0, .05); } } else if (kind === 2) { R.c(accent, .5); T.box(0, DEPTH, 0, .95, 0, .03, s === 'l' ? 'rt' : 'lt'); R.c(0xffffff, .5); for (let k = 0; k < 22; k++) for (let j = 0; j < 2; j++) if ((k + j) & 1) T.box(k * .5, k * .5 + .5, .95 + j * .25, 1.2 + j * .25, 0, .03, s === 'l' ? 'r' : 'l'); R.c(accent, .5); for (let k = 0; k < 22; k++) for (let j = 0; j < 2; j++) if (!((k + j) & 1)) T.box(k * .5, k * .5 + .5, .95 + j * .25, 1.2 + j * .25, 0, .03, s === 'l' ? 'r' : 'l'); } else { R.c(accent, .5); T.box(0, DEPTH, 2.9, 3.0, 0, .02, s === 'l' ? 'rt' : 'lt'); }
    // one poster, a different one on each side
    const n = s === 'l' ? ad : (ad + 3) % 12, d0 = 8.9, x = s === 'l' ? R.x0 + .09 : R.x0 + w - .09; R.c(0x15151a, .4); T.box(d0 - .05, d0 + 1.35, 1.25, 3.95, 0, .085); R.B.side(x, R.y + 1.3, R.y + 3.9, R.front - d0 - 1.3, R.front - d0, s === 'l' ? 1 : -1, 4, n); }
}
/** Turns a named shop's room over if its door is at the right, then hangs its pictures, which must never read backwards. */
function settle(R, w, from, tri, n) {
  const S = R.S, over = R.door > w / 2, c = 2 * R.x0 + w;
  if (over) {
    for (let k = from * 3; k < S.p.length; k += 3) { S.p[k] = c - S.p[k]; S.n[k] = -S.n[k]; } for (let k = tri; k < S.i.length; k += 3) { const q = S.i[k + 1]; S.i[k + 1] = S.i[k + 2]; S.i[k + 2] = q; }
    for (const q of R.solid) { const a = c - q.x1; q.x1 = c - q.x0; q.x0 = a; } for (const q of R.mark) { const a = w - q[1]; q[1] = w - q[0]; q[0] = a; } for (const l of [R.staff, R.spots]) for (const q of l) { q[0] = w - q[0]; q[2] = -q[2]; }
  }
  for (const [s, a, b, H0, h1, d] of R.logos) for (const [kind, h0, top] of [[6, H0, h1], [7, H0 - (b - a) / 4, H0]]) if (s === 'b') over ? R.picture(w - b, w - a, h0, top, d, kind, n) : R.picture(a, b, h0, top, d, kind, n); else { const left = (s === 'l') !== over; R.B.side(left ? R.x0 + .036 : R.x0 + w - .036, R.y + h0, R.y + top, R.front - b, R.front - a, left ? 1 : -1, kind, n); }
}
/** Something in the window on each side of the door. */
function window_(R, put) { for (let u = .6; u < R.w - .5; u += 1.05) if (Math.abs(u - R.door) > DOOR + .45) put(u); }

/** Builds one shop into S (surfaces), B (pictures) and G (glass quads). Returns { solid, staff, spots } with real frame x and z. */
/** The same shop from the next block, where its room is not built: flat bands in the colours of its floor, walls and lamps, over the painted
 *  window of the facade, so that the shop one walks up to is the one seen from afar. put(hex, glow) sets the surface. */
export function farShop(S, put, shop, y, seed, colours) {
  const look = OWN[shop.id] || LOOK[shop.trade], a = shop.x0 + WALL, b = shop.x1 - WALL, z = FRONT + .09, n = Math.max(2, Math.round((b - a) / 2)), r = rng(seed, 77);
  put(look[0], .22); S.front(a, b, y, y + .7, z); put(look[2], .5); S.front(a, b, y + .7, y + 3, z); put(look[1], .6); S.front(a, b, y + 3, y + 4, z); put(look[3], 1.5); S.front(a, b, y + 4, y + 4.25, z); put(look[1], .5); S.front(a, b, y + 4.25, y + HIGH, z);
  for (let k = 0; k < n * 2; k++) { const u = a + (b - a) * (k + .2 + .4 * r()) / (n * 2), h = .5 + r() * 1.3; put(k % 3 ? look[1] : colours[1], .45); S.front(u, u + .5, y + .7, y + .7 + h, z + .01); }
  put(0x0d0d10, 0); for (let k = 0; k <= n; k++) { const u = a + (b - a) * k / n; S.front(u - .04, u + .04, y, y + HIGH, z + .02); } S.front(a, b, y + 3, y + 3.08, z + .02); put(colours[0], .05); S.front(a, b, y + HIGH, y + shop.open, z);
}
export function buildShop(S, B, G, shop, y, seed, colours) {
  const R = new Room(S, B, G, shop, y, seed), w = R.w, look = R.look = shop.look || OWN[shop.id] || LOOK[shop.trade], x0 = R.x0, x1 = x0 + w, from = S.p.length / 3, z = d => R.front - d, half = shop.half ?? DOOR; R.light = new THREE.Color(look[3]);
  // floor in small squares, so that it can darken under things; walls and ceiling in strips
  const nu = Math.round(w / .5), nd = Math.round(DEPTH / .5), floor0 = S.p.length / 3; const own = BRAND[shop.trade], more = look[4] || {}, fl = more.rough ?? (shop.trade === 'coffee' ? .5 : ['arcade', 'gaming', 'shoes', 'perfume'].includes(shop.trade) ? .2 : .36); for (let i = 0; i < nu; i++) for (let j = 0; j < nd; j++) S.set((i + j) & 1 && more.floor2 || look[0], fl).flat(x0 + w * i / nu, x0 + w * (i + 1) / nu, z(DEPTH * (j + 1) / nd), z(DEPTH * j / nd), y + .012); const floor1 = S.p.length / 3;
  const H = [0, .5, 1.6, 3.4, R.high]; for (let k = 0; k < 4; k++) { S.set(look[1], .7); for (let j = 0; j < 4; j++) { S.side(x0, y + H[k], y + H[k + 1], z(DEPTH * (j + 1) / 4), z(DEPTH * j / 4), 1); S.side(x1, y + H[k], y + H[k + 1], z(DEPTH * (j + 1) / 4), z(DEPTH * j / 4), -1); } S.set(look[2], .6); for (let j = 0; j < 3; j++) S.front(x0 + w * j / 3, x0 + w * (j + 1) / 3, y + H[k], y + H[k + 1], z(DEPTH)); }
  S.set(more.ceil ?? (['arcade', 'gaming', 'shoes', 'perfume'].includes(shop.trade) ? 0x0c0c12 : 0xe9e6e0), .8); S.flat(x0, x1, z(DEPTH), z(0), y + R.high, -1); S.set(0xffffff, .5, 0, 3.2); const nl = Math.max(2, Math.round(w / 2.4)); for (let k = 0; k < nl; k++) { const u = x0 + w * (k + .5) / nl; S.box(u - .06, u + .06, y + R.high - .05, y + R.high, z(DEPTH - .6), z(.5), 'flrub'); }
  const shell = S.p.length / 3, tri = S.i.length; FIT[shop.trade](R, w); if (shop.bare) { /* its walls are dressed by its own fit-out */ } else if (own === undefined) walls(R, w, shop.trade); else settle(R, w, shell, tri, own);
  // the front: a fascia in the shop's colour up to the old opening, posts, and glass either side of an open doorway
  const inside = S.p.length / 3, du = R.door, a = x0 + du - half, b = x0 + du + half; S.set(colours[0], .35, .1); const top = y + shop.open; S.front(x0, x1, y + R.high - .05, top, R.front + .03); S.flat(x0, x1, z(.1), R.front + .03, y + R.high - .05, -1); S.set(0x0d0d10, .35, .5); for (const u of [x0, a - .06, b, x1 - .06]) S.box(u, u + .06, y, y + R.high - .05, R.front - .08, R.front + .05, 'flrb'); S.box(x0, x1, y + 3, y + 3.07, R.front - .06, R.front + .04, 'fbtu');
  for (const [p, q] of [[x0 + .06, a - .06], [b + .06, x1 - .06]]) { if (q - p < .1) continue; S.set(0x0d0d10, .35, .5); S.box(p, q, y, y + .12, R.front - .05, R.front + .03, 'fbt'); const n = Math.max(1, Math.round((q - p) / 2)); for (let k = 1; k < n; k++) S.box(p + (q - p) * k / n - .02, p + (q - p) * k / n + .02, y + .12, y + R.high, R.front - .05, R.front + .03, 'flrb'); G.push([p, q, y + .12, y + 3, R.front], [p, q, y + 3.07, y + R.high - .05, R.front]); R.solid.push({ x0: p - .06, x1: q + .06, y0: y, y1: y + R.high, z0: R.front - .08, z1: R.front + .04 }); }
  G.push([a, b, y + 3.07, y + R.high - .05, R.front]);
  // light at every corner: by the way it faces, its height, and what stands near
  const L = S.L ??= []; while (L.length < S.p.length / 3) L.push(0);
  for (let k = from; k < S.p.length / 3; k++) {
    const nx = S.n[k * 3], ny = S.n[k * 3 + 1], nz = S.n[k * 3 + 2], h = S.p[k * 3 + 1] - y, u = S.p[k * 3] - x0, d = R.front - S.p[k * 3 + 2]; let l = .62 + .3 * ny + .08 * nz - .04 * Math.abs(nx);
    if (k >= floor0 && k < floor1) { let o = 1; for (const [p, q, e, f] of R.mark) { const g = Math.hypot(Math.max(p - u, 0, u - q), Math.max(e - d, 0, d - f)); if (g < .8) o *= .42 + .58 * Math.min(1, g / .8); } l *= Math.max(.28, o) * (.72 + .28 * Math.min(1, Math.min(u, w - u, DEPTH - d) / .9)); }
    else if (k < shell) l *= (.66 + .34 * Math.min(1, h / .5)) * (.8 + .2 * Math.min(1, (R.high - h) / 1.2)) * (d > DEPTH - .1 || ny < -.5 ? .95 : 1);
    else if (k < inside) l *= .7 + .3 * Math.min(1, h / .7); else l = -1;      // what faces the street takes the light of the street
    L[k] = l;
  }
  const C = S.T ??= []; while (C.length < S.p.length) C.push(1); for (let k = from; k < S.p.length / 3; k++) { C[k * 3] = R.light.r; C[k * 3 + 1] = R.light.g; C[k * 3 + 2] = R.light.b; }
  const at = ([u, d, yaw]) => [x0 + u, z(d), yaw]; return { x0: shop.x0, x1: shop.x1, trade: shop.trade, solid: R.solid, staff: R.staff.map(at), spots: R.spots.map(at), door: shop.door };
}
export function shopGeometry(S) { const g = S.geometry(); g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(S.L), 1)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(S.T), 3)); return g; }
export function glassGeometry(G) { const p = [], n = [], i = []; for (const [a, b, c, d, z] of G) { const k = p.length / 3; p.push(a, c, z, b, c, z, b, d, z, a, d, z); for (let j = 0; j < 4; j++) n.push(0, 0, 1); i.push(k, k + 1, k + 2, k, k + 2, k + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(i); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }

/** One plain shader for every shop: colour times the light worked out above, daylight near the glass, and the strips of the
 *  ceiling mirrored in whatever is smooth. */
export const shopMaterial = () => shaderMaterial({ uniforms: {},
  vertexShader: 'attribute vec3 color, aT; attribute vec4 aS; attribute float aL; varying vec3 vP, vN, vC, vT; varying vec4 vS; varying float vL, vH; void main(){ vC = color; vT = aT; vS = aS; vL = aL; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vH = mod(position.y + 2., 100.) - 2.; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */`varying vec3 vP, vN, vC, vT; varying vec4 vS; varying float vL, vH;
    void main(){ vec3 N = normalize(vN), V = normalize(vP - cameraPosition); float depth = max(abs(vP.z) - 44.06, 0.), day = 1. - uNight; vec3 sky = uSkyAmb * .5 + uBounce.rgb * .35, lamp = vT * mix(1.05, .78, uNight), c;
      if (vL < 0.) c = vC * (sky * day + vec3(.30, .25, .2) * mix(.35, 1., uNight));
      else {
        float rough = vS.x, metal = vS.y; c = vC * (1. - .6 * metal) * (lamp * vL + sky * day * .9 * exp(-depth * .38));
        vec3 R = reflect(V, N); float up = max(R.y, .02), fres = mix(.045, 1., pow(1. - clamp(-dot(V, N), 0., 1.), 5.)), gl = 1. - smoothstep(.1, .55, rough);      // ceiling strips 2.4 m apart
        float x = vP.x + uOriginX + R.x / up * (4.5 - vH), wide = .1 + rough * 1.6, s = abs(fract(x / 2.4) - .5) * 2.4, strip = (1. - smoothstep(wide * .3, wide, s)) * step(.03, R.y) * .12 / wide;
        vec3 env = lamp * (.22 + .3 * max(R.y, 0.)) + lamp * strip * 3.2; c += env * mix(vec3(fres), vC, metal) * gl; }
      gl_FragColor = vec4(c + vC * vS.z, 1.); }` });
