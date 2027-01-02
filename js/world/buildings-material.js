// The one material that clads, glazes and furnishes the buildings. Each vertex carries a
// surface id, a seed, a parameter and baked occlusion (aMat) plus the size and kind of
// room behind glass (aRoom). Rooms are ray traced in the fragment shader (interior
// mapping), and every hash includes the bay number, so repeated bays differ inside.
import * as THREE from 'three';
import { patch, U } from '../core/shared.js';
import { tex } from '../core/assets.js';
import { STREET_GLSL } from './street-looks.js';
import { mediaPars, mediaUniforms } from './buildings-media.js';
import { regionPars, regionUniforms } from './region-looks.js';

const vPars = /* glsl */`
attribute vec4 aTan, aMat, aRoom;
varying vec4 vMat; varying vec2 vST; varying vec3 vWN, vWT; flat varying vec4 vRoom; flat varying float vBay;
uniform float uOriginX;`;
const vertex = /* glsl */`
vMat = aMat; vST = uv; vWN = normal; vWT = aTan.xyz; vRoom = aRoom; vBay = floor((modelMatrix[3].x + uOriginX) / 140. + .5);`;

const fPars = /* glsl */`
varying vec4 vMat; varying vec2 vST; varying vec3 vWN, vWT; flat varying vec4 vRoom; flat varying float vBay;
uniform sampler2D tTimber, tConcrete, tStone, tMetal, tGrass;
float bRough, bMetal; vec3 bEmit, bBump; float bGlass;
float bH(vec2 p, float s){ return lnHash(p + vec2(s * 1.37 + 3.1, s * 2.71 + mod(vBay, 97.) * 5.3)); }
// anti-aliased line: d distance to its centre, w half width, f pixel footprint
float bLine(float d, float w, float f){ return (1. - smoothstep(w - f * .5, w + f, d)) * min(1., (2. * w + f * .2) / (f + 1e-4)); }
float ph0(float k){ return fract(k * .37); }
vec3 bPane;                                    // window light found by bClad where it draws a glazed cuboid
${mediaPars}float bSeam(float x, float p, float w, float f){ return bLine(abs(fract(x / p + .5) - .5) * p, w, f); }
// High Crags (bays 608 to 807): the same six finishes in slate, schist, rusted copper, granite, dark concrete and charred larch
bool bCrag(){ return vBay > 607.5 && vBay < 807.5; }
vec3 bCragPalette(float id, float t, float u){
  if (id < .5) return mix(vec3(.25, .27, .285), vec3(.40, .42, .435), t);
  if (id < 1.5) return mix(vec3(.15, .175, .19), vec3(.27, .31, .33), u);
  if (id < 2.5) return t < .62 ? mix(vec3(.36, .19, .105), vec3(.50, .29, .17), u) : mix(vec3(.20, .30, .27), vec3(.33, .44, .39), u);
  if (id < 3.5) return t < .7 ? mix(vec3(.50, .45, .42), vec3(.68, .61, .57), u) : mix(vec3(.38, .385, .385), vec3(.50, .50, .49), u);
  if (id < 4.5) return mix(vec3(.30, .285, .27), vec3(.43, .405, .38), t);
  if (id < 5.5) return t < .55 ? mix(vec3(.085, .075, .07), vec3(.15, .13, .12), u) : mix(vec3(.38, .25, .155), vec3(.50, .345, .22), u);
  return vec3(.45); }
// Dune Plateau (bays 915 to 1129): lime plaster, clay plaster, aged brass, rammed earth, sandstone, palm timber and terracotta
bool bDune(){ return vBay > 914.5 && vBay < 1129.5; }
vec3 bDunePalette(float id, float t, float u){
  if (id < .5) return mix(vec3(.74, .67, .565), vec3(.87, .82, .73), t);
  if (id < 1.5) return t < .6 ? mix(vec3(.62, .46, .32), vec3(.74, .58, .43), u) : mix(vec3(.55, .345, .225), vec3(.66, .44, .30), u);
  if (id < 2.5) return mix(vec3(.50, .36, .17), vec3(.66, .50, .27), u);
  if (id < 3.5) return mix(vec3(.60, .42, .285), vec3(.74, .565, .41), u);
  if (id < 4.5) return mix(vec3(.66, .54, .40), vec3(.79, .68, .53), t);
  return t < .5 ? mix(vec3(.34, .225, .135), vec3(.47, .33, .21), u) : mix(vec3(.50, .255, .155), vec3(.62, .345, .215), u); }
vec3 bPalette(float id, float sd){
  float t = fract(sd * .6180339), u = fract(sd * .7548777);
  if (bCrag()) return bCragPalette(id, t, u) * (.88 + .24 * u);
  if (bDune()) return bDunePalette(id, t, u) * (.92 + .14 * u);
  vec3 c = vec3(.50, .54, .59);                                              // pale steel
  if (id < .5) c = mix(vec3(.64, .67, .69), vec3(.84, .845, .84), t);
  else if (id < 1.5) c = t < .64 ? mix(vec3(.46, .50, .535), vec3(.62, .65, .67), u) : mix(vec3(.17, .195, .22), vec3(.31, .345, .38), u);  // blued steel, two in five of it dark
  else if (id < 2.5) c = t < .38 ? mix(vec3(.55, .46, .355), vec3(.68, .59, .47), u) : mix(vec3(.25, .165, .108), vec3(.44, .30, .195), u);  // weathered bronze to copper, some champagne
  else if (id < 3.5) c = mix(vec3(.74, .70, .63), vec3(.86, .84, .80), t);   // pale stone
  else if (id < 4.5) c = mix(vec3(.50, .415, .315), vec3(.64, .56, .445), t);   // warm concrete
  else if (id < 5.5) c = mix(vec3(.30, .18, .11), vec3(.42, .28, .18), t);   // terracotta boards
  return c * (.88 + .24 * u); }
// orthogonal maze of incised joints; returns coverage, and the slope towards the joint
float bMaze(vec2 m, float p, float s, float f, out vec2 g){
  vec2 q = m / p, c = floor(q), e = (q - c) * p; g = vec2(0.); float d = 9.;
  if (bH(c, s) > .52) { if (p - e.x < d) { d = p - e.x; g = vec2(1., 0.); } } else if (p - e.y < d) { d = p - e.y; g = vec2(0., 1.); }
  if (bH(c - vec2(1., 0.), s) > .52 && e.x < d) { d = e.x; g = vec2(-1., 0.); }
  if (bH(c - vec2(0., 1.), s) <= .52 && e.y < d) { d = e.y; g = vec2(0., -1.); }
  g *= (1.-smoothstep(.015,.045,d)) * (1.-smoothstep(.012,.04,f));
  return bLine(d, .013, f); }
/* The small cuboids of buildings-relief.js drawn on a flat face, for distances and heights where they are not built.
   up: 1 upright, 2 lying. Returns brightness; tilt is each front's own slight lean. */
float bCuboids(vec2 m, float up, float s, float f, out vec2 tilt, out float id){
  if (up > 1.5) m = m.yx; float c = floor(m.x / 7.), e = m.x - c * 7., k = mix(2.4, 4.6, bH(vec2(c, 3.), s)), left = step(e, k); float w = mix(7. - k, k, left); e = mix(e - k, e, left);
  vec2 col = vec2(c * 2. + left, 7.); float L = mix(5., 13., bH(col, s)), y = m.y / L + bH(col, s + 1.) * 9., r = floor(y), v = (y - r) * L;
  id = bH(vec2(col.x, r), s + 2.); float d = id * id * 2.2, d2 = fract(id * 37.7), a = fract(id * 91.3); tilt = (vec2(d2, a) - .5) * .09;
  // shade in the steps: wide where this front lies deep, a thin dark edge where it stands proud
  float q = .10 + (2.2 - d) * .27, sh = max((1.-smoothstep(q * .35,q + f,e)), (1.-smoothstep(q * .4,q * 1.3 + f,L - v))) * min(1., q * 1.6 / (f + .01));
  float hi = bLine(min(w - e, v), .05, f) * step(.6, d);
  return (.56 + .50 * smoothstep(0., 1.3, d)) * (1. - .80 * sh) * (1. + .35 * hi); }
/* What sheet metal reflects inside the canyon: a soft gradient from the shaded floor to the sky slot, bright along the
   axis. The shared reflection is made of 7 m squares, right for glass but a chequerboard on steel. */
vec3 bSheen(vec3 p, vec3 r, float rough){
  float az = abs(p.z), dir = r.z < 0. ? -1. : 1.; bool outw = dir * p.z > 38.; float rz = max(abs(r.z), .12 + rough * .45);
  float t = clamp((outw ? max(97.5 - az, 0.) : 36. + az) / rz, 1., 320.), hy = p.y + r.y * t, soft = 8. + rough * 110., esc = smoothstep(500. - soft, 500. + soft * .35, hy);
  vec3 sky = mix(uSkyAmb, vec3(dot(uSkyAmb, vec3(.3, .5, .2))), .6), g = lnGlow(clamp(hy, 0., 500.)), w = g * (.62 + 1.3 * pow(abs(r.x), 3.)) + uSunColor * abs(uSunDir.z) * .06 * smoothstep(uBounce.w - 30., uBounce.w + 30., hy) * step(uSunDir.z * dir, 0.);
  w += lnArt(vec3(p.x, clamp(hy, 0., 500.), 60.)) * vec3(1., .72, .46) * (.07 + .10 * (1.-smoothstep(4.,16.,abs(mod(hy, 100.) - 4.))));
  w *= mix(.45, 1., smoothstep(-.7, .15, r.y)); if (outw) w = mix(w, sky * .6, smoothstep(56., 72., az + 4.));
  return mix(w, sky * 1.2, esc); }
${regionPars}
void bClad(float id, float sd, vec2 m, float f, vec2 dx, vec2 dy, float up, out vec3 col){
  float lit = 1.; bBump = vec3((vec2(fract(sd * .4142), fract(sd * .7321)) - .5) * .085, 0.); float sd0 = sd;       // every cuboid leans a degree or two its own way
  bool dune = bDune(); int rg = bRg(); bGh = 0.;
  if (rg == 3 && up > 8.5) { bFold(m, sd, f, dx, dy, col); return; }
  if (!dune && up > .5 && f < 6. && rg < 1) { vec2 tl; float ci; lit = bCuboids(m, up, sd, f, tl, ci); lit = mix(lit, .8, smoothstep(2.5, 6., f)); bBump.xy = tl; if (ci > .92) id = id < .5 ? 1. : id < 1.5 ? 2. : id < 2.5 ? 0. : id; sd += floor(ci * 60.);
    if (ci < .13) {                                          // one in eight is glazed: rooms of their own warmth and brightness, a few dark
      vec2 rm = m / vec2(2.4, 3.5), fr = abs(fract(rm) - .5) * vec2(2.4, 3.5); float h = bH(floor(rm / vec2(2., 1.)), sd + 4.), h2 = fract(h * 37.), bar = max(bLine(1.2 - fr.x, .06, f), bLine(1.75 - fr.y, .11, f));
      bPane = mix(vec3(1., .60, .30), vec3(1., .82, .62), h2) * (step(.24, h) * (.25 + .75 * h2)) * (1. - bar) * smoothstep(.08, .5, lit) * (.05 + .62 * lnArt(vWP)) * (.75 + .5 * fract(rm.y)); lit *= mix(.22, .6, bar); } }
  if (rg > 0 && id < 5.5) { bRegion(rg, id, sd, m, f, dx, dy, lit, col); return; }
  col = bPalette(id, sd) * lit; vec2 g = vec2(0.); float X = mod(vBay * 140., 1400.);
  float streak = lnNoise(vec2(m.x * 1.7 + sd, m.y * .10)) * .6 + lnNoise(vec2(m.x * 6.1, m.y * .3 + sd)) * .4;
  float blot = lnFbm(m * .21 + sd * 3.7 + X);
  if (dune && (id < 1.5 || (id > 2.5 && id < 3.5))) {
    // plaster laid on by hand, or earth rammed in courses; rows of small deep openings, as in the old towns of the Najd
    float n1 = lnNoise(m * vec2(.9, 1.3) + sd), n2 = lnNoise(m * 5.1 + sd), fine = 1. - smoothstep(.05, .25, f);
    if (id > 2.5) { float y = m.y + .10 * sin(m.x * .7 + sd) + .07 * lnNoise(m * 1.7), c0 = floor(y / .62), h = bH(vec2(c0, 2.), sd), h2 = fract(h * 29.); col *= mix(vec3(1.), h > .72 ? vec3(1.20, 1.18, 1.14) : h > .45 ? vec3(.93, .88, .82) : h > .16 ? vec3(1.04, .97, .90) : vec3(.80, .66, .55), 1. - smoothstep(.5, 2., f));
      col *= .94 + .10 * h2; col *= 1. - .30 * bSeam(y, .62, .012, f); col *= .86 + .28 * mix(.5, lnNoise(m * vec2(9., 23.) + sd), fine); bBump.y += (h2 - .5) * .10 * fine; }
    else { float lift = floor(m.y / 1.15 + .12 * n1); col *= .93 + .13 * mix(.5, bH(vec2(lift, 4.), sd), id > .5 ? 1. : .4); col *= .90 + .20 * n1; }
    col *= .94 + .12 * mix(.5, n2, fine); col *= 1. - .22 * smoothstep(.50, .80, streak); col *= .90 + .20 * blot; bBump.xy += (vec2(n1, n2) - .5) * .13 * fine + (vec2(lnNoise(m * .7 + 5.), lnNoise(m * .7 + 11.)) - .5) * .10; bRough = .90; bMetal = 0.;
    if (up > .5 && f < 1.2) { vec2 q = vec2(1.15, 3.5), c = floor(m / q), e = (m / q - c - vec2(.5, .46)) * q; float row = bH(vec2(floor(c.x / 5.), c.y), sd + 1.), kind = bH(vec2(floor(c.x / 5.), c.y), sd + 7.);
      if (row > .52) { vec2 hw = kind < .34 ? vec2(.15, .62) : kind < .67 ? vec2(.21, .21) : vec2(.34 * clamp((.34 - e.y) / .68, 0., 1.), .34); float dd = max(abs(e.x) - hw.x, abs(e.y) - hw.y), in_ = 1. - smoothstep(-.01 - f * .5, .01 + f * .5, dd); in_ *= min(1., .30 / (f + .01)) * (kind > .66 ? step(.02, hw.x) : 1.);
        float top = smoothstep(-hw.y, hw.y, e.y), lamp = step(.62, fract(row * 53.)); col *= 1. - in_ * (.72 + .2 * top); col *= 1. + .16 * (1. - smoothstep(.0, .10 + f, abs(dd - .07))); bPane = vec3(1., .62, .30) * in_ * lamp * (1. - .7 * top) * (.04 + .55 * lnArt(vWP)); } }
  } else if (id < 2.5 || id > 5.5) {
    // brushed or weathered sheet in large plates; most plates are engraved with a maze of fine joints
    vec2 pl = id > 1.5 ? vec2(3.2, 5.6) : vec2(2.8, 5.2); vec2 pc = floor(m / pl + sd * .37); vec2 pq = fract(m / pl + sd * .37); pq = min(pq, 1. - pq) * pl;
    float ph = bH(pc, sd), seam = bLine(min(pq.x, pq.y), .011, f), mz = 0.;
    if (ph > (id < .5 ? .42 : id < 1.5 ? .48 : .66)) mz = bMaze(m, fract(ph * 31.) > .5 ? .58 : .94, sd, f, g);
    // each plate is very slightly dished, so light slides across it as on rolled sheet
    vec2 dish = fract(m / pl + sd * .37) - .5; bBump.xy += g * .22 + dish * vec2(.05, .16) + (vec2(fract(ph * 17.), fract(ph * 7.3)) - .5) * .03;
    col *= 1. + (fract(sd * .271) - .5) * .5 * dish.y;
    float t = textureGrad(tMetal, m * .37, dx * .37, dy * .37).g, own = fract(sd * .5497);
    col *= .97 + .06 * ph; col *= .80 + .36 * streak; col *= .86 + .28 * t;
    // kept above .31: below that the canyon's reflection breaks into large squares
    bRough = .33 + .20 * own + .10 * blot; bMetal = id < .5 ? .40 : .50;
    if (id > 1.5) { float ox = smoothstep(.40, .70, blot + .25 * streak); col = mix(col, vec3(.29, .20, .14), ox * .3); col = mix(col, vec3(.17, .20, .18), smoothstep(.66, .92, blot * .8 + ph * .35) * .4); bRough = .40 + .22 * ox; bMetal = .48 - .2 * ox; }
    col *= 1. - .68 * max(seam, mz);
  } else if (id < 3.5 && bCrag()) {
    // granite left rough from the quarry: blocks of uneven size, crystals up close, lichen and dark runs of water from afar
    vec2 pl = vec2(2.7, 1.75), pq = m / pl; pq.x += .5 * mod(floor(pq.y), 2.); vec2 pc = floor(pq); float ph = bH(pc, sd), seam = max(bSeam(pq.x * pl.x, pl.x, .014, f), bSeam(m.y, pl.y, .014, f));
    float n1 = lnNoise(m * 1.9 + ph * 31.), n2 = lnNoise(m * 7.3 + sd), cry = lnHash(floor(m * 42.)) * (1. - smoothstep(.008, .03, f));
    col *= .84 + .30 * ph; col *= .78 + .30 * n1 + .16 * n2; col *= .93 + .22 * cry; col = mix(col, vec3(.045, .043, .042), step(.86, cry) * .55 * (1. - smoothstep(.008, .03, f)));
    col = mix(col, vec3(.36, .37, .22), smoothstep(.60, .78, blot) * smoothstep(.45, .7, n2 * .5 + n1 * .5) * .45); col *= 1. - .42 * smoothstep(.52, .8, streak); col *= 1. - .62 * seam;
    bBump.xy += (vec2(fract(ph * 17.), fract(ph * 7.3)) - .5) * .16 + (vec2(n1, n2) - .5) * .30 * (1. - smoothstep(.1, .5, f)); bRough = .86; bMetal = 0.;
  } else if (id < 3.5) {
    vec2 pl = vec2(3.6, 6.3); float ph = bH(floor(m / pl), sd), seam = max(bSeam(m.x, pl.x, .012, f), bSeam(m.y, pl.y, .012, f));
    col *= .55 + .45 * textureGrad(tStone, m * .23 + ph, dx * .23, dy * .23).rgb / vec3(.62, .55, .47); col *= .96 + .06 * ph; col *= .84 + .24 * streak; col *= 1. - .5 * seam; bRough = .62; bMetal = 0.;
  } else if (id < 4.5) {
    float seam = max(bSeam(m.x, 4., .014, f), bSeam(m.y, 3.5, .014, f)); vec2 q = abs(fract(m / vec2(2., 1.75)) - .5) * vec2(2., 1.75);
    col *= .5 + .5 * textureGrad(tConcrete, m * .25, dx * .25, dy * .25).rgb / .55; col *= .74 + .36 * streak; col *= 1. - .5 * seam; col *= 1. - .5 * bLine(length(q), .035, f); bRough = .84; bMetal = 0.;
  } else {
    // upright terracotta and timber boards
    float b = floor(m.x / .24), ph = bH(vec2(b, floor(m.y / 3.5 + fract(b * .37))), sd);
    col *= mix(.72 + .5 * ph, .96, smoothstep(.1, .3, f)); col *= .8 + .4 * textureGrad(tTimber, m.yx * vec2(.2, .5) + ph, dx.yx * .3, dy.yx * .3).g / .4 * .7; col *= 1. - .6 * bSeam(m.x, .24, .018, f); bRough = .62; bMetal = 0.;
  }
}
/* Lined ceilings: timber coffers of uneven length between the beams (every 6.4 m), battens turning from one to the next.
   Few carry light: a cove glowing round the edge, or a small group of downlights. glow is radiance. */
void bCeiling(vec2 m, float sd, float f, vec2 dx, vec2 dy, out vec3 col, out vec3 glow){
  float X = (m.x - 3.2) / 6.4, cx = floor(X), ex = (X - cx) * 6.4, half2 = step(.62, bH(vec2(cx, 5.), sd)), wx = mix(6.4, 3.2, half2), ix = floor(ex / wx); ex -= ix * wx;
  float id = cx * 2. + ix, L = mix(2.6, 7.2, bH(vec2(id, 1.), sd)), Y = m.y / L + bH(vec2(id, 2.), sd) * 3., cy = floor(Y), ey = (Y - cy) * L;
  float h = bH(vec2(id, cy), sd + 3.), h2 = fract(h * 17.7), h3 = fract(h * 91.3), turn = step(.72, h3);
  vec2 q = min(vec2(ex, ey), vec2(wx - ex, L - ey)); float e = min(q.x, q.y), beam = 1. - smoothstep(.15, .17 + f, e);
  vec2 b = turn > .5 ? m.yx : m; vec2 bx = turn > .5 ? dx.yx : dx, by = turn > .5 ? dy.yx : dy; float k = floor(b.x / .20), ph = lnHash(vec2(k, floor(b.y / 3.1 + ph0(k)) + sd));
  col = mix(vec3(.40, .275, .175), vec3(.60, .44, .29), ph * (1.-smoothstep(.1,.3,f)) + .5 * smoothstep(.1, .3, f)) * (.82 + .36 * h2);
  col *= .55 + .9 * textureGrad(tTimber, b.yx * vec2(.22, .6) + ph, bx.yx * vec2(.22, .6), by.yx * vec2(.22, .6)).g; col *= 1. - .72 * bSeam(b.x, .20, .02, f);
  float lip = e - .17; col *= mix(1., .42, (1. - smoothstep(0., .55 + f, lip)) * (1. - beam)); col = mix(col, vec3(.30, .205, .135) * (.9 + .2 * h2), beam);     // the panel lies above its frame
  float art = lnArt(vWP), cove = step(h, .15), spots = step(.15, h) * step(h, .43), r = max(lip, 0.);
  glow = col * (vec3(1., .74, .50) * art * .10 + lnGlow(vWP.y) * vec3(1.12, 1., .84) * .55 * (1. - .6 * uNight));                                                       // light back from the paving
  glow += cove * (1. - beam) * col * vec3(1., .66, .36) * (.10 + art * 2.6) * exp(-r * 1.7) * smoothstep(-.02, .10 + f, lip);
  vec2 c = vec2(ex - wx * .5, ey - L * .5); float n = L > 4.6 ? 3. : 2., gap = 1.15, u = c.y + gap * n * .5, s = clamp(floor(u / gap), 0., n - 1.); vec2 d = vec2(c.x, u - (s + .5) * gap); float dd = dot(d, d);
  float cap = 1. - smoothstep(.065, .075 + f, sqrt(dd)), small = min(1., .012 / (f * f + 1e-5)), ring = bLine(abs(sqrt(dd) - .105), .02, f);
  col *= 1. - spots * .7 * ring; glow += spots * vec3(1., .70, .42) * ((.10 + art * 3.4) * cap * small + art * col * 1.1 * exp(-dd * 5.)); }
/* Somebody seen through a window: 0 nobody, 1 clothes, 2 skin, 3 hair or scarf, 4 trousers. */
float bPerson(vec2 p, float robe){
  float x = abs(p.x), y = p.y; if (y < 0. || y > 1.76 || x > .27) return 0.;
  if (length((p - vec2(0., 1.62)) / vec2(.088, .125)) < 1.) return y > 1.67 || x > .066 ? 3. : 2.; if (y > 1.44 && y < 1.54 && x < .05) return 2.;
  float w = y > .92 ? mix(.15, .2, smoothstep(.92, 1.34, y)) * sqrt(clamp((1.5 - y) / .1, 0., 1.)) : robe > .5 ? mix(.25, .16, y / .92) : .155;
  if (x < w) return y < .92 && robe < .5 ? (x < .016 && y < .8 ? 0. : 4.) : 1.;
  return x > .205 && x < .262 ? (y > .86 && y < 1.36 ? 1. : y > .76 && y <= .86 ? 2. : 0.) : 0.; }
/* The painted shops, one for each sign on the facades. n: 0 bakery 2 coffee 3 clinic 5 gallery 6 workshop 7 flowers 8 grocer 10 tailor 11 studio 12 pharmacy 13 kitchen 14 museum 15 lobby */
vec3 bTradeWall(float n){
  return n < 1. ? vec3(.66, .50, .33) : n < 3. ? vec3(.20, .25, .21) : n < 4. ? vec3(.72, .80, .78) : n < 6. ? vec3(.80, .80, .78) : n < 7. ? vec3(.46, .42, .37) : n < 8. ? vec3(.50, .58, .46) : n < 9. ? vec3(.62, .64, .54)
    : n < 11. ? vec3(.34, .22, .17) : n < 12. ? vec3(.58, .57, .58) : n < 13. ? vec3(.78, .84, .80) : n < 14. ? vec3(.74, .73, .68) : n < 15. ? vec3(.16, .17, .20) : vec3(.44, .31, .20); }
vec3 bGoodsHue(float n, float h){
  float k = fract(h * 41.7); vec3 a, b, c, d;
  if (n < 1.) { a = vec3(.62, .36, .13); b = vec3(.76, .52, .24); c = vec3(.44, .22, .08); d = vec3(.84, .68, .42); }
  else if (n < 3.) { a = vec3(.78, .74, .66); b = vec3(.34, .18, .09); c = vec3(.70, .42, .18); d = vec3(.12, .13, .12); }
  else if (n < 8.) { a = vec3(.80, .16, .26); b = vec3(.88, .62, .12); c = vec3(.82, .46, .62); d = vec3(.86, .84, .78); }
  else if (n < 9.) { a = vec3(.72, .12, .08); b = vec3(.24, .50, .12); c = vec3(.88, .48, .06); d = vec3(.86, .74, .18); }
  else if (n < 11.) { a = vec3(.12, .15, .24); b = vec3(.60, .54, .44); c = vec3(.34, .10, .12); d = vec3(.24, .28, .22); }
  else { a = vec3(.86, .88, .88); b = vec3(.16, .52, .40); c = vec3(.20, .40, .66); d = vec3(.84, .52, .30); }
  return (k < .25 ? a : k < .5 ? b : k < .75 ? c : d) * (.8 + .35 * h); }
/* A wall of the shop, b in metres along it and up; lit: what shines there. */
vec3 bTradeBack(float n, vec2 b, float len, float back, float sd, float f, vec3 wall, inout float lit){
  vec3 col = wall, q; float m = smoothstep(.03, .14, f), x = b.x, y = b.y, mid = x - len * .5;
  if (n < 1. || n > 1.5 && n < 2.5 || n > 7.5 && n < 8.5 || n > 11.5 && n < 12.5) {                      // shelves of goods
    float P = n < 1. ? .46 : n > 7.5 && n < 9. ? .5 : .4, wd = n < 1. ? .26 : n < 3. ? .17 : n < 9. ? .15 : .12, top = n < 3. && n > 1. ? 2.05 : 2.5, lo = n < 3. ? 1.0 : .25, sh = floor((y - lo) / P), fy = y - lo - sh * P, it = floor(x / wd), fx = (x / wd - it - .5) * wd;
    float bl = floor(x / (n < 9. && n > 7. ? .9 : .5)), h = bH(vec2(bl, sh), sd + n), hi = bH(vec2(it, sh), sd), tall = P * (n < 1. ? .42 : .5 + .25 * fract(h * 9.1));
    if (y > lo && y < top) { vec3 g = bGoodsHue(n, h) * (.82 + .3 * hi); float in_ = step(.03, fy) * step(fy, tall) * step(abs(fx), wd * .44) * step(.08, hi); if (n < 1.) in_ *= step(length(vec2(fx / (wd * .46), (fy - .03) / tall)), 1.);
      col = mix(wall * .5, g, mix(in_, .5, m)); col = mix(col, vec3(.62, .50, .36), step(fy, .03) * (1. - m)); lit += .10 * step(P - .05, fy); }
    if (n > 1. && n < 3. && y > 2.25 && y < 3.05 && abs(mid) < min(len * .32, 2.2)) { col = vec3(.035, .04, .038); float ln = fract((y - 2.25) / .13); col = mix(col, vec3(.75, .70, .58), step(.35, ln) * step(ln, .7) * step(.3, bH(floor(vec2(x / .09, y / .13)), sd)) * (1. - m)); } }
  else if (n < 4.) { if (y < 1.1) col = vec3(.50, .68, .66); col = mix(col, vec3(.3, .42, .42), step(abs(y - 1.1), .02)); }
  else if (n < 6.) { float c = floor(x / 2.3), h = bH(vec2(c, 3.), sd); vec2 p = vec2((x / 2.3 - c - .5) * 2.3, y - 1.75), s = vec2(.55 + .35 * h, .5 + .35 * fract(h * 7.)); if (abs(p.x) < s.x && abs(p.y) < s.y) { vec2 u = p / s; float a = lnNoise(p * 1.7 + h * 50.), e = step(.0, sin(u.x * (2. + 5. * h) + u.y * 3. * fract(h * 5.) + a * 4.)); col = mix(.5 + .45 * cos(6.28 * (h + vec3(0., .33, .67))), .5 + .4 * cos(6.28 * (fract(h * 3.7) + vec3(.1, .4, .6))), e) * .8; col = mix(col, vec3(.85, .82, .74), step(.9, max(abs(u.x), abs(u.y)))); } }
  else if (n < 7.) { if (y > .95 && y < 2.3) { col = vec3(.56, .42, .26); vec2 c = floor(b / vec2(.34, .45)), p = (b / vec2(.34, .45) - c - .5) * vec2(.34, .45); float h = bH(c, sd), a = step(abs(p.x), .02) * step(abs(p.y), .17), e = step(length(p - vec2(0., .12)), .035 + .04 * h) + step(abs(p.y - .14), .03) * step(abs(p.x), .09) * step(.5, h); col = mix(col, h > .6 ? vec3(.78, .26, .06) : vec3(.08, .09, .10), min(1., a + e) * step(.15, h) * (1. - m)); } else if (y < .95) col = vec3(.24, .25, .27) * (.8 + .4 * step(.03, fract(y / .24) * .24)); }
  else if (n < 8.) { float h = bH(floor(b / vec2(.19, .17)), sd), hb = bH(vec2(floor(x / .55), floor(y / .6)), sd + 2.); col = mix(vec3(.07, .16, .05), vec3(.18, .34, .10), lnNoise(b * 9. + sd)); if (y < 2.4) { vec2 p = (fract(b / vec2(.19, .17)) - .5) * vec2(.19, .17); col = mix(col, bGoodsHue(n, hb) * (.8 + .4 * h), mix(step(length(p), .035 + .05 * h) * step(.3, fract(y / .6)), .3, m)); } else col = mix(col, wall, smoothstep(2.4, 2.7, y)); }
  else if (n < 11.) { float c = floor(x / .1), h = bH(vec2(c, floor(x / 1.6)), sd); if (y > .7 && y < 1.75) col = mix(wall * .35, bGoodsHue(n, h), mix(step(.75 + .35 * fract(h * 5.), y) * step(.12, fract(x / .1)), .6, m)); else if (abs(y - 1.78) < .025) col = vec3(.7, .6, .42); else if (y > 2. && y < 2.9) { float r = floor(y / .15), k = bH(vec2(floor(x / .7), r), sd); col = bGoodsHue(n, k) * (.6 + .5 * step(.03, fract(y / .15) * .15)); } }
  else if (n < 12.) { if (back > .5 && abs(mid) < len * .3 && y < 2.9) col = mix(vec3(.72, .36, .24), vec3(.30, .46, .52), step(.5, lnHash(vec2(sd, 4.)))) * (.85 + .2 * y / 2.9); else col *= .9 + .1 * step(.03, fract(x / 1.2)); }
  else if (n < 14.) { vec2 t = fract(b / vec2(.2, .1) + vec2(.5 * mod(floor(y / .1), 2.), 0.)); col = wall * mix(1., .8, step(min(t.x * .2, t.y * .1), .008) * (1. - m)); if (back > .5 && y > 2.1 && y < 2.9 && abs(mid) < len * .34) col = vec3(.50, .51, .52) * (.7 + .5 * (y - 2.1)); else if (y > 1.35 && y < 1.95) { float c = floor(x / .36), h = bH(vec2(c, 1.), sd); vec2 p = vec2((x / .36 - c - .5) * .36, y - 1.62); col = mix(col, h > .5 ? vec3(.62, .30, .12) : vec3(.10), step(length(p), .09 + .05 * h) * step(.2, h)); } else if (y < .95) col = vec3(.44, .46, .47); }
  else if (n < 15.) { float c = floor(x / 1.9), h = bH(vec2(c, 7.), sd); vec2 p = vec2((x / 1.9 - c - .5) * 1.9, y); if (abs(p.x) < .6 && y > .9 && y < 2.3) { col = vec3(.50, .42, .30); float r = .10 + .13 * sin(clamp((y - 1.) / (.55 + .4 * h), 0., 1.) * 3.14) + .05 * h; if (abs(p.x) < r && y > 1. && y < 1.6 + .4 * h) col = mix(vec3(.42, .20, .10), vec3(.14, .30, .30), step(.5, h)) * (1.1 - 2.5 * abs(p.x)); else lit += .05; } }
  else { float sl = mix(1., 0., max(smoothstep(.008, .035, f), 1. - back)); col = wall * mix(.86, .6 + .36 * step(.06, fract(x / .32) * .32), sl); if (back > .5 && abs(mid) < 1.3 && abs(y - 1.9) < .5) col = vec3(.60, .46, .24); }
  return col; }
/* What stands on the floor: i 0 at the back, 1 near the window. True where a hits something. */
bool bTradeFit(float n, int i, vec2 a, float w, float sd, inout vec3 col, out float lit){
  lit = 0.; float x = a.x, y = a.y, h0 = lnHash(vec2(sd, n + 2.)); if (y > 2.) return false; bool cafe = n < 3. || n > 12.5 && n < 13.5, show = n > 4.5 && n < 5.5 || n > 13.5 && n < 14.5;
  if (show) { float c = floor(x / 2.4 + h0 + float(i) * .4), lx = (fract(x / 2.4 + h0 + float(i) * .4) - .5) * 2.4, h = bH(vec2(c, float(i)), sd + 1.); if (h < .35) return false; if (abs(lx) < .26 && y < .95) { col = vec3(.84) * (.8 + .6 * lx); return true; }
    float r = .07 + .12 * abs(sin((y - .95) * (4. + 4. * h))); if (y >= .95 && y < 1.35 + .35 * h && abs(lx) < r) { col = mix(vec3(.55, .32, .12), vec3(.16, .17, .19), step(.65, h)) * (1.15 - 2.5 * abs(lx)); return true; } return false; }
  if (i == 0) { float u0 = w * (.12 + .2 * h0), u1 = u0 + min(w * .55, 4.6); if (x < u0 || x > u1 || y > 1.04 || n > 10.5 && n < 11.5) return false; col = n > 14.5 ? vec3(.17, .17, .18) : n > 11. && n < 13. || n < 4. && n > 2.5 ? vec3(.82, .84, .84) : n > 12.5 ? vec3(.48, .49, .50) : n < 3. ? vec3(.34, .21, .12) : vec3(.50, .36, .22);
    if (y > .98) col = vec3(.74, .72, .67); else { col *= .86 + .2 * step(.02, fract((x - u0) / .6) * .6); if (n < 1. && y > .45) { col = bGoodsHue(n, bH(floor(vec2(x / .16, y / .25)), sd)) * .9; lit = .1; } } return true; }
  float P = cafe ? 2.2 : n > 14.5 || n < 4. && n > 2.5 ? 3.4 : 2.5, c = floor(x / P + h0), lx = (fract(x / P + h0) - .5) * P, h = bH(vec2(c, 5.), sd); if (h < .28) return false; float ax = abs(lx);
  if (cafe) { if (ax < .36 && abs(y - .74) < .02) { col = vec3(.62, .50, .36); return true; } if (ax < .03 && y < .74 || ax < .2 && y < .03) { col = vec3(.07); return true; } float q = ax - .62; if (abs(q) < .2 && (abs(y - .45) < .025 || y < .45 && abs(abs(q) - .18) < .014 || q > .16 && y > .45 && y < .88)) { col = vec3(.15, .10, .07); return true; } return false; }
  if (P > 3.) { if (ax < .95 && y < .42 && y > .08 || ax < 1. && ax > .84 && y < .62 && y > .08) { col = mix(vec3(.30, .38, .36), vec3(.52, .36, .24), step(.6, h)) * (y > .4 ? 1.15 : .9); return true; } return false; }
  if (n > 10.5 && n < 11.5) { if (ax < .02 && y < 1.75 || y < .5 && abs(ax - .4 * (.5 - y)) < .015) { col = vec3(.05); return true; } if (ax < .3 && y > 1.45 && y < 1.95) { col = vec3(.95); lit = .5; return true; } return false; }
  if (ax < .62 && y < .78) { col = (n > 7.5 && n < 8.5 ? vec3(.50, .36, .20) : vec3(.58, .54, .47)) * (.75 + .35 * step(.025, fract(y / .2) * .2)); return true; }
  if (ax < .58 && y < .80 + .16 * sqrt(max(0., 1. - pow(abs(fract(lx / .29) - .5) * 2., 2.)))) { col = bGoodsHue(n, bH(vec2(floor(lx / .29), c), sd + 3.)) * (.8 + .3 * lnHash(floor(a * 22.))); return true; } return false; }
${STREET_GLSL}
/* Radiance of the room seen through the window at uv (one unit per room). r points into the room. */
vec3 bRoom(vec2 uv, vec3 r, vec3 dim, float kind, float sd, float f, float day, float art, float vary){
  float trade = kind > 8.5 ? kind - 9. : -1., st = -1., sd1 = 0., right = 0.; int sk = 0;          // st: a shop one can enter, as street-looks.js lays it out
  float zc = floor(dim.z * 10. + .5), lk = 0., tint = -1.;
  if (kind > 59.5) { float q = kind - 60.; st = floor(q / 2.); right = q - st * 2.; sd1 = floor(zc / 16.); lk = zc - sd1 * 16.; if (sd1 > 2.5) sd1 = sd1 < 3.5 ? 0. : sd1 < 5.5 ? 1. : sd1 < 6.5 ? 2. : 1.; sk = sIndex(st, lk); trade = st < .5 ? 0. : st < 1.5 ? 8. : st < 2.5 ? 15. : st < 3.5 ? 2. : st < 4.5 ? 9. : st < 5.5 ? 12. : 10.; dim.z = 11.; }
  else if (kind > 24.5) { trade = kind - 25.; tint = zc; dim.z = 11.; }      // the painted room of a named shop
  if (trade > -.5) kind = trade < 3. || trade > 12.5 && trade < 13.5 ? 8. : 6.;
  vec2 c = floor(uv), q = uv - c; float h = bH(c, sd), h2 = fract(h * 17.13), h3 = fract(h * 91.7), h4 = fract(h * 293.3);
  float grand = step(3.5, abs(kind - 3.5) < .6 ? 9. : kind);                 // halls, shops, libraries: always lit
  float occ = grand > .5 ? 1. : smoothstep(0., .08, mix(.13, .74, clamp(art * 1.25, 0., 1.)) - h2);
  if (kind > .5 && kind < 1.5) occ = max(occ * .8, step(h2, .55) * .75);
  vec3 lampC = kind > .5 && kind < 1.5 ? vec3(1., .86, .70) : mix(vec3(1., .62, .33), vec3(1., .82, .61), h3);
  float on = occ * mix(.42, 1.12, h4) * (grand > .5 ? mix(.62, .85, art) : .62);
  vec3 wall = mix(vec3(.62, .56, .48), vec3(.72, .70, .66), h3);
  if (h4 > .72) wall = mix(vec3(.37, .255, .175), vec3(.22, .29, .26), step(.86, h4));
  if (kind > 4.5 && kind < 5.5) wall = mix(vec3(.50, .38, .26), vec3(.62, .58, .52), step(.5, h3));
  if (trade > -.5) { wall = bTradeWall(trade); lampC = vec3(1., .84, .64); if (trade > 2.5 && trade < 6. || trade > 10.5 && trade < 13.) lampC = vec3(1., .96, .90); if (tint > -.5) wall = nWall[int(tint + .5)] * .85; if (st > -.5) { wall = sWall[sk]; on = .76; lampC = st > .5 && st < 1.5 || st > 4.5 ? vec3(1., .88, .70) : vec3(1., .78, .55); } }
  vec3 avg = (st > -.5 ? mix(wall, sBack[sk], .4) : wall) * (lampC * on * .52 + day * vec3(.42, .46, .5)); 
  float far = smoothstep(.22, .7, f); if (far > .995) return avg * mix(1., .9, vary);
  vec3 p = vec3(q * dim.xy, 0.), inv = 1. / max(abs(r), vec3(1e-3));
  vec3 e = vec3(r.x > 0. ? dim.x - p.x : p.x, r.y > 0. ? dim.y - p.y : p.y, dim.z) * inv;
  float t = min(e.x, min(e.y, e.z)); vec3 s = p + r * t; vec3 col = wall; float glow = 0.;
  float fall = 1. - .55 * abs(s.x / dim.x - .5);
  if (t == e.y) {
    if (r.y < 0.) { col = kind > 6.5 && kind < 7.5 ? vec3(.62, .40, .20) : mix(vec3(.30, .19, .11), vec3(.45, .40, .33), step(.55, h3)); if (trade > -.5) { vec2 tl = abs(fract(s.xz / .9) - .5) * .9; col = mix(vec3(.44, .41, .37), vec3(.36, .24, .15), step(.6, h2)) * (1. - .25 * step(.44, max(tl.x, tl.y)) * (1. - smoothstep(.01, .06, f))); } else col *= .8 + .3 * step(.5, fract(s.x * 2.)); if (st > -.5) col = sFloor[sk]; fall *= .9;
      if (kind > 6.5 && kind < 7.5) col = mix(col, vec3(.9), step(abs(abs(s.x - dim.x * .5) - 3.), .05)); }
    else { col = st > -.5 ? sCeil[sk] : kind > 4.5 && kind < 5.5 ? vec3(.40, .28, .18) : vec3(.66, .63, .58);
      vec2 l = kind > .5 && kind < 1.5 ? vec2(1.6, 2.4) : vec2(2.6, dim.z); vec2 k = abs(fract(vec2(s.x, s.z) / l + vec2(.5, .5)) - .5) * l;
      glow = step(k.x, .09) * step(s.z, dim.z - .4) * (kind > .5 && kind < 1.5 ? step(k.y, .7) : 1.) * step(kind < .5 ? 2. : .0, 1.); }
  } else if (trade > -.5) { float bk = step(e.z, t); if (st > -.5 && lk > 4.5 && lk < 11.5 && bk > .5 && abs(s.y - 4.2) < .9 && abs(s.x - dim.x * .5) < 1.2) col = mix(sAcc[sk], vec3(.8, .74, .6), .55); else if (st > -.5) col = sWalls(sk, st, sd1, bk > .5 ? s.xy : s.zy, bk > .5 ? dim.x : dim.z, bk, bk > .5 ? 1. - right : 1. - abs(step(0., r.x) - right), sd, f, glow); else col = bTradeBack(trade, bk > .5 ? s.xy : s.zy, bk > .5 ? dim.x : dim.z, bk, sd, f, wall, glow); fall = bk > .5 ? fall : .9;
  } else if (t == e.z || kind == 3.) {
    vec2 b = t == e.z ? s.xy : s.zy; float shelf = 0.;
    if ((kind > 2.5 && kind < 3.5) || (kind > 5.5 && kind < 6.5 && h3 > .7) || (kind < .5 && h3 > .86)) shelf = 1.;
    if (shelf > .5) { float sh = floor(b.y / .42), bk = floor(b.x / .055 + sh * 7.), hh = bH(vec2(bk, sh), sd); float hk = fract(hh * 7.7); vec3 book = (hk < .25 ? vec3(.56, .52, .45) : hk < .45 ? vec3(.07, .12, .18) : hk < .62 ? vec3(.28, .07, .05) : hk < .8 ? vec3(.12, .15, .10) : vec3(.36, .22, .10)) * (.6 + .6 * fract(hh * 23.)); book = mix(book, vec3(.20, .165, .13), smoothstep(.02, .07, f));
      float fy = fract(b.y / .42) * .42; col = mix(vec3(.035), book, step(fy, .22 + .13 * fract(hh * 3.3)) * step(.14, bH(vec2(floor(b.x / .7), sh), sd + 4.))); col = mix(col, vec3(.42, .29, .18), max(step(.385, fy), step(fract(b.x / 1.1), .05))); fall = 1.05; glow = .05 * step(.385, fy); }
    else if (kind > 3.5 && kind < 4.5) { col = mix(col, vec3(.08, .16, .13), step(abs(b.x - dim.x * .5), dim.x * .32) * step(abs(b.y - 1.6), .65)); }
    else { float dx = dim.x * (.2 + .6 * h2); if (abs(b.x - dx) < .45 && b.y < 2.1) col *= .35;                          // door
      vec2 a = abs(b - vec2(dim.x * (.75 - .5 * h2), 1.75)); if (a.x < .3 + h4 * .5 && a.y < .4) col = mix(vec3(.75, .5, .25), vec3(.15, .28, .35), h3) * 1.1; }  // picture
    if (kind > 4.5 && kind < 5.5) {                                                            // hall: gallery, panelling, a tall artwork
      float gal = dim.y * .42; vec2 pq = abs(b - vec2(dim.x * (.3 + .4 * h2), dim.y * .68)); col *= .80 + .24 * step(.05, fract(b.x / .9)); if (b.y < gal) col = mix(col * .55, vec3(.09, .07, .055), step(fract(b.x / 2.2 + h2), .55) * step(b.y, gal - .9));
      if (abs(b.y - gal) < .16) col = vec3(.75, .70, .62); else if (b.y > gal && b.y < gal + 1.1) col = mix(col, vec3(.06), step(fract(b.x / .14), .16)); if (pq.x < dim.x * .13 && pq.y < dim.y * .17) col = mix(vec3(.62, .30, .12), vec3(.10, .22, .26), lnNoise(b * .9 + sd)) * (.6 + .7 * lnNoise(b * 2.7)); }
  } else if (kind > 5.5) col *= .8 + .3 * step(.5, fract(s.y * .5));
  // furniture and people on two planes parallel to the window
  for (int i = 0; i < 2; i++) {
    float z = st > -.5 ? sPlane(st, sd1, i) : dim.z * (i == 0 ? .62 : .26), tt = z * inv.z; if (tt > t) continue; vec3 a = p + r * tt; float n = bH(c + float(i) * 13., sd + 9.);
    float seat = kind > .5 && kind < 1.5 ? .74 : kind > 5.5 ? .95 : .72, cell = floor(a.x / 1.15 + n * 3.), ch = bH(vec2(cell, c.y + float(i) * 5.), sd + c.x);
    float lx = (fract(a.x / 1.15 + n * 3.) - .5) * 1.15; float occd = 0.;
    if (st > -.5) { float gl; if (sFit(sk, st, sd1, i, a.xy, dim.x, right, sd, col, gl)) { occd = 1.; glow = gl; } } else if (trade > -.5) { float gl; if (bTradeFit(trade, i, a.xy, dim.x, sd, col, gl)) { occd = 1.; glow = gl; } } else if (kind < 6.5 || kind > 7.5) if (ch > .42 && a.y < seat * (.6 + .6 * fract(ch * 7.)) && abs(lx) < .5) { col = mix(vec3(.32, .20, .12), ch > .75 ? vec3(.42, .36, .28) : vec3(.10, .13, .15), fract(ch * 13.)); occd = 1.; }
    float busy = kind > 4.5 ? .34 : .13, robe = step(.55, fract(ch * 43.)); if (fract(ch * 31.) < busy * step(.2, occ)) { vec2 pp = vec2(lx - (fract(ch * 71.) - .5) * .5, a.y - .02) / (.95 + .1 * fract(ch * 19.)); float who = bPerson(pp, robe); if (who > .5) {
      float tn = fract(ch * 57.); vec3 cl = tn < .3 ? vec3(.74, .73, .69) : tn < .5 ? vec3(.06, .06, .075) : tn < .65 ? vec3(.20, .30, .42) : tn < .8 ? vec3(.44, .20, .15) : vec3(.46, .44, .30);
      col = who < 1.5 ? cl : who < 2.5 ? mix(vec3(.52, .34, .24), vec3(.30, .18, .12), fract(ch * 83.)) : who < 3.5 ? (robe > .5 ? cl * .9 : vec3(.05, .035, .03)) : vec3(.10, .11, .15); col *= 1.06 - 6.5 * pp.x * pp.x; occd = 1.; if (trade > -.5) glow = 0.; } }
    if (occd > .5) { s = a; t = tt; fall = .95; if (trade < -.5) glow = 0.; }
  }
  float dl = day * exp(-s.z * .34) * (1.15 - .3 * s.y / dim.y);
  vec3 o = col * (lampC * on * fall * 1.02 + dl * vec3(.92, 1., 1.1)) + glow * lampC * on * 3.6;
  // pendants
  if (kind < .5 || kind > 7.5) { float z = dim.z * .5, tt = z * inv.z; if (tt < t) { vec3 a = p + r * tt; float lx = kind < .5 ? a.x - dim.x * (.3 + .4 * h2) : (fract(a.x / 1.9) - .5) * 1.9; if (length(vec2(lx, (a.y - dim.y + .95) * 1.3)) < .17) o = lampC * on * 5.; else if (abs(lx) < .012 && a.y > dim.y - .95) o = vec3(.02); } }
  // curtains and blinds just behind the glass
  if (kind < 2.5) {
    float w = kind > .5 && kind < 1.5 ? 0. : (h3 < .25 ? 1. : .16 + .22 * h4), side = min(q.x, 1. - q.x); float k = step(side, w * .5) * step(.18, h2);
    float bl = kind > .5 && kind < 1.5 ? step(1. - q.y, h4 * .75 - .12) : 0.;
    vec3 cl = mix(vec3(.74, .70, .62), h4 > .6 ? vec3(.48, .30, .18) : vec3(.42, .46, .46), step(.45, h4));
    if (k > .5) o = cl * (.72 + .28 * sin(uv.x * dim.x * 26.)) * (lampC * on * .42 + day * .55);
    if (bl > .5) o = mix(o, vec3(.62, .60, .56) * (lampC * on * .4 + day * .6), .35 + .6 * smoothstep(.2, .5, abs(fract(q.y * dim.y * 9.) - .5) + f * 2.)); }
  return mix(o, avg, far); }
void bWindow(vec3 V, vec3 N, vec3 T, float sd, float paint, float ao, float f1, vec2 dx, vec2 dy, out vec3 col){
  vec3 B = cross(N, T), dim = vRoom.xyz * .1; float kind = floor(vRoom.w + .5); vec2 uv = vST, q = fract(uv), m = uv * dim.xy; float f = f1;
  vec2 c = floor(uv); float h = bH(c, sd + 2.);
  vec3 r = vec3(dot(V, T), dot(V, B), max(-dot(V, N), .02));
  float art = lnArt(vWP), vis = lnSkyVis(vWP) * mix(.45, 1., ao), day = dot(uSkyAmb * .62 + uSunColor * .03, vec3(.3, .5, .2)) * vis;
  int rg = bRg(); bool wood = rg == 4 && kind > .5 && kind < 1.5 && mod(vWP.y, 100.) > 14.1 && vRoom.w < 60.;      // the glass halls of the Wadi Ranges are winter gardens
  vec3 rm; if (wood) { vec2 w2 = bAlong(m); rm = bGarden(w2, vec3(dot(V, abs(N.x) > .5 ? vec3(0., 0., vWP.z < 0. ? -1. : 1.) : vec3(1., 0., 0.)), V.y, r.z), f); } else rm = bRoom(uv, r, dim, kind, sd, f, day, art, h);
  // frames: jambs, a transom, and mullions whose rhythm depends on the use
  vec2 a = min(q, 1. - q) * dim.xy; float fw = kind > 3.5 ? .05 : .04;
  float bays = kind > .5 && kind < 1.5 ? 3. : kind > 3.5 && kind < 4.5 ? 4. : kind > 4.5 ? max(1., floor(dim.x / 2.6)) : 2.; if (wood) bays = 1.;
  float fr = max(bLine(a.x, fw * 1.6, f), bLine(a.y, fw * 1.6, f)); fr = max(fr, bLine(abs(fract(q.x * bays + .5) - .5) * dim.x / bays, fw * .7, f));
  float tr = kind > 2.5 && kind < 3.5 ? .5 : kind < .5 ? .0 : dim.y > 4.5 ? .62 : .24; if (wood) tr = 0.; if (tr > 0.) fr = max(fr, bLine(abs(q.y - tr) * dim.y, fw * .7, f));
  col = vec3(.075, .088, .095); if (wood) col = vec3(.050, .058, .056) * (1. - .45 * uNight);      // a faint mirror: by day too one looks in at the trees
  bRough = .045 + .02 * h; bMetal = 1.; bGlass = 1.; bBump.xy = (vec2(h, fract(h * 9.1)) - .5) * .012;
  bEmit = rm * vec3(.86, .92, .90) * (1. - .75 * pow(1. - clamp(r.z, 0., 1.), 4.));
  if (paint > .5) {
    // facade drawn on one flat face: slab edges, piers and shadowed reveals
    float sl = kind > 5.5 && kind < 6.5 ? .10 : mix(.15, .30, fract(sd * .37)), pr = fract(sd * .731) > .45 ? .13 : .03; float ff = f / max(dim.y, .1);
    float band = clamp((1.-smoothstep(sl - ff,sl + ff,q.y)) + smoothstep(1. - .05 - ff, 1. - .05 + ff, q.y), 0., 1.), pier = (1.-smoothstep(pr - ff,pr + ff,min(q.x, 1. - q.x)));
    // about three in five stay blank, whole patches at a time
    float blank = step(.42, lnNoise(c * vec2(.55, .62) + sd * 3.1 + mod(vBay, 97.)) * .8 + .2 * bH(c + 31., sd)); float s = max(max(band, pier), blank); s = mix(s, sl + .05 + pr * 1.5, smoothstep(.35, 1.2, ff));
    vec3 cc; float gR = bRough; vec3 bb = bBump; bClad(paint - 1., sd, m, f, dx * dim.xy, dy * dim.xy, blank * step(4.6, dim.y) * (1. + step(.5, fract(sd * .618))), cc); bBump = mix(bb, bBump, step(.5, s));
    float shade = 1. - .55 * smoothstep(.65, .95, q.y) * (1. - s); bEmit = bEmit * (1. - s) * shade + bPane * s; bGlass = max(1. - s, s * bGh);
    col = mix(col * shade, cc, s); bRough = mix(gR, bRough, s); bMetal = mix(1., bMetal, s); fr *= 1. - s;
  }
  if (rg == 4) bGlass = 0.;                                                         // the dark glass mirrors smoothly, not in squares
  col = mix(col, vec3(.055, .052, .05), fr); bEmit *= 1. - fr; bRough = mix(bRough, .42, fr); }
`;
const color = /* glsl */`
{
  float id = floor(vMat.x + .5), sd = floor(vMat.y + .5), pa = floor(vMat.z + .5), ao = vMat.w / 255.;
  bRough = .7; bMetal = 0.; bEmit = vec3(0.); bBump = vec3(0.); bGlass = 0.; vec3 col = vec3(.5);
  vec2 dx = dFdx(vST), dy = dFdy(vST); vec3 V = normalize(vWP - cameraPosition), N = normalize(vWN), T = normalize(vWT);
  vec2 sc = id > 9.5 && id < 10.5 ? vRoom.xy * .1 : vec2(1.); float f = sqrt(max(dot(dx * sc, dx * sc), dot(dy * sc, dy * sc))) * .8;
  bPane = vec3(0.); int rg = bRg(); if (id < 5.5) { bClad(id, sd, vST, f, dx, dy, pa, col); bEmit = bPane; bGlass = bGh; }
  else if (id < 6.5) { col = vec3(.052, .050, .050); bRough = .42; bMetal = .6; }
  else if (id < 7.5) {
    // timber: boards on small undersides, coffers on wide ceilings
    if (pa > .5) { bRough = .55; bCeiling(vST, sd, f, dx, dy, col, bEmit); } else {
    float b = floor(vST.x / .20), ph = lnHash(vec2(b, sd));
    col = mix(vec3(.38, .265, .17), vec3(.54, .40, .27), ph * (1.-smoothstep(.1,.3,f)) + .5 * smoothstep(.1, .3, f)); col *= .55 + .9 * textureGrad(tTimber, vST.yx * vec2(.22, .6) + ph, dx.yx * .4, dy.yx * .4).g; col *= 1. - .75 * bSeam(vST.x, .20, .02, f); bRough = .55; bEmit = col * vec3(1., .74, .50) * lnArt(vWP) * .07; } if (rg > 0) { col = bRgWood(rg, col); bEmit *= rg == 4 ? .7 : 1.; } }
  else if (id < 8.5) { vec3 g = textureGrad(tGrass, vST * .31, dx * .31, dy * .31).rgb; col = g * (.55 + .7 * lnFbm(vST * .33 + sd)) * vec3(.82, .95, .6); bRough = .95;
    vec2 q = (fract(vST / 5.2 + sd * .17) - .5) * 5.2; bEmit = col * vec3(1., .68, .38) * lnArt(vWP) * (.10 + 2.4 * exp(-dot(q, q) * .9)); }   // low lamps among the planting
  else if (id < 9.5) { vec2 c = floor(vST / vec2(1.2, .6)); col = vec3(.44, .40, .34) * (.82 + .3 * lnHash(c + sd)); col *= 1. - .4 * max(bSeam(vST.x, 1.2, .01, f), bSeam(vST.y, .6, .01, f)); bRough = .62; }
  else if (id < 10.5) bWindow(V, N, T, sd, pa, ao, f, dx, dy, col);
  else if (id < 11.5) { float n = vST.x / 1.9 + sd * .37, on = step(lnHash(vec2(floor(n), sd)), .55) * bLine(abs(fract(n) - .5) * 1.9, .42, f); on = mix(on, .24, smoothstep(.5, 1.6, f)); if (pa > .5) on = (.62 + .38 * step(.5, lnHash(vec2(floor(vST.x / 6.), sd)))) * .8; col = vec3(.09, .075, .06); bEmit = vec3(1., .66, .36) * on * (.12 + lnArt(vWP) * 2.6); }   // short fittings, unevenly spaced
  else if (id < 12.5) { float n = lnNoise(vST * 5.3 + sd), k = lnNoise(vST * 17. + sd); col = mix(vec3(.030, .055, .014), vec3(.16, .24, .06), n * k * 1.8); col = mix(col, vec3(.42, .05, .16), step(.80, n) * step(fract(sd * .413), .22)); bRough = .9; bBump = vec3((vec2(n, k) - .5) * 1.2, 0.); }
  else if (id < 13.5) {
    // very distant bays: the relief itself becomes a pattern
    vec2 c = floor(vST / vec2(9., 10.5) + vec2(0., .5 * step(.5, lnHash(floor(vST.xx / 9.) + sd)))); float h = bH(c, sd), h2 = fract(h * 13.7);
    col = (rg > 0 ? bRgPal(rg, bRgFar(rg, h), h2) : bPalette(floor(h * 5.99), floor(h2 * 255.))) * (.55 + .5 * h2); { vec2 tl; float ci; col *= .4 + .9 * bCuboids(vST * .7, 1., sd, f, tl, ci); } bMetal = .3; bRough = .5;
    float win = step(.66, h2); vec2 q = fract(vST / vec2(4.5, 3.5)); float on = step(lnHash(floor(vST / vec2(4.5, 3.5)) + sd), .45);
    float g = win * mix(step(.25, q.y), .75, smoothstep(.4, 1.5, f)); col = mix(col, vec3(.09, .10, .11), g * .8); bEmit = g * mix(on, .45, smoothstep(.8, 3., f)) * vec3(1., .7, .42) * (.04 + .62 * lnArt(vWP)); }
  else { col = vec3(.70, .67, .61) * (.92 + .1 * lnNoise(vST * .8)); bRough = .7; }
  float oc = mix(1., ao, id > 9.5 && id < 10.5 ? .6 : 1.);
  // Cladding between the grounds: light passed back and forth across the canyon, and washes from the planted ledges and
  // walks below. Weaker after dark, when the walls should fall back behind their windows.
  if (id < 5.5) { float up = mod(vWP.y + .5, 100.), keep = 1. - .78 * uNight; bEmit += col * oc * lnInside(vWP) * keep * (lnGlow(vWP.y) * vec3(1.06, 1., .93) * .30 + lnArt(vWP) * vec3(1., .85, .68) * (.075 + .085 * exp(-up / 26.))); }
  // After dark some clad cuboids are media surfaces (buildings-media.js). By day this is one comparison.
  if (uNight > .04 && (id < 5.5 || (id > 12.5 && id < 13.5))) { vec3 md = mdEmit(vWP, N, vBay, f, id > 12.5);
    if (md.r + md.g + md.b > 0.) { float k = smoothstep(.12, .8, uNight); bEmit = bEmit * (1. - .6 * k) + md * k * oc * (.72 + .25 * dot(col, vec3(.3, .5, .2))); } }
  diffuseColor.rgb = col * oc;
}`;
const rough = `roughnessFactor = clamp(bRough, .03, 1.); metalnessFactor = bMetal;`;
const normal = /* glsl */`{
  vec3 bT = normalize((viewMatrix * vec4(vWT, 0.)).xyz), bB = cross(normal, bT);
  normal = normalize(normal + bT * bBump.x + bB * bBump.y); }`;

