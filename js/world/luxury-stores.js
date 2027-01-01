// The ten maisons of Lantern Row. Each is an invented house with a facade of its own design,
// 14 m high, standing on the building line of level 2, north side. Names and designs are ours.
//
// A facade is built between ZP (its main plane, 1.2 m in front of the building line, which hides
// the ordinary shopfront and the small relief above it) and ZF (the front of its relief). Below
// 5.5 m openings may run back to the building line; above that nothing goes behind ZP.
import { KIND } from './luxury-kit.js';
import { hash } from '../core/rng.js';

export const Y = 200, H = 14, ZB = -44, ZP = -42.8, ZF = -42.2, ZG = -43.45, ZD = ZB + .12;
const h01 = (...n) => hash(...n) / 4294967296, TAU = Math.PI * 2;
const DARK = 0x3a2d23, BRONZE = 0x6a4a30, WARM = 0xffc98a;

// Rooms behind the glass (see luxury-materials.js for the kinds)
const room = (o, seed) => ({ d: 7, wall: 0xd9cdbb, accent: 0x8a2d2d, back: 0, seed, ...o });
const R = {
  couture: (acc, s) => room({ d: 8, a: [4, 2.5], b: [4, 3.2], back: 3, accent: acc, wall: 0xe4dacb }, s),
  bags: (acc, s) => room({ d: 7, a: [1, 1.45], b: [4, 3.6], back: 2, accent: acc }, s),
  shoes: (acc, s) => room({ d: 6, a: [2, 1.05], b: [1, 2.2], back: 2, accent: acc }, s),
  jewels: (acc, s) => room({ d: 6, a: [3, 1.75], b: [7, 3.1], back: 0, accent: acc, wall: 0x8e8478 }, s),
  watches: (acc, s) => room({ d: 5.5, a: [3, 1.9], b: [0, 2], back: 1, accent: acc, wall: 0x5b4636 }, s),
  car: (acc, s, w) => room({ d: 10, a: [0, 2], b: [5, w], back: 4, accent: acc, wall: 0xcfcac2 }, s),
  perfume: (acc, s) => room({ d: 6, a: [6, .85], b: [7, 2.9], back: 2, accent: acc, wall: 0xe9e1d2 }, s),
  hall: (acc, s, w) => room({ d: 11, a: [0, 2], b: [7, Math.max(2.6, w * .5)], back: 4, accent: acc, wall: 0xdccfba }, s),
};

/** A display window: a reveal from the facade plane back to the glass, and the pane. */
function vitrine(S, G, x0, x1, y0, y1, rm, zf = ZP, zg = ZG, frame = DARK) {
  S.set(frame, .45, .35, 0, KIND.BRONZE); S.reveal(x0, x1, Y + y0, Y + y1, zf, zg);
  G.front(x0, x1, Y + y0, Y + y1, zg, rm);
}
/** An entrance: a lined recess from zf back to the doors, a strip of light in its soffit, glass doors with bronze stiles. */
function portal(S, G, st, x0, x1, h, lining, rm, zf = ZP, kind = KIND.BRONZE, glow = 2.4, part = null, from = 0) {      // part, from: see Glass.share
  S.set(lining, .38, kind === KIND.GOLD ? 1 : .75, 0, kind); S.reveal(x0, x1, Y, Y + h, zf, ZD, false);
  S.set(WARM, .5, 0, glow); S.flat(x0 + .25, x1 - .25, zf - .42, zf - .3, Y + h - .004, -1);
  S.set(0x2a2119, .3, .85, 0, KIND.BRONZE);
  const c = (x0 + x1) / 2, dh = Math.min(h, 3.3);
  for (const x of [x0 + .05, c, x1 - .05]) S.box(x - .045, x + .045, Y, Y + h, ZD, ZD + .09, 'flr');
  if (h > dh + .4) S.box(x0, x1, Y + dh, Y + dh + .09, ZD, ZD + .09, 'ftu');
  S.set(0xb88a4e, .25, 1, 0, KIND.GOLD); for (const e of [-1, 1]) S.box(c + e * .2 - .02, c + e * .2 + .02, Y + .85, Y + 2.05, ZD + .1, ZD + .15, 'flrtu');
  if (part) G.share(x0, x1, Y, Y + h, ZD, rm, part, from); else G.front(x0, x1, Y, Y + h, ZD, rm);
  st.doors.push([x0, x1]);
}
/** What is left of x0..x1 once the gaps [[g0, g1], ...] are taken out. */
function minus(x0, x1, gaps) {
  let out = [[x0, x1]];
  for (const [g0, g1] of gaps) out = out.flatMap(([p0, p1]) => p1 <= g0 || p0 >= g1 ? [[p0, p1]] : [[p0, Math.min(p1, g0)], [Math.max(p0, g1), p1]].filter(e => e[1] - e[0] > 1e-3));
  return out;
}
/** The wordmark, as a card a little in front of the wall at z. */
const word = (st, x, y, h, z, tint = [1, .86, .62]) => st.words.push({ x, y: Y + y, h, z: z + .05, tint });

// ---------------------------------------------------------------- the ten facades
// Each: (S skin, G glass, st = { a, b, c, w, i, doors, words, ledges, solid: [[x0, x1, z front], ...] where it stands further out than ZP }, lod)

