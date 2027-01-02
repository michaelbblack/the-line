// The body of a person one can talk to, in two states that change places without a jump: one for far off (one draw call) and
// one with a face that moves (three, and a shadow). Each file is for one person: its scene is taken apart here. The files have a mesh per material; they are sewn together here, and
// `part` in the shader picks the sheet, so that a whole man costs no more than four calls.
import * as THREE from 'three';
import { glb } from '../core/assets.js';
import { patch } from '../core/shared.js';

const pause = () => new Promise(r => setTimeout(r));
const count = m => m.geometry.attributes.position.count;
const white = [1, 1, 1];

/** Meshes of one skeleton in one geometry. Morph targets are kept for those that have them; the rest stay still. A few at a time, so that no frame waits long. */
async function sew(meshes, { colors = true, bones = null } = {}) {
  const n = meshes.reduce((s, m) => s + count(m), 0), g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), part = new Float32Array(n), col = colors ? new Float32Array(n * 3) : null, bi = new Uint8Array(n * 4), bw = new Float32Array(n * 4), idx = [];
  let o = 0; const from = [];
  for (let k = 0; k < meshes.length; k++) {
    const { position: p, normal: q, uv: t, color: c, skinIndex: s, skinWeight: w } = meshes[k].geometry.attributes, N = p.count, ix = meshes[k].geometry.index, tint = meshes[k].userData.tint || white; from.push(o);
    for (let i = 0; i < N; i++) {
      const a = o + i; pos[a * 3] = p.getX(i); pos[a * 3 + 1] = p.getY(i); pos[a * 3 + 2] = p.getZ(i); nor[a * 3] = q.getX(i); nor[a * 3 + 1] = q.getY(i); nor[a * 3 + 2] = q.getZ(i); uv[a * 2] = t.getX(i); uv[a * 2 + 1] = t.getY(i); part[a] = meshes[k].userData.part ?? k;
      if (col) { col[a * 3] = tint[0] * (c ? c.getX(i) : 1); col[a * 3 + 1] = tint[1] * (c ? c.getY(i) : 1); col[a * 3 + 2] = tint[2] * (c ? c.getZ(i) : 1); }
      for (let j = 0; j < 4; j++) { bi[a * 4 + j] = s.getComponent(i, j); bw[a * 4 + j] = w.getComponent(i, j); }
    }
    for (let i = 0; i < ix.count; i++) idx.push(o + ix.getX(i)); o += N; await pause();
  }
  const put = (name, a, s) => g.setAttribute(name, new THREE.BufferAttribute(a, s)); put('position', pos, 3); put('normal', nor, 3); put('uv', uv, 2); put('part', part, 1); if (col) put('color', col, 3); put('skinIndex', bi, 4); put('skinWeight', bw, 4); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  const lead = meshes.find(m => m.geometry.morphAttributes.position);
  if (lead) { const names = lead.morphTargetDictionary, T = Object.keys(names).length, out = { position: [], normal: [] };
    for (let t = 0; t < T; t++) { for (const key of ['position', 'normal']) { const a = new Float32Array(n * 3); meshes.forEach((m, k) => { const q = m.geometry.morphAttributes[key]?.[t]; if (!q) return; for (let i = 0, e = from[k] * 3; i < q.count; i++) { a[e++] = q.getX(i); a[e++] = q.getY(i); a[e++] = q.getZ(i); } }); out[key].push(new THREE.BufferAttribute(a, 3)); } if (t % 3 === 2) await pause(); }
    g.morphAttributes = out; g.morphTargetsRelative = true; g.userData.names = names; }
  return g;
}

// Near and far share one dither pattern: where the one leaves a pixel out the other fills it, so the change has neither a jump nor a hole.
const SHOW = 'uniform float uShow; varying float vPart;', GRAIN = 'fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
// As for the crowd (people-rig.js), a little of the street's own glow after dark,
// and by day what the lamps and the pale paving throw back into a face under a white cloth, which the light of the canyon leaves out
const GLOW = '{ vec3 wn = inverseTransformDirection(normal, viewMatrix); float art = lnArt(vWP), front = .55 + .45 * dot(wn, normalize(cameraPosition - vWP)); totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(.90, .97, 1.08), vec3(1., .93, .85), uNight) * (.13 * uNight * lnInside(vWP) * (.8 + .3 * wn.y) + .23 * art * (1. - .4 * uNight) * front); }';
// The eye has one small light in it at all hours, high on the side of whoever looks: without it he seems absent.
const EYE = 'if (vPart > 1.5) { vec3 ve = normalize(vViewPosition); totalEmissiveRadiance += vec3(.50, .52, .54) * smoothstep(.955, .985, dot(reflect(-ve, normal), normalize(vec3(-.30, .42, .86)))); }';
const own = (mat, key, uniforms, o) => patch(mat, key, { uniforms, vPars: 'attribute float part; varying float vPart;', vertex: 'vPart = part;', fPars: SHOW + (o.pars || ''), color: (o.color || '') + (o.far ? `if (uShow > ${GRAIN}) discard;` : o.hair ? 'diffuseColor.a *= uShow;' : `if (uShow <= ${GRAIN}) discard;`), rough: o.rough, emissive: o.mouth ? GLOW.replace('diffuseColor.rgb *', 'diffuseColor.rgb * (vPart > .5 && vPart < 1.5 ? vec3(2., 1.62, 1.18) : vec3(1.)) *') + EYE : GLOW });
/** More replacements after patch()'s own. */
const also = (mat, f) => { const was = mat.onBeforeCompile; mat.onBeforeCompile = sh => { was(sh); f(sh); }; return mat; };

