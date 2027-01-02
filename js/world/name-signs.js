// The pictures of names.js hung over a front, across the walk, and on the wall inside; and the front that goes with them.
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { tex } from '../core/assets.js';
import { NAMES } from './names.js';
import { plain, rod } from './works-build.js';
import { awning } from './brand-build.js';

const ROWS = 7, COLS = 8, F = -44;
/** Flat pictures, 4:3, all drawn in one go. */
export class NameBoards {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  quad(c, n, k, glow) { const o = this.p.length / 3, q = .004; c.forEach((v, j) => { const a = j === 1 || j === 2 ? 1 - q : q, b = j > 1 ? 1 - q : q; this.p.push(...v); this.n.push(...n); this.u.push((k % COLS + a) / COLS, 1 - ((k / COLS | 0) + 1 - b) / ROWS, glow); }); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  front(x0, x1, y0, y1, z, k, glow = .5) { this.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], k, glow); }
  side(x, y0, y1, z0, z1, d, k, glow = .5) { const [p, q] = d > 0 ? [z1, z0] : [z0, z1]; this.quad([[x, y0, p], [x, y0, q], [x, y1, q], [x, y1, p]], [d, 0, 0], k, glow); }
  /** Turned half round for the south side, from corner number `from` on. */
  turn(from) { for (let k = from * 3; k < this.p.length; k += 3) { this.p[k] *= -1; this.p[k + 2] *= -1; this.n[k] *= -1; this.n[k + 2] *= -1; } }
  get count() { return this.p.length / 3; }
  geometry() { if (!this.i.length) return null; const g = new THREE.BufferGeometry(), A = (n, a) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), 3)); A('position', this.p); A('normal', this.n); A('aU', this.u); g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
let one = null;
export const nameMaterial = () => one ??= patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }), 'names', {
  uniforms: { tNm: { value: tex('brands/names.webp', { srgb: true, repeat: false }) } }, vPars: 'attribute vec3 aU; varying vec3 vU;', vertex: 'vU = aU;', fPars: 'varying vec3 vU; uniform sampler2D tNm; vec3 nmE;',
  color: 'vec3 nmC = texture2D(tNm, vU.xy).rgb; diffuseColor.rgb = nmC * .62; nmE = nmC * vU.z * mix(.3, .8, uNight);', emissive: 'totalEmissiveRadiance += nmE;',
});
/** The front of shop s ({ name, x0, x1, door, high, level, seed }): N takes the pictures, S the rest (surfaces of works-art.js). North frame, absolute height. */
export function nameFront(S, N, s) {
  const { bg, ink, two, over, lit = .5, n, size } = NAMES[s.name], great = size && size[0] > 11, y = s.level * 100, a = s.x0 + .55, b = s.x1 - .55, m = (a + b) / 2, top = y + s.high, W = Math.min(great ? 5 : 3.5, b - a - .5), H = W * .75, y0 = top + .5, cx = m + (b - a > 7.5 ? (s.seed % 3 - 1) * (b - a - W) * .3 : 0), z = F + .3;
  plain(S, bg, .5); S.box(a, b, top, top + .9, F - .02, F + .09, 'flrtu'); plain(S, ink, .4, .1, lit > .8 ? 1.2 : 0); S.box(a, b, top, top + .07, F + .08, F + .13, 'flrtu'); plain(S, two, .4, .1); S.box(a, b, top + .82, top + .9, F + .08, F + .12, 'flrtu');
  plain(S, two, .4, .2); S.box(cx - W / 2 - .07, cx + W / 2 + .07, y0 - .07, y0 + H + .07, F - .01, z - .01, 'flrtu'); N.front(cx - W / 2, cx + W / 2, y0, y0 + H, z, n, lit);
  const bx = s.door > m ? s.x0 + .28 : s.x1 - .28, zb = F + .22, zw = 1.3, h = zw * .75, yb = y + 2.95; for (const d of [-1, 1]) N.side(bx + d * .05, yb, yb + h, zb, zb + zw, d, n, lit);      // the sign one reads walking up to it
  plain(S, two, .4, .2); S.box(bx - .045, bx + .045, yb - .04, yb + h + .04, zb - .04, zb + zw + .04, 'flrtub'); plain(S, 0x2a2b2f, .4, .6); rod(S, [bx, yb + h + .12, F], [bx, yb + h + .12, zb + zw], .02, 5); for (const q of [.15, 1.1]) rod(S, [bx, yb + h, zb + q], [bx, yb + h + .12, zb + q], .01, 4);
  if (great) { for (const x of [a + .08, b - .08]) for (let k = 0; k < 4; k++) { const q = x + (x < m ? -1 : 1) * (.04 + k * .13); plain(S, k & 1 ? ink : two, .35, .6); S.box(q - .03, q + .03, y, top + H + .9, F + .0, F + .34 - k * .05, 'flrtu'); } plain(S, two, .35, .6); S.box(a, b, top + H + .82, top + H + .9, F, F + .36, 'flrtu'); }      // a large firm: fins the height of its front, and a cornice
  if (over === 'slab') { plain(S, bg, .45, .1); S.box(a, b, y + 4.3, y + 4.42, F + .01, F + .7, 'flrtub'); plain(S, 0xffe3b8, .3, 0, 2.2); S.box(a + .2, b - .2, y + 4.285, y + 4.3, F + .5, F + .56, 'flru'); } else awning(S, a, b, y, s.seed & 1 ? [bg, ink] : [bg, two]);
}
