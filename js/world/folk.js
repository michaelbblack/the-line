// People who go about their business in a small place: they look at one thing, walk round the furniture to the next, and
// leave by the door when they have seen enough, while others come in. Staff stay near their post. Drawn through the
// crowd's guests (systems/people.js), so they look and move like everybody else.
// A place: { x0, x1, z0, z1 (its floor), y, solid: [{x0,x1,z0,z1,y0,y1}], staff: [[x,z,yaw]], spots: [[x,z,yaw]], door: [x, z] or null, out: [x, z] or null,
// most }. All in metres of the bay. yaw 0 faces +z.
import { rng, hash } from '../core/rng.js';

const CELL = .3, BODY = .27, clamp = (v, a, b) => v < a ? a : v > b ? b : v, near = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** Ways round what stands on a floor. */
function createWays(P) {
  const nx = Math.max(1, Math.ceil((P.x1 - P.x0) / CELL)), nz = Math.max(1, Math.ceil((P.z1 - P.z0) / CELL)), g = new Uint8Array(nx * nz), X = i => P.x0 + (i + .5) * CELL, Z = j => P.z0 + (j + .5) * CELL, low = P.solid.filter(s => s.y0 < P.y + 1.6 && s.y1 > P.y + .15);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X(i), z = Z(j); for (const s of low) if (x > s.x0 - BODY && x < s.x1 + BODY && z > s.z0 - BODY && z < s.z1 + BODY) { g[j * nx + i] = 1; break; } }
  const at = (x, z) => { const i = Math.floor((x - P.x0) / CELL), j = Math.floor((z - P.z0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; }, free = (x, z) => { const k = at(x, z); return k >= 0 && !g[k]; };
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .12); for (let i = 1; i < n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
  const nearest = (x, z) => { const k = at(x, z); if (k >= 0 && !g[k]) return k; let best = -1, bd = 9; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (!g[j * nx + i]) { const d = Math.hypot(X(i) - x, Z(j) - z); if (d < bd) { bd = d; best = j * nx + i; } } return best; };
  return { free, way(a, b) {
    const s = nearest(...a), e = nearest(...b); if (s < 0 || e < 0) return null; const from = new Int32Array(nx * nz).fill(-2), q = [s]; from[s] = -1;
    for (let h = 0; h < q.length && from[e] === -2; h++) { const c = q[h], i = c % nx, j = (c - i) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + di, v = j + dj, k = v * nx + u; if (u < 0 || v < 0 || u >= nx || v >= nz || g[k] || from[k] !== -2 || di && dj && (g[j * nx + u] || g[v * nx + i])) continue; from[k] = c; q.push(k); } }
    if (from[e] === -2) return null; const cells = []; for (let k = e; k >= 0; k = from[k]) cells.push([X(k % nx), Z(Math.floor(k / nx))]); cells.reverse(); cells[0] = a; const out = [a]; let i = 0;
    while (i < cells.length - 1) { let j = cells.length - 1; while (j > i + 1 && !clear(cells[i], cells[j])) j--; i = j; out.push(cells[j]); } return out.length > 1 ? out : null; } };
}

