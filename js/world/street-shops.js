// The ordinary shops of the boulevards as real rooms, made only while the visitor is near: street-plan.js says which, and
// street-rooms.js fits them out. From afar the facade shows its painted window; within NEAR metres on the same ground the room is
// built behind it and the painted pane is left out of that bay's copy of the facade; beyond FAR it all goes back.
// One thing at a time, one a frame at most. The frame of the window, its canopy, sign and lamps stay those of the facade.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { variantOf } from '../layout.js';
import { inSeat, houseOf, LEVEL as SEAT_LEVEL } from './seat-plan.js';
import { hash } from '../core/rng.js';
import { M as MAT } from '../materials.js';
import { Skin } from './luxury-kit.js';
import { Boards } from './strip-ads.js';
import { shopFolk, UNIFORM } from './folk.js';
import { buildShop, shopGeometry, glassGeometry, shopMaterial, DEPTH } from './shop-rooms.js';
import { streetOf, shopsOf } from './street-plan.js';
import { NAMES } from './names.js';
import { NameBoards, nameMaterial, nameFront } from './name-signs.js';
import { worksMaterial } from './works-art.js';
import { JAMB, PAINT } from './street-looks.js';
import './street-rooms.js';

const NEAR = 48, FAR = 64, MOST = 7, FRAME = ['#2a2520', '#f3ead8'];
const half = ({ x0, x1, z0, z1, ...q }) => ({ ...q, x0: -x1, x1: -x0, z0: -z1, z1: -z0 });
/** The first front of every trade and every name, in one pass over the nearer bays and then those the rarest firms stand in. */
const FIRST = (() => { const out = new Map(), put = (k, s) => { if (!out.has(k)) out.set(k, s); }, rare = NAMES.filter(q => q.sign !== -1).map(q => q.n); for (const [a, b] of [[14, 130], [600, 660]]) for (let i = a; i < b && !(a > 14 && rare.every(n => out.has(n))); i++) for (const s of shopsOf(i)) { if (s.level < 1 || s.level > 3 || s.x1 - s.x0 <= 6) continue; if (s.name !== undefined) put(s.name, s); else if (s.trade && s.high < 6 && s.x1 - s.x0 > 8) put(s.trade, s); } return out; })();
const see = (s, id, group, name, note, z, hour, pitch) => { const t = s.side < 0 ? 1 : -1, m = (s.x0 + s.x1) / 2, off = z < 40 ? (m > 0 ? -3.4 : 3.4) : s.door - m; return { id, group, name, note, X: s.bay * BAY + t * (m + off), y: s.level * 100, z: s.side * z, yaw: z < 40 ? Math.atan2(s.side * (44 - z), -t * off) * 180 / Math.PI : s.side * 90, pitch, hour, fov: z < 40 ? 72 : undefined }; };
/** The halls of Health and of the Ambulance are staffed by doctors. */
const careAt = s => { if (s.level !== SEAT_LEVEL || !inSeat(s.bay)) return false; const h = houseOf(variantOf(s.bay), s.side); return h?.en === 'Health' || h?.en.startsWith('Ambulance'); };
export const views = [...[['grocer', 'A grocer'], ['bakery', 'A bakery'], ['coffee', 'A coffee house'], ['books', 'A bookshop'], ['pharmacy', 'A pharmacy'], ['lobby', 'The lobby of a house']].flatMap(([trade, name], n) => { const s = FIRST.get(trade); return s ? [see(s, 'street-' + trade, 'Inside', name, 'An ordinary shop front, and a room one can walk into', 41.4, 11 + n * 2, 2)] : []; }),
  ...NAMES.flatMap(q => { if (q.sign === -1) return []; const s = FIRST.get(q.n); return s ? [see(s, 'shop-' + q.id, q.trade ? 'Finance' : 'Shops by name', q.name, undefined, 36.4, 15 + q.n % 4 * 1.7, 12)] : []; })];

