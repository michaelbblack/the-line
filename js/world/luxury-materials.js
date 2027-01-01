// Surfaces of the luxury quarter: one opaque skin whose fine pattern is chosen per vertex,
// the shop windows with a room drawn behind each pane, and the wordmarks.
// All patterns are worked out from position (absolute X, so a shift of the origin changes nothing);
// there are no texture lookups in the skin or the windows.
import * as THREE from 'three';
import { patch } from '../core/shared.js';

/* The skin. vS = (roughness, metalness, glow, kind); kinds are KIND in luxury-kit.js. */
const SKIN_PARS = /* glsl */`
varying vec4 vS; varying vec3 vON;
vec2 lxUV(vec3 p, vec3 n){ vec3 a = abs(n); return a.y > .7 ? p.xz : a.x > .7 ? p.zy : p.xy; }
float lxIs(float k){ return step(abs(vS.w - k), .5); }`;
const SKIN_COLOR = /* glsl */`
vec3 lxP = vec3(vWP.x + uOriginX, vWP.y, vWP.z); vec2 lxU = lxUV(lxP, vON);
float lxF = max(length(fwidth(lxU)), 1e-4), lxFine = 1. - smoothstep(.01, .06, lxF), lxMid = 1. - smoothstep(.05, .4, lxF);
float lxRough = vS.x, lxMetal = vS.y, lxGlow = vS.z; vec3 lxTint = vec3(1.);
float lxSlow = lnNoise(lxU * .35 + 3.), lxN1 = lnNoise(lxU * vec2(2.1, 9.) + 11.);
if (vS.w > .5 && vS.w < 1.5) {                        // travertine: level strata, open pores, courses
  float strata = lnFbm(vec2(lxU.x * .22, lxU.y * 7.)); diffuseColor.rgb *= mix(1., .80 + .40 * strata, lxMid) * (.93 + .14 * lxSlow);
  diffuseColor.rgb *= 1. - .42 * lxFine * smoothstep(.70, .86, lnNoise(vec2(lxU.x * 14., lxU.y * 70.)));
  float cy = lxU.y / 1.75, row = floor(cy), cx = lxU.x / 5.6 + row * .37; vec2 e = vec2(abs(fract(cx) - .5) * 5.6, abs(fract(cy) - .5) * 1.75);
  diffuseColor.rgb *= 1. - .22 * lxFine * max(1. - smoothstep(0., .006 + lxF, 2.8 - e.x), 1. - smoothstep(0., .006 + lxF, .875 - e.y));
  lxRough += .12 * strata;
} else if (vS.w < 2.5 && vS.w > 1.5) {                // bronze: brushed along its length, slow patina
  float br = lnNoise(vec2(lxU.x * 90., lxU.y * 1.3)); diffuseColor.rgb *= (.92 + .16 * br * lxFine) * (.80 + .40 * lxSlow);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.72, .86, .78), .35 * smoothstep(.55, .85, lnNoise(lxU * .9 + 40.)));
  lxRough += .16 * (br - .5) * lxFine + .10 * (lxSlow - .5);
} else if (vS.w < 3.5 && vS.w > 2.5) {                // cast glass: cloudy and deep, with seeds and cords, lit from inside
  float cl = lnFbm(lxU * 1.7 + lxP.z * 2.), cord = lnNoise(vec2(lxU.x * 1.3 + cl * 2., lxU.y * 11.));
  diffuseColor.rgb *= (.62 + .3 * cl) * (.94 + .12 * cord * lxMid); lxGlow *= (.5 + 1.0 * cl) * (.9 + .25 * cord * lxMid);
  lxGlow *= 1. + 1.2 * lxFine * smoothstep(.80, .95, lnNoise(lxU * 38.)); lxRough += .18 * cl;
} else if (vS.w < 4.5 && vS.w > 3.5) {                // timber: grain runs up
  float g = lnFbm(vec2(lxU.x * 34., lxU.y * .9) + floor(lxU.x * 1.8) * 7.); diffuseColor.rgb *= mix(1., .72 + .56 * g, lxMid) * (.88 + .24 * lxSlow); lxRough += .15 * g;
} else if (vS.w < 5.5 && vS.w > 4.5) {                // basalt: split face, fine crystals
  float sp = lnFbm(lxU * 2.6 + 9.); diffuseColor.rgb *= (.70 + .60 * sp) * (1. + .30 * lxFine * (lnNoise(lxU * 60.) - .5)); lxRough += .25 * (sp - .5);
} else if (vS.w < 6.5 && vS.w > 5.5) {                // glazed ceramic: the colour turns with the angle of view
  lxTint = vec3(-1.);                                  // marked: finished after the normal is known
} else if (vS.w < 7.5 && vS.w > 6.5) {                // marble: soft cloud and a few long veins
  vec2 q = lxU * .42 + vec2(lnNoise(lxU * .7), lnNoise(lxU * .7 + 19.)) * 1.1; float v = abs(lnFbm(q) - .5), v2 = abs(lnNoise(q * 3.1 + 5.) - .5);
  diffuseColor.rgb *= .95 + .07 * lxSlow; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.47, .46, .45), lxMid * (.55 * (1. - smoothstep(0., .011, v)) + .22 * (1. - smoothstep(0., .009, v2))));
  float jx = abs(fract(lxU.x / 2.4) - .5) * 2.4, jy = abs(fract(lxU.y / 1.6) - .5) * 1.6; diffuseColor.rgb *= 1. - .3 * lxMid * (1. - smoothstep(0., .006 + lxF, min(1.2 - jx, .8 - jy)));
} else if (vS.w < 8.5 && vS.w > 7.5) {                // polished metal: the panel joints show, and a slow drift in the polish
  float jx = abs(fract(lxU.x / 3.) - .5) * 3.; diffuseColor.rgb *= 1. - .5 * lxMid * (1. - smoothstep(0., .006 + lxF, 1.5 - jx));
  diffuseColor.rgb *= .95 + .08 * lxSlow; lxRough += .07 * (lxSlow - .5);
} else if (vS.w < 9.5 && vS.w > 8.5) {                // paving: honed stone in long slabs with inlaid brass strips
  lxTint = vColor; vec2 q = vec2(lxP.x / 1.5, lxP.z / .5); float row = floor(q.y); q.x += row * .5; vec2 c = floor(q);
  float tone = lnHash(c + 7.), jt = min(.5 - abs(fract(q.x) - .5), .5 - abs(fract(q.y) - .5)) ;
  vec3 stone = mix(vec3(.60, .57, .52), vec3(.72, .68, .61), tone) * (.9 + .2 * lnNoise(lxU * 3.));
  stone *= 1. - .35 * lxMid * (1. - smoothstep(0., .012 + lxF * 1.5, jt * .5));
  float bx = abs(fract(lxP.x / 7. + .5) - .5) * 7., bz = abs(lxP.z + 38.6), brass = lxMid * max(1. - smoothstep(.022, .03 + lxF, bx), 1. - smoothstep(.022, .03 + lxF, bz));
  diffuseColor.rgb = mix(stone, vec3(.78, .58, .30), brass); lxMetal = brass; lxRough = mix(.34 + .2 * tone, .28, brass);
} else if (vS.w > 9.5) {                               // gold leaf: the leaves barely differ, and only from near by; the hand-laid surface is finished with the normal, below
  vec2 c = floor(lxU / .16 + vec2(0., floor(lxU.x / .16) * .37)); float leaf = lnHash(c) - .5;
  diffuseColor.rgb *= (1. + .06 * leaf * lxFine) * (.93 + .14 * lxSlow) * (.96 + .08 * lxN1); lxRough += .03 * leaf * lxFine + .08 * (lxSlow - .5);
  lxMetal *= .62; lxGlow += .07;
}`;
const SKIN_ROUGH = /* glsl */`roughnessFactor = clamp(lxRough, .03, 1.); metalnessFactor = clamp(lxMetal, 0., 1.);`;
const SKIN_NORMAL = /* glsl */`
if (vS.w > 9.5) {                                      // leaf laid by hand is never flat: what it mirrors breaks into a soft shimmer
  vec2 g = lxU * 5.3, f = lxU * 27.;
  normal = normalize(normal + (vec3(lnNoise(g), lnNoise(g + 31.7), .5) - .5) * .2 * lxMid + (vec3(lnNoise(f + 7.), lnNoise(f + 53.), .5) - .5) * .13 * lxFine); }
if (lxTint.x < 0.) { float fr = max(1. - abs(dot(normal, normalize(vViewPosition))), 0.); fr = fr * sqrt(fr);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.93, .60, .66), vec3(.98, .86, .62), lnNoise(lxU * .4)), clamp(fr * 1.5, 0., .85)); lxTint = vec3(1.); }`;
const SKIN_EMISSIVE = /* glsl */`
{ float art = lnArt(vWP);
  if (vS.w > 8.5 && vS.w < 9.5) { totalEmissiveRadiance += diffuseColor.rgb * lxTint * vS.z * (.06 + .55 * art) * exp(-max(vWP.z + 42.4, 0.) / 3.4);   // light from the shop fronts lying on the paving
    vec2 lxD = vec2(abs(fract(lxP.x / 14. + .5) - .5) * 14., lxP.z + 35.45);                                       // and a warm pool under each lamp of the street
    totalEmissiveRadiance += diffuseColor.rgb * art * vec3(1., .8, .58) * (.2 + .75 * exp(-dot(lxD, lxD) / 14.)); }
  else totalEmissiveRadiance += vColor * lxGlow * (.14 + 1.15 * art); }`;

