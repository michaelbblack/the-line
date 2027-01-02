// Lantern Row: the luxury shopping street, 420 m of boulevard frontage on level 2, north side,
// bays 10-12 (see LUXURY in districts.js). Ten invented maisons, each with a facade of its own
// (luxury-stores.js), stand as a new skin 1.2 to 2.6 m in front of the ordinary shopfronts,
// which stay behind them, unseen. The street gets honed paving with brass inlay, slender lamps,
// specimen trees in bronze tubs, two gilded blades at the midpoint, doormen and window shoppers.
// So that it reads from far along the boulevard and from across the canyon, a lit bronze gate
// stands at each end, every maison hangs a banner of light in its own colour from its jamb, and a
// line of light runs along each cornice and at each foot.
//
// The bays are not hero bays: every other level and the south side keep the standard city. On the
// street itself the ordinary furniture of the public realm (cafes, stalls, kiosks, play sets, racks,
// lamps, totems) is left out of these three bays: see luxury-clear.js.
import { BAY } from '../config.js';
import { LUXURY, inLuxury } from '../districts.js';
import { Skin, Glass, Cards, KIND } from './luxury-kit.js';
import { skinMaterial, glassMaterial, wordmarks } from './luxury-materials.js';
import { MAISONS, maisonsOf, buildMaison, Y, H, ZB, ZP, ZF } from './luxury-stores.js';
import { travereWalk } from './interior-travere.js';
import { createClearing } from './luxury-clear.js';
import { rng } from '../core/rng.js';

const X0 = LUXURY.x0, LOBBY = 11, PAVE_Z = [-43.9, -35.6], POST_Z = -35.45, WARM = 0xffc98a, PIER = 0x4a392c, STREET = 'LANTERN ROW';
const FIN_Z = -40.7, GATE_Z = [-35.58, -35.06], GATE_H = 12.4;
// what the quarter takes the place of, in bay-local metres (luxury-clear.js): the furniture strip of the public realm
// with its lamps and totems. (The ordinary shopfront hidden behind the new fronts is some 1,600 triangles: left alone.)
const CLEAR = [
  { mod: 'public', bays: LUXURY.bayList, abs: true, x: [11.5, 70.01], y0: Y - .05, y1: Y + H + .2, z0: -45.5, z1: -36.9, deck: Y + .004 },
  // behind Travère is a real room: the ordinary shopfronts go, and their solid backs with them
  { mod: 'buildings', bays: [LUXURY.bayList[2]], x: [10.9, 70.1], y0: Y - .05, y1: Y + 14.05, z0: -47.5, z1: -43.4, deck: -1, solid: false },
  { mod: 'none', bays: [LUXURY.bayList[2]], x: [10.9, 70.1], y0: Y - .05, y1: Y + 14.05, z0: -98.1, z1: -43.4 },
  // and nothing tall grows between Travère's window and the boulevard
  { mod: 'greenery', bays: [LUXURY.bayList[2]], x: [25, 44.5], y0: Y - .05, y1: Y + 14, z0: -42, z1: -24, deck: Y + 2.1, solid: false },
  { mod: 'public', bays: [LUXURY.shuttleBay], x: [24, 70.01], y0: Y - .05, y1: Y + H + .2, z0: -45.5, z1: -36.9, deck: Y + .004 },   // the arrival, from the shuttle stop to the gate
];

export const views = [
  { id: 'luxury', name: 'Lantern Row', note: 'Ten maisons behind ten facades', X: X0 + 67, y: Y, z: -36.5, yaw: -15, pitch: 7, hour: 18.1, fov: 68 },   // from the first lift lobby, inland along the fronts (districts.js repeats this as the map's target)
  { id: 'luxury-night', name: 'Lantern Row at night', X: X0 + 236, y: Y, z: -36.6, yaw: 186, pitch: 5, hour: 20.6, fov: 68 },
];

