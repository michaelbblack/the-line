// The commercial stretches of the boulevards (strip-plan.js says where): screens over the shops and high on the walls,
// lit shop signs, blade signs, lines of coloured light, strings of bulbs, washes on the paving after dark, glossy art and
// the people who photograph themselves with it. The ordinary shops stay; this hangs in front of them.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { variantOf } from '../layout.js';
import { rng, hash } from '../core/rng.js';
import { Skin } from './luxury-kit.js';
import { skinMaterial } from './luxury-materials.js';
import { createClearing } from './luxury-clear.js';
import { PARADE, stripsOf, shopsOf, wallsOf, allStrips } from './strip-plan.js';
import { Boards, Washes, boardMaterial, washMaterial, SIGN_COUNT, signColour } from './strip-ads.js';
import { art, ringLight, ball, SIZE, ART_Z } from './strip-art.js';
import { patch } from '../core/shared.js';

const Z = -42.5, NEON = [0xff2fa0, 0x3a5bff, 0x22d3ff, 0x9a3cff], FRAME = 0x0b0b0e;
const X = 20 * BAY;
export const views = [
  { id: 'parade', name: 'Anwar Parade', note: 'Screens, slogans and selfies, 300 m up', X: X + 12, y: PARADE.y, z: -36.7, yaw: -9, pitch: 7, hour: 20.4, fov: 68 },
  { id: 'parade-day', name: 'Anwar Parade by day', X: X + 92, y: PARADE.y, z: 36.9, yaw: 5, pitch: 7, hour: 16.4, fov: 68 },
];

/** A screen on a wall: its cabinet, then the picture. */
function screen(S, B, x0, x1, y0, y1, z, back, seed, lod) {
  const tall = y1 - y0 > x1 - x0; if (lod < 2) { S.set(FRAME, .45, .3); S.box(x0 - .14, x1 + .14, y0 - .14, y1 + .14, back, z - .03, 'flrtub'); }
  B.front(x0, x1, y0, y1, z, tall ? 1 : 0, seed);
}
function dress(S, B, W, v, s, i, lod, solid) {
  const y = s.level * 100, r = rng(s.seed, 5), near = lod < 1;
  let n = 0, pic = s.seed % 8; const next = () => (pic = (pic + 3) % 8) + r() * .98, shops = shopsOf(v, s);
  for (const [x0, x1] of shops) {
    const w = x1 - x0, c = (x0 + x1) / 2, k = n++; if (!s.full && k % 3 !== s.seed % 3) continue;
    const id = (s.seed + k * 5) % SIGN_COUNT, sw = Math.min(w * .66, 6.8), sh = sw / 4;
    if (lod < 2) { S.set(FRAME, .45, .3); S.box(c - sw / 2 - .07, c + sw / 2 + .07, y + 5.3 - .07, y + 5.3 + sh + .07, Z - .9, Z - .02, 'flrtu'); }
    B.front(c - sw / 2, c + sw / 2, y + 5.3, y + 5.3 + sh, Z, 2, id);
    const top = y + 13.55, seed = next();
    if (w < 8.6) screen(S, B, c - 1.5, c + 1.5, top - 6, top, Z, Z - 1, seed, lod); else if (!s.full || k % 4 !== 3) { const ww = Math.min(w - 1.5, 12.4); screen(S, B, c - ww / 2, c + ww / 2, top - ww / 2, top, Z, Z - 1, seed, lod); }
    else for (const e of [-1, 1]) screen(S, B, c + e * w * .25 - 1.55, c + e * w * .25 + 1.55, top - 6.2, top, Z, Z - 1, next(), lod);
    if (lod < 2) { S.set(NEON[(k + s.seed) % 4], .5, 0, 2.1); for (const x of [x0 + .28, x1 - .28]) S.box(x - .045, x + .045, y + .25, y + 13.7, Z - .1, Z - .02, 'flr');
      // a sign that stands out from the wall, read along the street
      if (k % 2 === 0 && Math.abs(x1) < 69) { const x = x1, zb = Z + .15, zf = Z + 1.75; S.set(FRAME, .45, .3); S.box(x - .1, x + .1, y + 6.1, y + 9.9, zb - .4, zf + .1, 'flrtub'); for (const d of [-1, 1]) B.side(x + d * .112, y + 6.2, y + 9.8, zb, zf, d, 1, next()); } }
  }
  // the blocks above
  for (const c of wallsOf(v, s, s.full ? 9 : 3)) {
    const w = c.x1 - c.x0, h = c.y1 - c.y0, cx = (c.x0 + c.x1) / 2, cy = y + (c.y0 + c.y1) / 2; let a, b;
    if (w >= h * .95) { a = Math.min(w - 1, (h - 1) * 2.15, 27); b = a / 2; if (b > h - .8) b = h - .8; } else { b = Math.min(h - 1, (w - .8) * 2.1, 26); a = Math.min(b / 2, w - .8); }
    screen(S, B, cx - a / 2, cx + a / 2, cy - b / 2, cy + b / 2, -(c.d - 1.15), -(c.d - .1), next(), lod);
  }
  for (const { x, what } of s.art) if (lod < 2) {
    art(S, B, what, x, y, lod, s.seed + Math.round(x)); const [a, b] = SIZE[what]; if (a) solid?.push({ x0: x - a, x1: x + a, y0: y, y1: y + 9.6, z0: ART_Z - b, z1: ART_Z + b });      // taller than the clearing, which takes away what stands wholly inside it
    if (near && (what === 'wings' || what === 'ring')) ringLight(S, x + 1.15, y, ART_Z + 3.5);
  }
  if (near) {
    for (let k = 0; k < 2; k++) W.add(k ? 11.5 : -70, k ? 70 : -11.5, -43.7, -35.2, y + .035, NEON[(s.seed + k) % 4], NEON[(s.seed + k + 1) % 4]);
    if (s.full) for (const x of [-64, -35, 35, 64]) {                                                       // masts at the kerb and bulbs strung to the shops
      S.set(0x17171c, .5, .6); S.tube(x, -35.35, y, y + 6.5, .07, .045, 7, true); solid?.push({ x0: x - .1, x1: x + .1, y0: y, y1: y + 6, z0: -35.45, z1: -35.25 });
      for (const e of [-1, 1]) { const xe = x + e * 6.5; if (Math.abs(xe) < 12 || Math.abs(xe) > 69.9) continue; const L = Math.hypot(6.5, 7.6), m = Math.round(L / .8);
        for (let j = 1; j < m; j++) { const t = j / m; S.set(j % 5 ? 0xffc46a : 0xff7ab8, .5, 0, 4.2); ball(S, [x + e * 6.5 * t, y + 6.4 - 1.5 * Math.sin(t * Math.PI), -35.35 - 7.6 * t], .055, 4); } }
    }
  }
}

