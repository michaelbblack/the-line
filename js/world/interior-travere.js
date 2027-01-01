// Travère, Lantern Row: the first building one can walk into. Stage 1: the plain shell, at full size, to settle
// scale and layout before materials, goods and people. A double-height hall behind the slot window, a gallery
// across the back with a salon, a stair along its edge and a glass lift at the other end.
//
// The street front is built by luxury-stores.js, which leaves the door and the slot open near by (lod 0); this
// module fills them: with the painted rooms of the other shops from afar, with the real room close to.
// Bay-local metres of bay BAY_I; y from the deck. The ordinary shopfronts of this half bay are cleared away in luxury.js.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { M } from '../materials.js';
import { Skin, Glass } from './luxury-kit.js';
import { glassMaterial } from './luxury-materials.js';
import { MAISONS, Y, ZP, ZB, TRAVERE } from './luxury-stores.js';
import { roomMaterial, Slider } from './interior-kit.js';

const T = TRAVERE, m = MAISONS.find(q => q.name === 'TRAVÈRE'), BX = m.bay * BAY;
// the room
const X0 = m.a + .35, X1 = m.b - .35, Z1 = -44.15, Z0 = -65.6, TOP = 13.3;
const G = { y: 5.2, t: .36, z: -55.5 };                                        // gallery: floor, thickness, front edge
const STAIR = { x0: 42.4, x1: 31.8, z0: -55.5, z1: -53.3, land: 29.6, n: 32 };    // rises towards -x, to a landing flush with the gallery
const LIFT = { x0: 56, x1: 58, z0: -55.5, z1: -53.4, h: 2.5 };
const DOOR = { x: T.door, w: 2.4, h: 3.1, z: ZB + .12 }, SLOT = { x: T.slot, w: 1.25, y0: .45, y1: 12.8 };
const NEAR = 75, FAR = 90;                                                     // metres: the real room is drawn within this distance

const WALL = 0xd9cfc0, FLOOR = 0xb5a690, CEIL = 0xe2dcd2, TRIM = 0x8d8272, STONE = 0xc7bba8, CLAY = 0xbdb3a4, WARM = 0xffd6a0;

/** Solid things, { x0, x1, y0, y1, z0, z1 } from the deck, for both the picture (clay blocks) and the walker. */
const TABLES = []; for (const x of [22.6, 27.2, 39.6]) for (const z of [-47.6, -51]) TABLES.push([x, z, 2.2, .95, .9]);
const BLOCKS = [
  ...TABLES.map(([x, z, w, d, h]) => ({ x0: x - w / 2, x1: x + w / 2, y0: 0, y1: h, z0: z - d / 2, z1: z + d / 2 })),
  { x0: 44.2, x1: 50.2, y0: 0, y1: 1.05, z0: -61.1, z1: -60.2 },                                                    // counter, under the gallery
  { x0: 33.2, x1: 36.2, y0: 0, y1: .44, z0: -50.2, z1: -49.2 },                                                     // bench in the light of the slot
  { x0: 53.4, x1: 56.4, y0: G.y, y1: G.y + .42, z0: -61.6, z1: -60.6 }, { x0: 50.2, x1: 51.2, y0: G.y, y1: G.y + .42, z0: -62.4, z1: -59.8 },   // salon seats
  { x0: 53.2, x1: 55.2, y0: G.y, y1: G.y + .38, z0: -59.4, z1: -58.2 },
  { x0: 36.5, x1: 40.5, y0: G.y, y1: G.y + .92, z0: -60.6, z1: -59.5 },                                            // showcase upstairs
];
/** Fitting rooms under the gallery's left end: three cabins 2.6 m wide, open to the front. */
const CABIN = { x0: X0, w: 2.6, n: 3, z: -62.6, h: 2.7 };
const rail = (x0, x1) => ({ x0, x1, y0: G.y, y1: G.y + 1.1, z0: G.z - .03, z1: G.z + .03 });
const RAILS = [rail(X0, STAIR.land), rail(STAIR.x1, LIFT.x0), rail(LIFT.x1, X1)];

function steps() { const a = []; const run = (STAIR.x0 - STAIR.x1) / STAIR.n, rise = G.y / STAIR.n; for (let i = 0; i < STAIR.n; i++) a.push([STAIR.x0 - (i + 1) * run, STAIR.x0 - i * run, (i + 1) * rise]); return a; }

