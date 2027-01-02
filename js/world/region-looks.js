// The finishes of the four regions between km 10 and 79, read by buildings-material.js. Each has the six finishes of the
// city (silver metal, darker metal, bronze, stone, concrete, boards) in a material family of its own; colours come from one
// small table, so a further region costs a row and not a branch. lnRegion() in core/shared.js says which one a place lies in:
// 1 The Long Frames, 2 The Tidewater, 3 Red Foothills (folded metal), 4 Wadi Ranges up to km 79 (dark glass).
import * as THREE from 'three';

// lightest and darkest of each finish, sRGB, in the order of the six
const TABLE = [
  ['C6C1B6', 'DCD8CE', '6F7172', '8E9091', '8A725A', 'B0957A', 'DBD6CB', 'EBE6DC', 'B0A898', 'D0C8B8', '9A7A5C', 'B59472'],
  ['9CA091', 'BEC1AF', '6A7059', '8B947B', '5E7A6C', '8CA595', 'BDB496', 'D8D0B6', '8D866F', 'B0A88E', '7E4E38', 'A57253'],
  ['A6A8A4', 'D7DDDE', '484741', '62615C', '8A7152', 'BFA582', 'B2A98E', 'D6CCC0', '77736A', '918C7D', '6E2F22', '93452F'],
  ['161E1D', '2A3431', '3A484A', '516566', '3B3026', '5B4937', '2F3532', '4C5550', '4E5340', '6C7659', '54402F', '7A5F46'],
];
const lin = h => { const c = new THREE.Color(parseInt(h, 16)); return new THREE.Vector3(c.r, c.g, c.b); };      // Color converts from sRGB
export const regionUniforms = () => ({ uRg: { value: TABLE.flat().map(lin) } });

