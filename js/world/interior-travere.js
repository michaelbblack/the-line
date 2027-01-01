// Travère, Lantern Row: the first building one can walk into. A double-height hall behind one great window, a gallery
// across the back with a salon, a stair along its edge and a glass lift at the other end. What stands in it is in
// travere-room.js and its light in assets/rooms/travere.bin (made by tools/bake-room.mjs); this module draws it,
// opens the door, runs the lift, and keeps the walker out of the furniture.
//
// The street front is built by luxury-stores.js, which leaves the door and the slot open near by (lod 0); this
// module fills them: with the painted rooms of the other shops from afar, with the real room close to.
// Bay-local metres of bay BAY_I; y from the deck. The ordinary shopfronts of this half bay are cleared away in luxury.js.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { M } from '../materials.js';
import { U } from '../core/shared.js';
import { Glass, Cards } from './luxury-kit.js';
import { glassMaterial, wordmarks } from './luxury-materials.js';
import { Y, ZP, ZB, TRAVERE as T } from './luxury-stores.js';
import { Fine, FIN, roomMaterial, litGeometry, Slider } from './interior-kit.js';
import { createFlock } from './travere-birds.js';
import { createShopPeople, isOpen, OPENS, SHUTS } from './travere-people.js';
import { SHOP as m, X0, X1, Z0, Z1, TOP, G, STAIR, LIFT, DOOR, SLOT, OPENINGS, BLOCKS, CABIN, PARAPET as RAILS, steps, parts } from './travere-room.js';

const BX = m.bay * BAY, WARM = 0xffd9a8;
const MAKE = 150, NEAR = 75, FAR = 90;                                         // metres: made within the first, drawn within the others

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

/** Seen from behind, through the outer glass: a plain dark case. */
function casing() {
  const S = new Fine(), o = .55; S.cell = 99; S.set(0x2a251f, .9); S.quad([X1 + o, 0, Z0 - o], [X0 - o, 0, Z0 - o], [X0 - o, 13.9, Z0 - o], [X1 + o, 13.9, Z0 - o], [0, 0, -1]); S.side(X0 - o, 0, 13.9, Z0 - o, ZB, -1); S.side(X1 + o, 0, 13.9, Z0 - o, ZB, 1); S.flat(X0 - o, X1 + o, Z0 - o, ZB, 13.9, 1); return litGeometry(S, null, [.3, .1]);
}
/** Clear panes: the slot, the balustrades, the lift shaft. */
function panes() {
  const p = [], n = [], i = [], uv = [], quad = (a, b, c, d) => { const k = p.length / 3, u = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...d), new THREE.Vector3(...a))).normalize(); for (const q of [a, b, c, d]) { p.push(...q); n.push(u.x, u.y, u.z); } uv.push(0, 0, 1, 0, 1, 1, 0, 1); i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const alongX = (x0, x1, y0, y1, z, ya = y0, yb = y1) => quad([x0, y0, z], [x1, ya, z], [x1, yb, z], [x0, y1, z]), alongZ = (x, y0, y1, z0, z1) => quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]);
  alongX(SLOT.x - SLOT.w, SLOT.x + SLOT.w, SLOT.y0, SLOT.y1, ZP + .02);
  for (const r of RAILS) alongX(r.x0, r.x1, r.y0, r.y1, G.z); alongX(STAIR.land, STAIR.x1, G.y, G.y + 1.1, STAIR.z1); alongZ(STAIR.land, G.y, G.y + 1.1, STAIR.z0, STAIR.z1);
  for (const z of [STAIR.z0, STAIR.z1]) alongX(STAIR.x1, STAIR.x0, G.y, G.y + 1.1, z, .05, 1.1);
  for (const x of [LIFT.x0, LIFT.x1]) alongZ(x, 0, G.y + LIFT.h, LIFT.z0, LIFT.z1); alongX(LIFT.x0, LIFT.x1, LIFT.h, G.y + LIFT.h, LIFT.z1); alongX(LIFT.x0, LIFT.x1, 0, G.y - G.t, LIFT.z0);
  const y0 = G.y + .88, y1 = G.y + 1.3, a = 36.5, b = 40.5, c = -60.58, d = -59.52; alongX(a, b, y0, y1, c); alongX(a, b, y0, y1, d); alongZ(a, y0, y1, c, d); alongZ(b, y0, y1, c, d); quad([a, y1, d], [b, y1, d], [b, y1, c], [a, y1, c]);      // the showcase
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); return g;
}
/** The openings as they look from farther off: the same painted rooms as the other shops. */
function painted() { const P = new Glass(); P.front(SLOT.x - SLOT.w, SLOT.x + SLOT.w, Y + SLOT.y0, Y + SLOT.y1, ZP + .02, T.slotRoom(m.i)); P.front(DOOR.x - DOOR.w, DOOR.x + DOOR.w, Y, Y + DOOR.h, DOOR.z, T.doorRoom(m.i)); return P.geometry(); }

