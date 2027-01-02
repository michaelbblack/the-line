// What an ordinary shop that one can walk into looks like: one choice per shop front, used by the painted window that is seen from
// afar (buildings-material.js) and by the real room that takes its place close by (street-rooms.js). Pure data, no three.js.
import { rng, hash } from '../core/rng.js';
import { NAMES, BY_SIGN } from './names.js';

const OAK = 0xb98a5a, WALNUT = 0x5a3a24;
export const SIGNS = 16, TRADES = { 0: 'bakery', 2: 'coffee', 8: 'grocer', 9: 'books', 12: 'pharmacy', 15: 'lobby' }, ORDER = ['bakery', 'grocer', 'lobby', 'coffee', 'books', 'pharmacy', 'bank', 'office'], JAMB = .55, DESIGNS = 3, LOOKS = 5, CODE = 60, TINT = 25;
/** floor, walls, back wall, lamp colour, { floor2, ceil, rough }, then wood and accent. The walls stay near the colour the window shows from afar. */
const look = (floor, wall, back, lamp, more, wood, accent) => Object.assign([floor, wall, back, lamp, more], { wood, accent });
export const PAINT = {
  grocer: [look(0xb9a88c, 0xcccec3, 0x90988a, 0xfff0d8, { floor2: 0xa8977c }, OAK, 0x2f6b45), look(0x8d8f88, 0xd6d5c9, 0x664e43, 0xffead0, { floor2: 0xd9d7cc }, WALNUT, 0xb5482a), look(0xa9765a, 0xd5ceb9, 0xac9a70, 0xfff0d8, {}, OAK, 0x1f4f6b), look(0x6f6a60, 0xcad1cc, 0x4e6664, 0xfff4e4, { ceil: 0x35393a }, 0xcaa878, 0xe0a030), look(0xc8bda6, 0xdad7cb, 0xa6aa96, 0xfff0d8, { floor2: 0x8aa08c }, 0x8a6038, 0x8a2f3c)],
  bakery: [look(0xb4835a, 0xcdbba2, 0x83604f, 0xffdcae, {}, OAK, 0x7a3a1a), look(0xd8cdb8, 0xd6c7b1, 0x677470, 0xffe2b8, { floor2: 0x6a625a }, WALNUT, 0x35524a), look(0x8a5f42, 0xdacab0, 0xb99c74, 0xffdcae, {}, 0xcaa06a, 0xa83a2a), look(0xc9b79c, 0xc7b095, 0xe1dace, 0xffe0b4, { floor2: 0xb07a58 }, 0x7a4c2c, 0x24406a), look(0x77706a, 0xd0bfa9, 0x704b47, 0xffdcae, { floor2: 0x938b82 }, 0xa87748, 0xd99a3a)],
  coffee: [look(0x8a6a4c, 0xd8c8ac, 0x4a2f20, 0xffdfb0, {}, WALNUT, 0xb5623a), look(0xbcb6aa, 0xd9d4c8, 0x2f4a48, 0xffe8c8, { floor2: 0xa8a296 }, OAK, 0xd9a441), look(0x6a4a34, 0xc9a884, 0x8a4630, 0xffd9a4, { ceil: 0x3a2a20 }, 0x8a6038, 0x35504a), look(0x9a958c, 0xcfd2cc, 0xcaa878, 0xffe8c8, { ceil: 0x2f3234 }, 0xcaa878, 0x17171a), look(0xb07a58, 0xe2d2b6, 0x5f6f4a, 0xffdfb0, {}, WALNUT, 0xe0b040)],
  books: [look(0x7a5538, 0xd6c8ac, 0x2f4038, 0xffe0b4, {}, WALNUT, 0xa83a2a), look(0xa89880, 0xdcd6c8, 0x8a3a2e, 0xffe8c8, {}, OAK, 0x26406a), look(0x5f4632, 0xc2ae8c, 0x26344a, 0xffd9a4, { ceil: 0x3a3028 }, 0x6e4a2e, 0xc79a4a), look(0xb9a98e, 0xe0dccf, 0xb98a3a, 0xfff0d8, {}, 0xd0b088, 0x35605a), look(0x6a5a4c, 0xcbb8a4, 0x5a3a4c, 0xffe0b4, {}, 0x4a3020, 0x6f8a5a)],
  pharmacy: [look(0xd8dcd8, 0xeef2ee, 0x2f8a6a, 0xf8fbff, { rough: .2 }, 0xe6e9e6, 0x2f8a6a), look(0xc2b8a4, 0xe2dcc8, 0x2f5a48, 0xffecd0, { floor2: 0xb0a68f }, WALNUT, 0xb8863a), look(0xc8d2d8, 0xe6eef2, 0x3a6a94, 0xf4f9ff, { rough: .2 }, 0xd0b088, 0x3a6a94), look(0xd9cfbc, 0xece6d6, 0x8a4a38, 0xfff0d8, {}, OAK, 0xb5543a), look(0xb9c4bc, 0xdfe8de, 0x6a8a5a, 0xfaf8ec, { rough: .24 }, 0xcaa878, 0x4a7a4a)],
  bank: Array(LOOKS), office: Array(LOOKS),      // only firms with a name of their own
  lobby: [look(0xcfc5b2, 0xaa9783, 0x6b5b4e, 0xffdfb4, { rough: .16 }, WALNUT, 0x35504a), look(0x4b4844, 0xa29180, 0xc0b6a7, 0xffe2bc, { rough: .18 }, OAK, 0x9a4a2c), look(0xb9a083, 0xb1a08c, 0x404746, 0xffe0b4, { rough: .2, floor2: 0xae9578 }, 0x6e4a2e, 0xc79a4a), look(0xdad6cc, 0xa28f79, 0x6e4942, 0xffe6c4, { rough: .14 }, 0x4a3020, 0x2f4468), look(0x6d5a4a, 0xb7a792, 0x5d6456, 0xffdcae, { rough: .2 }, 0x9a6c44, 0x7c8a5a)],
};

