// The Seat: the fronts of the houses of government along the boulevards 200 m up, 36 to 46 m high, each from its row in seat-plan.js.
// Written in the north frame (the front looks to +z) and turned half round for the south side. The ground floor windows are those of
// buildings-facade.js; the rooms behind the doors are street-rooms.js.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { patch } from '../core/shared.js';
import { rng } from '../core/rng.js';
import { Skin } from './luxury-kit.js';
import { SEAT, LEVEL, SQUARE, HOUSES, houseOf } from './seat-plan.js';

const Y = LEVEL * 100, F = -44, A = 14.2, B = 69.7, BACK = -51.6, K = { STONE: 0, METAL: 1, SIGN: 2, CLOTH: 3, LAMP: 4, MILK: 5 }, GREEN = 0x1f6a44;
const at = (id, name, note, bay, x, side, yaw, pitch, hour, z = 29) => ({ id, group: 'The Seat', name, note, X: bay * BAY + x, y: Y, z: side * z, yaw, pitch, hour });
export const views = [
  at('seat-square', 'The square', "The Governor's House on one side, shut and guarded, the Grand Mosque and the House of Justice on the other", SQUARE, 48, 1, -62, 14, 16, 14),
  at('seat-mosque', 'The Grand Mosque', 'Across the square from the Governor\'s House', SQUARE, 62, -1, 128, 16, 9, 20),
  at('seat-council', 'Council of The Line', 'Officials and ten residents', 571, 10, -1, -42, 15, 10, 28),
  at('seat-walk', 'The Seat, along the boulevard', 'Ministries and counters', 575, -60, -1, -12, 12, 17.4, 34),
  at('seat-night', 'The Seat at night', undefined, 568, -60, 1, 30, 14, 20.5, 29),
];

const COLS = 2, ROWS = 16;
function signSheet() {
  const W = 1024, H = 128, c = document.createElement('canvas'); c.width = W * COLS; c.height = H * ROWS; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textBaseline = 'middle';
  HOUSES.flat().forEach((h, n) => { const x = n % COLS * W, y = (n / COLS | 0) * H, fit = (t, px, font, w) => { let s = px; do g.font = font(s); while (g.measureText(t).width > w && (s -= 2) > 20); };
    g.textAlign = 'center'; g.direction = 'rtl'; fit(h.ar, 66, s => `700 ${s}px "Geeza Pro","Segoe UI","Noto Kufi Arabic","Noto Sans Arabic","DejaVu Sans",Tahoma,sans-serif`, W - 40); g.fillText(h.ar, x + W / 2, y + 36); g.direction = 'ltr'; fit(h.en.toUpperCase(), 48, s => `700 ${s}px "Avenir Next","Segoe UI","Helvetica Neue","DejaVu Sans",Arial,sans-serif`, W - 40); g.fillText(h.en.toUpperCase(), x + W / 2, y + 98); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
let one = null;
const stone = () => one ??= patch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .8 }), 'seat', {
  uniforms: { tSg: { value: signSheet() } }, vPars: 'attribute vec4 aS; varying vec4 vS;', vertex: 'vS = aS;', fPars: 'varying vec4 vS; uniform sampler2D tSg; float sR, sM; vec3 sE;',
  color: /* glsl */`{ float k = floor(vS.w + .5), sg = texture2D(tSg, vS.xy).r; vec3 p = vec3(mod(vWP.x + uOriginX, 1400.), vWP.yz), nn = abs(normalize(cross(dFdx(vWP), dFdy(vWP)))); vec2 m = nn.y > .6 ? p.xz : vec2(nn.x > nn.z ? p.z : p.x, p.y); float fp = max(length(dFdx(vWP)), length(dFdy(vWP))), up = max(vWP.y - ${Y.toFixed(1)}, 0.); sR = .82; sM = 0.; sE = vec3(0.);
    if (k < .5) { vec2 q = m / vec2(1.9, .95); q.x += .5 * mod(floor(q.y), 2.); vec2 c = floor(q), e = (.5 - abs(fract(q) - .5)) * vec2(1.9, .95); float h = lnHash(c + 3.), j = (1. - smoothstep(.008, .016 + fp, min(e.x, e.y))) * min(1., .03 / (fp + .004)); diffuseColor.rgb *= (.90 + .14 * h) * (.90 + .2 * lnNoise(m * vec2(.7, 2.2))) * (1. - .45 * j) * (.95 + .1 * mix(.5, lnNoise(m * 23.), 1. - smoothstep(.02, .08, fp))); diffuseColor.rgb *= 1. - .12 * lnNoise(vec2(m.x * .9, m.y * .06)); }
    else if (k < 1.5) { sR = .38; sM = .75; diffuseColor.rgb *= .85 + .3 * lnNoise(m * vec2(2., 30.)); }
    else if (k < 2.5) { diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.93, .82, .58), vec3(.07, .045, .03), step(.5, vS.z)), smoothstep(.25, .7, sg)); sE = vec3(1., .78, .5) * sg * uNight * 1.3; }
    else if (k < 3.5) { diffuseColor.rgb *= .75 + .4 * (.5 + .5 * sin(m.x * 7. + .6 * sin(p.y * .5))); }
    else if (k < 4.5) { sE = diffuseColor.rgb * mix(.5, 2.4, uNight); }
    else { sR = .3; float w = lnNoise(vec2(m.x * 1.3, m.y * .5)); diffuseColor.rgb *= .9 + .12 * w; sE = vec3(1., .74, .46) * (.35 + .65 * w) * exp(-up / 9.) * uNight * .55; }      // etched glass: light, and nothing to be seen through it
    float art = lnArt(vWP); sE += diffuseColor.rgb * (lnGlow(vWP.y) * vec3(1.06, 1., .92) * .27 * (1. - .78 * uNight) + vec3(1., .78, .55) * art * .09 + vec3(1., .70, .42) * art * mix(.16, .62, uNight) * exp(-up / 15.)) * lnInside(vWP); }`,
  rough: 'roughnessFactor = sR; metalnessFactor = sM;', emissive: 'totalEmissiveRadiance += sE;',
});
const set = (S, hex, kind = K.STONE) => S.set(hex, 0, 0, 0, kind);

