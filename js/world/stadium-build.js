// Writes the stadium's shapes. Every function takes S (solid) and, where it has glass, C (crystal); both are Skin writers.
import { Skin } from './luxury-kit.js';
import * as P from './stadium-plan.js';
import { KIND as K, CLEAR, SCORE, BOARD } from './stadium-materials.js';
const { A, B, R0, TIERS, BACK1, AISLE, FLIGHT: F, STEPS: ST, LAND, PROM, ROOF, WIDE } = P, Y = P.P;
const SAND = 0xb79a74, STONE = 0x8d8177, PALE = 0xcfc4b2, DARK = 0x14161c, BLUE = 0x1f86ff, ICE = 0x8fd0ff;
/** A writer that turns every triangle to the side its normal points to, so the surfaces above need not care about the order of corners. */
class Turned extends Skin { geometry() { const { p, n, i } = this; for (let k = 0; k < i.length; k += 3) { const [a, b, c] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3], u = [0, 1, 2].map(j => p[b + j] - p[a + j]), v = [0, 1, 2].map(j => p[c + j] - p[a + j]), d = (u[1] * v[2] - u[2] * v[1]) * n[a] + (u[2] * v[0] - u[0] * v[2]) * n[a + 1] + (u[0] * v[1] - u[1] * v[0]) * n[a + 2]; if (d < 0) { const q = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = q; } } return super.geometry(); } }
export const writer = () => new Turned();
const mirrorAll = f => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) f(sx, sz); };
const V = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** A bar from a to b with a square section w; n tells which way its face looks. */
export function bar(S, a, b, w, h = w) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); if (L < .02) return; const e = d.map(v => v / L), up = Math.abs(e[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
  let s = [e[1] * up[2] - e[2] * up[1], e[2] * up[0] - e[0] * up[2], e[0] * up[1] - e[1] * up[0]]; const l = Math.hypot(...s); s = s.map(v => v / l); const t = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]];
  const q = (o, i, j) => [0, 1, 2].map(k => o[k] + s[k] * i * w / 2 + t[k] * j * h / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) { const [i, j] = c[k], [m, n] = c[(k + 1) % 4]; S.quad(q(a, i, j), q(a, m, n), q(b, m, n), q(b, i, j)); }
}
const glow = (S, hex, g) => S.set(hex, .5, 0, g * .42, K.PLAIN);
/** Glass balustrade with a lit handrail along points [x, y, z]. */
export function rail(S, C, pts, lit = true) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; C.set(0xbfd4e0, .5, .5, 0, CLEAR.PANE); C.quad(a, b, [b[0], b[1] + 1.05, b[2]], [a[0], a[1] + 1.05, a[2]]); S.set(0x8a8f98, .35, .8, 0, K.STEEL); bar(S, [a[0], a[1] + 1.08, a[2]], [b[0], b[1] + 1.08, b[2]], .06); if (lit) { glow(S, BLUE, 2.2); bar(S, [a[0], a[1] + .05, a[2]], [b[0], b[1] + .05, b[2]], .05); } } }

