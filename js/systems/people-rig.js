// Crowd characters prepared for instancing. At load every rigged figure is merged
// into one geometry with one texture atlas, its clips are baked to a shared
// bone-matrix texture, two thinned copies are made for the middle distances (the
// coarser one also casts every shadow), and an 8-angle sprite atlas is rendered
// for the far field.
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { glb } from '../core/assets.js';
import { KEFFIYEH, HEADSCARF, CLASSES, loadWardrobe, wearUniforms, fabric, WEAR_VP, WEAR_V, WEAR_FP, GREY } from './wardrobe.js';

// [file, sex, share of the crowd, length of step (1 = as captured)]; what they wear is in wardrobe-data.js
const CAST = [
  ['Female_Adult_02', 'f', 1.2], ['Female_Adult_06', 'f', 1.5], ['Female_Adult_10', 'f', .9, .62],   // abaya: short steps
  ['Female_Adult_11', 'f', 1.1], ['Male_Adult_02', 'm', 1.3], ['Male_Adult_08', 'm', 1.4], ['Male_Adult_12', 'm', .9], ['Male_Adult_15', 'm', 1], ['Male_Adult_19', 'm', 1],
  ['Business_Male_02', 'm', .9], ['Business_Male_05', 'm', .9], ['Male_Adult_03', 'm', .9], ['Male_Adult_04', 'm', 1.1], ['Male_Adult_21', 'm', 1.1],
  ['Business_Female_01', 'f', .8], ['Business_Female_03', 'f', .6, .8], ['Female_Adult_09', 'f', .9], ['Female_Adult_15', 'f', .9],
  ['Thobe_Male_01', 'm', .9], ['Thobe_Male_02', 'm', 1], ['Thobe_Male_03', 'm', .9], ['Thobe_Male_04', 'm', 1], ['Street_Male_01', 'm', .8], ['Street_Male_02', 'm', .8], ['Street_Male_03', 'm', .6],
  ['Scarf_Female_01', 'f', 1.1], ['Scarf_Female_02', 'f', .9, .62], ['Scarf_Female_03', 'f', .9, .62], ['Scarf_Female_04', 'f', .9], ['Street_Female_01', 'f', .7],      // faces of their own on the bodies above (BODY in wardrobe-data.js)
  ['Nomad_Male_01', 'm', .45], ['Nomad_Male_02', 'm', .45], ['Nomad_Male_03', 'm', .45], ['Nomad_Female_01', 'f', .45], ['Nomad_Female_02', 'f', .45], ['Nomad_Female_03', 'f', .45],      // from abroad: most of them in the quarters of world/nomad-plan.js
  // at their work only (TRADES in wardrobe-data.js): never among the passers-by, so their share is none
  ['Medical_Female_02', 'f', 0], ['Medical_Male_01', 'm', 0], ['Medical_Male_03', 'm', 0], ['Chef_Female_01', 'f', 0, .8], ['Police_01', 'm', 0], ['Police_02', 'm', 0], ['Guard_Male_01', 'm', 0], ['Guard_Female_01', 'f', 0], ['Construction_Male_03', 'm', 0], ['Construction_Male_08', 'm', 0], ['Construction_Male_07', 'm', 0],
];
/** How many of the cast, from the front, are met in the street. */
export const CROWD = CAST.filter(c => c[2]).length;
export const WALK_FRAMES = 32, IDLE_FRAMES = 64;
export const PHONE_FRAMES = 16;
const ROWS = WALK_FRAMES + IDLE_FRAMES + 2 + 2 * PHONE_FRAMES + 1;               // + leaning and sitting poses, and two ways to hold up a telephone
export const CLIP = { walk: 0, idle: WALK_FRAMES, lean: WALK_FRAMES + IDLE_FRAMES, sit: WALK_FRAMES + IDLE_FRAMES + 1, selfie: WALK_FRAMES + IDLE_FRAMES + 2, film: WALK_FRAMES + IDLE_FRAMES + 2 + PHONE_FRAMES, type: WALK_FRAMES + IDLE_FRAMES + 2 + 2 * PHONE_FRAMES };
export const STRIDE = { m: 1.187, f: 1.412 };             // metres per walk cycle
export const IDLE_TIME = { m: 2.708, f: 2.667 };
const BONES = 80, TEXW = BONES * 3;