export function skinMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6, metalness: 0, vertexColors: true });
  return patch(m, 'lux-skin', {
    vPars: 'attribute vec4 aS; varying vec4 vS; varying vec3 vON;', vertex: 'vS = aS; vON = normal;',
    fPars: SKIN_PARS, color: SKIN_COLOR, rough: SKIN_ROUGH, normal: SKIN_NORMAL, emissive: SKIN_EMISSIVE,
  });
}

/*
 * The windows. A room is a box behind the pane (interior mapping): floor, ceiling with downlights, side walls and a
 * back wall in one of five styles, plus two rows of real shapes (a plinth and the thing shown on it) found by ray:
 *   object kinds: 0 none, 1 bag, 2 shoe, 3 jewel case, 4 mannequin, 5 concept car, 6 bottle, 7 orb
 *   back walls:   0 lit niches, 1 wall of dials, 2 lit shelves, 3 draped cloth, 4 one large painting
 * vW = (u, v, width, height) of the room's front in metres; vR = (depth, back + how far behind the room's front the pane stands / 4, seed, brightness); vO = (kind, pitch) x 2.
 */
const GLASS_PARS = /* glsl */`
varying vec4 vW, vR, vO; varying vec3 vC, vK, vON;
float lxBox(vec3 ro, vec3 rd, vec3 c, vec3 h, out vec3 n){
  vec3 m = 1. / rd, k = abs(m) * h, q = m * (ro - c), t1 = -q - k, t2 = -q + k; float tn = max(max(t1.x, t1.y), t1.z), tf = min(min(t2.x, t2.y), t2.z);
  n = -sign(rd) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz); return tn > tf || tn < 0. ? 1e9 : tn; }
float lxEll(vec3 ro, vec3 rd, vec3 c, vec3 r, out vec3 n){
  vec3 o = (ro - c) / r, d = rd / r; float a = dot(d, d), b = dot(o, d), h = b * b - a * (dot(o, o) - 1.); n = vec3(0., 1., 0.);
  if (h < 0.) return 1e9; float t = (-b - sqrt(h)) / a; if (t < 0.) return 1e9; n = normalize((o + d * t) / r); return t; }
/* One row of things on plinths at depth zc. Writes the nearest hit into t, n, col and gl (its own light). */
void lxRow(vec3 ro, vec3 rd, float kind, float pitch, float zc, float W, float seed, vec3 acc, inout float t, inout vec3 n, inout vec3 col, inout float gl){
  if (kind < .5) return;
  float xa = ro.x + rd.x * (zc - ro.z) / rd.z, i0 = floor(xa / pitch);
  for (int j = -1; j <= 1; j++) {
    float i = i0 + float(j), cx = (i + .5) * pitch, h = lnHash(vec2(i, seed)), h2 = fract(h * 17.3), h3 = fract(h * 71.7);
    if (cx < .45 || cx > W - .45 || (h < .14 && pitch < W * .9)) continue;
    cx += (h3 - .5) * pitch * .16;
    vec3 ph = vec3(.26, .48, .26), mh = vec3(.19, .14, .08), sh = vec3(.1, .09, .016), mo = vec3(0., .14, 0.), so = vec3(0., .34, 0.); float box = 1.;
    vec3 mc = h2 < .55 ? acc : h2 < .8 ? vec3(.80, .74, .64) : vec3(.045, .04, .04), sc = mc * .6, pc = vec3(.78, .75, .70); float mg = 0.;
    if (kind > 1.5 && kind < 2.5) { ph = vec3(.2, .52, .2); mh = vec3(.14, .05, .055); mo = vec3(0., .05, 0.); sh = vec3(.05, .075, .045); so = vec3(.085, .10, 0.); box = 0.; sc = mc; }
    else if (kind > 2.5 && kind < 3.5) { ph = vec3(.3, .5, .3); pc = vec3(.10, .09, .08); mh = vec3(.29, .17, .29); mo = vec3(0., .17, 0.); mc = vec3(1., .93, .80); mg = 1.5; sh = vec3(.06, .04, .06); so = vec3(0., .08, 0.); sc = vec3(1., .78, .36); }
    else if (kind > 3.5 && kind < 4.5) { ph = vec3(.34, .06, .34); mh = vec3(.2 + .05 * h3, .63, .16); mo = vec3(0., .70, 0.); box = 0.; sh = vec3(.095, .12, .10); so = vec3(0., 1.50, 0.); sc = vec3(.80, .76, .70); pc = vec3(.18, .16, .14); }
    else if (kind > 4.5 && kind < 5.5) { ph = vec3(2.9, .12, 1.25); pc = vec3(.13, .12, .11); mh = vec3(2.3, .42, .86); mo = vec3(0., .50, 0.); box = 0.; mc = acc; sh = vec3(1.05, .36, .62); so = vec3(-.25, .84, 0.); sc = vec3(.03, .035, .04); }
    else if (kind > 5.5 && kind < 6.5) { ph = vec3(.17, .55, .17); mh = vec3(.085, .15, .085); mo = vec3(0., .15, 0.); box = 0.; mc = mix(acc, vec3(1., .85, .6), .35); mg = .55; sh = vec3(.04, .05, .04); so = vec3(0., .33, 0.); sc = vec3(.9, .7, .3); }
    else if (kind > 6.5) { ph = vec3(.3, .45, .3); mh = vec3(.3); mo = vec3(0., .3, 0.); box = 0.; mc = h2 < .5 ? vec3(.86, .66, .36) : vec3(.75, .77, .80); sh = vec3(0.); }
    vec3 nn; float top = 2. * ph.y, tt = lxBox(ro, rd, vec3(cx, ph.y, zc), ph, nn);
    if (tt < t) { t = tt; n = nn; col = pc; gl = 0.; }
    vec3 c1 = vec3(cx, top, zc) + mo; tt = box > .5 ? lxBox(ro, rd, c1, mh, nn) : lxEll(ro, rd, c1, mh, nn);
    if (tt < t) { t = tt; n = nn; col = mc; gl = mg; }
    if (sh.x > 0.) { tt = lxEll(ro, rd, vec3(cx, top, zc) + so, sh, nn); if (tt < t) { t = tt; n = nn; col = sc; gl = 0.; } }
  }
}
float lxSpot(vec2 q, float f){ vec2 c = (fract(q / 1.6) - .5) * 1.6; float r = max(.055, f * .9); return (1. - smoothstep(r * .7, r, length(c))) * .003 / (r * r); }
vec3 lxRoom(vec2 p, vec3 r, vec2 wh, float D, float back, float seed, vec4 O, vec3 acc, vec3 wallC, float f, float art, float z0){
  vec3 lamp = vec3(1., .84, .64); float lit = mix(.78, 1., art), far = smoothstep(.2, .7, f);
  vec3 avg = wallC * lamp * .45 * lit; if (far > .995) return avg;
  r = mix(r, sign(r + 1e-6) * 1e-3, step(abs(r), vec3(1e-3)));
  vec3 e = vec3(r.x > 0. ? wh.x - p.x : p.x, r.y > 0. ? wh.y - p.y : p.y, D - z0) / abs(r), ro = vec3(p, z0);
  float t = min(e.x, min(e.y, e.z)); vec3 s = ro + r * t, col = wallC, rad; float L = 1., glow = 0.;
  if (t == e.y) {
    if (r.y > 0.) { col = vec3(.74, .71, .66); glow = lxSpot(s.xz + .8, f) * 5. + 2.2 * smoothstep(D - .45, D - .12, s.z) + 1.3 * (1. - smoothstep(.1, .3, s.z)); L = .62; }
    else { col = mix(vec3(.40, .35, .29), wallC, .25) * (.9 + .12 * step(.5, fract(s.x / 1.8 + floor(s.z / .9) * .5)));
      vec2 c = (fract((s.xz + .8) / 1.6) - .5) * 1.6; L = .55 + .75 * exp(-dot(c, c) * 2.2);
      vec2 q = s.xz + r.xz * wh.y / max(-r.y, .05); if (q.y < D) glow = .35 * lxSpot(q + .8, f + .04) * (.3 + .7 * (1. + r.y)); } }   // the lamps in the polished floor
  else if (t == e.z) {
    vec2 b = s.xy; L = .62 + .75 * exp(-(wh.y - b.y) / 1.3) + .25 * exp(-b.y / .8);
    if (back < .5) { float cx = b.x / 2.3, id = floor(cx); vec2 q = vec2((fract(cx) - .5) * 2.3, b.y - 1.85); float in_ = step(abs(q.x), .72) * step(abs(q.y), 1.05), h = lnHash(vec2(id, seed + 3.));
      col = mix(col, vec3(.96, .90, .80), in_); L = mix(L, 1.75, in_); float ob = step(length((q - vec2(0., -.55 + .3 * h)) / vec2(.2 + .2 * h, .34)), 1.); col = mix(col, h < .5 ? acc : vec3(.07, .06, .05), in_ * ob); }
    else if (back < 1.5) { col = vec3(.16, .105, .07); vec2 g = b / .58, c = (fract(g) - .5) * .58; float on = step(.8, b.y) * step(b.y, min(wh.y - .6, 3.3)) * step(.25, lnHash(floor(g) + seed)), rr = length(c);
      col = mix(col, vec3(.05), on * step(rr, .2)); col = mix(col, vec3(.95, .93, .88), on * step(rr, .135)); col = mix(col, vec3(.86, .66, .34), on * step(abs(rr - .165), .022)); L = mix(L, 1.6, on * step(rr, .2));
      col = mix(col, vec3(.04), on * step(rr, .135) * step(abs(c.x * cos(floor(g.x) * 2.1) - c.y * sin(floor(g.x) * 2.1)), .012)); }
    else if (back < 2.5) { float sh = b.y / .52, row = floor(sh), fy = fract(sh) * .52, on = step(1., row) * step(row, 5.); float cell = floor(b.x / .34 + row * .37), h = lnHash(vec2(cell, row + seed)), ih = .10 + .26 * fract(h * 9.1);
      col = mix(col, vec3(.93, .88, .80), on); L = mix(L, 1.45 - fy * 1.1, on); float it = on * step(.3, h) * step(fy, ih) * step(.05, fract(b.x / .34 + row * .37)) * step(fract(b.x / .34 + row * .37), .72);
      col = mix(col, h < .6 ? acc : h < .8 ? vec3(.82, .76, .66) : vec3(.06), it); col = mix(col, vec3(.72, .54, .30), on * step(.5, fy)); glow = on * step(.49, fy) * .5; }
    else if (back < 3.5) { float fo = sin(b.x * 5.2 + sin(b.x * 1.7 + seed) * 1.5); col = acc * (.50 + .32 * fo + .10 * sin(b.x * 23.)); L *= 1.15; }
    else { col = wallC * 1.05; vec2 c = b - vec2(wh.x * .5, min(wh.y * .5, 2.6)), hs = vec2(min(wh.x * .3, 2.6), min(wh.y * .3, 1.5)); float in_ = step(abs(c.x), hs.x) * step(abs(c.y), hs.y);
      vec3 art2 = mix(acc, vec3(.93, .80, .52), smoothstep(.35, .65, lnFbm(b * .8 + seed))) * (.45 + .9 * lnNoise(b * 2.1 + seed)); col = mix(col, art2, in_); L = mix(L, 1.5, in_); }
  } else { col = wallC * (.94 + .06 * step(.04, fract(s.z / 1.5))); L = .6 + .6 * exp(-(wh.y - s.y) / 1.4) + .3 * exp(-s.z / 1.5); }
  rad = col * lamp * L * lit * .47 + glow * lamp * lit;
  if (far < .6) {
    float tb = t; vec3 nb = vec3(0.), cb = vec3(0.); float gb = 0.;
    lxRow(ro, r, O.x, O.y, min(1.15, D * .3), wh.x, seed, acc, tb, nb, cb, gb);
    lxRow(ro, r, O.z, O.w, min(D * .56, D - 1.4), wh.x, seed + 5., acc, tb, nb, cb, gb);
    if (tb < t) { vec3 rf = reflect(r, nb); float sp = max(rf.y, 0.); sp *= sp; sp *= sp; sp *= sp;
      rad = mix(rad, (cb * (.30 + .85 * max(nb.y, 0.) + .30 * max(-nb.z, 0.)) + .55 * sp * sp) * lamp * lit * .62 + gb * cb * lamp * lit, 1. - far / .6); }
  }
  return mix(rad, avg, far);
}`;
const GLASS_EMISSIVE = /* glsl */`
{ vec3 lxV = normalize(vWP - cameraPosition), lxN = normalize(vON), lxT = vec3(lxN.z, 0., -lxN.x);
  vec3 lxR = normalize(vec3(dot(lxV, lxT), lxV.y, max(-dot(lxV, lxN), .03)));
  float lxF = max(fwidth(vW.x), fwidth(vW.y));
  totalEmissiveRadiance += lxRoom(vW.xy, lxR, vW.zw, vR.x, floor(vR.y + .5), floor(vR.z + .5), floor(vO + .002 * vec4(1., 0., 1., 0.)) * vec4(1., 0., 1., 0.) + vO * vec4(0., 1., 0., 1.), vC, vK, lxF, lnArt(vWP), (vR.y - floor(vR.y + .5)) * 4.) * vR.w * vec3(.95, .98, .97) * (1. + .7 * smoothstep(.03, .3, lxF)); }`;   // a little more from afar, where a front is a few pixels of light

