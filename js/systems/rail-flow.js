// People on the move at the platform doors near the visitor: they join the queues,
// let others off, step aboard, and walk from the train to the stairs, lifts and
// escalators. Every position is worked out from the track's clock, so nothing here
// drifts and a still is repeatable. Further away the standing crowd of rail-people.js
// does the same job without moving. Axes are the station's.
import * as THREE from 'three';
import { walkerMat } from './rail-materials.js';
import { TRACKS, BRIDGE_X, BRIDGE_W, BRIDGE_Y, LIFT_X, ESC, stationGround, stationSolid } from './rail-station.js';
import { CLIP, WALK_FRAMES, IDLE_FRAMES } from './people-rig.js';
import { rng } from '../core/rng.js';

const PACE = 1.35, OFF_FROM = 3.6, OFF_EVERY = .5, OFF_MOST = 14, FADE = .45;
const FOOT = BRIDGE_W + BRIDGE_Y / .57735;               // where the bridge stairs begin, from the bridge's centre line
const TIERS = { low: { inn: 13, out: 17, faces: 3, near: 2, mid: 10 }, medium: { inn: 22, out: 27, faces: 8, near: 4, mid: 24 }, high: { inn: 26, out: 31, faces: 10, near: 8, mid: 60 } };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** faces: from waitingSpots(): { id, track, half, d, zf, face, spots:[{x,z,yaw,c,q,s}] } in folded axes; loiter: standing people to walk round. */
export function createFlow(ctx, station) {
  const faces = station.faces, T = TIERS[ctx.q.name] || TIERS.medium, group = new THREE.Group(), live = new Map();
  let chars = null, sets = null, drawn = 0, station0 = -1;
  const cyc = [0, 0, 0, 0], was = [0, 0, 0, 0], shut = [1e9, 1e9, 1e9, 1e9];

  /* ---------- drawing ---------- */
  function prepare() {
    chars = ctx.systems.people?.chars; if (!chars) return false;
    sets = chars.map(c => [c.near, c.mid, c.low].map((src, l) => {
      const cap = l ? 64 : 8, g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv', 'aBone', 'aWeight', 'aCloth']) g.setAttribute(n, src.attributes[n]); g.setIndex(src.index);
      for (const [n, s] of [['iAnim', 4], ['iTint', 3]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
      const o = new THREE.InstancedMesh(g, walkerMat(c.map, ctx.systems.people.bones), cap); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.raycast = () => {}; o.count = 0; o.visible = false; group.add(o); return o;
    }));
    return true;
  }

  /* ---------- ways through the hall (folded axes, z > 0) ---------- */
  // where the line of columns and benches can be crossed
  const gaps = []; for (let x = -112; x <= 112; x += .5) { let ok = true; for (let z = 9.5; z <= 15.9 && ok; z += .4) ok = !stationSolid(x, 0, z, .45, 1.8); if (ok) gaps.push(x); }
  const gapNear = (x, test = () => true) => { let b = null; for (const g of gaps) if (test(g) && (b === null || Math.abs(g - x) < Math.abs(b - x))) b = g; return b ?? x; };
  const blocked = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / .5); for (let i = 1; i < n; i++) if (stationSolid(lerp(a[0], b[0], i / n), 0, lerp(a[2], b[2], i / n), .25, 1.8)) return true; return false; };
  /** Points from just outside a door to where people leave the platform. */
  function wayOut(f, r) {
    const d = f.d, side = r.range(-.25, .25);
    if (f.row === 2) {                                   // the concourse: lifts, or the long escalators at the inland end
      const from = [d + side, 0, 27.2], goals = LIFT_X.filter(x => Math.abs(x - d) < 46 || Math.abs(d) > 64).map(x => [x + r.range(-.5, .5), 0, 43.3]); if (d > 64) goals.push([ESC.x0 + .6, 0, ESC.lanes[0]], [ESC.x0 + .6, 0, ESC.lanes[1]]);
      const ok = goals.filter(g => !blocked(from, g)).sort((a, b) => Math.abs(a[0] - d) - Math.abs(b[0] - d)); return [from, (ok.length ? ok : goals)[Math.min(Math.max(0, ok.length - 1), r.int(0, 4))]];
    }
    // the island: the nearest foot of a bridge stair, whose two lanes start at z 14.2-17.2
    const feet = [-1, 1].flatMap(b => [-1, 1].map(s => ({ b: b * BRIDGE_X, s }))).sort((p, q) => Math.abs(p.b + p.s * FOOT - d) - Math.abs(q.b + q.s * FOOT - d)), foot = feet[r.chance(.85) ? 0 : 1], fx = foot.b + foot.s * (FOOT + .5), z = r.range(14.75, 16.6), up = [[fx, 0, z], [foot.b + foot.s * FOOT, 0, z], [foot.b + foot.s * BRIDGE_W, BRIDGE_Y, z], [foot.b + foot.s * 1.5, BRIDGE_Y, z + 3]];
    const outside = x => (x - fx) * foot.s > .6, hidden = Math.abs(Math.abs(d) - BRIDGE_X) < FOOT + 1;
    if (f.row === 1 && !hidden) { const a = [d + side, 0, r.range(15.2, 16.2)]; if (!blocked(a, up[0])) return [a, ...up]; }
    const lane = r.range(9.2, 10.4), cross = gapNear(fx + foot.s * r.range(1, 4), outside), first = f.row === 1 ? gapNear(d) : null;
    return [...(first !== null ? [[d + side, 0, 18.4], [first, 0, 15.9], [first, 0, lane]] : [[d + side, 0, lane]]), [cross, 0, lane], [cross, 0, 15.6], ...up];
  }
  /** Step round people who stand in the way. */
  function round(pts) {
    const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), hit = [];
      if (L > 2 && a[1] === 0 && b[1] === 0) for (const o of station.loiter) { const u = ((o.x - a[0]) * dx + (o.z - a[2]) * dz) / L, v = ((o.x - a[0]) * -dz + (o.z - a[2]) * dx) / L; if (u > .7 && u < L - .7 && Math.abs(v) < .55) hit.push([u, v]); }
      hit.sort((p, q) => p[0] - q[0]); for (const [u, v] of hit) { const w = v > 0 ? v - .8 : v + .8, p = [a[0] + (dx * u - dz * w) / L, 0, a[2] + (dz * u + dx * w) / L]; if (!stationSolid(p[0], 0, p[2], .2, 1.8)) out.push(p); }
      out.push(b); }
    return out;
  }

  /* ---------- one door face over one call of a train ---------- */
  // moves: { s: start of its chain (not begun once the doors shut), t0, t1, a, b }
  const length = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); return L; };
  function chain(moves, t, pts, pace) { const s = t; for (let i = 1; i < pts.length; i++) { const L = length([pts[i - 1], pts[i]]); if (L < .01) continue; moves.push({ s, t0: t, t1: t + L / pace, a: pts[i - 1], b: pts[i] }); t += L / pace; } return t; }
  function person(r) { const c = r.int(0, chars.length - 1), k = chars[c]; return { c, tint: r.pick(k.tints), k: r.range(.95, 1.05), ph: r.range(0, 20) }; }
  /** n people in all, of whom `left` cannot board; carry: those who stayed behind last time. */
  function plan(f, n, left, build, carry, roomy) {
    const r = rng(f.id * 31 + 7, cyc[f.track] + 1), files = new Map(); for (const s of f.spots) { const k = s.c * 2 + (s.s > 0 ? 1 : 0); (files.get(k) || files.set(k, []).get(k)).push(s); }
    for (const l of files.values()) l.sort((a, b) => a.q - b.q);
    const slots = f.spots.map(s => { const k = s.c * 2 + (s.s > 0 ? 1 : 0); return { k, i: files.get(k).indexOf(s), s }; }).sort((a, b) => a.s.q - b.s.q || a.k - b.k), people = [], at = s => [s.x, 0, s.z];
    const taken = new Set(); for (const p of carry || []) { const sl = slots.find(q => q.k === p.file && !taken.has(q)) || slots.find(q => !taken.has(q)); if (!sl) break; taken.add(sl); people.push({ ...p, file: sl.k, i: sl.i, slot: sl.s, come: [], board: [], in: true }); }
    const some = people.length; for (const sl of slots) { if (people.length >= n) break; if (!taken.has(sl)) people.push({ ...person(r), file: sl.k, i: sl.i, slot: sl.s, come: [], board: [] }); }
    people.sort((a, b) => a.i - b.i || a.file - b.file);
    // joining the queue, spread over the time between trains
    const fresh = people.filter(p => !p.in); fresh.forEach((p, j) => { if (!carry) return; const q = round([...wayOut(f, r).reverse(), at(p.slot)]), pace = PACE * r.range(.9, 1.1), L = length(q) / pace, due = Math.max(L + .5, build * (.05 + .9 * (j + r() * .8) / Math.max(1, fresh.length))); chain(p.come, due - L, q, pace); });
    // off first, then on: those at the front go and each file moves up behind them
    const nOff = Math.min(OFF_MOST, Math.max(n - Math.round(left * n), 0)), from = Math.max(8.2, OFF_FROM + nOff * OFF_EVERY + 1.2), nOn = people.length - Math.min(people.length, Math.round(left * n)), every = nOn ? Math.min(.95, (36 - from) / nOn) : 1, tz = TRACKS[f.track] * (f.half ? -1 : 1), edge = Math.sign(f.zf - tz);
    const go = people.map((p, j) => j < nOn ? from + j * every + r.range(0, .25) : 1e9);
    people.forEach((p, j) => { const file = files.get(p.file); let i = p.i; people.slice(0, j).forEach((o, m) => { if (o.file !== p.file || go[m] > 1e8 || i < 1) return; chain(p.board, go[m] + .35 + .12 * i, [at(file[i]), at(file[i - 1])], .95); i--; }); p.end = i;
      if (go[j] < 1e8) { const s = p.slot.s, e = r.chance(.5) ? 1 : -1, x = f.d + s * .27, inn = roomy ? [[x, 0, tz + edge * .45], [f.d + e * r.range(1, 1.9), 0, tz]] : [[x, 0, tz + edge * .55]]; p.go = Math.max(go[j], p.board.length ? p.board.at(-1).t1 + .1 : 0); p.gone = chain(p.board, p.go, [at(file[i]), [x + s * .12, 0, f.zf + f.face * .3], [x, 0, f.zf - f.face * .5], ...inn], 1.25); } });
    const off = []; for (let j = 0; j < nOff; j++) { const s = j % 2 ? 1 : -1, x = f.d + s * .26, p = { ...person(r), board: [], come: [] }, e = r.chance(.5) ? 1 : -1, way = round([[x, 0, f.zf + f.face * 1.2], ...wayOut(f, r)]), t = OFF_FROM + j * OFF_EVERY + r.range(0, .2); p.from = t; p.gone = chain(p.board, t, [...(roomy ? [[f.d + e * 1.4, 0, tz]] : []), [x, 0, tz + edge * .6], [x, 0, f.zf], ...way], PACE * r.range(.9, 1.12)); off.push(p); }
    return { f, n, people, off, cyc: cyc[f.track] };
  }

  /* ---------- where somebody is ---------- */
  const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0];
  let gone = 0;
  function where(moves, rest, t, stop, out) { gone = 0; let p = rest; for (const m of moves) { if (t < m.t0 || m.s > stop) break; if (t < m.t1) { const u = (t - m.t0) / (m.t1 - m.t0); for (let i = 0; i < 3; i++) out[i] = lerp(m.a[i], m.b[i], u); gone += u * Math.hypot(m.b[0] - m.a[0], m.b[2] - m.a[2]); return out; } p = m.b; gone += Math.hypot(m.b[0] - m.a[0], m.b[2] - m.a[2]); } out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; return out; }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), queue = [];
  function add(f, p, moves, rest, yaw, t, stop, fade, vx, vz, now) {
    if (fade <= .01) return; where(moves, rest, t - .22, stop, A); where(moves, rest, t + .22, stop, B); where(moves, rest, t, stop, C);
    const far = gone, vx0 = B[0] - A[0], vz0 = B[2] - A[2], sp = Math.hypot(vx0, vz0) / .44, w = clamp(sp / .7, 0, 1), h = f.half ? -1 : 1; let x = (A[0] + B[0] + 2 * C[0]) / 4 * h, z = (A[2] + B[2] + 2 * C[2]) / 4 * h, y = (A[1] + B[1] + 2 * C[1]) / 4;
    let a = yaw; if (w > 0) { const d = Math.atan2(vz0, vx0); a = yaw + Math.atan2(Math.sin(d - yaw), Math.cos(d - yaw)) * w; } if (f.half) a += Math.PI;
    // nobody walks through the visitor
    if (y < 1) { const dx = x - vx, dz = z - vz, d = Math.hypot(dx, dz); if (d < .95) { const k = d > .05 ? (.95 - d) / d : 0; x += dx * k; z += dz * k; } }
    queue.push({ p, x, y, z, a, w, far, fade, now, d: Math.hypot(x - vx, z - vz) });
  }
  function flush() {
    queue.sort((a, b) => a.d - b.d); for (const s of sets) for (const o of s) o.count = 0; let k = 0; drawn = 0;
    for (const e of queue) { const c = chars[e.p.c]; let l = k < T.near && e.d < 7 ? 0 : k < T.near + T.mid && e.d < 20 ? 1 : 2; k++; if (sets[e.p.c][l].count >= sets[e.p.c][l].instanceMatrix.count) l = 2; const o = sets[e.p.c][l], i = o.count; if (i >= o.instanceMatrix.count) continue; o.count++; drawn++;
      M.compose(V.set(e.x, e.y - c.foot * e.p.k, e.z), Q.setFromAxisAngle(UP, Math.PI / 2 - e.a), S.setScalar(e.p.k)); M.toArray(o.instanceMatrix.array, i * 16);
      const an = o.geometry.attributes.iAnim.array, wf = ((e.far / c.stride + e.p.ph) % 1 + 1) % 1 * WALK_FRAMES, id = ((e.now + e.p.ph) / c.idle % 1) * IDLE_FRAMES;
      an[i * 4] = c.row + CLIP.walk + Math.floor(wf) % WALK_FRAMES; an[i * 4 + 1] = c.row + CLIP.idle + Math.floor(id) % IDLE_FRAMES; an[i * 4 + 2] = 1 - e.w; an[i * 4 + 3] = e.fade; o.geometry.attributes.iTint.array.set(e.p.tint, i * 3); }
    for (const s of sets) for (const o of s) { o.visible = o.count > 0; if (o.visible) { o.instanceMatrix.needsUpdate = o.geometry.attributes.iAnim.needsUpdate = o.geometry.attributes.iTint.needsUpdate = true; } }
  }

  const muted = new Set();
  function clear() { if (live.size) live.clear(); group.visible = false; muted.clear(); station.crowd?.mute(muted); }
  /**
   * tracks: per track { t: seconds since the train stopped (below 0 or past `stand`: none here), c: seconds since the last one left,
   * build: seconds between trains less the stop, shutting: the doors are about to close, n: people at a face with a full queue,
   * stay: seconds the train stands, left: share of them it cannot take, roomy: space to walk about inside }.
   */
  function update(now, sn, x, z, stand, tracks) {
    if (!sets && !prepare()) return; if (sn !== station0) { clear(); station0 = sn; shut.fill(1e9); } group.visible = true; queue.length = 0;
    for (let k = 0; k < 4; k++) { const q = tracks[k], in0 = q.t >= 0 && q.t < q.stay; if (was[k] === 1 && !in0) { cyc[k]++; } if (!in0) shut[k] = 1e9; else if (q.shutting) shut[k] = Math.min(shut[k], q.t); was[k] = in0 ? 1 : 0; }
    const near = faces.map(f => ({ f, d: Math.hypot(f.X - x, f.Z - z) })).filter(o => o.d < (live.has(o.f.id) ? T.out : T.inn) && tracks[o.f.track].n > 0).sort((a, b) => a.d - b.d).slice(0, T.faces), keep = new Set(near.map(o => o.f.id));
    for (const id of [...live.keys()]) if (!keep.has(id)) live.delete(id);
    for (const { f } of near) {
      const q = tracks[f.track]; let L = live.get(f.id);
      if (!L || L.now.cyc !== cyc[f.track]) { const stay = L?.now.people.filter(p => !(p.go <= L.shut)); const r = rng(f.id, cyc[f.track] + 9), n = Math.max(1, Math.min(f.spots.length, Math.round(q.n * r.range(.75, 1.25))));
        // the first time a door comes near there is nobody to carry over: make up those the last train left
        const fresh = plan(f, n, q.left, q.build, stay || Array.from({ length: Math.round(q.left * n) }, () => person(r)), q.roomy); L = { now: fresh, old: L && L.now.cyc === cyc[f.track] - 1 ? L.now : null, shut: 1e9 }; live.set(f.id, L); }
      const here = q.t >= 0 && q.t < q.stay, stop = shut[f.track]; if (here) L.shut = Math.min(stop, 1e8);
      for (const p of L.now.people) { const s = p.slot; if (here) add(f, p, p.board, [s.x, 0, s.z], s.yaw, q.t, stop, p.go <= stop ? clamp((p.gone - q.t) / FADE, 0, 1) : 1, x, z, now); else if (!p.come.length) add(f, p, p.come, [s.x, 0, s.z], s.yaw, 0, 1e9, 1, x, z, now); else if (q.c > p.come[0].t0) add(f, p, p.come, p.come[0].a, s.yaw, q.c, 1e9, clamp((q.c - p.come[0].t0) / FADE, 0, 1), x, z, now); }
      for (const [off, t] of [[L.now.off, here ? q.t : -1], [L.old?.off, !here ? stand + q.c : -1]]) if (off && t >= 0) for (const p of off) if (t > p.from && t < p.gone) add(f, p, p.board, p.board[0].a, 0, t, stop, clamp(Math.min(t - p.from, p.gone - t) / FADE, 0, 1), x, z, now);
    }
    if (keep.size !== muted.size || [...keep].some(i => !muted.has(i))) { muted.clear(); for (const i of keep) muted.add(i); station.crowd?.mute(muted); }
    flush();
  }
  /** For tests: every route that meets something solid. */
  function check() { const bad = []; if (!chars && !prepare()) return null; for (const f of faces) for (let i = 0; i < 6; i++) { const r = rng(f.id, i), w = round(wayOut(f, r)); for (let j = 1; j < w.length; j++) { const n = Math.ceil(length([w[j - 1], w[j]]) / .25); for (let m = 0; m <= n; m++) { const p = [0, 1, 2].map(q => lerp(w[j - 1][q], w[j][q], m / n)), g = stationGround(p[0], p[2], p[1] + .5); if (stationSolid(p[0], p[1], p[2], .2, 1.7) || g === null || Math.abs(g - p[1]) > .35) { bad.push([f.id, f.row, f.d, j, ...p.map(v => +v.toFixed(1)), g]); m = n + 1; } } } } return bad; }
  return { group, update, clear, check, get drawn() { return drawn; }, get live() { return live; } };
}
