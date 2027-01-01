// Surfaces of the stadium: one solid skin (stone, seats, grass, steel, light), one for the crystal, both with the
// stadium's own light: white floods under the crystal crown over the bowl, warm lamps in the foyers.
// aS = (a, b, glow, kind); kinds in KIND. For seats (a, b) is the place on the strip in metres, for pictures the place in the sheet,
// otherwise (roughness, metalness).
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { CX, crack } from './stadium-plan.js';

export const KIND = { PLAIN: 0, ROOF: 1, CONCRETE: 2, FLOOR: 3, SEAT: 4, PICTURE: 5, LOUNGE: 6, CEILING: 7, COLUMN: 8, STEEL: 9 };
export const CLEAR = { CRYSTAL: 0, NET: 1, PANE: 2 };

/** Distance to the nearest crack (r, metres / 8) and a tone for the plate (g), half a metre to the texel; filled a few rows at a time. */
export function crackMap() {
  const W = 860, H = 400, D = new Uint8Array(W * H * 2), t = new THREE.DataTexture(D, W, H, THREE.RGFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  const fill = function* () { for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) { const c = crack((i + .5) / 2 - 215, (j + .5) / 2 - 100), k = (j * W + i) * 2; D[k] = Math.min(255, c.d * 32); D[k + 1] = c.cell.r * 255; } if (j % 40 === 39) yield; } t.needsUpdate = true; };
  return { t, fill };
}

const LIGHT = /* glsl */`
uniform sampler2D tCr;
vec2 stP(vec3 p){ return vec2(p.x + uOriginX - ${CX.toFixed(1)}, p.z); }
vec2 stCrack(vec2 q){ return textureLod(tCr, (q + vec2(215., 100.)) / vec2(430., 200.), 0.).rg * vec2(8., 1.); }
/* light falling on a surface from the stadium's own fittings */
vec3 stLight(vec3 p, vec3 n){
  vec2 q = stP(p); float S = mix(.5, 1.25, uNight), bowl = 1. - smoothstep(112., 119., abs(q.x));
  vec3 a = normalize(vec3(70. - q.x, 62., 40. - q.y)), b = normalize(vec3(-70. - q.x, 62., -40. - q.y)), c = normalize(vec3(70. - q.x, 62., -40. - q.y)), d = normalize(vec3(-70. - q.x, 62., 40. - q.y));
  float f = .25 * (max(dot(n, a), 0.) + max(dot(n, b), 0.) + max(dot(n, c), 0.) + max(dot(n, d), 0.));
  vec3 white = vec3(1., .90, .74) * (1.2 * f + .20 + .06 * n.y) * smoothstep(498., 478., p.y) * (1. - .45 * smoothstep(52., 80., abs(q.y)));
  vec3 warm = vec3(1., .80, .62) * (.30 + .08 * n.y) * smoothstep(499., 480., p.y);
  if (abs(p.y - 411.02) < .06) return S * vec3(1., .84, .64) * (.10 + .16 * lnNoise(q * .07));      // the underside, lit from the boulevards
  return S * mix(warm, white, bowl) * max(step(411.2, p.y), step(150., abs(q.x)) * step(abs(q.y), 33.) * step(400., p.y)) * step(p.y, 499.) * mix(1., .15, smoothstep(505., 560., cameraPosition.y)); }`;