export function createFolk(P, seed) {
  const r = rng(seed, 511), all = [], W = createWays(P), goals = P.spots.map(s => ({ x: s[0], z: s[1], a: s[2] }));
  // more to look at: the free floor beside anything that stands about, facing it
  for (const s of P.solid) { if (s.y1 < P.y + .3 || s.y0 > P.y + 1.3) continue; const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2, w = (s.x1 - s.x0) / 2 + .5, d = (s.z1 - s.z0) / 2 + .5; for (const [x, z] of [[cx - w, cz], [cx + w, cz], [cx, cz - d], [cx, cz + d], [cx - w * .55, cz + d], [cx + w * .55, cz - d]]) if (W.free(x, z) && !P.staff.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.1) && !goals.some(o => Math.hypot(o.x - x, o.z - z) < .8)) goals.push({ x, z, a: Math.atan2(clamp(cx, s.x0, s.x1) - x, cz - z) }); }
  const pick = p => { const l = goals.filter(o => !o.by && o !== p.goal); return l.length ? r.pick(l) : null; };
  function go(p, x, z, goal) { const w = W.way([p.x, p.z], [x, z]); if (!w) { p.rest = 3; return false; } if (p.goal) p.goal.by = null; p.goal = goal; if (goal) goal.by = p; p.path = w; p.seg = 0; return true; }
  const body = (x, z, a) => ({ x, z, a, v: 0, far: 0, path: null, seg: 0, rest: r.range(1, 14), goal: null, left: r.int(2, 5), fade: 1, id: r.int(1, 90000), pace: r.range(1, 1.25), stuck: 0, out: 0 });
  const first = r.int(0, 9000) * 6; P.staff.forEach((s, k) => { const p = body(...s); p.post = s; p.id = first + k; all.push(p); });
  const most = P.most ?? P.spots.length + 1;
  function enter(inside) { const g = pick({}); if (!g) return; const p = body(g.x, g.z, g.a); if (inside || !P.door) { p.goal = g; g.by = p; } else { p.x = P.out[0]; p.z = P.out[1]; p.fade = 0; p.in = true; p.goal = g; g.by = p; p.path = [[p.x, p.z], [P.door[0] + r.range(-.25, .25), P.door[1]]]; p.a = Math.atan2(P.door[0] - p.x, P.door[1] - p.z); } all.push(p); }
  for (let i = 0; i < most; i++) enter(true);
  function arrived(p) {
    p.path = null; if (p.out) { p.gone = true; return; } if (p.in) { p.in = false; const g = p.goal; if (!go(p, g.x, g.z, g)) p.gone = true; return; }
    if (p.leaving) { p.out = 1; p.path = [[p.x, p.z], [P.out[0] + r.range(-.8, .8), P.out[1]]]; p.seg = 0; return; } p.rest = p.post ? r.range(5, 16) : r.range(5, 17);
  }
  function next(p) {
    if (p.post) { const [x, z] = p.post, o = [-1.3, -.7, .7, 1.3].map(d => [x + d, z]).filter(q => W.free(...q)), back = Math.hypot(p.x - x, p.z - z) > .3; if (o.length && !back) go(p, ...r.pick(o), null); else if (back) go(p, x, z, null); else p.rest = 9; return; }
    if (p.left-- <= 0 && P.door) { if (go(p, P.door[0] + r.range(-.25, .25), P.door[1], null)) p.leaving = true; return; } const g = pick(p); if (g) go(p, g.x, g.z, g); else p.rest = 5;
  }
  let wait = 4;
  return { all, goals, step(dt, vx, vz) {
    dt = Math.min(dt, .1); if (P.door && (wait -= dt) < 0) { wait = r.range(4, 11); if (all.reduce((n, p) => n + !p.post, 0) < most) enter(false); }
    for (const p of all) {
      p.fade = clamp(p.fade + (p.out && Math.hypot(p.x - P.out[0], p.z - P.out[1]) < 1.6 ? -1.6 : 1.6) * dt, 0, 1);
      if (!p.path) { p.v = 0; const a = p.post ? (Math.hypot(vx - p.x, vz - p.z) < 4.5 ? Math.atan2(vx - p.x, vz - p.z) : p.post[2]) : p.goal ? p.goal.a : p.a; p.a = near(p.a, a, 1 - Math.exp(-dt * 4)); if ((p.rest -= dt) < 0) next(p); continue; }
      const B = p.path[p.seg + 1], dx = B[0] - p.x, dz = B[1] - p.z, L = Math.hypot(dx, dz); if (L < .08) { if (++p.seg >= p.path.length - 1) arrived(p); continue; }
      // give way to whoever is ahead, then squeeze past
      const ux = dx / L, uz = dz / L; let gap = 9; const meet = (x, z, R) => { const ex = x - p.x, ez = z - p.z, f = ex * ux + ez * uz; if (f > 0 && Math.abs(ex * uz - ez * ux) < R) gap = Math.min(gap, f - R - .1); }; for (const o of all) if (o !== p) meet(o.x, o.z, .42); meet(vx, vz, .5);
      p.stuck = gap < .2 ? p.stuck + dt : Math.max(0, p.stuck - dt); const want = p.pace * (p.stuck > 1.5 ? .8 : clamp(gap / .8, 0, 1)) * (p.seg === p.path.length - 2 ? clamp(L / .5, .35, 1) : 1); p.v += (want - p.v) * (1 - Math.exp(-dt * 6)); if (p.v < .04 && want < .04) p.v = 0;
      const s = Math.min(L, p.v * dt); p.x += ux * s; p.z += uz * s; p.far += s; p.a = near(p.a, Math.atan2(ux, uz), 1 - Math.exp(-dt * 8));
      // step round somebody in the way, if there is floor beside them
      if (p.stuck > 1.5 || gap < .5) for (const o of all) { const ex = p.x - o.x, ez = p.z - o.z, d = Math.hypot(ex, ez); if (o !== p && d < .55) { const k = Math.min(.9 * dt, .55 - d), side = (p.id & 1 ? 1 : -1), nx = p.x + (d > .01 ? ex / d : 0) * k - uz * side * k, nz = p.z + (d > .01 ? ez / d : 0) * k + ux * side * k; if (W.free(nx, nz)) { p.x = nx; p.z = nz; } } }
    }
    for (let i = all.length; i--;) if (all[i].gone) { if (all[i].goal) all[i].goal.by = null; all.splice(i, 1); }
  } };
}
/** What those behind the counter wear, by trade or by the name of the shop: a uniform of theirs (TRADES in systems/wardrobe-data.js), or the house black. */
export const UNIFORM = { pharmacy: 'doctor', shifa: 'doctor', bakery: 'chef', 'khubz-crumb': 'chef', 'tabuk-table': 'chef' };
/** Staff and customers of the shops in rooms (bay -> [{ x0, x1, y, side, door, staff, spots, solid, id, back, wears }]): those of the nearest few. back: how far the
 *  glass stands behind the usual line. */
