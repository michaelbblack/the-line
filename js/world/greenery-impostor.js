// Stand-ins for distant plants. Every species is photographed once at load from 8
// sides and 4 heights (colour with its baked occlusion, and normals); far plants are
// then two triangles that turn to the viewer and are lit like the real tree.
// Hanging curtains are flat already, so they get one frontal picture each.
// A stand-in takes over from the very plant it was photographed from, so it has to agree
// with it in place, size and tone: each species has its own pictures, and the light
// a crown takes from itself, which a flat card cannot, is put back in the shader.
import * as THREE from 'three';
import { U, patch } from '../core/shared.js';
import { coverageTexture } from './greenery-atlas.js';

const GRID = 16, ROWS = 32, YAWS = 8, PITCH0 = -30, PITCH1 = 34, D2R = Math.PI / 180;   // the sheet is GRID frames wide and ROWS high: two rows a species, the last two for curtains
const CURTAINS = ROWS - 2, TONES = 16, UVS = `vec2(${1 / GRID}, ${1 / ROWS})`;
/**
 * Share of its change-over distance across which a plant cross-fades into its next version: the fine tree into the
 * coarse one over the last NEAR of the way, the coarse one into its stand-in over the last FAR (5 and 8 m for a tree
 * at medium quality). Both versions are drawn there, each on the pixels the other leaves out.
 */
export const FADE = { near: .22, far: .16 };
/** GLSL factor 1..1.12 on the distance of a plant standing at o, so that neighbours change over at different times. Repeats every 140 m, so a moved origin alters nothing. */
export const JITTER = o => `(1.06 + .06 * sin(${o}.x * 3.725031 + ${o}.z * 5.3))`;
export const PLANAR = 100;                 // species numbers from here on are flat curtains