/** Points round the ring at distance d from the first row, as pieces: {side, sx, sz, a, b, at(t) -> [x, z, nx, nz], L}. */
function ring(d, seg = 8) {
  const out = []; for (const s of [-1, 1]) { out.push({ side: 2, L: 2 * (A - R0), a: -(A - R0), n: 1, at: q => [q * s, s * (B + d), 0, s], s }); out.push({ side: 1, L: 2 * (B - R0), a: -(B - R0), n: 1, at: q => [s * (A + d), -q * s, s, 0], s }); }
  mirrorAll((sx, sz) => { const r = R0 + d; out.push({ side: 0, L: Math.PI / 2, a: 0, n: seg, r, sx, sz, at: q => { const a = sx * sz > 0 ? Math.PI / 2 - q : q, c = Math.cos(a) * sx, e = Math.sin(a) * sz; return [(A - R0) * sx + r * c, (B - R0) * sz + r * e, c, e]; } }); });
  return out;
}
/** The stretches of a piece that remain when openings [at, half] are taken out of it. */
function without(p, holes) { let r = [[p.a, p.a + p.L]]; for (const [m, h] of holes) r = r.flatMap(([a, b]) => m + h <= a || m - h >= b ? [[a, b]] : [[a, m - h], [m + h, b]].filter(q => q[1] - q[0] > 1e-3)); return r; }
const steps = (p, a, b) => Math.max(1, Math.ceil(p.n * (b - a) / p.L - 1e-6));
const gaps = (p, tier) => tier ? [] : p.side === 1 ? [[0, P.GAP_END]] : p.side === 2 && p.s > 0 ? [[0, P.GAP_SIDE]] : [];
const mouths = (p, t, row) => { const [a, b] = P.MOUTH.rows[t], o = []; if (row < a || row > b) return o; const h = P.MOUTH.half; for (const [side, at] of P.MOUTHS) if (side === p.side) side ? o.push([at, h], [-at, h]) : o.push([at, Math.asin(h / p.r)]); return o; };
const aisles = p => p.side ? [...(p.side === 2 ? [7, 21, 35, 49] : [7, 21]).flatMap(q => [[q, AISLE], [-q, AISLE]]), [p.a, AISLE], [-p.a, AISLE]] : [0, 1, 2, 3].map(k => [k * Math.PI / 6, Math.asin(AISLE / p.r)]);
/** A surface between two heights and depths along a stretch. */
function strip(S, p0, p1, a, b, y0, y1, up, uv) {
  const n = steps(p0, a, b); for (let i = 0; i < n; i++) { const q = a + (b - a) * i / n, w = a + (b - a) * (i + 1) / n, m = p0.at(q), o = p0.at(w), u = p1.at(w), v = p1.at(q); const N = k => up === 1 ? [0, 1, 0] : up === -1 ? [0, -1, 0] : up ? up(k) : [-k[2], 0, -k[3]];
    const k = []; for (const [c, y, nn, j] of [[m, y0, m, 0], [o, y0, o, 1], [u, y1, o, 2], [v, y1, m, 3]]) { if (uv) { const s = (j === 0 || j === 3 ? q : w) * (p0.r || 1); S.mat[0] = s + 100; S.mat[1] = uv[j < 2 ? 0 : 1]; } k.push(S.vert([c[0], y, c[1]], N(nn))); }
    S.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
}

/** The stands: treads and risers, doorways, steps in the aisles, and the seats. Yields between rows. */
export function* stands(S, seats, t) {
  const T = TIERS[t]; let count = 0;
  for (let j = 0; j < T.rows; j++) {
    const d = T.d0 + j * T.tread, y = T.y[j], low = j ? T.y[j - 1] : t ? y - .5 : Y, f = ring(d), b = ring(d + T.tread), s0 = ring(d + .28), s1 = ring(d + .70), s2 = ring(d + .78);
    f.forEach((p, k) => {
      const q = b[k]; S.set(SAND, .8, 0, 0, K.CONCRETE); const open = [...gaps(p, t), ...mouths(p, t, j)];
      for (const [a, e] of without(p, open)) { strip(S, p, p, a, e, low, y); S.set(t ? 0xa8967e : SAND, .8, 0, 0, K.CONCRETE); strip(S, p, q, a, e, y, y, 1); }
      // half steps, and a lit nosing, in the aisles
      if (j) for (const [m, h] of aisles(p)) { const a = Math.max(p.a, m - h), e = Math.min(p.a + p.L, m + h); if (e - a < .01 || open.some(([o, w]) => Math.abs(o - m) < w)) continue; const fr = ring(d - .36)[k], hy = (low + y) / 2; S.set(PALE, .7, 0, 0, K.CONCRETE); strip(S, fr, fr, a, e, low, hy); strip(S, fr, p, a, e, hy, hy, 1); if (j % 2) { glow(S, 0xffd9a0, 1.2); strip(S, p, p, a, e, y - .05, y); } }
      seats.set(0xffffff, 0, 0, 0, K.SEAT);
      for (const [a, e] of without(p, [...open, ...aisles(p).map(([m, h]) => [m, h + (p.side ? .1 : .1 / p.r)])])) { const r = p.r || 1; if ((e - a) * r < .6) continue; count += Math.round((e - a) * r * 2); strip(seats, s0[k], s1[k], a, e, y + .44, y + .41, 1, [0, .3]); strip(seats, s1[k], s2[k], a, e, y + .41, y + .84, null, [.34, .62]); }
    });
    if (j % 4 === 3) yield;
  }
  // doorways: cheeks, back wall with a lit door
  const [ra, rb] = P.MOUTH.rows[t], d0 = T.d0 + ra * T.tread, d1 = T.d0 + (rb + 1) * T.tread, y0 = T.y[ra], y1 = T.y[rb] + .5;
  for (const [pi, p0] of ring(d0).entries()) for (const [m, h] of mouths(p0, t, ra)) {
    const p1 = ring(d1)[pi], h1 = p0.side ? h : Math.asin(P.MOUTH.half / p1.r); S.set(SAND, .8, 0, 0, K.CONCRETE); strip(S, p0, p1, m - h, m + h, y0, y0, 1); strip(S, p1, p1, m - h1, m + h1, y0, y1 + .2);
    for (const s of [-1, 1]) { const a = p0.at(m + s * h), b = p1.at(m + s * h1), r = ring(d0 + .1)[pi]; S.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1 + 1, b[1]], [a[0], y0 + 1, a[1]]); void r; }
    glow(S, 0xffc98a, 1.5); const pd = ring(d1 - .06)[pi]; strip(S, pd, pd, m - h1 * .72, m + h1 * .72, y0, Math.min(y1, y0 + 2.2)); glow(S, BLUE, 3); const pl = ring(d1 - .1)[pi]; strip(S, pl, pl, m - h1, m + h1, y1, y1 + .14);
  }
  return count;
}

