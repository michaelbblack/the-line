// The works: see works-plan.js for where and when, works-build.js for the shapes. This puts them into the bays, clears
// the furniture away in front of them, sets the machines going and sends a few people to look.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { hash } from '../core/rng.js';
import { Skin } from './luxury-kit.js';
import { createClearing } from './luxury-clear.js';
import { worksOf, firstOf, STAGE, WEEK } from './works-plan.js';
import { worksMaterial } from './works-art.js';
import { buildSite, robotParts } from './works-build.js';

const NAMES = [['closing', 'Closing down'], ['stripped', 'Stripped out'], ['scaffold', 'Scaffolding'], ['hoarding', 'Opening soon'], ['opening', 'Opening day'], ['paving', 'Paving works']];
export const views = NAMES.flatMap(([id, name], k) => { const s = firstOf(k); if (!s) return []; const t = s.side < 0 ? 1 : -1, m = (s.x0 + s.x1) / 2, off = m > 0 ? -7.5 : 7.5; return [{ id: 'works-' + id, name, note: 'This week, changes with the calendar', X: s.bay * BAY + t * (m + off), y: s.level * 100, z: s.side * 35.6, yaw: (s.side < 0 ? -90 : 90) + (off < 0 ? 1 : -1) * 41 * (s.side < 0 ? 1 : 1), pitch: 8, hour: [17, 15, 20.5, 19.5, 18, 14][k], fov: 66 }]; });