/** The shop front of a cell as shopfront() in buildings-facade.js draws it, from the same draws in the same order: change both together. */
export function frontOf(c) {
  const S = c.state, r = rng(c.r, 17), kind = (q => S ? S.room === undefined ? .95 : .1 : q)(r()), tall = kind < .24, full = kind > .86, rec = full ? 1.2 : (q => S ? 1.6 : q)(r.pick([1.6, 2.2, 2.8])), hall = tall && r() < .25 && !S, w = c.x1 - c.x0 - 2 * JAMB, k = Math.max(1, Math.round(w / 1.9)), n = full ? 0 : S ? k >> 1 : r.int(0, k - 1);
  return { high: full ? 12.6 : tall ? 9.8 : 5.6, rec, plain: full || hall, door: JAMB + (n + .5) * w / k, half: w / k / 2 - .05 };
}
/** Rooms of government (seat-plan.js): layouts from 3 on of the trade `office`, in one of these four sets of colours. */
export const STATE = [look(0xd2ccbc, 0xe6e0d0, 0x2f5a48, 0xffe8c8, { floor2: 0xbfb7a4, rough: .25 }, 0x6a4630, 0x2f5a48), look(0xb89a76, 0xe0cfb0, 0x8a6238, 0xffdcae, { rough: .5 }, 0x5f3e26, 0x8a2f2a), look(0xaab0b2, 0xe2e6e6, 0x33485c, 0xf6faff, { floor2: 0x9aa2a6, rough: .25 }, 0xb8a888, 0x33607a), look(0xbfa98c, 0xe8dcc6, 0x9a5a40, 0xffe8c8, {}, 0x8a6038, 0x9a5a40)];
const tradeOf = q => q.trade ?? TRADES[q.sign], size = t => PAINT[t].filter(Boolean).length;
for (const q of NAMES) if (q.look) PAINT[tradeOf(q)].push(look(...q.look));
const STATE0 = PAINT.office.length; PAINT.office.push(...STATE);
const nth = q => LOOKS + NAMES.filter(o => o.look && tradeOf(o) === tradeOf(q)).indexOf(q), BASE = ORDER.map((u, k) => ORDER.slice(0, k).reduce((n, t) => n + size(t), 0) - (PAINT[u].length - size(u))), COUNT = ORDER.reduce((n, t) => n + size(t), 0);
/** Gives shops of one stretch their names (c.name, the number in names.js): none twice on one level, none more than three times in all. */
export function nameShops(levels, v) {
  const times = new Map(), on = new Map();
  for (const L of levels) for (const c of L.cells) {
    const list = BY_SIGN[c.r % SIGNS], w = c.x1 - c.x0; if (!c.shop || c.state || !list.length || w < 6.4 || w > 18 || hash(c.r, 611) % 10 > 7 || frontOf(c).plain) continue;
    const here = on.get(L.k) ?? on.set(L.k, new Set()).get(L.k); let best = null, bs = 1e9; for (const q of list) { const t = times.get(q.n) ?? 0, s = t * 100 + hash(c.r, q.n, v, 612) % 100; if (t < 3 && !here.has(q.n) && s < bs) { bs = s; best = q; } }
    if (best) { c.name = best.n; here.add(best.n); times.set(best.n, (times.get(best.n) ?? 0) + 1); c.fit = fitOf(c); }
  }
  // the finance firms, the largest first, each in a front of its size, taken from shops that have no room of their own yet
  const spare = levels.flatMap(L => L.cells.filter(c => c.shop && !c.state && c.name === undefined && SPARE.includes(c.r % SIGNS) && !frontOf(c).plain).map(c => [L.k, c])).sort((a, b) => hash(a[1].r, 613) - hash(b[1].r, 613)), money = NAMES.filter(q => q.sign === -2).sort((a, b) => b.size[0] - a.size[0]);
  for (const q of money) for (let n = 0; n < Math.floor(q.per + hash(v, q.n, 614) % 1000 / 1000); n++) {
    const fits = spare.filter(([k, c]) => c.name === undefined && c.x1 - c.x0 >= q.size[0] && c.x1 - c.x0 <= q.size[1] && !on.get(k)?.has(q.n)), s = (q.size[0] > 11 && fits.find(([, c]) => frontOf(c).high > 6)) || fits[0]; if (!s) break;
    s[1].name = q.n; (on.get(s[0]) ?? on.set(s[0], new Set()).get(s[0])).add(q.n); s[1].fit = fitOf(s[1]);
  }
}
const SPARE = [1, 3, 5, 11, 14];
/** { trade, design, look, code } for a cell with such a shop, else null. code tells the shader the trade and the side of the
 *  door, deep (which the glass carries as its room's depth) the layout and the colours. A named shop has those of its name. */