/** Heads of openings: height of the edge at u (0..1 across), as a share of the rise, and the rise for a width w. */
const FORM = {
  f: [() => 1, () => 0, 1], a: [u => Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), w => w / 2, 8], p: [u => { const t = 1 - Math.abs(2 * u - 1); return Math.sqrt(Math.max(0, 1 - (1 - t) ** 2 * .75 - .25 * (1 - t))); }, w => w * .85, 8],
  t: [u => 1 - Math.abs(2 * u - 1), (w, h) => h, 2], v: [u => u, w => w * 1.1, 1], s: [u => 1 - Math.abs(2 * u - 1), w => w * .9, 2],
};
/** One opening c..d in the strip a..b of a wall from y0 to y1, its foot at ya and head at yb, drawn back from zf to zb. */
function opening(S, a, b, y0, y1, c, d, ya, yb, form, zf, zb, lod, turn) {
  const [f, rise, m] = FORM[form], w = d - c, up = Math.min(yb - ya, rise(w, yb - ya)), base = yb - up, n = form === 'f' ? 1 : lod ? Math.min(2, m) : m, top = u => base + up * f(turn ? 1 - u : u);
  S.front(a, c, y0, y1, zf); S.front(d, b, y0, y1, zf); S.front(c, d, y0, ya, zf);
  for (let i = 0; i < n; i++) { const u = c + w * i / n, v = c + w * (i + 1) / n, p = top(i / n), q = top((i + 1) / n); S.quad([u, p, zf], [v, q, zf], [v, y1, zf], [u, y1, zf], [0, 0, 1]); if (lod < 2) { const l = Math.hypot(v - u, q - p) || 1; S.quad([u, p, zb], [v, q, zb], [v, q, zf], [u, p, zf], [(q - p) / l, -(v - u) / l, 0]); } }
  if (lod < 2) { if (top(0) > ya + .01) S.side(c, ya, top(0), zb, zf, 1); if (top(1) > ya + .01) S.side(d, ya, top(1), zb, zf, -1); S.flat(c, d, zb, zf, ya, 1); }
}
/** A closed ground floor: bronze doors that stay shut in the middle, etched glass behind a lattice beside them, bollards before all. */
function gate(S, h, a, third, zf, lod, solid) {
  const z = F + .12, head = Y + 12.2, fine = lod < 1;
  for (const i of [0, 2]) { const x0 = a + i * third + 1.9, x1 = x0 + third - 3.8; set(S, 0xd9d6ca, K.MILK); S.front(x0, x1, Y + 1.1, head, z); set(S, h.hex); S.box(x0, x1, Y, Y + 1.1, z, z + .3, 'ft'); if (lod > 1) continue;
    set(S, h.trim, K.METAL); const n = 7, m = 8, w = (x1 - x0) / n, t = (head - Y - 1.1) / m, k = .07; for (let p = 0; p <= n; p++) S.box(x0 + p * w - k, x0 + p * w + k, Y + 1.1, head, z + .02, z + .2, 'flr'); for (let q = 1; q < m; q++) S.box(x0, x1, Y + 1.1 + q * t - k, Y + 1.1 + q * t + k, z + .02, z + .16, 'ftu');
    if (fine) for (let p = 0; p < n; p++) for (let q = 0; q < m; q++) { const u = x0 + (p + .5) * w, v = Y + 1.1 + (q + .5) * t, e = (p + q) % 2 ? 1 : -1, l = Math.hypot(w, t) / .05, nx = -e * t / l, ny = w / l; S.quad([u - w / 2 - nx, v - e * t / 2 - ny, z + .1], [u + w / 2 - nx, v + e * t / 2 - ny, z + .1], [u + w / 2 + nx, v + e * t / 2 + ny, z + .1], [u - w / 2 + nx, v - e * t / 2 + ny, z + .1], [0, 0, 1]); } }
  const x0 = a + third + 1.3, x1 = a + 2 * third - 1.3, c = (x0 + x1) / 2, D = 2.5, H = 6.4; set(S, h.hex); S.front(x0, c - D - .35, Y, head, z); S.front(c + D + .35, x1, Y, head, z); S.front(c - D - .35, c + D + .35, Y + H + .35, head, z);
  set(S, h.trim, K.METAL); S.box(c - D - .35, c - D, Y, Y + H + .35, z, z + .5, 'flr'); S.box(c + D, c + D + .35, Y, Y + H + .35, z, z + .5, 'flr'); S.box(c - D, c + D, Y + H, Y + H + .35, z, z + .5, 'fu');
  for (const e of [-1, 1]) { const u0 = e < 0 ? c - D : c + .02, u1 = e < 0 ? c - .02 : c + D; set(S, 0x4a3320, K.METAL); S.front(u0, u1, Y, Y + H, z + .1); if (lod > 1) continue;
    for (let q = 0; q < 4; q++) { const y0 = Y + .3 + q * 1.52; set(S, 0x6e5030, K.METAL); S.box(u0 + .22, u1 - .22, y0, y0 + 1.28, z + .1, z + .18, 'flrtu'); if (!fine) continue; set(S, 0xa8823c, K.METAL); const m = (u0 + u1) / 2, v = y0 + .64; S.quad([m - .5, v, z + .2], [m, v - .46, z + .2], [m + .5, v, z + .2], [m, v + .46, z + .2], [0, 0, 1]); for (const [p, r] of [[u0 + .34, y0 + .12], [u1 - .34, y0 + .12], [u0 + .34, y0 + 1.16], [u1 - .34, y0 + 1.16]]) S.box(p - .05, p + .05, r - .05, r + .05, z + .18, z + .24, 'flrtu'); }
    set(S, 0xc9a45a, K.METAL); const g = c + e * .16; if (fine) S.box(g - .04, g + .04, Y + 1, Y + 2.1, z + .2, z + .3, 'flrtu'); }
  if (fine) for (const e of [-1, 1]) { const x = c + e * (D + 1.15); set(S, h.trim, K.METAL); S.box(x - .2, x + .2, Y + 3, Y + 4.1, z, z + .1, 'flrtu'); set(S, 0xffca8a, K.LAMP); S.box(x - .13, x + .13, Y + 3.12, Y + 3.98, z + .1, z + .32, 'flrtu'); }
  solid?.push([a, a + 3 * third, F - .1, z + .35]);
  if (lod < 2) for (let i = 0; i < 8; i++) { const x = c + (i - 3.5) * 1.62; set(S, h.hex); S.tube(x, zf + 2.6, Y, Y + .86, .23, .2, fine ? 12 : 6); set(S, h.trim, K.METAL); S.tube(x, zf + 2.6, Y + .86, Y + .94, .24, .2, fine ? 12 : 6, true); S.flat(x - .14, x + .14, zf + 2.46, zf + 2.74, Y + .945, 1); solid?.push([x - .24, x + .24, zf + 2.36, zf + 2.84]); }
}
/** One wing of a house: x from a to b, `way` 1 when it lies to the right of the lifts. */
function wing(S, h, a, b, way, lod, solid) {
  const L = b - a, top = Y + h.top, zf = F + .9, third = L / 3, fine = lod < 1;
  // ground floor: three great doorways before the windows
  set(S, h.hex); for (let i = 0; i < 3; i++) { const x0 = a + i * third, x1 = x0 + third, e = i === 1 ? 1.3 : 1.9, form = h.rows[0][4] === 't' || h.rows[0][4] === 'v' ? 'f' : h.rows[0][4] === 's' ? 's' : h.rows[0][4]; opening(S, x0, x1, Y, Y + 15, x0 + e, x1 - e, Y, Y + (i === 1 ? 11.6 : 11), form === 'a' || form === 'p' || form === 's' ? 'f' : form, zf, F, lod, way < 0); solid?.push([x0 - (i ? 1.9 : 0), x0 + e, F - .1, zf]); } solid?.push([b - 1.9, b, F - .1, zf]);
  // the rows above
  let y = Y + 15; h.rows.forEach(([lo, hi, n, share, form], j) => { const y1 = j === h.rows.length - 1 ? top : Y + (hi + h.rows[j + 1][0]) / 2, m = lod > 1 && n > 12 ? Math.ceil(n / 2) : n, w = L / m; for (let i = 0; i < m; i++) { const c = a + (i + .5) * w, k = w * share / 2; opening(S, a + i * w, a + (i + 1) * w, y, y1, c - k, c + k, Y + lo, Y + hi, form, zf, zf - (hi - lo < 4 ? .9 : 2.2), lod, way < 0); } y = y1; });
  S.side(a, Y, top, BACK, zf, -1); S.side(b, Y, top, BACK, zf, 1); S.flat(a, b, BACK, zf, top, 1);
  // behind openings that are only holes in a thick wall, darkness with a lamp in some
  if (lod < 2) { set(S, 0x15110d); h.rows.forEach(([lo, hi]) => { if (hi - lo < 4) S.front(a + .3, b - .3, Y + lo - .2, Y + hi + .2, zf - .92); }); if (fine && h.rows.some(r => r[1] - r[0] < 4)) { const r = rng(h.n, way + 7); h.rows.forEach(([lo, hi, n, share]) => { if (hi - lo >= 4) return; const w = L / n; for (let i = 0; i < n; i++) if (r.chance(.45)) { set(S, 0xffb56a, K.LAMP); const c = a + (i + .5) * w; S.front(c - w * share * .3, c + w * share * .3, Y + lo + .05, Y + lo + (hi - lo) * .5, zf - .9); } }); } }
  // what stands before the piers of the ground floor
  const post = i => a + i * third + (i === 0 ? .95 : i === 3 ? -.95 : 0); if (lod < 2) for (let i = 0; i < 4; i++) { const x = post(i);
    if (h.foot === 'round') { set(S, h.hex); S.tube(x, zf + .62, Y + .5, Y + 11.4, .5, .42, fine ? 16 : 8); set(S, h.trim, K.METAL); S.tube(x, zf + .62, Y, Y + .5, .68, .6, 12, true); S.tube(x, zf + .62, Y + 11.4, Y + 12, .44, .72, 12, true); solid?.push([x - .6, x + .6, zf, zf + 1.25]); }
    else if (h.foot === 'piers') { set(S, h.hex); S.box(x - .7, x + .7, Y, Y + 12, zf, zf + .7); set(S, h.trim, K.METAL); S.box(x - .76, x + .76, Y, Y + .7, zf, zf + .77); solid?.push([x - .75, x + .75, zf, zf + .77]); }
    else if (h.foot === 'blades') { set(S, h.trim, K.METAL); for (const e of [-.55, 0, .55]) S.box(x + e - .07, x + e + .07, Y, top - 1, zf, zf + .8, 'flr'); solid?.push([x - .65, x + .65, zf, zf + .8]); } }
  // the band with its name over the middle door, and a lamp under it
  const c = a + L / 2; set(S, h.hex); S.box(a, b, Y + 12.2, Y + 14.6, zf, zf + .25, 'flrtu'); if (!h.rooms) gate(S, h, a, third, zf, lod, solid); else { const w = 17.6, pale = (h.hex >> 8 & 255) > 155 ? 1 : 0, x0 = c - w / 2, n = h.n, u0 = n % COLS / COLS, v1 = 1 - (n / COLS | 0) / ROWS, q = [[0, 0], [1, 0], [1, 1], [0, 1]], k = S.p.length / 3; set(S, h.hex, K.SIGN); q.forEach(([s, t]) => { S.mat = [u0 + s / COLS, v1 - (1 - t) / ROWS, pale, K.SIGN]; S.vert([x0 + s * w, Y + 12.3 + t * w / 8, zf + .27], [0, 0, 1]); }); S.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  if (fine) { set(S, 0xffdcae, K.LAMP); S.box(a + 2.4, b - 2.4, Y + 12.14, Y + 12.2, zf + .02, zf + .14, 'fu'); }
  // the head of the wall
  set(S, h.crown === 'fins' || h.crown === 'slab' ? h.trim : h.hex, h.crown === 'fins' || h.crown === 'slab' ? K.METAL : K.STONE);
  if (h.crown === 'slab') S.box(a - .3, b + .3, top, top + .55, BACK, zf + 1.5, 'flrtu');
  else if (h.crown === 'teeth') { const m = lod > 1 ? 9 : 18, t = L / m; for (let i = 0; i < m; i++) { const x = a + (i + .5) * t; S.box(x - t * .34, x + t * .34, top, top + .9, zf - .8, zf, 'flrtb'); S.box(x - t * .18, x + t * .18, top + .9, top + 1.7, zf - .8, zf, 'flrtb'); } }
  else if (h.crown === 'horns') for (const [x, d] of [[a, 1], [b, -1]]) { S.box(Math.min(x, x + d * 2.4), Math.max(x, x + d * 2.4), top, top + 1.4, zf - 2.4, zf, 'flrtb'); S.box(Math.min(x, x + d * 1.2), Math.max(x, x + d * 1.2), top + 1.4, top + 3, zf - 1.2, zf, 'flrtb'); }
  else if (h.crown === 'fins') { const m = lod > 1 ? 10 : 28; for (let i = 0; i <= m; i++) { const x = a + L * i / m; S.box(x - .08, x + .08, top - 1.2, top + 2.4, zf - .6, zf + .5, 'flrt'); } }
  else if (h.crown === 'step') { S.box(a + 3, b - 3, top, top + 1.6, BACK, zf - .7, 'flrt'); S.box(a + 7, b - 7, top + 1.6, top + 3, BACK, zf - 1.5, 'flrt'); }
  // banners beside the door
  if (lod < 2 && h.n % 3 === 2) for (const e of [-1, 1]) { const x = c + e * third * .5; set(S, h.trim, K.METAL); S.box(x - 1, x + 1, top - 2.1, top - 2, zf, zf + .7, 'flrtu'); set(S, GREEN, K.CLOTH); S.box(x - .8, x + .8, top - 11, top - 2.1, zf + .55, zf + .6, 'fblr'); }
}
/** The two towers of the mosque, in the recess above its front. */
function minaret(S, x, lod) {
  const q = (w, y0, y1, hex = 0xe2d8c4) => { set(S, hex); S.box(x - w, x + w, Y + y0, Y + y1, -48.2 - w, -48.2 + w, 'flrtbu'); };
  q(2.1, 42, 60); q(2.5, 60, 60.8, 0xcdb592); q(1.6, 60.8, 70); q(2, 70, 70.7, 0xcdb592); set(S, 0xe2d8c4); S.tube(x, -48.2, Y + 70.7, Y + 74, 1.15, 1.05, 12); S.tube(x, -48.2, Y + 74, Y + 76.6, 1.3, .05, 12); set(S, 0xa8823c, K.METAL); S.tube(x, -48.2, Y + 76.5, Y + 78.2, .09, .05, 6);
  if (lod < 2) for (const [y0, y1, w] of [[46, 57, 2.1], [62.4, 68.6, 1.6]]) for (const e of [-.5, .5]) { set(S, 0x1a140e); S.box(x + e * w - w * .2, x + e * w + w * .2, Y + y0, Y + y1, -48.2 + w, -48.2 + w + .02, 'f'); set(S, 0xffc27a, K.LAMP); S.box(x + e * w - w * .2, x + e * w + w * .2, Y + y0, Y + y0 + .5, -48.2 + w + .02, -48.2 + w + .05, 'f'); }
}
export function create() {
  return { name: 'seat', buildVariant(v, lod) {
    const k = v - SEAT.first; if (k < 0 || k >= SEAT.count) return null; const S = new Skin(), solid = [];
    for (const side of [-1, 1]) { const h = houseOf(v, side), from = S.p.length, walls = []; wing(S, h, A, B, 1, Math.min(lod, 2), walls); wing(S, h, -B, -A, -1, Math.min(lod, 2), walls); if (h.n === 15) for (const x of [-20, 20]) minaret(S, x, lod);
      if (side > 0) for (let q = from; q < S.p.length; q += 3) { S.p[q] *= -1; S.p[q + 2] *= -1; S.n[q] *= -1; S.n[q + 2] *= -1; }
      for (const [x0, x1, z0, z1] of walls) solid.push({ x0: side < 0 ? x0 : -x1, x1: side < 0 ? x1 : -x0, z0: side < 0 ? z0 : -z1, z1: side < 0 ? z1 : -z0, y0: Y, y1: Y + 12 }); }
    return { meshes: [{ geometry: S.geometry(), material: stone(), cast: lod < 2, receive: true }], solid };
  } };
}
