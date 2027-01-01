// Open-air schools, the people: four children and two adults (Microsoft Rocketbox, MIT), each thinned
// to about a thousand triangles when the asset was made. They are posed once at load, on the
// processor, and a class is then one static mesh that shares one picture sheet with its flowers and
// its sign. What moves is done in the vertex shader: the trunk rocks, the chest breathes, the head
// looks round now and then, the flowers nod.
import * as THREE from 'three';
import { glb } from '../core/assets.js';
import { patch } from '../core/shared.js';

// [file, clips to take the stance from, poses]
const CAST = [
  ['Female_Child_01', 'f', ['sit', 'hand', 'keen', 'stand', 'walk', 'walk2', 'rail']],
  ['Female_Child_02', 'f', ['sit', 'hand', 'keen', 'stand', 'walk', 'walk2', 'rail']],
  ['Male_Child_01', 'm', ['sit', 'hand', 'keen', 'stand', 'walk', 'walk2', 'rail']],
  ['Male_Child_02', 'm', ['sit', 'hand', 'keen', 'stand', 'walk', 'walk2', 'rail']],
  ['Female_Adult_10', 'f', ['teach']],
  ['Male_Adult_15', 'm', ['point']],
];
export const CHILDREN = 4, TEACHER = 4, ADULT = 5;
const COLS = 4, ROWS = 2, TILE = 512;                    // sheet: one tile per figure, then flowers and the sign
export const FLOWER_TILE = [2, 1], SIGN_TILE = [3, 1];

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qr = new THREE.Quaternion();

/* ---------- motion ---------- */
// aPiv: the point on the ground under the neck, and the neck's height above it. aWho: two random numbers, the way the
// figure faces (turns), and what it is: 0 still, 1 standing, 2 seated, 3 a plant.
const VPARS = /* glsl */`attribute vec4 aPiv, aWho; uniform float uTime, uSchoolDay; varying float vPlant;`;
const IDLE = /* glsl */`{
  vec3 w=transformed-aPiv.xyz; float yw=aWho.z*6.2832, cy=cos(yw), sy=sin(yw);
  vec3 l=vec3(cy*w.x-sy*w.z, w.y, sy*w.x+cy*w.z);                         // in the figure's own frame: z is forward
  float fig=step(.5,aWho.w)*step(aWho.w,2.5), seated=step(1.5,aWho.w), plant=step(2.5,aWho.w); vPlant=plant;
  float neck=aPiv.w, hip=mix(neck*.62, neck-.40, seated), up=smoothstep(hip-.1,hip+.25,l.y);
  float p1=aWho.x*6.283+aWho.y*40., p2=aWho.y*6.283+aWho.x*23.;
  // standing: the weight goes from one leg to the other. seated: the trunk rocks on the hips, as children do
  float sw=sin(uTime*(.33+.2*aWho.y)+p1)+.5*sin(uTime*.71+p2), fw=sin(uTime*(.27+.15*aWho.x)+p2*1.7);
  vec3 d=vec3(sw*mix(.014*smoothstep(.05,hip,l.y)*(1.-.6*smoothstep(hip,neck,l.y)), .030*up*(l.y-hip), seated), 0., fw*mix(.009*l.y, .024*up*(l.y-hip), seated));
  float b=sin(uTime*(1.7+.5*aWho.y)+p1*3.);                               // breath
  d.z+=.006*b*smoothstep(hip+.1,hip+.3,l.y)*(1.-smoothstep(neck-.08,neck+.05,l.y))*smoothstep(-.05,.1,l.z); d.y+=.004*b*smoothstep(hip+.25,neck,l.y);
  // the head looks round now and then, and holds
  float a=.42*clamp(1.6*sin(uTime*(.21+.12*aWho.x)+p1*2.),-1.,1.)*(.5+.5*sin(uTime*.06+p2))*smoothstep(neck-.01,neck+.06,l.y), ca=cos(a), sa=sin(a);
  d.x+=ca*l.x+sa*l.z-l.x; d.z+=ca*l.z-sa*l.x-l.z; d*=fig;
  transformed+=vec3(cy*d.x+sy*d.z, d.y, cy*d.z-sy*d.x);
  float g=sin(uTime*1.1+p1+w.x*2.)+.6*sin(uTime*2.3+p2);                   // plants nod in the air
  transformed.xz+=plant*l.y*vec2(.045*g, .03*sin(uTime*.9+p2*2.));
  transformed=mix(aPiv.xyz, transformed, max(1.-fig, uSchoolDay)); }`;                // out of hours every figure folds away to a point