const SKIN_PARS = /* glsl */`
attribute vec4 aBone, aWeight; attribute float aCloth;
attribute vec4 iAnim;    // frame row A, frame row B, blend, fade
uniform highp sampler2D tBones;
varying float vFade;
vec4 lnR0, lnR1, lnR2;
void lnAdd(float bone, float w, float row){
  if(w<=0.) return; ivec2 p=ivec2(int(bone)*3, int(row));
  lnR0+=w*texelFetch(tBones,p,0); lnR1+=w*texelFetch(tBones,p+ivec2(1,0),0); lnR2+=w*texelFetch(tBones,p+ivec2(2,0),0); }
void lnSkin(){
  lnR0=vec4(0.); lnR1=vec4(0.); lnR2=vec4(0.);
  float wb=iAnim.z;
  for(int i=0;i<4;i++){ lnAdd(aBone[i], aWeight[i]*(1.-wb), iAnim.x); lnAdd(aBone[i], aWeight[i]*wb, iAnim.y); }
  vFade=iAnim.w; }
`;
const DITHER = /* glsl */`
  if(vFade<.999 && vFade <= fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;`;
const POSITION = /* glsl */`
  { vec4 p4=vec4(transformed,1.); transformed=vec3(dot(lnR0,p4),dot(lnR1,p4),dot(lnR2,p4)); }`;

function skinned(mat, key, uniforms, lit, wear = '') {
  patch(mat, key, {
    uniforms, vPars: SKIN_PARS + (wear ? WEAR_VP : ''),
    vertex: (wear ? WEAR_V : '') + (lit ? '' : 'lnSkin();') + POSITION,
    fPars: 'varying float vFade;' + (wear ? WEAR_FP + GREY + 'uniform float uPick;' : ''),
    color: wear + DITHER, rough: lit && wear ? 'roughnessFactor = mix(roughnessFactor, .52, lnSilk);' : '',
    // the lamps of the shops behind the boulevards (world/shop-rooms.js), and after dark the glow of the street
    emissive: `{ float az = abs(vWP.z), shop = smoothstep(44.1, 44.8, az) * (1. - smoothstep(55.2, 56., az)) * step(mod(vWP.y + .3, 100.), 4.6), up = inverseTransformDirection(normal, viewMatrix).y; totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .93, .85) * (shop * (.52 + .22 * up) + .13 * uNight * lnInside(vWP) * (.8 + .3 * up)); }`,
  });
  if (lit) {
    const base = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => {
      base(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\n lnSkin(); objectNormal=normalize(vec3(dot(lnR0.xyz,objectNormal),dot(lnR1.xyz,objectNormal),dot(lnR2.xyz,objectNormal)));');
    };
  }
  return mat;
}

/* ---------- loading and merging ---------- */

function atlasOf(meshes) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  meshes.forEach((m, i) => { const img = m.material.map?.image; if (img) g.drawImage(img, (i % 2) * 512, (i >> 1) * 512, 512, 512); });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function merge(meshes, bones) {
  let nv = 0, ni = 0; for (const m of meshes) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), bone = new Uint8Array(nv * 4), wgt = new Float32Array(nv * 4), cloth = new Float32Array(nv), quad = new Uint8Array(nv), idx = new Uint32Array(ni);
  const v = new THREE.Vector3(), n3 = new THREE.Matrix3();
  let o = 0, oi = 0;
  meshes.forEach((m, q) => {
    const g = m.geometry, a = g.attributes, count = a.position.count; n3.getNormalMatrix(m.bindMatrix);
    for (let i = 0; i < count; i++) {
      const k = o + i;
      v.fromBufferAttribute(a.position, i).applyMatrix4(m.bindMatrix).toArray(pos, k * 3);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(n3).normalize().toArray(nor, k * 3);
      const u = a.uv.getX(i), w = a.uv.getY(i), wrap = x => x < 0 || x > 1 ? x - Math.floor(x) : x;
      uv[k * 2] = (wrap(u) * .996 + .002 + (q % 2)) / 2; uv[k * 2 + 1] = (wrap(w) * .996 + .002 + (q >> 1)) / 2; quad[k] = q;
      for (let j = 0; j < 4; j++) {
        const b = bones.indexOf(m.skeleton.bones[a.skinIndex.getComponent(i, j)]), x = a.skinWeight.getComponent(i, j);
        bone[k * 4 + j] = Math.max(0, b); wgt[k * 4 + j] = x;
      }
      cloth[k] = q === 0 ? 1 : 0;      // the sheet of the body, where regions.png tells cloth from skin; scarves are marked in dress()
    }
    const src = g.index; for (let i = 0; i < src.count; i++) idx[oi + i] = o + src.getX(i);
    o += count; oi += src.count;
  });
  return { pos, nor, uv, bone, wgt, cloth, quad, idx };
}

