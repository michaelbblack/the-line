// A home over the canyon, beside the lifts of core 12 and 21 m above Lantern Row: ride the lift to "Homes, floor 221",
// cross the landing, and walk through to the balcony. The rooms are in home-room.js and their light in
// assets/rooms/home.bin (tools/bake-room.mjs home). This module cuts the lower storey of one block out of the
// building, puts the balcony, the walls and the landing in its place, draws the rooms and moves the doors.
// Bay-local metres; y from the floor of the home unless it says otherwise.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { M } from '../materials.js';
import { U } from '../core/shared.js';
import { Skin, Glass, Cards, KIND } from './luxury-kit.js';
import { skinMaterial, glassMaterial, wordmarks } from './luxury-materials.js';
import { createClearing } from './luxury-clear.js';
import { Fine, FIN, roomMaterial, litGeometry, Slider } from './interior-kit.js';
import { EYE } from '../core/player.js';
import * as H from './home-goods.js';
import { BAY_I, FLOOR_Y as Y, X0, X1, ZF, ZG, ZB, ZE, TOP, SLIDE, FRONT, WINDOW, OPENINGS, BLOCKS, SEATS, face, parts } from './home-room.js';

const BX = BAY_I * BAY, MAKE = 130, NEAR = 42, FAR = 52;                    // metres: made within the first, drawn within the others
const WEST = -30.5, EAST = -11, LAND = { x1: 1.3, z0: -43.93, z1: -40.2 }, LIFT_X = -2.75, RAIL = ZF - .62, PLANTER = .5;

const CLEAR = [
  // the storey itself: its front, its flank towards the lifts, up to the floor above
  { mod: 'buildings', bays: [BAY_I], x: [WEST + .002, EAST + .05], y0: 221.01, y1: 224.46, z0: -45.1, z1: -24, deck: -1, cut: true, solid: false },
  // the glass of the lift shaft where the landing doors are
  { mod: 'lifts', bays: [BAY_I], x: [LIFT_X - 1.44, LIFT_X + 1.44], y0: Y - .1, y1: Y + 2.7, z0: -44.3, z1: -43.9, deck: -1, cut: true, solid: false },
  // what hangs from the terrace above would cover the view
  { mod: 'none', bays: [BAY_I], x: [WEST - .5, EAST + .5], y0: 223, y1: 229.5, z0: -28.2, z1: -24, deck: -1, solid: false, vines: true },
  { mod: 'greenery', bays: [BAY_I], x: [WEST - .5, EAST + .5], y0: 219.5, y1: 228.75, z0: -27.3, z1: -24, deck: -1, solid: false },
];

const WALK = [{ x0: X0, x1: X1, z0: ZB, z1: RAIL, y: Y }, { x0: -15, x1: EAST + .02, z0: ZE, z1: ZB, y: Y }, { x0: EAST - .3, x1: LAND.x1, z0: LAND.z0, z1: LAND.z1, y: Y }];
/** What stands on the balcony and the landing: x, z, width, depth, height. */
const FURNITURE = [[-20.9, -29.22, .75, .9, .8], [-18.9, -29.22, .75, .9, .8], [-19.9, -29.1, .42, .42, .4], [-29.75, -29.25, .75, .75, 2], [-12.3, -29.45, 1.5, .5, .45], [-26.6, -29.3, .8, .7, .74], [-27.3, -29.3, .4, .4, .8], [-25.9, -29.3, .4, .4, .8], [-22, -29.4, .45, .45, .8], [-23.9, -29.4, .4, .4, .7], [-10.55, -40.65, .5, .5, 1.2]];
/** Walls and furniture that stop the walker. */
const SOLID = (() => {
  const o = BLOCKS.slice(), add = (x0, x1, z0, z1, y1 = 3) => o.push({ x0, x1, y0: 0, y1, z0, z1 });
  add(WEST - .3, X0, ZE, ZF); add(X1, EAST, ZB, WINDOW.z0); add(X1, EAST, WINDOW.z0, WINDOW.z1); add(X1, EAST, WINDOW.z1, ZF);                     // flanks
  add(X1, EAST, ZE - .3, FRONT.z - FRONT.w / 2); add(X1, EAST, FRONT.z + FRONT.w / 2, ZB);
  add(X0, X1, RAIL, ZF, 1.1); add(X0, SLIDE.x - SLIDE.w, ZG - .06, ZG + .06); add(SLIDE.x + SLIDE.w, X1, ZG - .06, ZG + .06);                          // the rail and the fixed glass
  add(EAST, LAND.x1, LAND.z1 - .05, LAND.z1 + .05, 1.15); add(LAND.x1 - .05, LAND.x1 + .05, LAND.z0, LAND.z1, 1.15); add(EAST, -9, -45.5, -43.95);
  for (const [x, z, w, d, h] of FURNITURE) add(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h);
  return o;
})();