export function glassMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x030404, roughness: .28, metalness: 0 });   // smooth enough to mirror the canyon as soft light, not as its blocks
  return patch(m, 'lux-glass', {
    vPars: 'attribute vec4 aW, aR, aO; attribute vec3 aC, aK; varying vec4 vW, vR, vO; varying vec3 vC, vK, vON;',
    vertex: 'vW = aW; vR = aR; vO = aO; vC = aC; vK = aK; vON = normal;', fPars: GLASS_PARS, emissive: GLASS_EMISSIVE,
  });
}

/**
 * The wordmarks of the maisons, drawn once on one sheet: thin serif capitals, widely spaced.
 * Returns { material, rect(name) -> [u0, v0, u1, v1], aspect(name) -> width / height }.
 */
export function wordmarks(names, arabic = {}) {
  const Wd = 2048, row = 128, cv = document.createElement('canvas'); cv.width = Wd; cv.height = Math.max(256, 2 ** Math.ceil(Math.log2(row * names.length)));
  const g = cv.getContext('2d'), rects = new Map(); g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = '#fff'; g.textBaseline = 'middle';
  g.font = `500 84px Didot, "Bodoni 72", "Bodoni MT", "Playfair Display", "Cormorant Garamond", Georgia, "Times New Roman", serif`;
  names.forEach((name, i) => {
    let x = 24; const track = 30, y = i * row + row / 2 + 4;
    for (const ch of name) { g.fillText(ch, x, y); x += g.measureText(ch).width + track; }
    const ar = arabic[name]; if (ar) { const f = g.font; g.font = '500 80px "Geeza Pro","Noto Naskh Arabic","DejaVu Sans",serif'; g.direction = 'rtl'; g.textAlign = 'right'; const u = Math.min(700, g.measureText(ar).width + 40); g.fillText(ar, 2030, y - 6, 660); g.direction = 'ltr'; g.textAlign = 'left'; g.font = f; rects.set(name + '|ar', { r: [(2048 - u) / Wd, 1 - (i + 1) * row / cv.height, 1, 1 - i * row / cv.height], a: u / row }); }
    const w = Math.min(Wd, x - track + 24); rects.set(name, { r: [0, 1 - (i + 1) * row / cv.height, w / Wd, 1 - i * row / cv.height], a: w / row });
  });
  const map = new THREE.CanvasTexture(cv); map.anisotropy = 4; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: .03, depthWrite: false, vertexColors: true });
  patch(m, 'lux-word', { final: 'gl_FragColor.rgb = vColor * (.45 + 1.5 * lnArt(vWP));' });
  return { material: m, rect: n => rects.get(n).r, aspect: n => rects.get(n).a };
}