export function create(ctx) {
  const shade = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, fog: false }), inside = shopMaterial(), rooms = new Map(), open = new Map(), facades = new WeakMap(), bad = new Set(), P = ctx.player, stats = { built: 0, ms: 0, worst: 0, cut: 0 };
  const key = s => s.bay + '|' + s.level + '|' + s.side + '|' + s.x0, away = s => { const t = s.side < 0 ? 1 : -1, a = s.bay * BAY + Math.min(t * s.x0, t * s.x1), b = s.bay * BAY + Math.max(t * s.x0, t * s.x1); return Math.abs(P.y - s.level * 100) > 22 || P.y < -10 ? 1e9 : Math.hypot(Math.max(a - P.X, 0, P.X - b), Math.max(0, 44 - P.z * s.side)); };
  /** The pane and its bars, in the real frame. The frame of the facade reaches in front of it and stays. */
  function boxOf(s) { const z = -44 - s.rec, q = { x0: s.x0 + JAMB - .03, x1: s.x1 - JAMB + .03, y0: s.level * 100 - .05, y1: s.level * 100 + s.high + .06, z0: z - .1, z1: z + .24, back: z - DEPTH }; return s.side < 0 ? q : { ...half(q), back: -q.back }; }
  function* build(s) {                  // one step a frame: the room, its skin, the rest

    const S = new Skin(), B = new Boards(), N = new NameBoards(), G = [], y = s.level * 100, south = s.side > 0, r = buildShop(S, B, G, { id: 300, trade: 'street-' + s.trade, x0: s.x0, x1: s.x1, door: s.door, half: s.half, front: -44 - s.rec, high: s.high - .02, open: s.high, design: s.design, look: PAINT[s.trade][s.look], bare: true, names: N, name: s.name }, y, s.seed, s.name === undefined ? FRAME : ['#' + NAMES[s.name].bg.toString(16).padStart(6, '0'), '#ffffff']); yield;
    const turn = (p, n) => { for (let k = 0; k < p.length; k += 3) { p[k] = -p[k]; p[k + 2] = -p[k + 2]; n[k] = -n[k]; n[k + 2] = -n[k + 2]; } }; if (south) turn(S.p, S.n); const g = glassGeometry(G); if (south) turn(g.attributes.position.array, g.attributes.normal.array); g.computeBoundingSphere(); g.computeBoundingBox(); const skin = shopGeometry(S); yield;
    const put = q => ({ ...(south ? half(q) : q), room: true }), flip = ([x, z, t]) => south ? [-x, -z, t + Math.PI] : [x, z, t], solid = r.solid.map(put), f = put({ x0: s.x0 + JAMB + .02, x1: s.x1 - JAMB - .02, z0: -44 - s.rec - DEPTH + .1, z1: -43.4 });
    const meshes = [[skin, inside, 0], [g, MAT.glassRail, 4], ...(N.count ? [[(south && N.turn(0), N.geometry()), nameMaterial(), 0]] : [])].map(([geometry, material, order]) => { const o = new THREE.Mesh(geometry, material); o.renderOrder = order; o.matrixAutoUpdate = false; o.raycast = () => {}; o.userData = { mod: 'street', lod: 0, top: y + s.high, y0: y, y1: y + 5, reach: 75 }; return o; });
    const w = s.x1 - s.x0 - 2 * JAMB, veil = new THREE.Mesh(new THREE.PlaneGeometry(w, s.high), shade); veil.geometry.translate((south ? -1 : 1) * (s.x0 + s.x1) / 2, y + s.high / 2, s.side * (44 + s.rec)); veil.geometry.computeBoundingSphere(); veil.castShadow = true; veil.matrixAutoUpdate = false; veil.raycast = () => {}; veil.userData = { mod: 'street', lod: 0, top: y + s.high }; meshes.push(veil);      // unseen: the pane that was taken out kept the sun off the pavement
    return { s, meshes, solid, box: boxOf(s), walk: { x0: f.x0, x1: f.x1, z0: f.z0, z1: f.z1, y }, chunk: null, folk: { y, wears: careAt(s) ? 'doctor' : UNIFORM[s.trade], side: s.side, level: s.level, back: s.rec, id: hash(s.seed, 5) % 997, x0: south ? -s.x1 : s.x0, x1: south ? -s.x0 : s.x1, door: south ? -s.door : s.door, staff: r.staff.map(flip), spots: r.spots.map(flip), solid } };
  }
  /** The part of geometry g outside the boxes: every vertex shared, only the index its own. Null if nothing falls away. */
  function without(g, boxes) {
    const pos = g.attributes.position, idx = g.index; if (!pos || !idx || g.groups.length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity || g.userData.split) return null; if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox, list = boxes.filter(q => b.max.y > q.y0 && b.min.y < q.y1 && b.max.z > q.z0 && b.min.z < q.z1 && b.max.x > q.x0 && b.min.x < q.x1); if (!list.length) return null;
    const il = pos.isInterleavedBufferAttribute, arr = il ? pos.data.array : pos.array, st = il ? pos.data.stride : 3, off = il ? pos.offset : 0, src = idx.array, n = idx.count, ya = Math.min(...list.map(q => q.y0)), yb = Math.max(...list.map(q => q.y1)), drop = [], within = (o, q) => arr[o] >= q.x0 && arr[o] <= q.x1 && arr[o + 1] >= q.y0 && arr[o + 1] <= q.y1 && arr[o + 2] >= q.z0 && arr[o + 2] <= q.z1;
    for (let t = 0; t < n; t += 3) { const a = src[t] * st + off, y = arr[a + 1]; if (y < ya || y > yb) continue; for (const q of list) if (within(a, q) && within(src[t + 1] * st + off, q) && within(src[t + 2] * st + off, q)) { drop.push(t); break; } } if (!drop.length) return null;
    const keep = new src.constructor(n - drop.length * 3); let k = 0, from = 0; for (const t of drop) { keep.set(src.subarray(from, t), k); k += t - from; from = t + 3; } keep.set(src.subarray(from, n), k); stats.cut += drop.length;
    const out = new THREE.BufferGeometry(); for (const name in g.attributes) out.setAttribute(name, g.attributes[name]); out.setIndex(new THREE.BufferAttribute(keep, 1)); out.boundingBox = b; out.boundingSphere = g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere); out.userData = { ...g.userData, shared: true }; return out;
  }
  const free = g => { for (const name in g.attributes) g.deleteAttribute(name); g.dispose(); };       // the vertices belong to the facade
  function carve(s, q) {
    const za = Math.min(q.z0, q.back), zb = Math.max(q.z1, q.back); if (s.room || s.x1 <= q.x0 || s.x0 >= q.x1 || s.z1 <= za || s.z0 >= zb || s.y1 <= q.y0 + .1 || s.y0 >= q.y1 - .1) return [s]; const out = [];
    if (s.x0 < q.x0) out.push({ ...s, x1: q.x0 }); if (s.x1 > q.x1) out.push({ ...s, x0: q.x1 }); const m = { ...s, x0: Math.max(s.x0, q.x0), x1: Math.min(s.x1, q.x1) }; if (m.z0 < za) out.push({ ...m, z1: za }); if (m.z1 > zb) out.push({ ...m, z0: zb }); return out;
  }
  /** Brings bay i in line with the rooms that are open there. */
  function fit(i) {
    const c = ctx.chunks.live.get(i), here = [...open.values()].filter(o => o.s.bay === i); if (!c || c.lod) { for (const o of here) o.chunk = null; return; }
    let f = facades.get(c); if (!f) facades.set(c, f = { solid: c.solid.slice(), walk: c.walk.slice(), swaps: new Map() });
    for (const o of c.group.children) { if (!o.geometry || o.isInstancedMesh || o.userData.mod !== 'buildings') continue; const old = f.swaps.get(o), base = old ? old.base : o.geometry, g = here.length ? without(base, here.map(q => q.box)) : null; if (g) { o.geometry = g; f.swaps.set(o, { base, g }); } else if (old) { o.geometry = base; f.swaps.delete(o); } if (old) free(old.g); }
    let solid = f.solid; for (const q of here) solid = solid.flatMap(s => carve(s, q.box)); c.solid.length = 0; c.solid.push(...solid, ...here.flatMap(q => q.solid)); c.walk.length = 0; c.walk.push(...f.walk, ...here.map(q => q.walk));
    for (const q of here) { q.chunk = c; for (const m of q.meshes) if (m.parent !== c.group) c.group.add(m); } rooms.set(i, here.map(q => q.folk));
  }
  function shut(k) { const o = open.get(k); open.delete(k); for (const m of o.meshes) { m.parent?.remove(m); m.geometry.dispose(); } fit(o.s.bay); if (!rooms.get(o.s.bay)?.length || !ctx.chunks.live.has(o.s.bay)) rooms.delete(o.s.bay); }
  /** What the named shops of bay i hang out. */
  function buildBay(i, lod) {
    if (lod > 1) return null; const list = shopsOf(i).filter(s => s.name !== undefined); if (!list.length) return null; const S = new Skin(), N = new NameBoards();
    for (const s of list) { const a = S.p.length, b = N.count; nameFront(S, N, s); if (s.side > 0) { for (let k = a; k < S.p.length; k += 3) { S.p[k] *= -1; S.p[k + 2] *= -1; S.n[k] *= -1; S.n[k + 2] *= -1; } N.turn(b); } }
    return { meshes: [{ geometry: S.geometry(), material: worksMaterial(), cast: !lod }, { geometry: N.geometry(), material: nameMaterial(), cast: false }] };
  }
  /** A guard beside the door of every bank, and two of the police at the middle doors of The Seat. */
  function atDoors(stand) {
    const level = Math.round(P.y / 100), c = Math.round(P.X / BAY); if (Math.abs(P.y - level * 100) > 12) return; const list = [];
    const post = (i, x, z, yaw, id, wears) => { const X = i * BAY + x, d = Math.hypot(X - P.X, z - P.z); if (d < 42 && d > .6) list.push([d, X, z, yaw, id, wears]); };
    for (let i = c - 1; i <= c + 1; i++) {
      for (const s of shopsOf(i)) if (s.trade === 'bank' && s.level === level) { const t = s.side < 0 ? 1 : -1, m = (s.x0 + s.x1) / 2, e = s.door > m ? -1 : 1; post(i, t * (s.door + e * (s.half + .75)), s.side * 42.45, s.side < 0 ? 0 : Math.PI, s.seed * 8 + (s.seed >> 3) % 2, 'guard'); }
      if (inSeat(i) && level === SEAT_LEVEL) for (const side of [-1, 1]) for (const w of [-1, 1]) for (const e of [-1, 1]) if (!houseOf(variantOf(i), side)?.rooms) post(i, w * 41.95 + e * 3.7, side * 42.3, (side < 0 ? 0 : Math.PI) + e * side * .1, (i * 8 + w + 1) * 8 + (e > 0 ? 1 : 0), 'police'); else if (hash(i, side, w, 88) % 4) post(i, w * 41.95 + e * 6.9, side * 42.1, (side < 0 ? 0 : Math.PI) + e * side * .16, (i * 8 + w + 1) * 8 + (e > 0 ? 1 : 0), 'police');
    }
    list.sort((a, b) => a[0] - b[0]); for (const [d, X, z, yaw, id, wears] of list.slice(0, 4)) stand(X, level * 100, z, yaw, id, d < 4 ? 0 : d < 14 ? 1 : 2, 0, -1, null, 1, wears);
  }
  const inShops = shopFolk(rooms); let job = null, hooked = false, passed = 0, tick = 0;
  function update(dt = 0) {
    passed = dt; const people = ctx.systems.people; if (!hooked && people?.guests) { hooked = true; people.guests.unshift(atDoors); people.guests.push(stand => { const h = ctx.env.hour; if (h > 6.5 || h < .5) inShops(stand, P, passed); }); }
    // a bay that was put together anew has its painted panes back
    for (const o of open.values()) { const c = ctx.chunks.live.get(o.s.bay); if (c !== o.chunk && c && !c.lod) { for (const m of o.meshes) m.parent?.remove(m); fit(o.s.bay); return; } }
    if (tick++ & 3 && !job) return; for (const [k, o] of open) if (away(o.s) > FAR) { shut(k); return; }
    if (job) { const t = performance.now(); let q; try { q = job.it.next(); } catch (e) { bad.add(job.k); job = null; throw e; } if (q.done) { open.set(job.k, q.value); fit(q.value.s.bay); stats.built++; job = null; } const ms = performance.now() - t; stats.ms += ms; stats.worst = Math.max(stats.worst, ms); return; }
    const b = Math.round(P.X / BAY); let best = null, bd = NEAR; for (let i = b - 1; i <= b + 1; i++) { const c = ctx.chunks.live.get(i); if (!c || c.lod) continue; for (const s of streetOf(i)) { const d = away(s); if (d < bd && !open.has(key(s)) && !bad.has(key(s))) { bd = d; best = s; } } }
    if (!best) return; if (open.size >= MOST) { let far = null, fd = bd + 6; for (const [k, o] of open) { const d = away(o.s); if (d > fd) { fd = d; far = k; } } if (!far) return; shut(far); return; }
    job = { k: key(best), it: build(best) };
  }
  return { name: 'street', buildBay, update, rooms, open, stats, settled: () => tick > 8 && !job };
}