/* ---------- the picture sheet ---------- */
function picture(url) { return new Promise((res, rej) => new THREE.ImageLoader().load(url, res, undefined, () => rej(new Error('picture ' + url)))); }
/** Four flowering shrubs in the tile's quarters: the leaf scan the planted beds use, with flower heads dotted over it. */
function flowers(g, x0, y0, leaf) {
  const kinds = [['#f6f3ea', '#e8c65a'], ['#d04a8e', '#f2d9e6'], ['#eba63a', '#8a4a1c'], ['#9a86d8', '#f1e9a8']], c = TILE / 2;
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  kinds.forEach(([petal, eye], k) => {
    const ox = x0 + (k % 2) * c, oy = y0 + (k >> 1) * c;
    g.save(); g.beginPath(); g.rect(ox, oy, c, c); g.clip();
    g.drawImage(leaf, ox + 6, oy + 26, c - 12, c - 12);
    for (let i = 0; i < 46; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * c * .36, x = ox + c / 2 + Math.cos(a) * d, y = oy + c * .5 + Math.sin(a) * d * .8 - 8, q = 4.2 + rnd() * 3.4;
      g.fillStyle = petal; for (let p = 0; p < 5; p++) { const t = p / 5 * 6.283 + a; g.beginPath(); g.ellipse(x + Math.cos(t) * q * .62, y + Math.sin(t) * q * .62, q * .62, q * .4, t, 0, 6.283); g.fill(); }
      g.fillStyle = eye; g.beginPath(); g.arc(x, y, q * .3, 0, 6.283); g.fill();
    }
    g.restore();
  });
}
function sign(g, x0, y0) {
  g.fillStyle = '#2c3a3b'; g.fillRect(x0, y0, TILE, TILE);
  g.fillStyle = '#e9e2d2'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '300 150px Zain, "Noto Sans Arabic", sans-serif'; g.direction = 'rtl'; g.fillText('مدرسة', x0 + TILE / 2, y0 + 150);
  g.direction = 'ltr'; g.font = '300 58px Zain, sans-serif'; g.fillText('Open-air class', x0 + TILE / 2, y0 + 322);
  g.fillStyle = '#58a4a4'; g.fillRect(x0 + 96, y0 + 386, TILE - 192, 6);
  g.fillStyle = '#b9b1a0'; g.font = '300 38px Zain, sans-serif'; g.fillText('Please walk round the lawn', x0 + TILE / 2, y0 + 446);
}

/* ---------- posing ---------- */
const m4 = new THREE.Matrix4(), blend = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3();
/** One skinned mesh as it stands now: positions and normals in the model's space. */
function frozen(s, P, N, at) {
  s.skeleton.update(); const bm = s.skeleton.boneMatrices, g = s.geometry, a = g.attributes, e = blend.elements, count = a.position.count;
  for (let i = 0; i < count; i++) {
    e.fill(0);
    for (let j = 0; j < 4; j++) { const w = a.skinWeight.getComponent(i, j); if (!w) continue; const b = a.skinIndex.getComponent(i, j) * 16; for (let k = 0; k < 16; k++) e[k] += w * bm[b + k]; }
    m4.copy(s.matrixWorld).multiply(s.bindMatrixInverse).multiply(blend).multiply(s.bindMatrix);
    v.fromBufferAttribute(a.position, i).applyMatrix4(m4); n.fromBufferAttribute(a.normal, i).transformDirection(m4);
    const o = (at + i) * 3; P[o] = v.x; P[o + 1] = v.y; P[o + 2] = v.z; N[o] = n.x; N[o + 1] = n.y; N[o + 2] = n.z;
  }
  return count;
}

/**
 * Loads the cast and poses it. Returns { poses, material, inSession: { value: 0 | 1 }, tile(col,row) -> uv rectangle }.
 * poses[who][pose] = { P, N, T, I, neck: [x, y, z], seat, tall }: feet on y = 0, facing +z, seat = height of a seat under it.
 */