/** ORSÈNE: a pleated bronze veil, lifted like a curtain over the door, a lit wall behind the lift. */
function orsene(S, G, st, lod) {
  const { a, b, c } = st, acc = 0x7d1f2b;
  S.set(0x5b4230, .45, .4, 0, KIND.BRONZE); S.wall(a, b, Y, Y + 5.4, ZP, [[c - 2.2, c + 2.2, Y - 1, Y + 4.6], [a + 1.6, c - 4.2, Y + .5, Y + 4.1], [c + 4.2, b - 1.6, Y + .5, Y + 4.1]]);
  S.front(a, b, Y + 5.4, Y + H, ZP + .02);
  const hem = u => 5.0 + 3.6 * Math.exp(-(((u - c) / 4.6) ** 2));
  S.set(0xffb566, .8, 0, .55); S.front(c - 7.5, c + 7.5, Y + 5.4, Y + 9, ZP + .04);                      // the lantern behind the lift
  vitrine(S, G, a + 1.6, c - 4.2, .5, 4.1, R.couture(acc, st.i)); vitrine(S, G, c + 4.2, b - 1.6, .5, 4.1, R.couture(acc, st.i + 20));
  portal(S, G, st, c - 2.2, c + 2.2, 4.6, 0x5a3f28, R.hall(acc, st.i + 40, 4.4));
  const p = lod ? 1.5 : .75, n = Math.round((b - a) / p), dz = ZF - ZP - .1;
  for (let k = 0; k < n; k++) {
    const u0 = a + (b - a) * k / n, u1 = a + (b - a) * (k + 1) / n, z0 = ZP + .1 + (k & 1 ? dz : 0), z1 = ZP + .1 + (k & 1 ? 0 : dz);
    S.set(k & 1 ? 0x8a6038 : 0x6d4a2c, .34, .9, 0, KIND.BRONZE); S.quad([u0, Y + hem(u0), z0], [u1, Y + hem(u1), z1], [u1, Y + H, z1], [u0, Y + H, z0]);
  }
  word(st, c, 4.82, 0.54, ZP);
}

/** VAELIS: courses of cast-glass blocks, each set a little forward or back, every block lit from its bed joint; a corbelled doorway. */
function vaelis(S, G, st, lod) {
  const { a, b, c } = st, acc = 0x1f6f78, ch = H / 12, len = lod ? 4.5 : 2.25, wt = 4 * ch - .04;
  const holes = [[c - 1.6, c + 1.6, Y - 1, Y + 4 * ch], [a + 2.3, c - 5.3, Y + .4, Y + wt], [c + 5.3, b - 2.3, Y + .4, Y + wt]];
  S.set(0xffe2b4, .7, 0, .5); S.wall(a, b, Y, Y + H, ZP, holes);                                        // the light in the joints
  vitrine(S, G, a + 2.3, c - 5.3, .4, wt, R.perfume(acc, st.i), ZP, ZG, 0xcfd8d4); vitrine(S, G, c + 5.3, b - 2.3, .4, wt, R.jewels(acc, st.i + 9), ZP, ZG, 0xcfd8d4);
  portal(S, G, st, c - 1.6, c + 1.6, 4 * ch, 0xcfd8d4, R.hall(acc, st.i + 40, 3.2), ZP, KIND.PLAIN);
  for (let j = 0; j < 12; j++) {
    const y0 = Y + j * ch, y1 = y0 + ch - .03, step = j < 4 ? 2.6 - j * .34 : 0;
    const gaps = j < 4 ? [[c - step, c + step], [a + 2.3, c - 5.3], [c + 5.3, b - 2.3]] : [];
    for (let x = a - (j & 1 ? len / 2 : 0); x < b; x += len) for (const [x0, x1] of minus(Math.max(a, x), Math.min(b, x + len - .04), gaps)) {
      if (x1 - x0 < .3) continue;
      const q = h01(st.i, j, Math.round(x * 8)), zf = ZP + .14 + .44 * q, g = .3 + .55 * h01(j, Math.round(x * 8), 5);
      S.set(q > .8 ? 0xe9efe6 : q > .4 ? 0xd3e7e2 : 0xbfdcd9, .2 + .15 * q, 0, g * .6, KIND.CASTGLASS);
      S.frontGlow(x0, x1, y0, y1, zf, g * 2.1, g * .5); S.box(x0, x1, y0, y1, ZP, zf, lod ? 't' : 'lrtu');
    }
  }
  word(st, c, 4 * ch + .42, 0.51, ZP + .6, [.05, .04, .03]);
}

