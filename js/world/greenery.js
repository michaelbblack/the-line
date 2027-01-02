// Planting: the canyon-floor forest, the boulevard and roof beds, the bridge gardens,
// ivy walls, growth spilling off every ledge, and the trees along the roof edge.
// Placement is worked out once per variant (site). Each bay draws it cheaply: leaf
// blankets (greenery-skin.js) and photographed stand-ins (greenery-impostor.js). The fine
// plants exist only around the visitor (greenery-near.js).
import * as THREE from 'three';
import { U, patch } from '../core/shared.js';
import { glb } from '../core/assets.js';
import { rng, hash } from '../core/rng.js';
import { plan, variantOf, themeOf, regionOf } from '../layout.js';
import { PARK, plantsOf } from './midway-plan.js';
import { BAY, BAYS, EDGE, bayAt, kindOf } from '../config.js';
import { makeAtlas, makeIvy } from './greenery-atlas.js';
import { SPECIES, tree, tuft, sprigs, vine } from './greenery-plants.js';
import { drawerEdges } from './buildings-layout.js';
import { edgeSteps } from './public-edges.js';
import { torsOf, outcropsOf, rockD } from './crags-plan.js';
import { windTowersOf } from './dunes-plan.js';
import { bake, impostorMaterial, impostorQuad, EYE, PLANAR, FADE, JITTER } from './greenery-impostor.js';
import { skinMaterial, skinBuilder, TILE } from './greenery-skin.js';
import { createNear } from './greenery-near.js';

let api = null;
/** Part for plants at given spots: [{ x, y, z, s?, yaw?, type?: species | 'date_palm' }], x bay-local. */
export const plantAt = (list, lod = 0) => api?.plantAt(list, lod) || null;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- materials
const VPARS = /* glsl */`
uniform float uTime, uOriginX; uniform vec3 uWind; attribute vec2 aWind; varying float vLeaf;
#ifdef GREEN_FADE
  uniform vec4 uGreenEye; attribute vec4 aFade; varying vec2 vFade;
#endif`;
const SWAY = /* glsl */`
{
  #ifdef USE_INSTANCING
    mat4 gm = modelMatrix * instanceMatrix;
  #else
    mat4 gm = modelMatrix;
  #endif
  vec3 o = gm[3].xyz; float ph = (o.x + uOriginX) * .37 + o.z * .61;
  // the canyon is sheltered; the roof takes the full gale
  float sp = clamp(length(uWind.xz) / 20., 0., 1.6) * mix(.5, 1., smoothstep(250., 520., o.y));
  vec2 wd = normalize(uWind.xz + vec2(1e-4));
  float gust = sin(uTime * (1.1 + sp) + ph - dot(o.xz, wd) * .09);
  vec3 wo = vec3(wd.x, 0., wd.y) * aWind.x * (sp * sp * (.9 + .7 * gust) + .05 * sin(uTime * 1.4 + ph));
  float fl = aWind.y * (.012 + .12 * sp * sp) * sin(uTime * (3. + 6. * sp) + ph + dot(position, vec3(3.1, 2.3, 4.7)));
  wo += vec3(fl * .6, fl * .8, -fl * .5);
  mat3 m3 = mat3(gm); transformed += transpose(m3) * wo / max(dot(m3[0], m3[0]), 1e-4);
  vLeaf = min(aWind.y * 4., 1.);
  #ifdef GREEN_FADE
    float gd = distance(o, uGreenEye.xyz) * ${JITTER('o')}; vFade = vec2(aFade.y > 0. ? smoothstep(aFade.x, aFade.y, gd) : 1., smoothstep(aFade.z, aFade.w, gd));
    if (projectionMatrix[3][3] > .5) vFade = step(.5, vFade);
    if (vFade.x <= 0. || vFade.y >= 1.) transformed = vec3(0.);
  #endif
}`;
// full sun and the grade both push greens: leaves start out a little greyer than they were painted
const SOBER = 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), .26 * vLeaf);  if (vColor.b > 2.4 * vColor.r) { float cl = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(vec3(.13, .085, .068), vec3(.80, .46, .56) * min(.30 + cl * 1.5, 1.25), vLeaf); }';    // a strong blue tint asks for cherry blossom (midway-plan.js)
// Between km 10 and 79 warm leaves keep to the colours of their region. Plant sites are worked out per design, so what changes along
// the way is done here, by place: in The Long Frames a few red points at km 10, orange in the middle, crimson and amber by km 26.
// The Tidewater turns ochre, the Red Foothills crimson; pale blossom stands in for cherry in the Wadi Ranges.
const TURN = /* glsl */`{ int rg = lnRegion(vWP.x + uOriginX); if (rg > 0) { vec3 c = diffuseColor.rgb; float L = dot(c, vec3(.3, .6, .1)), warm = smoothstep(.07, .28, (c.r - c.g) / (c.r + c.g + 1e-3)) * vLeaf;
  if (rg == 4) { if (vColor.b > 2.4 * vColor.r) { float n = lnNoise(vWP.xz * 1.7 + vWP.y * 1.3) * .6 + lnNoise(vWP.zy * 4.3 + vWP.x * 3.1) * .4, l = L * 1.5;      // tufts of pale flower with leaves and shade between them, darker after dusk
    diffuseColor.rgb = mix(c, mix(l * vec3(.62, .95, .34), vec3(.66, .62, .49) * (.10 + 2.6 * l) * (.45 + 1.1 * lnNoise(vWP.xy * 9. + vWP.z * 7.)), smoothstep(.34, .60, n + l * .5 - .09)) * (1. - .66 * uNight), vLeaf); } }
  else if (warm > 0.) diffuseColor.rgb = mix(c, lnTurn(rg, vWP, L), warm); } }`;
const TURNS = /* glsl */`
vec3 lnTurn(int rg, vec3 p, float L){ if (rg == 2) return L * vec3(1.75, 1.22, .26); if (rg == 3) { float P = p.x + uOriginX, t = lnNoise(vec2(P * .13, p.z * .13 + p.y * .06)) * .7 + lnNoise(vec2(P * .9 + p.y, p.z * .9)) * .45 - .07, g = lnNoise(vec2(P * 1.9 + p.y * 1.3, p.z * 1.9));      // rust, coral, orange, with dark gaps
    return L * mix(mix(vec3(1.25, .40, .18), vec3(1.95, .58, .36), smoothstep(.25, .50, t)), vec3(1.90, .84, .24), smoothstep(.54, .78, t)) * (.42 + .80 * smoothstep(.15, .75, g)); }
  float X = p.x + uOriginX, k = clamp((X - 10010.) / 16520., 0., 1.) * 1.25 - .12 + (lnNoise(vec2(p.x * .31, p.y * .23 + p.z * .31)) - .5) * .95;
  float g = lnNoise(vec2(X * 1.9 + p.y * 1.3, p.z * 1.9));
  return L * (.55 + .62 * smoothstep(.15, .75, g)) * mix(mix(vec3(.84, 1.16, .34), vec3(1.95, .88, .20), smoothstep(.16, .36, k)), vec3(2.20, .46, .24), smoothstep(.56, .80, k)); }`;
// Light through the leaf when the sun is behind it; directLight already carries the shadow. A crown also passes
// light on from leaf to leaf, so its shaded side still glows: `crown` ignores what the plant itself blocks.
const THROUGH = /* glsl */`{
  vec3 lnV = normalize(vWP - cameraPosition), nw = inverseTransformDirection(normal, viewMatrix);
  float mu = max(dot(lnV, uSunDir), 0.), back = mu * mu, thin = back * .7 + max(-dot(nw, uSunDir), 0.) * .35 + .06;
  vec3 crown = uSunColor * lnGlassSun(vWP) * (lnSunFar(vWP) * lnWallShade(vWP) * (.09 + .18 * back));
  // on the open roof every leaf sees half the sky or more
  float roof = smoothstep(498., 501., vWP.y) * lnInside(vWP);
  vec3 sky = max((diffuseColor.rgb + vLeaf * vec3(.026, .032, .015)) * uSkyAmb * (roof * (1.5 + .5 * nw.y)) - reflectedLight.indirectDiffuse, vec3(0.));
  // leaves are thin: in open shade they pass on the light of the sky slot and of the lamps from every side
  vec3 slot = uSkyAmb * (1.5 * lnSkyVis(vWP) * lnInside(vWP)) * (1. - roof) + vec3(1., .86, .66) * ((.27 - .17 * uNight) * lnArt(vWP));
  gl_FragColor.rgb += sky + vLeaf * diffuseColor.rgb * (vec3(1., 1.06, .86) * (directLight.color * thin + crown) * RECIPROCAL_PI + vec3(1., 1., .7) * slot)
    + vLeaf * (reflectedLight.indirectDiffuse + sky) * vec3(1.02, 1., .66);
}`;
function foliage(material, key, fade) {
  if (fade) material.defines = { ...material.defines, GREEN_FADE: 1 };
  return patch(material, 'green-' + key + (fade ? '-near' : ''), {
    uniforms: { uGreenEye: EYE }, vPars: VPARS, vertex: SWAY,
    fPars: 'varying float vLeaf;\n#ifdef GREEN_FADE\nvarying vec2 vFade;\n#endif' + TURNS,
    color: '#ifdef GREEN_FADE\n{ float j = lnIGN(gl_FragCoord.xy); if (vFade.x <= j || vFade.y > j) discard; }\n#endif\n' + SOBER + TURN,
    // normals are authored to point out of the crown on both faces of a leaf card
    // and a leaf lets the sun in from either side, so the shadow lookup must not give up on cards that face away
    normal: 'normal = mix(normal, normalize(vNormal), vLeaf); if (vLeaf > .5) nonPerturbedNormal = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz);', final: THROUGH });
}
function depthOf(material) {
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: material.map, alphaTest: material.alphaTest, side: THREE.DoubleSide }), fade = !!material.defines?.GREEN_FADE;
  if (fade) d.defines = { ...d.defines, GREEN_FADE: 1 };
  d.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uOriginX = U.uOriginX; sh.uniforms.uWind = U.uWind; sh.uniforms.uGreenEye = EYE;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VPARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY);
  };
  d.customProgramCacheKey = () => 'ln:green-depth' + (fade ? '-near' : '');
  return d;
}