export function solidMaterial(cr, sheet) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6, vertexColors: true, side: THREE.DoubleSide });
  return patch(m, 'stadium', {
    uniforms: { tCr: { value: cr }, tPic: { value: sheet } }, vPars: 'attribute vec4 aS; varying vec4 vS; varying vec3 vON;', vertex: 'vS = aS; vON = normal;',
    fPars: 'varying vec4 vS; varying vec3 vON; uniform sampler2D tPic;' + LIGHT + `
float stBox(vec2 p, vec2 h, float w, float f){ vec2 d = abs(p) - h; float e = abs(max(d.x, d.y)); return 1. - smoothstep(w, w + f, e); }
float stRing(float d, float r, float w, float f){ return 1. - smoothstep(w, w + f, abs(d - r)); }`,
    color: /* glsl */`
vec2 sq = stP(vWP); float sR = vS.x, sM = vS.y; vec3 sE = vColor * vS.z * mix(.55, 1., uNight) * mix(1., .42, smoothstep(505., 560., cameraPosition.y)); float sf = length(fwidth(sq)) + length(vec2(dFdx(vWP.y), dFdy(vWP.y))), sk = floor(vS.w + .5), sFine = 1. - smoothstep(.02, .25, sf);
vec2 sc = stCrack(sq); vec4 pic = texture2D(tPic, vS.xy); float sFloor = step(.7, abs(vON.y)), seatW = fwidth(vS.x);
if (sk < .5) {} 
else if (sk < 1.5) {                                   // roof plates: weathered stone, sawn in large courses
  float a = lnFbm(sq * .09), b = lnFbm(sq * .8 + 7.); diffuseColor.rgb *= (.72 + .5 * a) * (.88 + .24 * b) * (.86 + .28 * sc.g);
  vec2 g = vec2(sq.x + sc.g * 40., sq.y + sc.g * 17.) / vec2(2.4, 1.2); g.x += .5 * floor(g.y); vec2 e = .5 - abs(fract(g) - .5); diffuseColor.rgb *= 1. - .4 * sFine * (1. - smoothstep(0., .012 + sf * .6, min(e.x * 2., e.y))); sR = .85; sE += diffuseColor.rgb * vec3(.95, .88, .9) * .16 * uNight * step(499.5, vWP.y); }
else if (sk < 2.5) { diffuseColor.rgb *= .88 + .24 * lnFbm(vec2(sq.x + sq.y, vWP.y) * .7); }
else if (sk < 3.5) {                                   // the level of the pitch
  vec2 a = abs(sq); float w = .06 + sf * .06, f = sf * .6 + .01;
  if (a.x < 63. && a.y < 43.2) {
    float s = step(.5, fract(sq.x / 11.666 + .5)), mow = lnNoise(sq * vec2(.35, .35)), blade = lnNoise(sq * 23.) * sFine + .5 * (1. - sFine);
    vec3 g = mix(vec3(.040, .098, .020), vec3(.064, .142, .030), s) * (.86 + .22 * mow) * (.72 + .56 * blade);
    float on = step(a.x, 52.5 + .06) * step(a.y, 34.06), l = stBox(sq, vec2(52.5, 34.), w, f);
    l = max(l, (1. - smoothstep(w, w + f, a.x)) * step(a.y, 34.)); float r = length(sq); l = max(l, stRing(r, 9.15, w, f)); l = max(l, 1. - smoothstep(.16, .16 + f, r));
    vec2 e = vec2(52.5 - a.x, a.y); l = max(l, on * stBox(e, vec2(16.5, 20.16), w, f)); l = max(l, on * stBox(e, vec2(5.5, 9.16), w, f)); float pd = length(e - vec2(11., 0.)); l = max(l, on * (1. - smoothstep(.14, .14 + f, pd)));
    l = max(l, on * step(16.5, e.x) * stRing(pd, 9.15, w, f)); l = max(l, on * stRing(length(vec2(e.x, 34. - a.y)), 1., w, f));
    diffuseColor.rgb = mix(g, vec3(.80), l * min(1., .14 / (sf * .5 + .06))); sR = .92; }
  else if (a.x < 67. && a.y < 47. ) { diffuseColor.rgb = vec3(.16, .17, .19) * (.9 + .2 * lnNoise(sq * 3.)); }
  else { float t = lnFbm(sq * .35); diffuseColor.rgb *= (.8 + .3 * t) * (.85 + .3 * sc.g); vec2 e = .5 - abs(fract(sq / 1.2) - .5); diffuseColor.rgb *= 1. - .25 * sFine * (1. - smoothstep(0., .01 + sf, min(e.x, e.y))); sR = .32 + .2 * t;
    float c = 1. - smoothstep(.10 + sf * .3, .16 + sf * .9, sc.r); sE += vec3(.06, .34, 1.) * .95 * c * mix(.5, 1., uNight) * smoothstep(118., 122., a.x); } }
else if (sk < 4.5) {                                   // seats: cut out of a strip, half a metre each; the cracks of the roof run through them in blue
  float u = fract(vS.x * 2.) - .5, gap = smoothstep(.30, .12, seatW); if (gap > .5 && abs(u) > .44) discard; if (gap > .5 && vS.y > .34 && length(max(vec2(abs(u) - .30, (vS.y - .36) * 1.6), 0.)) > .155) discard;
  float h = lnHash(vec2(floor(vS.x * 2.), floor(vWP.y * 9.) + sign(sq.y) * 3.)), line = 1. - smoothstep(.55, .95 + sf, sc.r);
  vec3 sand = mix(vec3(.60, .44, .27), vec3(.36, .25, .17), step(.55, sc.g)); sand = mix(sand, vec3(.72, .60, .44), step(.82, sc.g)); sand *= .84 + .32 * h;
  diffuseColor.rgb = mix(sand, vec3(.015, .09, .50), line) * mix(1., .62 + .38 * smoothstep(.5, .34, abs(u)), gap); sE = vec3(.03, .22, 1.) * line * 1.5 * mix(.35, 1., uNight); sR = .5; sM = 0.; }
else if (sk < 5.5) { diffuseColor.rgb = vec3(.01); sE = pic.rgb * vS.z * mix(1.4, 1., uNight); sR = .3; sM = 0.; }
else if (sk < 6.5) {                                   // the ring of lounges: lit rooms behind glass, one every six metres
  float i = floor(vS.x / 6.), u = fract(vS.x / 6.), h = lnHash(vec2(i, 3.)); vec3 room = mix(vec3(1., .66, .36), vec3(1., .82, .60), h) * (.45 + .55 * h);
  float v = vS.y, lit = (.35 + .65 * v) * (1. - .55 * smoothstep(.34, .30, v) * step(.18, fract(u * 5. + h))); float mull = 1. - smoothstep(.012, .012 + fwidth(u), .5 - abs(u - .5)); float fr = step(v, .03) + step(.95, v);
  diffuseColor.rgb = vec3(.03); sE = room * lit * 1.5 * (1. - clamp(mull + fr, 0., 1.)) * mix(.8, 1., uNight); sR = .1; sM = 0.; }
else if (sk < 7.5) { float a = lnFbm(sq * .16 + vWP.y * .1), rib = .5 + .5 * sin((sq.x * .8 + sq.y * .6 + sc.g * 9.) * 5.2); diffuseColor.rgb *= (.66 + .5 * a) * (.86 + .28 * sc.g) * mix(1., .72 + .34 * rib, sFine); sR = .8; }
else if (sk < 8.5) {                                   // solid crystal: dark at the foot, light caught inside
  float a = lnFbm(vec2(sq.x + sq.y, vWP.y * .16) * .35), up = clamp((vWP.y - 411.) / 89., 0., 1.); diffuseColor.rgb *= .5 + .8 * a; sE += vec3(.015, .07, .34) * (.25 + 1.3 * a * a + .5 * up) * mix(.4, 1., uNight); }`,
    rough: 'roughnessFactor = clamp(sR, .04, 1.); metalnessFactor = clamp(sM, 0., 1.);',
    emissive: 'totalEmissiveRadiance += sE + diffuseColor.rgb * stLight(vWP, normalize(vON) * (gl_FrontFacing ? 1. : -1.)) * (sk > 4.5 && sk < 5.5 ? 0. : 1.);',
  });
}