/** Needs lnRegion, bH, bLine, bSeam, bRough, bMetal, bEmit, bBump, bPane, vBay, vWN, vWT and the five textures of buildings-material.js. */
export const regionPars = /* glsl */`
uniform vec3 uRg[48];
float bGh;                                     // 1 where bClad has drawn a sheet of glass
int bRg(){ return lnRegion(vBay * 140.); }
vec3 bRgPal(int rg, float id, float t){ int i = (rg - 1) * 12 + int(min(id, 5.) + .5) * 2; return mix(uRg[i], uRg[i + 1], t); }
// metres along a wall, the same for every cuboid of it, so a pattern can run on across their edges
vec2 bAlong(vec2 m){ return abs(vWN.y) > .5 ? m : abs(vWN.x) > .5 ? vec2(abs(vWP.z), vWP.y) : vec2(vWP.x + (uOriginX - vBay * 140.), vWP.y); }
/* One facet of the folded skin (skins() in buildings-facade.js): m in metres from its most level edge, vRoom the shape of the
   triangle. Silver and champagne run into each other over whole blocks; the creases are a dark joint with a bright lip; most facets
   under the ridge are louvred along that edge, with long broken runs of low warm light behind them after dark. */
void bFold(vec2 m, float sd, float f, vec2 dx, vec2 dy, out vec3 col){
  vec2 C = vec2(vRoom.y * .1 - 6., vRoom.z * .1), A = C, B = C - vec2(vRoom.x * .1, 0.), q = m - vec2(vRoom.x * .1, 0.); float h = fract(sd * .6180339), h2 = fract(sd * .7548777);
  float d = max(min(m.y, min(abs(m.x * A.y - m.y * A.x) / max(length(A), .1), abs(q.x * B.y - q.y * B.x) / max(length(B), .1))), 0.), way = (vBay - 308.) / 149., big = lnNoise(vec2(vWP.x + uOriginX - vBay * 140. + 560. * mod(vBay, 97.), vWP.y) / vec2(35., 46.));
  col = mix(bRgPal(3, 0., .25 + .5 * big), bRgPal(3, 2., .3 + .6 * big), smoothstep(.40, .60, big * .8 + way * .55 - .17)) * (.86 + .24 * h);
  vec2 pl = vec2(3.6, 1.2), c = floor(m / pl); float ph = lnHash(c + sd), jn = bLine(d, .06, f), rim = bLine(abs(d - .17), .05, f), sm = max(bSeam(m.x, pl.x, .008, f), bSeam(m.y, pl.y, .008, f));
  col *= .95 + .10 * ph; col *= .86 + .22 * lnNoise(m * vec2(.5, 4.) + sd); col *= .88 + .20 * textureGrad(tMetal, m * .37, dx * .37, dy * .37).g / .30; bBump.xy = (vec2(ph, fract(ph * 13.)) - .5) * .035; bRough = .34 + .10 * h2; bMetal = .72;
  if (vRoom.w > .5) {
    float s = fract(m.y / .6), ft = smoothstep(.10, .26, f), gap = mix(1. - smoothstep(.42 - f, .42 + f, s), .42, ft) * smoothstep(.35, .5 + f, d), top = bLine(abs(s - .58) * .6, .03, f) * (1. - ft);
    float row = floor(m.y / .6), ln = 7. + 9. * fract(row * .731 + h), run = lnHash(vec2(floor(m.x / ln + fract(row * .37) * 3.), row + sd)), on = mix(step(.60, run) * (.55 + .45 * fract(run * 23.)), .30, smoothstep(.10, .45, f));
    col *= mix(1., .24, gap) * (1. + .5 * top); sm *= 1. - gap; bPane = mix(vec3(1., .44, .15), vec3(1., .58, .27), fract(run * 7.)) * gap * on * smoothstep(.5, 1.1, d) * (.01 + mix(.14, .30, uNight) * lnArt(vWP)); }
  col *= (1. - .82 * jn) * (1. - .42 * sm) * (1. + .45 * rim); }
/* A winter garden behind nearly black glass: floors 14 m apart, slender trees at three depths, each with its trunk on the floor, a few
   boughs and a crown in tufts. w metres along the wall and up; r the view ray along the wall, up and into the room. */
vec3 bGarden(vec2 w, vec3 r, float f){
  float yd = mod(w.y, 100.) - 14., lv = floor(w.y / 100.), fl = floor(yd / 14.), y0 = yd - fl * 14., rz = max(r.z, .06), far = smoothstep(.25, 1.1, f);
  float sz = vWP.z < 0. ? 3. : 59., hb = lnHash(vec2(floor((w.x + 70.) / 28.) + mod(vBay, 97.) * 5., fl + lv * 7. + sz));
  float art = lnArt(vWP), sky = dot(uSkyAmb * .9 + uSunColor * .05, vec3(.3, .5, .2)) * lnSkyVis(vWP), on = mix(mix(.22, .04, uNight), 1., step(mix(.44, .60, uNight), hb)) * (.5 + .5 * fract(hb * 9.));
  vec3 day = vec3(.86, .96, .88) * sky * .50, lamp = mix(vec3(1., .70, .38), vec3(.92, 1., .70), step(.78, fract(hb * 23.))) * art * on;
  float tb = 13. / rz, tv = r.y > 0. ? (13.7 - y0) / max(r.y, 1e-3) : max(y0 - .3, 0.) / max(-r.y, 1e-3), t = min(tb, tv); vec3 p = vec3(w.x, y0, 0.) + r * t, c;
  if (tv < tb) c = r.y > 0. ? vec3(.012, .015, .014) * day : mix(vec3(.030, .052, .018), vec3(.085, .12, .045), lnNoise(p.xz * 1.3)) * (day * .8 + lamp * .30 * (.3 + .7 * lnNoise(p.xz * .5 + hb * 9.)));
  else c = vec3(.022, .034, .028) * (day + lamp * .30 * exp(-p.y / 4.)) * (.6 + .8 * lnNoise(p.xy * vec2(.35, .2) + hb * 31.));
  for (int i = 2; i >= 0; i--) {                 // from the back to the front
    float z = 1.4 + float(i) * 3.7, tt = z / rz; if (tt > t) continue; vec2 a = vec2(w.x, y0) + r.xy * tt;
    float X = a.x / 5.2 + float(i) * .37, k = floor(X), h = lnHash(vec2(k + mod(vBay, 97.) * 31., fl + lv * 7. + float(i) * 19. + sz)); if (h < .34) continue;
    float h2 = fract(h * 29.), h3 = fract(h * 173.), x = (X - k - .5) * 5.2 + (h2 - .5) * 1.2, H = mix(4.6, 12.4, h3), slim = mix(.55, 1., fract(h * 71.)); x -= (h2 - .5) * a.y * .14 + .22 * sin(a.y * .9 + h * 40.);
    float cy = H * mix(.42, .62, h2), n = lnNoise(a * 1.6 + h * 50.), n2 = lnNoise(a * 5.3 + h * 9.), n3 = mix(lnNoise(a * 15.), .5, smoothstep(.04, .2, f)), body = 0., lum = 0.;
    for (int j = 0; j < 4; j++) { float g = float(j), hj = fract(h * (37. + g * 61.)), side = mod(g, 2.) < .5 ? 1. : -1.; vec2 o = vec2(side * slim * (.35 + .95 * hj) * (1. - g * .16), cy + (H - cy) * (g * .25 + .12 * hj)), e = (vec2(x, a.y) - o) / vec2(slim * (1.05 + .5 * hj), .55 + .75 * hj); float q = 1. - dot(e, e); if (q > body) { body = q; lum = e.y; } }
    float leaf = smoothstep(.12, .34 + f, body * .75 + (n * .35 + n2 * .40 + n3 * .25 - .5) * 1.5), wt = .045 + .05 * h2;
    float tr = (1. - smoothstep(wt, wt + .03 + f, abs(x))) * step(a.y, H - .6) * step(.3, a.y) * min(1., wt * 2.4 / (f + .05)), q = a.y - cy * .72, s = abs(abs(x) - q * mix(.30, .62, h2)), br = (1. - smoothstep(.025, .05 + f, s)) * step(0., q) * step(q, (H - cy) * .8) * min(1., .08 / (f + .04));
    float dim = 1. / (1. + float(i) * .55); vec3 Lt = (day + lamp * (.24 + .80 * exp(-a.y / 5.))) * dim, pale = mix(vec3(.34, .46, .22), vec3(.66, .64, .48), fract(h * 7.)) * (.16 + .62 * n2 + .34 * n3) * (.55 + .55 * clamp(lum + .3, 0., 1.2));
    c = mix(c, vec3(.46, .43, .34) * (.55 + .5 * n3) * Lt, max(tr, br) * .92); c = mix(c, pale * Lt, leaf * mix(.95, .55, far)); }
  float slab = bLine(min(y0, 14. - y0), .26, f); return mix(c, vec3(.03) * day, slab); }
/* Sheets of nearly black glass, 4.7 m wide and 7 m high, no two quite in one plane. */
void bSheet(vec2 w, float f, out vec3 col){
  vec2 pl = vec2(4.6667, 7.), o = vec2(w.x + 70., mod(w.y, 100.) - 14.), c = floor(o / pl), q = (o / pl - c) * pl; float h = bH(c + floor(w.y / 100.) * 17., vWP.z < 0. ? 5. : 11.);
  float jn = max(bLine(min(q.x, pl.x - q.x), .03, f), bLine(min(q.y, pl.y - q.y), .03, f)); vec3 V = normalize(vWP - cameraPosition), A = abs(vWN.x) > .5 ? vec3(0., 0., vWP.z < 0. ? -1. : 1.) : vec3(1., 0., 0.);
  vec3 r = vec3(dot(V, A), V.y, max(-dot(V, vWN), .02)); bPane = bGarden(w, r, f) * (1. - .8 * pow(1. - clamp(r.z, 0., 1.), 4.)) * (1. - jn);
  col = mix(vec3(.125, .130, .130) * (1. - .68 * uNight), vec3(.030, .032, .032), jn); bBump.xy = (vec2(h, fract(h * 9.1)) - .5) * .03; bRough = mix(.05 + .03 * h, .45, jn); bMetal = 1.; bGh = 1. - jn; }

void bRegion(int rg, float id, float sd, vec2 m, float f, vec2 dx, vec2 dy, float lit, out vec3 col){
  float t = fract(sd * .6180339), u = fract(sd * .7548777), X = mod(vBay * 140., 1400.), fine = 1. - smoothstep(.05, .22, f); vec2 w = bAlong(m), g = vec2(0.);
  // what changes along the way: rust gains on the sea-green stone, champagne on the silver
  if (rg == 2) { if (id > 1.5 && id < 2.5 && u > .38) id = t < .6 ? 0. : 1.;                                // verdigris only here and there
    float fl = lnHash(vec2(floor(w.x / 1.75) + mod(vBay, 97.) * 80., floor(w.y / 100.) + (vWP.z < 0. ? 3. : 9.)));      // a few upright strips of it, one block wide, more to the east
    if (id > 4.5) id = 0.; if (id < 1.5 && abs(vWN.y) < .5 && fl < .035 + .075 * (vBay - 190.) / 117.) id = 5.; }
  col = bRgPal(rg, id, t) * (.92 + .16 * u) * lit;
  if (rg == 3 && id < 2.5) { float way = (vBay - 308.) / 149., big = lnNoise(vec2(w.x / 35. + 4. * mod(vBay, 97.), w.y / 46. + (vWP.z < 0. ? 0. : 31.)));      // one skin: silver and champagne run into each other over whole blocks, whatever the cuboid behind
    col = mix(bRgPal(3, 0., .35 + .5 * big), bRgPal(3, 2., .3 + .6 * big), smoothstep(.40, .60, big * .8 + way * .55 - .17)) * (id > .5 && id < 1.5 ? .58 : 1.); }
  float streak = lnNoise(vec2(m.x * 1.7 + sd, m.y * .10)) * .6 + lnNoise(vec2(m.x * 6.1, m.y * .3 + sd)) * .4, blot = lnFbm(m * .21 + sd * 3.7 + X); bRough = .8; bMetal = 0.;
  if (rg == 4 && id > .5 && id < 1.5 && abs(vWN.y) < .5) { bSheet(w, f, col); return; }
  if (rg == 3 && id < 2.5) {                     // the metal that is not folded: standing seams, quiet beside the skin
    float b = floor(m.x / .7), ph = bH(vec2(b, floor(m.y / 7. + fract(b * .37))), sd); col *= (.84 + .22 * ph) * (.80 + .28 * streak); col *= .88 + .20 * textureGrad(tMetal, m * .37, dx * .37, dy * .37).g / .30; col *= 1. - .6 * bSeam(m.x, .7, .025, f); bBump.x += (ph - .5) * .05; bRough = .44; bMetal = .6; return; }
  if (id < .5) {
    if (rg == 1 || rg == 3) {                    // smooth pale concrete in large plates
      vec2 pl = vec2(7., 3.5); float ph = bH(floor(m / pl), sd); col *= .95 + .08 * ph; col *= .90 + .20 * mix(.5, lnNoise(m * 2.3 + sd), fine); col *= .84 + .24 * streak; col *= 1. - .55 * max(bSeam(m.x, pl.x, .012, f), bSeam(m.y, pl.y, .012, f)); bRough = .74; }
    else if (rg == 2) {                          // sea-grey stone in tall sawn blocks, a green bloom where water has run
      vec2 pl = vec2(1.75, 3.5), q = m / pl; q.y += .5 * mod(floor(q.x), 2.); float ph = bH(floor(q), sd); col *= .84 + .30 * ph; col *= .62 + .38 * textureGrad(tStone, m.yx * .23 + ph, dx.yx * .23, dy.yx * .23).g / .324;
      col = mix(col, vec3(.13, .165, .11), smoothstep(.50, .80, streak) * .5); col *= .88 + .24 * blot; col *= 1. - .55 * max(bSeam(m.x, pl.x, .012, f), bSeam(q.y * pl.y, pl.y, .012, f)); bBump.xy += (vec2(fract(ph * 17.), fract(ph * 7.3)) - .5) * .05; }
    else { col *= .80 + .40 * streak; col *= 1. - .6 * max(bSeam(m.x, 1.4, .012, f), bSeam(m.y, 7., .012, f)); bRough = .42; bMetal = .45; }      // blackened steel
  } else if (id < 1.5) {
    if (rg == 2) {                               // green schist split into thin courses
      float y = m.y + .05 * lnNoise(m * 1.3), c0 = floor(y / .22), h = bH(vec2(c0, floor(m.x / 1.3 + bH(vec2(c0, 1.), sd) * 3.)), sd), k = 1. - smoothstep(.06, .24, f); col *= mix(1., .66 + .70 * h, k); col *= 1. - .42 * bSeam(y, .22, .014, f); col *= .82 + .32 * blot; bBump.y += (h - .5) * .22 * k; bRough = .72; }
    else { float ph = bH(floor(m / vec2(5.6, 1.4)), sd); col *= .86 + .24 * ph; col *= .84 + .26 * streak; col *= 1. - .62 * max(bSeam(m.x, 5.6, .010, f), bSeam(m.y, 1.4, .012, f)); bBump.y += (ph - .5) * .05; bRough = .44; bMetal = .45; }      // smoked steel, zinc: long plates
  } else if (id < 2.5) {
    float s = rg == 2 ? .9 : rg == 4 ? .35 : 1.4, b = floor(m.x / s), ph = bH(vec2(b, floor(m.y / 5.25 + fract(b * .37))), sd); col *= .86 + .26 * ph;
    if (rg == 2) { float pat = smoothstep(.34, .62, blot * .75 + streak * .35); col = mix(vec3(.20, .135, .065) * (.7 + .6 * ph) * lit, col, pat); col = mix(col, vec3(.31, .43, .36) * lit, smoothstep(.66, .86, streak) * .55); bRough = .48 + .3 * pat; bMetal = .55 * (1. - pat); }
    else { col *= .74 + .44 * streak; bRough = .46; bMetal = .46; }
    col *= 1. - .6 * bSeam(m.x, s, s * .028 + .006, f); bBump.x += (ph - .5) * .06 + sin(m.x / s * 6.2832) * (rg == 4 ? .30 : .04) * fine;
  } else if (id < 3.5) {
    if (rg == 3) {                               // flutes, .7 m from one to the next, a quiet joint every two storeys
      float q = fract(m.x / .7) - .5, k = 1. - smoothstep(.10, .34, f), gr = smoothstep(.26, .5, abs(q)), ph = bH(floor(m / vec2(4.2, 7.)), sd); col *= mix(.80, 1.06 - .62 * gr, k); bBump.x += sin(q * 6.2832) * .55 * k;
      col *= .95 + .08 * ph; col *= .80 + .30 * streak; col *= .92 + .16 * blot; col *= 1. - .5 * bSeam(m.y, 7., .014, f); col *= 1. - .45 * bSeam(m.x, 4.2, .05, f); bRough = .82; }
    else if (rg == 4) {                          // wet stone: split blocks under a film that runs
      vec2 pl = vec2(3.6, 1.75), q = m / pl; q.x += .5 * mod(floor(q.y), 2.); float ph = bH(floor(q), sd), run = lnNoise(vec2(m.x * 2.3 + sd, m.y * .07)) * .55 + lnNoise(vec2(m.x * 7.7, m.y * .35 + uTime * 1.3)) * .45, wet = smoothstep(.36, .62, run);
      float n1 = lnNoise(m * 1.9 + ph * 31.); col *= .74 + .34 * ph + .24 * n1; col *= 1. - .55 * max(bSeam(q.x * pl.x, pl.x, .014, f), bSeam(m.y, pl.y, .014, f)); col = mix(col, vec3(.075, .11, .045), smoothstep(.52, .74, blot) * (1. - wet) * .6); col *= 1. - .30 * wet;
      bBump.xy += (vec2(n1, run) - .5) * .18 * (1. - smoothstep(.1, .5, f)); bRough = mix(.72, .16, wet); }
    else if (rg == 2) {                          // cream limestone full of shells
      vec2 pl = vec2(3.5, 1.75), q = m / pl; q.x += .5 * mod(floor(q.y), 2.); float ph = bH(floor(q), sd), sh = lnNoise(m * 11. + sd); col *= .90 + .16 * ph; col *= 1. - .22 * smoothstep(.62, .80, sh) * fine; col *= .84 + .26 * streak; col *= 1. - .48 * max(bSeam(q.x * pl.x, pl.x, .012, f), bSeam(m.y, pl.y, .012, f)); bRough = .80; }
    else {                                       // shell limestone in long low courses
      vec2 pl = vec2(3.5, .875), q = m / pl; q.x += .5 * mod(floor(q.y), 2.); float ph = bH(floor(q), sd); col *= .90 + .16 * ph; col *= .60 + .40 * textureGrad(tStone, m * .23 + ph, dx * .23, dy * .23).g / .324; col *= .86 + .22 * streak; col *= 1. - .42 * max(bSeam(q.x * pl.x, pl.x, .010, f), bSeam(m.y, pl.y, .012, f)); bRough = .72; }
  } else if (id < 4.5) {
    if (rg == 1 || rg == 4) {                    // board-marked concrete: a tone to each board, tie holes, dark runs, moss in the wet region
      float b = floor(m.y / .16), L = 2.6 + 1.6 * bH(vec2(b, 1.), sd), xx = m.x / L + bH(vec2(b, 2.), sd) * 5., h = bH(vec2(floor(xx), b), sd + 3.), k = 1. - smoothstep(.04, .16, f);
      col *= mix(1., .84 + .32 * h, k); col *= 1. - .34 * bSeam(m.y, .16, .008, f); bBump.y += (h - .5) * .16 * k; col *= mix(1., .55 + .45 * textureGrad(tTimber, m * vec2(.3, .55) + h, dx * .4, dy * .4).g / .0626, .30 * fine);
      vec2 q = abs(fract(m / vec2(2., 1.92)) - .5) * vec2(2., 1.92); col *= 1. - .62 * bLine(length(q), .03, f); col *= 1. - .42 * bSeam(m.y, 3.84, .016, f); col *= .92 + .18 * blot;
      if (rg == 1) col *= 1. - .46 * smoothstep(.52, .84, streak); else col = mix(col * (.72 + .36 * streak), vec3(.060, .080, .030), smoothstep(.54, .78, blot * .7 + streak * .35) * .6); bRough = .88; }
    else if (rg == 2) {                          // wet sand, poured in thin lifts
      float y = m.y + .05 * sin(m.x * .8 + sd), h = bH(vec2(floor(y / .5), 2.), sd); col *= mix(1., .84 + .28 * h, 1. - smoothstep(.2, .8, f)); col *= .88 + .20 * mix(.5, lnNoise(m * vec2(3., 11.) + sd), fine); col *= .80 + .32 * streak; col *= 1. - .25 * bSeam(y, .5, .012, f); bRough = .70; }
    else { vec2 pl = vec2(3.5, 7.); float ph = bH(floor(m / pl), sd); col *= .88 + .20 * ph; col *= .55 + .45 * textureGrad(tConcrete, m * .25, dx * .25, dy * .25).g / .41; col *= .76 + .36 * streak; col *= 1. - .6 * max(bSeam(m.x, pl.x, .018, f), bSeam(m.y, pl.y, .018, f)); bRough = .86; }
  } else if (rg == 2) {                          // rust-red stone, tall blocks like its neighbours, darker runs
    vec2 pl = vec2(1.75, 3.5), q = m / pl; q.y += .5 * mod(floor(q.x), 2.); float ph = bH(floor(q), sd); col *= .78 + .40 * ph; col *= .76 + .42 * blot; col = mix(col, vec3(.10, .045, .025), smoothstep(.55, .85, streak) * .55); col *= 1. - .5 * max(bSeam(m.x, pl.x, .012, f), bSeam(q.y * pl.y, pl.y, .012, f)); bRough = .84;
  } else {                                       // boards: lying cedar, upright terracotta rods, smoked cedar battens
    vec2 b2 = rg == 3 ? m : m.yx, bx = rg == 3 ? dx : dx.yx, by = rg == 3 ? dy : dy.yx; float s = rg == 4 ? .14 : .2, b = floor(b2.x / s), ph = bH(vec2(b, floor(b2.y / 3.5 + fract(b * .37))), sd), k = 1. - smoothstep(.05, .2, f);
    col *= mix(1., .74 + .52 * ph, k); col *= mix(1., .6 + .4 * textureGrad(tTimber, b2.yx * vec2(.2, .5) + ph, bx.yx * .3, by.yx * .3).g / .0626, .5); col *= 1. - (rg == 1 ? .6 : .78) * bSeam(b2.x, s, rg == 1 ? .012 : .024, f); bRough = .64; }
  // after dark the feet of the pillars stand in light from the water below them, sea-green with a warm one now and then
  if (rg == 2 && abs(vWN.y) < .5 && uNight > .02) { float up = mod(vWP.y, 100.) - 14., k = floor(w.x / 9.) + mod(vBay, 97.) * 16. + floor(vWP.y / 100.) * 7. + (vWP.z < 0. ? 0. : 400.), h = lnHash(vec2(k, 5.)), e = abs(fract(w.x / 9.) - .5);
    if (up > 0. && h > .30) bPane += col * mix(vec3(.34, 1., .76), vec3(1., .72, .42), step(.78, h)) * lnArt(vWP) * uNight * exp(-up / 8.) * (1. - smoothstep(.10, .48, e)) * .85; }
  // the foot of the Tidewater: a dark band of weed with a ragged edge, as high as the spring tides
  if (rg == 2 && vWP.y < 7.) col = mix(col, vec3(.030, .042, .026) * (.7 + .6 * streak), (1. - smoothstep(3.1, 4.3, vWP.y + 1.3 * (streak - .5))) * .88);
}
/* Lined ceilings and boards in the colours of the region: board-marked concrete, pale stone, zinc, smoked cedar. */
vec3 bRgWood(int rg, vec3 c){ float L = dot(c, vec3(.3, .55, .15)); return rg == 1 ? mix(c, L * vec3(1.30, 1.16, .98), .72) * 1.12 : rg == 2 ? L * vec3(1.20, 1.16, .92) * 1.25 : rg == 3 ? L * vec3(.98, .92, .84) * .62 : c * vec3(.44, .46, .47); }
// very distant bays: which finish a cuboid of the pattern has
float bRgFar(int rg, float h){ float u = fract(h * 53.1); return u < .58 ? (rg == 1 ? 4. : rg == 2 ? 0. : rg == 3 ? (vWP.z < 0. ? 2. : 3.) : 1.) : floor(h * 5.99); }
`;