function geometryOf(d) {
  const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(a, s));
  A('position', d.pos, 3); A('normal', d.nor, 3); A('uv', d.uv, 2); A('aBone', d.bone, 4); A('aWeight', d.wgt, 4); A('aCloth', d.cloth, 1);
  if (d.fab) A('aFab', d.fab, 4); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); return g;
}

/** Vertex clustering: cells of side `cell`, on the head and what it wears of side `face`, never merging across bones, textures or distant uv. */
function decimate(d, cell, group, tex = 10, face = cell) {
  const map = new Map(), remap = new Uint32Array(d.pos.length / 3), rep = [], sum = [];
  for (let i = 0; i < remap.length; i++) {
    const c = d.quad[i] ? face : cell; let b = 0; for (let j = 1; j < 4; j++) if (d.wgt[i * 4 + j] > d.wgt[i * 4 + b]) b = j;
    const key = `${Math.floor(d.pos[i * 3] / c)},${Math.floor(d.pos[i * 3 + 1] / c)},${Math.floor(d.pos[i * 3 + 2] / c)},${group[d.bone[i * 4 + b]]},${d.quad[i]},${Math.floor(d.uv[i * 2] * tex)},${Math.floor(d.uv[i * 2 + 1] * tex)}`;
    let k = map.get(key);
    if (k === undefined) { k = rep.length; map.set(key, k); rep.push(i); sum.push([0, 0, 0, 0]); }
    remap[i] = k; const s = sum[k]; s[0] += d.pos[i * 3]; s[1] += d.pos[i * 3 + 1]; s[2] += d.pos[i * 3 + 2]; s[3]++;
  }
  const pick = (src, n) => { const out = new src.constructor(rep.length * n); rep.forEach((i, k) => { for (let j = 0; j < n; j++) out[k * n + j] = src[i * n + j]; }); return out; };
  const pos = new Float32Array(rep.length * 3); sum.forEach((s, k) => pos.set([s[0] / s[3], s[1] / s[3], s[2] / s[3]], k * 3));
  const idx = [];
  for (let t = 0; t < d.idx.length; t += 3) { const a = remap[d.idx[t]], b = remap[d.idx[t + 1]], c = remap[d.idx[t + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  return { pos, nor: pick(d.nor, 3), uv: pick(d.uv, 2), bone: pick(d.bone, 4), wgt: pick(d.wgt, 4), cloth: pick(d.cloth, 1), quad: pick(d.quad, 1), fab: d.fab && pick(d.fab, 4), idx: new Uint32Array(idx) };
}

/**
 * Everything the wardrobe needs to know about a figure at rest: metres of cloth at each corner (fab), which corners are body
 * sheet (cloth 1), headscarf (4) or keffiyeh (5), and its marks: heights of neck and chest, reach of the cuffs, hem.
 */
function dress(name, d, meshes, bones, inverses, unit) {
  // the files hold the figure at rest lying on its back (z up the body, -y to the front), in units of their own: here in metres, standing, facing +z
  const has = n => bones.findIndex(b => b.name === n || b.name === n.replace(/ /g, '_')), raw = n => new THREE.Vector3().setFromMatrixPosition(inverses[has(n)].clone().invert()), at = n => { const p = raw(n); return new THREE.Vector3(p.x, p.z, -p.y).multiplyScalar(unit); };
  const pos = new Float32Array(d.pos.length), nor = new Float32Array(d.pos.length); for (let i = 0; i < pos.length; i += 3) { pos.set([d.pos[i] * unit, d.pos[i + 2] * unit, -d.pos[i + 1] * unit], i); nor.set([d.nor[i], d.nor[i + 2], -d.nor[i + 1]], i); }
  const arm = s => at(`Bip01 ${s} Hand`).sub(at(`Bip01 ${s} UpperArm`)).normalize().toArray(), { fab, island } = fabric({ ...d, pos, nor }, bones.map(b => b.name), arm); d.fab = new Float32Array(pos.length / 3 * 4); for (let i = 0; i < pos.length / 3; i++) d.fab.set([fab[i * 2], fab[i * 2 + 1], pos[i * 3], pos[i * 3 + 1]], i * 4);
  const sum = new Map(), n = d.cloth.length; for (let i = 0; i < n; i++) if (d.quad[i]) { const k = island(i), s = sum.get(k) || [0, 0, 0]; s[0] += d.uv[i * 2] * 2 % 1; s[1] += d.uv[i * 2 + 1] * 2 % 1; s[2]++; sum.set(k, s); }
  for (let i = 0; i < n; i++) { const q = d.quad[i]; if (!q) continue; const s = sum.get(island(i)), u = s[0] / s[2], v = s[1] / s[2];
    const worn = meshes[q].material.name || ''; if (/^Scarf/.test(name)) d.cloth[i] = worn === 'x_hat' ? 4 : 0;
    else if (KEFFIYEH.test(name) && /^Thobe/.test(name)) d.cloth[i] = /keffiyeh/.test(worn) && v > .24 ? 5 : 0;
    else if (HEADSCARF.test(name)) d.cloth[i] = q > 1 || !(Math.hypot(u - .5, v - .35) < .12 || (u < .36 && v > .62)) ? 4 : 0;
    else if (KEFFIYEH.test(name)) d.cloth[i] = q > 1 && v > .24 ? 5 : 0; }
  const neck = at('Bip01 Neck').y; let low = 9; for (let i = 0; i < n; i++) if (d.cloth[i] === 1 && Math.abs(pos[i * 3]) < .3 && !/Foot|Toe/.test(bones[d.bone[i * 4]].name)) low = Math.min(low, pos[i * 3 + 1]);
  return { marks: [neck, neck - .27, Math.abs(at('Bip01 L Hand').x), low], grip: { i: has('Bip01 R Hand'), p: raw('Bip01 R Hand').addScaledVector(raw('Bip01 R Hand').sub(raw('Bip01 R Forearm')).normalize(), .085 / unit).toArray() }, back: { i: has('Bip01 Spine2'), p: raw('Bip01 Spine2').toArray() } };
}

/* ---------- animation baking ---------- */

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qr = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
/** Turn a bone about a model-space axis, on top of the sampled pose. */
function turn(root, bones, name, axis, angle) {
  const b = bones.find(x => x.name === name || x.name === name.replace(/ /g, '_')); if (!b) return;
  root.updateMatrixWorld(true);
  b.getWorldQuaternion(qa); b.parent.getWorldQuaternion(qb);
  b.quaternion.copy(qb.invert().multiply(qr.setFromAxisAngle(axis, angle)).multiply(qa));
}
function leanPose(root, bones) {
  turn(root, bones, 'Bip01 Spine', X, .17); turn(root, bones, 'Bip01 Spine1', X, .16); turn(root, bones, 'Bip01 Neck', X, -.16);
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    turn(root, bones, `Bip01 ${s} UpperArm`, X, -.95);
    turn(root, bones, `Bip01 ${s} Forearm`, X, -.45); turn(root, bones, `Bip01 ${s} Forearm`, Y, -.75 * k);
  }
}

function sitPose(root, bones) {
  turn(root, bones, 'Bip01 Spine', X, .12); turn(root, bones, 'Bip01 Neck', X, -.10);
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    turn(root, bones, `Bip01 ${s} Thigh`, X, -1.48); turn(root, bones, `Bip01 ${s} Calf`, X, 1.36);
    turn(root, bones, `Bip01 ${s} UpperArm`, X, -.42); turn(root, bones, `Bip01 ${s} Forearm`, X, -.55); turn(root, bones, `Bip01 ${s} Forearm`, Y, -.4 * k);
  }
}

/** Seated at a table, both hands on a keyboard, eyes on the screen. */
function typePose(root, bones) {
  sitPose(root, bones); turn(root, bones, 'Bip01 Neck', X, .22);
  for (const [s, k] of [['L', 1], ['R', -1]]) { turn(root, bones, `Bip01 ${s} UpperArm`, X, -.12); turn(root, bones, `Bip01 ${s} Forearm`, X, -.30); turn(root, bones, `Bip01 ${s} Forearm`, Y, -.06 * k); }
}

/** One arm out with a telephone turned on oneself, or both hands holding it up at somebody else. */
function phonePose(root, bones, film) {
  if (film) for (const [s, k] of [['L', 1], ['R', -1]]) { turn(root, bones, `Bip01 ${s} UpperArm`, X, -.9); turn(root, bones, `Bip01 ${s} Forearm`, X, -1.0); turn(root, bones, `Bip01 ${s} Forearm`, Y, -.42 * k); }
  else { turn(root, bones, 'Bip01 R UpperArm', X, -1.55); turn(root, bones, 'Bip01 R UpperArm', Y, .12); turn(root, bones, 'Bip01 R Forearm', X, -.22); turn(root, bones, 'Bip01 Neck', X, -.06); }
}
const where = (bones, name) => { const b = bones.find(q => q.name === name || q.name === name.replace(/ /g, '_')); return b ? new THREE.Vector3().setFromMatrixPosition(b.matrixWorld) : new THREE.Vector3(0, 1.5, .5); };

function bake(scene, clips, sex, bones, inverses, data, row0, step) {
  const mixer = new THREE.AnimationMixer(scene), m = new THREE.Matrix4();
  const rest = bones.map(b => [b.position.clone(), b.quaternion.clone()]);
  const write = row => {
    scene.updateMatrixWorld(true);
    bones.forEach((b, i) => {
      const e = m.multiplyMatrices(b.matrixWorld, inverses[i]).elements, o = (row * TEXW + i * 3) * 4;
      for (let r = 0; r < 3; r++) data.set([e[r], e[r + 4], e[r + 8], e[r + 12]], o + r * 4);
    });
  };
  const run = (name, frames, offset, after) => {
    bones.forEach((b, i) => { b.position.copy(rest[i][0]); b.quaternion.copy(rest[i][1]); });
    mixer.stopAllAction(); const clip = clips.find(c => c.name === `${sex}_${name}`); mixer.clipAction(clip).play();
    for (let f = 0; f < frames; f++) { mixer.setTime(clip.duration * f / frames); after?.(); write(row0 + offset + f); }
  };
  const legs = step < 1 ? bones.map((b, i) => [b, rest[i][1]]).filter(([b]) => /Thigh|Calf|Foot/.test(b.name)) : [];
  // shorter steps: the legs swing about the way they hang when standing. The pose of the file will not do: its hips are turned, and half way to it the figure squats
  if (legs.length) { run('idle', 1, CLIP.idle); for (const l of legs) l[1] = l[0].quaternion.clone(); }
  run('walk', WALK_FRAMES, CLIP.walk, () => { for (const [b, q] of legs) b.quaternion.slerpQuaternions(q, qa.copy(b.quaternion), step); }); run('idle', IDLE_FRAMES, CLIP.idle); run('idle', 1, CLIP.lean, () => leanPose(scene, bones)); run('idle', 1, CLIP.sit, () => sitPose(scene, bones));
  run('idle', 1, CLIP.type, () => typePose(scene, bones));
  const hands = {};      // where the telephone is, in the figure's own space
  run('idle', PHONE_FRAMES, CLIP.selfie, () => { phonePose(scene, bones, false); scene.updateMatrixWorld(true); hands.selfie ??= where(bones, 'Bip01 R Hand').toArray(); });
  run('idle', PHONE_FRAMES, CLIP.film, () => { phonePose(scene, bones, true); scene.updateMatrixWorld(true); hands.film ??= where(bones, 'Bip01 R Hand').add(where(bones, 'Bip01 L Hand')).multiplyScalar(.5).toArray(); });
  return hands;
}

/** Metres to one unit of the file, from a baked pose. */
const unitOf = (data, row) => Math.hypot(...[0, 1, 2].map(r => data[(row * TEXW + r) * 4]));

/** Height of the lowest point of the figure over `frames` rows, to stand feet on the floor. */
function footLevel(d, data, row0, frames = WALK_FRAMES) {
  let low = 1e9; const n = d.pos.length / 3;
  const feet = []; for (let i = 0; i < n; i++) if (d.pos[i * 3 + 1] < .2 || i % 7 === 0) feet.push(i);
  for (let f = 0; f < frames; f += 2) for (const i of feet) {
    let y = 0;
    for (let j = 0; j < 4; j++) { const w = d.wgt[i * 4 + j]; if (!w) continue; const o = ((row0 + f) * TEXW + d.bone[i * 4 + j] * 3 + 1) * 4; y += w * (data[o] * d.pos[i * 3] + data[o + 1] * d.pos[i * 3 + 1] + data[o + 2] * d.pos[i * 3 + 2] + data[o + 3]); }
    if (y < low) low = y;
  }
  return low;
}

/* ---------- sprite atlas ---------- */

export const SPRITE = { cols: 32, rows: 71, poses: 6, angles: 8, w: 1.15, h: 2.1, cw: 64, ch: 128 };

function sprites(renderer, chars, bonesTex) {
  const { cols, rows, poses, angles, w, h, cw, ch } = SPRITE;
  const rt = new THREE.WebGLRenderTarget(cols * cw, rows * ch, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.generateMipmaps = true; rt.texture.anisotropy = 4;
  const pt = new THREE.WebGLRenderTarget(cols * cw, rows * ch, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });      // which garment is where
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, .1, 20);
  const tilt = .12; cam.position.set(0, h / 2 - .05 + Math.sin(tilt) * 6, Math.cos(tilt) * 6); cam.lookAt(0, h / 2 - .05, 0);
  const old = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), auto = renderer.autoClear;
  renderer.setClearColor(0x000000, 0); renderer.autoClear = false;
  rt.scissorTest = false; renderer.setRenderTarget(rt); renderer.clear();
  [0, 1].forEach(pick => { const sheet = pick ? pt : rt; renderer.setRenderTarget(sheet); renderer.clear(); sheet.texture.generateMipmaps = false;      // three would make the smaller copies anew after every cell: once, after the last, will do
    chars.forEach((c, ci) => {
    const geo = c.near.clone();
    const anim = new Float32Array(4);
    geo.setAttribute('iAnim', new THREE.InstancedBufferAttribute(anim, 4)); geo.setAttribute('iFit', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
    const mat = skinned(new THREE.MeshBasicMaterial({ map: c.map, alphaTest: .35, side: THREE.DoubleSide, fog: false }), 'ppl-sprite', { tBones: { value: bonesTex }, uPick: { value: pick }, ...c.wearing }, false, 'diffuseColor.rgb = lnGrey(diffuseColor.rgb, vMapUv, uPick);');
    const mesh = new THREE.InstancedMesh(geo, mat, 1); mesh.frustumCulled = false; const lift = new THREE.Matrix4(); scene.add(mesh);
    for (let p = 0; p < poses; p++) for (let a = 0; a < angles; a++) {
      const cell = ci * poses * angles + p * angles + a, x = (cell % cols) * cw, y = Math.floor(cell / cols) * ch;
      anim[0] = anim[1] = c.row + (p < 4 ? CLIP.walk + p * WALK_FRAMES / 4 : p < 5 ? CLIP.idle : CLIP.sit); anim[2] = 0; anim[3] = 1; geo.attributes.iAnim.needsUpdate = true;
      // angle a: the viewer is a*45 degrees round from the figure's front, towards its left
      mesh.rotation.y = -a * Math.PI / 4; mesh.setMatrixAt(0, lift.makeTranslation(0, p < 5 ? -c.foot : -c.seat, 0)); mesh.instanceMatrix.needsUpdate = true; mesh.updateMatrixWorld();
      const t = pick ? pt : rt; t.viewport.set(x, y, cw, ch); t.scissor.set(x, y, cw, ch); t.scissorTest = true; if (cell === chars.length * poses * angles - 1) t.texture.generateMipmaps = true; renderer.setRenderTarget(t); renderer.render(scene, cam);
    }
    scene.remove(mesh); mat.dispose(); geo.dispose();
  }); });
  for (const t of [rt, pt]) { t.scissorTest = false; t.viewport.set(0, 0, t.width, t.height); }
  renderer.setRenderTarget(old); renderer.setClearColor(col, alpha); renderer.autoClear = auto;
  return [rt.texture, pt.texture];
}