let mat = null;
export function facadeMaterial() {
  if (mat) return mat;
  const T = (n, o) => ({ value: tex('textures/' + n + '.webp', { aniso: 4, ...o }) }), S = { srgb: true };
  mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6, metalness: 1 }), 'buildings', {
    uniforms: { tTimber: T('timber_deck_albedo', S), tConcrete: T('concrete_light_albedo', S), tStone: T('travertine_banded_albedo', S), tMetal: T('metal_brushed_albedo', S), tGrass: T('grass_albedo', S), ...mediaUniforms(), ...regionUniforms() },
    vPars, vertex, fPars, color, rough, normal, emissive: 'totalEmissiveRadiance = bEmit;',
  });
  const base = mat.onBeforeCompile; mat.onBeforeCompile = sh => { base(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
    radiance = mix(radiance, bSheen(vWP, inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix), material.roughness), lnInside(vWP) * (1. - .45 * bGlass));`); };
  mat.shadowSide = THREE.DoubleSide; return mat;
}

// Shop and institution names, English and Arabic, on one small atlas
const NAMES = [['Bakery', 'مخبز'], ['Library', 'مكتبة'], ['Coffee', 'قهوة'], ['Clinic', 'عيادة'], ['School', 'مدرسة'], ['Gallery', 'معرض'], ['Workshop', 'ورشة'], ['Flowers', 'زهور'],
  ['Grocer', 'بقالة'], ['Books', 'كتب'], ['Tailor', 'خياط'], ['Studio', 'استوديو'], ['Pharmacy', 'صيدلية'], ['Kitchen', 'مطبخ'], ['Museum', 'متحف'], ['Lobby', 'ردهة']];
export const SIGNS = NAMES.length;
let sign = null;
export function signMaterial() {
  if (sign) return sign;
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 1024); g.fillStyle = '#fff'; g.textBaseline = 'middle';
  NAMES.forEach(([en, ar], i) => { const y = i * 64 + 34; g.font = '500 38px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'left'; g.direction = 'ltr'; g.fillText(en, 10, y, 260); g.font = '500 38px "Noto Naskh Arabic", "Geeza Pro", Arial, sans-serif'; g.textAlign = 'right'; g.direction = 'rtl'; g.fillText(ar, 502, y, 210); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  sign = patch(new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: .5, metalness: .4 }), 'buildings-sign', { uniforms: { tSign: { value: t } }, vPars: 'varying vec2 vSg;', vertex: 'vSg = uv;', fPars: 'varying vec2 vSg; uniform sampler2D tSign;',
    emissive: 'totalEmissiveRadiance = vec3(1., .84, .62) * texture2D(tSign, vSg).r * (.35 + lnArt(vWP) * 2.2);' });
  return sign;
}
