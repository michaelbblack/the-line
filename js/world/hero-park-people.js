// Park district, figures that stay where they are and give the terrace its scale: people sitting on the grass
// and on the steps, standing in groups. Nobody is posed in mid-stride: whoever walks is one of the moving crowd
// (systems/people.js). They are not statues either: the vertex shader shifts their weight, lets them breathe and
// turns their heads, each to a rhythm of their own (IDLE below). Posed once from the CC0/MIT cast,
// thinned to about 1800 triangles (about 700 beyond 90 m, and a seamless light one for shadow maps and for bays 140 m away) and folded into one mesh. The moving crowd is systems/people.js.
import * as THREE from 'three';
import { glb } from '../core/assets.js';
import { patch } from '../core/shared.js';
import { OPEN, WINDOW_LIGHT } from './hero-park-mat.js';
import { fold, join } from './hero-park-fold.js';

const CAST = [['Female_Adult_02', 'f', ['sit', 'stand']], ['Male_Adult_08', 'm', ['stand', 'chair', 'lounge']], ['Female_Adult_10', 'f', ['chair', 'stand']], ['Male_Adult_15', 'm', ['stand', 'sit']]];
// aLocal: where a vertex is in its own figure, in a box of SPAN metres: across and forward from the neck, height over the
// soles (or the seat); w is the height of the neck. aWho.w is the way the figure faces. That is all the shader needs.
const SPAN = 2.2;
const IDLE = /* glsl */`{
  vec3 l=vec3(aLocal.x-.5,aLocal.y,aLocal.z-.5)*${SPAN.toFixed(1)}; float neck=aLocal.w*${SPAN.toFixed(1)}, hip=neck-.55, up=smoothstep(hip-.1,hip+.25,l.y), tall=step(1.34,neck);      // standing, or seated (on a step the neck is at 1 to 1.25 m over the feet)
  float p1=aWho.x*6.283+aWho.y*40., p2=aWho.y*6.283+aWho.z*23.;
  // weight goes from one leg to the other (seated: the trunk rocks on the hips), never evenly
  float sw=sin(uTime*(.33+.2*aWho.z)+p1)+.5*sin(uTime*.71+p2), fw=sin(uTime*(.27+.15*aWho.x)+p2*1.7);
  vec3 d=vec3(sw*mix(.022*up*(l.y-hip), .016*smoothstep(.05,hip,l.y)*(1.-.6*smoothstep(hip,neck,l.y)), tall), 0., fw*mix(.018*up*(l.y-hip), .010*l.y, tall));
  // breath: the chest comes forward, shoulders and head rise a little
  float b=sin(uTime*(1.5+.5*aWho.y)+p1*3.);
  d.z+=.007*b*smoothstep(hip+.12,hip+.38,l.y)*(1.-smoothstep(neck-.08,neck+.05,l.y))*smoothstep(-.05,.1,l.z); d.y+=.005*b*smoothstep(hip+.3,neck,l.y);
  // the head looks round now and then, and holds
  float a=.38*clamp(1.6*sin(uTime*(.17+.1*aWho.x)+p1*2.),-1.,1.)*(.5+.5*sin(uTime*.053+p2))*smoothstep(neck-.01,neck+.07,l.y), ca=cos(a), sa=sin(a);
  d.x+=ca*l.x+sa*l.z-l.x; d.z+=ca*l.z-sa*l.x-l.z;
  float yw=aWho.w*6.2832, cy=cos(yw), sy=sin(yw); transformed+=vec3(cy*d.x+sy*d.z, d.y, cy*d.z-sy*d.x); }`;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qr = new THREE.Quaternion();