/** Dark bronze between two maisons, with a thin line of light up the middle. */
function pier(S, x0, x1, lod) {
  if (x1 - x0 < .05) return;
  S.set(PIER, .48, .4, 0, KIND.BRONZE); S.front(x0, x1, Y, Y + H, ZP);
  if (lod < 2 && x1 - x0 > 1.2) { S.set(WARM, .5, 0, 2.2); for (const m of x1 - x0 > 4 ? [x0 + 1.4, x1 - 1.4] : [(x0 + x1) / 2]) S.front(m - .035, m + .035, Y + .6, Y + H - .6, ZP + .012); }
}
/** A slender lamp standard: bronze post, a short glowing reed at the top. */
function lamp(S, x, lod) {
  const n = lod ? 5 : 8;
  S.set(0x4a3524, .4, .85, 0, KIND.BRONZE); S.tube(x, POST_Z, Y, Y + .28, .085, .06, n); S.tube(x, POST_Z, Y + .28, Y + 4.5, .05, .032, n);
  S.set(0xffd9a6, .5, 0, 3.4); S.tube(x, POST_Z, Y + 4.5, Y + 5.35, .06, .06, n, true);
}
/** A gilded blade, turning as it rises to a point, on a drum of basalt. */
function blade(S, x, lod) {
  const n = lod ? 6 : 14, top = 8.6, ring = t => { const r = .44 * Math.pow(1 - t, .8) + .015, a = t * 3.6 + x, ca = Math.cos(a), sa = Math.sin(a), y = Y + .5 + t * top; return [[1, 0], [0, .24], [-1, 0], [0, -.24]].map(([p, q]) => [x + (p * ca - q * sa) * r, y, POST_Z + (p * sa + q * ca) * r]); };
  S.set(0x17181a, .6, 0, 0, KIND.BASALT); S.tube(x, POST_Z, Y, Y + .5, .5, .46, lod ? 8 : 14, true);
  S.set(0xe0b869, .3, 1, 0, KIND.GOLD);
  for (let k = 0; k < n; k++) { const A = ring(k / n), B = ring((k + 1) / n); for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4; S.tri(A[j], B[j], B[j2]); S.tri(A[j], B[j2], A[j2]); } }
}
/** A round bronze tub with soil. */
function tub(S, x, z, lod) { const n = lod ? 7 : 12; S.set(0x5a4029, .4, .85, 0, KIND.BRONZE); S.tube(x, z, Y, Y + .7, .58, .7, n); S.set(0x2a2018, 1, 0, 0); S.tube(x, z, Y + .6, Y + .63, .67, .67, n, true); }

/** The banner of a maison: a tall blade of light in its own colour, standing out from the jamb, read edge-on along the street; its name runs up both faces. */
function fin(S, C, words, m, lod) {
  const x = m.half > 0 === (Math.abs(m.c) < 40) ? m.a : m.b, t = .09, z1 = FIN_Z - .12, y0 = Y + 7.35, y1 = Y + 12.95;
  if (lod < 2) { S.set(PIER, .4, .7, 0, KIND.BRONZE); S.box(x - t, x + t, Y + 7.2, Y + 13.1, ZP, FIN_Z, 'flrtu'); }
  S.set(m.glow, .5, 0, lod < 2 ? 1.25 : 2.2); S.col = S.col.map(c => c * c);                            // a deeper shade of the maison's light, so that it keeps its colour when lit
  S.side(x - t - .005, y0, y1, ZP, z1, -1); S.side(x + t + .005, y0, y1, ZP, z1, 1);
  if (lod) return;
  const h = .46, L = Math.min(4.8, h * words.aspect(m.name)), hh = L / words.aspect(m.name) / 2, zc = (ZP + z1) / 2, yc = (y0 + y1) / 2;
  for (const e of [-1, 1]) { const xf = x + e * (t + .03); C.quad([xf, yc - L / 2, zc - e * hh], [xf, yc + L / 2, zc - e * hh], [xf, yc + L / 2, zc + e * hh], [xf, yc - L / 2, zc + e * hh], words.rect(m.name), [.09, .055, .03]); }
}
/** Light along the cornice (seen from across and from above) and, near by, a line of light set in the paving at the foot. */
function lines(S, m, lod) {
  S.set(PIER, .4, .7, 0, KIND.BRONZE); if (lod < 2) S.box(m.a, m.b, Y + H - .34, Y + H, ZP, ZF + .08, 'fu');
  S.set(m.glow, .5, 0, lod < 2 ? 1.9 : 2.8); S.front(m.a + .2, m.b - .2, Y + H - .24, Y + H - .1, ZF + .09); S.flat(m.a + .2, m.b - .2, ZF - .3, ZF + .08, Y + H + .01);
  if (lod < 2) { S.set(m.glow, .5, 0, 2.4); S.flat(m.a + .5, m.b - .5, -41.25, -41.19, Y + .032); }
}
/**
 * The gate at an end of the street: two bronze posts and a beam over the walk, lit on the inside, the name on both faces.
 * x: its middle in the bay.
 */