export async function loadClass() {
  const here = new URL('../../assets/', import.meta.url).href;
  const [anims, leaf, ...files] = await Promise.all([glb('people/anims.glb'), picture(here + 'foliage/shrub_card_rgba.webp'), ...CAST.map(c => glb(`people/school/${c[0]}.glb`))]);
  try { await Promise.race([document.fonts.load('300 58px Zain'), new Promise(r => setTimeout(r, 1500))]); } catch { /* the sign falls back to a plain face */ }
  const canvas = document.createElement('canvas'); canvas.width = COLS * TILE; canvas.height = ROWS * TILE;
  const g = canvas.getContext('2d'), poses = [];
  CAST.forEach(([, sex, list], ci) => {
    const scene = files[ci].scene, skins = [], bones = {}; scene.updateMatrixWorld(true);
    scene.traverse(o => { if (o.isSkinnedMesh) skins.push(o); if (o.isBone) bones[o.name.replace(/_/g, ' ')] = o; });
    const tx = ci % COLS, ty = Math.floor(ci / COLS), img = skins[0].material.map?.image; if (img) g.drawImage(img, tx * TILE, ty * TILE, TILE, TILE);
    const rest = Object.values(bones).map(b => [b, b.position.clone(), b.quaternion.clone()]), mixer = new THREE.AnimationMixer(scene);
    const turn = (name, axis, a) => { const b = bones['Bip01 ' + name]; if (!b) return; scene.updateMatrixWorld(true); b.getWorldQuaternion(qa); b.parent.getWorldQuaternion(qb); b.quaternion.copy(qb.invert().multiply(qr.setFromAxisAngle(axis, a)).multiply(qa)); };
    const legs = (th, ca, sp = 0) => { for (const [s, k] of [['L', 1], ['R', -1]]) { turn(s + ' Thigh', X, th + k * .05); turn(s + ' Thigh', Y, k * sp); turn(s + ' Calf', X, ca - k * .06); } };
    const arms = (up, fore, side = 'LR') => { for (const s of side) { turn(s + ' UpperArm', X, up); turn(s + ' Forearm', X, fore); } };
    let nv = 0, ni = 0; for (const s of skins) { nv += s.geometry.attributes.position.count; ni += s.geometry.index.count; }
    const T = new Float32Array(nv * 2), I = new Uint32Array(ni); let at = 0, ai = 0;
    for (const s of skins) { const uv = s.geometry.attributes.uv, ix = s.geometry.index, c = uv.count;
      for (let i = 0; i < c; i++) { T[(at + i) * 2] = (tx + uv.getX(i)) / COLS; T[(at + i) * 2 + 1] = (ty + uv.getY(i)) / ROWS; }
      for (let i = 0; i < ix.count; i++) I[ai + i] = ix.getX(i) + at; at += c; ai += ix.count; }
    const out = {};
    list.forEach((pose, pi) => {
      for (const [b, p, q] of rest) { b.position.copy(p); b.quaternion.copy(q); } mixer.stopAllAction();
      const walk = /walk/.test(pose), clip = anims.animations.find(c => c.name === `${sex}_${walk ? 'walk' : 'idle'}`);
      mixer.clipAction(clip).play(); mixer.setTime(clip.duration * (pose === 'walk2' ? .62 : walk ? .12 : .08 + ci * .17 + pi * .05));
      if (pose === 'sit') { legs(-1.5, 1.5, .1); turn('Spine', X, .1); arms(-.45, -.75); }
      if (pose === 'keen') { legs(-1.55, 1.4, .16); turn('Spine', X, .3); turn('Spine1', X, .14); turn('Neck', X, -.3); arms(-.85, -.95); }
      if (pose === 'hand') { legs(-1.5, 1.5, .08); turn('Spine', X, .04); arms(-.45, -.75, 'L'); turn('R UpperArm', X, -2.75); turn('R UpperArm', Z, -.12); turn('R Forearm', X, -.18); }
      if (pose === 'rail') { turn('Spine', X, .16); turn('Neck', X, -.12); arms(-1.18, -.28); }
      if (pose === 'teach') { turn('L UpperArm', X, -.55); turn('L Forearm', X, -1.25); turn('R UpperArm', X, -.95); turn('R UpperArm', Y, -.3); turn('R Forearm', X, -.7); turn('Head', X, .1); turn('Head', Y, .32); }
      if (pose === 'point') { turn('R UpperArm', X, -1.32); turn('R UpperArm', Y, .2); turn('R Forearm', X, -.12); turn('L UpperArm', X, -.2); turn('Head', Y, -.25); }
      scene.updateMatrixWorld(true);
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3); let o = 0; for (const s of skins) o += frozen(s, P, N, o);
      let sole = 1e9, top = -1e9; for (let i = 1; i < P.length; i += 3) { if (P[i] < sole) sole = P[i]; if (P[i] > top) top = P[i]; }
      const neck = (bones['Bip01 Neck'] || bones['Bip01 Head']).getWorldPosition(new THREE.Vector3()), hips = (bones['Bip01 Pelvis'] || bones['Bip01']).getWorldPosition(new THREE.Vector3());
      // the figure stands over its own neck, so that the turning head stays on its shoulders
      for (let i = 0; i < P.length; i += 3) { P[i] -= neck.x; P[i + 1] -= sole; P[i + 2] -= neck.z; }
      out[pose] = { P, N, T, I, neck: neck.y - sole, seat: hips.y - sole - .1, hipsBack: neck.z - hips.z, tall: top - sole };
    });
    poses.push(out);
    for (const s of skins) { s.geometry.dispose(); s.material.map?.dispose(); s.material.dispose(); }
  });
  flowers(g, FLOWER_TILE[0] * TILE, FLOWER_TILE[1] * TILE, leaf); sign(g, SIGN_TILE[0] * TILE, SIGN_TILE[1] * TILE);
  const inSession = { value: 1 }, map = new THREE.CanvasTexture(canvas); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const material = patch(new THREE.MeshStandardMaterial({ map, roughness: .84, metalness: 0, alphaTest: .45, side: THREE.DoubleSide }), 'school-soft', { uniforms: { uSchoolDay: inSession }, vPars: VPARS, vertex: IDLE, fPars: 'varying float vPlant;',
    normal: 'normal=mix(normal,normalize(vNormal),step(.5,vPlant));' });   // leaves are lit the same from both sides
  return { poses, material, inSession, tile: (c, r) => [c / COLS, r / ROWS, 1 / COLS, 1 / ROWS] };
}