export function fitOf(c) {
  if (c.state) { const f = frontOf(c); return c.state.room === undefined ? null : { ...f, trade: 'office', design: c.state.room, look: STATE0 + c.state.look, code: CODE + ORDER.indexOf('office') * 2 + (f.door < (c.x1 - c.x0) / 2 ? 0 : 1), deep: (c.state.room * 16 + STATE0 + c.state.look + .3) / 10 }; }
  const trade = c.name !== undefined && NAMES[c.name].trade || TRADES[c.r % SIGNS]; if (!trade) return null; const f = frontOf(c); if (f.plain) return null;
  const own = c.name === undefined ? null : NAMES[c.name], design = own ? own.design : hash(c.r, 606) % DESIGNS, look = own ? nth(own) : hash(c.r, 607) % LOOKS;
  return { ...f, trade, design, look, code: CODE + ORDER.indexOf(trade) * 2 + (f.door < (c.x1 - c.x0) / 2 ? 0 : 1), deep: (design * 16 + look + .3) / 10 };
}
const lin = v => { v /= 255; return (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).toFixed(3); }, vec = h => `vec3(${lin(h >> 16)}, ${lin(h >> 8 & 255)}, ${lin(h & 255)})`;
const all = of => ORDER.flatMap(t => PAINT[t].filter(Boolean).map(l => vec(of(l)))).join(', ');
/** The colours of every look, and the walls and furniture of every layout as seen through the window from some distance. */
export const STREET_GLSL = /* glsl */`
vec3 sGoods(float n, float h){ vec3 c = bGoodsHue(n, h); return mix(c, vec3(dot(c, vec3(.35, .5, .15))), .3) * .85; }
const vec3 nWall[${NAMES.length}] = vec3[${NAMES.length}](${NAMES.map(q => vec(q.wall ?? 0x808080)).join(', ')});      // the painted rooms of named shops
int sIndex(float t, float look){ ${BASE.map((b, k) => `if (t < ${k}.5) return ${b} + int(look + .5);`).join(' ')} return 0; }
const vec3 sFloor[${COUNT}] = vec3[${COUNT}](${all(l => l[0])});
const vec3 sWall[${COUNT}] = vec3[${COUNT}](${all(l => l[1])});
const vec3 sBack[${COUNT}] = vec3[${COUNT}](${all(l => l[2])});
const vec3 sCeil[${COUNT}] = vec3[${COUNT}](${all(l => l[4].ceil ?? 0x8d8a84)});
const vec3 sWood[${COUNT}] = vec3[${COUNT}](${all(l => l.wood)});
const vec3 sAcc[${COUNT}] = vec3[${COUNT}](${all(l => l.accent)});
vec3 bShelf(vec2 b, float lo, float rise, float wd, float n, vec3 wood, float sd, float m, inout float lit){
  float sh = floor((b.y - lo) / rise), fy = b.y - lo - sh * rise, it = floor(b.x / wd), h = bH(vec2(floor(it / 3.), sh), sd + n), hi = bH(vec2(it, sh), sd), tall = rise * (n < 1. ? .36 : .45 + .2 * fract(h * 9.1)), in_ = step(fy, tall) * step(abs(b.x / wd - it - .5), .44);
  vec3 c = mix(wood * .45, sGoods(n, h) * (.75 + .3 * hi), mix(in_, .42, m)); lit += .07 * step(rise - .05, fy); return mix(c, wood, step(rise - .035, fy) * (1. - m)); }
bool sk_cross(vec2 q){ return max(q.x, q.y) < .48 && min(q.x, q.y) < .16; }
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
  if (t > 5.5) {
    if (back < .5) return t > 6.5 && d < .5 && x > 2.2 && x < 9.8 && y > .5 && y < 2.6 ? bShelf(b, .5, .42, .09, 9., wood, sd, m, lit) : t > 6.5 && d > .5 && d < 1.5 && y < 2.6 ? wood * (.8 + .25 * step(.04, fract(x / .6))) : wall;
    if (t < 6.5) {
      if (d < .5) { float r = length(vec2(mid, y - 1.45)); if (r < 1.15) return vec3(.42, .43, .44) * (r > .95 ? .7 : r < .3 ? 1.5 : 1.); if (abs(mid) > 1.4 && abs(mid) < len * .5 - .5 && y > .3 && y < 2.7) { vec2 q = abs(fract(vec2(x / .36, y / .24)) - .5); return max(q.x, q.y) > .45 ? vec3(.06) : vec3(.38, .32, .22); } return wall; }
      if (d < 1.5) { if (abs(mid) < len * .5 - .7 && y > 1.3 && y < 3.1) { float h = bH(floor(vec2(x / .12, y / .22)), sd); if (fract(y / .22) < .55 && h > .35 && fract(x / .12) < .7) { lit += .7; return mix(vec3(.9, .8, .5), sAcc[k] * 2., step(.8, fract(x / 1.2))); } return vec3(.012, .014, .03); } return wall; }
      if (abs(mid) < len * .5 - .7 && y > .6) { float h = bH(vec2(floor(x / .34), 3.), sd); if (y < .7 + 2.2 * h && fract(x / .34) < .72) { lit += .25; return sAcc[k]; } } return wall; }
    if (d < .5) { if (abs(mid) < len * .5 - .5 && y > .5 && y < 2.6) return bShelf(b, .5, .42, .09, 9., wood, sd, m, lit); return wall; }
    if (d < 1.5) { if (y > 2.75) return wall; float c = abs(abs(mid) - len * .25); if (c < .5 && y < 2.3) return c > .45 || y > 2.25 ? vec3(.3, .2, .08) : wood * .7; return wood * (.8 + .25 * step(.04, fract(x / .6))); }
    if (y > 5.25) { if (y < 5.6 || y > 8.6) return wall * .8; vec2 q = vec2(fract(x / 2.4), y - 5.6); lit += .25; if (q.x < .03 || q.y < .08) return vec3(.05); return q.y < .8 && abs(q.x - .5) < .3 ? wood * .6 : vec3(.75, .72, .64); }
    if (abs(mid) < len * .5 - .6 && y > .9 && y < 3.2) { vec2 c = floor(vec2((x - .6) / 1.5, (y - .9) / 1.15)), q = fract(vec2((x - .6) / 1.5, (y - .9) / 1.15)); if (q.x < .03 || q.y < .04) return vec3(.02); float h = bH(c, sd), g = .5 + .3 * sin(q.x * 9. + h * 20.) * h + .12 * sin(q.x * 31. + h * 9.); lit += .5 * step(abs(q.y - g), .03); return abs(q.y - g) < .03 ? vec3(.5, .9, .8) : q.y < g ? sAcc[k] * .35 : vec3(.015, .03, .05); }
    return wall; }
  if (t > 2.5 && t < 3.5) {
    if (back > .5) { if (d < .5) { if (y > 1.1 && y < 2.48 && x > .6 && x < len - .6) return bShelf(b, 1.1, .46, .2, 2., wood, sd, m, lit); }
      else if (d < 1.5) { float c = (fract((x - .5) / 1.05) - .5) * 1.05; if (x > .5 && x < .5 + 1.05 * floor((len - 1.) / 1.05) && y > .5 && y < 2.9 && abs(c) < .38) return (y < 1. && abs(c) > (y - .5) * .76 ? wall * .7 : vec3(.50, .47, .43) * (1.1 - 1.7 * abs(c))); }
      else { if (abs(mid) < .62 && y < .95) { lit += .45 * step(y, .3); return vec3(.03, .015, .01); } if (abs(mid) < 1.1 && y < 1.7) return wood * 1.3; } return wall; }
    return d > 1.5 && x > 2.2 && x < 9.6 && y < .85 ? (y < .32 ? wood : sAcc[k]) : wall; }
  if (t > 3.5 && t < 4.5) {
    if (back > .5 && d > 1.5 && abs(mid) < 1.1) { if (abs(mid) < .5 && y < .85) { lit += .45 * step(y, .3); return vec3(.03, .015, .01); } return y < 1.5 ? vec3(.5, .46, .40) : wall; }
    float a = back > .5 ? .4 : d < .5 ? 2.2 : 3., e = back > .5 ? len - .4 : 10.2, top = d < 1.5 ? 3.14 : 2.72; if (x > a && x < e && y > .5 && y < top) return bShelf(b, .5, d < 1.5 ? .44 : .37, .075, 9., wood, sd, m, lit); return wall; }
  if (t > 4.5) {
    if (d < .5) { if (back > .5) { vec2 q = abs(vec2(mid, y - 2.9)); if (sk_cross(q) && k < ${BASE[5] + LOOKS}) { lit += .5; return vec3(.5, .9, .7); } return wall; } if (x > 2.4 && x < 9.8 && y > .45 && y < 2.45) return bShelf(b, .45, .4, .12, 12., wood, sd, m, lit); return wall; }
    if (d < 1.5) { if (back > .5 && x > .4 && x < len - .4) { if (y < 1.25) { vec2 q = abs(fract(vec2((x - .4) / .36, y / .3)) - .5); return wood * (max(q.x, q.y) > .45 ? .5 : 1.) * (max(q.x, q.y) < .07 ? 2.5 : 1.); } if (y < 3.25) return bShelf(b, 1.25, .4, .15, 12., wood, sd, m, lit); } return wall; }
    if (back > .5 && x > .5 && x < len - .5 && y > .4 && y < 2.9) { vec2 c = floor(vec2(x / .42, y / .25)), q = abs(fract(vec2(x / .42, y / .25)) - .5); float h = bH(c, sd); if (max(q.x, q.y) > .44) return vec3(.35); lit += .12 * step(.7, h); return mix(vec3(.62, .66, .66), bGoodsHue(12., h), step(.55, h) * .6); } if (back < .5 && x > 3. && x < 8.8 && y > .5 && y < 2.1) return bShelf(b, .5, .4, .12, 12., wood, sd, m, lit); return wall; }
  if (back > .5) { float n = clamp(floor((len - .6) / 1.8), 1., 4.), u = mid / 1.75 + n * .5, c = (fract(u) - .5) * 1.75; if (u > 0. && u < n && y < 2.42 && abs(c) < .62) return y > 2.3 || abs(c) > .53 ? vec3(.55, .33, .08) : vec3(.30, .28, .24) * (.7 + .5 * step(.008, abs(c))); if (u > 0. && u < n && abs(c) < .12 && abs(y - 2.54) < .04) lit += .6; if (d < .5 && y < 3.2) return mix(wall, wood, mix(step(fract(x / .17), .45), .45, m)); return wall; }
  if (d > .5 && d < 1.5 && dr > .5 && x > 4.6 && x < 9.2 && y > .3 && y < 3.1) return mix(vec3(.02, .035, .012), vec3(.10, .20, .04), lnNoise(b * 7. + sd));
  if (d < .5 && dr > .5 && x > 5.3 && x < 7.9 && y > .66 && y < 1.94) return vec3(.42, .25, .08) * (.7 + .3 * step(.1, fract(y / .178)));
  if (d > 1.5 && abs(y - 1.75) < .65) { float c = floor((x - 1.) / 2.4), lx = (fract((x - 1.) / 2.4) - .5) * 2.4, h = bH(vec2(c, dr), sd); if (c >= 0. && c < 3. && abs(lx) < .6 + .2 * h) return abs(lx) > .55 + .2 * h ? vec3(.02) : mix(sAcc[k], vec3(.72, .6, .42), step(.5, fract(y * (1. + 2. * h) + lx * (h - .5)))); }
  return wall; }
float c_(float x, float P){ return floor(x / P); }
/* What stands on two planes across the room; i 0 the further one. a: metres from the left and up, w the width, dx the door's half. */
float sPlane(float t, float d, int i){ if (t > 5.5) return i == 0 ? (t < 6.5 ? (d < .5 ? 7.4 : d < 1.5 ? 4.6 : 4.4) : d < .5 ? 6.6 : d < 1.5 ? 7.6 : 6.4) : t < 6.5 ? 99. : d < .5 ? 3.6 : d < 1.5 ? 4.2 : 3.8; if (t > 2.5) return i == 0 ? (t < 3.5 ? (d < .5 ? 7.2 : d < 1.5 ? 8. : 5.) : t < 4.5 ? (d < .5 ? 4.2 : d < 1.5 ? 5.4 : 5.) : (d < 1.5 ? 7.4 : 6.)) : (t < 3.5 ? (d < .5 ? 2.2 : d < 1.5 ? 3.9 : 99.) : t < 4.5 ? (d < .5 ? 1.8 : d < 1.5 ? 3.2 : 99.) : (d < .5 ? 3.6 : 99.)); return i == 0 ? (t < .5 ? (d < .5 ? 4.9 : d < 1.5 ? 5.85 : 7.6) : t < 1.5 ? (d < .5 ? 3.4 : d < 1.5 ? 4.75 : 7.5) : (d < .5 ? 4.3 : 3.6)) : t < .5 ? (d < .5 ? 99. : d < 1.5 ? 2. : 1.6) : t < 1.5 ? (d < .5 ? 1.1 : d < 1.5 ? 2.65 : 2.) : 99.; }
bool sFit(int k, float t, float d, int i, vec2 a, float w, float right, float sd, inout vec3 col, out float lit){
  lit = 0.; float x = right > .5 ? w - a.x : a.x, y = a.y, h; vec3 wood = sWood[k], top = vec3(.8, .78, .72);        // x from the side of the door
  if (t > 5.5) { float P = t < 6.5 ? 2.4 : d < .5 ? 2.9 : d < 1.5 ? 3.4 : 1.7, lx = (fract(x / P) - .5) * P; if (x < .7 || x > w - .7) return false;
    if (t < 6.5 && d < 1.5) { if (y < 1.05) { col = y > 1. ? top : d < .5 ? wood : sAcc[k]; return true; } if (y < 2. && abs(abs(lx) - 1.17) < .03) { col = wood; return true; } return false; }
    if (abs(x - w * .25) < 1. && (i == 1 || t < 6.5)) return false;
    if (t < 6.5) { if (abs(y - .98) < .03 || abs(lx) < .05 && y < .96) { col = wood; return true; } if (abs(lx) < .28 && abs(y - 1.3) < .17) { lit = .5; col = sAcc[k]; return true; } return false; }
    if (d > .5 && d < 1.5) { if (abs(abs(lx) - .95) < .42 && y > .08 && y < .84) { col = mix(sAcc[k], vec3(.5, .45, .38), .3) * (y > .44 ? 1. : .8); return true; } return false; }
    if (abs(lx) > P * .44 || y > 1.25) return false; if (y < .72) { if (abs(abs(lx) - P * .4) > .05 && y < .66) return false; col = wood; return true; } if (y < .76) { col = wood * 1.2; return true; } if (y > .84 && abs(abs(lx) - (d < .5 ? 0. : .36)) < .3) { lit = .25; col = vec3(.10, .16, .2); return true; } return false; }
  if (t > 2.5) { float e = max(.6, w * .14), far = w > 6. ? max(1.9, min(w - 1.9, w * .25 + 2.9)) : w - 1.2;
    if (t < 3.5 && d > 1.5) { float lx = (fract(x / 2.4) - .5) * 2.4; if (abs(x - w * .25) < 1.1 || abs(lx) > .45 || y > .36) return false; col = y > .3 ? wood * 1.4 : wood * .5; return true; }
    if (t < 3.5 && i == 1 && d > .5) { float u = x - far; if (abs(u) < .75 && y < .5 || length(vec2(u, y - 1.15)) < .62 || abs(u) < .11 && y < 4.2) { col = y > 1.9 ? vec3(.12) : mix(sAcc[k], vec3(.04), step(.56, length(vec2(u, y - 1.15)))); return true; } return false; }
    if (t < 3.5 && i == 1 || t > 3.5 && t < 4.5 && d < .5) { float P = 2.2, lx = (fract(x / P) - .5) * P, hw = t < 3.5 ? .38 : .8; if (abs(x - w * .25) < 1.1 || abs(lx) > hw) return false; if (t < 3.5) { if (abs(y - .74) < .02 || abs(lx) < .035 && y < .74) { col = y > .7 ? wood * 1.3 : vec3(.03); return true; } return false; } h = bH(vec2(floor(lx / .2), c_(x, P)), sd); if (y < .8 + .2 * fract(h * 5.)) { col = y > .78 ? bGoodsHue(9., h) : wood * (y > .7 ? 1.3 : .5); return true; } return false; }
    if (t > 3.5 && t < 4.5) { if (d > 1.5) { float u = x - far; if (abs(abs(u) - .95) < .48 && y < .85 && y > .08) { col = sAcc[k] * (y > .5 ? 1. : .8); return true; } if (abs(u) < .3 && y < .42) { col = wood; return true; } return false; }
      float c = fract(x / 3.2); if (c < .14 || c > .86 || y > 1.5 || i == 1 && x < 3.2) return false; h = bH(floor(vec2(x / .07, y / .45)), sd); col = fract(y / .45) > .5 + .2 * h ? wood * .5 : bGoodsHue(9., h); return true; }
    if (t > 4.5 && i == 1) { float P = 2.6, lx = (fract(x / P) - .5) * P; if (abs(x - w * .25) < 1.2 || abs(lx) > .8 || y > 1.05) return false; h = bH(floor(vec2(x / .13, y / .35)), sd); col = fract(y / .35) > .62 ? wood * .7 : bGoodsHue(12., h); return true; }
    if (x < e || x > w - e || y > 1.05) return false; col = y > 1. ? top : t > 4.5 && d < .5 ? vec3(.8) : wood; return true; }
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
