// Travellers: Rocketbox figures posed once at load (standing, seated), merged and
// thinned, then instanced on the platforms and in the seats with the railway's own light.
import * as THREE from 'three';
import { glb } from '../core/assets.js';
import { rng } from '../core/rng.js';
import { mat } from './rail-materials.js';
import { dressOf, castIndex, wardrobe } from './people-rig.js';
import { wearUniforms } from './wardrobe.js';

const CAST = [['Female_Adult_02', 'f'], ['Female_Adult_10', 'f'], ['Female_Adult_11', 'f'], ['Male_Adult_08', 'm'], ['Male_Adult_15', 'm'], ['Male_Adult_19', 'm'],
  ['Business_Male_05', 'm'], ['Business_Female_01', 'f'], ['Female_Adult_09', 'f'], ['Male_Adult_04', 'm']];
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qr = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
function turn(root, bones, name, axis, angle) {
  const b = bones.find(x => x.name === name || x.name === name.replace(/ /g, '_')); if (!b) return;
  root.updateMatrixWorld(true); b.getWorldQuaternion(qa); b.parent.getWorldQuaternion(qb);
  b.quaternion.copy(qb.invert().multiply(qr.setFromAxisAngle(axis, angle)).multiply(qa));
}
function sit(root, bones) {
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    turn(root, bones, `Bip01 ${s} Thigh`, X, -1.50); turn(root, bones, `Bip01 ${s} Calf`, X, 1.42);
    turn(root, bones, `Bip01 ${s} UpperArm`, X, -.42); turn(root, bones, `Bip01 ${s} Forearm`, X, -.95); turn(root, bones, `Bip01 ${s} Forearm`, Y, -.35 * k);
  }
  turn(root, bones, 'Bip01 Spine', X, -.08); turn(root, bones, 'Bip01 Neck', X, .10);
}
/** Freeze the posed meshes into one geometry, clustering vertices into cells of `cell` metres. */
function freeze(meshes, d, cell, bins = 12) {
  let at = 0; const cloth = [], fab = [], rest = [], pos = [], nor = [], uv = [], idx = [], v = new THREE.Vector3(), n = new THREE.Vector3(), w = new THREE.Vector3();
  meshes.forEach((m, q) => {
    const a = m.geometry.attributes, map = new Map(), re = new Uint32Array(a.position.count), wrap = x => x < 0 || x > 1 ? x - Math.floor(x) : x;
    for (let i = 0; i < re.length; i++) {
      v.fromBufferAttribute(a.position, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld);
      n.fromBufferAttribute(a.position, i).addScaledVector(w.fromBufferAttribute(a.normal, i), .01 / Math.max(1e-4, m.matrixWorld.getMaxScaleOnAxis())); m.applyBoneTransform(i, n); n.applyMatrix4(m.matrixWorld).sub(v).normalize();
      const U = wrap(a.uv.getX(i)), V = wrap(a.uv.getY(i)), head = v.y > 1.5 ? .55 : 1, c = cell * head;
      const key = `${Math.floor(v.x / c)},${Math.floor(v.y / c)},${Math.floor(v.z / c)},${Math.floor(U * bins)},${Math.floor(V * bins)},${n.z > 0 ? 1 : 0}`;
      let k = map.get(key); if (k === undefined) { k = pos.length / 3; map.set(key, k); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push((U * .996 + .002 + (q % 2)) / 2, (V * .996 + .002 + (q >> 1)) / 2); const o = at + i; cloth.push(d.cloth[o]); rest.push(-d.nor[o * 3 + 1]); fab.push(d.fab[o * 4], d.fab[o * 4 + 1], d.fab[o * 4 + 2], d.fab[o * 4 + 3]); }
      re[i] = k;
    }
    const src = m.geometry.index; for (let i = 0; i < src.count; i += 3) { const a = re[src.getX(i)], b = re[src.getX(i + 1)], c = re[src.getX(i + 2)]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  });
  let low = 1e9; for (let i = 1; i < pos.length; i += 3) low = Math.min(low, pos[i]); for (let i = 1; i < pos.length; i += 3) pos[i] -= low;
  const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
  A('position', pos, 3); A('normal', nor, 3); A('uv', uv, 2); A('color', new Float32Array(pos.length).fill(1), 3); A('aCloth', cloth, 1); A('aRestN', rest, 1); A('aFab', fab, 4); g.setIndex(idx); return g;
}
export async function loadPeople() {
  const [wear, anims, ...files] = await Promise.all([wardrobe(), glb('people/anims.glb'), ...CAST.map(c => glb(`people/${c[0]}.glb`))]);
  return CAST.map(([name, sex], i) => {
    const scene = files[i].scene, meshes = []; scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
    scene.updateMatrixWorld(true); const d = dressOf(name, meshes), ci = castIndex(name), bones = meshes[0].skeleton.bones, mixer = new THREE.AnimationMixer(scene), clip = anims.animations.find(c => c.name === `${sex}_idle`); mixer.clipAction(clip).play();
    const pose = (t, f) => { mixer.setTime(clip.duration * t); f?.(scene, bones); scene.updateMatrixWorld(true); for (const m of meshes) m.skeleton.update(); return { fine: freeze(meshes, d, .038), plain: freeze(meshes, d, .11, 8), far: freeze(meshes, d, .2, 4), tiny: freeze(meshes, d, .34, 2) }; };
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); meshes.forEach((m, k) => { const im = m.material.map?.image; if (im) g.drawImage(im, (k % 2) * 512, (k >> 1) * 512, 512, 512); });
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const out = { name, map: t, fits: wear.of[ci].all, wearing: wearUniforms(wear, ci, name, d.marks), stand: pose((i * .37) % 1), sit: pose(.2, sit) };
    for (const m of meshes) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } return out;
  });
}
const LEVEL_EVERY = 10;      // frames between refills when only the share of filled places has crept
const REACH = [11, 30, 55], CAPS = [18, 60, 200];      // metres: full figures, thinned ones, a coarse stand-in, then a few dozen triangles; and the most of each
/**
 * spots: [{ x, y, z, yaw, sit, rank, group }]; yaw 0 faces +x, 90 degrees faces +z. Returns a Group of instanced figures.
 * A spot is filled while its rank (0..1, default 0) is below the level of its group: group.level(g, v) sets one.
 * group.focus(x, z, clear), in the group's own axes, gives the figures around the traveller their full detail and
 * leaves out anyone standing within `clear` metres of them. opt: { reach, caps, beyond (metres: nobody drawn past it), step }.
 */