export const views = [{ id: 'travere', name: 'Travère, Lantern Row', note: 'A shop you can walk into', X: BX + DOOR.x, y: Y, z: -38.6, yaw: -90, pitch: 2, hour: 15.6, fov: 68 },
  { id: 'travere-in', name: 'Inside Travère', note: 'The hall, its gallery and the stair', X: BX + 56, y: Y, z: -46.6, yaw: 194, pitch: 3, hour: 15.6, fov: 68 }];

export function create(ctx) {
  const P = ctx.player, root = new THREE.Group(), far = new THREE.Mesh(painted(), glassMaterial()), ease = u => u * u * (3 - 2 * u); ctx.scene.add(root); root.visible = false; far.frustumCulled = true;
  let room = null, door = null, cab = null, at = 0, trip = null;      // at: height of the lift cabin, 0 ground .. 1 gallery
  const mesh = (g, mt, parent) => { const o = new THREE.Mesh(g, mt); o.castShadow = o.receiveShadow = false; parent.add(o); return o; };
  const solidAt = (x, y, z, r, h) => { for (const s of SOLID) if (x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r && y + h > s.y0 && y + .45 < s.y1) return true; return false; };
  const folk = createShopPeople(ctx, (x, y, z, r) => solidAt(x, y + Y, z, r, 1.7)); let flock = null, lamps = 1, told = false, wasOpen = 0;
  const mt = roomMaterial(U, { box: [X0, X1, 0, TOP, Z0, Z1], eye: [41, 3.4, -49.6] });
  // the room is made in slices of a few milliseconds while the visitor comes nearer
  let making = null, made = null, light = null, asked = false, body = null, seen = null, since = 9;
  function make(budget) {
    if (!asked) { asked = true; fetch(new URL('../../assets/rooms/travere.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error(r.status))).then(b => { light = b; }, e => { light = new ArrayBuffer(12); console.warn('travere light', e.message); }); making = parts(); }
    const t0 = performance.now(); while (making && performance.now() - t0 < budget) { const r = making.next(); if (r.done) { made = r.value.S; making = null; return; } }
    if (made && light) build();
  }
  function build() {
    room = new THREE.Group(); room.position.y = Y; const h = new DataView(light), n = made.p.length / 3, ok = h.getUint32(4, true) === n && h.getUint32(8, true) === made.i.length; if (!ok) console.warn('travere: run tools/bake-room.mjs');
    body = mesh(litGeometry(made, ok ? { day: new Uint8Array(light, 12, n * 3), lamp: new Uint8Array(light, 12 + n * 3, n * 3) } : null), mt, room); if (ok) folk.setLight(made.p, made.n, new Uint8Array(light, 12, n * 3), new Uint8Array(light, 12 + n * 3, n * 3)); made = light = null; room.add(folk.group); flock = createFlock(mt, { low: 60, medium: 110, high: 150 }[ctx.q.name] || 110); room.add(flock.mesh);
    mesh(casing(), mt, room); const gl = mesh(panes(), M.glassRail, room); gl.renderOrder = 4;
    const W = wordmarks([m.name]), C = new Cards(), wh = .78, ww = wh * W.aspect(m.name) / 2; C.front(47.2 - ww, 47.2 + ww, 2.62, 2.62 + wh, Z0 + .065, W.rect(m.name), [.95, .72, .42]); mesh(C.geometry(), W.material, room).renderOrder = 2;
    const w = DOOR.w;
    door = new Slider(w - .12, e => { const g = new THREE.Group(), S = new Fine(), a = Math.min(0, e * w), b = Math.max(0, e * w), z = .03; S.cell = 9; S.set(0x4a3626, .32, 1, 0, FIN.METAL); for (const x of [a, b - .07]) S.box(x, x + .07, 0, DOOR.h, -z, z, 'fblr'); S.box(a, b, 0, .12, -z, z, 'fbtu'); S.box(a, b, DOOR.h - .09, DOOR.h, -z, z, 'fbu'); const hx = e * .2; S.set(0xc79a55, .22, 1, 0, FIN.METAL); for (const s of [-1, 1]) S.bar([[hx, .8, s * .03], [hx, .84, s * .08], [hx, 2.06, s * .08], [hx, 2.1, s * .03]], .016, 8);
      mesh(litGeometry(S), mt, g); const pane = mesh(new THREE.PlaneGeometry(w - .14, DOOR.h - .2), M.glassRail, g); pane.position.set((a + b) / 2, DOOR.h / 2, 0); pane.renderOrder = 4; return g; });
    door.group.position.set(DOOR.x, 0, DOOR.z - .05); room.add(door.group);
    const S = new Fine(), lx = (LIFT.x0 + LIFT.x1) / 2, lz = (LIFT.z0 + LIFT.z1) / 2, hx = (LIFT.x1 - LIFT.x0) / 2 - .1, hz = (LIFT.z1 - LIFT.z0) / 2 - .1; S.cell = 9; S.set(0x6b4a30, .3, 1, 0, FIN.METAL); S.box(-hx, hx, -.14, .005, -hz, hz, 'fblrtu'); S.box(-hx, hx, LIFT.h - .12, LIFT.h, -hz, hz, 'fblrt'); S.set(0x6e472c, .4, 0, 0, FIN.WALNUT); S.flat(-hx, hx, -hz, hz, .015, 1); S.set(WARM, .5, 0, 2.2); S.flat(-hx, hx, -hz, hz, LIFT.h - .121, -1); S.set(0xc79a55, .22, 1, 0, FIN.METAL); for (const x of [-hx + .03, hx - .03]) S.bar([[x, 1, -hz], [x, 1, hz]], .018, 8);
    cab = mesh(litGeometry(S, null, [.2, .7]), mt, room); cab.position.set(lx, 0, lz); cab.userData = { lx, lz };
    root.add(room);
  }
  /** The picture that polish and mirrors look into: taken again when the light in the street has changed. */
  function look(dt) {
    since += dt; const k = U.uNight.value + U.uSkyAmb.value.g * .5 + U.uBounce.value.y + lamps * 2; if (seen !== null && (since < 2 || Math.abs(k - seen) < .03 + .04 * Math.abs(seen))) return;
    seen = k; since = 0; mt.userData.capture(ctx.renderer, [body], OPENINGS);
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

  ctx.chunks.extraSolid.push((X, y, z, r, h) => { const x = X - BX; return x < 10 || x > 71 || z > -43 || y < Y - 1 || y > Y + 14 ? false : solidAt(x, y, z, r, h); });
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
    if (!room) { if (d < MAKE) make(d < 25 || ctx.shot ? 40 : 5); if (!room) return; } const real = d < (room.visible ? FAR : NEAR); room.visible = real; far.visible = !real; if (!real) return;
    const dx = P.X - BX - DOOR.x, dz = P.z - DOOR.z; const hour = ctx.env.hour, open = isOpen(hour), close = Math.abs(P.y - Y) < 2 && Math.hypot(dx * .8, dz) < 4.6;
    // after hours the door lets people out, not in
    door.update(dt, close && (open || P.z < DOOR.z + 1.1 && (P.z < DOOR.z || door.open > .5)) || folk.atDoor()); if (close && !open && P.z > DOOR.z + 1.1 && door.open < .05 && !told) { told = true; ctx.ui.toast?.(`Travère is closed. Open from ${OPENS}:00 to ${SHUTS}:00`); } else if (!close) told = false;
    if (door.open > .02 && wasOpen <= .02 || door.open < .98 && wasOpen >= .98) ctx.emit('slide', Math.hypot(dx, dz)); wasOpen = door.open;
    const want = hour >= 9.5 && hour < 22.4 ? 1 : .34; lamps = Math.abs(want - lamps) < .002 ? want : lamps + (want - lamps) * (1 - Math.exp(-dt * 1.2)); mt.uniforms.uLamp.value = lamps; if (d < 45) folk.update(dt, hour, P.X - BX, P.y - Y, P.z, lamps, mt.userData.outdoors()); folk.group.visible = d < 45; flock.update(dt, open ? 1 : .25); cab.position.y = at * G.y; if (d < 30 || seen === null) look(dt);
  }
  return { update, interactables, hideCity, get door() { return door; }, get room() { return room; }, /** For the sound: 0 in the street .. 1 well inside, and how many people are about. */
    get hush() { if (!root.visible || !inside()) return 0; return Math.min(1, .55 + (Z1 - P.z) * .09) * (1 - .3 * (door?.open || 0) * Math.max(0, 1 - Math.hypot(P.X - BX - DOOR.x, P.z - DOOR.z) / 9)); }, folk, get inside() { return inside(); } };
}
