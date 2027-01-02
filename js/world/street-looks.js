// What an ordinary shop that one can walk into looks like: one choice per shop front, used by the painted window that is seen from
// afar (buildings-material.js) and by the real room that takes its place close by (street-rooms.js). Pure data, no three.js.
import { rng, hash } from '../core/rng.js';

const OAK = 0xb98a5a, WALNUT = 0x5a3a24;
export const SIGNS = 16, TRADES = { 0: 'bakery', 8: 'grocer', 15: 'lobby' }, ORDER = ['bakery', 'grocer', 'lobby'], JAMB = .55, DESIGNS = 3, LOOKS = 5, CODE = 40;
/** floor, walls, back wall, lamp colour, { floor2, ceil, rough }, then wood and accent. The walls stay near the colour the window shows from afar. */
const look = (floor, wall, back, lamp, more, wood, accent) => Object.assign([floor, wall, back, lamp, more], { wood, accent });
export const PAINT = {
  grocer: [look(0xb9a88c, 0xcccec3, 0x90988a, 0xfff0d8, { floor2: 0xa8977c }, OAK, 0x2f6b45), look(0x8d8f88, 0xd6d5c9, 0x664e43, 0xffead0, { floor2: 0xd9d7cc }, WALNUT, 0xb5482a), look(0xa9765a, 0xd5ceb9, 0xac9a70, 0xfff0d8, {}, OAK, 0x1f4f6b), look(0x6f6a60, 0xcad1cc, 0x4e6664, 0xfff4e4, { ceil: 0x35393a }, 0xcaa878, 0xe0a030), look(0xc8bda6, 0xdad7cb, 0xa6aa96, 0xfff0d8, { floor2: 0x8aa08c }, 0x8a6038, 0x8a2f3c)],
  bakery: [look(0xb4835a, 0xcdbba2, 0x83604f, 0xffdcae, {}, OAK, 0x7a3a1a), look(0xd8cdb8, 0xd6c7b1, 0x677470, 0xffe2b8, { floor2: 0x6a625a }, WALNUT, 0x35524a), look(0x8a5f42, 0xdacab0, 0xb99c74, 0xffdcae, {}, 0xcaa06a, 0xa83a2a), look(0xc9b79c, 0xc7b095, 0xe1dace, 0xffe0b4, { floor2: 0xb07a58 }, 0x7a4c2c, 0x24406a), look(0x77706a, 0xd0bfa9, 0x704b47, 0xffdcae, { floor2: 0x938b82 }, 0xa87748, 0xd99a3a)],
  lobby: [look(0xcfc5b2, 0xaa9783, 0x6b5b4e, 0xffdfb4, { rough: .16 }, WALNUT, 0x35504a), look(0x4b4844, 0xa29180, 0xc0b6a7, 0xffe2bc, { rough: .18 }, OAK, 0x9a4a2c), look(0xb9a083, 0xb1a08c, 0x404746, 0xffe0b4, { rough: .2, floor2: 0xae9578 }, 0x6e4a2e, 0xc79a4a), look(0xdad6cc, 0xa28f79, 0x6e4942, 0xffe6c4, { rough: .14 }, 0x4a3020, 0x2f4468), look(0x6d5a4a, 0xb7a792, 0x5d6456, 0xffdcae, { rough: .2 }, 0x9a6c44, 0x7c8a5a)],
};

