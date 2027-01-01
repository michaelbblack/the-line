// The city runs itself: machines on every boulevard and in the canyon air.
//  patrol units   walk a beat, halt and look round, turn their heads to a visitor
//  sweepers, carts  keep to the same lines; all of them steer round people and the
//                 visitor, or wait (status light turns amber) when there is no room,
//                 and turn back if nobody moves; they are solid to the visitor and to walkers
//  scouts         small camera drones on a beat just outside the balustrade
//  couriers       parcel drones between landing pads on the balustrade and a lane in mid-canyon
// Where they are comes from bots-plan.js (a function of place and time), what they look
// like from bots-parts.js. Six draw calls at most: three near models, far drones, plain
// blocks (far ground units and the pads), and one sheet of soft discs for lights and
// contact shadows. Nothing casts a shadow and no light is added to the scene.
// ?bots=0 switches the whole module off, ?bots=2 doubles the fleet.
import * as THREE from 'three';
import { BAY, DECK_PITCH, bayAt } from '../config.js';
import * as P from './bots-plan.js';
import { buildPatrol, buildService, buildDrone, buildDroneFar, kitMaterial, blockMaterial, spriteMaterial, ACCENT } from './bots-parts.js';

// share: part of the ground fleet that is out; scouts: the same for scouts; bays: how far along the line they are drawn;
// nearG, nearA: full models within these distances, up to capP, capS, capD of each; up: levels above and below for drones
const TIER = {
  low: { share: .4, scouts: .4, bays: 1, nearG: 14, nearA: 16, capP: 2, capS: 2, capD: 3, up: 1 },
  medium: { share: .7, scouts: .7, bays: 2, nearG: 22, nearA: 26, capP: 3, capS: 3, capD: 4, up: 2 },
  high: { share: .8, scouts: .8, bays: 2, nearG: 30, nearA: 34, capP: 4, capS: 4, capD: 5, up: 2 },
};
const BLOCKS = 220, FAR_AIR = 60, DISCS = 300, STATES = 24, LOCAL = 60;      // LOCAL: metres within which ground units give way
const WHEEL_R = [.15, .1, .13], SHADOW = [.95, 1.4, 1.35], LIGHT_Y = [.67, .77, .81];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const TAU = 2 * Math.PI;

// people and the visitor near one unit: metres ahead along X, and z
const obsX = new Float32Array(32), obsZ = new Float32Array(32);
const addObs = (n, dx, z, zc) => { if (n < 32 && dx > -8 && dx < 8 && Math.abs(z - zc) < 3.2) { obsX[n] = dx; obsZ[n++] = z; } return n; };