function skinned(geometry, material, skeleton, root) {
  const m = new THREE.SkinnedMesh(geometry, material); m.bind(skeleton, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.5); m.raycast = () => {}; m.receiveShadow = true; m.castShadow = false; root.add(m); return m;
}
const partsOf = scene => { const out = {}; scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isSkinnedMesh) out[o.name] = o; }); return out; };
const boneMap = skeleton => Object.fromEntries(skeleton.bones.map(b => [b.name.replace(/_/g, ' ').replace('Bip01 ', ''), b]));
const strip = (root, meshes) => { for (const m of meshes) { m.parent.remove(m); m.geometry.dispose(); } return root; };

/** The figure for afar: three sheets side by side, one mesh. It casts the shadow of the near one too. */
export async function farFigure(file) {
  const { scene } = await glb(file), all = []; scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isSkinnedMesh) all.push(o); });
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); all.forEach((m, i) => { const img = m.material.map?.image; if (img) g.drawImage(img, i % 2 * 512, (i >> 1) * 512, 512, 512); });
  const map = new THREE.CanvasTexture(c); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const sewn = await sew(all, { colors: false }), t = sewn.attributes.uv.array, q = sewn.attributes.part.array; for (let i = 0; i < q.length; i++) { t[i * 2] = (t[i * 2] + q[i] % 2) / 2; t[i * 2 + 1] = (t[i * 2 + 1] + (q[i] >> 1)) / 2; }
  // counted as instances, of which there is one or none: so the one mesh can stay out of the picture and still stand in the shadow map
  const geo = new THREE.InstancedBufferGeometry(); geo.index = sewn.index; Object.assign(geo.attributes, sewn.attributes); geo.instanceCount = 1;
  const uShow = { value: 0 }, mat = own(new THREE.MeshStandardMaterial({ map, roughness: .78, side: THREE.DoubleSide }), 'host-far', { uShow }, { far: true });
  const skeleton = all[0].skeleton, mesh = skinned(geo, mat, skeleton, scene); strip(scene, all);
  const api = { root: scene, bones: boneMap(skeleton), meshes: [mesh], show(k) { uShow.value = k; seen = k < .999 ? 1 : 0; geo.instanceCount = seen; mesh.castShadow = !seen; }, foot: 0 }; let seen = 1;
  mesh.onBeforeShadow = (_r, _o, _c, light) => { geo.instanceCount = !seen && light.right < 60 ? 1 : 0; }; mesh.onAfterShadow = () => { geo.instanceCount = seen; };
  return api;
}