/** Where the door and the window of Travère are (bay-local x of their middles), and the painted rooms in them. */
export const TRAVERE = {
  get slot() { const q = MAISONS.at(-1); return q.a + (q.b - q.a) * .36; }, get door() { const q = MAISONS.at(-1); return q.a + (q.b - q.a) * .74; },
  win: { w: 5.6, y0: .45, top: 12.2 }, way: { w: 3.3, top: 7.6 },
  /** Half the width of an opening between two curtains at height y. */
  half: (o, y) => o.w * (1 - Math.min(1, Math.max(0, y) / o.top) ** 2.2),
  slotRoom: i => room({ d: 6, a: [4, 1.8], b: [1, 3.4], back: 3, accent: 0x1f6b4f, wall: 0xe6dccb, lux: 1.35 }, i), doorRoom: i => R.bags(0x6b3d1e, i + 40),
};
/** TRAVÈRE: a curtain of stone, fourteen metres high, drawn open like a tent over one great window and again over the door; gilded hems, and a lining of green lacquer. */
function travere(S, G, st, lod) {
  const { a, b } = st, T = TRAVERE, us = T.slot, up = T.door, rows = lod ? 7 : 18;
  // three lengths of cloth: x of their two edges at height y, and the number of folds
  const cloths = [[() => a, y => us - T.half(T.win, y), 13, 0, 1], [y => us + T.half(T.win, y), y => up - T.half(T.way, y), 11, 1, 1], [y => up + T.half(T.way, y), () => b, 10, 1, 0]];
  const edge = y => ZP + .1 + .42 * (1 - y / H) ** 1.5 + .62;
  for (const [x0, x1, folds, open0, open1] of cloths) {
    const n = folds * (lod ? 4 : 9), fold = (s, y) => { const g = Math.min(1, s * 8, (1 - s) * 8), p = folds * s + g * (.26 * Math.sin(s * 23 + y * .22) + .17 * Math.sin(s * 47 + 2 + y * .1)), w = p - Math.floor(p), q = w < .62 ? .5 - .5 * Math.cos(Math.PI * w / .62) : .5 + .5 * Math.cos(Math.PI * (w - .62) / .38), k = Math.sin((Math.floor(p) + folds) * 12.9898) * 43758.5453; return q ** 1.15 * (.62 + .38 * (k - Math.floor(k))); };      // no two folds alike, each leaning a little
    const roll = s => Math.max(open0 ? Math.exp(-((s * folds / .55) ** 2)) : 0, open1 ? Math.exp(-(((1 - s) * folds / .55) ** 2)) : 0);
    const P = (s, y) => { const f = fold(s, y), e = roll(s), ease = (g, k) => { let m = 0; for (let j = -2; j <= 2; j++) m += g(y + j * .8) / 5; return g(y) * k + m * (1 - k); }, near = s < .5 ? e : 0, far = s < .5 ? 0 : e, l = ease(x0, near), r = ease(x1, far), z = ZP + .1 + .42 * (1 - y / H) ** 1.5 + (.50 + .22 * (1 - y / H)) * f; return [l + (r - l) * s, Y + y, z + (edge(y) - z) * e]; };
    S.set(0xecdcc0, .78, 0, 0, KIND.PLAIN); const first = S.p.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) {
      const s = i / n, y = H * (j / rows), e = .004, A = P(Math.max(0, s - e), y), B = P(Math.min(1, s + e), y), C = P(s, Math.max(0, y - .05)), D = P(s, Math.min(H, y + .05)), p = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], q = [D[0] - C[0], D[1] - C[1], D[2] - C[2]], m = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], k = Math.hypot(...m) || 1, f = Math.max(fold(s, y), roll(s));
      S.vertC(P(s, y), m.map(w => w / k), .26 + .74 * f ** .75, .30 * Math.exp(-y / 3.2) * (.1 + .9 * f) + .15 * f + .16 * Math.exp(-(H - y) / 2.5) * f);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const c = first + j * (n + 1) + i, d = c + n + 1; S.i.push(c, c + 1, d + 1, c, d + 1, d); }
  }
  // the hems: a gilded border along each opening, and behind it the lining, back to the glass
  for (const [o, c, back] of [[T.win, us, ZP + .03], [T.way, up, ZP + .01]]) for (const e of [-1, 1]) {
    const k = lod ? 8 : 22; for (let j = 0; j < k; j++) { const y0 = o.top * .995 * (j / k), y1 = o.top * .995 * ((j + 1) / k), X = y => c + e * T.half(o, y), t = .13, z0 = edge(y0) + .02, z1 = edge(y1) + .02, A = [X(y0) + e * t, Y + y0, z0], B = [X(y0) - e * .02, Y + y0, z0], C = [X(y1) - e * .02, Y + y1, z1], D = [X(y1) + e * t, Y + y1, z1];
      S.set(0xb88a4e, .28, 1, .06, KIND.GOLD); e < 0 ? S.quad(A, B, C, D) : S.quad(B, A, D, C);
      S.set(0x10452f, .42, 0, .26, KIND.PLAIN); const E = [B[0], B[1], back], F = [C[0], C[1], back]; e < 0 ? S.quad(B, E, F, C) : S.quad(E, B, C, F); }
  }
  S.set(0x10452f, .42, 0, .26, KIND.PLAIN); S.front(us - 1.3, us + 1.3, Y + 11.95, Y + 13, ZP + .025);                                // the lining closes the tip of the tent
  S.set(0xb88a4e, .28, 1, .06, KIND.GOLD); { const z = edge(T.win.top) + .04, y = Y + T.win.top; S.quad([us, y - .3, z], [us + .2, y + .02, z], [us, y + .42, z], [us - .2, y + .02, z], [0, 0, 1]); }      // and a gilded stud pins it
  if (lod) G.front(us - T.win.w, us + T.win.w, Y + T.win.y0, Y + 12, ZP + .02, T.slotRoom(st.i));                                // near by, interior-travere.js fills the window and the door
  S.set(0x10452f, .42, 0, .2, KIND.PLAIN); S.flat(us - T.win.w, us + T.win.w, ZP - .02, ZP + .9, Y + T.win.y0, 1); S.set(0x5b4230, .4, .7, 0, KIND.BRONZE); S.front(us - T.win.w, us + T.win.w, Y, Y + T.win.y0, ZP + .9);
  S.set(0x0e3b29, .42, 0, .14, KIND.PLAIN); S.wall(up - T.way.w, up + T.way.w, Y, Y + T.way.top, ZP, [[up - 2.4, up + 2.4, Y - 1, Y + 3.1]]);
  if (lod) portal(S, G, st, up - 2.4, up + 2.4, 3.1, 0x4a3524, T.doorRoom(st.i));
  else { S.set(0x4a3524, .38, .75, 0, KIND.BRONZE); S.reveal(up - 2.4, up + 2.4, Y, Y + 3.1, ZP, ZD, false); S.set(WARM, .5, 0, 2.4); S.flat(up - 2.15, up + 2.15, ZP - .42, ZP - .3, Y + 3.096, -1); st.doors.push([up - 2.4, up + 2.4]); }
  st.solid.push([a, up - T.way.w, edge(0)], [up + T.way.w, b, edge(0)]);
  word(st, up, 3.72, .74, ZP + .03, [1.5, 1.12, .6]);
}