function outside(S, G, lod) {
  const near = lod < 1, CON = 0xa59c8f, con = (c = CON) => S.set(c, .88), bronze = () => S.set(0x4b3a2d, .42, .8, 0, KIND.BRONZE), y = v => Y + v;
  const F = (ax, p, dir, a0, a1, y0, y1, h) => face(S, ax, p, dir, a0, a1, y(y0), y(y1), h?.map(q => [q[0], q[1], y(q[2]), y(q[3])]));
  // the concrete tray: planter along the edge, flanks, the slab of the floor above
  con(); F('z', ZF + .04, 1, WEST, EAST, -.09, PLANTER); F('z', ZF + .02, 1, WEST, EAST, TOP - .02, 3.37); S.flat(WEST, EAST, ZF - .12, ZF + .04, y(PLANTER), 1); S.flat(WEST, EAST, ZF, ZF + .04, y(-.09), -1); S.flat(WEST, EAST, ZF - .2, ZF + .02, y(TOP - .02), -1); S.flat(WEST, EAST, ZF - .05, ZF + .02, y(3.37), 1);
  F('z', RAIL, -1, X0, X1, 0, PLANTER); S.flat(X0, X1, RAIL, RAIL + .09, y(PLANTER), 1); S.set(0x2c2219, 1); S.flat(X0, X1, RAIL + .09, ZF - .12, y(PLANTER - .07), 1); con(0x8f877b); F('z', ZF - .12, -1, X0, X1, PLANTER - .07, PLANTER); F('z', RAIL + .09, 1, X0, X1, PLANTER - .07, PLANTER);
  con(); F('z', ZF + .02, 1, WEST, X0, PLANTER, TOP); F('z', ZF + .02, 1, X1, EAST, PLANTER, TOP); F('x', WEST, -1, -29.5, ZF + .03, -.09, 3.37); F('x', X0, 1, ZG, ZF, 0, TOP); F('x', X1, -1, ZG, ZF, 0, TOP);
  const fd = [FRONT.z - FRONT.w / 2, FRONT.z + FRONT.w / 2, 0, FRONT.h], win = [WINDOW.z0, WINDOW.z1, WINDOW.y0, WINDOW.y1]; con(0xada496); F('x', EAST, 1, -40.1, ZF + .03, -.09, 3.37, [win]); S.set(0x8a6444, .6, 0, .08, KIND.TIMBER); F('x', EAST, 1, -45.2, -40.1, -.09, 3.37, [fd]);
  // balcony floor of boards, a boarded soffit with a line of light
  const planks = near ? 17 : 1, w = (ZG - RAIL) / -planks; for (let i = 0; i < planks; i++) { const t = .84 + .3 * ((i * 7919) % 13) / 13; S.set(0x8b6a4b, .75, 0, .05); S.col = S.col.map(c => c * t); S.flat(X0, X1, ZG + i * w + .004, ZG + (i + 1) * w - .004, y(.0), 1); } S.set(0x1d1713, 1); S.flat(X0, X1, ZG, RAIL, y(-.012), 1);
  const so = near ? 14 : 1, sw = (ZF - ZG) / so; for (let i = 0; i < so; i++) { const t = .86 + .26 * ((i * 104729) % 11) / 11; S.set(0xa47c55, .6, 0, .09); S.col = S.col.map(c => c * t); S.flat(X0, X1, ZG + i * sw + .005, ZG + (i + 1) * sw - .005, y(TOP - .01), -1); } S.set(0x1d1713, 1); S.flat(X0, X1, ZG, ZF, y(TOP), -1); S.set(0xffd2a0, .5, 0, 1.6); S.flat(X0 + .1, X1 - .1, ZG + .1, ZG + .13, y(TOP - .014), -1);
  bronze(); if (near) { for (let i = 0; i <= 10; i++) { const x = X0 + .03 + (X1 - X0 - .06) * i / 10; S.box(x - .012, x + .012, y(PLANTER), y(1.08), RAIL + .01, RAIL + .05, 'fblr'); } } S.box(X0, X1, y(1.06), y(1.1), RAIL + .005, RAIL + .055, 'fbtu');
  /* ---------- the landing ---------- */
  const { x1, z0, z1 } = LAND; con(); S.box(EAST, x1 + .12, y(-.34), y(-.02), z0, z1 + .12, 'frul'); S.set(0xffd9a8, .4, 0, .1, KIND.PAVING); S.flat(EAST, x1 + .12, z0, z1 + .12, y(0), 1); S.set(0xffd2a0, .5, 0, 1.8); S.box(EAST, x1, y(-.2), y(-.16), z1 + .12, z1 + .125, 'f');
  bronze(); S.box(EAST, x1, y(1.1), y(1.15), z1 - .03, z1 + .03, 'fbtu'); S.box(x1 - .03, x1 + .03, y(1.1), y(1.15), z0, z1, 'lrtu'); if (near) { for (let i = 0; i <= 7; i++) { const x = EAST + .05 + (x1 - EAST - .08) * i / 7; S.box(x - .012, x + .012, y(0), y(1.1), z1 - .02, z1 + .02, 'fblr'); } for (let i = 1; i < 3; i++) { const z = z1 + (z0 - z1) * i / 2.2; S.box(x1 - .02, x1 + .02, y(0), y(1.1), z - .012, z + .012, 'fblr'); } }
  S.box(EAST, x1 + .12, y(2.86), y(3.05), z0, z1 + .2, 'frt'); S.set(0x9a7048, .55, 0, .12, KIND.TIMBER); S.flat(EAST, x1 + .12, z0, z1 + .2, y(2.86), -1); S.set(0xffdcb0, .5, 0, 3); for (const z of [-41.0, -43.3]) S.flat(EAST + .3, x1 - .3, z - .03, z + .03, y(2.85), -1);
  // portal of the lift: jambs, a dark head
  bronze(); for (const e of [-1, 1]) S.box(LIFT_X + e * 1.16 - .28, LIFT_X + e * 1.16 + .28, y(0), y(2.86), -44.18, -43.9, 'flr'); S.set(0x211d1a, .4, .5); S.box(LIFT_X - .9, LIFT_X + .9, y(2.3), y(2.86), -44.18, -43.94, 'fu'); S.set(0xffdcb0, .5, 0, 2.5); S.front(LIFT_X - .5, LIFT_X + .5, y(2.38), y(2.41), -43.93);
  S.set(0x211d1a, .5, .3); S.box(EAST, EAST + .05, y(1.3), y(1.75), FRONT.z - FRONT.w / 2 - .62, FRONT.z - FRONT.w / 2 - .17, 'fbrtu'); S.set(0xffdcb0, .5, 0, 2.2); S.box(EAST, EAST + .035, y(FRONT.h + .07), y(FRONT.h + .1), FRONT.z - .6, FRONT.z + .6, 'rtu');
}
/** The rooms as they look from farther off. */
function painted() {
  const G = new Glass(), seed = [3, 8, 5, 9]; [[X0, -26.27], [-26.13, -22.44], [-22.3, -16.85], [-16.85, X1]].forEach(([a, b], i) => G.front(a, b, Y + .05, Y + 2.9, ZG, { d: 6, a: [0, 2], b: [0, 2.4], back: i > 1 ? 2 : 3, wall: 0xe2d6c2, accent: 0x9a5b42, seed: seed[i], lux: .75 }));
  G.pane([EAST - .08, Y + WINDOW.y0, WINDOW.z1], [EAST - .08, Y + WINDOW.y0, WINDOW.z0], [EAST - .08, Y + WINDOW.y1, WINDOW.z0], [EAST - .08, Y + WINDOW.y1, WINDOW.z1], { d: 6, back: 2, wall: 0xe2d6c2, accent: 0x9a5b42, seed: 4, lux: .75 }, 0, 0, 4.8, 2.25, 4.8, 2.25); return G.geometry();
}
/** Clear panes in quads of four corners. */
function sheets(list) {
  const p = [], n = [], i = [], uv = []; for (const q of list) { const k = p.length / 3, a = new THREE.Vector3(...q[0]), u = new THREE.Vector3(...q[1]).sub(a).cross(new THREE.Vector3(...q[3]).sub(a)).normalize(); for (const c of q) { p.push(...c); n.push(u.x, u.y, u.z); } uv.push(0, 0, 1, 0, 1, 1, 0, 1); i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); return g;
}
const acrossX = (a, b, y0, y1, z) => [[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], acrossZ = (x, a, b, y0, y1) => [[x, y0, b], [x, y0, a], [x, y1, a], [x, y1, b]];

/** Chairs, a bench and pots out of doors, in the plain finishes of the exterior material. */
function outdoorThings() {
  const S = new Fine(); let s = 7; const rnd = () => { s = s * 1103515245 + 12345 & 0x7fffffff; return s / 0x7fffffff; }; S.cell = 9;
  for (const x of [-20.9, -18.9]) S.at(x, 0, -29.22, x < -20 ? .16 : -.16, 1, () => H.armchair(S, 0xd8cbb4)); S.at(-19.9, 0, -29.1, 0, 1, () => { H.roundTable(S, .25, .42, () => H.stone(S, 0xcfc4b4)); S.at(.05, .42, 0, 0, 1, () => H.glassware(S)); S.at(-.09, .42, .06, 0, 1, () => H.glassware(S)); });
  S.at(-26.6, 0, -29.3, 0, 1, () => { H.roundTable(S, .38, .73, () => H.wood(S, 0x7a5a40)); S.at(0, .73, 0, 0, 1, () => H.jar(S, .06, .18, 0xa9583a)); }); S.at(-27.25, 0, -29.3, Math.PI / 2, 1, () => H.chair(S, 0xcdb98f)); S.at(-25.95, 0, -29.3, -Math.PI / 2, 1, () => H.chair(S, 0xcdb98f));
  S.at(-12.3, 0, -29.45, 0, 1, () => { H.wood(S, 0x8b6a4b); for (let i = 0; i < 5; i++) S.at(0, .4, -.22 + i * .11, 0, 1, () => S.soft(1.5, .03, .095, .006, 1)); for (const e of [-1, 1]) S.box(e * .6 - .03, e * .6 + .03, 0, .4, -.22, .22, 'fblr'); });
  S.at(-29.75, 0, -29.25, 0, 1, () => H.broadleaf(S, 2.1, 12, rnd, 0xa08c74)); S.at(-10.55, 0, -40.65, 0, 1, () => H.broadleaf(S, 1.35, 9, rnd, 0x6d6257)); for (const [x, k] of [[-22.0, 1], [-23.9, .8]]) S.at(x, 0, -29.4, 0, k, () => { S.set(0xb58a66, .9); S.turn([[.14, 0], [.18, .02], [.24, .34], [.25, .36], [.22, .36], [.2, .3], [0, .3]], 28); });
  for (let i = 3; i < S.s.length; i += 4) S.s[i] = 0; return S;
}

export const views = [
  { id: 'apartment', name: 'Front door of a home', note: 'The landing at floor 221, beside the lifts', X: BX - 4.6, y: Y, z: -41.7, yaw: 176, pitch: -1, hour: 16.2, fov: 68 },
  { id: 'apartment-in', name: 'A home over the canyon', note: 'Lounge, kitchen and the glass front', X: BX - 14.2, y: Y, z: -37.9, yaw: 138, pitch: -3, hour: 16.2, fov: 72 },
  { id: 'apartment-balcony', name: 'The balcony of a home', note: '221 m up, over Lantern Row', X: BX - 24.5, y: Y, z: -28.3, yaw: 34, pitch: -6, hour: 17.3, fov: 72 },
];

export async function create(ctx) {
  const P = ctx.player, root = new THREE.Group(), skin = skinMaterial(), far = new THREE.Mesh(painted(), glassMaterial()), clearing = createClearing(ctx, CLEAR), names = wordmarks(['221', 'HOMES']); ctx.scene.add(root); root.visible = false; root.add(far);
  const plantAt = await import('./greenery.js').then(m => m.plantAt, () => null), mesh = (g, mt, parent) => { const o = new THREE.Mesh(g, mt); o.castShadow = o.receiveShadow = false; parent.add(o); return o; };
  const mt = roomMaterial(U, { box: [X0, X1, 0, TOP, ZB, ZG], eye: [-17.2, 1.6, -33.4] }), glassy = roomMaterial(U, { box: [X0, -26.27, 0, TOP, ZB, -36.19], eye: [-28, 1.5, -37.2], size: 256 });
  let room = null, slide = null, front = null, cabin = null, making = null, made = null, light = null, asked = false, body = null, seen = null, since = 9, seat = null;

  function buildBay(i, lod) {
    if (i !== BAY_I || lod > 1) return null; const S = new Skin(), C = new Cards(); outside(S, null, lod);
    const meshes = [{ geometry: S.geometry(), material: skin, cast: true }];
    if (!lod) { const a = names.aspect('221'), h = .17, z = FRONT.z - FRONT.w / 2 - .395; C.quad([EAST + .056, Y + 1.44, z + h * a / 2], [EAST + .056, Y + 1.44, z - h * a / 2], [EAST + .056, Y + 1.44 + h, z - h * a / 2], [EAST + .056, Y + 1.44 + h, z + h * a / 2], names.rect('221'), [1, .84, .62]); const b = names.aspect('HOMES'), k = .17; C.front(LIFT_X - k * b / 2, LIFT_X + k * b / 2, Y + 2.52, Y + 2.52 + k, -43.93, names.rect('HOMES'), [1, .84, .62]); meshes.push({ geometry: C.geometry(), material: names.material, cast: false, receive: false, order: 2 }); }
    const pots = []; for (let k = 0; k < 17; k++) pots.push({ x: X0 + .6 + k * 1.1, y: Y + PLANTER - .1, z: ZF - .3, s: .34 + .14 * ((k * 37) % 10) / 10, type: ['bush', 'bush', 'white', 'bush', 'bloom'][k % 5], yaw: k * 1.9 });
    for (const [x, s] of [[-22.0, .36], [-23.9, .3]]) pots.push({ x, y: Y + .28, z: -29.4, s, type: 'bush', yaw: x }); const p = plantAt?.(pots, lod); if (p) for (const m of p.meshes) meshes.push({ ...m, cast: false });
    return { meshes, solid: [], walk: lod ? [] : WALK };
  }

  /* ---------- making the rooms, a few milliseconds at a time ---------- */
  function make(budget) {
    if (!asked) { asked = true; fetch(new URL('../../assets/rooms/home.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error(r.status))).then(b => { light = b; }, e => { light = new ArrayBuffer(12); console.warn('home light', e.message); }); making = parts(); }
    const t0 = performance.now(); while (making && performance.now() - t0 < budget) { const r = making.next(); if (r.done) { made = r.value.S; making = null; return; } } if (made && light) build();
  }
  function leaf(w, h, e, z = .025) { const g = new THREE.Group(), S = new Fine(), a = Math.min(0, e * w), b = Math.max(0, e * w); S.cell = 9; S.set(0x4a3a2d, .4, .8, 0, FIN.METAL); for (const x of [a, b - .06]) S.box(x, x + .06, 0, h, -z, z, 'fblr'); S.box(a, b, 0, .08, -z, z, 'fbt'); S.box(a, b, h - .07, h, -z, z, 'fbu'); S.bar([[e * .1, .9, .05], [e * .1, 1.4, .05]], .012, 7); S.bar([[e * .1, .9, -.05], [e * .1, 1.4, -.05]], .012, 7); mesh(litGeometry(S, null, [.9, .3]), mt, g); const q = mesh(new THREE.PlaneGeometry(w - .12, h - .15), M.glassRail, g); q.position.set((a + b) / 2, h / 2, 0); q.renderOrder = 4; return g; }
  function build() {
    room = new THREE.Group(); room.position.y = Y; const h = new DataView(light), n = made.p.length / 3, ok = h.getUint32(4, true) === n && h.getUint32(8, true) === made.i.length; if (!ok) console.warn('home: run tools/bake-room.mjs home');
    body = mesh(litGeometry(made, ok ? { day: new Uint8Array(light, 12, n * 3), lamp: new Uint8Array(light, 12 + n * 3, n * 3) } : null), mt, room); made = light = null;
    const g = mesh(sheets([...OPENINGS.filter(o => !o.east && Math.abs(o.x - SLIDE.x) > .1).map(o => acrossX(o.x - o.w / 2, o.x + o.w / 2, .07, 2.85, ZG)), acrossZ(-11.07, WINDOW.z0, WINDOW.z1, WINDOW.y0, WINDOW.y1), acrossX(-28.95, -28.25, .0, 2.1, -36.35).map(([x, y, z]) => [x - .55, y, z + .0])]), M.glassRail, room); g.renderOrder = 4;
    slide = new Slider(SLIDE.w - .1, e => leaf(SLIDE.w, SLIDE.h, e)); slide.group.position.set(SLIDE.x, 0, ZG - .09); room.add(slide.group);
    // the front door is one leaf of wood that slides into the wall
    front = new Slider(FRONT.w - .04, e => { const o = new THREE.Group(); if (e > 0) return o; const S = new Fine(), w = FRONT.w; S.cell = .4; S.set(0x5f4331, .45, 0, 0, FIN.WALNUT); S.box(-w / 2, w / 2, .005, FRONT.h, -.03, .03, 'blrt'); const A = new Skin(); A.set(0x7a5437, .5, 0, .06, KIND.TIMBER); A.front(-w / 2, w / 2, .005, FRONT.h, .03); mesh(A.geometry(), skin, o).receiveShadow = true; S.set(0xa88f6e, .3, 1, 0, FIN.METAL); for (const s of [-1, 1]) S.bar([[-w / 2 + .1, .85, s * .045], [-w / 2 + .1, 1.35, s * .045]], .013, 8); mesh(litGeometry(S, null, [.5, .6]), mt, o); return o; });
    front.group.rotation.y = Math.PI / 2; front.group.position.set(EAST - .12, 0, FRONT.z); room.add(front.group);
    // landing doors of the lift: two leaves of glass
    cabin = new Slider(.8, e => { const o = new THREE.Group(), S = new Fine(), a = Math.min(0, e * .88), b = Math.max(0, e * .88); S.cell = 9; S.set(0x6b5643, .35, .9, 0, FIN.METAL); for (const x of [a, b - .05]) S.box(x, x + .05, 0, 2.32, -.02, .02, 'fblr'); S.box(a, b, 0, .1, -.02, .02, 'fbt'); mesh(litGeometry(S, null, [.5, .5]), mt, o); const q = mesh(new THREE.PlaneGeometry(.78, 2.2), M.glassClear, o); q.position.set((a + b) / 2, 1.2, 0); q.renderOrder = 4; return o; }); cabin.group.position.set(LIFT_X, 0, -44.08); room.add(cabin.group);
    const mirror = new Fine(); mirror.cell = 9; mirror.set(0xe8ecea, .03, 1, 0, FIN.MIRROR); mirror.front(-27.75, -26.45, 1.12, 2.04, ZB + .03); mesh(litGeometry(mirror, null, [.5, 1]), glassy, room);
    const o = mesh(outdoorThings().geometry(), skin, room); o.receiveShadow = true; root.add(room);
  }
  /** The pictures that polish and the mirror look into, taken again when the light outside has changed. */
  function look(dt) { since += dt; const k = U.uNight.value + U.uSkyAmb.value.g * .5 + U.uBounce.value.y; if (seen !== null && (since < 2 || Math.abs(k - seen) < .03 + .04 * Math.abs(seen))) return; seen = k; since = 0; mt.userData.capture(ctx.renderer, [body], OPENINGS);
    const own = body.material; glassy.uniforms.uCap.value = 1; body.material = glassy; glassy.userData.capture(ctx.renderer, [body], OPENINGS); body.material = own; }

  /* ---------- sitting down ---------- */
  const level = p => Math.abs(p.y - Y) < .6, local = p => p.X - BX, home = p => level(p) && local(p) > X0 && local(p) < EAST && p.z > ZE && p.z < ZF;
  function sit(s) {
    const from = { X: P.X, z: P.z }, out = s.out ? { X: BX + s.out[0], z: s.out[1] } : from, yaw = s.yaw * Math.PI / 180; let t = 0, up = 0; const low = s.low || 0; seat = { s, stand() { if (!up && t > 1) up = 1e-3; } };
    P.mount({ name: 'seat', eject() { seat = null; P.eye = EYE; },
      step(dt) { t += dt; P.speed = 0; if (up) up += dt; const u0 = Math.min(1, t / 1.1), v = up ? Math.max(0, 1 - up / .9) : u0, u = v * v * (3 - 2 * v), b = up ? out : from; P.X = b.X + (BX + s.x - b.X) * u; P.z = b.z + (s.z - b.z) * u; P.eye = EYE - (.52 + low) * u; if (!up && t < 1.2) { const d = Math.atan2(Math.sin(yaw - P.yaw), Math.cos(yaw - P.yaw)); P.yaw += d * (1 - Math.exp(-dt * 4)); } if (up > .9) { seat = null; P.eye = EYE; P.dismount(b.X, Y, b.z); } } }, 'ride');
  }
  function interactables(p) {
    if (seat) return [{ X: p.X, y: p.y, z: p.z, r: 2, label: 'Stand up', act: seat.stand }];
    if (!room?.visible || p.mode !== 'walk' || !home(p)) return []; const out = []; for (const s of SEATS) { const d = Math.hypot(s.x - local(p), s.z - p.z); if (d < 1.5) out.push({ X: BX + s.x, y: Y, z: s.z, r: 1.5, label: 'Sit down', act: () => sit(s) }); } return out;
  }

  ctx.chunks.extraSolid.push((X, y, z, r, h) => {
    const x = X - BX; if (x < WEST - 1 || x > LAND.x1 + 1 || z < ZE - 1 || z > ZF + 1 || y < Y - .5 || y > Y + 3) return false; const b = y - Y;
    for (const s of SOLID) if (x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r && b + h > s.y0 && b + .45 < s.y1) return true;
    if ((!front || front.open < .55) && x > X1 - r && x < EAST + r && Math.abs(z - FRONT.z) < FRONT.w / 2) return true;
    return (!slide || slide.open < .55) && Math.abs(x - SLIDE.x) < SLIDE.w && Math.abs(z - ZG) < .1 + r;
  });

  /* ---------- leaving out what cannot be seen from indoors (as in interior-travere.js) ---------- */
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), box = new THREE.Box3(), put = [];
  const inside = () => room?.visible && level(P) && local(P) > X0 && local(P) < X1 && P.z > ZE && P.z < ZG - .3;
  function hideCity() {
    if (!root.visible || !inside() || ctx.shadows.lights.some(l => l.shadow.needsUpdate)) return null; const cam = ctx.camera; frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
    const X = ctx.rx(BX), sees = (x0, x1, y0, y1, z0, z1) => { box.min.set(X + x0, Y + y0, z0); box.max.set(X + x1, Y + y1, z1); return frustum.intersectsBox(box); };
    if (sees(X0, X1, 0, 3, ZG - .1, ZG + .1) || sees(X1, EAST, WINDOW.y0, WINDOW.y1, WINDOW.z0, WINDOW.z1) || front.open > .01 && sees(X1, EAST, 0, FRONT.h, FRONT.z - .6, FRONT.z + .6)) return null;
    put.length = 0; for (const o of ctx.scene.children) if (o !== root && o.visible && !o.isLight) { o.visible = false; put.push(o); } const auto = ctx.renderer.shadowMap.autoUpdate; ctx.renderer.shadowMap.autoUpdate = false; return () => { for (const o of put) o.visible = true; ctx.renderer.shadowMap.autoUpdate = auto; };
  }

  let was = [0, 0];
  function update(dt) {
    clearing.update(); const c = ctx.chunks.live.get(BAY_I); root.visible = !!c && c.lod < 2; if (!root.visible) return; root.position.x = ctx.rx(BX); const x = local(P), d = Math.hypot(Math.max(0, X0 - x, x - LAND.x1), P.y - Y, Math.max(0, P.z - ZF, ZE - P.z));
    if (!room) { if (d < MAKE && !c.lod) make(d < 25 || ctx.shot ? 40 : 4); if (!room) return; }
    // from below only the boards under the balcony above show: the rooms are drawn for those at their height or over it
    const real = d < (room.visible ? FAR : NEAR) && P.y > Y - 12; room.visible = real; far.visible = !real; if (!real) return;
    const near = (q, z, r) => level(P) && Math.hypot(x - q, P.z - z) < r; front.update(dt, near(EAST, FRONT.z, 2.3), 1.1); slide.update(dt, near(SLIDE.x, ZG, 2.5), 1.1);
    const cab = ctx.systems.lifts?.cabin; cabin.open = cab && cab.i === BAY_I && cab.side < 0 && Math.abs(cab.y - Y) < .05 ? cab.open : 0; cabin.leaves.forEach((o, k) => { o.position.x = (k ? 1 : -1) * cabin.open * cabin.travel; });
    [front, slide].forEach((q, k) => { if (q.open > .02 && was[k] <= .02 || q.open < .98 && was[k] >= .98) ctx.emit('slide', Math.hypot(x - (k ? SLIDE.x : EAST), P.z - (k ? ZG : FRONT.z))); was[k] = q.open; }); look(dt);
  }
  return { name: 'home', views, buildBay, update, interactables, hideCity, get room() { return room; }, get doors() { return [front, slide]; }, get hush() { return inside() ? Math.min(1, .5 + (ZG - P.z) * .09) * (1 - .6 * (slide?.open || 0)) : 0; }, get seated() { return seat; }, cleared: clearing.stats };
}