/** Floors for the walker, in the form chunks.js wants (absolute heights); given to the bay by luxury.js. */
export const travereWalk = [
  { x0: X0, x1: X1, z0: Z0, z1: -43, y: Y }, { x0: X0, x1: X1, z0: Z0, z1: G.z, y: Y + G.y },
  { x0: STAIR.land, x1: STAIR.x1, z0: STAIR.z0, z1: STAIR.z1, y: Y + G.y },
  { x0: STAIR.x1, x1: STAIR.x0, z0: STAIR.z0, z1: STAIR.z1, y: Y + G.y, y1: Y },
];
/** Walls and furniture that stop the walker; absolute heights, bay-local x. */
const SOLID = (() => {
  const out = [], add = (x0, x1, y0, y1, z0, z1) => out.push({ x0, x1, y0: Y + y0, y1: Y + y1, z0, z1 });
  add(X0 - .4, X0, 0, TOP, Z0, Z1 + .1); add(X1, X1 + .4, 0, TOP, Z0, Z1 + .1); add(X0 - .4, X1 + .4, 0, TOP, Z0 - .4, Z0);
  add(10.9, X0, 0, 14, -98, ZB); add(X1, 70, 0, 14, -98, ZB); add(X0 - .4, X1 + .4, 0, 14, -98, Z0);      // the rest of the floor is not open
  for (const b of BLOCKS) add(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1); for (const r of RAILS) add(r.x0, r.x1, r.y0, r.y1, r.z0, r.z1);
  for (let i = 1; i <= CABIN.n; i++) add(CABIN.x0 + i * CABIN.w - .05, CABIN.x0 + i * CABIN.w + .05, 0, CABIN.h, Z0, CABIN.z);
  // the stair: a mass one cannot walk through from the side, and a balustrade on its free side
  const S = steps(); for (let i = 0; i < S.length; i += 2) { const lo = Math.max(0, S[i][2] - G.y / STAIR.n); add(S[i + 1][0], S[i][1], lo + .2, lo + 1.25, STAIR.z1 - .03, STAIR.z1 + .03); if (lo > .3) add(S[i + 1][0], S[i][1], 0, lo + .1, STAIR.z0, STAIR.z1); if (lo < 4.5) add(S[i + 1][0], S[i][1], lo + .2, lo + 1.25, STAIR.z0 - .03, STAIR.z0 + .03); }
  add(STAIR.land, STAIR.x1, 0, G.y - .1, STAIR.z0, STAIR.z1); add(STAIR.land, STAIR.x1, G.y, G.y + 1.1, STAIR.z1 - .03, STAIR.z1 + .03); add(STAIR.land - .03, STAIR.land + .03, G.y, G.y + 1.1, STAIR.z0, STAIR.z1);
  add(LIFT.x0 - .06, LIFT.x1 + .06, 0, G.y + LIFT.h + .2, LIFT.z0, LIFT.z1);                                  // the lift is entered by pressing E
  return out;
})();