/** LUMEYRA: a lantern of warm light behind two layers of woven stainless bands, over a floor of clear glass. */
function lumeyra(S, G, st, lod) {
  const { a, b, c } = st, acc = 0xb8923c, y0 = 4.9;
  for (let k = 0; k < 6; k++) { const t = (k + .5) / 6, g = .55 + 1.0 * Math.sin(t * Math.PI); S.set(0xffd9a0, .8, 0, g); S.front(a, b, Y + y0 + (H - y0) * k / 6, Y + y0 + (H - y0) * (k + 1) / 6, ZP + .02); }
  const wd = lod ? .34 : .2, p = lod ? 1.9 : .95, hh = H - y0 - .3;
  for (const s of [1, -1]) {
    S.set(s > 0 ? 0xd6dade : 0xb9bec4, .22, 1, 0, KIND.MIRROR); const z = ZP + (s > 0 ? .5 : .42);
    for (let xk = a - hh - 1; xk < b + hh + 1; xk += p) {
      const ya = s > 0 ? Math.max(0, a + .3 - xk) : Math.max(0, xk + wd - (b - .3)), yb = s > 0 ? Math.min(hh, b - .3 - wd - xk) : Math.min(hh, xk - (a + .3)); if (yb - ya < .2) continue;
      const X = y => xk + s * y; S.quad([X(ya), Y + y0 + ya, z], [X(ya) + wd, Y + y0 + ya, z], [X(yb) + wd, Y + y0 + yb, z], [X(yb), Y + y0 + yb, z], [0, 0, 1]);
    }
  }
  S.set(0x9aa0a6, .3, .95, 0, KIND.MIRROR);                               // the frame of the mesh, and the beam over the glass floor
  S.box(a, b, Y + H - .3, Y + H, ZP, ZP + .6, 'fu'); S.box(a, b, Y + y0 - .4, Y + y0, ZP, ZP + .6, 'ftu'); S.box(a, a + .3, Y + y0, Y + H - .3, ZP, ZP + .6, 'fr'); S.box(b - .3, b, Y + y0, Y + H - .3, ZP, ZP + .6, 'fl');
  S.set(DARK, .45, .4, 0, KIND.BRONZE); S.wall(a, b, Y, Y + y0 - .4, ZP, [[a + .5, c - 2.6, Y + .3, Y + y0 - .6], [c + 2.6, b - .5, Y + .3, Y + y0 - .6], [c - 1.9, c + 1.9, Y - 1, Y + 4.1]]);
  vitrine(S, G, a + .5, c - 2.6, .3, y0 - .6, R.jewels(acc, st.i), ZP, ZG, 0x9aa0a6); vitrine(S, G, c + 2.6, b - .5, .3, y0 - .6, R.jewels(acc, st.i + 11), ZP, ZG, 0x9aa0a6);
  portal(S, G, st, c - 1.9, c + 1.9, 4.1, 0x8d9399, R.hall(acc, st.i + 40, 3.8), ZP, KIND.MIRROR);
  if (!lod) { S.set(0xaeb4ba, .25, 1, 0, KIND.MIRROR); for (let x = a + .5 + 4.4; x < c - 3; x += 4.4) for (const e of [x, 2 * c - x]) S.box(e - .05, e + .05, Y + .3, Y + y0 - .6, ZG, ZG + .12, 'flr'); }
  word(st, c, 4.53, .34, ZP + .6, [.12, .13, .15]);
}

/** ASTRELL: a folded prow of mirror-polished steel over a low band of dark glass. */
function astrell(S, G, st, lod) {
  const { a, b, w } = st, acc = 0x1c2b4a, yb = 4.3, zp = ZP + .05, px0 = a + 2.4, px1 = a + 6.6;
  const A = [a, Y + yb, zp], B = [b, Y + yb, zp], C = [b, Y + H, zp], D = [a, Y + H, zp], E = [a + w * .62, Y + yb, -41.85], F = [a + w * .4, Y + H, ZF - .1], M1 = [a + w * .24, Y + 9.6, ZP + .3], M2 = [a + w * .83, Y + 8.2, ZP + .22];
  S.set(0xd6dce4, .37, 1, 0, KIND.MIRROR);                               // satin-polished, not a perfect mirror: the canyon shows in it as soft light, not as its windows
  for (const [p, q, r] of [[A, E, M1], [E, F, M1], [F, D, M1], [D, A, M1], [E, B, M2], [B, C, M2], [C, F, M2], [F, E, M2]]) S.tri(p, q, r);
  S.set(0xffd2a0, .6, 0, 1.3); S.tri(A, B, E);                             // the lit underside of the fold
  S.set(0x16181b, .32, .85, 0, KIND.MIRROR); S.wall(a, b, Y, Y + yb, ZP - .02, [[px0, px1, Y - 1, Y + 3.5], [a + 8.2, b - 1.2, Y + .55, Y + 3.5]]);
  vitrine(S, G, a + 8.2, b - 1.2, .55, 3.5, R.watches(acc, st.i), ZP - .02, ZG, 0x16181b);
  portal(S, G, st, px0, px1, 3.5, 0x1d2024, R.hall(acc, st.i + 40, 4.2), ZP - .02, KIND.MIRROR);
  word(st, a + w * .66, 3.78, 0.42, ZP - .02, [.92, .95, 1]);
}

