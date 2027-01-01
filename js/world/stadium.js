// The stadium on the roof, bays 15-17. See stadium-plan.js for the idea and the numbers. It is one building of its own, not made of
// bays: the roof is kept and drawn from any distance, the ground inside is made when someone comes within two kilometres
// and drawn when it can be seen. The city below it is cut off at STADIUM.cut by core/chunks.js.
import * as THREE from 'three';
import * as P from './stadium-plan.js';
import * as B from './stadium-build.js';
import { crackMap, solidMaterial, clearMaterial, pictureSheet } from './stadium-materials.js';

const NEAR = 2000;
export const views = [
  { id: 'stadium', name: 'The stadium from the air', note: '46,000 seats in the roof of the city', X: P.CX - 250, y: 810, z: 225, yaw: -42, pitch: -46, hour: 18.35, fov: 52 },
  { id: 'pitch', name: 'On the pitch', note: 'The grass, 416 m above the desert', X: P.CX - 25, y: P.P, z: 20, yaw: -28, pitch: 11, hour: 20, fov: 72 },
  { id: 'stand', name: 'Up in the stand', note: 'The upper tier, 30 m above the grass', X: P.CX - 40, y: P.PROM, z: -86.6, yaw: 48, pitch: -12, hour: 20, fov: 72 },
  { id: 'stadium-steps', name: 'The stadium steps', note: 'Up from the canyon under the hanging crystal', X: P.CX - 207, y: P.STEPS.y0, z: 0, yaw: 0, pitch: 16, hour: 19, fov: 74 },
];

export async function create(ctx) {
  const cr = crackMap(), solid = solidMaterial(cr.t, pictureSheet()), clear = clearMaterial(cr.t), group = new THREE.Group(), inside = new THREE.Group(), deck = new THREE.Group(); group.add(inside, deck); ctx.scene.add(group); group.visible = false;
  const add = (to, S, mat, cast, order = 0) => { const g = S.geometry(); if (!g) return; const o = new THREE.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = true; o.renderOrder = order; o.raycast = () => {}; to.add(o); return o; };
  let seats = 0, job = null, done = false;
  function* make() {
    yield* cr.fill();
    { const S = B.writer(), C = B.writer(); yield* B.roof(S, C); add(group, S, solid, true); add(group, C, clear, false, 3); } yield;
    { const S = B.writer(), C = B.writer(); yield* B.ground(S, C); add(deck, S, solid, true); add(deck, C, clear, false, 4); } yield;
    for (const t of [0, 1]) { const S = B.writer(), Z = B.writer(); seats += yield* B.stands(S, Z, t); add(inside, S, solid, false); yield; add(inside, Z, solid, false); yield; }
    { const S = B.writer(), C = B.writer(); yield* B.frame(S, C); add(inside, S, solid, false); add(inside, C, clear, false, 4); } yield;
    { const S = B.writer(), C = B.writer(); B.match(S, C); add(inside, S, solid, false); add(inside, C, clear, false, 4); }
  }
  function update() {
    const p = ctx.player, far = Math.abs(p.X - P.CX); if (!done && far < 9000) { job ??= make(); const end = performance.now() + (far < NEAR ? 9 : 3); do { if (job.next().done) { done = true; break; } } while (performance.now() < end); group.visible = group.children.length > 2; }
    group.position.x = ctx.rx(P.CX); const y = ctx.camera.position.y; inside.visible = far < NEAR * 1.5 && (y > 397 || far > 150 && far < 420 && Math.abs(ctx.camera.position.z) < 45);
    deck.visible = far < NEAR * 2;
  }
  ctx.chunks.extraGround.push(P.ground); ctx.chunks.extraSolid.push((X, y, z, r) => { if (Math.abs(X - P.CX) > 212 || y < 399) return false; return P.blocked(X, y, z) || r > .1 && (P.blocked(X + r * .7, y, z) || P.blocked(X - r * .7, y, z) || P.blocked(X, y, z + r * .7) || P.blocked(X, y, z - r * .7)); });
  return { name: 'stadium', update, get seats() { return seats; }, finish() { job ??= make(); while (!job.next().done); done = true; group.visible = true; } };
}