/** Everything round the stands: lounges, soffit, promenade, the columns behind, the ways in, the flights of steps. */
export function* frame(S, C) {
  const R = ring, each = (d0, d1, y0, y1, up, holes, uv) => { const a = R(d0, 10), b = R(d1, 10); a.forEach((p, k) => { for (const [m, e] of without(p, holes ? holes(p) : [])) strip(S, p, b[k], m, e, y0, y1, up, uv); }); };
  const top1 = TIERS[0].y.at(-1), g0 = p => gaps(p, 0), out = k => [k[2], 0, k[3]];
  // lounges over the lower tier, and the slope under the upper one
  S.set(PALE, .6, 0, 0, K.CONCRETE); each(BACK1, BACK1 + 1.2, top1, top1, 1, g0); S.set(0xffffff, 0, 0, 1, K.LOUNGE); each(BACK1 + 1.2, BACK1 + 1.2, top1, Y + 14.9, null, g0, [0, 1]);
  S.set(0xd9ccb6, .6, 0, 0, K.CEILING); each(19.9, BACK1 + 1.2, Y + 14.9, Y + 14.9, -1); S.set(0x20242c, .4, .4, 0, K.STEEL); each(19.9, 19.9, Y + 14.9, TIERS[1].y[0] + .55); glow(S, BLUE, 5); each(19.84, 19.84, Y + 15.35, Y + 15.6);
  rail(S, C, [], false); { const p = R(20.02, 10); for (const q of p) { const n = q.n, pts = Array.from({ length: n + 1 }, (_, i) => { const [x, z] = q.at(q.a + q.L * i / n); return [x, TIERS[1].y[0], z]; }); rail(S, C, pts, false); } }
  yield;
  // promenade
  S.set(SAND, .8, 0, 0, K.CONCRETE); each(40, 40, TIERS[1].y.at(-1), PROM); S.set(PALE, .5, 0, 0, K.CONCRETE); each(40, P.RING + .3, PROM, PROM, 1); glow(S, 0xffd9a0, 1.6); each(39.95, 39.95, PROM - .12, PROM - .04);
  // behind: columns of crystal standing round the back of the bowl, leaning out to the promenade's edge; never nearer the outer glass than 1.5 m
  const clampZ = q => [q[0], Math.sign(q[1]) * Math.min(Math.abs(q[1]), 95.6), q[2], q[3]];
  for (const p of R(52.2, 9)) { if (p.side === 2) continue; const m = Math.round(p.L * (p.r || 1) / 4.4); for (let i = 0; i < m; i++) { const a = p.a + p.L * i / m, b = p.a + p.L * (i + 1) / m, mid = (a + b) / 2; if (p.side === 1 && Math.abs(mid) < P.GAP_END + 1.3) continue; const h = P.crack(...p.at(mid)).cell.t, o = ((i * 7) % 5) * .22 + h * .5, q0 = clampZ(p.at(a)), q1 = clampZ(p.at(b)), lo = q => [q[0] + q[2] * o, Y, q[1] + q[3] * o * .2], hi = q => [q[0] - q[2] * (2.9 - o), PROM - .05, q[1] - q[3] * (2.9 - o)];
    if (Math.abs(q0[1] - q1[1]) + Math.abs(q0[0] - q1[0]) < .5) continue; if (i % 3 === 0) S.set(0x3c5f9c, .4, .1, 0, K.COLUMN); else S.set([0x8f8272, 0x7a6f63, 0xa08f7a][(i * 5) % 3], .8, 0, 0, K.ROOF); const n = [q0[2], .1, q0[3]]; S.quad(lo(q1), lo(q0), hi(q0), hi(q1), n); if (i % 3 < 2) { glow(S, BLUE, 3.4); bar(S, lo(q0), hi(q0), .12); } if (i % 3 === 0) bar(S, V(lo(q0), hi(q0), 1), V(lo(q1), hi(q1), 1), .1); } }
  { const p = R(P.RING, 10); for (const q of p) { const n = q.side === 2 ? 1 : q.n; let run = []; const end = () => { if (run.length > 1) rail(S, C, run, false); run = []; }; for (let i = 0; i <= n * 2; i++) { const [x, z] = q.at(q.a + q.L * i / (n * 2)); if (Math.abs(x) > LAND.x0 - 2 && Math.abs(z) > LAND.z0 - .6 && Math.abs(z) < LAND.z1 + .6) end(); else run.push([x, PROM, z]); } end(); } }
  yield;
  // the ways in at the ends, under both tiers, and the players' way on the south side
  const walls = (pt, half, d1, h) => { const T = TIERS[0]; for (const s of [-1, 1]) { S.set(0x6d6257, .7, 0, 0, K.ROOF); for (let j = 0; j < T.rows; j++) { const a = T.d0 + j * T.tread, b = a + T.tread, y = T.y[j]; S.quad(pt(a, s * half, Y), pt(b, s * half, Y), pt(b, s * half, y), pt(a, s * half, y)); } S.quad(pt(BACK1, s * half, Y), pt(d1, s * half, Y), pt(d1, s * half, Y + h), pt(BACK1, s * half, Y + h)); for (let d = 3; d < d1; d += 6) { glow(S, BLUE, 4); bar(S, pt(d, s * (half - .04), Y), pt(d, s * (half - .04), d < BACK1 ? P.TIERS[0].y[Math.floor(d / T.tread)] : Y + h), .1); } glow(S, 0xffd9a0, 1.3); bar(S, pt(1, s * (half - .04), Y + .1), pt(d1, s * (half - .04), Y + .1), .08); }
    S.set(0x3a4150, .3, .3, 0, K.CEILING); S.quad(pt(BACK1, -half, Y + h), pt(d1, -half, Y + h), pt(d1, half, Y + h), pt(BACK1, half, Y + h)); };
  for (const s of [-1, 1]) { walls((d, w, y) => [s * (A + d), y, w], P.GAP_END, 53.4, 7.6); S.set(0x1b2a4c, .2, .3, 0, K.COLUMN); const x = s * (A + 53.4), G = P.GAP_END; for (const z of [-1, 1]) S.quad([x, Y, z * G], [x, Y, z * (G + 1.9)], [x, Y + 12, z * (G + 1.2)], [x, Y + 7.6, z * G]); S.quad([x, Y + 7.6, -G], [x, Y + 7.6, G], [x, Y + 12, G + 1.2], [x, Y + 12, -G - 1.2]); glow(S, ICE, 7); for (const z of [-1, 1]) { bar(S, [x + s * .1, Y, z * G], [x + s * .1, Y + 7.6, z * G], .22); bar(S, [x + s * .1, Y, z * (G + 1.9)], [x + s * .1, Y + 12, z * (G + 1.2)], .16); } bar(S, [x + s * .1, Y + 7.6, -G], [x + s * .1, Y + 7.6, G], .22); bar(S, [x + s * .1, Y + 12, -G - 1.2], [x + s * .1, Y + 12, G + 1.2], .16); }
  walls((d, w, y) => [w, y, B + d], P.GAP_SIDE, 24, 4.6); S.set(0x20242c, .4, .3, 0, K.STEEL); S.quad([-3.5, Y, B + 24], [3.5, Y, B + 24], [3.5, Y + 9.6, B + 24], [-3.5, Y + 9.6, B + 24], [0, 0, -1]); glow(S, 0xffc98a, 1.6); S.quad([-1.6, Y, B + 23.9], [1.6, Y, B + 23.9], [1.6, Y + 2.7, B + 23.9], [-1.6, Y + 2.7, B + 23.9], [0, 0, -1]);
  // inner back of the lower tier where the ways in cut it
  yield;
  // four long flights from the foyers to the promenade
  mirrorAll((sx, sz) => { const n = 156, H = PROM - Y, D = F.z1 - F.z0, x0 = Math.min(sx * F.x0, sx * F.x1), x1 = Math.max(sx * F.x0, sx * F.x1), z = k => sz * (F.z0 + D * k / n), y = k => Y + H * k / n; for (let k = 0; k < n; k++) { S.set(PALE, .55, 0, 0, K.CONCRETE); S.quad([x0, y(k), z(k)], [x1, y(k), z(k)], [x1, y(k + 1), z(k)], [x0, y(k + 1), z(k)], [0, 0, -sz]); S.quad([x0, y(k + 1), z(k)], [x1, y(k + 1), z(k)], [x1, y(k + 1), z(k + 1)], [x0, y(k + 1), z(k + 1)], [0, 1, 0]); }
    S.set(0x8d99ad, .3, .4, 0, K.CEILING); S.quad([x0, Y - .8, z(0)], [x1, Y - .8, z(0)], [x1, PROM - .9, z(n)], [x0, PROM - .9, z(n)], [0, -1, 0]); for (const x of [x0, x1]) { S.quad([x, Y - .8, z(0)], [x, PROM - .9, z(n)], [x, PROM, z(n)], [x, Y, z(0)], [Math.sign(x - sx * 121.5), 0, 0]); glow(S, BLUE, 3); bar(S, [x, Y - .8, z(0)], [x, PROM - .9, z(n)], .12); rail(S, C, [[x, Y, z(0)], [x, PROM, z(n)]], false); }
    const a = Math.min(sx * 98.6, sx * F.x1), b = Math.max(sx * 98.6, sx * F.x1), c = Math.min(sz * LAND.z0, sz * LAND.z1), e = Math.max(sz * LAND.z0, sz * LAND.z1); S.set(PALE, .5, 0, 0, K.CONCRETE); S.box(a, b, PROM - .9, PROM - .01, c, e, 'flrbtu'); rail(S, C, [[sx * LAND.x0, PROM, sz * LAND.z1], [sx * LAND.x1, PROM, sz * LAND.z1], [sx * LAND.x1, PROM, sz * LAND.z0]], false); rail(S, C, [[sx * F.x0, PROM, sz * LAND.z0], [sx * (LAND.x0 + 2), PROM, sz * LAND.z0]], false); });
}