/** NACRELLE: a skin of glazed ceramic scales that turns from teal to pearl and rose, over three white arches. */
function nacrelle(S, G, st, lod) {
  const { a, b, c } = st, acc = 0xb35a6e, top = 6.0;
  const arches = [[c, 2.3, 3.0, 2.3, true], [a + 6.2, 3.4, 2.5, 1.7, false], [b - 6.2, 3.4, 2.5, 1.7, false]];
  S.set(0xf1ede4, .32, 0, 0, KIND.MARBLE);
  let x = a; for (const [uc, hw] of [...arches].sort((p, q) => p[0] - q[0])) { S.front(x, uc - hw, Y, Y + top, ZP); x = uc + hw; } S.front(x, b, Y, Y + top, ZP);
  for (const [uc, hw, sp, rise, door] of arches) {
    const n = lod ? 6 : 12, arc = u => sp + rise * Math.sqrt(Math.max(0, 1 - ((u - uc) / hw) ** 2)), zb = door ? ZD : ZG;
    for (let k = 0; k < n; k++) {
      const u0 = uc - hw + 2 * hw * k / n, u1 = u0 + 2 * hw / n;
      S.set(0xf1ede4, .32, 0, 0, KIND.MARBLE); S.quad([u0, Y + arc(u0), ZP], [u1, Y + arc(u1), ZP], [u1, Y + top, ZP], [u0, Y + top, ZP], [0, 0, 1]);
      S.set(0xcdb489, .3, .9, 0, KIND.GOLD); S.quad([u0, Y + arc(u0), zb], [u1, Y + arc(u1), zb], [u1, Y + arc(u1), ZP], [u0, Y + arc(u0), ZP]);
    }
    S.side(uc - hw, Y + (door ? 0 : .45), Y + sp, zb, ZP, 1); S.side(uc + hw, Y + (door ? 0 : .45), Y + sp, zb, ZP, -1);
    if (door) { G.front(uc - hw, uc + hw, Y, Y + sp + rise, ZD, R.hall(acc, st.i + 40, 2 * hw)); st.doors.push([uc - hw, uc + hw]); S.set(0x8f7650, .3, .9, 0, KIND.GOLD); for (const e of [-hw + .05, 0, hw - .05]) S.box(uc + e - .04, uc + e + .04, Y, Y + sp + rise * (e ? .2 : 1), ZD, ZD + .08, 'flr'); S.set(WARM, .5, 0, 2.2); S.flat(uc - .9, uc + .9, ZP - .45, ZP - .33, Y + sp + rise - .06, -1); }
    else { S.set(0xf1ede4, .32, 0, 0, KIND.MARBLE); S.front(uc - hw, uc + hw, Y, Y + .45, ZP); S.flat(uc - hw, uc + hw, zb, ZP, Y + .45, 1); G.front(uc - hw, uc + hw, Y + .45, Y + sp + rise, zb, uc < c ? R.shoes(acc, st.i) : R.bags(acc, st.i + 7)); }
  }
  S.set(0x123a3d, .5, 0, 0); S.front(a, b, Y + top, Y + H, ZP + .02);
  const sw = lod ? 2 : 1, sh = lod ? 2.1 : 1.05, rp = lod ? 1.5 : .75, rows = Math.ceil((H - top) / rp);
  for (let j = 0; j < rows; j++) for (let u = a + (j & 1 ? sw / 2 : 0); u < b - sw * .4; u += sw) {
    const y0 = top + j * rp - .1, y1 = Math.min(H, y0 + sh), t = j / rows, q = h01(st.i, j, Math.round(u * 4)), x0 = Math.max(a, u), x1 = Math.min(b, u + sw), xm = (x0 + x1) / 2, zt = ZP + .08, zb = ZP + .46;
    const k = Math.min(1, Math.max(0, t * 1.1 + (q - .5) * .3)), col = [0x2a7d84, 0x4fa7a2, 0x9fd0c4, 0xe2efe6, 0xfbf6ec][Math.min(4, Math.floor(k * 5))];
    S.set(col, .12 + .08 * q, 0, 0, KIND.CERAMIC);
    const TL = [x0, Y + y1, zt], TR = [x1, Y + y1, zt], ML = [x0, Y + y0 + sh * .38, zb - .1], MR = [x1, Y + y0 + sh * .38, zb - .1], TIP = [xm, Y + y0, zb];
    S.tri(TL, ML, TIP); S.tri(TL, TIP, MR); S.tri(TL, MR, TR);
  }
  word(st, c, 5.52, 0.45, ZP, [.62, .5, .3]);
}