/** The shop front of a cell as shopfront() in buildings-facade.js draws it, from the same draws in the same order: change both together. */
export function frontOf(c) {
  const r = rng(c.r, 17), kind = r(), tall = kind < .24, full = kind > .86, rec = full ? 1.2 : r.pick([1.6, 2.2, 2.8]), hall = tall && r() < .25, w = c.x1 - c.x0 - 2 * JAMB, k = Math.max(1, Math.round(w / 1.9)), n = full ? 0 : r.int(0, k - 1);
  return { high: full ? 12.6 : tall ? 9.8 : 5.6, rec, plain: full || hall, door: JAMB + (n + .5) * w / k, half: w / k / 2 - .05 };
}
/** { trade, design, look, code } for a cell with such a shop, else null. code tells the shader: trade, layout, colours, and the side of the door. */
export function fitOf(c) {
  const trade = TRADES[c.r % SIGNS]; if (!trade) return null; const f = frontOf(c); if (f.plain) return null;
  const design = hash(c.r, 606) % DESIGNS, look = hash(c.r, 607) % LOOKS; return { ...f, trade, design, look, code: CODE + (f.door < (c.x1 - c.x0) / 2 ? 0 : 45) + ORDER.indexOf(trade) * 15 + design * 5 + look };
}
const lin = v => { v /= 255; return (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).toFixed(3); }, vec = h => `vec3(${lin(h >> 16)}, ${lin(h >> 8 & 255)}, ${lin(h & 255)})`;
const all = of => ORDER.flatMap(t => PAINT[t].map(l => vec(of(l)))).join(', ');
/** The colours of every look, and the walls and furniture of every layout as seen through the window from some distance. */
export const STREET_GLSL = /* glsl */`
vec3 sGoods(float n, float h){ vec3 c = bGoodsHue(n, h); return mix(c, vec3(dot(c, vec3(.35, .5, .15))), .3) * .85; }
const vec3 sFloor[15] = vec3[15](${all(l => l[0])});
const vec3 sWall[15] = vec3[15](${all(l => l[1])});
const vec3 sBack[15] = vec3[15](${all(l => l[2])});
const vec3 sCeil[15] = vec3[15](${all(l => l[4].ceil ?? 0x8d8a84)});
const vec3 sWood[15] = vec3[15](${all(l => l.wood)});
const vec3 sAcc[15] = vec3[15](${all(l => l.accent)});
vec3 bShelf(vec2 b, float lo, float rise, float wd, float n, vec3 wood, float sd, float m, inout float lit){
  float sh = floor((b.y - lo) / rise), fy = b.y - lo - sh * rise, it = floor(b.x / wd), h = bH(vec2(floor(it / 3.), sh), sd + n), hi = bH(vec2(it, sh), sd), tall = rise * (n < 1. ? .36 : .45 + .2 * fract(h * 9.1)), in_ = step(fy, tall) * step(abs(b.x / wd - it - .5), .44);
  vec3 c = mix(wood * .45, sGoods(n, h) * (.75 + .3 * hi), mix(in_, .42, m)); lit += .07 * step(rise - .05, fy); return mix(c, wood, step(rise - .035, fy) * (1. - m)); }
/* A wall of the shop: b along it and up, len its length; back 1 or a side wall 0; dr: the side wall next to the door. */
vec3 sWalls(int k, float t, float d, vec2 b, float len, float back, float dr, float sd, float f, inout float lit){
  vec3 wall = back > .5 ? sBack[k] : sWall[k], wood = sWood[k]; float m = smoothstep(.03, .14, f), x = b.x, y = b.y, mid = x - len * .5;
  if (t < .5) {
    if (back > .5) { float lo = d < .5 ? 9. : d < 1.5 ? 1. : .5, rs = d < 1.5 ? .5 : .44, top = d < 1.5 ? 2.5 : 3.1; if (y > lo && y < top && x > .4 && x < len - .4) return bShelf(b, lo, rs, .3, 0., wood, sd, m, lit);
      if (d < .5) { float u = x - len * (dr > .5 ? .6 : .4), e = min(1.5, len * .22); if (abs(u) < e && y < 1. + .9 * sqrt(max(0., 1. - u * u / (e * e)))) { if (abs(u) < .36 && y > 1.04 && y < 1.44) { lit += .5 * step(y, 1.16); return vec3(.02); } return vec3(.36, .13, .07) * (.85 + .15 * step(.05, fract(y / .11))); } if (abs(u) < .26 && y > 1.9) return vec3(.24, .07, .04); } return wall; }
    if (d < .5 && x > 2.4 && x < 7.2 && y > .6 && y < 2.44) return bShelf(b, .6, .46, .31, 0., wood, sd, m, lit);
    if (d > .5 && d < 1.5 && y < 1.05) return sAcc[k]; return wall; }
  if (t < 1.5) {
    if (back > .5) { if (d > .5 && d < 1.5) { if (y < 2.5 && x > .3 && x < len - .3) { if (y > 2.25 || y < .25) return vec3(.72, .78, .78); float q = (len - .6) / max(2., floor((len - .6) / .95 + .5)); if (abs(fract((x - .3) / q) - .5) > .47) return vec3(.3); lit += .12; return mix(bShelf(b, .3, .49, .105, 2., vec3(.5), sd, m, lit), vec3(.8, .86, .9), .25); } return wall; }
      float lo = d < .5 ? .55 : .4, top = d < .5 ? 2.47 : 2.8; if (x > .5 && x < len - .5 && y > lo && y < top) return bShelf(b, lo, d < .5 ? .48 : .4, .13, 8., wood, sd, m, lit); return wall; }
    float a = d < .5 ? 5.2 : d < 1.5 ? 3.4 : 3.2, e = d < .5 ? 9.6 : d < 1.5 ? 9.2 : 10., lo = d < .5 ? .55 : d < 1.5 ? .3 : .4; if (x > a && x < e && y > lo && y < (d < .5 ? 2.75 : d < 1.5 ? 2.4 : 2.8)) return bShelf(b, lo, d < .5 ? .44 : d < 1.5 ? .42 : .4, .14, 8., d > .5 && d < 1.5 ? vec3(.8) : wood, sd, m, lit); return wall; }
  if (back > .5) { float n = clamp(floor((len - .6) / 1.8), 1., 4.), u = mid / 1.75 + n * .5, c = (fract(u) - .5) * 1.75; if (u > 0. && u < n && y < 2.42 && abs(c) < .62) return y > 2.3 || abs(c) > .53 ? vec3(.55, .33, .08) : vec3(.30, .28, .24) * (.7 + .5 * step(.008, abs(c))); if (u > 0. && u < n && abs(c) < .12 && abs(y - 2.54) < .04) lit += .6; if (d < .5 && y < 3.2) return mix(wall, wood, mix(step(fract(x / .17), .45), .45, m)); return wall; }
  if (d > .5 && d < 1.5 && dr > .5 && x > 4.6 && x < 9.2 && y > .3 && y < 3.1) return mix(vec3(.02, .035, .012), vec3(.10, .20, .04), lnNoise(b * 7. + sd));
  if (d < .5 && dr > .5 && x > 5.3 && x < 7.9 && y > .66 && y < 1.94) return vec3(.42, .25, .08) * (.7 + .3 * step(.1, fract(y / .178)));
  if (d > 1.5 && abs(y - 1.75) < .65) { float c = floor((x - 1.) / 2.4), lx = (fract((x - 1.) / 2.4) - .5) * 2.4, h = bH(vec2(c, dr), sd); if (c >= 0. && c < 3. && abs(lx) < .6 + .2 * h) return abs(lx) > .55 + .2 * h ? vec3(.02) : mix(sAcc[k], vec3(.72, .6, .42), step(.5, fract(y * (1. + 2. * h) + lx * (h - .5)))); }
  return wall; }
/* What stands on two planes across the room; i 0 the further one. a: metres from the left and up, w the width, dx the door's half. */
float sPlane(float t, float d, int i){ return i == 0 ? (t < .5 ? (d < .5 ? 4.9 : d < 1.5 ? 5.85 : 7.6) : t < 1.5 ? (d < .5 ? 3.4 : d < 1.5 ? 4.75 : 7.5) : (d < .5 ? 4.3 : 3.6)) : t < .5 ? (d < .5 ? 99. : d < 1.5 ? 2. : 1.6) : t < 1.5 ? (d < .5 ? 1.1 : d < 1.5 ? 2.65 : 2.) : 99.; }
bool sFit(int k, float t, float d, int i, vec2 a, float w, float right, float sd, inout vec3 col, out float lit){
  lit = 0.; float x = right > .5 ? w - a.x : a.x, y = a.y, h; vec3 wood = sWood[k], top = vec3(.8, .78, .72);        // x from the side of the door
  if (t < .5) {
    if (i == 0) { float u0 = d < .5 ? max(.5, w * .5 - min(w * .4, 2.1)) : d < 1.5 ? .6 : max(.6, w * .14), u1 = d < .5 ? w - u0 : d < 1.5 ? w - 1.3 : min(w - .6, u0 + 5.); if (x < u0 || x > u1) return false; if (d > 1.5) { if (y > 1.05) return false; col = y > 1. ? top : wood; return true; } if (y > 1.32) return false; if (y > .8 && y < 1.28) { h = bH(floor(vec2(x / .31, y / .24)), sd); if (fract(y / .24) > .42) return false; col = sGoods(d < .5 ? 0. : 5., h); lit = .06; return true; } col = y > .76 ? top : wood; return true; }
    if (d > 1.5) { float c = x - (w > 5.5 ? min(w - 1.6, w * .25 + 2.1) : w - 1.1); if (abs(c) < .48 && y < .76) { col = wood * (y > .7 ? 1. : .5); return true; } return false; }
    float P = 2.1, c = floor(x / P), lx = (fract(x / P) - .5) * P; if (abs(x - w * .25) < 1. || c * P + P > w) return false; if (abs(lx) < .36 && abs(y - .74) < .02) { col = vec3(.8); return true; } if (abs(lx) < .035 && y < .74) { col = vec3(.02); return true; } if (abs(abs(lx) - .68) < .19 && abs(y - .46) < .03) { col = sAcc[k]; return true; } return false; }
  if (t < 1.5) {
    if (d > 1.5 && i == 0) { float e = max(.9, w * .16); if (x < e || x > w - e || y > 1.05) return false; col = y > 1. ? top : wood; return true; }
    if (d > 1.5) { float c = floor(x / .95), lx = (fract(x / .95) - .5) * .95; h = bH(vec2(c, 2.), sd); if (abs(x - w * .25) < 1.2 || abs(lx) > .36 || y > .62 - lx * lx) return false; col = y > .5 ? sGoods(h < .5 ? 0. : 8., h) * .8 : vec3(.52, .40, .24); return true; }
    if (d < .5) { if (x < .35 || x > w - .35 || abs(x - w * .25) < (i == 0 ? .2 : 1.3) || y > .98) return false; h = bH(vec2(floor(x / .6), float(i)), sd); col = y > .62 ? sGoods(8., h) * (.7 + .4 * lnHash(floor(a * 16.))) : wood; return true; }
    float L = 3.2, c = fract(x / L); if (c < .14 || c > .86 || y > 1.5 || i == 1 && x < L) return false; h = bH(floor(vec2(x / .5, y / .45)), sd); col = fract(y / .45) > .62 ? wood * .4 : sGoods(8., h); return true; }
  if (i == 1) return false; float u = x - (w > 6. ? max(1.9, min(w - 1.9, d < .5 ? w * .72 : w * .25 + 2.9)) : w - 1.2);
  if (d < .5) { if (abs(u) < 1. && y < .8 && y > .1 && (y < .62 || abs(u) < .98)) { col = mix(sAcc[k], vec3(.70, .62, .5), .3) * (y > .44 ? 1. : .8); return true; } return false; }
  if (d < 1.5) { float e = w > 6. ? 1.25 : .9; if (abs(u) < e && y < .44) { col = y > .36 ? wood : vec3(.72, .66, .55); return true; } if (abs(u) < e * .6 && y < .72) { col = vec3(.6, .56, .48); return true; } if (abs(u) < .07 && y < 2.6) { col = vec3(.18, .12, .07); return true; } vec2 q = vec2(u / (e * .95), (y - 2.9) / .65); if (dot(q, q) < .7 + .5 * lnNoise(a * 5. + sd)) { col = vec3(.08, .17, .04) * (.6 + .9 * lnNoise(a * 11.)); return true; } return false; }
  if (abs(u) < .7 && y < .35) { col = vec3(.72, .68, .6); return true; } if (abs(u) < .42 - .1 * y && y < 2.5 && lnNoise(a * 3. + sd) > .3) { col = vec3(.6, .5, .36); return true; } return false; }
`;