function gate(S, C, words, x, lod, solid) {
  const t = .3, [za, zb] = GATE_Z, y1 = Y + GATE_H, yb = y1 - 1.15, posts = [[za, zb], [ZP, ZP + .52]], near = lod < 2;
  S.set(PIER, .42, .75, 0, KIND.BRONZE);
  for (const [z0, z1] of posts) { S.box(x - t, x + t, Y, yb, z0, z1, near ? 'fblr' : 'lr'); solid?.push({ x0: x - t, x1: x + t, y0: Y, y1: yb, z0, z1 }); }
  S.box(x - t, x + t, yb, y1, ZP, zb, near ? 'fblrtu' : 'lrt');
  S.set(0xffd9a6, .6, 0, near ? 1.5 : 2.6);
  for (const e of [-1, 1]) {                                                                 // both faces are lanterns: a panel of light in each post and along the beam
    const xf = x + e * (t + .006);
    for (const [z0, z1] of posts) S.side(xf, Y + .35, yb - .1, z0 + .07, z1 - .07, e);
    S.side(xf, yb + .1, y1 - .1, ZP + .1, zb - .1, e);
  }
  if (near) S.flat(x - .1, x + .1, ZP + .6, za - .1, yb - .004, -1);                      // and under the beam
  if (!lod) for (const e of [-1, 1]) {
    const h = .56, hw = h * words.aspect(STREET) / 2, zc = (ZP + zb) / 2, xf = x + e * (t + .03), y = yb + .3, r = e < 0 ? 1 : -1;   // read from -x with +z on the right, from +x the other way
    C.quad([xf, y, zc - r * hw], [xf, y, zc + r * hw], [xf, y + h, zc + r * hw], [xf, y + h, zc - r * hw], words.rect(STREET), [.09, .055, .03]);
  }
}