function shell() {
  const S = new Skin(), y = v => Y + v, q = (...a) => S.box(...a), inn = (hex, r, k = 0) => S.set(hex, r, 0, 0, k);
  const block = (b, faces = 'fblrt') => q(b.x0, b.x1, y(b.y0), y(b.y1), b.z0, b.z1, faces);
  // floor, ceiling with two lines of light, walls
  inn(FLOOR, .16, 1); S.flat(X0, X1, Z0, -43.9, y(.012), 1); inn(CEIL, .9); S.flat(X0, X1, Z0, Z1, y(TOP), -1);
  S.set(WARM, .5, 0, 2.6); for (const z of [-47, -53]) S.flat(X0 + 1, X1 - 1, z - .09, z + .09, y(TOP) - .01, -1);
  inn(WALL, .85, 2); S.side(X0, y(0), y(TOP), Z0, Z1, 1); S.side(X1, y(0), y(TOP), Z0, Z1, -1);
  // back wall with lit niches on both floors
  const niches = []; for (const [a, b, n] of [[28.4, 42.6, 6], [52, 61, 4]]) for (let i = 0; i < n; i++) { const c = a + (b - a) * (i + .5) / n; niches.push([c - .8, c + .8, y(.9), y(3.1)], [c - .8, c + .8, y(G.y + .9), y(G.y + 3.3)]); }
  S.wall(X0, X1, y(0), y(TOP), Z0, niches);
  for (const [a, b, c, d] of niches) { inn(STONE, .7); S.reveal(a, b, c, d, Z0, Z0 - .5); S.set(0xe9dcc6, .8, 0, .34); S.front(a, b, c, d, Z0 - .5); S.set(WARM, .5, 0, 3); S.flat(a + .1, b - .1, Z0 - .2, Z0 - .12, d - .005, -1); }
  // inside of the street front, with the door and the slot cut out; their cheeks
  const back = (a, b, c, d) => S.quad([b, y(c), Z1], [a, y(c), Z1], [a, y(d), Z1], [b, y(d), Z1], [0, 0, -1]), dx0 = DOOR.x - DOOR.w, dx1 = DOOR.x + DOOR.w, s0 = SLOT.x - SLOT.w, s1 = SLOT.x + SLOT.w;
  inn(WALL, .85, 2); back(X0, s0, 0, TOP); back(s0, s1, 0, SLOT.y0); back(s0, s1, SLOT.y1, TOP); back(s1, dx0, 0, TOP); back(dx0, dx1, DOOR.h, TOP); back(dx1, X1, 0, TOP);
  inn(STONE, .6); S.reveal(s0, s1, y(SLOT.y0), y(SLOT.y1), ZP, Z1); S.set(0x4a3524, .4, 0, 0); S.reveal(dx0, dx1, y(0), y(DOOR.h), DOOR.z + .1, Z1, false);
  // gallery
  inn(FLOOR, .2, 1); S.flat(X0, X1, Z0, G.z, y(G.y), 1); inn(CEIL, .9); S.flat(X0, X1, Z0, G.z, y(G.y - G.t), -1); inn(TRIM, .5); S.front(X0, X1, y(G.y - G.t), y(G.y), G.z);
  S.set(WARM, .5, 0, 2.4); for (let x = X0 + 1.8; x < X1 - 1; x += 2.6) for (const z of [-58, -62]) S.flat(x - .09, x + .09, z - .09, z + .09, y(G.y - G.t) - .008, -1);
  for (const x of [24.6, 46.4, 60.2]) { inn(STONE, .6); S.tube(x, G.z - .6, y(0), y(G.y - G.t), .22, .22, 16); }
  // stair: solid treads on a closed string, and its landing
  for (const [a, b, h] of steps()) { inn(FLOOR, .3); S.flat(a, b, STAIR.z0, STAIR.z1, y(h), 1); inn(TRIM, .6); S.side(b, y(h - G.y / STAIR.n), y(h), STAIR.z0, STAIR.z1, 1); inn(STONE, .6); const lo = Math.max(0, h - .55); S.front(a, b, y(lo), y(h), STAIR.z1); S.quad([b, y(lo), STAIR.z0], [a, y(lo), STAIR.z0], [a, y(h), STAIR.z0], [b, y(h), STAIR.z0], [0, 0, -1]); if (lo > 0) { inn(CEIL, .9); S.flat(a, b, STAIR.z0, STAIR.z1, y(lo), -1); } }
  inn(FLOOR, .2, 1); S.flat(STAIR.land, STAIR.x1, STAIR.z0, STAIR.z1, y(G.y), 1); inn(STONE, .6); q(STAIR.land, STAIR.x1, y(G.y - G.t), y(G.y), STAIR.z0, STAIR.z1, 'flru');
  // fitting rooms
  inn(STONE, .7); for (let i = 1; i <= CABIN.n; i++) q(CABIN.x0 + i * CABIN.w - .05, CABIN.x0 + i * CABIN.w + .05, y(0), y(CABIN.h), Z0, CABIN.z, 'flrt');
  // lift: two posts at each landing and a plinth
  S.set(TRIM, .4, 0, 0); for (const x of [LIFT.x0, LIFT.x1]) for (const z of [LIFT.z0 + .05, LIFT.z1 - .05]) q(x - .05, x + .05, y(0), y(G.y + LIFT.h + .2), z - .05, z + .05, 'fblr'); q(LIFT.x0 - .05, LIFT.x1 + .05, y(G.y + LIFT.h + .1), y(G.y + LIFT.h + .25), LIFT.z0, LIFT.z1, 'fblrtu');
  inn(CLAY, .8); for (const b of BLOCKS) block(b);
  // seen from behind, through the outer glass: a plain dark case
  S.set(0x2a251f, .9); const o = .55; S.quad([X1 + o, y(0), Z0 - o], [X0 - o, y(0), Z0 - o], [X0 - o, y(13.9), Z0 - o], [X1 + o, y(13.9), Z0 - o], [0, 0, -1]); S.side(X0 - o, y(0), y(13.9), Z0 - o, ZB, -1); S.side(X1 + o, y(0), y(13.9), Z0 - o, ZB, 1); S.flat(X0 - o, X1 + o, Z0 - o, ZB, y(13.9), 1);
  return S.geometry();
}
/** Clear panes: the slot, the balustrades, the lift shaft. */
function panes() {
  const p = [], n = [], i = [], uv = [], quad = (a, b, c, d) => { const k = p.length / 3, u = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...d), new THREE.Vector3(...a))).normalize(); for (const q of [a, b, c, d]) { p.push(...q); n.push(u.x, u.y, u.z); } uv.push(0, 0, 1, 0, 1, 1, 0, 1); i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const alongX = (x0, x1, y0, y1, z, ya = y0, yb = y1) => quad([x0, Y + y0, z], [x1, Y + ya, z], [x1, Y + yb, z], [x0, Y + y1, z]), alongZ = (x, y0, y1, z0, z1) => quad([x, Y + y0, z1], [x, Y + y0, z0], [x, Y + y1, z0], [x, Y + y1, z1]);
  alongX(SLOT.x - SLOT.w, SLOT.x + SLOT.w, SLOT.y0, SLOT.y1, ZP + .02);
  for (const r of RAILS) alongX(r.x0, r.x1, r.y0, r.y1, G.z); alongX(STAIR.land, STAIR.x1, G.y, G.y + 1.1, STAIR.z1); alongZ(STAIR.land, G.y, G.y + 1.1, STAIR.z0, STAIR.z1);
  for (const z of [STAIR.z0, STAIR.z1]) alongX(STAIR.x1, STAIR.x0, G.y, G.y + 1.1, z, .05, 1.1);
  for (const x of [LIFT.x0, LIFT.x1]) alongZ(x, 0, G.y + LIFT.h, LIFT.z0, LIFT.z1); alongX(LIFT.x0, LIFT.x1, LIFT.h, G.y + LIFT.h, LIFT.z1); alongX(LIFT.x0, LIFT.x1, 0, G.y - G.t, LIFT.z0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); return g;
}
/** The openings as they look from farther off: the same painted rooms as the other shops. */
function painted() { const P = new Glass(); P.front(SLOT.x - SLOT.w, SLOT.x + SLOT.w, Y + SLOT.y0, Y + SLOT.y1, ZP + .02, T.slotRoom(m.i)); P.front(DOOR.x - DOOR.w, DOOR.x + DOOR.w, Y, Y + DOOR.h, DOOR.z, T.doorRoom(m.i)); return P.geometry(); }