export function clearMaterial(cr) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .07, vertexColors: true, transparent: true, depthWrite: false });
  return patch(m, 'stadium-clear', {
    uniforms: { tCr: { value: cr } }, vPars: 'attribute vec4 aS; varying vec4 vS; varying vec3 vON;', vertex: 'vS = aS; vON = normal;', fPars: 'varying vec4 vS; varying vec3 vON;' + LIGHT,
    normal: /* glsl */`
float ck = floor(vS.w + .5), cf = 1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.); cf = cf * cf * cf; vec3 cE = vec3(0.); float cn = mix(.45, 1., uNight) * mix(1., .6, smoothstep(505., 560., cameraPosition.y));
if (ck < .5) {                                         // crystal: blue depth, cloudy veins, brighter towards the edges and the head
  vec2 q = stP(vWP); float v = lnFbm(vec2(q.x * .8 + q.y * .6, vWP.y * .35) * .22), w = lnFbm(vec2(q.x - q.y, vWP.y * 1.4) * .5 + 9.), edge = smoothstep(.34, .5, abs(vS.x - .5));
  cE = vColor * vS.z * cn * (.25 + .9 * v * v + .5 * edge + .3 * smoothstep(.55, .8, w)) * (.55 + .75 * vS.y); diffuseColor.rgb *= .3; diffuseColor.a = mix(.40 + .22 * v + .12 * edge, .88, cf); }
else if (ck < 1.5) { vec2 u = .5 - abs(fract(vS.xy / .12) - .5), f = fwidth(vS.xy / .12); float l = max(1. - smoothstep(.05, .05 + f.x, u.x), 1. - smoothstep(.05, .05 + f.y, u.y)); diffuseColor.a = mix(.75 * l, .16, smoothstep(.25, .9, max(f.x, f.y))); cE = vec3(.5) * stLight(vWP, vec3(0., .6, .8)); }
else { diffuseColor.a = mix(.07, .7, cf); }`,
    emissive: 'totalEmissiveRadiance += cE;',
  });
}