/** A weave without relief, for a figure that has no head cloth or cords. */
const flat = () => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
/** The figure for close quarters. host_head and host_body must be there; the other parts may be absent. */
export async function nearFigure(file) {
  const { scene } = await glb(file), P = partsOf(scene), all = Object.values(P), mats = Object.fromEntries(Object.entries(P).map(([k, m]) => [k, m.material])), uShow = { value: 1 };
  const skeleton = P.host_head.skeleton, tex = (t) => ({ value: t }), rep = t => { if (!t) return flat(); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }; for (const m of Object.values(mats)) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 4;
  const face = own(new THREE.MeshStandardMaterial({ map: mats.host_head.map, normalMap: mats.host_head.normalMap, normalScale: mats.host_head.normalScale, roughness: 1, vertexColors: true }), 'host-face', { uShow, tSheen: tex(mats.host_head.roughnessMap), tMouth: tex(mats.host_mouth?.map || null), tEye: tex(mats.host_eyes?.map || null) }, { mouth: true,
    pars: 'uniform sampler2D tSheen, tMouth, tEye;',
    color: '{ vec3 mo = texture2D(tMouth, vMapUv).rgb, ey = texture2D(tEye, vMapUv).rgb; if (vPart > .5) diffuseColor.rgb = (vPart > 1.5 ? ey : mo) * vColor; }',
    rough: '{ float s = texture2D(tSheen, vMapUv).g; roughnessFactor = vPart < .5 ? s : vPart < 1.5 ? .5 : .07; }' });
  also(face, sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (vPart > .5) normal = nonPerturbedNormal;')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n if (vPart > .5) material.specularColor = vec3(vPart > 1.5 ? .045 : .02);'); });      // more on the eye and the street lies over the iris as a grey veil; the mouth is a dark hollow, not a mirror of the street
  const hair = P.host_hair && own(mats.host_hair.clone(), 'host-hair', { uShow }, { hair: true }); if (hair) { hair.vertexColors = true; hair.transparent = true; hair.depthWrite = false; hair.side = THREE.DoubleSide; }
  const none = new THREE.MeshStandardMaterial(), cord = mats.host_agal || none, weave = mats.host_ghutra || none; if (P.host_agal) P.host_agal.userData.tint = cord.color.toArray();
  ['host_head', 'host_mouth', 'host_eyes'].forEach((k, i) => { if (P[k]) P[k].userData.part = i; }); ['host_body', 'host_ghutra', 'host_agal'].forEach((k, i) => { if (P[k]) P[k].userData.part = i; }); const some = (...k) => k.map(q => P[q]).filter(Boolean);
  // the inside of the thobe shows in the gap beside the collar; the sheet is black there
  const cloth = own(new THREE.MeshStandardMaterial({ map: mats.host_body.map, normalMap: rep(weave.normalMap), roughness: .8, vertexColors: true, side: THREE.DoubleSide }), 'host-cloth', { uShow, tCord: tex(rep(cord.normalMap)), uBump: { value: new THREE.Vector4(weave.normalScale.x, weave.normalScale.y, cord.normalScale.x, cord.normalScale.y) } }, {
    pars: 'uniform sampler2D tCord; uniform vec4 uBump;', color: 'if (vPart > .5) diffuseColor.rgb = vColor; else if (!gl_FrontFacing) diffuseColor.rgb = vec3(.6, .59, .57);', rough: 'roughnessFactor = vPart < .5 ? .8 : vPart < 1.5 ? .86 : .62;' });
  also(cloth, sh => { const was = 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', chunk = THREE.ShaderChunk.normal_fragment_maps; if (!chunk.includes(was)) throw new Error('three changed normal_fragment_maps');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', chunk.replace(was, 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0, coN = texture2D( tCord, vNormalMapUv ).xyz * 2.0 - 1.0; if (vPart > 1.5) mapN = vec3(coN.xy * uBump.zw, coN.z); else if (vPart > .5) mapN.xy *= uBump.xy; else mapN = vec3(0., 0., 1.);').replace('mapN.xy *= normalScale;', '')); });
  const head = skinned(await sew(some('host_head', 'host_mouth', 'host_eyes')), face, skeleton, scene), beard = hair && skinned(await sew([P.host_hair]), hair, skeleton, scene), dress = skinned(await sew(some('host_body', 'host_ghutra', 'host_agal')), cloth, skeleton, scene);
  head.updateMorphTargets(); if (beard) { beard.updateMorphTargets(); beard.morphTargetInfluences = head.morphTargetInfluences; beard.renderOrder = 2; } strip(scene, all);
  return { root: scene, bones: boneMap(skeleton), meshes: [head, beard, dress].filter(Boolean), more: [mats.host_head.roughnessMap, mats.host_mouth?.map, mats.host_eyes?.map, cord.normalMap].filter(Boolean), names: head.geometry.userData.names, weights: head.morphTargetInfluences, show(k) { uShow.value = k; scene.visible = k > .001; } };
}

/** Lowest point of the figure as it stands, in metres, so that the soles meet the floor. */
export function soleOf(fig) {
  const m = fig.meshes[0], v = new THREE.Vector3(); let low = 1e9; fig.root.updateMatrixWorld(true); m.skeleton.update(); const p = m.geometry.attributes.position;
  for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i); m.applyBoneTransform(i, v); if (v.y < low) low = v.y; } return low;
}
/** Everything of a figure to the graphics card, one mesh a frame, drawn into nothing: the first look must not stutter. */
export async function prime(ctx, fig) {
  const rt = new THREE.WebGLRenderTarget(1, 1), cam = ctx.camera, r = ctx.renderer, shader = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=vec4(2.,2.,2.,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }' });
  for (const m of fig.meshes) for (const k of ['map', 'normalMap']) if (m.material[k]) { r.initTexture(m.material[k]); await pause(); }
  for (const t of fig.more || []) { r.initTexture(t); await pause(); }
  for (const m of fig.meshes) { const s = new THREE.Scene(), o = new THREE.Mesh(m.geometry, shader); o.frustumCulled = false; if (m.morphTargetInfluences) o.morphTargetInfluences = m.morphTargetInfluences; s.add(o); const was = r.getRenderTarget(), info = r.info.autoReset; r.setRenderTarget(rt); try { r.render(s, cam); } finally { r.setRenderTarget(was); r.info.autoReset = info; } await pause(); }
  rt.dispose(); shader.dispose();
}