/** SOLENNE: deep timber fins whose front edge rises and falls in a slow wave, before a wall of glass. */
function solenne(S, G, st, lod) {
  const { a, b, c } = st, acc = 0x2d4a3a, p = lod ? 1.1 : .55, seg = lod ? 2 : 7, th = lod ? .16 : .09, ph = 4.5, pw = 2.5;
  const zf = (u, y) => ZP + .16 + .46 * (.5 + .5 * Math.sin(u * .5 + y * .42 + st.i));
  const ground = R.bags(acc, st.i), size = [b - a, 4.7];                     // one room behind both windows and the door between them
  G.share(a, c - pw, Y, Y + 4.7, ZP + .02, ground, [0, 0, ...size], 0); G.share(c + pw, b, Y, Y + 4.7, ZP + .02, ground, [c + pw - a, 0, ...size], 0);
  G.pane([a, Y + 5, ZP + .02], [b, Y + 5, ZP + .02], [b, Y + H, ZP + .02], [a, Y + H, ZP + .02], R.couture(0x8a5a2b, st.i + 3), 0, 0, b - a, H - 5, b - a, H - 5);
  S.set(0x9c7348, .55, 0, 0, KIND.TIMBER); S.box(a, b, Y + 4.7, Y + 5, ZP, ZP + .12, 'ftu');
  for (let u = a + p / 2; u < b; u += p) {
    const door = Math.abs(u - c) < pw + .3, y0 = door ? ph + .35 : 0;
    S.set(h01(st.i, Math.round(u * 10)) > .5 ? 0xb88a5c : 0xa67a4e, .55, 0, 0, KIND.TIMBER);
    for (let k = 0; k < seg; k++) {
      const ya = y0 + (H - y0) * k / seg, yb = y0 + (H - y0) * (k + 1) / seg, za = zf(u, ya), zb = zf(u, yb), x0 = u - th / 2, x1 = u + th / 2;
      S.quad([x0, Y + ya, za], [x1, Y + ya, za], [x1, Y + yb, zb], [x0, Y + yb, zb]);
      S.quad([x0, Y + ya, ZP + .02], [x0, Y + ya, za], [x0, Y + yb, zb], [x0, Y + yb, ZP + .02], [-1, 0, 0]); S.quad([x1, Y + ya, za], [x1, Y + ya, ZP + .02], [x1, Y + yb, ZP + .02], [x1, Y + yb, zb], [1, 0, 0]);
    }
    if (door) S.flat(u - th / 2, u + th / 2, ZP + .02, zf(u, y0), Y + y0, -1);
  }
  S.set(0x8a6238, .5, 0, 0, KIND.TIMBER);                                  // the door case, standing proud of the fins
  S.box(c - pw - .3, c - pw, Y, Y + ph + .3, ZP, ZF, 'flr'); S.box(c + pw, c + pw + .3, Y, Y + ph + .3, ZP, ZF, 'flr'); S.box(c - pw - .3, c + pw + .3, Y + ph, Y + ph + .3, ZP, ZF, 'ftu');
  S.side(c - pw, Y, Y + ph, ZP, ZF, 1); S.side(c + pw, Y, Y + ph, ZP, ZF, -1);
  portal(S, G, st, c - pw, c + pw, ph, 0x8a6238, { ...ground, a: [0, 2] }, ZP, KIND.TIMBER, 2.4, [c - pw - a, 0, ...size], ZP + .02 - ZD);
  word(st, c, ph + .04, .23, ZF, [1, .9, .7]);
}

/** AURIGNE: a wall of split black basalt and, in it, one tall portal lined with gold. */
function aurigne(S, G, st, lod) {
  const { a, b, c } = st, acc = 0xc9a24a, ow = 2.7, iw = 1.9, ph = 9.4, dh = 4.1;
  const vx0 = c + 6.6, vx1 = c + 8.2, vy0 = 1.35, vy1 = 2.75;
  S.set(0x0d0d0e, .7, 0, 0); S.wall(a, b, Y, Y + H, ZP, [[c - 1.45, c + 1.45, Y - 1, Y + dh - .25], [vx0, vx1, Y + vy0, Y + vy1]]);
  for (let j = 0; j < 14; j++) {
    let x = a - h01(st.i, j) * 2;
    while (x < b) {
      const len = (lod ? 5 : 2.1) + 1.5 * h01(st.i, j, Math.round(x * 7)); let x0 = Math.max(a, x), x1 = Math.min(b, x + len - .025); x += len;
      const q = h01(j, Math.round(x0 * 9), st.i + 2), zf = ZP + .08 + .34 * q, y0 = Y + j, y1 = y0 + .975;
      const parts = minus(x0, x1, [...(j < 10 ? [[c - ow, c + ow]] : []), ...(j >= 1 && j < 3 ? [[vx0 - .1, vx1 + .1]] : [])]);
      for (const [p0, p1] of parts) if (p1 - p0 > .08) { S.set(q > .66 ? 0x3d4046 : q > .33 ? 0x2c2e32 : 0x202124, .45 + .3 * q, 0, 0, KIND.BASALT); S.box(p0, p1, y0, y1, ZP, zf, lod ? 'ft' : 'flrtu'); }
    }
  }
  // the gold portal: a splayed frame standing proud, a lit panel over the doors
  S.set(0xd2a550, .28, 1, 0, KIND.GOLD); const zo = ZF + .05, zi = ZP + .03;
  S.quad([c - ow, Y, zo], [c - iw, Y, zi], [c - iw, Y + ph - .7, zi], [c - ow, Y + ph, zo]); S.quad([c + iw, Y, zi], [c + ow, Y, zo], [c + ow, Y + ph, zo], [c + iw, Y + ph - .7, zi]);
  S.quad([c - iw, Y + ph - .7, zi], [c + iw, Y + ph - .7, zi], [c + ow, Y + ph, zo], [c - ow, Y + ph, zo]);
  for (const e of [-1, 1]) S.side(c + e * ow, Y, Y + ph, ZP, zo, e); S.flat(c - ow, c + ow, ZP, zo, Y + ph, 1);
  S.set(0xffb45c, .7, 0, .62, KIND.GOLD); S.front(c - iw, c + iw, Y + dh, Y + ph - .7, zi);
  S.set(0xd2a550, .28, 1, 0, KIND.GOLD); S.wall(c - iw, c + iw, Y, Y + dh, zi, [[c - 1.45, c + 1.45, Y - 1, Y + dh - .25]]);
  portal(S, G, st, c - 1.45, c + 1.45, dh - .25, 0xc79a48, R.hall(acc, st.i + 40, 2.9), zi, KIND.GOLD, 3);
  // one small vitrine, like a jewel box set in the stone
  S.set(0xd2a550, .28, 1, 0, KIND.GOLD); S.reveal(vx0, vx1, Y + vy0, Y + vy1, ZP + .42, ZG); for (const e of [[vx0 - .1, vx0], [vx1, vx1 + .1]]) S.box(e[0], e[1], Y + vy0 - .1, Y + vy1 + .1, ZP, ZP + .44, 'flr'); S.box(vx0, vx1, Y + vy1, Y + vy1 + .1, ZP, ZP + .44, 'ftu'); S.box(vx0, vx1, Y + vy0 - .1, Y + vy0, ZP, ZP + .44, 'ftu');
  G.pane([vx0, Y + vy0, ZG], [vx1, Y + vy0, ZG], [vx1, Y + vy1, ZG], [vx0, Y + vy1, ZG], room({ d: 1.6, a: [3, 1.6], b: [0, 2], back: 3, accent: 0x3a0f16, wall: 0x2a0d12, lux: 1.5 }, st.i), 0, 1, 1.6, 2.4, 1.6, 2.6);
  word(st, c - 8.2, 2.0, 0.51, ZP + .45, [1, .78, .4]);
}

