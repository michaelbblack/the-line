// Open-air schools: where they are and how a class is laid out. Pure arithmetic (no three.js), so a
// node script can ask the same questions as the page.
//
// One class terrace in every 800 m module, on a plaza bridge of levels 1-4 where the module has one
// free, otherwise on the roof, in the paved gap between the lawns behind a core. Everything is a
// function of the module number, so the same class is in the same place whoever looks.
import { BAY, BAYS, HARBOUR_BAYS, MODULE, X_WEST } from '../config.js';
import { planOf, heroOf, cutOf, landmarkTakes } from '../layout.js';
import { hash, rng } from '../core/rng.js';

/** Half width (across) and half depth (towards the teacher) of the lawn, metres. */
export const LAWN = { a: 4.9, b: 5.75, n: 2.7 };
/** Edge of the lawn at angle t, as distance from the centre: a rounded rectangle. */
export const rim = t => { const c = Math.abs(Math.cos(t)) / LAWN.a, s = Math.abs(Math.sin(t)) / LAWN.b; return (c ** LAWN.n + s ** LAWN.n) ** (-1 / LAWN.n); };

const PLAZA_Z = 14.75;      // the lawn's back kerb is then 1.1 m short of the nearest cafe chair, and its front 4 m from the pool's benches
const ok = i => i >= HARBOUR_BAYS && i < BAYS - 1 && !heroOf(i) && !cutOf(i);
const taken = (i, level) => landmarkTakes(i, level, -1) || landmarkTakes(i, level, 1);      // a bridge and the roof belong to both sides
const sites = new Map();
/**
 * The school of module m (1-based, as config.moduleAt counts them), or null:
 * { bay, level, y, x, z, rot, kind: 'plaza' | 'roof', look: { x, z, rot }, seed }
 * x, z are bay-local; rot turns the class so that its front (the teacher's end) points along (sin rot, cos rot).
 * look is the spot at the balustrade where two children and an adult stand, facing rot.
 */
export function schoolOf(m) {
  if (sites.has(m)) return sites.get(m);
  const x0 = X_WEST + (m - 1) * MODULE, bays = [];
  for (let i = Math.ceil(x0 / BAY); i * BAY < x0 + MODULE; i++) if (i >= 0 && ok(i)) bays.push(i);
  bays.sort((a, b) => hash(m, a, 7) - hash(m, b, 7));
  let site = null;
  if (hash(m, 3) % 100 < 62) for (const i of bays) {
    const plazas = planOf(i).bridges.filter(b => b.kind === 'plaza' && b.level < 5 && !taken(i, b.level)); if (!plazas.length) continue;
    const b = plazas[hash(m, i, 5) % plazas.length], s = hash(m, i, 9) & 1 ? 1 : -1, e = hash(m, i, 11) & 1 ? 1 : -1;
    // between the two walking lines round the pool, clear of the inlaid ring and the cafe at the bridge head
    site = { bay: i, level: b.level, y: b.level * 100, x: b.x, z: s * PLAZA_Z, rot: s > 0 ? Math.PI : 0, kind: 'plaza',
      look: { x: b.x + e * (b.w / 2 - .66), z: s * 10.4, rot: e * Math.PI / 2 } };
    break;
  }
  if (!site && bays.length) {
    const i = bays.find(q => !taken(q, 5)) ?? bays[0], s = hash(m, i, 9) & 1 ? 1 : -1;
    site = { bay: i, level: 5, y: 500, x: 0, z: s * 78, rot: s > 0 ? 0 : Math.PI, kind: 'roof', look: { x: 5.7, z: s * 95.22, rot: s > 0 ? 0 : Math.PI } };
  }
  if (site) site.seed = hash(m, 21);
  sites.set(m, site); return site;
}
const moduleOf = i => Math.floor((i * BAY - X_WEST) / MODULE) + 1;
/** The school that stands in bay i, or null. */
export function schoolInBay(i) { const s = schoolOf(moduleOf(i)); return s && s.bay === i ? s : null; }

/**
 * The class, in its own frame: u to the right, w towards the front, metres from the middle of the lawn.
 * n: children seated. Returns { seats: [{ u, w, yaw, pose, on: 'stool' | 'pebble' | 'bench', who }], teacher, arriving: [...], masts, pebbles, bench }.
 * yaw is measured like rot: 0 faces the front (+w).
 */
const SPACE = .8;
export function classPlan(seed, n) {
  const r = rng(seed, 5), seats = [], T = { u: r.range(-.4, .4), w: 3.15 };
  const inner = Math.round(n * .42), rows = [[inner, 2.55], [n - inner, 3.75]], C = { u: 0, w: 1.15 };
  rows.forEach(([count, rad], row) => {
    const span = row ? 1.28 : 1.12;
    for (let k = 0; k < count; k++) {
      const a = (count > 1 ? (k / (count - 1) * 2 - 1) * span : 0) + r.range(-.06, .06), d = rad + r.range(-.16, .16);
      const u = C.u + Math.sin(a) * d, w = C.w - Math.cos(a) * d;
      seats.push({ u, w, yaw: Math.atan2(T.u - u, T.w - w) + r.range(-.22, .22), on: row && k % 3 === 1 ? 'pebble' : 'stool', pose: 'sit', who: r.int(0, 3), size: r.range(.93, 1.04) });
    }
  });
  // nobody sits in a neighbour's lap: seats closer than SPACE move apart, along the line between them
  for (let pass = 0; pass < 8; pass++) for (let i = 0; i < seats.length; i++) for (let j = i + 1; j < seats.length; j++) {
    const a = seats[i], b = seats[j], du = b.u - a.u, dw = b.w - a.w, d = Math.hypot(du, dw); if (d >= SPACE || d < 1e-6) continue;
    const k = (SPACE - d) / 2 / d; a.u -= du * k; a.w -= dw * k; b.u += du * k; b.w += dw * k;
  }
  // two or three put a hand up, a few lean forward on their knees
  const order = seats.map((s, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(e => e[1]);
  order.slice(0, n > 13 ? 3 : 2).forEach(i => { seats[i].pose = 'hand'; }); order.slice(3, 3 + Math.round(n / 4)).forEach(i => { seats[i].pose = 'keen'; });
  // no two neighbours the same child
  for (let i = 1; i < seats.length; i++) if (seats[i].who === seats[i - 1].who) seats[i].who = (seats[i].who + 1 + (i & 1)) % 4;
  const side = r.chance(.5) ? 1 : -1;
  // the two who come late stand at the edge of the class: a baked figure cannot walk, and nobody is left in mid-stride
  const arriving = [{ u: side * 1.5, w: -4.75, yaw: -side * .3, pose: 'stand', who: r.int(0, 3), size: 1 }, { u: side * 2.3, w: -5.05, yaw: -side * .42, pose: 'stand', who: r.int(0, 3), size: .95 }];
  if (arriving[1].who === arriving[0].who) arriving[1].who = (arriving[0].who + 2) % 4;
  return {
    seats, arriving, teacher: { u: T.u, w: T.w, yaw: Math.PI + r.range(-.2, .2) },
    masts: [[-3.9, 3.6, 4.3], [3.9, 3.8, 3.35], [4.1, -3.9, 4.2], [-4.0, -3.6, 3.3]],          // u, w, height
    pebbles: [{ u: -side * 2.9, w: 4.7, s: 1.15 }, { u: -side * 1.85, w: 5.0, s: .8 }, { u: side * 4.15, w: -1.3, s: .9 }],
    sign: { u: side * 3.0, w: 4.75, yaw: Math.PI - side * .45 }, side,
  };
}