export async function create(ctx) {
  const skin = skinMaterial(), board = boardMaterial(ctx.q.name), wash = washMaterial(), built = allStrips();
  // room for the art: the cafes, racks and stalls of those slots go
  const clearing = createClearing(ctx, built.flatMap(([i, s]) => s.art.map(({ x }) => { const c = s.side < 0 ? x : -x, half = Math.abs(x) < 20 ? 6.5 : 6.8; return { mod: 'public', bays: [i], x: [c - half, c + half], y0: s.level * 100 - .05, y1: s.level * 100 + 9, z0: s.side < 0 ? -43.9 : 36.9, z1: s.side < 0 ? -36.9 : 43.9, deck: s.level * 100 + .02 }; })));
  function turn(p, n, from) { for (let k = from; k < p.length; k += 3) { p[k] = -p[k]; p[k + 2] = -p[k + 2]; if (n) { n[k] = -n[k]; n[k + 2] = -n[k + 2]; } } }
  function buildBay(i, lod) {
    const list = stripsOf(i); if (!list.length || lod > 3) return null;
    const S = new Skin(), B = new Boards(), W = new Washes(), solid = [], v = variantOf(i);
    for (const s of list) {
      const a = S.p.length, b = B.p.length, c = W.p.length, d = solid.length; dress(S, B, W, v, s, i, lod, lod ? null : solid);
      if (s.side > 0) { turn(S.p, S.n, a); turn(B.p, B.n, b); turn(W.p, null, c); for (let k = d; k < solid.length; k++) { const q = solid[k]; solid[k] = { ...q, x0: -q.x1, x1: -q.x0, z0: -q.z1, z1: -q.z0 }; } }
    }
    const meshes = []; if (S.i.length) meshes.push({ geometry: S.geometry(), material: skin, cast: false });
    meshes.push({ geometry: B.geometry(), material: board, cast: false }); const w = W.geometry(); if (w) meshes.push({ geometry: w, material: wash, cast: false, receive: false, order: 3 });
    return { meshes, solid };
  }

  // ---- the people who came to be seen here
  const phone = patch(new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: .3 }), 'strip-phone', { vPars: 'varying vec3 vL;', vertex: 'vL = position;', fPars: 'varying vec3 vL;', emissive: 'totalEmissiveRadiance += vec3(.75, .85, 1.) * step(.0045, vL.z) * step(abs(vL.x), .034) * step(abs(vL.y), .07) * .9;' });
  const phones = new THREE.InstancedMesh(new THREE.BoxGeometry(.076, .156, .01), phone, 12); phones.count = 0; phones.frustumCulled = false; phones.raycast = () => {}; ctx.scene.add(phones);
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const open = () => { const h = ctx.env.hour; return h > 9 || h < 1; };
  function guests(stand) {
    const p = ctx.player; phones.count = 0; if (!open()) return; const bay = Math.round(p.X / BAY), here = [];
    for (let i = bay - 1; i <= bay + 1; i++) for (const s of stripsOf(i)) if (Math.abs(p.y - s.level * 100) < 20) for (const a of s.art) { const X = i * BAY + (s.side < 0 ? a.x : -a.x), d = Math.hypot(X - p.X, s.side * 40 - p.z); if (d < 75) here.push([d, i, s, a, X]); }
    here.sort((a, b) => a[0] - b[0]);
    for (const [, i, s, a, X] of here.slice(0, 5)) {
      const t = s.side < 0 ? 1 : -1, y = s.level * 100, id = hash(i, a.x, 31) % 900 + 5000, r0 = s.side < 0 ? 0 : Math.PI;
      const put = (dx, z, yaw, n, pose) => { const Xa = X + t * dx, za = t * z; if (Math.hypot(Xa - p.X, za - p.z) < .7 && Math.abs(p.y - y) < 2) return; const h = stand(Xa, y, za, yaw + r0, id + n * 37, Math.hypot(Xa - p.X, za - p.z) < 3.5 ? 0 : 1, 3 + bay % 5, -1, pose);
        if (h && phones.count < 12) { const own = pose === 'selfie' ? Math.PI : Math.PI; E.set(pose === 'selfie' ? -.12 : .05, yaw + r0 + own, pose === 'film' ? Math.PI / 2 : 0, 'YXZ'); Q.setFromEuler(E); P3.set(ctx.rx(h[0]) + Math.sin(yaw + r0) * .05, h[1] + .07, h[2] + Math.cos(yaw + r0) * .05); M.compose(P3, Q, ONE); phones.setMatrixAt(phones.count++, M); } };
      if (a.what === 'queue') { for (let k = 0; k < 5; k++) put(-3 + k * .95, ART_Z + .85 + .12 * Math.sin(k * 9), Math.PI / 2 + .2 * Math.sin(k * 5), k, k === 3 ? 'selfie' : null); continue; }
      if (a.what === 'hoarding') { put(-2.2, ART_Z + 1.5, .1, 1, 'selfie'); continue; }
      const mid = a.what === 'wings' || a.what === 'ring' ? 0 : .5;
      put(mid, ART_Z + (a.what === 'wings' ? .05 : 1.75), 0, 1, null);                                                          // posing
      put(mid - .25, ART_Z + 4.1, Math.PI + .06, 2, 'film');                                                                     // and being filmed
      put(a.what === 'wings' ? 2.5 : -1.55, ART_Z + 1.9, -.35, 3, 'selfie');                                                     // somebody else, with themselves
    }
    phones.instanceMatrix.needsUpdate = true;
  }
  let hooked = false;
  function update() {
    clearing.update(); const people = ctx.systems.people; if (hooked || !people) return; hooked = true; people.guests?.push(guests);
    people.keepOut?.push((i, x, z, level) => Math.abs(z) > 36.9 && stripsOf(i).some(s => s.level === level && s.side * z > 0 && s.art.some(a => Math.abs(x - (s.side < 0 ? a.x : -a.x)) < SIZE[a.what][0] + 1.4 + (a.what === 'queue' ? 4 : 0))));
  }
  return { name: 'strip', buildBay, update, strips: built.length, cleared: clearing.stats };
}