export async function loadFigures(ctx) {
  const fine = ctx.q.name === 'high' ? .085 : .122;
  const anims = await glb('people/anims.glb'), out = {}, sheet = clothes();
  await Promise.all(CAST.map(async ([file, sex, poses], ci) => {
    const { scene } = await glb(`people/${file}.glb`), skins = [], bones = {}; scene.traverse(o => { if (o.isSkinnedMesh) skins.push(o); if (o.isBone) bones[o.name.replace(/_/g, ' ')] = o; });
    const rest = Object.values(bones).map(b => [b, b.position.clone(), b.quaternion.clone()]), mixer = new THREE.AnimationMixer(scene);
    const turn = (name, axis, a) => { const b = bones['Bip01 ' + name]; if (!b) return; scene.updateMatrixWorld(true); b.getWorldQuaternion(qa); b.parent.getWorldQuaternion(qb); b.quaternion.copy(qb.invert().multiply(qr.setFromAxisAngle(axis, a)).multiply(qa)); };
    const first = skins.map(s => sheet.add(s.material));
    for (const pose of poses) {
      for (const [b, p, q] of rest) { b.position.copy(p); b.quaternion.copy(q); } mixer.stopAllAction();
      const clip = anims.animations.find(c => c.name === `${sex}_${/walk/.test(pose) ? 'walk' : 'idle'}`); mixer.clipAction(clip).play(); mixer.setTime(clip.duration * (pose === 'walk2' ? .62 : /walk/.test(pose) ? .12 : .1 + ci * .2));
      const legs = (th, ca, sp = 0) => { for (const [s, k] of [['L', 1], ['R', -1]]) { turn(s + ' Thigh', X, th + k * .08); turn(s + ' Thigh', Y, k * sp); turn(s + ' Calf', X, ca - k * .1); } };
      if (pose === 'chair') { legs(-1.45, 1.45); turn('Spine', X, .12); for (const s of ['L', 'R']) { turn(s + ' UpperArm', X, -.5); turn(s + ' Forearm', X, -.9); } }
      if (pose === 'sit') { legs(-2.0, 1.55, .25); turn('Spine', X, .15); for (const s of ['L', 'R']) { turn(s + ' UpperArm', X, -.75); turn(s + ' Forearm', X, -.45); } }
      if (pose === 'lounge') { legs(-1.75, .55, .1); turn('Spine', X, -.38); for (const s of ['L', 'R']) turn(s + ' UpperArm', X, .55); }
      scene.updateMatrixWorld(true); const parts = [], v = new THREE.Vector3(); let sole = 1e9;
      skins.forEach((s, k) => { s.skeleton.update(); const src = s.geometry, n = src.attributes.position.count, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { s.getVertexPosition(i, v).applyMatrix4(s.matrixWorld); P.set([v.x, v.y, v.z], i * 3); sole = Math.min(sole, v.y); } parts.push([thin(P, src, fine), thin(P, src, .29), thin(P, src, .2, false)]); });
      const lift = pose === 'sit' || pose === 'lounge' ? sole + .04 : sole, neck = (bones['Bip01 Neck'] || bones['Bip01 Head'])?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(0, lift + 1.45, 0);
      const local = g => { const p = g.attributes.position, n = p.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([(p.getX(i) - neck.x) / SPAN + .5, (p.getY(i) - lift) / SPAN, (p.getZ(i) - neck.z) / SPAN + .5, (neck.y - lift) / SPAN], i * 4); g.setAttribute('aLocal', new THREE.BufferAttribute(a, 4)); };
      const [near, far, low] = [0, 1, 2].map(l => join(parts.map((gs, k) => { const g = gs[l], uv = g.attributes.uv, n = uv.count, q = new Float32Array(n); for (let i = 0; i < n; i++) uv.setXY(i, ...sheet.uv(first[k], uv.getX(i), uv.getY(i))); local(g); g.translate(0, -lift, 0); q.fill(/body/.test(skins[k].material.name) ? 1 : 0); g.setAttribute('aBody', new THREE.BufferAttribute(q, 1)); return { geometry: g }; }))); (out[pose] ??= []).push({ near, far, low });
    }
  }));
  Object.defineProperty(out, 'material', { value: sheet.material() });
  Object.defineProperty(out, 'few', { value: ctx.q.name !== 'high' });      // fewer poses, fewer draws
  return out;
}
/** Vertex clustering. With seams it keeps the breaks in the texture; without, far fewer triangles for the same outline. */
function thin(P, src, c, seams = true) {
  const uv = src.attributes.uv, idx = src.index, map = new Map(), re = new Uint32Array(P.length / 3), sum = [], T = [];
  for (let i = 0; i < re.length; i++) { const f = P[i * 3 + 1] > 1.45 ? .68 : 1, key = `${Math.floor(P[i * 3] / c / f)},${Math.floor(P[i * 3 + 1] / c / f)},${Math.floor(P[i * 3 + 2] / c / f)},${seams ? Math.floor(uv.getX(i) * 12) + ',' + Math.floor(uv.getY(i) * 12) : ''}`; let q = map.get(key); if (q === undefined) { q = sum.length; map.set(key, q); sum.push([0, 0, 0, 0]); T.push(uv.getX(i), uv.getY(i)); } re[i] = q; const s = sum[q]; s[0] += P[i * 3]; s[1] += P[i * 3 + 1]; s[2] += P[i * 3 + 2]; s[3]++; }
  const I = [], N = new Float32Array(sum.length * 3), weld = new Map(); for (let t = 0; t < idx.count; t += 3) { const a = re[idx.getX(t)], b = re[idx.getX(t + 1)], d = re[idx.getX(t + 2)]; if (a !== b && b !== d && a !== d) I.push(a, b, d); }
  const O = new Float32Array(sum.length * 3); sum.forEach((s, i) => O.set([s[0] / s[3], s[1] / s[3], s[2] / s[3]], i * 3));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(O, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals();
  // average normals across seams
  const n = g.attributes.normal; for (let i = 0; i < sum.length; i++) { const key = `${Math.round(O[i * 3] / c)},${Math.round(O[i * 3 + 1] / c)},${Math.round(O[i * 3 + 2] / c)}`; const w = weld.get(key) || [0, 0, 0]; w[0] += n.getX(i); w[1] += n.getY(i); w[2] += n.getZ(i); weld.set(key, w); }
  for (let i = 0; i < sum.length; i++) { const w = weld.get(`${Math.round(O[i * 3] / c)},${Math.round(O[i * 3 + 1] / c)},${Math.round(O[i * 3 + 2] / c)}`), l = Math.hypot(...w) || 1; N.set(w.map(q => q / l), i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
/** All clothes and faces on one sheet, so a crowd is one draw. */
function clothes() {
  const C = 512, cv = document.createElement('canvas'); cv.width = cv.height = 2048; const g = cv.getContext('2d'); let n = 0;
  return {
    add(m) { const i = n++, x = i % 4 * C, y = (i >> 2) * C; g.fillStyle = m.map ? '#777' : '#' + m.color.getHexString(); if (!(m.alphaMode === 'MASK' || m.alphaTest)) g.fillRect(x, y, C, C); if (m.map?.image) g.drawImage(m.map.image, x, y, C, C); return i; },
    uv: (i, u, v) => { const w = t => t < 0 || t > 1 ? t - Math.floor(t) : t; return [(i % 4 + .004 + .992 * w(u)) / 4, ((i >> 2) + .004 + .992 * w(v)) / 4]; },
    material() { const map = new THREE.CanvasTexture(cv); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      return patch(new THREE.MeshStandardMaterial({ map, roughness: .88, alphaTest: .35 }), 'park-figure', { vPars: 'attribute vec4 aWho, aLocal; attribute float aBody; uniform float uTime; varying vec4 vWho;', vertex: 'vWho=vec4(aWho.xyz,aBody);' + IDLE, fPars: OPEN + 'varying vec4 vWho;', color: `if(vWho.w>.5){ // the same few people dressed differently: cloth takes one of nine quiet dyes and keeps its folds
  vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.6,.1)), sk=smoothstep(1.35,1.75,c.r/max(c.b,.004))*smoothstep(1.10,1.28,c.r/max(c.g,.004))*smoothstep(.012,.03,l)*(1.-smoothstep(2.6,3.4,c.r/max(c.b,.004))); float k=vWho.x*9.;
  vec3 d=k<1.?vec3(.37,.35,.31):k<2.?vec3(.40,.33,.25):k<3.?vec3(.27,.13,.085):k<4.?vec3(.10,.14,.21):k<5.?vec3(.17,.19,.12):k<6.?vec3(.33,.27,.19):k<7.?vec3(.19,.24,.24):k<8.?vec3(.30,.27,.25):vec3(.10,.105,.12);
  float low=step(.5,fract(vWho.y*7.)); vec3 cl=d*(.42+1.1*smoothstep(0.,.32,l))*(.80+.4*vWho.z); c=mix(cl,c,sk*.9); diffuseColor.rgb=max(c,vec3(.040,.038,.038)); } else diffuseColor.rgb=max(diffuseColor.rgb,vec3(.035,.030,.026));`, emissive: WINDOW_LIGHT }); } };
}
export class Crowd {
  constructor(figures) { this.f = figures; this.m = new Map(); this.k = 0; }
  add(pose, x, y, z, yaw, who) { if (!this.f || this.skip?.(x, z, y)) return; if (/walk/.test(pose)) pose = 'stand'; /* nobody is frozen in a stride */ if (this.few && pose === 'lounge') pose = 'sit'; const set = this.f[pose]; this.k++; const i = ((who ?? 0) + this.k * 7 + (this.pick ?? 0)) % set.length, key = pose + i; let e = this.m.get(key); if (!e) this.m.set(key, e = { set: set[i], m: [], who: [] }); const c = Math.cos(yaw), s = Math.sin(yaw), h = .92 + .12 * ((this.k * .37) % 1), q = n => { const v = Math.sin((this.k + (this.pick ?? 0) * 31) * n) * 43758.5453; return (v - Math.floor(v)) * 255 | 0; }; e.who.push([q(12.9), q(78.2), q(37.7), Math.round((yaw / 6.2832 % 1 + 1) % 1 * 255)]); e.m.push(c * h, 0, -s * h, 0, 0, h, 0, 0, s * h, 0, c * h, 0, x, y, z, 1); }
  mesh(lod = 0) { if (!this.m.size) return null; const geometry = fold([...this.m.values()].map(({ set, m, who }) => ({ near: lod ? set.low : set.near, far: lod ? set.low : set.far, low: lod ? undefined : set.low, matrices: m, cast: lod ? 0 : 1, tag: n => who[n] })), [['uv', 2, 'unorm16'], ['aBody', 1, 'unorm8'], ['aLocal', 4, 'unorm8']]); return { geometry, material: this.f.material, cast: !lod, receive: true, order: 0 }; }
}
export { Z };