// ---------------------------------------------------------------- loading
const image = async path => { const i = new Image(); i.src = new URL('../../assets/' + path, import.meta.url).href; await i.decode(); return i; };
async function leafSheet(name) { const gltf = await glb(`trees/${name}.glb`); let map = null; gltf.scene.traverse(o => { if (o.isMesh && (o.material.alphaTest > 0 || o.material.transparent || /leaf|leaves/i.test(o.material.name))) map ??= o.material.map; }); return map.image; }

/** The CC0 palm as float geometry per material, in metres, with wind weights. */
async function palmModel() {
  const gltf = await glb('trees/date_palm.glb'); gltf.scene.updateMatrixWorld(true);
  const parts = [];
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const src = o.geometry, g = new THREE.BufferGeometry(), n = src.attributes.position.count;
    for (const key of ['position', 'normal', 'uv']) {
      const a = src.attributes[key], size = a.itemSize, out = new Float32Array(n * size);
      for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) out[i * size + k] = a.getComponent(i, k);
      g.setAttribute(key, new THREE.BufferAttribute(out, size));
    }
    g.setIndex(src.index); g.applyMatrix4(o.matrixWorld);
    const leaf = o.material.alphaTest > 0 || o.material.transparent || /leaf|leaves|frond/i.test(o.material.name);
    g.computeBoundingBox(); const top = g.boundingBox.max.y, p = g.attributes.position, wind = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { wind[i * 2] = .3 * Math.pow(Math.max(0, p.getY(i)) / top, 2) * Math.min(1.4, top / 8); wind[i * 2 + 1] = leaf ? .7 : 0; }
    g.setAttribute('aWind', new THREE.BufferAttribute(wind, 2)); g.userData.shared = true;
    const make = fade => { const m = o.material.clone(); m.roughness = .85; m.metalness = 0; m.metalnessMap = null; m.roughnessMap = null; if (leaf) { m.color.multiply(new THREE.Color(.72, .7, .8)); m.alphaTest = .4; m.transparent = false; m.side = THREE.DoubleSide; } foliage(m, 'model', fade); return { geometry: g, material: m, depthMaterial: depthOf(m), leaf }; };
    parts.push({ far: make(false), near: make(true), top });
  });
  return parts;
}

// Every kind of plant is photographed for its own stand-in: a borrowed picture would put another tree in its place at the change-over.
const LOOKS = [...Object.keys(SPECIES), 'palm'];
// What a flat picture cannot know of the plant it stands in for, per kind: [tone, hollow, far, lit, thin].
// tone: the light its leaves give back against the coarse plant's; hollow: the share of light the hollow-darkening picture pass
// takes from the real plant; far, lit: the shares of the sun that reach the far and the sunny side of its crown; thin: see bake().
// Measured where the stand-in takes over, each kind from four sides in four lights (sun behind, sun ahead, open roof, canyon shade).
const CARD = {
  big: [1, .33, .047, .62, 0.15], broad: [1, .25, .067, .62, 0], ficus: [1, .28, .077, .62, 0], tall: [1, .22, .107, .62, 0], olive: [1, .2, .103, .62, 0],
  lean: [1, .21, .1, .62, 0], small: [1, .12, .12, .62, 0], acacia: [1, 0, .067, 1, 0.3], mangrove: [1, 0, .1, .62, 0], maple: [1, .14, .088, .62, 0.25],
  bush: [1, 0, .12, .62, 0.25], bloom: [1, 0, .12, .62, 0.25], autumn: [1, 0, .12, .62, 0.4], white: [1, 0, .12, .62, 0.4], palm: [1, 0, .12, .62, 0],
};
const TUFTS = new Set(['sprigs', 'grass', 'reed']), CURTAIN = [3, 3, 6, 6, 6, 10, 10, 10];
// drifts of colour, linear
const HUES = { magenta: [.31, .06, .145], red: [.21, .05, .036], amber: [.36, .185, .055], ochre: [.27, .20, .045] };
// what each region between km 10 and 79 does differently; undefined elsewhere. leaf: tint of its trees and shrubs, white: share of white shrubs
const RG = ['frames', 'tide', 'folds', 'glass'];
const WAYS = { frames: { leaf: [1.34, 1.30, .96], white: .09 }, tide: { leaf: [1.10, 1.24, 1.08], white: .08 }, folds: { leaf: [1.30, 1.22, 1.02], white: .06 }, glass: { leaf: [.72, 1.06, .90], white: .13 } };