/** The level of the pitch, the deck's edges, the grand steps from the canyon and the end walls. */
export function* ground(S, C) {
  S.set(0xa99c8b, .4, 0, 0, K.FLOOR); const top = (x0, x1, z0, z1) => S.flat(x0, x1, z0, z1, Y, 1); top(-ST.x0, ST.x0, -97.5, 97.5); for (const s of [-1, 1]) for (const z of [-1, 1]) top(Math.min(s * ST.x0, s * 210), Math.max(s * ST.x0, s * 210), Math.min(z * 26.4, z * 97.5), Math.max(z * 26.4, z * 97.5));
  // underside over the boulevards: the plates again, with light in the cracks
  S.set(0x8a7d6d, .8, 0, 0, K.CEILING); const un = (x0, x1, z0, z1) => S.flat(x0, x1, z0, z1, 411.02, -1); un(-ST.x0, ST.x0, -97.5, 97.5); for (const s of [-1, 1]) for (const z of [-1, 1]) un(Math.min(s * ST.x0, s * 210), Math.max(s * ST.x0, s * 210), Math.min(z * 26.4, z * 97.5), Math.max(z * 26.4, z * 97.5));
  for (const { p } of P.cells(true)) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (a[0] + a[1] * 1.01 > b[0] + b[1] * 1.01 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 60) return; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (Math.abs(m[0]) > ST.x0 && Math.abs(m[1]) < 27 || Math.abs(m[1]) > 97 || Math.max(Math.abs(a[0]), Math.abs(b[0])) > 210) return; glow(S, 0x59b0ff, 2.4); S.quad([a[0] - .09, 410.98, a[1] - .09], [b[0] - .09, 410.98, b[1] - .09], [b[0] + .09, 410.98, b[1] + .09], [a[0] + .09, 410.98, a[1] + .09], [0, -1, 0]); });
  yield;
  for (const s of [-1, 1]) {
    const X = v => s * v; S.set(0x8b7e6e, .8, 0, 0, K.ROOF); S.quad([X(ST.x0), 411, -26.4], [X(ST.x0), 411, 26.4], [X(ST.x0), Y, 26.4], [X(ST.x0), Y, -26.4], [s, 0, 0]);
    for (const z of [-1, 1]) { S.set(0x8b7e6e, .8, 0, 0, K.ROOF); S.quad([X(ST.x0), 411, z * 26.4], [X(210), 411, z * 26.4], [X(210), Y, z * 26.4], [X(ST.x0), Y, z * 26.4], [0, 0, -z]); glow(S, BLUE, 4); bar(S, [X(ST.x0), 411, z * 26.3], [X(210), 411, z * 26.3], .18); bar(S, [X(ST.x0), Y - .1, z * 26.3], [X(210), Y - .1, z * 26.3], .1); rail(S, C, [[X(ST.x0), Y, z * ST.half], [X(ST.x0), Y, z * 26.4], [X(206), Y, z * 26.4]]); }
    // steps, 42 m wide, with four runs of light
    const n = 96, H = Y - ST.y0, D = ST.x1 - ST.x0, x = k => X(ST.x1 - D * k / n), y = k => ST.y0 + H * k / n; for (let k = 0; k < n; k++) { S.set(PALE, .6, 0, 0, K.CONCRETE); S.quad([x(k), y(k), -ST.half], [x(k), y(k), ST.half], [x(k), y(k + 1), ST.half], [x(k), y(k + 1), -ST.half], [s, 0, 0]); S.quad([x(k), y(k + 1), -ST.half], [x(k), y(k + 1), ST.half], [x(k + 1), y(k + 1), ST.half], [x(k + 1), y(k + 1), -ST.half], [0, 1, 0]); if (k % 12 === 11) { glow(S, 0x8fd0ff, 2.4); S.quad([x(k) + s * .02, y(k + 1) - .07, -ST.half], [x(k) + s * .02, y(k + 1) - .07, ST.half], [x(k) + s * .02, y(k + 1), ST.half], [x(k) + s * .02, y(k + 1), -ST.half], [s, 0, 0]); } }
    S.set(0x8a7d6d, .7, 0, 0, K.CEILING); S.quad([x(0), y(0) - 1.6, -ST.half], [x(0), y(0) - 1.6, ST.half], [x(n), Y - 1.6, ST.half], [x(n), Y - 1.6, -ST.half], [0, -1, 0]);
    for (const z of [-1, 1]) { S.set(0x2b3f6b, .2, .25, 0, K.COLUMN); S.quad([x(0), y(0) - 1.6, z * ST.half], [x(n), Y - 1.6, z * ST.half], [x(n), Y, z * ST.half], [x(0), y(0), z * ST.half], [0, 0, z]); glow(S, BLUE, 5); bar(S, [x(0), y(0) - 1.6, z * (ST.half + .03)], [x(n), Y - 1.6, z * (ST.half + .03)], .16); rail(S, C, [[x(0), y(0), z * ST.half], [x(n), Y, z * ST.half]]); }
    // the landing across the canyon, a stride above the boulevards' railings, and steps down to them on both sides
    const a = Math.min(X(ST.x1), X(210)), b = Math.max(X(ST.x1), X(210)); S.set(PALE, .5, 0, 0, K.CONCRETE); S.box(a, b, ST.y0 - 1.6, ST.y0, -27.4, 27.4, 'flrbtu'); glow(S, BLUE, 4); for (const q of [-1, 1]) { bar(S, [X(210), ST.y0 - .2, q * 26], [X(210), ST.y0 - .2, q * 2], .12); }
    rail(S, C, [[X(209.9), ST.y0, -26], [X(209.9), ST.y0, 26]]);
    for (const z of [-1, 1]) rail(S, C, [[X(ST.x1), ST.y0, z * ST.half], [X(ST.x1), ST.y0, z * 26]]);
    for (const z of [-1, 1]) { const N = 9, dz = P.SIDE / N, dy = (ST.y0 - 400) / N; for (let k = 0; k < N; k++) { const u = ST.y0 - dy * (k + 1), q = 27.4 + dz * k; S.set(PALE, .55, 0, 0, K.CONCRETE); S.flat(a, b, Math.min(z * q, z * (q + dz)), Math.max(z * q, z * (q + dz)), u + .005, 1); S.quad([a, u, z * q], [b, u, z * q], [b, u + dy, z * q], [a, u + dy, z * q], [0, 0, z]); for (const x of [a, b]) S.quad([x, 400, z * q], [x, 400, z * (q + dz)], [x, u, z * (q + dz)], [x, u, z * q], [x === a ? -1 : 1, 0, 0]); } glow(S, 0x8fd0ff, 2); S.flat(a, b, Math.min(z * 27.3, z * 27.4), Math.max(z * 27.3, z * 27.4), ST.y0 + .01, 1); }
    // end walls: tall columns, broken off at different depths
    for (const z of [-1, 1]) for (let q = 26, k = 0; q < 97.4; k++) { const w = Math.min(97.5 - q, 3.2 + 2.6 * P.crack(s * 200, z * q).cell.t + (k % 3) * .6), o = 206.4 + ((k * 5) % 4) * .8, z0 = z * q, z1 = z * (q + w); if (k % 3 === 1) S.set(0x35558f, .4, .1, 0, K.COLUMN); else S.set([0x8f8272, 0x7a6f63][k & 1], .8, 0, 0, K.ROOF); for (const d of [-1, 1]) S.quad([X(d < 0 ? o : 209.9), 411, z0], [X(d < 0 ? o : 209.9), 411, z1], [X(d < 0 ? o : 209.9), 499.4, z1], [X(d < 0 ? o : 209.9), 499.4, z0], [s * d, 0, 0]); S.quad([X(206.2), 411, z0], [X(210), 411, z0], [X(210), 499.4, z0], [X(206.2), 499.4, z0], [0, 0, -z]); glow(S, k % 2 ? BLUE : 0x2b7fe8, 3); bar(S, [X(o - .05), 416, z0], [X(o - .05), 499, z0], .14); if (q < 46) bar(S, [X(210), 411, z0], [X(210), 499.4, z0], .2); q += w; }
    // hexagonal columns holding the roof over the foyers
  }
  yield;
  for (const [x, z, r] of P.PILLARS) { const h = ROOF - 4, hex = k => [x + Math.cos(k * Math.PI / 3) * r, z + Math.sin(k * Math.PI / 3) * r]; for (let k = 0; k < 6; k++) { const a = hex(k), b = hex(k + 1), c = (k + .5) * Math.PI / 3; S.set(0x9c8d7a, .7, 0, 0, K.ROOF); S.quad([b[0], Y, b[1]], [a[0], Y, a[1]], [a[0], h, a[1]], [b[0], h, b[1]], [Math.cos(c), 0, Math.sin(c)]); glow(S, BLUE, 2.6); if (k % 2) bar(S, [a[0], Y, a[1]], [a[0], h, a[1]], .1); } glow(S, 0xffd9a0, 1.8); for (let k = 0; k < 6; k++) { const a = hex(k), b = hex(k + 1); bar(S, [a[0], Y + .08, a[1]], [b[0], Y + .08, b[1]], .1); } }
}

