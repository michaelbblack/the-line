// The named shops on the boulevards: brand-plan.js says which and where, brand-build.js draws the fronts, brand-rooms.js the rooms.
import { BAY } from '../config.js';
import { M as MAT } from '../materials.js';
import { Skin } from './luxury-kit.js';
import { createClearing } from './luxury-clear.js';
import { createOpenings } from './shop-open.js';
import { shopFolk, UNIFORM } from './folk.js';
import { Boards, boardMaterial } from './strip-ads.js';
import { buildShop, shopGeometry, glassGeometry, shopMaterial, DEPTH, FRONT, WALL } from './shop-rooms.js';
import './brand-rooms.js';
import { worksMaterial } from './works-art.js';
import { BRANDS, brandsOf, branch } from './brand-plan.js';
import { buildBrand } from './brand-build.js';

export const views = BRANDS.flatMap(([id, name], n) => { const s = branch(n); if (!s) return []; const t = s.side < 0 ? 1 : -1, m = (s.x0 + s.x1) / 2, off = m > 0 ? -4.2 : 4.2; return [{ id: 'shop-' + id, group: 'Shops by name', name, X: s.bay * BAY + t * (m + off), y: s.level * 100, z: s.side * 36.6, yaw: Math.atan2(s.side * 7.6, -t * off) * 180 / Math.PI, pitch: 13, hour: 16 + n % 4 * 1.4, fov: 66 }]; }).reverse();
const OPEN = 5.6, css = h => '#' + h.toString(16).padStart(6, '0'), half = ({ x0, x1, z0, z1, ...q }) => ({ ...q, x0: -x1, x1: -x0, z0: -z1, z1: -z0 });
function turn(p, n, from) { for (let k = from; k < p.length; k += 3) { p[k] = -p[k]; p[k + 2] = -p[k + 2]; n[k] = -n[k]; n[k + 2] = -n[k + 2]; } }

export async function create(ctx) {
  const mat = worksMaterial(), inside = shopMaterial(), board = boardMaterial(ctx.q.name), rooms = new Map(), P = ctx.player;
  // in front of the shop each name is known by, the cafe or kiosk of the boulevard makes way
  const zones = BRANDS.flatMap((_, n) => { const s = branch(n); if (!s) return []; const out = []; for (let q = -5; q <= 5; q++) { const c = q * 14; if (Math.min(s.x1, c + 7) - Math.max(s.x0, c - 7) < 2.2) continue; const x = s.side < 0 ? c : -c, y = s.level * 100; out.push({ mod: 'public', bays: [s.bay], x: [x - 7.25, x + 7.25], y0: y - .05, y1: y + 9, z0: s.side < 0 ? -45.2 : 36.6, z1: s.side < 0 ? -36.6 : 45.2, deck: y + .004 }); } return out; }), clearing = createClearing({ chunks: ctx.chunks }, zones);
  const openings = createOpenings(ctx, i => brandsOf(i).map(s => { const q = { x0: s.x0 + WALL - .03, x1: s.x1 - WALL + .03, y0: s.level * 100 - .05, y1: s.level * 100 + OPEN + .06, z0: -47.2, z1: -43.2, back: FRONT - DEPTH }; return s.side < 0 ? q : { ...half(q), back: -q.back }; }));
  function buildBay(i, lod) {
    if (lod > 1) return null; const list = brandsOf(i); if (!list.length) return null; const meshes = [];
    for (let level = 0; level < 5; level++) {
      const S = new Skin(); for (const s of list) if (s.level === level) { const from = S.p.length; buildBrand(S, s, lod); if (s.side > 0) turn(S.p, S.n, from); }
      if (S.i.length) meshes.push({ geometry: S.geometry(), material: mat, cast: !lod, y0: level * 100, y1: level * 100 + 12, ...(lod ? {} : { reach: 130 }) });
    }
    return { meshes };
  }
  /** The rooms of one level of a bay: a mesh of things, one of pictures, one of glass. */
  function shops(i, level) {
    const list = brandsOf(i).filter(s => s.level === level); if (!list.length) return null;
    const S = new Skin(), B = new Boards(), G = [], solid = [], walk = [], out = [], y = level * 100, T = [];
    for (const s of list) {
      const south = s.side > 0, a = S.p.length, b = B.p.length, g = G.length, [id, , bg, ink] = BRANDS[s.n], r = buildShop(S, B, G, { id: 100 + s.n, trade: id, x0: s.x0, x1: s.x1, door: s.door, open: OPEN }, y, s.seed, [css(bg), css(ink)]); if (south) { turn(S.p, S.n, a); turn(B.p, B.n, b); } for (let k = g; k < G.length; k++) T.push(south);
      const put = q => ({ ...(south ? half(q) : q), room: true }), flip = ([x, z, t]) => south ? [-x, -z, t + Math.PI] : [x, z, t], own = r.solid.map(put); solid.push(...own); const f = put({ x0: s.x0 + WALL + .02, x1: s.x1 - WALL - .02, z0: FRONT - DEPTH + .1, z1: FRONT + .6 }); walk.push({ x0: f.x0, x1: f.x1, z0: f.z0, z1: f.z1, y });
      out.push({ y, side: s.side, id: 100 + s.n, x0: south ? -s.x1 : s.x0, x1: south ? -s.x0 : s.x1, door: south ? -s.door : s.door, staff: r.staff.map(flip), spots: r.spots.map(flip), solid: own, level, wears: UNIFORM[BRANDS[s.n][0]] });
    }
    rooms.set(i, [...(rooms.get(i) || []).filter(q => q.level !== level), ...out]);
    const g = glassGeometry(G), p = g.attributes.position.array, n = g.attributes.normal.array; T.forEach((south, k) => { if (south) for (let j = k * 12; j < k * 12 + 12; j += 3) { p[j] = -p[j]; p[j + 2] = -p[j + 2]; n[j + 2] = -1; } }); g.computeBoundingSphere(); g.computeBoundingBox();
    const at = { y0: y, y1: y + 5, reach: 75, cast: false }; return { solid, walk, meshes: [{ geometry: shopGeometry(S), material: inside, receive: false, ...at }, { geometry: B.geometry(), material: board, ...at }, { geometry: g, material: MAT.glassRail, receive: false, order: 4, ...at }].filter(m => m.geometry) };
  }
  const parts = [0, 1, 2, 3, 4].map(level => ({ name: 'brandrooms' + level, buildBay: (i, lod) => lod ? null : shops(i, level) }));
  const inShops = shopFolk(rooms); let hooked = false, passed = 0, last = -1;
  function update(dt = 0) {
    passed = dt; clearing.update(); const c = Math.round(P.X / BAY); openings.update([c - 2, c - 1, c, c + 1, c + 2]); if (c !== last) { last = c; openings.forget(i => Math.abs(i - c) > 12); }
    const people = ctx.systems.people; if (!hooked && people?.guests) { hooked = true; people.guests.push(stand => { const h = ctx.env.hour; if (h > 7 || h < 1) inShops(stand, P, passed); }); }
  }
  return { name: 'brands', buildBay, parts, update, rooms, opened: openings.stats };
}