export async function create(ctx) {
  const skin = skinMaterial(), glass = glassMaterial(), words = wordmarks([...MAISONS.map(m => m.name), STREET], { ONDELINE: 'أوندلين', 'ORSÈNE': 'أورسين', VAELIS: 'فايليس', AURIGNE: 'أورينيه', NACRELLE: 'ناكريل', SOLENNE: 'سولين', ASTRELL: 'أستريل', LUMEYRA: 'لوميرا', BELVISE: 'بلفيز', 'TRAVÈRE': 'ترافير' });
  const clearing = createClearing(ctx, CLEAR);
  // the planting comes from the greenery module's own builders; without it the street is only bare of trees
  const plantAt = await import('./greenery.js').then(m => m.plantAt, () => null);
  const doors = [];                     // [X, z] of every entrance, filled as the near bays are built

  function street(S, i, lod, trees) {
    const ms = maisonsOf(i);
    // paving: honed stone, lit by each front in that front's own colour
    const cuts = [-70, ...ms.flatMap(m => [m.a - 1, m.b + 1]), 70].sort((p, q) => p - q);
    for (let k = 0; k < cuts.length - 1; k++) {
      const x0 = cuts[k], x1 = cuts[k + 1], m = ms.find(q => (x0 + x1) / 2 > q.a - 1 && (x0 + x1) / 2 < q.b + 1);
      S.set(m ? m.glow : WARM, .4, 0, m ? 1 : .35, KIND.PAVING); S.flat(x0, x1, PAVE_Z[0], PAVE_Z[1], Y + (lod > 1 ? .15 : .02));   // from afar only its glow matters: kept clear of the deck below it
    }
    if (lod > 1) return;
    for (let x = -56; x <= 56; x += 14) if (Math.abs(x) > 13) lamp(S, x, lod);
    if (i === LUXURY.bayList[1]) for (const x of [-12.8, 12.8]) blade(S, x, lod);                    // the midpoint of the street
    for (const half of [-1, 1]) {
      const list = ms.filter(m => m.half === half), at = list.length > 1 ? [half * 40.6] : list.length ? [half * 15.4, half * 65.8] : [];
      for (const x of at) { tub(S, x, -41, lod); trees.push({ x, y: Y + .6, z: -41, s: 1.05, type: 'small' }); }
    }
  }
  /** The bay before the street holds the shuttle stop: the paving starts there, with a valet desk and bollards. */
  function arrival(S, lod) {
    S.set(WARM, .4, 0, .35, KIND.PAVING); S.flat(24, 70, PAVE_Z[0], PAVE_Z[1], Y + .02);
    S.set(0x4a3524, .4, .85, 0, KIND.BRONZE); S.box(61.2, 61.9, Y, Y + 1.12, POST_Z - .25, POST_Z + .25, 'flrtb');
    S.set(0xffd9a6, .5, 0, 2.6); S.box(61.18, 61.92, Y + 1.12, Y + 1.15, POST_Z - .27, POST_Z + .27, 'flrtb');
    S.set(0xb88a4e, .25, 1, 0, KIND.GOLD); for (let x = 52; x <= 68; x += 2) if (Math.abs(x - 61.5) > 1) S.tube(x, POST_Z, Y, Y + .9, .045, .045, lod ? 5 : 8, true);
  }

  function buildBay(i, lod) {
    if (i === LUXURY.shuttleBay) { if (lod > 1) return null; const S = new Skin(); arrival(S, lod); return { meshes: [{ geometry: S.geometry(), material: skin, cast: false }] }; }
    if (!LUXURY.bayList.includes(i)) return null;
    const S = new Skin(), G = new Glass(), C = new Cards(), ms = maisonsOf(i), solid = [], trees = [];
    for (const half of [-1, 1]) {
      const r0 = half > 0 ? LOBBY : -70, r1 = half > 0 ? 70 : -LOBBY, list = ms.filter(m => m.half === half).sort((p, q) => p.a - q.a);
      let x = r0; const gaps = [];
      for (const m of list) {
        pier(S, x, m.a - .12, lod); x = m.b + .12;
        const st = buildMaison(m, S, G, lod); fin(S, C, words, m, lod); lines(S, m, lod);
        if (!lod) for (const [s0, s1, z] of st.solid) solid.push({ x0: s0, x1: s1, y0: Y, y1: Y + H, z0: -46, z1: z + .1 });
        if (lod < 2) { S.set(PIER, .48, .4, 0, KIND.BRONZE); S.box(m.a - .12, m.a, Y, Y + H, ZP, ZF + .02, 'flr'); S.box(m.b, m.b + .12, Y, Y + H, ZP, ZF + .02, 'flr'); }
        if (!lod) for (const w of st.words) { const hw = w.h * words.aspect(m.name) / 2; C.front(w.x - hw, w.x + hw, w.y, w.y + w.h, w.z, words.rect(m.name), w.tint); const h = w.h * .62, ha = h * words.aspect(m.name + '|ar') / 2; C.front(w.x - ha, w.x + ha, w.y - h * .95, w.y + h * .05, w.z, words.rect(m.name + '|ar'), w.tint); }
        if (lod < 2) trees.push(...st.ledges);
        for (const d of st.doors) { gaps.push(d); const X = i * BAY + (d[0] + d[1]) / 2; if (!lod && !doors.some(e => e[0] === X)) doors.push([X, (d[1] - d[0]) / 2]); }
      }
      pier(S, x, r1, lod);
      S.set(0x1c1713, .7, .3, 0); S.flat(r0, r1, ZB, ZF + .02, Y + H, 1);                           // closed on top, for those who look down on it
      S.set(PIER, .48, .4, 0, KIND.BRONZE);
      if (half > 0) { S.side(r0, Y, Y + H, ZB, ZP, -1); if (i === LUXURY.bayList[2]) S.side(r1, Y, Y + H, ZB, ZP, 1); } else { S.side(r1, Y, Y + H, ZB, ZP, 1); if (i === LUXURY.bayList[0]) S.side(r0, Y, Y + H, ZB, ZP, -1); }
      if (!lod) {                                                                                      // the fronts block the walker, the doorways let him in as far as the doors
        let s = r0; const open = half > 0 && i === LUXURY.bayList[2], zb = open ? ZB - .1 : -46; for (const [d0, d1] of gaps.sort((p, q) => p[0] - q[0])) { solid.push({ x0: s, x1: d0, y0: Y, y1: Y + H, z0: zb, z1: ZP + .2 }); if (!open) solid.push({ x0: d0, x1: d1, y0: Y, y1: Y + H, z0: -46, z1: ZB + .3 }); s = d1; }
        solid.push({ x0: s, x1: r1, y0: Y, y1: Y + H, z0: zb, z1: ZP + .2 });
      }
    }
    if (lod < 3) street(S, i, lod, trees);
    if (i === LUXURY.bayList[0]) gate(S, C, words, -69.4, lod, lod ? null : solid);
    if (i === LUXURY.bayList[2]) gate(S, C, words, 69.4, lod, lod ? null : solid);
    const meshes = [{ geometry: S.geometry(), material: skin, cast: false }];   // the fronts stand under the overhang of the building, which casts for them
    if (G.tris) meshes.push({ geometry: G.geometry(), material: glass, cast: false });
    if (C.i.length) meshes.push({ geometry: C.geometry(), material: words.material, cast: false, receive: false, order: 2 });
    if (trees.length && lod < 2) { const p = plantAt?.(trees, lod); if (p) for (const m of p.meshes) meshes.push({ ...m, cast: false }); }
    return { meshes, solid, walk: !lod && i === LUXURY.bayList[2] ? travereWalk : [] };
  }

  // doormen at the doors, and couples who stroll from window to window, drawn by the crowd's own figures
  const windows = []; class Panes extends Glass { front(x0, x1, y0, y1, ...a) { this.seen?.push([x0, x1, y0 - Y, y1 - Y]); super.front(x0, x1, y0, y1, ...a); } }
  for (const m of MAISONS) { const g = new Panes(); g.seen = []; const st = buildMaison(m, new Skin(), g, 1); for (const [x0, x1, y0, y1] of g.seen) if (y0 < 1.3 && y1 - y0 > 1.2 && x1 - x0 > .9 && !st.doors.some(d => d[0] < x1 - .05 && d[1] > x0 + .05)) { const n = x1 - x0 > 8 ? 2 : 1; for (let k = 0; k < n; k++) windows.push([m.bay * BAY + x0 + (x1 - x0) * (k + .5) / n, n > 1 ? -39.7 : -40.3]); } }
  windows.sort((a, b) => a[0] - b[0]); for (let k = windows.length - 1; k > 0; k--) if (windows[k][0] - windows[k - 1][0] < 2.2) windows.splice(k, 1);
  // each couple's round is laid out once, as moves { t0, t1, a, b, far }; where they are follows from the clock alone
  const LANE = -39, PACE = 1.08, strolls = Array.from({ length: 9 }, (_, j) => {
    const r = rng(j * 131 + 17, 9), moves = [], n = windows.length, seq = []; for (let k = 0; k < 2 * n - 2; k += r.int(1, 3)) seq.push(k < n ? k : 2 * n - 2 - k); let t = 0, far = 0;
    const go = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) return; moves.push({ t0: t, t1: t + L / PACE, a, b, far, L }); t += L / PACE; far += L; }, z0 = LANE - r.range(-.5, .6);
    seq.forEach((s, k) => { const a = windows[s], b = windows[seq[(k + 1) % seq.length]], e = Math.sign(b[0] - a[0]), q = Math.min(2, Math.abs(b[0] - a[0]) / 2); t += r.range(7, 20); if (!e) return; const p = [[a[0], a[1]], [a[0] + e * q, z0], [b[0] - e * q, z0], [b[0], b[1]]]; for (let i = 1; i < 4; i++) go(p[i - 1], p[i]); });
    return { moves, T: t, from: t * r(), id: 2000 + j * 1553, start: [windows[seq[0]][0], windows[seq[0]][1]] };
  });
  const at = { x: 0, z: 0, far: 0, on: false, dx: 0, dz: 0 };
  function where(s, t) { t = (t % s.T + s.T) % s.T; let lo = 0, hi = s.moves.length; while (lo < hi) { const m = lo + hi >> 1; s.moves[m].t0 <= t ? lo = m + 1 : hi = m; } const m = s.moves[lo - 1]; at.on = false; at.dx = 0; at.dz = -1; if (!m) { at.x = s.start[0]; at.z = s.start[1]; at.far = 0; return at; }
    const u = Math.min(1, (t - m.t0) / (m.t1 - m.t0)); at.x = m.a[0] + (m.b[0] - m.a[0]) * u; at.z = m.a[1] + (m.b[1] - m.a[1]) * u; at.far = m.far + m.L * u; if (u < 1) { at.on = true; at.dx = (m.b[0] - m.a[0]) / m.L; at.dz = (m.b[1] - m.a[1]) / m.L; } return at; }
  const stroll = (stand, p, t) => { for (const s of strolls) for (let k = 0; k < 2; k++) { const c = t + s.from - k * .25; let vx = 0, vz = 0; for (const d of [-.3, -.1, .1, .3]) { where(s, c + d); vx += at.dx; vz += at.dz; } where(s, c); let X = at.x + (k ? .36 : -.36), z = at.z + (k ? .3 : 0); if (Math.abs(X - p.X) > 110) continue;
    const ex = X - p.X, ez = z - p.z, d = Math.hypot(ex, ez); if (d < .95) { X = p.X + ex / (d || 1) * .95; z = p.z + (d ? ez / d : 1) * .95; } const yaw = Math.atan2(vx, vz) + (at.on ? 0 : .2 * Math.sin(t * .31 + s.id + k * 2)); stand(X, Y, z, yaw, s.id + k, 0, 0, at.on ? at.far : -1); } };
  const guests = stand => {
    const p = ctx.player; if (Math.abs(p.y - Y) > 40 || p.X < X0 - 260 || p.X > LUXURY.x1 + 260) return;
    for (let k = 0; k < doors.length; k++) { const d = doors[k]; stand(d[0] - d[1] - .5, Y, -41.75, .25, 4001 + k * 62 + (k >> 1) % 2, 0, 0, -1, null, 1, k % 2 ? 'guard' : 'house'); if (k % 3 === 0) stand(d[0] + d[1] + .5, Y, -41.75, -.25, 4530 + k * 62, 0); }   // odd and even ids: two different characters, in different cloth
    stroll(stand, p, ctx.U.uTime.value);
    stand(LUXURY.shuttleBay * BAY + 62.4, Y, POST_Z - .8, .6, 4903, 0);
  };
  let hooked = false;
  function update() {
    clearing.update();
    const people = ctx.systems.people; if (hooked || !people) return; hooked = true;
    people.guests?.push(guests);
    people.keepOut?.push((bay, x, z, level) => z < -42 && Math.abs(x) > LOBBY && inLuxury(bay, level, -1));
  }
  return { name: 'luxury', buildBay, update, cleared: clearing.stats };
}