export async function create(ctx) {
  const mat = worksMaterial(), bays = []; for (let i = 0; i < 1400; i++) if (worksOf(i).length) bays.push(i);
  const zones = []; for (const i of bays) for (const s of worksOf(i)) for (const x of s.slots) { const c = s.side < 0 ? x : -x; zones.push({ mod: 'public', bays: [i], x: [c - 7.25, c + 7.25], y0: s.level * 100 - .05, y1: s.level * 100 + 9, z0: s.side < 0 ? -45.2 : 36.6, z1: s.side < 0 ? -36.6 : 45.2, deck: s.level * 100 + .004 }); }
  const byBay = new Map(zones.map(z => [z.bays[0], []])); for (const z of zones) byBay.get(z.bays[0]).push(z); const tidy = new Map();      // one small clearing per bay, made when the bay first appears
  const info = new Map(), flip = (p, n) => { for (let k = 0; k < p.length; k += 3) { p[k] = -p[k]; p[k + 2] = -p[k + 2]; n[k] = -n[k]; n[k + 2] = -n[k + 2]; } };
  function buildBay(i, lod) {
    if (lod > 2) return null; const list = worksOf(i).filter(s => lod < 2 || s.stage === STAGE.WRAP); if (!list.length) return null; const meshes = [], solid = [], seen = []; let all = null;
    for (const s of list) {
      const S = new Skin(), out = buildSite(S, s, lod); if (!S.i.length) continue; if (s.side > 0) flip(S.p, S.n); const t = s.side < 0 ? 1 : -1;
      if (!lod) { const y = s.level * 100; meshes.push({ geometry: S.geometry(), material: mat, cast: s.stage !== STAGE.CLOSING && s.stage !== STAGE.WRAP, ...(s.stage === STAGE.WRAP ? {} : { y0: y, y1: y + 15, reach: 110 }) }); for (const q of out.solid) solid.push(t > 0 ? q : { ...q, x0: -q.x1, x1: -q.x0, z0: -q.z1, z1: -q.z0 }); seen.push({ s, t, ...out }); }
      else if (!all) all = S; else { const o = all.p.length / 3; for (const k of ['p', 'n', 'c', 's']) for (const v of S[k]) all[k].push(v); for (const v of S.i) all.i.push(v + o); }
    }
    if (!lod) info.set(i, seen); if (all) meshes.push({ geometry: all.geometry(), material: mat, cast: false }); return { meshes, solid };
  }

  // ---- the machines: at most three are shown, the nearest
  const [gb, gu, gf] = robotParts().map(s => s.geometry()), bots = Array.from({ length: 3 }, () => { const g = new THREE.Group(), b = new THREE.Mesh(gb, mat), u = new THREE.Mesh(gu, mat), f = new THREE.Mesh(gf, mat), k = new THREE.Mesh(new THREE.OctahedronGeometry(.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 11, 7), fog: false })); u.position.y = .7; f.position.y = .84; k.position.y = .9; b.add(u); u.add(f); f.add(k); g.add(b); g.visible = false; for (const o of [b, u, f, k]) o.raycast = () => {}; b.castShadow = u.castShadow = f.castShadow = true; ctx.scene.add(g); return { g, b, u, f, k }; });
  let time = 0, hooked = false; const ease = t => t * t * (3 - 2 * t), near = [];
  function work(dt) {
    time += dt; near.length = 0; const p = ctx.player, c = Math.round(p.X / BAY); for (let i = c - 1; i <= c + 1; i++) for (const q of info.get(i) || []) if (q.robot && Math.abs(q.s.level * 100 - p.y) < 40 && ctx.chunks.live.get(i)?.lod === 0) near.push([Math.hypot(i * BAY + q.t * q.robot.x - p.X, q.t * q.robot.z - p.z), i, q]); near.sort((a, b) => a[0] - b[0]);
    bots.forEach((o, n) => { const e = near[n]; o.g.visible = !!e && e[0] < 90; if (!o.g.visible) return; const [, i, { robot: R, t, s }] = e, T = time + s.seed % 100, hop = Math.floor(T / 7), f = Math.min(1, (T / 7 - hop) * 2.6), at = k => [hash(s.seed, k, 1) % 1000 / 500 - 1, hash(s.seed, k, 2) % 1000 / 1000], [x0, h0] = at(hop), [x1, h1] = at(hop + 1), x = R.x + R.span * (x0 + (x1 - x0) * ease(f)), busy = f >= 1, climb = R.kind === 'climber', h = climb ? R.lo + (R.hi - R.lo) * (h0 + (h1 - h0) * ease(f)) : 0;
      o.g.position.set(ctx.rx(i * BAY + t * x), R.y + h, t * R.z); o.g.rotation.y = t > 0 ? 0 : Math.PI; o.b.rotation.x = 0; const w = Math.sin(T * 2.1), v = Math.sin(T * 3.3 + 1);
      if (climb) { o.u.rotation.set(-.5 + .12 * w, 0, .5 * v); o.f.rotation.set(-1.1 - .15 * w, 0, -.3 * v); } else { const d = busy ? .5 - .5 * Math.cos((T / 7 - hop - .385) * 20) : 0; o.u.rotation.set(0, 0, .9 + .25 * d); o.f.rotation.set(0, 0, 1.05 + .45 * d); } o.k.visible = climb && busy && Math.sin(T * 47) * Math.sin(T * 31) > -.1; o.k.scale.setScalar(.6 + 1.1 * Math.abs(Math.sin(T * 91))); });
  }
  /** The builders of a site, by day: they stand at their work, or carry on to and fro along it with a pause at either end. */
  function builders(stand) {
    const p = ctx.player, h = ctx.env.hour, c = Math.round(p.X / BAY); if (h < 6 || h > 21.5) return; const list = [];
    for (let i = c - 1; i <= c + 1; i++) for (const { s, t, crew } of info.get(i) || []) if (crew && Math.abs(p.y - s.level * 100) < 20) crew.forEach(([x, z, a, way, up = 0], k) => {
      let far = -1, u = x; if (way) { const V = .95, go = 2 * way / V, rest = 5 + s.seed % 4, T = (time + s.seed % 50) % (2 * (go + rest)), half = T > go + rest ? 1 : 0, q = T - half * (go + rest), on = q < go, f = Math.min(1, q / go); u = x + way * (half ? 1 - 2 * f : 2 * f - 1); if (on) { far = q * V; a = half ? -Math.PI / 2 : Math.PI / 2; } }
      const X = i * BAY + t * u, Z = t * z, d = Math.hypot(X - p.X, Z - p.z); if (d < 55 && d > .7) list.push([d, X, s.level * 100 + up, Z, a + (t > 0 ? 0 : Math.PI), (s.seed % 900) * 3 + k, far]);
    });
    list.sort((a, b) => a[0] - b[0]); for (const [d, X, y, Z, a, id, far] of list.slice(0, 5)) stand(X, y, Z, a, id, d < 4 ? 0 : d < 16 ? 1 : 2, 0, far, null, 1, 'builder');
  }
  function guests(stand) {
    builders(stand); const p = ctx.player, h = ctx.env.hour, c = Math.round(p.X / BAY); if (h > 1 && h < 7) return; let n = 0;
    for (let i = c - 1; i <= c + 1; i++) for (const { s, t, guests: G } of info.get(i) || []) { const y = s.level * 100; if (Math.abs(p.y - y) > 20 || n > 9) continue; G.forEach(([x, z, a, pose], k) => { const j = hash(s.seed, k, 3); if (s.stage !== STAGE.OPENING && j % 5 < 2) return; const X = i * BAY + t * (x + (j % 97 / 48 - 1) * (s.stage === STAGE.OPENING ? .25 : 1.1)), Z = t * (z + (j % 89) / 89 * .5); a += (j % 83 / 41 - 1) * .3; const d = Math.hypot(X - p.X, Z - p.z); if (d > 60 || d < .7 && Math.abs(p.y - y) < 2) return; n++; stand(X, y, Z, a + (t > 0 ? 0 : Math.PI), hash(s.seed, k, 9) % 90000, d < 4 ? 0 : d < 16 ? 1 : 2, (s.seed + k * 3) % 11, -1, pose); }); }
  }
  const LIVE = [];
  function update(dt = 0) {
    for (const [i, c] of ctx.chunks.live) if (c.lod < 2 && byBay.has(i) && !tidy.has(i)) { tidy.set(i, createClearing({ chunks: ctx.chunks }, byBay.get(i))); LIVE.push(i); }
    const c0 = ctx.player.X / BAY; for (let k = LIVE.length - 1; k >= 0; k--) { const i = LIVE[k]; if (Math.abs(i - c0) > 9 && !ctx.chunks.live.get(i)?.group?.visible || Math.abs(i - c0) > 14) { tidy.get(i).drop(); tidy.delete(i); LIVE.splice(k, 1); } else tidy.get(i).update(); } work(dt);
    const people = ctx.systems.people; if (!hooked && people) { hooked = true; people.guests?.push(guests); people.keepOut?.push((i, x, z, level) => Math.abs(z) > 38.3 && worksOf(i).some(s => s.level === level && s.side * z > 0 && s.stage !== STAGE.WRAP && x * (s.side < 0 ? 1 : -1) > s.x0 - .7 && x * (s.side < 0 ? 1 : -1) < s.x1 + .7)); }
  }
  return { name: 'works', buildBay, update, week: WEEK, sites: bays.reduce((n, i) => n + worksOf(i).length, 0), info };
}