/** The roof: plates of stone and of crystal, hung at different depths, with the lines of light along their edges. */
export function* roof(S, C) {
  let n = 0; const holeAt = (x, z, q) => { let b = null, d = 1e9; for (const o of P.SEEDS) { if (o === q) continue; const e = (o.x - x) ** 2 + (o.z - z) ** 2; if (e < d) { d = e; b = o; } } return b; };
  for (const { q, p } of P.cells()) {
    const clear = q.kind !== 'stone', big = q.kind === 'crown' || q.kind === 'end', P1 = P.inset(p, clear ? .22 : .42), m = P1.length, foot = a => ROOF - q.deep + (a[0] - q.x) * q.gx * (big ? 1.5 : .5) + (a[1] - q.z) * q.gz * (big ? 1.5 : .5), cen = [P1.reduce((s, a) => s + a[0], 0) / m, P1.reduce((s, a) => s + a[1], 0) / m];
    const W = clear ? C : S, tone = q.kind === 'crown' ? [0x6fb4ff, 1.25] : q.kind === 'end' ? [0x2f6df0, .8] : [0x3f92ff, .85];
    const face = (pt, N, kind) => { for (let i = 0; i < m; i++) { const a = pt(P1[i]), b = pt(P1[(i + 1) % m]), c = pt(cen), k = []; for (const v of [c, a, b]) { if (clear) { W.mat[0] = v === c ? .5 : 0; W.mat[1] = N > 0 ? .9 : .1; } k.push(W.vert(v, [0, N, 0])); } N > 0 ? W.i.push(k[0], k[2], k[1]) : W.i.push(k[0], k[1], k[2]); } void kind; };
    if (clear) W.set(tone[0], .5, 1, tone[1], CLEAR.CRYSTAL); else W.set([0xa39488, 0x95887c, 0xafa193, 0x8c8076][Math.floor(q.t * 4)], .85, 0, 0, K.ROOF); face(a => [a[0], ROOF, a[1]], 1);
    if (!clear) W.set([0xc4ad8c, 0xb59e80, 0xcdb999, 0xa99377][Math.floor(q.t * 4)], .8, 0, 0, K.CEILING); face(a => [a[0], foot(a), a[1]], -1);
    for (let i = 0; i < m; i++) {
      const a = P1[i], b = P1[(i + 1) % m], A0 = p[i], B0 = p[(i + 1) % m] ?? p[0], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, k = [];
      const mx = (A0[0] + B0[0]) / 2, mz = (A0[1] + B0[1]) / 2, rim = Math.abs(mx) > 211 || Math.abs(mz) > WIDE, by = rim ? null : holeAt(mx + nx * .05, mz + nz * .05, q), edge = by && by.hole && !(by.e > 0 && Math.abs(mz + nz) > 26.2), cut = Math.abs(Math.abs(mz) - 26.4) < .05 && Math.abs(nz) > .99;
      if (!clear) W.set(0x9d8f80, .85, 0, 0, K.CONCRETE);
      for (const [v, y, u, w] of [[a, foot(a), 0, 0], [b, foot(b), 1, 0], [b, ROOF, 1, 1], [a, ROOF, 0, 1]]) { if (clear) { W.mat[0] = u; W.mat[1] = w; } k.push(W.vert([v[0], y, v[1]], [nx, 0, nz])); } W.i.push(k[0], k[2], k[1], k[0], k[3], k[2]);
      // the crack beside the plate: a dark channel from above, a line of light from below
      if (!edge && !cut) { S.set(DARK, .9, 0, 0, K.CONCRETE); S.quad([a[0], ROOF - .3, a[1]], [b[0], ROOF - .3, b[1]], [B0[0], ROOF - .3, B0[1]], [A0[0], ROOF - .3, A0[1]], [0, 1, 0]); glow(S, BLUE, clear ? 3 : 1.5); S.quad([a[0], ROOF - .34, a[1]], [A0[0], ROOF - .34, A0[1]], [B0[0], ROOF - .34, B0[1]], [b[0], ROOF - .34, b[1]], [0, -1, 0]); }
      if (clear) { const w = big ? .5 : .42; glow(S, big ? 0x3c9fff : 0x2b8fff, big ? 6.5 : 5); bar(S, [a[0], ROOF + .04, a[1]], [b[0], ROOF + .04, b[1]], w, .16); glow(S, 0x2c90ff, big ? 4.2 : 2.6); bar(S, [a[0], foot(a), a[1]], [a[0], ROOF, a[1]], big ? .24 : .14); glow(S, q.kind === 'crown' ? 0xffe2b0 : 0x2c90ff, q.kind === 'crown' ? 5 : 3.4); bar(S, [a[0], foot(a), a[1]], [b[0], foot(b), b[1]], q.kind === 'crown' ? .24 : .2); }
      if (edge || cut && Math.abs(mx) < 209) rail(S, C, [[A0[0] - nx * .7, ROOF, A0[1] - nz * .7], [B0[0] - nx * .7, ROOF, B0[1] - nz * .7]], !clear);
      // thin lines that run on down the outer mirror
      if (Math.abs(A0[1]) > WIDE && Math.abs(A0[0]) < 210.5) { const s = Math.sign(A0[1]), h = clear ? 90 + 190 * q.r : q.t > .6 ? 40 + 60 * q.r : 0; if (h) { const cuts = [0, .25, .5, .75, 1]; for (let j = 0; j < 4; j++) { glow(S, 0x3f9dff, 5 * (1 - cuts[j]) ** 1.5 + .3); S.quad([A0[0] - .16, 500.9 - h * cuts[j + 1], s * 100.35], [A0[0] + .16, 500.9 - h * cuts[j + 1], s * 100.35], [A0[0] + .16, 500.9 - h * cuts[j], s * 100.35], [A0[0] - .16, 500.9 - h * cuts[j], s * 100.35], [0, 0, s]); } } if (clear) { glow(S, 0x55b2ff, 5); bar(S, [a[0], 501.3, s * 100.1], [b[0], 501.3, s * 100.1], .3); } }
    }
    if (++n % 24 === 0) yield;
  }
  for (const s of [-1, 1]) { rail(S, C, [[-210, ROOF, s * 96.9], [210, ROOF, s * 96.9]], false); for (const x of [-210, 210]) { glow(S, 0x6cc0ff, 5); S.quad([x - .3, 300, s * 100.36], [x + .3, 300, s * 100.36], [x + .3, 501.2, s * 100.36], [x - .3, 501.2, s * 100.36], [0, 0, s]); } bar(S, [-210, 501.35, s * 100.15], [210, 501.35, s * 100.15], .22); }
}