/* ---------- public ---------- */

export async function loadCast(ctx) {
  const [wear, anims, ...files] = await Promise.all([loadWardrobe(CAST.map(c => c[0])), glb('people/anims.glb'), ...CAST.map(c => glb(`people/${c[0]}.glb`))]);
  const data = new Float32Array(TEXW * ROWS * CAST.length * 4);
  const chars = CAST.map(([name, sex, share, step = 1], ci) => {
    const scene = files[ci].scene, meshes = [];
    scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
    const skel = meshes[0].skeleton, bones = skel.bones.slice(0, BONES);
    let body; const data2 = merge(meshes, bones), row = ci * ROWS, w = wear.of[ci], fits = k => w[k].map(i => wear.outfits[i]);
    const hands = bake(scene, anims.animations, sex, bones, skel.boneInverses, data, row, step);
    body = dress(name, data2, meshes, bones, skel.boneInverses, unitOf(data, row));
    const map = atlasOf(meshes);
    for (const m of meshes) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }
    // fingers move with the hand and face bones with the head at this distance
    const group = bones.map((b, i) => { let n = b; while (/Finger|Nub|Eye|Jaw|Lip|Mouth|Cheek|Nose|brow|Masseter|Caninus|Tongue|Toe/.test(n.name) && n.parent?.isBone) n = n.parent; return bones.indexOf(n) < 0 ? i : bones.indexOf(n); });
    const mid = decimate(data2, .034, group, 10, .017), low = decimate(data2, .085, group, 5);
    return { hands, name, sex, share, tints: fits('all'), wear: Object.fromEntries(CLASSES.map(k => [k, fits(k)])), wearing: wearUniforms(wear, ci, name, body.marks), grip: body.grip, back: body.back, pose: data, row, map, stride: STRIDE[sex] * step, idle: IDLE_TIME[sex], foot: footLevel(data2, data, row), seat: footLevel(data2, data, row + CLIP.sit, 1), near: geometryOf(data2), mid: geometryOf(mid), low: geometryOf(low), caster: geometryOf(low), tris: [data2, mid, low].map(d => d.idx.length / 3) };
  });
  const bonesTex = new THREE.DataTexture(data, TEXW, ROWS * CAST.length, THREE.RGBAFormat, THREE.FloatType);
  bonesTex.needsUpdate = true;
  const uniforms = { tBones: { value: bonesTex } };
  for (const c of chars) {
    c.bones = bonesTex;
    c.material = skinned(new THREE.MeshStandardMaterial({ map: c.map, roughness: .82, metalness: 0, alphaTest: .35, side: THREE.DoubleSide }), 'ppl-skin', { ...uniforms, ...c.wearing }, true, 'diffuseColor.rgb = lnWear(diffuseColor.rgb, vMapUv);');
    c.depth = skinned(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: c.map, alphaTest: .35 }), 'ppl-depth', uniforms, false);
  }
  const [sprite, garments] = sprites(ctx.renderer, chars, bonesTex); return { chars, sprite, garments, wear };
}

/** For figures posed elsewhere (the railway's seated travellers): corner for corner, in the order of the meshes, what the wardrobe needs. */
const dressed = new Map();
export function dressOf(name, meshes) {
  const e = meshes[0].skeleton, m = new THREE.Matrix4().multiplyMatrices(e.bones[0].matrixWorld, e.boneInverses[0]), unit = m.getMaxScaleOnAxis();
  if (!dressed.has(name)) { const skel = meshes[0].skeleton, bones = skel.bones.slice(0, BONES), d = merge(meshes, bones), { marks } = dress(name, d, meshes, bones, skel.boneInverses, unit); dressed.set(name, { ...d, marks }); }
  return dressed.get(name);
}
export const castIndex = name => CAST.findIndex(c => c[0] === name);
export const wardrobe = () => loadWardrobe(CAST.map(c => c[0]));