const VERT = /* glsl */`attribute vec2 aWind; varying vec2 vU; varying vec3 vN, vC; varying float vW;
void main(){ vU = uv; vN = normal; vW = step(.01, aWind.y);
  #ifdef USE_COLOR
    vC = color;
  #else
    vC = vec3(1.);
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const FRAG = /* glsl */`layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oNor;
uniform sampler2D map; uniform float cut; uniform vec3 tint; varying vec2 vU; varying vec3 vN, vC; varying float vW;
void main(){ vec4 t = texture(map, vU); if (t.a < cut) discard; vec3 c = clamp(t.rgb * tint * vC, 0., 1.);
  oCol = vec4(mix(pow(c, vec3(1. / 2.4)) * 1.055 - .055, c * 12.92, vec3(lessThanEqual(c, vec3(.0031308)))), 1.);
  oNor = vec4(normalize(vN) * .5 + .5, vW); }`;   // alpha: leaf 1, wood 0

/**
 * species: [{ parts: [{ geometry, map, cut, tint? }], cy, cz, R, thin? }] at most 15: a sphere of radius R about (0, cy, cz) is framed;
 * thin 0..: how much of a texel leaves must cover before it counts (0: half of it), for kinds whose stand-in came out denser than the plant.
 * curtains: [{ parts, w, y0, y1 }] at most 8, seen from +z.
 * Returns { map, normalMap }: `size` wide and twice as high; the normals at half that, since they vary slowly. The alpha of the
 * normals says what was photographed: 1 leaf, 0 wood.
 */
export function bake(renderer, species, curtains, size) {
  // the sheet has two rows for each kind and the shader one tone entry: one kind too many would be drawn over the curtains without a word
  if (species.length > (ROWS - 2) / 2 || species.length > TONES - 1 || curtains.length > GRID / 2) throw new Error(`greenery: the stand-in sheet holds ${Math.min((ROWS - 2) / 2, TONES - 1)} kinds of plant and ${GRID / 2} curtains, asked for ${species.length} and ${curtains.length}`);
  const F = size / GRID, high = F * ROWS, SS = 2, col = new Uint8Array(size * high * 4), nor = new Uint8Array(size * high * 4);
  for (let i = 0; i < nor.length; i += 4) { nor[i] = 128; nor[i + 1] = 210; nor[i + 2] = 128; nor[i + 3] = 255; }
  const rt = new THREE.WebGLRenderTarget(F * SS * YAWS, F * SS * 4, { count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 100);
  const was = { rt: renderer.getRenderTarget(), color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), auto: renderer.autoClear, shadow: renderer.shadowMap.enabled };
  renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.shadowMap.enabled = false; rt.scissorTest = true;
  const mats = new Map(), show = parts => {
    scene.clear();
    for (const p of parts) {
      const key = p.map.uuid + !!p.geometry.attributes.color; let m = mats.get(key);
      if (!m) mats.set(key, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, vertexColors: !!p.geometry.attributes.color, fog: false,
        uniforms: { map: { value: p.map }, cut: { value: p.cut }, tint: { value: p.tint || new THREE.Color(1, 1, 1) } } }));
      scene.add(new THREE.Mesh(p.geometry, m));
    }
  };
  const shoot = (x, y, w, h, l, r, b, t, pos, look) => {
    cam.left = l; cam.right = r; cam.bottom = b; cam.top = t; cam.position.copy(pos); cam.lookAt(look); cam._reversedDepth = renderer.capabilities.reversedDepthBuffer === true; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    rt.viewport.set(x, y, w, h); rt.scissor.set(x, y, w, h); renderer.setRenderTarget(rt); renderer.render(scene, cam);
  };
  /** average SS x SS texels of the target into the atlas */
  const fetch = (w, h, place, thin = 0) => {
    const a = new Uint8Array(w * h * 4), b = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, a, undefined, 0); renderer.readRenderTargetPixels(rt, 0, 0, w, h, b, undefined, 1);
    for (let y = 0; y < h; y += SS) for (let x = 0; x < w; x += SS) {
      let n = 0; const s = [0, 0, 0, 0, 0, 0, 0];
      for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const q = ((y + j) * w + x + i) * 4; if (a[q + 3] < 128) continue; n++; for (let k = 0; k < 3; k++) { s[k] += a[q + k]; s[k + 3] += b[q + k]; } s[6] += b[q + 3]; }
      if (!n) continue; const [ax, ay] = place(x / SS, y / SS), o = (ay * size + ax) * 4;
      for (let k = 0; k < 3; k++) { col[o + k] = s[k] / n; nor[o + k] = s[k + 3] / n; } nor[o + 3] = s[6] / n; col[o + 3] = 255 * Math.max(0, n / (SS * SS) - thin) / (1 - thin);
    }
  };
  /**
   * Small pictures average their light and shade away: deepen both around the mean of the last frames drawn.
   * The pictures hold display values, so that alone would brighten them (a crown with deep shade by a quarter and more):
   * the result is scaled back until it reflects as much light as the leaves that were photographed.
   */
  const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
  const deepen = (x0, y0, w, h) => {
    const L = o => col[o] * .3 + col[o + 1] * .6 + col[o + 2] * .1, light = o => LIN[col[o]] * .3 + LIN[col[o + 1]] * .6 + LIN[col[o + 2]] * .1; let m = 0, n = 0, was = 0, now = 0;
    const each = f => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const o = (y * size + x) * 4; if (col[o + 3] > 60 && nor[o + 3] > 127) f(o); } };   // leaves only: bark keeps its tone
    // the empty texels beside a stem say wood as well, or the smaller copies of the sheet would let leaf light on to it
    for (let y = y0; y < y0 + h; y++) for (let x = x0 + 1; x < x0 + w - 1; x++) { const o = (y * size + x) * 4; if (col[o + 3] && nor[o + 3] < 128) for (const e of [-8, -4, 4, 8]) if (!col[o + e + 3]) nor[o + e + 3] = 0; }
    each(o => { m += L(o); was += light(o); n++; }); m /= n || 1;
    each(o => { const k = Math.min(1.7, Math.pow((L(o) + 4) / m, .55)); for (let i = 0; i < 3; i++) col[o + i] = Math.min(255, col[o + i] * k); now += light(o); });
    const g = Math.pow(was / (now || 1), 1 / 2.2); if (g < 1) each(o => { for (let i = 0; i < 3; i++) col[o + i] *= g; });
  };
  const pos = new THREE.Vector3(), look = new THREE.Vector3();
  species.forEach((s, n) => {
    show(s.parts); look.set(0, s.cy, s.cz || 0);
    for (let j = 0; j < 4; j++) for (let i = 0; i < YAWS; i++) {
      const az = i / YAWS * 2 * Math.PI, el = (PITCH0 + PITCH1 * j) * D2R; pos.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).multiplyScalar(50).add(look);
      shoot(i * F * SS, j * F * SS, F * SS, F * SS, -s.R, s.R, -s.R, s.R, pos, look);
    }
    fetch(rt.width, rt.height, (x, y) => { const f = Math.floor(y / F) * YAWS + Math.floor(x / F); return [(f % GRID) * F + x % F, (n * 2 + Math.floor(f / GRID)) * F + y % F]; }, s.thin || 0); deepen(0, n * 2 * F, size, 2 * F);
  });
  curtains.forEach((c, n) => {
    show(c.parts); const w = F * SS * 2, m = (c.y0 + c.y1) / 2; look.set(0, m, 0); pos.set(0, m, 50); shoot(0, 0, w, w, -c.w / 2, c.w / 2, c.y0 - m, c.y1 - m, pos, look);
    fetch(w, w, (x, y) => [n * 2 * F + x, CURTAINS * F + y]); deepen(n * 2 * F, CURTAINS * F, 2 * F, 2 * F);
  });
  renderer.setRenderTarget(was.rt); renderer.setClearColor(was.color, was.alpha); renderer.autoClear = was.auto; renderer.shadowMap.enabled = was.shadow;
  rt.dispose(); mats.forEach(m => m.dispose());
  const map = coverageTexture(col, size, GRID, true, high), w2 = size / 2, h2 = high / 2, half = new Uint8Array(w2 * h2 * 4);
  for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const o = (y * w2 + x) * 4, a = (y * 2 * size + x * 2) * 4, b = a + size * 4; for (let k = 0; k < 4; k++) half[o + k] = (nor[a + k] + nor[a + 4 + k] + nor[b + k] + nor[b + 4 + k] + 2) >> 2; }
  const normalMap = new THREE.DataTexture(half, w2, h2, THREE.RGBAFormat);
  normalMap.magFilter = THREE.LinearFilter; normalMap.minFilter = THREE.LinearMipmapLinearFilter; normalMap.generateMipmaps = true; normalMap.needsUpdate = true;
  return { map, normalMap };
}

const VPARS = /* glsl */`
uniform vec4 uGreenEye; attribute vec4 aInst; varying vec4 vImp; varying vec3 vRot; varying float vFade;`;
const PLACE = /* glsl */`
{
  mat4 gm = modelMatrix * instanceMatrix; mat3 m3 = mat3(gm); vec3 o = gm[3].xyz, W; float S = length(m3[0]);
  bool ortho = projectionMatrix[3][3] > .5; vec2 q = position.xy;
  vRot = vec3(m3[0].x / S, -m3[0].z / S, aInst.x); vImp = vec4(q * .5 + .5, 0., 0.);
  if (aInst.x < 99.) {
    vec3 c = ortho ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) : normalize(-transpose(mat3(viewMatrix)) * viewMatrix[3].xyz - o);
    vec3 rt = normalize(vec3(c.z, 0., -c.x) + vec3(1e-5, 0., 0.)), up = cross(c, rt), l = vec3(vRot.x * c.x - vRot.y * c.z, c.y, vRot.y * c.x + vRot.x * c.z);
    vImp.z = atan(l.z, l.x) * ${(YAWS / 2 / Math.PI).toFixed(6)} + ${YAWS}.; vImp.w = clamp((degrees(asin(clamp(l.y, -1., 1.))) - (${PITCH0}.)) / ${PITCH1}., 0., 3.);
    W = (rt * q.x + up * q.y) * S; W.y *= length(m3[1]) / S;
    if (ortho) W -= c * S * .55;                       // the shadow card stands behind the lit one
  } else W = m3 * vec3(q, 0.);
  vec3 foot = o - vec3(vRot.y * aInst.w, aInst.z, vRot.x * aInst.w); float d = distance(foot, uGreenEye.xyz) * ${JITTER('foot')};
  vFade = aInst.y > 0. ? smoothstep(aInst.y * ${(1 - FADE.far).toFixed(4)}, aInst.y, d) : 1.;
  if (ortho) vFade = step(.5, vFade);
  transformed = vFade > 0. ? inverse(m3) * W : vec3(0.);
}`;
const CELL = /* glsl */`
vec2 impCell(float j){
  if (vRot.z > 99.) return vec2((vRot.z - ${PLANAR}.) * 2., ${CURTAINS}.) + vImp.xy * 2.;
  float i = mod(floor(vImp.z + .5 + (j - .5) * .12), ${YAWS}.), p = clamp(floor(vImp.w + .5 + (j - .5) * .12), 0., 3.), n = p * ${YAWS}. + i;
  return vec2(mod(n, ${GRID}.), vRot.z * 2. + floor(n / ${GRID}.)) + clamp(vImp.xy, .01, .99); }`;

// A crown shades itself: leaves on its sunny side stand partly in the shade of their neighbours, those on the far side
// almost wholly (only the rim lets sun through, so the larger the crown the less), and that shade also dims the sky light
// on them, as it does for every shadow close by. The fine tree gets this from the shadow maps; a card cannot, so the
// share of the sun that gets through is put back from the way the pictured leaf faces, per species: uImpTone.z on the
// sunny side, uImpTone.y on the far side.
// The picture pass that darkens hollows (pipeline.js) finds them between the lumps of a real crown and none on a card:
// uImpTone.x holds, per species, the share of light it takes from the fine tree, and the card gives up as much while
// that pass still acts (it fades by 330 m; like that pass, this comes after the haze). All three were set by measuring
// the fine trees against their stand-ins.
const SHADE = /* glsl */`
  vec3 lnTone = uImpTone[int(min(vRot.z, ${TONES - 1}.) + .5)];
  {
    float lnTo = dot(inverseTransformDirection(normal, viewMatrix), uSunDir), self = vRot.z > 99. ? 1. : mix(lnTone.y, lnTone.z, smoothstep(-.4, .5, lnTo));
    float sun = max(lnSunFar(vWP) * lnWallShade(vWP) - lnNearShade, 0.), dim = (1. - .48 * (lnNearShade + sun * (1. - self))) / (1. - .48 * lnNearShade);
    gl_FragColor.rgb -= (reflectedLight.directDiffuse + reflectedLight.directSpecular) * (1. - self) + reflectedLight.indirectDiffuse * (1. - dim);
    directLight.color *= self; reflectedLight.indirectDiffuse *= dim;
  }`;
const HOLLOW = /* glsl */`gl_FragColor.rgb *= 1. - lnTone.x * exp(-vViewPosition.z / 330.);`;

/**
 * Material and shadow material for the stand-ins. `final` is the shared leaf transmission snippet;
 * `species` lists, by species number, { hollow, far, lit }: the share of light the hollow-darkening pass takes from the
 * real plant (0 where that pass is off) and the shares of the sun that reach the far and the sunny side of its crown.
 */
export function impostorMaterial(tex, final, coverage, tone = '', species = [], pars = '') {
  const uniforms = { tImp: { value: tex.map }, tImpN: { value: tex.normalMap } }, each = Array.from({ length: TONES }, (_, i) => new THREE.Vector3(species[i]?.hollow || 0, species[i]?.far ?? .12, species[i]?.lit ?? .62));
  const m = patch(new THREE.MeshStandardMaterial({ alphaTest: .45, side: THREE.DoubleSide, roughness: .9, alphaToCoverage: coverage }), 'green-imp', {
    uniforms: { ...uniforms, uGreenEye: EYE, uImpTone: { value: each } }, vPars: VPARS, vertex: PLACE,
    fPars: `uniform vec3 uImpTone[${TONES}]; uniform sampler2D tImp, tImpN; varying vec4 vImp; varying vec3 vRot; varying float vFade; float vLeaf; vec2 impUv, impDx, impDy; vec4 impN;` + CELL + pars,   // vLeaf: what the leaf shading asks for, here read from the picture
    color: /* glsl */`{ float j = lnIGN(gl_FragCoord.xy); if (vFade <= j) discard; vec2 s = ${UVS} * (vRot.z > 99. ? 1.2 : .6);
      impUv = impCell(lnIGN(gl_FragCoord.yx + 17.)) * ${UVS}; impDx = dFdx(vImp.xy) * s; impDy = dFdy(vImp.xy) * s;
      diffuseColor *= textureGrad(tImp, impUv, impDx, impDy); impN = textureGrad(tImpN, impUv, impDx, impDy); vLeaf = smoothstep(.25, .75, impN.a); }` + tone,
    // a card's own normal means nothing: ask for the sun's shadow as seen from the sun
    normal: /* glsl */`{ nonPerturbedNormal = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz); vec3 n = impN.xyz * 2. - 1.;
      normal = normalize((viewMatrix * vec4(vRot.x * n.x + vRot.y * n.z, n.y, vRot.x * n.z - vRot.y * n.x, 0.)).xyz); }`,
    final: SHADE + final });
  const patched = m.onBeforeCompile; m.onBeforeCompile = sh => { patched(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n' + HOLLOW); };
  m.userData.tone = each;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: .45, side: THREE.DoubleSide });
  d.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms, { uGreenEye: EYE });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VPARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PLACE);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tImp; varying vec4 vImp; varying vec3 vRot;' + CELL).replace('#include <alphatest_fragment>', 'diffuseColor.a = texture2D(tImp, impCell(.5) * ' + UVS + ').a;\n#include <alphatest_fragment>');
  };
  d.customProgramCacheKey = () => 'ln:green-imp-depth';
  return { material: m, depthMaterial: d };
}
/** Render-space eye position, written once a frame; w is unused. */
export const EYE = { value: new THREE.Vector4(0, 1e6, 0, 0) };
/** A fresh quad for one instance list; data: Float32Array(4n) of species, distance at which it has fully taken over (0: always drawn), height of the card's middle over the foot, and how far that middle stands off the foot towards the plant's own +z. */
export function impostorQuad(data) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aInst', new THREE.InstancedBufferAttribute(data, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.42); return g;
}