export async function create(ctx) {
  const T = TIER[ctx.q.name] ?? TIER.high, mult = ctx.params?.has('bots') ? Math.max(0, +ctx.params.get('bots') || 0) : 1;
  const shareG = Math.min(1, T.share * mult), shareS = Math.min(1, T.scouts * mult);
  if (mult <= 0) return {};

  /* ---------- drawing ---------- */
  const attr = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const batch = (geo, mat, cap, extra) => {
    for (const [name, size] of extra) geo.setAttribute(name, attr(cap, size));
    const mesh = new THREE.InstancedMesh(geo, mat, cap); mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.raycast = () => {};
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ctx.scene.add(mesh);
    return { mesh, cap, n: 0, m: mesh.instanceMatrix.array, extra: extra.map(([name]) => geo.attributes[name]), tris: geo.userData.tris ?? geo.index.count / 3 };
  };
  const kit = kitMaterial();
  const patrol = batch(buildPatrol(), kit, T.capP, [['iA', 4]]), service = batch(buildService(), kit, T.capS, [['iA', 4]]);
  const drone = batch(buildDrone(), kit, T.capD, [['iA', 4]]), farAir = batch(buildDroneFar(), kit, FAR_AIR, [['iA', 4]]);
  const blocks = batch(new THREE.BoxGeometry(1, 1, 1), blockMaterial(), BLOCKS, [['iCol', 3], ['iBand', 4]]);
  const discs = batch(new THREE.PlaneGeometry(1, 1), spriteMaterial(), DISCS, [['iP', 4], ['iC', 4]]);
  discs.mesh.receiveShadow = false; discs.mesh.renderOrder = 2;
  const all = [patrol, service, drone, farAir, blocks, discs];

  /** One unit standing on the ground plane: heading in radians (0 = +x, towards +z), uniform scale. */
  function stand(b, x, y, z, heading, s, a0, a1, a2, a3) {
    const m = b.m, o = b.n * 16, c = Math.cos(heading) * s, n = Math.sin(heading) * s;
    m[o] = c; m[o + 1] = 0; m[o + 2] = n; m[o + 3] = 0; m[o + 4] = 0; m[o + 5] = s; m[o + 6] = 0; m[o + 7] = 0; m[o + 8] = -n; m[o + 9] = 0; m[o + 10] = c; m[o + 11] = 0; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    const a = b.extra[0].array, q = b.n++ * 4; a[q] = a0; a[q + 1] = a1; a[q + 2] = a2; a[q + 3] = a3;
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YZX'), V = new THREE.Vector3(), S = new THREE.Vector3();
  /** One unit in the air: nose down is a negative pitch, a positive roll lowers its right side. */
  function fly(b, x, y, z, heading, pitch, roll, s, a0, a1, a3) {
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(roll, -heading, pitch)), S.setScalar(s)); M.toArray(b.m, b.n * 16);
    const a = b.extra[0].array, q = b.n++ * 4; a[q] = a0; a[q + 1] = a1; a[q + 2] = 0; a[q + 3] = a3;
  }
  /** A box standing with the centre of its foot at (x, y, z): colour, a band of status light from y0 to y1 (-.5 .. .5), taper towards the top. */
  function box(x, y, z, sx, sy, sz, heading, r, g, bl, y0, y1, glow, taper) {
    const b = blocks; if (b.n >= b.cap) return;
    const m = b.m, o = b.n * 16, c = Math.cos(heading), n = Math.sin(heading);
    m[o] = c * sx; m[o + 1] = 0; m[o + 2] = n * sx; m[o + 3] = 0; m[o + 4] = 0; m[o + 5] = sy; m[o + 6] = 0; m[o + 7] = 0; m[o + 8] = -n * sz; m[o + 9] = 0; m[o + 10] = c * sz; m[o + 11] = 0; m[o + 12] = x; m[o + 13] = y + sy / 2; m[o + 14] = z; m[o + 15] = 1;
    const col = b.extra[0].array, band = b.extra[1].array, q = b.n++; col[q * 3] = r; col[q * 3 + 1] = g; col[q * 3 + 2] = bl;
    band[q * 4] = y0; band[q * 4 + 1] = y1; band[q * 4 + 2] = glow; band[q * 4 + 3] = taper;
  }
  function disc(x, y, z, size, r, g, bl, mode) {
    const b = discs; if (b.n >= b.cap) return;
    const p = b.extra[0].array, c = b.extra[1].array, q = b.n++ * 4; p[q] = x; p[q + 1] = y; p[q + 2] = z; p[q + 3] = size; c[q] = r; c[q + 1] = g; c[q + 2] = bl; c[q + 3] = mode;
  }
  const light = (x, y, z, size, k) => disc(x, y, z, size, ACCENT[0] * k, ACCENT[1] * k, ACCENT[2] * k, 0);

  /* ---------- giving way ---------- */
  // Only units near the visitor remember anything: how long they have been held up (they make it up later), how far they
  // have moved aside, which way they have turned from their line, and where the head is looking.
  const states = Array.from({ length: STATES }, () => ({ id: -1, lag: 0, off: 0, k: 1, wait: 0, amber: 0, head: 0, yaw: 0, spin: 0, back: 0, turn: -1, off0: 0, seen: 0, X: 0, z: 0, heading: 0, type: 0 }));
  let frameNo = 0;
  const stateOf = id => { for (let j = 0; j < STATES; j++) if (states[j].id === id) return states[j]; return null; };
  function claim(id) {
    let best = null; for (const s of states) if (s.id < 0) { best = s; break; } else if (s.seen < frameNo - 1 && (!best || s.lag < best.lag)) best = s;
    if (best) { best.id = id; best.lag = best.off = best.wait = best.amber = best.head = best.yaw = best.spin = best.back = 0; best.k = 1; best.turn = -1; }
    return best;
  }
  const o = {};                                    // the unit being placed
  const GAP = .35, SPIN = 1.1, PATIENCE = 8;      // room kept from a person's centre; rad/s turning on the spot; seconds
  /**
   * Move a unit's line sideways by `err` metres the way a thing on wheels does: it turns (st.yaw, limited) and its forward
   * speed vf carries it across. Standing still it cannot move sideways at all. hx: cosine of its heading on the beat.
   */
  function steer(st, err, vf, hx, dt) {
    if (o.turn >= 0) {                              // in the U-turn at the end of a beat it comes round onto the line itself
      if (st.turn < 0) st.off0 = st.off;
      st.off = st.off0 * (1 - o.turn); st.yaw -= clamp(st.yaw, -1.6 * dt, 1.6 * dt); st.turn = o.turn; return;
    }
    st.turn = -1;
    if (vf > .03) {
      const want = clamp(Math.atan(clamp(err * 2, -.55, .55) * (hx < 0 ? -1 : 1) / vf), -.6, .6);
      st.yaw += clamp(want - st.yaw, -1.6 * dt, 1.6 * dt);
    }
    const d = vf * Math.tan(st.yaw) * hx * dt;
    st.off += Math.abs(err) < 1e-3 && Math.abs(st.yaw) < .01 ? err : d;
  }
  /**
   * Steer round whoever is in the way, slow and stop for anyone there is no room to pass, turn back if they stay.
   * A unit only moves sideways as fast as it moves forward allows (it has wheels), and never onto a line where it would
   * not clear everybody by its half width and theirs.
   */
  function avoid(st, k, dt, i, side, slot) {
    const p = ctx.player, type = o.type, pass = P.HALF_W[type] + GAP, nose = P.HALF_L[type] + .6;
    if (st.spin) {                                  // turning round on the spot: nothing else until it is done
      st.spin += clamp(-st.spin, -SPIN * dt, SPIN * dt); st.k = 0; st.lag += dt; st.wait = st.back = 0; st.yaw -= clamp(st.yaw, -dt, dt); return;
    }
    const ln = o.lane, s = o.z < 0 ? -1 : 1, hx = Math.cos(o.heading), hz = Math.sin(o.heading), zn = o.z, zc = s * clamp(Math.abs(zn + st.off), ln.lo, ln.hi);
    let n = 0;
    if (Math.abs(p.y - k * DECK_PITCH) < 2.5) n = addObs(n, p.X - o.X, p.z, zc);
    const ag = ctx.systems.people?.agents;
    if (ag) for (let j = 0; j < ag.length; j++) { const a = ag[j]; if (a.on && a.level === k) n = addObs(n, a.X - o.X, a.z, zc); }
    // the line with the most room, preferring the one it is on, then its own; where it is now if no line is clear
    let best = zc, score = -1e9;
    if (n) for (let c = 0; c <= 8; c++) {
      const cz = c === 8 ? zn : s * (ln.lo + (ln.hi - ln.lo) * c / 7); let room = 1.2;
      for (let j = 0; j < n; j++) { const f = obsX[j] * hx + (obsZ[j] - zc) * hz; if (f > -2.5 && f < 7.5) room = Math.min(room, Math.abs(obsZ[j] - cz)); }
      if (room < pass) continue;
      const sc = room - .12 * Math.abs(cz - zc) - .06 * Math.abs(cz - zn); if (sc > score) { score = sc; best = cz; }
    } else best = zn;
    let stop = 1, tight = false;
    for (let j = 0; j < n; j++) {
      const dx = obsX[j], dz = obsZ[j] - zc, f = dx * hx + dz * hz, l = Math.abs(dz * hx - dx * hz);
      if (f > -.15 && f < nose + 1.1 + o.v && l < pass) { stop = Math.min(stop, clamp((f - nose) / (1.1 + o.v), 0, 1)); if (f < nose + .15) tight = true; }
      if (dx * dx + dz * dz < 1.1) tight = true;
    }
    if (stop < .3 && !tight && score > -1e8 && Math.abs(best - zc) > .03) stop = .3;      // there is a way round: creep and turn into it
    st.wait = stop < .05 ? st.wait + dt : Math.max(0, st.wait - 2 * dt);
    st.k += clamp(stop - st.k, -3 * dt, 1.5 * dt);
    steer(st, best - zn - st.off, o.v * st.k, hx, dt);
    st.lag += (1 - st.k) * dt; if (st.k > .95) st.lag = Math.max(0, st.lag - .25 * dt);
    st.amber += clamp((st.k < .5 ? 1 : 0) - st.amber, -2 * dt, 2 * dt);
    // nobody has moved: turn round where it stands and go back the way it came; with no room to swing, back away first
    let back = 0;
    if (st.wait > PATIENCE && o.rev >= 0) {
      const reach = Math.hypot(P.HALF_W[type], P.HALF_L[type]) + .3; let room = true, behind = true;
      for (let j = 0; j < n; j++) {
        const dx = obsX[j], dz = obsZ[j] - zc, f = dx * hx + dz * hz; if (dx * dx + dz * dz < reach * reach) room = false;
        if (f < 0 && f > -nose - 1.2 && Math.abs(dz * hx - dx * hz) < pass) behind = false;
      }
      if (room) {
        const held = (1 - st.k) * dt; st.lag += o.rev; st.wait = st.back = 0; st.spin = Math.PI * s;
        P.ground(i, k, side, slot, t, shareG, o, st.lag - held); st.off = zc - o.z;      // the same spot, seen from the other line of the beat
        return;
      }
      if (behind) back = .7;
    }
    st.back += clamp(back - st.back, -dt, dt); st.lag += st.back * dt;      // its clock runs backwards, and so does it
  }
  function relax(st, dt) {
    steer(st, -st.off, o.v, Math.cos(o.heading), dt); st.lag = Math.max(0, st.lag - .3 * dt); st.k = 1; st.amber = Math.max(0, st.amber - 2 * dt); st.wait = st.back = 0;
    st.spin -= clamp(st.spin, -SPIN * dt, SPIN * dt);
    if (!st.lag && !st.off && !st.spin && Math.abs(st.yaw) < .01) st.id = -1;
  }

  /* ---------- the fleet ---------- */
  let ex = 0, ey = 0, ez = 0, level = 0, night = 0, t = 0;
  function groundUnit(i, k, side, slot, dt) {
    const id = P.groundId(i, k, side, slot); let st = stateOf(id);
    if (!P.ground(i, k, side, slot, t, shareG, o, st ? st.lag : 0)) return;
    const p = ctx.player, local = k === level && Math.abs(o.X - p.X) < LOCAL && Math.abs(p.y - o.y) < 6;
    if (local) { st ??= claim(id); if (st) { st.seen = frameNo; avoid(st, k, dt, i, side, slot); } } else if (st) relax(st, dt);
    const ln = o.lane, X = o.X, type = o.type, z = st ? (o.z < 0 ? -1 : 1) * clamp(Math.abs(o.z + st.off), ln.lo, ln.hi) : o.z;
    const heading = st ? o.heading + st.yaw - st.spin : o.heading;
    if (st) { st.X = X; st.z = z; st.heading = heading; st.type = type; }
    let y = o.y; const x = ctx.rx(X), d = Math.hypot(X - ex, y + .6 - ey, z - ez), b = type === P.PATROL ? patrol : service;
    if (d < T.nearG && b.n < b.cap) {
      if (local) { const g = ctx.chunks.groundAt(X, z, y + .4); if (g != null && Math.abs(g - y) < .6) y = g; }
      let aux = 0;
      if (type === P.PATROL) {                      // the head: to the visitor when close, round about at a halt, else a slow sway
        const dx = p.X - X, dz = p.z - z;
        let look = Math.abs(p.y - y) < 3 && dx * dx + dz * dz < 30 ? clamp(wrap(Math.atan2(dz, dx) - heading), -2.4, 2.4)
          : o.halt >= 0 ? Math.sin(o.halt * TAU) * 1.2 * Math.min(1, Math.sin(o.halt * Math.PI) * 4) : .25 * Math.sin(t * .6 + id);
        if (st) { st.head += (look - st.head) * (1 - Math.exp(-dt * 4)); look = st.head; }
        aux = -look;
      } else if (type === P.SWEEPER) aux = (t * 7) % TAU;
      stand(b, x, y, z, heading, 1, (o.d / WHEEL_R[type]) % TAU, aux, st ? st.amber : 0, type === P.CART ? 1 : 0);
    } else if (type === P.PATROL) {
      box(x, y + .07, z, .62, .8, .5, heading, .72, .71, .68, .2, .25, 2.2, .52); box(x, y + .89, z, .33, .21, .33, heading, .16, .16, .17, 0, 0, 0, .8);
    } else if (type === P.SWEEPER) box(x, y + .03, z, 1, .47, .78, heading, .72, .71, .68, .17, .24, 2.2, .8);
    else box(x, y + .13, z, 1.06, .79, .62, heading, .72, .71, .68, .35, .39, 2.2, .94);
    if (d < 40) disc(x, y + .025, z, SHADOW[type], .5, 0, 0, 2);
    else if (night > .15) light(x, y + LIGHT_Y[type], z, .4, 3 * night);
  }
  function airUnit(variant, scale) {
    const x = ctx.rx(o.X), id = o.id, flying = !o.landed;
    const scan = o.halt >= 0 ? Math.sin(o.halt * TAU) * Math.min(1, Math.sin(o.halt * Math.PI) * 4) : 0;
    const y = o.y + (flying ? .06 * Math.sin(t * 1.9 + id * 1.3) : 0), heading = o.heading + .7 * scan, d = Math.hypot(o.X - ex, y - ey, o.z - ez);
    if (d < T.nearA && drone.n < drone.cap) {
      const w = flying ? .015 : 0;
      fly(drone, x, y, o.z, heading, o.pitch + w * Math.sin(t * 2.3 + id), o.roll + w * Math.sin(t * 1.7 + id * 2.1), scale, (t * 13 * o.power) % TAU, variant ? 0 : -.9 * scan + .3 * Math.sin(t * .8 + id), variant);
    } else if (farAir.n < farAir.cap) {
      stand(farAir, x, y, o.z, heading, scale, 0, 0, 0, 0);
      light(x, y + .02, o.z, .2 + .2 * night, 2 + 2 * night);       // by day too: at this size the status light is what says it is a machine
    }
    // the sensor that looks down: a faint disc of light lying flat under the drone, seen from below and as a sliver from the side
    if (!variant && night > .15) disc(x, y - .36, o.z, .5, ACCENT[0] * .3 * night, ACCENT[1] * .3 * night, ACCENT[2] * .3 * night, 1);
  }
  function pads(b, i, k) {
    for (let s = 0; s < 2; s++) {
      const px = b.pad[k * 2 + s]; if (px !== px) continue;
      const side = s ? 1 : -1, x = ctx.rx(i * BAY + px), y = k * DECK_PITCH, top = P.PAD.top, h = P.PAD.half;
      box(x, y, side * P.PAD.mast, .09, top + .12, .09, 0, .36, .38, .41, 0, 0, 0, 1);                       // mast
      box(x, y + top - .07, side * P.PAD.z, 2 * h, .07, 2 * h, 0, .74, .73, .7, -.22, .22, 1.8, 1);          // pad with a line of light round its edge
      box(x, y + top - .2, side * (P.PAD.mast - .3), .07, .13, .6, 0, .36, .38, .41, 0, 0, 0, 1);            // bracket
    }
  }
  const send = (a, len) => { a.clearUpdateRanges(); a.addUpdateRange(0, len); a.needsUpdate = true; };

  function update(dt) {
    const p = ctx.player; frameNo++;
    for (const b of all) b.n = 0;
    t = ctx.U.uTime.value; night = ctx.env.night; ex = p.X; ey = p.y + (p.eye || 1.6); ez = p.z; level = clamp(Math.round(p.y / DECK_PITCH), 0, 5);
    const inside = p.y > -20 && !(Math.abs(p.z) > 104 && p.y < 495);      // not underground, and the mirror is opaque from the desert
    if (inside) {
      const i0 = bayAt(p.X);
      for (let i = i0 - T.bays; i <= i0 + T.bays; i++) {
        const b = P.bay(i); if (!b.ok) continue;
        const close = Math.abs(i - i0) <= 1;         // the levels above and below are only seen across the canyon, and not far along it
        for (let k = Math.max(0, level - 1); k <= Math.min(5, level + 1); k++) {
          if (k === level || close) for (let s = -1; s <= 1; s += 2) for (let slot = 0; slot < P.SLOTS; slot++) groundUnit(i, k, s, slot, dt);
          if (k >= 1 && k <= 4) pads(b, i, k);
        }
        for (let k = Math.max(1, level - T.up); k <= Math.min(5, level + T.up); k++) if (close || Math.abs(k - level) <= 1)
          for (let s = -1; s <= 1; s += 2) for (let slot = 0; slot < 2; slot++) if (P.scout(i, k, s, slot, t, shareS, o)) airUnit(0, 1);
      }
      const g0 = Math.floor((i0 - T.bays - 1) / P.GROUP), g1 = Math.floor((i0 + T.bays + 1) / P.GROUP);
      for (let g = g0; g <= g1; g++) for (let k = Math.max(1, level - T.up); k <= Math.min(4, level + T.up); k++) for (let s = -1; s <= 1; s += 2) if (P.courier(g, k, s, t, o)) { o.halt = -1; airUnit(1, P.COURIER_SCALE); }
    }
    for (const b of all) {
      b.mesh.count = b.n; b.mesh.visible = b.n > 0; if (!b.n) continue;
      if (b !== discs) send(b.mesh.instanceMatrix, b.n * 16);
      for (const a of b.extra) send(a, b.n * a.itemSize);
    }
  }

  // What is solid: the masts of the landing pads, and every ground unit, to the visitor and to walkers alike (people ask
  // the same question before each step). A unit is found from the place asked about, like everything else here.
  const q = {};
  /** Is (X, y, z) within r of a ground unit? ahead: if not 0, the seconds of its travel to add before and behind it, plus as many metres, for walkers who need time to step aside. */
  function unitAt(X, y, z, r, ahead) {
    const az = Math.abs(z); if (az < 27 || az > 46 || (az > 30.2 && az < 33.8)) return false;
    const k = Math.round(y / DECK_PITCH); if (k < 0 || k > 5 || y - k * DECK_PITCH > 1.2 || y - k * DECK_PITCH < -1.5) return false;
    const i = bayAt(X); if (!P.bay(i).ok) return false;
    const side = z > 0 ? 1 : -1, slot = P.slotAt(X - i * BAY), st = stateOf(P.groundId(i, k, side, slot));
    if (!P.ground(i, k, side, slot, t, shareG, q, st ? st.lag : 0)) return false;
    const ux = st ? st.X : q.X, uz = st ? st.z : q.z, h = st ? st.heading : q.heading, c = Math.cos(h), n = Math.sin(h), hl = P.HALF_L[q.type], hw = P.HALF_W[q.type];
    if (ahead) ahead += ahead * q.v * (st ? st.k : 1);
    const dx = X - ux, dz = z - uz; if (Math.abs(dx * c + dz * n) > hl + r + ahead || Math.abs(dz * c - dx * n) > hw + r) return false;
    if (ahead) return true;
    // never a trap: if a unit has come to rest against the visitor, every step away from it is free
    const p = ctx.player, px = p.X - ux, pz = p.z - uz;
    return !(Math.abs(p.y - y) < 1 && Math.abs(px * c + pz * n) < hl + r && Math.abs(pz * c - px * n) < hw + r && dx * dx + dz * dz > px * px + pz * pz);
  }
  ctx.chunks.extraSolid.push((X, y, z, r = .35) => {
    if (unitAt(X, y, z, r, 0)) return true;
    if (Math.abs(Math.abs(z) - P.PAD.mast) > r + .05) return false;
    const k = Math.round(y / DECK_PITCH); if (k < 1 || k > 4 || Math.abs(y - k * DECK_PITCH) > P.PAD.top) return false;
    const x = P.padX(bayAt(X), k, z > 0 ? 1 : -1); return x === x && Math.abs(X - x) < r + .05;
  });

  // walkers look only a stride ahead, too late to step round a machine coming at them: keep them out of the stretch before and behind it
  ctx.on('ready', () => ctx.systems.people?.keepOut?.push((i, x, z, level) => unitAt(i * BAY + x, level * DECK_PITCH, z, .3, 1.2)));

  return {
    update, plan: P,
    /** the units near the visitor, with what they remember, for tests; read only */
    agents: states,
    /** what was drawn in the last frame */
    stats: () => ({ patrol: patrol.n, service: service.n, drones: drone.n, farDrones: farAir.n, blocks: blocks.n, discs: discs.n, calls: all.filter(b => b.n).length, tris: Math.round(all.reduce((s, b) => s + b.n * b.tris, 0)), model: all.map(b => b.tris) }),
  };
}