/** Collects figures, cards and panels for one class into a single geometry. */
export class Soft {
  constructor() { this.P = []; this.N = []; this.T = []; this.V = []; this.W = []; this.I = []; this.n = 0; }
  /** A posed figure standing at (x, y, z), turned by yaw, scaled by size. kind: 1 standing, 2 seated. */
  figure(f, x, y, z, yaw, size, kind, r1, r2) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), c = f.P.length / 3, { P, N, T, V, W, I } = this, k0 = this.n, turns = ((yaw / 6.2832) % 1 + 1) % 1;
    for (let i = 0; i < c; i++) { const px = f.P[i * 3] * size, py = f.P[i * 3 + 1] * size, pz = f.P[i * 3 + 2] * size, nx = f.N[i * 3], nz = f.N[i * 3 + 2];
      P.push(px * cs + pz * sn + x, py + y, -px * sn + pz * cs + z); N.push(nx * cs + nz * sn, f.N[i * 3 + 1], -nx * sn + nz * cs); T.push(f.T[i * 2], f.T[i * 2 + 1]);
      V.push(x, y, z, f.neck * size); W.push(r1, r2, turns, kind); }
    for (let i = 0; i < f.I.length; i++) I.push(f.I[i] + k0); this.n += c;
  }
  /** A flat picture: four corners from the bottom left as its reader sees it, then bottom right, top right, top left; uv rectangle [u, v, w, h] (v from the top). */
  panel(p, uv, normal, kind = 0, base = p[0], r1 = 0, r2 = 0) {
    const k = this.n, c = [[0, 1], [1, 1], [1, 0], [0, 0]];
    for (let i = 0; i < 4; i++) { this.P.push(...p[i]); this.N.push(...normal); this.T.push(uv[0] + c[i][0] * uv[2], uv[1] + c[i][1] * uv[3]); this.V.push(base[0], base[1], base[2], 1); this.W.push(r1, r2, 0, kind); }
    this.I.push(k, k + 1, k + 2, k, k + 2, k + 3); this.n += 4;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), A = (name, a, s) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
    A('position', this.P, 3); A('normal', this.N, 3); A('uv', this.T, 2); A('aPiv', this.V, 4); A('aWho', this.W, 4); g.setIndex(this.I); return g;
  }
}
