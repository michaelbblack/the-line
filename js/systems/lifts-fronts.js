// What stands in front of the lift shafts in the four regions between km 10 and 79, so that the tower is not the same
// object all along the way. Everything keeps to the piers between the shafts or crosses them as a narrow bar, because
// the cabins are glazed and people look out. One metre deep at most; it begins above the canopy of the lobby.
import { regionOf } from '../layout.js';
import { rng } from '../core/rng.js';
import { F } from './lifts-kit.js';

const PALE = [.80, .76, .68, .86, 0, 0, 0], GREEN = [.50, .56, .46, .8, 0, 0, 0], SAND = [.74, .66, .48, .85, 0, 0, 0], RUST = [.34, .13, .07, .85, 0, 0, 0];
const CHAMPAGNE = [.50, .40, .29, .36, .7, 0, 3], SILVER = [.50, .52, .54, .34, .75, 0, 3], BLACK = [.05, .055, .056, .09, .9, 0, 0], GLOW = [1, .62, .32, .6, 0, 1.5, 0], SEA = [.30, .95, .76, .6, 0, .9, 0];
const Y0 = 8.9, Y1 = 83.6, BACK = 44;

/** C concrete, K finishes of the kit; both already turned to the side s. */
export function front(v, s, lod, C, K) {
  const way = regionOf(v); if (!['frames', 'tide', 'folds', 'glass'].includes(way)) return;
  for (let k = 0; k < 5; k++) {
    const r = rng(v, s + 2, k, 615), y = k * 100, box = (G, x0, x1, a, b, z, f, no = 'Z') => G.box(x0, x1, y + a, y + b, z, BACK, f, no);
    if (way === 'frames') {                  // wide hoops of concrete, as the drawers on either side, lit from below
      const step = r.pick([10.5, 14]);
      for (let a = Y0 + r.range(2, 6); a < Y1 - 3; a += step) { const z = r.range(42.9, 43.3); box(C, -9.1, 9.1, a, a + 1.7, z, PALE); K.quad([9, y + a - .01, z + .3], [-9, y + a - .01, z + .3], [-9, y + a - .01, z + .42], [9, y + a - .01, z + .42], GLOW); }
      for (const x of [-8.2, 8.2]) box(C, x - .8, x + .8, Y0, Y1, 43.7, PALE, 'Zy');
    } else if (way === 'tide') {             // slender pillars, each to a height of its own
      for (const [x, w] of [[-8.2, 1.6], [-4.3, .5], [0, 2], [4.3, .5], [8.2, 1.6]]) {
        const top = Math.abs(x) === 4.3 ? r.range(30, 62) : r.range(52, 83), n = w > 1 ? 2 : 1, f = r.chance(.12) ? RUST : r.chance(.3) ? SAND : GREEN;
        for (let i = 0; i < n; i++) { const a = x - w / 2 + i * w / n; box(C, a + .04, a + w / n - .04, Y0, i ? top : top - r.range(3, 14), 42.9 + i * .25, f, 'Zy'); }
        if (w > 1) K.box(x - w / 2 + .1, x + w / 2 - .1, y + Y0 - .06, y + Y0, 42.8, 42.9, SEA, 'ZY');
      }
    } else if (way === 'folds') {            // creased prows on the piers, a folded ribbon climbing across the shafts
      const f = r.chance(.35 + .5 * (k / 5)) ? CHAMPAGNE : SILVER;
      for (const [x, w] of [[-8.2, .85], [0, 1.15], [8.2, .85]]) for (let a = Y0, up = r.chance(.5); a < Y1 - 4; up = !up) {
        const b = Math.min(Y1, a + r.range(11, 19)), e0 = x + (up ? -.45 : .45) * w, e1 = x + (up ? .45 : -.45) * w, z = 42.95;
        K.quad([e0, y + a, z], [x - w, y + a, BACK], [x - w, y + b, BACK], [e1, y + b, z], f); K.quad([x + w, y + a, BACK], [e0, y + a, z], [e1, y + b, z], [x + w, y + b, BACK], f); a = b; }
      for (let a = Y0 + r.range(1, 5), up = r.chance(.5); a < Y1 - 8; a += 7, up = !up) { const A = y + a + (up ? 0 : 6), B = y + a + (up ? 6 : 0); K.quad([9, B, 43.5], [-9, A, 43.5], [-9, A + .5, 43.2], [9, B + .5, 43.2], f); K.quad([9, B + .5, 43.2], [-9, A + .5, 43.2], [-9, A + .5, 43.9], [9, B + .5, 43.9], f); }
    } else {                                 // black glass, a dark floor every 14 m as in the gardens beside it
      for (const [x, w] of [[-8.2, .85], [0, 1.2], [8.2, .85]]) for (let a = 14; a < 84; a += 14) box(K, x - w, x + w, a + .3, a + 13.7, 43.35, BLACK, 'ZyY');
      for (let a = 14; a < 84; a += 14) { box(K, -9.1, 9.1, a - .28, a + .28, 43.2, F.black); if (r.chance(.4)) { const x = r.pick([-8.2, 0, 8.2]); K.box(x - .7, x + .7, y + a + .3, y + a + .36, 43.28, 43.34, GLOW, 'Zy'); } }
    }
  }
}