export const views = [{ id: 'travere', name: 'Travère, Lantern Row', note: 'A shop you can walk into', X: BX + DOOR.x, y: Y, z: -38.6, yaw: -90, pitch: 2, hour: 15.6, fov: 68 }];

export function create(ctx) {
  const P = ctx.player, root = new THREE.Group(), far = new THREE.Mesh(painted(), glassMaterial()), ease = u => u * u * (3 - 2 * u); ctx.scene.add(root); root.visible = false; far.frustumCulled = true;
  let room = null, door = null, cab = null, at = 0, trip = null;      // at: height of the lift cabin, 0 ground .. 1 gallery
  const mesh = (g, mt, parent) => { const o = new THREE.Mesh(g, mt); o.castShadow = o.receiveShadow = false; o.matrixAutoUpdate = true; parent.add(o); return o; };
  function build() {
    room = new THREE.Group(); const mt = roomMaterial({ box: [X0, X1, Y, Y + TOP, Z0, Z1], openings: [{ x: SLOT.x, y: Y + SLOT.y0, w: SLOT.w * 2, h: SLOT.y1 - SLOT.y0 }, { x: DOOR.x, y: Y, w: DOOR.w * 2, h: DOOR.h }], gallery: { y0: Y + G.y - G.t, y1: Y + G.y, z: G.z } });
    mesh(shell(), mt, room); const gl = mesh(panes(), M.glassRail, room); gl.renderOrder = 4;
    const bronze = mt, w = DOOR.w;
    door = new Slider(w - .12, e => { const g = new THREE.Group(), S = new Skin(), a = Math.min(0, e * w), b = Math.max(0, e * w), z = .03; S.set(0x3b2e22, .4, 0, 0); for (const x of [a, b - .07]) S.box(x, x + .07, 0, DOOR.h, -z, z, 'fblr'); S.box(a, b, 0, .12, -z, z, 'fbtu'); S.box(a, b, DOOR.h - .09, DOOR.h, -z, z, 'fbu'); const hx = e * .2; S.set(0xb88a4e, .3, 0, .05); S.box(hx - .02, hx + .02, .85, 2.05, -.09, .09, 'fblrtu');
      mesh(S.geometry(), bronze, g); const pane = mesh(new THREE.PlaneGeometry(w - .14, DOOR.h - .2), M.glassRail, g); pane.position.set((a + b) / 2, DOOR.h / 2, 0); pane.renderOrder = 4; return g; });
    door.group.position.set(DOOR.x, Y, DOOR.z - .05); room.add(door.group);
    const S = new Skin(), lx = (LIFT.x0 + LIFT.x1) / 2, lz = (LIFT.z0 + LIFT.z1) / 2, hx = (LIFT.x1 - LIFT.x0) / 2 - .1, hz = (LIFT.z1 - LIFT.z0) / 2 - .1; S.set(0xa08a68, .35); S.box(-hx, hx, -.14, .015, -hz, hz, 'fblrtu'); S.box(-hx, hx, LIFT.h - .12, LIFT.h, -hz, hz, 'fblrt'); S.set(WARM, .5, 0, 2.6); S.flat(-hx, hx, -hz, hz, LIFT.h - .121, -1); S.set(0x3b2e22, .4); for (const x of [-hx, hx]) S.box(x - .02, x + .02, .95, 1, -hz, hz, 'fblrtu');
    cab = mesh(S.geometry(), mt, room); cab.position.set(lx, Y, lz); cab.userData = { lx, lz };
    root.add(room);
  }
  root.add(far);

  /* ---------- the lift ---------- */
  const inHall = p => Math.abs(p.y - Y) < .6, upstairs = p => Math.abs(p.y - Y - G.y) < .6;
  function ride(up) {
    if (trip || P.mode !== 'walk') return; const { lx, lz } = cab.userData, from = up ? 0 : 1, path = up ? [[lx, LIFT.z1 + .7], [lx, lz]] : [[lx, LIFT.z0 - .7], [lx, lz]], out = up ? LIFT.z0 - 1 : LIFT.z1 + 1;
    trip = { up, from, path, out, stage: 0, a0: at, t: 0 };
    P.mount({ name: 'shop lift', eject() { trip = null; },
      step(dt) {
        const t = trip; if (!t) return; P.speed = 0; t.t += dt;
        const go = (x, z) => { const dx = BX + x - P.X, dz = z - P.z, d = Math.hypot(dx, dz), s = Math.min(d, 1.5 * dt); if (d < .03) return true; P.X += dx / d * s; P.z += dz / d * s; P.bob += s; P.speed = 1.5; return false; };
        if (t.stage === 0) { const T0 = Math.abs(t.a0 - t.from) * 5, u = T0 ? Math.min(1, t.t / T0) : 1; at = t.a0 + (t.from - t.a0) * ease(u); if (u >= 1) t.stage = 1; }      // it comes if it is on the other floor
        else if (t.stage === 1) { if (go(...t.path[0])) t.path.shift(); if (!t.path.length) { t.stage = 2; t.t = 0; } }
        else if (t.stage === 2) { const u = Math.min(1, Math.max(0, (t.t - .5) / 5)); at = t.up ? ease(u) : 1 - ease(u); P.y = Y + at * G.y; if (t.t > 6) t.stage = 3; }
        else if (go(lx, t.out)) { trip = null; P.dismount(P.X, Y + (t.up ? G.y : 0), P.z); }
      } }, 'ride');
  }
  function interactables(p) {
    if (!cab || !root.visible || p.mode !== 'walk') return []; const x = BX + cab.userData.lx, out = [];
    if (inHall(p) && p.z > LIFT.z1 - .2) out.push({ X: x, y: p.y, z: LIFT.z1 + .6, r: 2.4, label: 'Lift to the salon', act: () => ride(true) });
    if (upstairs(p) && p.z < G.z) out.push({ X: x, y: p.y, z: LIFT.z0 - .6, r: 2.4, label: 'Lift to the hall', act: () => ride(false) });
    return out;
  }

  ctx.chunks.extraSolid.push((X, y, z, r, h) => { const x = X - BX; if (x < 10 || x > 71 || z > -43 || y < Y - 1 || y > Y + 14) return false; for (const s of SOLID) if (x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r && y + h > s.y0 && y + .45 < s.y1) return true; return false; });
  // the door stands in the walker's way only while it is shut
  ctx.chunks.extraSolid.push((X, y, z, r, h) => { const x = X - BX; return x > DOOR.x - DOOR.w - r && x < DOOR.x + DOOR.w + r && z > DOOR.z - .1 - r && z < DOOR.z + .05 + r && y + h > Y && y < Y + 3 && (!door || door.open < .55); });

  /**
   * Indoors, with neither the door nor the slot in view, nothing of the city can be seen: leave it out of this frame.
   * The shadow maps keep what they had, so they are right again when the visitor turns round. With an opening in view,
   * only the bays that lie in the line of sight through it are drawn. Returns the way back.
   */
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), box = new THREE.Box3(), put = [], holes = [[SLOT.x, SLOT.w, SLOT.y0, SLOT.y1], [DOOR.x, DOOR.w, 0, DOOR.h]];
  const inside = () => { const x = P.X - BX; return !!room?.visible && x > X0 && x < X1 && P.z < Z1 - .3 && P.z > Z0 && P.y > Y - 1 && P.y < Y + TOP; };
  function hideCity() {
    if (!root.visible || !inside()) return null; const cam = ctx.camera; frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
    let lo = Infinity, hi = -Infinity; const cx = P.X - BX, cz = P.z;
    for (const [x, w, y0, y1] of holes) { const X = ctx.rx(BX) + x; box.min.set(X - w, Y + y0, ZP - 1.4); box.max.set(X + w, Y + y1, ZP); if (!frustum.intersectsBox(box)) continue; for (const e of [x - w, x + w]) for (const z of [ZP, 105]) { const q = cx + (e - cx) * (z - cz) / (ZP - cz); lo = Math.min(lo, q); hi = Math.max(hi, q); } }
    put.length = 0;
    if (lo < hi) {
      if (ctx.shadows.lights.some(l => l.shadow.needsUpdate)) return null;      // a shadow map is drawn this frame: it needs every caster
      for (const [i, c] of ctx.chunks.live) { const a = i * BAY - BX; if (c.group.visible && (a + 75 < lo || a - 75 > hi)) { c.group.visible = false; put.push(c.group); } }
      return () => { for (const o of put) o.visible = true; };
    }
    for (const o of ctx.scene.children) if (o !== root && o.visible && !o.isLight) { o.visible = false; put.push(o); } const auto = ctx.renderer.shadowMap.autoUpdate; ctx.renderer.shadowMap.autoUpdate = false;
    return () => { for (const o of put) o.visible = true; ctx.renderer.shadowMap.autoUpdate = auto; };
  }
  function update(dt) {
    const c = ctx.chunks.live.get(m.bay), d = Math.hypot(Math.max(0, BX + X0 - P.X, P.X - BX - X1), P.y - Y, Math.max(0, Math.abs(P.z + 50) - 15));
    root.visible = !!c && c.lod === 0 && Math.abs(P.y - Y) < 130; if (!root.visible) return; root.position.x = ctx.rx(BX);
    if (d < NEAR && !room) build(); if (!room) return; const real = d < (room.visible ? FAR : NEAR); room.visible = real; far.visible = !real; if (!real) return;
    const dx = P.X - BX - DOOR.x, dz = P.z - DOOR.z; door.update(dt, Math.abs(P.y - Y) < 2 && Math.hypot(dx * .8, dz) < 4.6); cab.position.y = Y + at * G.y;
  }
  return { update, interactables, hideCity, get door() { return door; }, get room() { return room; }, get inside() { return inside(); } };
}