/** ONDELINE: a curtain of rippled glass the full height of the front, on a bronze plinth. */
function ondeline(S, G, st, lod) {
  const { a, b, c } = st, acc = 0x3f6ea3, per = 1.7, n = Math.round((b - a) / per) * (lod ? 4 : 8), pw = 2.7, ph = 4.8, y0 = .35;
  const zAt = u => ZP + .33 + .27 * Math.sin((u - a) / per * TAU), nAt = u => { const d = .4 * .27 * TAU / per * Math.cos((u - a) / per * TAU), l = Math.hypot(d, 1); return [-d / l, 0, 1 / l]; };
  const rm = room({ d: 9, a: [4, 3.1], b: [5, b - a], back: 3, accent: acc, wall: 0xe8e4dc }, st.i);
  for (let k = 0; k < n; k++) {
    const u0 = a + (b - a) * k / n, u1 = a + (b - a) * (k + 1) / n, m = (u0 + u1) / 2, lo = Math.abs(m - c) < pw + .3 ? ph + .3 : y0, n0 = nAt(u0), n1 = nAt(u1);
    G.pane([u0, Y + lo, zAt(u0)], [u1, Y + lo, zAt(u1)], [u1, Y + H - .3, zAt(u1)], [u0, Y + H - .3, zAt(u0)], rm, u0 - a, lo, u1 - a, H - .3, b - a, H - .3, [n0, n1, n1, n0]);
  }
  S.set(0x5b4230, .45, .4, 0, KIND.BRONZE); S.box(a, b, Y, Y + y0, ZP, ZF, 'ft'); S.box(a, b, Y + H - .3, Y + H, ZP, ZF, 'fu');
  for (const e of [a, b - .18]) S.box(e, e + .18, Y, Y + H, ZP, ZF, 'flr');
  S.box(c - pw - .3, c - pw, Y, Y + ph + .3, ZP, ZF + .1, 'flr'); S.box(c + pw, c + pw + .3, Y, Y + ph + .3, ZP, ZF + .1, 'flr'); S.box(c - pw - .3, c + pw + .3, Y + ph, Y + ph + .3, ZP, ZF + .1, 'ftu');
  S.side(c - pw, Y, Y + ph, ZP, ZF + .1, 1); S.side(c + pw, Y, Y + ph, ZP, ZF + .1, -1);
  portal(S, G, st, c - pw, c + pw, ph, 0x4a3524, R.hall(acc, st.i + 40, 2 * pw));
  word(st, c, ph + .04, .23, ZF + .1, [1, .9, .7]);
}

/** BELVISE: four tiers of white marble, each narrower than the one below, with planting on every step. */
function belvise(S, G, st, lod) {
  const { a, b, c } = st, acc = 0x5a2340, ys = [0, 4.8, 8, 11, H], inset = [0, 3, 6, 9];
  S.set(0x2a2119, .35, .6, .18, KIND.BRONZE); S.front(a, b, Y + 4.8, Y + H, ZP + .02);
  for (let k = 0; k < 4; k++) {
    const x0 = a + inset[k], x1 = b - inset[k], zf = ZF - .15 * k, y0 = Y + ys[k], y1 = Y + ys[k + 1];
    S.set(0xf1ede5, .32, 0, 0, KIND.MARBLE);
    const holes = k === 0 ? [[c - 2.1, c + 2.1, Y - 1, Y + 4.0], [a + 1.7, c - 3.8, Y + .5, Y + 3.9], [c + 3.8, b - 1.7, Y + .5, Y + 3.9]] : k === 1 ? [[c - 5.2, c + 5.2, y0 + .75, y1 - .75]] : [];
    S.wall(x0, x1, y0, y1, zf, holes); S.side(x0, y0, y1, ZP, zf, -1); S.side(x1, y0, y1, ZP, zf, 1);
    const nx = k < 3 ? inset[k + 1] - inset[k] : (x1 - x0) / 2;
    S.flat(x0, x0 + nx, ZP, zf, y1, 1); S.flat(x1 - nx, x1, ZP, zf, y1, 1); if (k < 3) S.flat(x0 + nx, x1 - nx, ZF - .15 * (k + 1), zf, y1, 1);
    if (k < 3) { S.set(WARM, .5, 0, 1.6); S.front(x0 + nx, x1 - nx, y1, y1 + .05, ZF - .15 * (k + 1) + .01); }                 // a line of light at the foot of each tier
    if (k < 3) for (const e of [-1, 1]) for (let q = .6; q < nx - .3; q += 1.15) st.ledges.push({ x: e < 0 ? x0 + q : x1 - q, y: y1, z: (ZP + zf) / 2 + .08, s: .62, type: ['white', 'bush', 'bloom'][(k + Math.round(q)) % 3] });
  }
  vitrine(S, G, a + 1.7, c - 3.8, .5, 3.9, R.bags(acc, st.i), ZF, ZG, 0xe9e4da); vitrine(S, G, c + 3.8, b - 1.7, .5, 3.9, R.shoes(acc, st.i + 5), ZF, ZG, 0xe9e4da);
  vitrine(S, G, c - 5.2, c + 5.2, 4.8 + .75, 8 - .75, R.couture(acc, st.i + 9), ZF - .15, ZP + .02, 0xe9e4da);
  portal(S, G, st, c - 2.1, c + 2.1, 4.0, 0xe9e4da, R.hall(acc, st.i + 40, 4.2), ZF, KIND.MARBLE);
  word(st, c, 12.3, 0.66, ZF - .45, [.55, .43, .24]);
}