/** One sheet of pictures: the scoreboard on top, boards round the pitch below. All names are invented. */
export function pictureSheet() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), T = (s, x, y, px, col, al = 'center', w = 800, max = 1000) => { g.font = `${w} ${px}px system-ui, "Helvetica Neue", Arial, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.direction = /[\u0600-\u06ff]/.test(s) ? 'rtl' : 'ltr'; g.fillText(s, x, y, max); };
  const bg = g.createLinearGradient(0, 0, 1024, 420); bg.addColorStop(0, '#04102c'); bg.addColorStop(.5, '#0a2a66'); bg.addColorStop(1, '#04102c'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 420);
  g.strokeStyle = 'rgba(90,170,255,.55)'; g.lineWidth = 3; for (let k = 0; k < 26; k++) { const x = (k * 167) % 1024, y = (k * 97) % 420; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 70 - (k * 31) % 140, y + 60 - (k * 53) % 120); g.stroke(); }
  T('SKY STADIUM', 340, 46, 34, '#9fd0ff', 'center', 600); T('ملعب السماء', 684, 44, 36, '#9fd0ff', 'center', 600); T('اتحاد الميناء', 170, 274, 30, '#fff', 'center', 600); T('نادي الوادي', 854, 274, 30, '#fff', 'center', 600); T('0', 400, 205, 190, '#fff'); T('–', 512, 196, 120, '#9fd0ff'); T('0', 624, 205, 190, '#fff'); T('HARBOUR', 170, 180, 58, '#fff'); T('UNITED', 170, 236, 38, '#9fd0ff', 'center', 500); T('CANYON', 854, 180, 58, '#fff'); T('ATHLETIC', 854, 236, 38, '#9fd0ff', 'center', 500);
  g.fillStyle = '#e8b64a'; g.fillRect(70, 300, 200, 12); g.fillStyle = '#4fb4ff'; g.fillRect(754, 300, 200, 12); T('KICK-OFF 21:00   416 m ABOVE THE DESERT', 512, 346, 32, '#fff', 'center', 600); T('انطلاق المباراة ٢١:٠٠ · ٤١٦ متراً فوق الصحراء', 512, 390, 30, '#9fd0ff', 'center', 600);
  const B = [['#0b3bff', '#fff', 'ZAZA', 'زازا'], ['#ffd400', '#111', 'MAXLAND', 'ماكس لاند'], ['#0a0f1c', '#7fd0ff', 'LANTERN ROW', 'صف الفوانيس'], ['#e6303a', '#fff', 'ANWAR PARADE', 'ممشى الأنوار'], ['#06614a', '#fff', 'THE SHORE', 'الشاطئ'], ['#f4efe4', '#14213a', 'SKY STADIUM', 'ملعب السماء'], ['#3a1a78', '#ffb3ff', 'WATER PARASOLS', 'مظلات الماء'], ['#101010', '#ffb43a', 'FLOOR 212', 'الطابق ٢١٢']];
  B.forEach(([a, b, s, ar], i) => { const x = (i % 2) * 512, y = 432 + (i >> 1) * 72; g.fillStyle = a; g.fillRect(x, y, 512, 64); T(s, x + 158, y + 34, 42, b, 'center', 800, 286); T(ar, x + 408, y + 32, 40, b, 'center', 800, 184); });
  g.fillStyle = '#fff'; g.fillRect(0, 800, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Where a picture lies in the sheet: [u0, v0, u1, v1]. */
export const SCORE = [0, 1 - 420 / 1024, 1, 1], BOARD = i => { const k = i & 7, x = (k % 2) * .5, y = 1 - (432 + (k >> 1) * 72) / 1024; return [x + .002, y - 64 / 1024, x + .498, y]; };