export function crowd(people, spots, zone, seed, copies = null, opt = {}) {
  const g = new THREE.Group(), r = rng(seed, 5), m = new THREE.Matrix4(), q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), lists = new Map(), sets = [];
  const reach = opt.reach || REACH, caps = opt.caps || CAPS, beyond = opt.beyond || 1e9, step = opt.step || 2, levels = new Float32Array(8).fill(1);
  // neighbours in the list stand side by side, so no two in a row are the same person
  const dress = rng(seed, 71); let prev = -1; spots.forEach(s => { let k = r.int(0, people.length - 1); if (k === prev) k = (k + 1 + r.int(0, people.length - 2)) % people.length; prev = k; const key = k + (s.sit ? 's' : 't'); (lists.get(key) || lists.set(key, []).get(key)).push(s); });
  let total = 0;
  for (const [key, list] of lists) {
    const who = people[parseInt(key)], n = copies ? copies.length : 1, sit = key.endsWith('s'), pose = sit ? who.sit : who.stand, all = [], make = src => { const geo = new THREE.BufferGeometry(); for (const k in src.attributes) geo.setAttribute(k, src.attributes[k]); geo.setIndex(src.index); const o = new THREE.InstancedMesh(geo, mat('person', zone, who.map, { wear: who.wearing }), list.length * n); o.geometry.setAttribute('iFit', new THREE.InstancedBufferAttribute(new Float32Array(list.length * n), 1)); o.geometry.attributes.iFit.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.raycast = () => {}; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(o); return o; };
    for (const c of copies || [null]) for (const s of list) { const k = r.range(.95, 1.05); m.compose(P.set(s.x, s.y || 0, s.z), q.setFromAxisAngle(Y, Math.PI / 2 - (s.yaw || 0)), S.set(k, k, k)); if (c) m.premultiply(c); all.push({ e: Float32Array.from(m.elements), fit: dress.pick(who.fits), rank: s.rank || 0, group: s.group || 0, sit, face: s.face ?? -1, spot: s }); }
    total += all.length; sets.push({ all, lod: [make(pose.fine), make(pose.plain), make(pose.far), make(pose.tiny)], n: [0, 0, 0, 0] });
  }
  const sorted = new Float32Array(total), lim = [0, 0, 0]; let muted = null, kept = null;
  const shown = t => t.rank < levels[t.group] && t.spot !== kept && !(t.face >= 0 && muted?.has(t.face));
  /** Leave out the queues whose face is in this set (rail-flow.js draws those, moving). */
  g.mute = s => { muted = s; urgent = true; };
  /** Keep one spot empty (the visitor's seat), or null. */
  g.keep = s => { kept = s; urgent = true; };
  g.filled = s => s !== kept && (s.rank || 0) < levels[s.group || 0];
  // dirty: a level changed a little (a queue growing, a train boarding), which is shown within a few frames; urgent: it jumped
  let fx = 1e9, fz = 1e9, fc = 0, dirty = true, urgent = true, idle = 0;
  g.level = (group, v) => { v = Math.round(Math.min(1, Math.max(0, v)) * 128) / 128; const d = Math.abs(levels[group] - v); if (d) { levels[group] = v; dirty = true; if (d > .04) urgent = true; } };
  g.focus = (x, z, clear = 0) => {
    const moved = clear !== fc || Math.abs(x - fx) + Math.abs(z - fz) >= (clear ? .3 : step); idle++;
    if (!moved && !urgent && (!dirty || idle < LEVEL_EVERY)) return; fx = x; fz = z; fc = clear; dirty = urgent = false; idle = 0;
    // the nearest few get the detail: find the distances at which each allowance runs out (the unused tail sorts to the end)
    let n = 0; for (const s of sets) for (const t of s.all) if (shown(t)) sorted[n++] = Math.hypot(t.e[12] - x, t.e[14] - z);
    const near = sorted; near.fill(Infinity, n); near.sort(); let c = 0; for (let k = 0; k < 3; k++) { c += caps[k]; lim[k] = Math.min(reach[k], c < n ? near[c] : 1e9); }
    for (const s of sets) {
      s.n.fill(0);
      for (const t of s.all) { if (!shown(t)) continue; const d = Math.hypot(t.e[12] - x, t.e[14] - z); if (d > beyond || (d < clear && !t.sit)) continue;
        const k = d < lim[0] ? 0 : d < lim[1] ? 1 : d < lim[2] ? 2 : 3; s.lod[k].geometry.attributes.iFit.array[s.n[k]] = t.fit; s.lod[k].instanceMatrix.array.set(t.e, 16 * s.n[k]++); }
      for (let k = 0; k < 4; k++) { const o = s.lod[k]; o.count = s.n[k]; o.visible = s.n[k] > 0; o.instanceMatrix.needsUpdate = o.geometry.attributes.iFit.needsUpdate = true; }
    }
  };
  g.count = () => { let n = 0; for (const s of sets) for (const k of s.n) n += k; return n; };
  g.focus(0, 0); return g;
}