/**
 * The street from the sea inland. run: which half of which bay (bay 10..12; half -1 west of the core, 1 east),
 * w: width of the facade in metres, centred in what the run has left. far: the facade as a few flat
 * faces for distant views: [y0, y1, colour, roughness, metalness, glow, kind], and glowColour for the paving.
 */
export const MAISONS = [
  { name: 'ONDELINE', bay: 10, half: -1, w: 44, build: ondeline, glow: 0xbfdcff, far: [[0, 14, 0x9fc0d8, .1, 0, .75, 0]] },
  { name: 'ORSÈNE', bay: 10, half: 1, w: 27, build: orsene, glow: 0xffc890, far: [[0, 4.8, 0xffd9a8, .5, 0, .7, 0], [4.8, 14, 0x7a5432, .36, .9, 0, 2]] },
  { name: 'VAELIS', bay: 10, half: 1, w: 27, build: vaelis, glow: 0xe6fff4, far: [[0, 14, 0xd9e8e2, .3, 0, .62, 3]] },
  { name: 'AURIGNE', bay: 11, half: -1, w: 27, build: aurigne, glow: 0xffc45a, far: [[0, 14, 0x1b1c1e, .6, 0, 0, 5]], mark: [0, 9.4, 5.4, 0xffcf86, 1.6] },
  { name: 'NACRELLE', bay: 11, half: -1, w: 27, build: nacrelle, glow: 0xffe6ee, far: [[0, 6, 0xf1ede4, .3, 0, .3, 0], [6, 10, 0x2f7f7c, .14, 0, 0, 6], [10, 14, 0xcfe0d6, .14, 0, 0, 6]] },
  { name: 'SOLENNE', bay: 11, half: 1, w: 27, build: solenne, glow: 0xffb870, far: [[0, 14, 0xc08d5a, .55, 0, .3, 4]] },
  { name: 'ASTRELL', bay: 11, half: 1, w: 27, build: astrell, glow: 0xdde6ff, far: [[0, 4.3, 0xffe0b8, .5, 0, .6, 0], [4.3, 14, 0xe2e6ea, .05, 1, 0, 8]] },
  { name: 'LUMEYRA', bay: 12, half: -1, w: 27, build: lumeyra, glow: 0xffd490, far: [[0, 4.5, 0xffe0b8, .5, 0, .6, 0], [4.5, 14, 0xd9b27a, .6, .3, .8, 0]] },
  { name: 'BELVISE', bay: 12, half: -1, w: 27, build: belvise, glow: 0xfff0dc, far: [[0, 14, 0x2a2119, .4, .5, .15, 2]], mark: [0, 11, 9, 0xf1ede5, 0], mark2: [0, 4.8, 27, 0xf1ede5, 0] },
  { name: 'TRAVÈRE', bay: 12, half: 1, w: 44, build: travere, glow: 0xffd2a0, far: [[0, 14, 0xe6dcc8, .6, 0, .14, 0]], mark: [.45, 9.6, 8.4, 0xffd9a8, 1.3, -.14] },
];
/** Bay-local extent of every maison: two of 27 m share a half bay; one of 44 m stands alone in it. */
const byRun = new Map();
MAISONS.forEach((m, i) => { const k = m.bay + '|' + m.half; if (!byRun.has(k)) byRun.set(k, []); byRun.get(k).push(m); m.i = i * 13 + 3; });
for (const list of byRun.values()) {
  // laid out from the core outwards
  const lo = 12.2, hi = 69; let x = list.length === 1 ? (lo + hi) / 2 - list[0].w / 2 : lo + .3;
  for (const m of list[0].half < 0 ? [...list].reverse() : list) { const a = x, b = x + m.w; x = b + (hi - lo - .6 - 2 * m.w); m.a = m.half > 0 ? a : -b; m.b = m.half > 0 ? b : -a; m.c = (m.a + m.b) / 2; }
}
export const maisonsOf = bay => MAISONS.filter(m => m.bay === bay);

/** Everything of one maison at a level of detail: fills S (skin) and, near by, G (glass); returns { doors, words, ledges }. */
export function buildMaison(m, S, G, lod) {
  const st = { a: m.a, b: m.b, c: m.c, w: m.b - m.a, i: m.i, doors: [], words: [], ledges: [], solid: [] };
  if (lod < 2) { m.build(S, G, st, lod); return st; }
  for (const [y0, y1, col, rough, metal, glow, kind] of m.far) { S.set(col, rough, metal, glow * 1.7, kind); S.front(m.a, m.b, Y + y0, Y + y1, ZP + .3); }
  for (const k of lod < 3 ? ['mark', 'mark2'] : ['mark']) if (m[k]) { const [y0, y1, w, col, glow, off = 0] = m[k], c = m.c + off * (m.b - m.a); S.set(col, .4, 0, glow); S.front(c - w / 2, c + w / 2, Y + y0, Y + y1, ZP + .34); }
  return st;
}
