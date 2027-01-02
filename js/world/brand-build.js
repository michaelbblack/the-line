// The front of a named shop: its picture over the window and on a sign across the street, and the cloth or slab over the window.
// What stands in the window is in brand-things.js, the room in brand-rooms.js. North frame, absolute height; surfaces as in works-art.js.
import { rng } from '../core/rng.js';
import { BRANDS } from './brand-plan.js';
import { farShop } from './shop-rooms.js';
import { plain, block, rod, logo, logoAcross, arabic, arabicAcross } from './works-build.js';

const TAU = Math.PI * 2, F = -44, GOLD = 0xd2aa5a, OAK = 0xa9743f, DARK = 0x1b1c20, CREAM = 0xf4ecd8;
/** Cloth over the window in two or more colours, sloping out over the walk, with a scalloped edge. */
export function awning(S, a, b, y, cols, r) { const n = Math.max(6, Math.round((b - a) / .42)), z0 = F + .04, z1 = F + 1.25, h0 = y + 5.05, h1 = y + 4.35; for (let k = 0; k < n; k++) { const p = a + (b - a) * k / n, q = a + (b - a) * (k + 1) / n, m = (p + q) / 2, s = (q - p) / 2; plain(S, cols[k % cols.length], .9, 0, .04); S.quad([p, h1, z1], [q, h1, z1], [q, h0, z0], [p, h0, z0], [0, .86, .5]); S.quad([p, h1 - .18, z1 + .01], [q, h1 - .18, z1 + .01], [q, h1, z1], [p, h1, z1], [0, 0, 1]); for (let j = 0; j < 4; j++) { const t = j / 4 * Math.PI, u = (j + 1) / 4 * Math.PI; S.quad([m, h1 - .18, z1 + .01], [m - Math.cos(t) * s, h1 - .18 - Math.sin(t) * .1, z1 + .01], [m - Math.cos(u) * s, h1 - .18 - Math.sin(u) * .1, z1 + .01], [m, h1 - .18, z1 + .01], [0, 0, 1]); } } plain(S, 0x3a3c40, .4, .6); for (const x of [a + .02, b - .02]) { rod(S, [x, h1, z1], [x, h1 - .1, z0], .018, 4); rod(S, [x, h0, z0], [x, h1, z1], .018, 4); } }

/** Writes the front of one shop; returns what stands in the walker's way. */
export function buildBrand(S, s, lod) {
  const [id, , bg, ink, two, , over] = BRANDS[s.n], y = s.level * 100, r = rng(s.seed, 23), a = s.x0 + .55, b = s.x1 - .55, m = (s.x0 + s.x1) / 2, solid = [];
  const W = Math.min(3.15, b - a - .6), H = W * .75, AR = W / 4, z = F + .3, y0 = y + 5.72 + AR,      // the picture, and under it the name in Arabic
     cx = m + (b - a > 7 ? (s.seed % 3 - 1) * (b - a - W) * .3 : 0);
  plain(S, bg, .5); S.box(a, b, y + 5.6, y + 6.52, F - .02, F + .09, 'flrtu'); plain(S, ink, .4, .2); S.box(a, b, y + 5.6, y + 5.66, F + .08, F + .12, 'flrtu');
  plain(S, two, .4, .3); S.box(cx - W / 2 - .07, cx + W / 2 + .07, y0 - AR - .07, y0 + H + .07, F - .01, z - .01, 'flrtu'); logo(S, cx - W / 2, cx + W / 2, y0, y0 + H, z, s.n, .5); arabic(S, cx - W / 2, cx + W / 2, y0 - AR, y0, z, s.n, .5);
  const e = s.door > m ? -1 : 1, bx = e > 0 ? s.x1 - .28 : s.x0 + .28, zb = F + .22, zw = 1.15, h = zw * .75, ya = zw / 4, yb = y + 3.1; for (const d of [-1, 1]) { logoAcross(S, bx + d * .05, yb, yb + h, zb, zb + zw, d, s.n, .45); arabicAcross(S, bx + d * .05, yb - ya, yb, zb, zb + zw, d, s.n, .45); }      // the sign one reads walking up to it
  if (lod) { const css = h => '#' + h.toString(16).padStart(6, '0'); farShop(S, (hex, glow) => plain(S, hex, .5, 0, glow), { id: 100 + s.n, trade: id, x0: s.x0, x1: s.x1, open: 5.6 }, y, s.seed, [css(bg), css(ink)]); return solid; }
  plain(S, two, .4, .3); S.box(bx - .045, bx + .045, yb - ya - .04, yb + h + .04, zb - .04, zb + zw + .04, 'flrtub'); plain(S, 0x2a2b2f, .4, .6); rod(S, [bx, yb + h + .12, F], [bx, yb + h + .12, zb + zw], .02, 5); for (const q of [.15, .95]) rod(S, [bx, yb + h, zb + q], [bx, yb + h + .12, zb + q], .01, 4);
  if (over === 'slab') { plain(S, bg, .45, .2); S.box(a, b, y + 4.3, y + 4.42, F + .01, F + .7, 'flrtub'); plain(S, 0xffe3b8, .3, 0, 2.2); S.box(a + .2, b - .2, y + 4.285, y + 4.3, F + .5, F + .56, 'flru'); } else awning(S, a, b, y, over === 'rainbow' ? [0xe8596a, 0xf2a53c, 0xf5d547, 0x6cc27a, 0x58b6d6, 0x8a6bd0] : id === 'sadu-stitch' ? [bg, two, bg, ink] : id === 'tamra' ? [bg, two, ink] : [bg, ink], r);
  return solid;
}