/** Goals, flags, boards, benches, screens: a ground made ready for a match. */
export function match(S, C) {
  const pic = ([u0, v0, u1, v1], g, a, b, c, d, n) => { S.set(0xffffff, 0, 0, g, K.PICTURE); const k = []; for (const [q, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [d, u0, v1]]) { S.mat[0] = u; S.mat[1] = v; k.push(S.vert(q, n)); } S.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); };
  for (const s of [-1, 1]) {
    const gx = s * 52.56, H = 2.44, W = 3.66, back = gx + s * 2; S.set(0xf2f2f2, .35, 0, .12, K.PLAIN); for (const z of [-1, 1]) { S.tube(gx, z * (W + .06), Y, Y + H + .06, .06, .06, 10); bar(S, [gx, Y + H, z * W], [back, Y + 2.2, z * W], .035); bar(S, [back, Y, z * W], [back, Y + 2.2, z * W], .05); bar(S, [gx, Y + .03, z * W], [back, Y + .03, z * W], .05); } bar(S, [gx, Y + H + .06, -W - .06], [gx, Y + H + .06, W + .06], .12); bar(S, [back, Y + 2.2, -W], [back, Y + 2.2, W], .035);
    C.set(0xffffff, 0, 0, 0, CLEAR.NET); const net = (q, w, h) => { const k = q.map((v, i) => { C.mat[0] = i === 1 || i === 2 ? w : 0; C.mat[1] = i > 1 ? h : 0; return C.vert(v, [-s, .3, 0]); }); C.i.push(k[0], k[1], k[2], k[0], k[2], k[3], k[0], k[2], k[1], k[0], k[3], k[2]); };
    net([[back, Y, -W], [back, Y, W], [back, Y + 2.2, W], [back, Y + 2.2, -W]], 7.32, 2.2); net([[gx, Y + H, -W], [gx, Y + H, W], [back, Y + 2.2, W], [back, Y + 2.2, -W]], 7.32, 2); for (const z of [-W, W]) net([[gx, Y, z], [back, Y, z], [back, Y + 2.2, z], [gx, Y + H, z]], 2, 2.3);
    for (const z of [-1, 1]) { S.set(0xf4e04a, .5, 0, .2, K.PLAIN); S.tube(s * 52.5, z * 34, Y, Y + 1.5, .025, .025, 6); S.set(0xe8323c, .6, 0, .3, K.PLAIN); S.quad([s * 52.5, Y + 1.1, z * 34], [s * 52.1, Y + 1.14, z * 33.8], [s * 52.1, Y + 1.46, z * 33.8], [s * 52.5, Y + 1.5, z * 34]); }
    // boards behind the goals and along the far side
    for (let k = 0; k < 4; k++) for (const z of [-1, 1]) { const a = 4 + k * 8, b = a + 7.95, x = s * 59, [z0, z1] = s * z > 0 ? [z * a, z * b] : [z * b, z * a], l = z > 0 === s > 0; void l; const p0 = s > 0 ? Math.min(z * a, z * b) : Math.max(z * a, z * b), p1 = s > 0 ? Math.max(z * a, z * b) : Math.min(z * a, z * b); void z0; void z1; pic(BOARD(k + (z > 0 ? 3 : 0) + (s > 0 ? 1 : 0)), 1.5, [x, Y + .05, p0], [x, Y + .05, p1], [x - s * -.12, Y + 1, p1], [x - s * -.12, Y + 1, p0], [-s, 0, 0]); }
    // screens under the crown at both ends
    const x = s * 77.5, z0 = -13 * s, z1 = 13 * s; pic(SCORE, 1.9, [x, 459, z0], [x, 459, z1], [x + s * 1.6, 469.6, z1], [x + s * 1.6, 469.6, z0], [-s, -.1, 0]); S.set(0x14161c, .4, .5, 0, K.STEEL); S.quad([x + s * .3, 458.6, -13.4], [x + s * .3, 458.6, 13.4], [x + s * 1.9, 470, 13.4], [x + s * 1.9, 470, -13.4], [s, 0, 0]); glow(S, ICE, 4); bar(S, [x, 458.7, -13.3], [x, 458.7, 13.3], .22); S.set(0x8a8f98, .35, .8, 0, K.STEEL); for (const z of [-11, 0, 11]) bar(S, [x + s * 1.9, 470, z], [x + s * 5, 499, z], .18);
    // benches on the south side: a curved glass roof over two rows
    const bx = s * 14.5; for (const [z, y, i] of [[39.9, .5, 0], [39.1, .32, 1]]) for (let k = 0; k < 12; k++) { const u = bx - 6.05 + k * 1.1; S.set(i ? 0x16306a : 0x0e1c3c, .5, 0, 0, K.PLAIN); S.box(u - .24, u + .24, Y + y, Y + y + .1, z - .25, z + .22, 'fblrtu'); S.box(u - .24, u + .24, Y + y + .1, Y + y + .85, z + .2, z + .3, 'fblrt'); } S.set(0x8a8f98, .35, .7, 0, K.STEEL); S.box(bx - 6.9, bx + 6.9, Y, Y + .2, 38.6, 40.5, 'fblrt'); C.set(0xbfe0f4, 0, .5, 0, CLEAR.PANE); for (const [a, b] of [[[40.5, 0], [40.5, 1.7]], [[40.5, 1.7], [39.9, 2.25]], [[39.9, 2.25], [38.3, 2.45]]]) C.quad([bx - 6.9, Y + a[1], a[0]], [bx + 6.9, Y + a[1], a[0]], [bx + 6.9, Y + b[1], b[0]], [bx - 6.9, Y + b[1], b[0]], [0, 0, -1]); S.set(0xc9ced6, .3, .7, 0, K.STEEL); for (const u of [-6.9, 0, 6.9]) { bar(S, [bx + u, Y, 40.5], [bx + u, Y + 1.7, 40.5], .06); bar(S, [bx + u, Y + 1.7, 40.5], [bx + u, Y + 2.25, 39.9], .06); bar(S, [bx + u, Y + 2.25, 39.9], [bx + u, Y + 2.45, 38.3], .06); }
  }
  for (let k = 0; k < 11; k++) { const a = -55 + k * 10; pic(BOARD(k * 3 + 1), 1.5, [a, Y + .05, -39.3], [a + 9.95, Y + .05, -39.3], [a + 9.95, Y + 1, -39.42], [a, Y + 1, -39.42], [0, 0, 1]); } S.set(DARK, .5, .3, 0, K.STEEL); S.box(-55, 55, Y, Y + 1, -39.62, -39.44, 'blrt');
  for (const s of [-1, 1]) for (const z of [-1, 1]) S.box(Math.min(s * 59.14, s * 59.34), Math.max(s * 59.14, s * 59.34), Y, Y + 1, Math.min(z * 4, z * 36), Math.max(z * 4, z * 36), 'fblrt');
  // the ball on the spot
  S.set(0xf6f6f6, .4, 0, .15, K.PLAIN); for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { const q = (u, v) => { const a = v / 10 * 6.2832, b = u / 6 * 3.1416; return [Math.sin(b) * Math.cos(a) * .11, Y + .13 + Math.cos(b) * .11, Math.sin(b) * Math.sin(a) * .11]; }, c = q(i + .5, j + .5); S.set((i * 3 + j) % 5 ? 0xf6f6f6 : 0x1b2a6a, .4, 0, .1, K.PLAIN); S.quad(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), [c[0] / .11, (c[1] - Y - .13) / .11, c[2] / .11]); }
}
