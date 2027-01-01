// Lantern Row: the luxury shopping street, 420 m of boulevard frontage on level 2, north side,
// bays 10-12 (see LUXURY in districts.js). Ten invented maisons, each with a facade of its own
// (luxury-stores.js), stand as a new skin 1.2 to 1.8 m in front of the ordinary shopfronts,
// which stay behind them, unseen. The street gets honed paving with brass inlay, slender lamps,
// specimen trees in bronze tubs, two gilded blades at the midpoint, doormen and window shoppers.
//
// The bays are not hero bays: every other level and the south side keep the standard city.
// Known overlap, reported to the owners: the ordinary furniture strip (|z| 38.6-43.2) still
// stands in these bays, so a cafe or stall may touch a facade.
import { BAY } from '../config.js';
import { LUXURY, inLuxury } from '../districts.js';
import { Skin, Glass, Cards, KIND } from './luxury-kit.js';
import { skinMaterial, glassMaterial, wordmarks } from './luxury-materials.js';
import { MAISONS, maisonsOf, buildMaison, Y, H, ZB, ZP, ZF } from './luxury-stores.js';

const X0 = LUXURY.x0, LOBBY = 11, PAVE_Z = [-43.9, -35.6], POST_Z = -35.45, WARM = 0xffc98a, PIER = 0x4a392c;

export const views = [
  { id: 'luxury', name: 'Lantern Row', X: LUXURY.arrival.X + 6, y: Y, z: -37, yaw: -14, pitch: 4, hour: 17.9, fov: 68 },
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
  S.set(0xe0b869, .07, 1, 0, KIND.PLAIN);
  for (let k = 0; k < n; k++) { const A = ring(k / n), B = ring((k + 1) / n); for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4; S.tri(A[j], B[j], B[j2]); S.tri(A[j], B[j2], A[j2]); } }
}
/** A round bronze tub with soil. */
function tub(S, x, z, lod) { const n = lod ? 7 : 12; S.set(0x5a4029, .4, .85, 0, KIND.BRONZE); S.tube(x, z, Y, Y + .7, .58, .7, n); S.set(0x2a2018, 1, 0, 0); S.tube(x, z, Y + .6, Y + .63, .67, .67, n, true); }

export async function create(ctx) {
  const skin = skinMaterial(), glass = glassMaterial(), words = wordmarks(MAISONS.map(m => m.name));
  // the planting comes from the greenery module's own builders; without it the street is only bare of trees
  const plantAt = await import('./greenery.js').then(m => m.plantAt, () => null);
  const doors = [];                     // [X, z] of every entrance, filled as the near bays are built

  function street(S, i, lod, trees) {
    const ms = maisonsOf(i);
    // paving: honed stone, lit by each front in that front's own colour
    const cuts = [-70, ...ms.flatMap(m => [m.a - 1, m.b + 1]), 70].sort((p, q) => p - q);
    for (let k = 0; k < cuts.length - 1; k++) {
      const x0 = cuts[k], x1 = cuts[k + 1], m = ms.find(q => (x0 + x1) / 2 > q.a - 1 && (x0 + x1) / 2 < q.b + 1);
      S.set(m ? m.glow : WARM, .4, 0, m ? 1 : .35, KIND.PAVING); S.flat(x0, x1, PAVE_Z[0], PAVE_Z[1], Y + .02);
    }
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
        const st = buildMaison(m, S, G, lod);
        if (lod < 2) { S.set(PIER, .48, .4, 0, KIND.BRONZE); S.box(m.a - .12, m.a, Y, Y + H, ZP, ZF + .02, 'flr'); S.box(m.b, m.b + .12, Y, Y + H, ZP, ZF + .02, 'flr'); }
        if (lod < 2) for (const w of st.words) { const hw = w.h * words.aspect(m.name) / 2; C.front(w.x - hw, w.x + hw, w.y, w.y + w.h, w.z, words.rect(m.name), w.tint); }
        if (lod < 2) trees.push(...st.ledges);
        for (const d of st.doors) { gaps.push(d); const X = i * BAY + (d[0] + d[1]) / 2; if (!lod && !doors.some(e => e[0] === X)) doors.push([X, (d[1] - d[0]) / 2]); }
      }
      pier(S, x, r1, lod);
      S.set(0x1c1713, .7, .3, 0); S.flat(r0, r1, ZB, ZF + .02, Y + H, 1);                           // closed on top, for those who look down on it
      S.set(PIER, .48, .4, 0, KIND.BRONZE);
      if (half > 0) { S.side(r0, Y, Y + H, ZB, ZP, -1); if (i === LUXURY.bayList[2]) S.side(r1, Y, Y + H, ZB, ZP, 1); } else { S.side(r1, Y, Y + H, ZB, ZP, 1); if (i === LUXURY.bayList[0]) S.side(r0, Y, Y + H, ZB, ZP, -1); }
      if (!lod) {                                                                                      // the fronts block the walker, the doorways let him in as far as the doors
        let s = r0; for (const [d0, d1] of gaps.sort((p, q) => p[0] - q[0])) { solid.push({ x0: s, x1: d0, y0: Y, y1: Y + H, z0: -46, z1: ZP + .2 }); solid.push({ x0: d0, x1: d1, y0: Y, y1: Y + H, z0: -46, z1: ZB + .3 }); s = d1; }
        solid.push({ x0: s, x1: r1, y0: Y, y1: Y + H, z0: -46, z1: ZP + .2 });
      }
    }
    if (lod < 2) street(S, i, lod, trees);
    const meshes = [{ geometry: S.geometry(), material: skin, cast: lod === 0 }];
    if (G.tris) meshes.push({ geometry: G.geometry(), material: glass, cast: false });
    if (C.i.length) meshes.push({ geometry: C.geometry(), material: words.material, cast: false, receive: false, order: 2 });
    if (trees.length && lod < 2) { const p = plantAt?.(trees, lod); if (p) for (const m of p.meshes) meshes.push({ ...m, cast: m.cast !== false && lod === 0 }); }
    return { meshes, solid };
  }

  // doormen at the doors and a few people at the windows, drawn by the crowd's own figures
  const figures = [];
  for (const m of MAISONS) {
    const X = m.bay * BAY, id = m.i * 7919;
    figures.push([X + m.c + (m.b - m.a) * .21, -40.7, Math.PI + .2, id + 1], [X + m.c - (m.b - m.a) * .27, -40.4, Math.PI - .25, id + 2], [X + m.c - (m.b - m.a) * .27 + .7, -40.55, Math.PI + .1, id + 3]);
  }
  const guests = stand => {
    const p = ctx.player; if (Math.abs(p.y - Y) > 40 || p.X < X0 - 260 || p.X > LUXURY.x1 + 260) return;
    for (let k = 0; k < doors.length; k++) { const d = doors[k]; stand(d[0] - d[1] - .5, Y, -41.75, .25, 4001 + k * 31, 0); if (k % 3 === 0) stand(d[0] + d[1] + .5, Y, -41.75, -.25, 4017 + k * 31, 0); }
    for (let k = 0; k < figures.length; k++) { const f = figures[k]; stand(f[0], Y, f[1], f[2], f[3], 0); }
    stand(LUXURY.shuttleBay * BAY + 62.4, Y, POST_Z - .8, .6, 4903, 0);
  };
  let hooked = false;
  function update() {
    const people = ctx.systems.people; if (hooked || !people) return; hooked = true;
    people.guests?.push(guests);
    people.keepOut?.push((bay, x, z, level) => z < -42 && Math.abs(x) > LOBBY && inLuxury(bay, level, -1));
  }
  return { name: 'luxury', buildBay, update };
}