export const shopFolk = rooms => (stand, p, dt) => {
  const near = [], bay = Math.round(p.X / 140); for (let i = bay - 1; i <= bay + 1; i++) for (const q of rooms.get(i) || []) if (Math.abs(p.y - q.y) < 4 && q.side * p.z > 30) { const x = p.X - i * 140, d = Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(0, 44 - Math.abs(p.z))); if (d < 22) near.push([d, i, q]); }
  near.sort((a, b) => a[0] - b[0]);
  for (const [, i, q] of near.slice(0, 3)) {
    const back = q.back || 0, F = q.folk ??= createFolk({ x0: q.x0 + .3, x1: q.x1 - .3, z0: q.side < 0 ? -54.8 - back : 44.4 + back, z1: q.side < 0 ? -44.4 - back : 54.8 + back, y: q.y, solid: q.solid, staff: q.staff, spots: q.spots, door: [q.door, q.side * (44.7 + back)], out: [q.door, q.side * 42.3] }, hash(i, q.id, 77) % 9000), x = p.X - i * 140; F.step(dt, x, p.z);
    F.all.forEach((f, k) => { const e = Math.hypot(f.x - x, f.z - p.z); if (e > .55 && f.fade > .02) stand(i * 140 + f.x, q.y, f.z, f.a + (f.path ? 0 : .1 * Math.sin(k * 7 + f.far)), f.id, e < 3.5 ? 0 : e < 12 ? 1 : 2, (q.id + k * 3) % 11, f.v > .05 || f.path ? f.far : -1, null, f.fade, f.post ? q.wears || 'house' : null); });
  }
};