export async function create(ctx) {
  const density = ctx.q.density;
  const optional = async name => { try { return await import(name); } catch { return {}; } };
  const [pub, bld, mass, marina] = await Promise.all(['./public.js', './buildings.js', './buildings-layout.js', './marina.js'].map(optional));

  const [broadSheet, smallSheet, palm, frondImg] = await Promise.all([leafSheet('broadleaf_a'), leafSheet('shrubtree'), palmModel(), image('foliage/palm_frond_rgba.webp')]);
  const atlas = makeAtlas({ frond: frondImg, broad: broadSheet, small: smallSheet }, density > .5 ? 2048 : 1024), a2c = ctx.q.msaa > 0;
  const leafy = fade => { const m = foliage(new THREE.MeshStandardMaterial({ map: atlas, alphaTest: .45, side: THREE.DoubleSide, vertexColors: true, roughness: .82, alphaToCoverage: a2c }), 'atlas', fade); return { material: m, depthMaterial: depthOf(m) }; };
  const leafMat = leafy(false), leafNear = leafy(true);
  const skinMat = skinMaterial(makeIvy({ small: smallSheet }, density > .5 ? 1024 : 512), THROUGH, TURNS);

  // ------------------------------------------------------------ prototypes
  const geos = new Map(), MAKE = {
    ...Object.fromEntries(Object.keys(SPECIES).flatMap(n => [[n + '0', () => tree(n, 0, density)], [n + '1', () => tree(n, 1, density)]])),
    grass: () => tuft('grass', .8, .55), reed: () => tuft('reed', 1.1, 1.9), sprigs: () => sprigs(1),
    ...Object.fromEntries(CURTAIN.map((len, i) => ['vine' + i, () => vine(i + 1, len, 4, 6)])),
  };
  const geo = key => { let g = geos.get(key); if (!g) geos.set(key, g = MAKE[key]()); return g; };
  const nearProto = key => ({ parts: key === 'palm' ? palm.map(p => p.near) : [{ geometry: geo(key), ...leafNear }] });

  // pictures of every kind of plant for the distance
  // the framed sphere: as high as the plant, and for a leaning tree half-way out to its crown
  const sphere = n => { if (n === 'palm') { const top = Math.max(...palm.map(p => p.top)); return { cy: top * .5, cz: 0, R: top * .56 }; } const s = SPECIES[n], top = s.cy + s.ry + s.lump * .5, cy = s.foot ? s.cy : top / 2, cz = (s.lean || 0) / 2; return { cy, cz, R: Math.max(top - cy, s.rx + s.lump * .55 + cz) * 1.03 }; };
  const PIC = Object.fromEntries(LOOKS.map((n, i) => [n, { i, ...sphere(n), tone: CARD[n][0], thin: CARD[n][4] }]));
  const pics = bake(ctx.renderer, LOOKS.map(n => ({ ...PIC[n], parts: n === 'palm' ? palm.map(p => ({ geometry: p.far.geometry, map: p.far.material.map, cut: p.far.leaf ? .4 : 0, tint: p.far.material.color })) : [{ geometry: geo(n + '0'), map: atlas, cut: .45 }] })),
    CURTAIN.map((len, i) => ({ w: 5.4, y0: -len - .1, y1: 1, parts: [{ geometry: geo('vine' + i), map: atlas, cut: .45 }] })), density > .5 ? 2048 : 1024);
  const imp = impostorMaterial(pics, THROUGH, a2c, SOBER + TURN, LOOKS.map(n => ({ hollow: ctx.q.ao ? CARD[n][1] : 0, far: CARD[n][2], lit: CARD[n][3] })), TURNS);

  // ------------------------------------------------------------ tiers: how far each kind is drawn in full
  const D = density > .9 ? 1 : density > .5 ? .8 : .42, TIERS = new Map();
  function tiersOf(p) {
    let t = TIERS.get(p); if (t) return t;
    // each plant cross-fades into its next version over a stretch before a distance of its own (the shaders vary it from plant to plant): no belt of half-drawn plants
    const two = (a, b, cast) => [{ key: p + '0', in0: 0, in1: 0, out0: a * D * (1 - FADE.near), out1: a * D, cast }, { key: p + '1', in0: a * D * (1 - FADE.near), in1: a * D, out0: b * D * (1 - FADE.far), out1: b * D, cast }];
    const one = (f, cast) => [{ key: p, in0: 0, in1: 0, out0: f * D * (1 - FADE.far), out1: f * D, cast }];
    if (TUFTS.has(p)) t = one(p === 'reed' ? 46 : 32);                       // nothing stands in for these: they thin out
    else if (p.startsWith('vine')) t = one(40, true);
    else if (p === 'palm') t = one(80, true);
    else if (SPECIES[p].foot) t = two(20, 40, false);
    else t = SPECIES[p].cy < 5 ? two(24, 52, true) : two(29, 64, true);
    t.far = t.at(-1).out1; TIERS.set(p, t); return t;
  }

  // ------------------------------------------------------------ placement
  const sites = new Map(), noise = pub.noise || ((x, z) => (hash(Math.floor(x), Math.floor(z)) & 1023) / 1023);
  const fbm = (x, y) => noise(x, y) * .62 + noise(x * 2.3 + 7.7, y * 2.3 + 3.1) * .38;
  /** Drifts of magenta, red and amber, 6-15 m across: strong on one stretch in three. */
  function drift(v, x, y, sg) {
    const reg = regionOf(v); if (WAYS[reg]) {
      const n = fbm(x * .085 + v * 37 + sg * 11, y * .1 + 5); if (reg === 'glass') return y > 300 && n > .66 ? { amt: smooth(.66, .74, n) * .8, kind: 'magenta' } : null;
      if (reg === 'folds') { const q = fbm(x * .31 + v * 37 + sg * 11, y * .27 + 5); return q > .58 ? { amt: smooth(.58, .72, q) * .8, kind: 'red' } : null; }      // single spots
      const lo = reg === 'tide' ? .58 : noise(x * .012 + v * 5.3 + sg * 3, y * .009 + 40) > .5 ? .46 : .62; return n > lo ? { amt: smooth(lo, lo + .13, n) * .85, kind: reg === 'tide' ? 'ochre' : 'amber' } : null; }
    const n = fbm(x * .085 + v * 37 + sg * 11, y * .1 + 5), strong = noise(x * .012 + v * 5.3 + sg * 3, y * .009 + 40) > .56, lo = strong ? .47 : .7;
    if (n < lo) return null; const k = noise(x * .016 + v * 3 + 60, y * .014 + sg * 9);
    return { amt: smooth(lo, lo + .13, n) * .85, kind: k < .47 && themeOf(v) !== 'crags' ? 'magenta' : k < .66 ? 'red' : 'amber' };
  }
  const DATE = { cy: 10, ry: 2.5, rx: 2.6, lump: 1 };                          // room a date palm takes at full size
  /** { items, skins }: items { p, x, y, z, yaw, k, sy, col, level, w } where w in 0..1 says how much it matters far away. */
  function site(v, kind) {
    const id = v + kind; let out = sites.get(id); if (out) return out;
    const p = plan(v), r = rng(v, 5151, kind === 'harbour' ? 1 : 0), items = [], skins = [], harbour = kind === 'harbour';
    sites.set(id, out = { items, skins }); if (kind === 'gate') return out;
    const bedY = (bed, x, z) => pub.bedY ? pub.bedY(v, bed, x, z) : bed.y ?? bed.level * 100 + (bed.level ? .4 : 0);
    const tint = base => { const k = r.range(1.05, 1.6), h = r.range(-.13, .13); base ||= [1, 1, 1]; return [base[0] * k * (1 + h), base[1] * k, base[2] * k * (1 - 1.2 * h)]; };   // olive to blue-green
    const add = (s, x, y, z, k, level, o = {}) => { items.push({ p: s, x, y, z, yaw: o.yaw ?? r() * 6.283, k, sy: o.sy ?? 1, col: o.col || tint(o.tint), level, w: o.w ?? r(), pin: o.pin }); };
    const reg = regionOf(v), way = WAYS[reg], fr = reg === 'frames', ti = reg === 'tide', fo = reg === 'folds', gl = reg === 'glass';
    const clearOfCore = (x, z, radius) => Math.abs(z) + radius < 36 || Math.abs(x) - radius > 11;
    const park = themeOf(v) === 'midway', crag = themeOf(v) === 'crags', dune = themeOf(v) === 'dunes', SAGE = [1.35, 1.22, 1.08], tors = crag ? torsOf(v) : dune ? windTowersOf(v).map(t => ({ ...t, r: t.r * 2 })) : [];          // High Crags: juniper, maple, olive and moss in place of ficus and magenta
    const levels = mass.massing ? mass.massing(v).levels : [];
    /** lowest thing hanging over a crown at floor level */
    const headroom = (x, z, rad) => { let h = 82; const L = levels.find(l => l.k === 0 && l.side === (z < 0 ? -1 : 1)); if (L) for (const c of L.cells) if (c.x1 > x - rad && c.x0 < x + rad && c.d < Math.abs(z) + rad * .8 && c.y0 > 10) h = Math.min(h, c.y0); return h; };
    const bushType = (x, y, sg) => { const d = drift(v, x, y, sg); if (d && r.chance(d.amt)) return d.kind === 'magenta' && !crag ? 'bloom' : 'autumn'; return r() < (dune ? .14 : way ? way.white : .05) ? 'white' : 'bush'; };

    /** a planted rectangle: a leafy blanket, shrubs on it, and small stuff for the visitor's feet */
    const carpet = (bed, level, o = {}) => {
      if (dune) o = { ...o, bare: (o.bare ?? .3) + .24, bush: (o.bush ?? .28) * .5, tuft: (o.tuft ?? 1.1) * .8, grass: .75, tint: SAGE };     // dry ground shows between the plants
      if (way) { o = { tint: way.leaf, ...o }; if (fo) o = { ...o, bare: (o.bare ?? .3) + .12, bush: (o.bush ?? .28) * .55, grass: .8, high: .2 }; else if (ti) o = { ...o, bare: (o.bare ?? .3) + .08, bush: (o.bush ?? .28) * .7, grass: .62 }; else if (gl) o = { ...o, bare: (o.bare ?? .3) - .12, bush: (o.bush ?? .28) * 1.15, high: .5 }; else o = { ...o, bush: (o.bush ?? .28) * .66, grass: .28 }; }
      const w = bed.x1 - bed.x0, d = bed.z1 - bed.z0, area = w * d, bare = o.bare ?? .3, tone = o.tint || [1, 1, 1];
      const cover = (x, z) => smooth(bare - .08, bare + .14, fbm(x * .3 + v, z * .3 + level * 3)) * smooth(0, .35, Math.min(x - bed.x0, bed.x1 - x, z - bed.z0, bed.z1 - z) + .12);
      skins.push({ o: [bed.x0, 0, bed.z1], u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0], w, h: d, fine: Math.min(1.5, d / 3), max: 2, area, tile: (s, t) => [bed.x0 + s, bed.z1 - t],
        at: (s, t) => { const x = bed.x0 + s, z = bed.z1 - t, c = cover(x, z), b = fbm(x * .5 + 20, z * .5 + v), k = .55 + .6 * b; return { cover: c, out: bedY(bed, x, z) + .02 + c * (o.high ?? .34) * b * b * 1.6, tint: [tone[0] * k, tone[1] * k, tone[2] * k] }; } });
      const spot = m => { const x = r.range(bed.x0 + Math.min(m, w * .4), bed.x1 - Math.min(m, w * .4)), z = r.range(bed.z0 + Math.min(m, d * .4), bed.z1 - Math.min(m, d * .4)); return [x, z]; };
      for (let i = 0, n = Math.round(area * (o.bush ?? .28)); i < n; i++) {
        const k0 = r.range(.45, o.tall ?? .95), [x, z] = spot(k0), k = level > 0 && Math.abs(z) < 44 ? Math.min(k0, Math.max(.2, (Math.abs(x) - 11) / 1.3)) : k0; if (cover(x, z) < .3) continue;
        add(bushType(x, level * 100, bed.side || 1), x, bedY(bed, x, z) - .06, z, k, level, { sy: r.range(.75, 1.25), tint: o.tint });
      }
      if (area < 700) for (let i = 0, n = Math.round(area * (o.tuft ?? 1.1)); i < n; i++) { const [x, z] = spot(.3), g = r() < (o.grass ?? .3); if (!g && cover(x, z) < .15) continue; add(g ? 'grass' : 'sprigs', x, bedY(bed, x, z) - .03, z, g ? r.range(.5, 1.1) : r.range(.7, 1.2), level, { tint: o.tint, sy: r.range(.7, 1.2) }); }
    };

    // canyon floor: a closed, billowing canopy, stems kept clear of paths, paving and water
    if (kind === 'std') {
      const field = pub.floorField ? (x, z) => pub.floorField(v, x, z) : (x, z) => ({ path: -9, pave: Math.abs(z) - 32, water: 2 - Math.abs(z), y: 0 });
      const features = pub.floorFeatures ? pub.floorFeatures(v) : [], open = (x, z, m) => features.every(f => Math.hypot(x - f.x, z - f.z) > f.r + m) && tors.every(f => Math.hypot(x - f.x, z - f.z) > f.r * .8 + m), stood = [];
      const u9 = rng(v, 909);                                // one crown in eight or nine of the dark wood is in pale flower
      const pass = (step, choose, gap, wet, where) => {
        for (const side of [-1, 1]) for (let x0 = -70; x0 < 69; x0 += step) for (let z0 = 2.6; z0 < 32; z0 += step) for (let tries = 0; tries < 3; tries++) {
          const x = x0 + r() * step, z = side * (z0 + r() * step); if (x >= 70 || Math.abs(z) > 31.4) continue;
          if (where && !where(x, z)) continue; const f = field(x, z); if (f.path > -.5 || f.pave > -.8 || f.water > wet || !open(x, z, .6)) continue;
          let s = choose(Math.abs(z)), k = r.range(.88, 1.1) * (.74 + .5 * noise(x * .06 + v * 5, z * .09 + side * 4)); const S = SPECIES[s] || DATE;
          const H = (S.cy + S.ry + S.lump * .5) * k, room = headroom(x, z, S.rx * k) - .5; if (H > room) k *= room / H; if (k < .55) { s = 'olive'; k = r.range(.8, 1.1); }
          if (crag && s === 'tall') k *= .55; const rad = (SPECIES[s] || DATE).rx * k; if (!clearOfCore(x, z, rad + .4) || stood.some(q => Math.hypot(q.x - x, q.z - z) < (q.r + rad) * gap)) continue;
          stood.push({ x, z, r: rad }); add(s, x, f.y - .1, z, k, 0, { w: .4 * r(), col: gl && u9() < .12 ? [.42, 1.0, 1.55] : undefined, tint: way ? way.leaf.map(q => q * 1.12) : dune ? s === 'palm' ? [1, 1, 1] : SAGE : crag ? s === 'tall' ? [.72, .92, .88] : [1.15, 1.2, 1.0] : [1.3, 1.36, 1.1], sy: crag && s === 'tall' ? 1.5 : 1 }); break;
        }
      };
      if (dune) { pass(6.5, () => r.chance(.78) ? 'palm' : 'acacia', .8, -.3); pass(9, () => r.chance(.5) ? 'olive' : 'acacia', 1.15, -.3); pass(7, () => 'mangrove', 1.2, -.1); }        // a palm grove on the sand, olives and thorn trees at its edge
      else if (crag) { pass(9, () => r.chance(.55) ? 'tall' : r.chance(.5) ? 'maple' : 'broad', .62, -.4); pass(6.4, () => { const u = r(); return u < .46 ? 'tall' : u < .72 ? 'maple' : 'olive'; }, .95, -.4); pass(6, () => r.chance(.2) ? 'maple' : 'olive', .9, -.1); }
      else if (fr) {                                         // clumps of round trees standing in meadow
        const clump = (x, z) => noise(x * .045 + v * 3.1, z * .075 + 8) > .47; pass(6.5, () => r.chance(.16) ? 'maple' : 'broad', .74, -.4, clump); pass(5, () => r.chance(.2) ? 'maple' : r.chance(.55) ? 'ficus' : 'olive', .72, -.4, clump); pass(8, () => 'small', 1.3, -.2);
      } else if (ti) {                                       // open ground one can look down on: low trees by the quays, a few at the water
        pass(10, () => r.chance(.7) ? 'small' : 'olive', 1.5, -.1, (x, z) => Math.abs(z) > 23 && noise(x * .05 + v * 3, 4) > .36); pass(13, () => 'mangrove', 1.6, .1, (x, z) => Math.abs(z) < 16 && noise(x * .06 + v, z * .1) > .56);
      } else if (fo) {                                       // single trees on a lawn, clipped round shrubs between
        pass(10, () => r.chance(.07) ? 'maple' : r.chance(.6) ? 'broad' : 'tall', 1.0, -.4); pass(7, () => r.chance(.04) ? 'maple' : 'olive', 1.0, -.3);
      } else if (gl) {                                       // the wood closes overhead
        pass(6.4, () => r.chance(.7) ? 'big' : 'tall', .52, -.3); pass(4.6, () => { const u = r(); return u < .46 ? 'broad' : u < .70 ? 'ficus' : 'tall'; }, .52, -.3); pass(3.6, () => r.chance(.55) ? 'ficus' : 'mangrove', .60, -.05);
      } else {
      pass(7, () => r.chance(.6) ? 'big' : 'broad', .6, -.4);
      pass(5, az => { const u = r(); return u < .4 ? 'broad' : u < .66 ? 'ficus' : u < .84 ? 'tall' : 'olive'; }, .62, -.4);
      pass(3.6, az => r.chance(.05) ? 'maple' : r.chance(.6) ? 'olive' : 'mangrove', .66, -.1); }
      const under = (x, z) => { const f = field(x, z); return smooth(.02, .4, -Math.max(f.path, f.pave)) * smooth(-.1, .5, -f.water) * (open(x, z, .1) ? 1 : 0) * (.55 + .45 * smooth(.12, .34, fbm(x * .25 + v * 3, z * .25))); };
      for (const side of [-1, 1]) skins.push({ o: [-70, 0, side > 0 ? 32 : -2], u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0], w: 140, h: 30, fine: 1.8, max: 1, area: 4200, tile: (s, t) => [s - 70, (side > 0 ? 32 : -2) - t],
        at: (s, t) => { const x = s - 70, z = (side > 0 ? 32 : -2) - t, c = under(x, z), b = fbm(x * .42 + 9, z * .42 + v), k = .5 + .6 * b; if (ti || fo || fr) { const q = c * smooth(fr ? .44 : .52, .70, fbm(x * .16 + v * 3, z * .16 + 20)) * (fo ? .8 : 1), e = way.leaf; return { cover: q, out: field(x, z).y + .02 + q * .5 * b * b * 1.6, tint: [k * e[0], k * e[1], k * e[2]] }; } if (gl) return { cover: c, out: field(x, z).y + .02 + c * .7 * b * b * 1.6, tint: [k * .62, k * .92, k * .70] };
          if (dune) { const q = c * smooth(.60, .74, fbm(x * .16 + v * 3, z * .16 + 20)); return { cover: q, out: field(x, z).y + .02 + q * .4 * b * b * 1.6, tint: [k * 1.35, k * 1.2, k] }; } return { cover: c, out: field(x, z).y + .02 + c * .55 * b * b * 1.6, tint: [k, k, k] }; } });
      for (let i = 0; i < (dune ? 900 : ti ? 2300 : fo ? 1700 : fr ? 2000 : 2600); i++) {
        const x = r.range(-70, 70), z = r.range(-31.8, 31.8), f = field(x, z); if (dune && fbm(x * .16 + v * 3, z * .16 + 20) < r.range(.42, .66)) continue; if (f.path > -.2 || f.pave > -.2 || f.water > -.1 || !open(x, z, 0)) continue;
        const u = r(), e = Math.max(f.path, f.pave);
        if (way && u < (fo ? .07 : ti ? .09 : fr ? .12 : .2) && e < -.7) { const ball = fo && r.chance(.7), k = ball ? r.range(.9, 1.7) : r.range(.6, gl ? 1.9 : 1.5) * (e > -1.6 ? .6 : 1); add(ball ? 'bush' : bushType(x, 0, z < 0 ? -1 : 1), x, f.y - .1, z, k, 0, { sy: ball ? 1.15 : r.range(.7, 1.4), tint: way.leaf }); }
        else if (way) add(u < (gl ? .3 : fo ? .55 : .66) ? 'grass' : 'sprigs', x, f.y - .04, z, r.range(.7, fr ? 1.6 : 1.35), 0, { sy: r.range(.7, 1.2), tint: fr ? [2.0, 1.55, .72] : ti ? [1.05, 1.18, .74] : fo ? [1.15, 1.08, .74] : way.leaf });
        else if (u < .16 && e < -.7) add(r() < .1 ? 'white' : r() < .06 ? 'bloom' : 'bush', x, f.y - .1, z, r.range(.6, 1.7) * (e > -1.6 ? .6 : 1), 0, { sy: r.range(.7, 1.4), tint: dune ? SAGE : undefined });
        else add(u < .4 ? 'grass' : 'sprigs', x, f.y - .04, z, r.range(.7, 1.35), 0, { sy: r.range(.7, 1.2), tint: dune ? [1.9, 1.55, .95] : undefined });
      }
      if (ti) for (let x = -69.5; x < 69.5; x += .34) for (const e of [-1, 1]) {      // reed beds: broad and tall, with openings where one comes to the water
        const g = noise(x * .09 + e * 31 + v * 7, 3.5); if (g < .40) continue;
        const st = pub.streamAt(v, x), z = st.z + e * (st.hw + r.range(-.5, .2 + 3.4 * (g - .3))), f = field(x, z); if (f.path > -.25 || f.pave > -.3 || f.water > .6) continue;
        add('reed', x, f.y - .1, z, r.range(.8, 1.45), 0, { sy: r.range(.85, 1.25), tint: r.chance(.4) ? [1.0, .84, .44] : [.60, .74, .50] });
      }
      for (let x = -69; x < 69; x += .8) for (const e of [-1, 1]) {
        if (noise(x * .23 + e * 31 + v * 7, 3.5) < (ti ? .28 : .5)) continue;
        const st = pub.streamAt ? pub.streamAt(v, x) : { z: 0, hw: 2 }, z = st.z + e * (st.hw + r.range(.05, .7)), f = field(x, z);
        if (f.path > -.2 || f.water > .25) continue; add('reed', x + r.range(-.3, .3), f.y - .1, z, r.range(.45, 1), 0);
      }
    }

    // boulevard and roof beds
    const sun = [1.02, .96, .8];
    for (const bed of p.beds) {
      const k = bed.level, side = bed.side; if (k === 0) continue;
      if (k < 5) {
        carpet(bed, k, { bush: .5, tall: .85, bare: .16 });
        const n = Math.max(2, Math.round((bed.x1 - bed.x0) / 4.2));
        for (let i = 0; i < n; i++) {
          const x = bed.x0 + (i + r.range(.3, .7)) * (bed.x1 - bed.x0) / n, z = side * r.range(33.2, 34), y = bedY(bed, x, z) - .12, u = r(), toBuilding = (side > 0 ? 0 : Math.PI) + r.range(-.18, .18);
          if (way) {
            if (fr) { if (u < .17) add('maple', x, y, side * 33.3, r.range(.5, .66), k, { w: .4 }); else if (u < .56) add('small', x, y, z, r.range(.85, 1.08), k, { w: .5, tint: way.leaf }); else if (u < .68 && clearOfCore(x, 37.5, 3.7)) add('lean', x, y, side * Math.max(33.6, Math.abs(z)), r.range(.8, .95), k, { yaw: toBuilding, w: .4, tint: way.leaf }); }
            else if (ti) { if (u < .5) add('small', x, y, z, r.range(.75, 1), k, { w: .5, tint: way.leaf }); }
            else if (fo) { if (u < .46) add('small', x, y, z, r.range(.8, 1.05), k, { w: .5, tint: way.leaf, sy: 1.1 }); }
            else if (u < .34 && clearOfCore(x, 37.5, 3.7)) add('lean', x, y, side * Math.max(33.6, Math.abs(z)), r.range(.95, 1.15), k, { yaw: toBuilding, w: .4, tint: way.leaf }); else if (u < .96) add('small', x, y, z, r.range(.9, 1.1), k, { w: .5, tint: way.leaf, col: r.chance(.13) ? [.42, 1.0, 1.55] : undefined });
          } else if (dune) { if (u < .42) add('palm', x, y, side * 33.5, r.range(.30, .44), k, { w: .35, tint: [1, 1, 1], sy: r.range(.9, 1.12) }); else if (u < .68) add('small', x, y, z, r.range(.85, 1.15), k, { w: .5, tint: SAGE }); }
          else if (crag) { if (u < .34) add('tall', x, y, side * 33.5, r.range(.3, .5), k, { w: .4, tint: [.72, .92, .88], sy: r.range(1.35, 1.7) }); else if (u < .6 && clearOfCore(x, 33.5, 3)) add('maple', x, y, side * 33.3, r.range(.55, .72), k, { w: .4 }); else if (u < .88) add('small', x, y, z, r.range(.8, 1.05), k, { w: .5, tint: [.9, 1, .95] }); }
          else if (u < (k === 1 ? .28 : .45) && clearOfCore(x, 37.5, 3.7)) add('lean', x, y, side * Math.max(33.6, Math.abs(z)), r.range(.9, 1.1), k, { yaw: toBuilding, w: .4 });
          else if (harbour && u < .7) add('palm', x, y, z, r.range(.36, .42), k, { w: .4, tint: [1, 1, 1] });
          else if (u < .85) add('small', x, y, z, r.range(.8, k === 1 ? .9 : 1.05), k, { w: .5, tint: [.95, 1, 1] });
        }
      } else {
        const outer = Math.abs(bed.z0) > 60 || Math.abs(bed.z1) > 60;
        carpet(bed, 5, { bush: outer ? .05 : .16, tuft: .9, grass: .7, tint: sun, bare: outer ? .62 : .45, high: .25 });
        for (let i = 0, n = Math.round(bed.trees * (outer ? 2.2 : 1.4)); i < n; i++) {
          const x = r.range(bed.x0 + 1.5, bed.x1 - 1.5), z = r.range(bed.z0 + 1.5, bed.z1 - 1.5), u = r(), s = harbour && u < .35 ? 'palm' : u < (outer ? .45 : .3) ? 'acacia' : u < .8 ? 'olive' : 'small';
          if (clearOfCore(x, z, SPECIES[s]?.rx || 3)) add(s, x, bedY(bed, x, z) - .12, z, s === 'palm' ? r.range(.7, 1) : r.range(.75, 1.15), 5, { tint: s === 'palm' ? [1, 1, 1] : sun, w: (outer ? .1 : 0) + .5 * r() });
        }
      }
    }
    // the roof line: loose groves in the outer lawns, just inside the promenade. From the desert only their crowns
    // show over the edge: a dense stand here, two palms there, then nothing for a while.
    const g = rng(v, 5252, harbour ? 1 : 0), mood = v % 3;                      // 0 wooded, 1 a few groups, 2 almost bare
    for (const side of [-1, 1]) for (let x = -70 + g.range(4, 60); x < 66; x += g.range(...[[14, 40], [26, 72], [50, 120]][mood])) {
      const n = mood === 2 ? g.int(1, 3) : g.chance(.35) ? g.int(6, 10) : g.int(2, 5), wide = 1.6 + n * g.range(.8, 1.9), palms = g.chance(.55), tall = g.range(.85, 1.25), stood = [];
      for (let i = 0; i < n * 2 && stood.length < n; i++) {
        const px = x + (g() + g() - 1) * wide, pz = side * g.range(82, 88.6), bed = p.beds.find(b => b.level === 5 && b.side === side && Math.abs(b.z0) > 60 && px > b.x0 + 1.2 && px < b.x1 - 1.2);
        const s = palms ? g.chance(.78) ? 'palm' : 'small' : g.chance(.5) ? 'olive' : g.chance(.6) ? 'acacia' : 'small', gap = s === 'palm' ? 2.1 : SPECIES[s].rx * 1.1;
        if (!bed || !clearOfCore(px, pz, 3) || stood.some(q => Math.hypot(q[0] - px, q[1] - pz) < gap)) continue; stood.push([px, pz]);
        add(s, px, bedY(bed, px, pz) - .12, pz, tall * g.range(.7, 1.15), 5, { w: 0, pin: true, sy: g.range(.88, 1.15), yaw: g() * 6.283, tint: s === 'palm' ? [.95, .95, .95] : sun });
      }
    }

    // bridge gardens and their trailing sides
    const reds = new Set();
    for (const bed of pub.bridgeBeds ? pub.bridgeBeds(v) : []) {
      const k = bed.level; carpet(bed, k, { bush: .5, tall: 1, bare: .14 });
      const fall = bed.bridge !== 'plaza' && (v + k) % 4 === 1;      // some garden bridges are groves in autumn colour
      for (let i = 0; i < bed.trees * (gl ? 1.7 : fo ? .25 : ti ? .6 : 1.3); i++) {
        const x = r.range(bed.x0 + 1, Math.max(bed.x0 + 1.1, bed.x1 - 1)), z = r.range(bed.z0 + 1, bed.z1 - 1), u = r(), s = way ? fr ? u < .17 ? 'maple' : u < .5 ? 'olive' : 'small' : ti ? 'small' : fo ? u < .4 ? 'olive' : 'small' : u < (bed.bridge === 'plaza' ? .5 : .16) ? 'ficus' : u < .5 ? 'olive' : 'small' : bed.bridge === 'plaza' && u < .4 ? 'ficus' : u < (fall ? .7 : .1) ? 'maple' : u < .62 ? 'olive' : 'small';
        if (Math.abs(x) < 11 + SPECIES[s].rx) continue; add(s, x, bed.y - .15, z, r.range(.72, 1), k, { w: .5 * r(), ...(way && { tint: way.leaf }) });
      }
      const head = e => { const b = p.bridges.find(q => q.level === k && Math.abs((bed.x0 + bed.x1) / 2 - q.x) < q.w / 2 + 1), id = `${k}|${b?.x}|${e}`; if (!b || b.kind === 'slim' || (e > 0 ? bed.z1 < 14 : bed.z0 > -14) || reds.has(id) || (v + k) % 3 === (e > 0 ? 0 : 1)) return false; reds.add(id); return true; };
      if (fo) for (const e of [-1, 1]) { if (!head(e)) continue; const x = (bed.x0 + bed.x1) / 2, z = e > 0 ? bed.z1 - 2.4 : bed.z0 + 2.4; if (bed.x1 - bed.x0 > 2 && Math.abs(x) > 14.4) add('maple', x, bed.y - .15, z, r.range(.74, .92), k, { w: .2 * r() }); }      // one red tree at each bridge head
      if (gl) for (const q of bed.edge ? [bed.edge] : [-1, 1]) { const x = q > 0 ? bed.x1 - .45 : bed.x0 + .45; for (let z = bed.z0 + .7; z < bed.z1 - .5; z += .95) { if (noise(z * .21 + v * 3 + q * 9, k * 5.1 + bed.x0) < .36) continue; add(r.chance(.08) ? 'white' : 'bush', x, bed.y - .15, z, r.range(.95, 1.2), k, { sy: r.range(1.7, 2.3), w: .35 * r(), tint: way.leaf }); } }      // hedges on both hands, with gaps to look out
      else if (bed.edge) { const x = bed.edge > 0 ? bed.x1 - .35 : bed.x0 + .35; for (let z = bed.z0 + 1; z < bed.z1 - .6; z += 1.25) add(bushType(z * 1.3, k * 100, bed.edge), x, bed.y - .1, z, r.range(.8, 1.15), k, { sy: r.range(.9, 1.5), w: .4 * r() }); }
    }
    /**
     * A curtain over an edge: a thick blanket of very uneven length, masses of leaves along its head, loose strands at its foot.
     * (x, z) is one end, dir the unit direction along the edge, out the outward normal in plan.
     */
    const spill = (x, y, z, dir, face, w, level, len, room, seed, thick = .55) => {
      const long = s => { const n = fbm(s * .16 + seed * 3.7, seed + 2) * .72 + noise(s * .9 + seed, seed * 2) * .28; return Math.max(0, Math.min(room, len * smooth(.24, .85, n) * 1.7)); };
      const H = Math.min(room, len * 1.7), X = s => x + dir[0] * s, Z = s => z + dir[1] * s, a = s => X(s) + Z(s);
      const flip = dir[0] * face[1] - dir[1] * face[0] < 0;       // keep u x v along the outward normal, v pointing down
      const at = (s, t) => { const L = long(s); if (L < .2) return null; const q = t / L, xx = a(s), yy = y - t, b = fbm(xx * .42 + seed, yy * .3), side = smooth(0, .5, Math.min(s, w - s) + .15), d = drift(v, xx, yy, face[0] + face[1]), k = .28 + .35 * b + 1.1 * b * b;
        return { cover: side * (1.02 - .1 * q - smooth(.55, 1.05, q)), out: (.08 + thick * (.25 + 1.3 * b) * (1 - .55 * q)) * side, bloom: d?.amt || 0, hue: HUES[d?.kind], tint: way ? way.leaf.map(q => q * k * .88) : [k, k, k] }; };
      skins.push({ o: flip ? [X(0), y + .15, Z(0)] : [X(w), y + .15, Z(w)], u: flip ? [dir[0], 0, dir[1]] : [-dir[0], 0, -dir[1]], v: [0, -1, 0], n: [face[0], 0, face[1]], w, h: H, fine: 1.5, max: 1, area: w * H, tile: (s, t) => [a(flip ? s : w - s), t - y], at: (s, t) => at(flip ? s : w - s, t) });
      const yaw = Math.atan2(face[0], face[1]);
      for (let s = .8; s < w - .4; s += r.range(1, 3)) { const L = long(s); if (L < .5) continue; const k = r.range(.4, 1.1) * Math.min(1, .55 + L * .15), sy = r.range(.9, 1.35), off = .92 * k;   // hung outside the edge, crest at most a hand above it: walks stay clear
        add(bushType(a(s), y, face[0] + face[1]), X(s) + face[0] * off, y + .2 - 1.3 * k * sy - r.range(0, .4) * k, Z(s) + face[1] * off, k, level, { sy, w: .3 + .7 * r() }); }
      for (let s = 1.6; s < w - 1; s += r.range(3, 5)) { const L = long(s); if (L < 1.4 || r.chance(.25)) continue; const n = L > 6.5 ? r.int(5, 7) : L > 3.4 ? r.int(2, 4) : r.int(0, 1), h = Math.min(room, L * r.range(.9, 1.3)); add('vine' + n, X(s) + face[0] * (.3 + thick * .5), y - .1, Z(s) + face[1] * (.3 + thick * .5), 1, level, { yaw, sy: h / CURTAIN[n], w: .2 + .8 * r() }); }
    };
    for (const b of p.bridges) for (const e of [-1, 1]) spill(b.x + e * (b.w / 2 + .1), b.level * 100 - .15, -23, [0, 1], [e, 0], 46, b.level, way ? (b.kind === 'slim' ? [2.8, 1.2, .5, 5][RG.indexOf(reg)] : [5, 1.9, 1.6, 8][RG.indexOf(reg)]) : b.kind === 'slim' ? 3.4 : 5, gl ? 13 : 9, v + e * .37 + b.level * 1.7, .5);
    // deck fascias, in drifts with bare stretches between
    for (let k = 1; k <= (park ? 3 : 5); k++) for (const side of [-1, 1]) for (const [x0, x1] of [[-70, -13.5], [13.5, 70]]) {
      let a = x0; const cuts = p.bridges.filter(b => b.level === k && b.x + b.w / 2 > x0 && b.x - b.w / 2 < x1).sort((q, w) => q.x - w.x).map(b => [b.x - b.w / 2 - 1.4, b.x + b.w / 2 + 1.4]);
      const steel = fo && mass.characterOf?.(v, side, x0 > 0 ? 1 : -1) === 'F', hang = way ? fr ? 4.6 : ti ? 2.2 : fo ? steel ? 0 : 2.8 : 7 : 4.6;      // nothing hangs below the metal walls
      for (const [c0, c1] of [...cuts, [x1, x1]]) { if (hang && c0 - a > 2) spill(a, k * 100 - .2, side * (EDGE - .2), [1, 0], [0, -side], c0 - a, k, hang, 11, v * 1.3 + k * 2.1 + side * .7 + (x0 > 0 ? 0 : 5) + a * .01, .5); a = Math.max(a, c1); }
    }

    // the troughs outside the railings of the decks are full there, not a card here and a card there
    if (way) for (let k = 1; k < 5; k++) for (const side of [-1, 1]) for (const g of edgeSteps(v, k, side)) if (g.green) for (let x = g.x0 + .5; x < g.x1 - .3; x += r.range(.5, gl ? .85 : 1.7)) {
      const gr = r.chance(gl ? .25 : .45); if (gr) add('grass', x, k * 100 + .28, side * (25.86 - g.p * r.range(.2, .8)), r.range(.8, 1.3), k, { sy: r.range(.8, 1.2), tint: way.leaf }); else add(bushType(x, k * 100, side), x, k * 100 + .22, side * (25.86 - g.p * .5), r.range(.38, .7), k, { sy: r.range(.8, 1.4), w: .1 + .9 * r() });
    }

    if (park) for (const q of plantsOf(v - PARK.first)) add(q.p, q.x, q.y, q.z, q.k, 4, { sy: q.sy, tint: q.tint, w: q.w });
    // building terraces become small parks; ledges spill
    const get = fn => { try { return fn ? fn(v) || [] : []; } catch { return []; } };
    for (const t of get(bld.terraces)) {
      const y = t.y, level = t.level ?? Math.floor(y / 100); if (y === undefined || (harbour && level === 0) || !(t.w > 1 && t.d > 1)) continue;
      const bed = { x0: t.x - t.w / 2, x1: t.x + t.w / 2, z0: t.z - t.d / 2, z1: t.z + t.d / 2, y, level, side: Math.sign(t.z) };
      carpet(bed, level, { bush: .13, tall: 1.2, tuft: .25, bare: .26 });
      for (let i = 0, n = Math.min(5, Math.floor(t.w * t.d / 34 + r())); i < n; i++) {
        const x = r.range(bed.x0 + .8, bed.x1 - .8), z = r.range(bed.z0 + .8, bed.z1 - .8), s = way ? fr ? r.chance(.17) ? 'maple' : r.chance(.3) ? 'olive' : 'small' : ti ? 'small' : fo ? r.chance(.05) ? 'maple' : r.chance(.5) ? 'olive' : 'small' : t.d > 7 && r.chance(.4) ? 'ficus' : r.chance(.3) ? 'olive' : 'small' : dune ? r.chance(.5) ? 'olive' : 'small' : crag ? r.chance(.3) ? 'maple' : r.chance(.3) ? 'tall' : r.chance(.5) ? 'olive' : 'small' : t.d > 7 && r.chance(.25) ? 'ficus' : r.chance(.07) ? 'maple' : r.chance(.5) ? 'olive' : 'small', rad = SPECIES[s].rx, edge = Math.abs(t.z) - t.d / 2;
        if (!clearOfCore(x, z, rad) || (edge < 44 && Math.abs(x) - rad < 11) || edge < 13) continue; add(s, x, y - .12, z, r.range(.7, 1.05) * (s === 'tall' ? .5 : 1), level, { w: .25 + .7 * r(), tint: way ? way.leaf : s === 'tall' ? [.72, .92, .88] : dune ? SAGE : undefined, sy: s === 'tall' ? 1.5 : 1 });
      }
    }
    // the lower lips of the long frames: a low hedge in the trough and a short fringe over it
    for (const e of fr ? get(() => drawerEdges(v)) : []) for (const [a, b] of Math.abs(e.z) < 46 ? [[e.x0, Math.min(e.x1, -12)], [Math.max(e.x0, 12), e.x1]] : [[e.x0, e.x1]]) {
      if (b - a < 2) continue; if (harbour && e.level === 0) continue; const sg = Math.sign(e.z);
      spill(a, e.y - .05, e.z - sg * .36, [1, 0], [0, -sg], b - a, e.level, 1.1, 3.4, v * 1.9 + e.y * .37 + a * .07, .3);
      for (let x = a + .6; x < b - .4; x += r.range(1.1, 2.6)) add(bushType(x, e.y, sg), x, e.y - .1, e.z, r.range(.42, .75), e.level, { sy: r.range(.8, 1.3), w: .25 + .75 * r() });
    }
    for (const l of get(bld.ledges)) {
      const { x0, x1, y, z, level } = l; if (harbour && level === 0) continue; const sg = Math.sign(z) || 1;
      for (const [a, b] of Math.abs(z) < 44 ? [[x0, Math.min(x1, -13)], [Math.max(x0, 13), x1]] : [[x0, x1]]) {
        if (b - a < 1.6 || Math.abs(z) < 12) continue; const room = Math.min(17, y - level * 100 - (Math.abs(z) < 44 ? 14 : 2)); if (room < 1.2) continue;
        // whole stretches of wall are clad from ledge to ledge
        const rich = noise((a + b) * .02 + v * 13 + sg * 7, y * .028); if (rich < (way ? fr ? .30 : ti ? .50 : gl ? .12 : mass.characterOf?.(v, sg, a < 0 ? -1 : 1) === 'F' ? .74 : .5 : dune ? .5 : .2)) continue;
        spill(a, y - .1, z - sg * .12, [1, 0], [0, -sg], b - a, level, rich > .42 ? 11 : 5, room, v + y * .013 + a * .11, rich > .42 ? 1 : .6);
      }
    }
    // what has taken root on the granite: wherever the rock steps back above a point there is a ledge
    if (crag) for (const o of outcropsOf(v)) for (let i = 0, n = Math.round((o.x1 - o.x0) * (o.y1 - o.y0) * .09); i < n; i++) {
      const x = r.range(o.x0 + 2, o.x1 - 2), y = r.range(o.y0 + 3, o.y1 - 3), a = rockD(o, x, y), b = rockD(o, x, y + .9); if (a > 50 || b - a < .75) continue;
      const u = r(), big = b - a > 1.5 && y < o.y1 - 9; add(big && u < .16 ? 'maple' : big && u < .42 ? 'tall' : u < .62 ? 'bush' : u < .74 ? 'autumn' : 'sprigs', x, o.level * 100 + y + .2, o.side * (a + .6), big && u < .42 ? r.range(.22, .42) : r.range(.6, 1.3), o.level, { w: .2 + .6 * r(), tint: [.85, 1, .85], sy: big && u >= .16 && u < .42 ? 1.5 : 1 });
    }
    // living walls: continuous ivy, 10-30 m across, over the clad cuboids of the massing
    const garden = crag ? .11 : dune ? .17 : [3, 7, 11].includes(v % 12) ? -.07 : 0, U_ = mass.USE || {};
    /** one ivy face: origin at its foot, u along it, n outward; the clad faces carry cuboids up to 2.4 m proud, so the mat stands well off */
    const ivy = (o, u, n, w, h, level, side, thr, stand) => {
      const xz = s => o[0] + u[0] * s + (o[2] + u[2] * s) * .8;
      const at = (s, t) => {
        const x = xz(s), y = o[1] + t, f = fbm(x * .05 + v * 17 + side * 9, y * .042), b = fbm(x * .3 + v, y * .24 + 8), rim = Math.min(s, w - s, t + .3, h - t);
        const cov = smooth(thr - .05, thr + .07, f) * smooth(-.1, 1.3, rim + (b - .5) * 1.8), d = drift(v, x, y, side), k = .3 + 1.15 * b * b + .2 * b;
        return { cover: cov, out: .15 + cov * (stand + 2.4 * b * b) * smooth(-.6, 1.2, rim), bloom: d?.amt || 0, hue: HUES[d?.kind], tint: way ? [k * way.leaf[0] * .86, k * way.leaf[1] * .86, k * way.leaf[2] * .9] : [k * (.9 + .2 * f), k, k * 1.04] };
      };
      let any = false; for (let i = 0; i < 9 && !any; i++) any = at(w * ((i % 3) + .5) / 3, h * (Math.floor(i / 3) + .5) / 3).cover > .3; if (!any) return;
      skins.push({ o, u, v: [0, 1, 0], n, w, h, fine: 1.75, max: 2, area: w * h, tile: (s, t) => [xz(s), o[1] + t], at });
      for (let i = 0, m = Math.round(w * h * .04 + r() * .8); i < m; i++) { const s = r.range(.3, .7) * w + r.range(-.4, .4) * (w - 1.2), t = r.range(.4, h - .4), a = at(s, t); if (a.cover < .8) continue; add(a.bloom > r() ? (a.hue === HUES.magenta ? 'bloom' : 'autumn') : 'bush', o[0] + u[0] * s + n[0] * a.out * .8, o[1] + t - .5, o[2] + u[2] * s + n[2] * a.out * .8, r.range(.7, 1.6), level, { sy: r.range(.9, 1.5), w: .3 + .7 * r() }); }
    };
    const own = c => !way ? 0 : fr ? c.style === 'Q' ? -.12 : .16 : ti ? .17 : c.style === 'W' ? .04 : .16;
    /** The still walls of the Red Foothills: ivy in long narrow strips from the top of a shaft downwards, bare concrete between. */
    const strips = (c, L, side) => {
      const w = c.x1 - c.x0, h = c.y1 - c.y0; if (c.style === 'F' || !(c.use === U_.CLAD || c.use === U_.METAL) || c.fixed || w < 3.4 || h < 9 || c.d > 62 || c.y0 < 13) return;
      for (let x = c.x0 + r.range(.3, 2.2); x < c.x1 - 2; x += r.range(6, 11)) {
        const sw = Math.min(r.range(2, 4.2), c.x1 - .2 - x), len = Math.min(h - .4, r.range(18, 52)), top = c.y1 - r.range(0, 2); if (r.chance(.16) || sw < 1.6) { x += sw; continue; }
        const y0 = Math.max(c.y0 + .2, top - len), H = top - y0, sd = v * 7 + x, o = [side > 0 ? x + sw : x, L.k * 100 + y0, side * c.d];
        skins.push({ o, u: [side > 0 ? -1 : 1, 0, 0], v: [0, 1, 0], n: [0, 0, -side], w: sw, h: H, fine: 1.75, cols: 4, max: 2, area: 61, tile: (s, t) => [x + s, o[1] + t],
          at: (s, t) => { const q = s / sw, y = o[1] + t, b = fbm(s * .5 + sd, y * .24 + 8), rim = Math.min(q, 1 - q) * sw, foot = smooth(0, .22, t / H - .16 * noise(s * 1.1 + sd, 3)), d = drift(v, x + s, y, side), k = .34 + 1.05 * b * b + .2 * b, e = way.leaf;
            return { cover: smooth(-.25, .55, rim + (b - .5) * 1.1) * foot, out: .15 + (.95 + .9 * b) * smooth(-.1, .9, rim) * foot, bloom: d?.amt || 0, hue: HUES[d?.kind], tint: [k * e[0] * .85, k * e[1] * .85, k * e[2] * .85] }; } });
        for (let t = r.range(1, 3); t < H - 1; t += r.range(2.2, 5)) add(r.chance(.14) ? 'autumn' : 'bush', x + sw / 2 + r.range(-.3, .3) * sw, o[1] + t - .5, o[2] - side * .9, r.range(.7, 1.15), L.k, { sy: r.range(1, 1.5), w: .3 + .7 * r(), tint: way.leaf });
        x += sw;
      }
    };
    const clothe = c => c.bare || (gl && c.pal === 1) ? null : c.use === U_.CLAD || c.use === U_.BLIND ? 0 : c.use === U_.METAL ? .07 : c.use === U_.GLASS || c.use === U_.PORTAL || c.use === U_.VOID || c.use === U_.SHOP ? null : .16;
    for (const L of levels) {
      if (harbour && L.k === 0) continue; const side = L.side;
      for (const c of L.cells) {
        if (fo) { strips(c, L, side); continue; }
        const w = c.x1 - c.x0, y0 = Math.max(c.y0, c.d < 44 ? 14.3 : 3), h = c.y1 - y0, more = clothe(c);
        if (more === null || w < 1.9 || h < 3 || c.d > 62 || c.d < 13 || (c.d < 47 && c.x1 > -11.6 && c.x0 < 11.6)) continue;
        ivy([side > 0 ? c.x1 : c.x0, L.k * 100 + y0, side * c.d], [side > 0 ? -1 : 1, 0, 0], [0, 0, -side], w, h, L.k, side, (.33 + garden + more + own(c)) + (c.d > 50 ? .05 : 0), more ? .5 : 1.2);
      }
      // the flanks are what one sees looking along the canyon
      for (const f of L.sides || []) {
        const y0 = Math.max(f.y0, f.d0 < 44 ? 14.3 : 3), h = f.y1 - y0, w = f.d1 - f.d0, more = clothe(f.c); if (fo || more === null || f.blank || w < 1.4 || h < 3 || f.d0 < 13 || f.d1 > 66 || (f.d0 < 47 && Math.abs(f.x) < 13)) continue;
        ivy([f.x, L.k * 100 + y0, side * f.d0 * (side * -f.nx > 0 ? 1 : 0) + side * f.d1 * (side * -f.nx > 0 ? 0 : 1)], [0, 0, -f.nx], [f.nx, 0, 0], w, h, L.k, side + 2, .35 + garden + Math.min(more, .07) + own(f.c), more ? .3 : .8);
      }
    }
    return out;
  }

  // ------------------------------------------------------------ drawing a bay
  const q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
  function standIns(list, near, grow = 1) {
    const M = [], C = [], A = [];
    for (const t of list) {
      const far = near ? tiersOf(t.p).far : 0;
      if (t.p.startsWith('vine')) {
        const n = +t.p[4], len = CURTAIN[n], mid = (1 - len - .1) / 2; m4.compose(v3.set(t.x, t.y + mid * t.sy, t.z), q4.setFromEuler(e3.set(0, t.yaw, 0)), s3.set(2.7 * grow, (len + 1.1) / 2 * t.sy, 1));
        M.push(...m4.elements); C.push(...t.col); A.push(PLANAR + n, far, mid * t.sy, 0); continue;
      }
      // the card stands where the picture was framed: about the middle of the plant, at the plant's own size
      const P = PIC[t.p], k = t.k * (t.pin ? Math.min(grow, 1.1) : grow), off = P.cz * t.k, up = P.cy * t.k * t.sy;
      m4.compose(v3.set(t.x + Math.sin(t.yaw) * off, t.y + up, t.z + Math.cos(t.yaw) * off), q4.setFromEuler(e3.set(0, t.yaw, 0)), s3.set(P.R * k, P.R * k * t.sy, P.R * k));
      M.push(...m4.elements); C.push(t.col[0] * P.tone, t.col[1] * P.tone, t.col[2] * P.tone); A.push(P.i, far, up, off);
    }
    return M.length ? { geometry: impostorQuad(new Float32Array(A)), ...imp, matrices: new Float32Array(M), colors: new Float32Array(C), cast: true, receive: true } : null;
  }

  // Blankets take a while to work out, so the ones needed next are made ahead, a few milliseconds a frame.
  const blankets = new Map(), coarse = density > .9 ? 1 : density > .5 ? 1.4 : 1.9;
  function blanket(v, kind, lod, ms = Infinity) {
    const id = `${v}|${kind}|${lod}`; let j = blankets.get(id); if (!j) blankets.set(id, j = { i: 0, b: skinBuilder(), g: undefined }); if (j.g !== undefined) return j.g;
    const { skins } = site(v, kind), cell = [1, 2.1, 6][lod] * coarse, least = [0, 14, 60][lod], t0 = performance.now();
    while (j.i < skins.length) { const s = skins[j.i++]; if (s.max >= lod && s.area > least) j.b.sheet({ ...s, cell: s.fine * cell }); if (performance.now() - t0 > ms) return undefined; }
    j.g = j.b.build(); j.b = null; if (j.g) j.g.userData.shared = true; return j.g;
  }
  function ahead() {
    const c = bayAt(ctx.player.X), [a, b] = ctx.q.lod;
    for (const [d, lod] of [[a + 1, 0], [b + 1, 1]]) for (const i of [c + d, c - d]) { if (i < 0 || i >= BAYS || kindOf(i) === 'gate') continue; const v = variantOf(i), k = kindOf(i); if (blankets.get(`${v}|${k}|${lod}`)?.g === undefined) { blanket(v, k, lod, 2); return; } }
  }

  function buildVariant(v, lod, kind) {
    if (kind === 'gate') return null;
    const { items } = site(v, kind), meshes = [], keep = [1, .62, .3, .1][lod], small = [1, .4, .12, 0][lod];
    const list = items.filter(t => !TUFTS.has(t.p) && (t.pin || t.w < (SPECIES[t.p]?.foot ? small : keep)));
    const m = standIns(list, lod === 0, [1, 1.06, 1.25, 1.5][lod]); if (m) { m.cast = lod < 3; meshes.push(m); }
    if (lod < 3) {
      const g = blanket(v, kind, lod); if (g) meshes.push({ geometry: g, material: skinMat, cast: false, receive: true });
    }
    return { meshes };
  }

  function plant(list, lod) {
    const thin = i => ((i * 2654435761) >>> 0) / 4294967296, meshes = [], by = new Map();
    const all = list.map((p, i) => ({ p: !p.type || p.type === 'date_palm' || p.type === 'palm' ? 'palm' : SPECIES[p.type] ? p.type : 'mangrove', x: p.x, y: p.y ?? 0, z: p.z, yaw: p.yaw ?? thin(i + 7) * 6.283, k: p.s ?? p.scale ?? .85 + thin(i) * .3, sy: 1, col: [.9 + .2 * thin(i + 3), 1, 1] }));
    if (lod > 1) { const m = standIns(all, false); return m ? { meshes: [{ ...m, cast: false }] } : null; }
    for (const t of all) { const key = t.p === 'palm' ? 'palm' : t.p + (lod || list.length > 14 ? 1 : 0); if (!by.has(key)) by.set(key, []); by.get(key).push(t); }
    for (const [key, ts] of by) {
      const matrices = new Float32Array(ts.length * 16), colors = new Float32Array(ts.length * 3);
      ts.forEach((t, i) => { m4.compose(v3.set(t.x, t.y, t.z), q4.setFromEuler(e3.set(0, t.yaw, 0)), s3.set(t.k, t.k, t.k)).toArray(matrices, i * 16); colors.set(t.col, i * 3); });
      for (const p of key === 'palm' ? palm.map(q => q.far) : [{ geometry: geo(key), ...leafMat }]) meshes.push({ geometry: p.geometry, material: p.material, depthMaterial: p.depthMaterial, matrices, colors, cast: true, receive: true });
    }
    return meshes.length ? { meshes } : null;
  }

  // palms where the marina asks for them (absolute X)
  let spots = null;
  function buildBay(i, lod) {
    if (!marina.palmSpots || kindOf(i) === 'std') return null;
    spots ??= marina.palmSpots() || [];
    const here = spots.filter(p => Math.round((p.X ?? p.x) / BAY) === i).map(p => ({ ...p, x: (p.X ?? p.x) - i * BAY }));
    return here.length ? plant(here, Math.min(lod, 3)) : null;
  }

  const near = createNear(ctx, site, tiersOf, nearProto, t => t.p.startsWith('vine') ? 0 : (PIC[t.p]?.R || 0) * t.k); near.setReach(82 * D);
  api = { name: 'greenery', buildVariant, buildBay, plantAt: plant, update: () => { near.update(); if (!ctx.shot) ahead(); }, near, pics, site };
  return api;
}
