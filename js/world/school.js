// Open-air schools: a class of children on a small lawn, one in every 800 m module. No zoning:
// school happens in the middle of the city, on a plaza bridge over the canyon or up on the roof.
// A teacher stands before a loose half circle of children on low stools and pebble seats under a
// sail, among flowers; two more children look over the balustrade with an adult, two are late.
// Where the classes are: school-plan.js. The figures and what moves: school-figures.js.
// A class is two meshes: everything solid, and everything that shares the picture sheet.
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { T } from '../materials.js';
import { BAY, MODULE, X_WEST } from '../config.js';
import { rng } from '../core/rng.js';
import { Kit } from './public-kit.js';
import { noise } from './public-plan.js';
import { schoolOf, schoolInBay, classPlan, rim, LAWN } from './school-plan.js';
import { loadClass, Soft, CHILDREN, TEACHER, ADULT, FLOWER_TILE } from './school-figures.js';

// Vertex colour alpha marks the surface: 1 lawn (green is then its shade, blue the shade of somebody standing there, which
// goes when the class does), .5 sail cloth, .12 the stone slab at the balustrade (green its shade while the class is there), 0 anything else.
const LAWN_A = 1, CLOTH_A = .5, SLAB_A = .12;
const DAY = { value: 1 };                       // 1 while the class is in session
const hard = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74, metalness: 0, side: THREE.DoubleSide }), 'school-hard', {
  uniforms: { tSchoolGrass: T.grass.a, uSchoolDay: DAY }, fPars: 'uniform sampler2D tSchoolGrass; uniform float uSchoolDay;',
  color: /* glsl */`{ float lw=step(.75,vColor.a), slab=step(.06,vColor.a)*step(vColor.a,.2);
    vec3 k=texture2D(tSchoolGrass,vWP.xz/2.5).rgb/vec3(.126,.161,.0347); float m=dot(texture2D(tSchoolGrass,vWP.xz/7.).rgb,vec3(.3,.6,.1))/.138;
    diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.078,.128,.036)*vColor.g*mix(1.,vColor.b,uSchoolDay)*clamp(k*mix(1.,m,.6),.35,2.2), lw);
    diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.29,.25,.2)*mix(1.,vColor.g,uSchoolDay), slab); diffuseColor.a=1.; }`,
  rough: 'roughnessFactor=mix(roughnessFactor,.95,step(.75,vColor.a));',
  // the sail glows a little from below when the sun is on it
  emissive: 'totalEmissiveRadiance+=step(.25,vColor.a)*step(vColor.a,.75)*(gl_FrontFacing?0.:1.)*diffuseColor.rgb*uSunColor*.05*lnSkyVis(vWP)*max(uSunDir.y,0.);' });
const MATS = { hard: { material: hard, color: true } };
const HOURS = [7.5, 16.75], SIGHT = 150;       // the school day, and how far off the figures are still drawn
const SEAT_TINTS = [0xb7694b, 0x8fa58a, 0xd9c6a2, 0x5f9b99, 0xe9e2d2, 0xc98f5a];

let cast = null, density = 1;

/** Height of the lawn above the paving at (u, w): a shallow dome inside a low kerb. */
const lawnY = (u, w) => { const d = Math.hypot(u, w), q = d < 1e-6 ? 0 : Math.min(1, d / rim(Math.atan2(w, u))); return .075 + .11 * (1 - q * q); };

/** The solid parts of one class, drawn into K, which is already set to the class's frame. full: with the seats. */
function terrace(K, plan, seats, full, standing = [], feet = null) {
  // lawn and kerb; the angle runs clockwise seen from above so that the faces look up
  const NU = full ? 32 : 16, Q = full ? [.004, .5, 1] : [.004, 1];
  K.tint(0xffffff, LAWN_A); K.grid('hard', NU, Q.length - 1, (i, j) => { const t = -i / NU * 6.2832, R = rim(t) * Q[j], u = Math.cos(t) * R, w = Math.sin(t) * R; return [u, lawnY(u, w), w]; });
  K.tint(0xd8d0bf); K.grid('hard', NU, 2, (i, j) => { const t = -i / NU * 6.2832, R = rim(t) + (j ? .2 : 0); return [Math.cos(t) * R, j < 2 ? .125 : 0, Math.sin(t) * R]; });
  // the sail: a twisted sheet between two tall masts and two short ones
  const [m0, m1, m2, m3] = plan.masts, top = m => [m[0] * 1.05, m[2], m[1] * 1.05];
  K.tint(0x4a4038); for (const m of plan.masts) K.bar('hard', [m[0], 0, m[1]], top(m), .1);
  const c00 = top(m3), c10 = top(m2), c01 = top(m0), c11 = top(m1), NS = full ? 6 : 4;
  K.tint(0xf0e6cf, CLOTH_A); K.grid('hard', NS, NS, (i, j) => { const s = i / NS, t = j / NS, f = k => (c00[k] * (1 - s) + c10[k] * s) * (1 - t) + (c01[k] * (1 - s) + c11[k] * s) * t; return [f(0) * .96, f(1) - .06 - .3 * Math.sin(Math.PI * s) * Math.sin(Math.PI * t), f(2) * .96]; });
  // a long low bench behind the class, swelling like a pebble drawn out
  const NB = full ? 10 : 6, sec = [[.26, 0], [.29, .55], [.17, 1], [-.17, 1], [-.29, .55], [-.26, 0]];
  K.tint(0xe6e0d4); K.grid('hard', NB, sec.length - 1, (i, j) => { const s = i / NB, a = (s * 2 - 1) * .62, e = Math.sin(Math.PI * s) ** .5, h = (.12 + .26 * e) * (1 + .5 * Math.max(0, s - .72) / .28 * e), d = 4.95 + sec[j][0] * (.5 + .7 * e);
    return [Math.sin(a) * d, lawnY(Math.sin(a) * 4.95, 1.15 - Math.cos(a) * 4.95) - .03 + sec[j][1] * h, 1.15 - Math.cos(a) * d]; });
  // pebbles to sit or climb on, and the post of the sign
  const pebble = (u, w, s, tint, h = .36 * s, seg = 10) => { K.tint(tint); K.lathe('hard', u, w, [[.3 * s, lawnY(u, w) - .04], [.42 * s, lawnY(u, w) + h * .3], [.4 * s, lawnY(u, w) + h * .7], [.25 * s, lawnY(u, w) + h * .96], [0, lawnY(u, w) + h]], seg, 1.25, .9); };
  plan.pebbles.forEach((p, i) => pebble(p.u, p.w, p.s, SEAT_TINTS[(i * 2 + 1) % SEAT_TINTS.length]));
  { const g = plan.sign, cs = Math.cos(g.yaw), sn = Math.sin(g.yaw), y = lawnY(g.u, g.w) - .03; K.tint(0x7a6450);
    K.quad('hard', [[-.29, 0], [.29, 0], [.29, 1.22], [-.29, 1.22]].map(([a, h]) => [g.u + a * cs - .05 * sn, y + h, g.w - a * sn - .05 * cs]));
    K.quad('hard', [[.29, 0], [-.29, 0], [-.29, 1.22], [.29, 1.22]].map(([a, h]) => [g.u + a * cs + .02 * sn, y + h, g.w - a * sn + .02 * cs]));
    for (const e of [-1, 1]) K.quad('hard', [[-.05, 0], [.02, 0], [.02, 1.22], [-.05, 1.22]].map(([d, h]) => [g.u + e * .29 * cs + d * sn, y + h, g.w - e * .29 * sn + d * cs]));
    K.quad('hard', [[-.29, -.05], [.29, -.05], [.29, .02], [-.29, .02]].map(([a, d]) => [g.u + a * cs + d * sn, y + 1.22, g.w - a * sn + d * cs])); }
  if (!full) return;
  // seats, each the height its child needs, and a soft shade on the grass under each
  for (const s of seats) {
    const y = lawnY(s.u, s.w), h = s.seat; if (s.on === 'pebble') pebble(s.u, s.w, .78, SEAT_TINTS[s.tint], h + .04, 8);
    else if (s.on === 'stool') { K.tint(SEAT_TINTS[s.tint]); K.lathe('hard', s.u, s.w, [[.15, y - .03], [.2, y + h - .05], [.18, y + h], [0, y + h + .004]], 6); }
    const k = 0xffffffff, R = .5, dark = (0x74 | 0x74 << 8 | 0x74 << 16 | 255 << 24) >>> 0;
    for (let i = 0; i < 6; i++) { const a = -i / 6 * 6.2832, b = -(i + 1) / 6 * 6.2832, p = t => [s.fu + Math.cos(t) * R, lawnY(s.fu + Math.cos(t) * R, s.fw + Math.sin(t) * R) + .006, s.fw + Math.sin(t) * R];
      shade(K, [s.fu, lawnY(s.fu, s.fw) + .022, s.fw], p(a), p(b), dark, k); }
  }
  // whoever stands on the grass darkens it round the feet, while they are there
  for (const s of standing) { const R0 = .2 * s.size, R1 = .58 * s.size, k = 0xffffffff, dark = (255 | 255 << 8 | 0x5c << 16 | 255 << 24) >>> 0;
    const p = (t, R, lift) => [s.u + Math.cos(t) * R, lawnY(s.u + Math.cos(t) * R, s.w + Math.sin(t) * R) + lift, s.w + Math.sin(t) * R];
    for (let i = 0; i < 6; i++) { const a = -i / 6 * 6.2832, b = -(i + 1) / 6 * 6.2832;
      shade(K, p(0, 0, .024), p(a, R0, .02), p(b, R0, .02), dark, dark); shade(K, p(a, R0, .02), p(a, R1, .006), p(b, R1, .006), dark, k); shade(K, p(b, R1, .006), p(b, R0, .02), p(a, R0, .02), k, dark); } }
  // at the balustrade they stand on a slab of darker stone, a place marked out for looking, which takes the shade at their feet
  if (feet) { const buf = K.buf('hard'), NA = 10, NB = 4, A0 = -1.3, A1 = 1.45, B0 = -.34, B1 = .84; buf.room((NA + 1) * (NB + 1), NA * NB * 6); const k0 = buf.n;
    for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) { const a = A0 + (A1 - A0) * i / NA, b = B0 + (B1 - B0) * j / NB, [u, w] = feet.at(a, b);
      let g = 1; for (const [fa, fb] of feet.who) { const d = Math.min(1, Math.hypot(a - fa, b - fb) / .55); g = Math.min(g, .36 + .64 * d * d * (3 - 2 * d)); }
      K.col = (255 | Math.round(g * 255) << 8 | 255 << 16 | Math.round(SLAB_A * 255) << 24) >>> 0; K.vert(buf, u, .006, w, 0, 1, 0); }
    for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const a = k0 + j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; buf.i.set(feet.flip ? [a, b, c, b, d, c] : [a, c, b, b, c, d], buf.t); buf.t += 6; } }
}
/** One triangle of lawn with its own shade at each corner. */
function shade(K, a, b, c, ca, cb) {
  const buf = K.buf('hard'); buf.room(3, 3); const k = buf.n;
  K.col = ca; K.vert(buf, ...a, 0, 1, 0); K.col = cb; K.vert(buf, ...b, 0, 1, 0); K.vert(buf, ...c, 0, 1, 0); buf.i.set([k, k + 1, k + 2], buf.t); buf.t += 3;
}

/** Flowering shrubs round the rim of the lawn, thickest towards the front. */
function planting(S, site, plan, at, count) {
  const r = rng(site.seed, 31), [tc, tr] = FLOWER_TILE, keep = [[plan.teacher.u, plan.teacher.w, 1], [plan.sign.u, plan.sign.w, .6], ...plan.pebbles.map(p => [p.u, p.w, .55 * p.s + .2]), ...plan.masts.map(m => [m[0], m[1], .3])];
  for (let n = 0, tries = 0; n < count && tries < count * 12; tries++) {
    const t = r() * 6.2832, front = Math.sin(t), q = r.range(.79, .985); if (r() > .3 + .7 * Math.max(0, front) + .25 * Math.abs(Math.cos(t))) continue;
    const u = Math.cos(t) * rim(t) * q, w = Math.sin(t) * rim(t) * q; if (front < -.55 && Math.abs(u) < 3.4) continue;      // the way in stays open
    if (keep.some(k => Math.hypot(u - k[0], w - k[1]) < k[2])) continue; n++;
    const kind = r.chance(.4) ? r.int(0, 3) : Math.min(3, Math.floor(noise(u * 1.1 + site.seed % 97, w * 1.1) * 4.6)), size = r.range(.48, .86), h = size * r.range(.8, 1), y = lawnY(u, w) - .06, a0 = r() * 3.14, base = at(u, y, w);
    const uv = [(tc + (kind % 2) * .5) / 4, (tr + (kind >> 1) * .5) / 2, .125, .25], r1 = r(), r2 = r();
    for (const a of [a0, a0 + 1.5708]) { const dx = Math.cos(a) * size / 2, dz = Math.sin(a) * size / 2;
      S.panel([at(u - dx, y, w - dz), at(u + dx, y, w + dz), at(u + dx, y + h, w + dz), at(u - dx, y + h, w - dz)], uv, [0, 1, 0], 3, base, r1, r2); }
  }
}

function build(site, lod) {
  const full = lod === 0, n = density >= 1 ? 17 : density > .5 ? 14 : 12, plan = classPlan(site.seed, n), r = rng(site.seed, 41);
  const cs = Math.cos(site.rot), sn = Math.sin(site.rot), y0 = site.y + .012;
  const at = (u, y, w) => [u * cs + w * sn + site.x, y + y0, -u * sn + w * cs + site.z];      // class frame -> bay
  // who sits where: the figure stands over its neck, the seat goes under its hips
  const P = cast.poses, seats = [];
  for (const s of plan.seats) { const f = P[s.who][s.pose], back = f.hipsBack * s.size; seats.push({ ...s, f, seat: f.seat * s.size, tint: r.int(0, SEAT_TINTS.length - 1), fu: s.u + Math.sin(s.yaw) * back, fw: s.w + Math.cos(s.yaw) * back }); }
  const few = density <= .5, standing = [{ ...plan.teacher, f: P[TEACHER].teach, size: 1 }, ...(few ? [] : plan.arriving).map(a => ({ ...a, f: P[a.who][a.pose] }))];   // low quality: nobody is late
  // at the balustrade: two children and the adult who is showing them something out there. side along the rail, back away from it
  const L = site.look, lc = Math.cos(L.rot), ls = Math.sin(L.rot), lookers = few ? [[0, 0], [.78, .2]] : [[0, 0], [-.62, .12], [.78, .2]];
  const spot = (side, back) => [L.x + side * lc - back * ls, L.z - side * ls - back * lc];                                   // -> bay
  const feet = { who: lookers, at: (side, back) => { const [x, z] = spot(side, back), dx = x - site.x, dz = z - site.z; return [dx * cs - dz * sn, dx * sn + dz * cs]; } };   // -> class frame
  { const o = feet.at(0, 0), p = feet.at(1, 0), q = feet.at(0, 1); feet.flip = (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]) < 0; }   // so that the slab faces up
  const K = new Kit(MATS); K.at(site.x, y0, site.z, site.rot);
  terrace(K, plan, full ? seats : [], full, full ? standing : [], feet);
  const meshes = K.meshes().map(m => ({ ...m, y0: site.y, y1: site.y + 5, reach: 130 }));
  if (!full) return { meshes };
  const S = new Soft();
  for (const s of seats) { const p = at(s.fu, lawnY(s.u, s.w) + s.seat - s.f.seat * s.size, s.fw); S.figure(s.f, p[0], p[1], p[2], site.rot + s.yaw, s.size, 2, r(), r()); }
  for (const s of standing) { const p = at(s.u, lawnY(s.u, s.w) - .015, s.w); S.figure(s.f, p[0], p[1], p[2], site.rot + s.yaw, s.size, 1, r(), r()); }
  const put = (f, side, back, turn, size, kind) => { const [x, z] = spot(side, back); S.figure(f, x, y0 + .006, z, L.rot + turn, size, kind, r(), r()); };
  const a = r.int(0, CHILDREN - 1), b = (a + 1 + r.int(0, 2)) % CHILDREN;
  put(P[a].rail, 0, 0, 0, .97, 1); if (!few) put(P[b].stand, -.62, .12, .2, 1.02, 1); put(P[ADULT].point, .78, .2, -.12, 1, 1);
  planting(S, site, plan, at, density >= 1 ? 100 : density > .5 ? 64 : 36);
  { const g = plan.sign, c = Math.cos(g.yaw), s = Math.sin(g.yaw), y = lawnY(g.u, g.w) + .56, q = (a2, h) => at(g.u + a2 * c + .026 * s, y + h, g.w - a2 * s + .026 * c), nrm = [s * cs + c * sn, 0, -s * sn + c * cs];
    S.panel([q(-.25, 0), q(.25, 0), q(.25, .5), q(-.25, .5)], cast.tile(3, 1), nrm);
    const q2 = (a2, h) => at(g.u + a2 * c - .056 * s, y + h, g.w - a2 * s - .056 * c); S.panel([q2(.25, 0), q2(-.25, 0), q2(-.25, .5), q2(.25, .5)], cast.tile(3, 1), nrm.map(e => -e)); }
  meshes.push({ geometry: S.geometry(), material: cast.material, cast: false, receive: true, order: 1, y0: site.y, y1: site.y + 2, reach: 75 });
  // what a walker cannot pass through
  const solid = [], box = (u, w, rad, h) => { const p = at(u, 0, w); solid.push({ x0: p[0] - rad, x1: p[0] + rad, z0: p[2] - rad, z1: p[2] + rad, y0: site.y, y1: site.y + h }); };
  for (const s of seats) box(s.u, s.w, .3, 1.1); for (const s of standing) box(s.u, s.w, .25, 1.5); for (const m of plan.masts) box(m[0], m[1], .08, 3);
  for (const p of plan.pebbles) box(p.u, p.w, .4 * p.s, .5); box(plan.sign.u, plan.sign.w, .3, 1.2);
  for (let i = 0; i <= 6; i++) { const a2 = (i / 6 * 2 - 1) * .56; box(Math.sin(a2) * 4.95, 1.15 - Math.cos(a2) * 4.95, .42, .5); }
  solid.push({ x0: L.x - 1.1, x1: L.x + 1.1, z0: L.z - 1.1, z1: L.z + 1.1, y0: site.y, y1: site.y + 1.5 });
  return { meshes, solid };
}

/** Keeps the city's walkers off the lawn and away from the group at the balustrade. */
function keepOut(i, x, z, level) {
  const s = schoolInBay(i); if (!s || s.level !== level) return false;
  const cs = Math.cos(s.rot), sn = Math.sin(s.rot), dx = x - s.x, dz = z - s.z, u = dx * cs - dz * sn, w = dx * sn + dz * cs;
  return Math.abs(u / (LAWN.a + .7)) ** LAWN.n + Math.abs(w / (LAWN.b + .7)) ** LAWN.n < 1 || Math.hypot(x - s.look.x, z - s.look.z) < 1.5;
}

// One class on a plaza bridge and one on the roof, for the Places menu
export const views = (() => {
  const out = [], seen = {};
  for (let m = 4; m < 40 && out.length < 2; m++) { const s = schoolOf(m); if (!s || seen[s.kind]) continue; seen[s.kind] = 1;
    const back = 9.5, side = 3.2, cs = Math.cos(s.rot), sn = Math.sin(s.rot), x = s.x - back * sn + side * cs, z = s.z - back * cs - side * sn;
    out.push({ id: 'school-' + s.kind, group: s.kind === 'roof' ? 'At the edges' : 'In the canyon', name: s.kind === 'roof' ? 'Class on the roof' : 'Class on a plaza bridge', X: s.bay * BAY + x, y: s.y, z, yaw: Math.atan2(s.z - z, s.x - x) * 180 / Math.PI, pitch: -6, hour: s.kind === 'roof' ? 9.6 : 11.4 }); }
  return out;
})();

export async function create(ctx) {
  density = ctx.q?.density ?? 1; cast = await loadClass();
  ctx.on('ready', () => ctx.systems.people?.keepOut?.push(keepOut));
  // the figures are drawn only from near enough to tell them apart: each class mesh decides as it is about to be drawn
  const seen = new WeakSet(), hook = (c, i) => {
    if (c.lod || seen.has(c.group)) return; seen.add(c.group); const s = schoolInBay(i); if (!s) return;
    for (const o of c.group.children) if (o.material === cast.material) o.onBeforeRender = () => { const p = ctx.player; o.geometry.setDrawRange(0, Math.hypot(i * BAY + s.x - p.X, s.z - p.z, s.y - p.y) < SIGHT ? Infinity : 0); };
  };
  return {
    name: 'school', views, schoolOf, schoolInBay,
    // the school day: outside it the lawn, the seats and the flowers are there, the class is not
    update: () => { const h = ctx.env.hour; cast.inSession.value = DAY.value = h > HOURS[0] && h < HOURS[1] ? 1 : 0; ctx.chunks.live.forEach(hook); },
    /** The nearest class to absolute X: { X, y, z, kind } */
    nearest: X => { const m = Math.max(1, Math.floor((X - X_WEST) / MODULE) + 1); let best = null; for (const k of [m - 1, m, m + 1]) { const s = k > 0 && schoolOf(k); if (s && (!best || Math.abs(s.bay * BAY + s.x - X) < Math.abs(best.X - X))) best = { X: s.bay * BAY + s.x, y: s.y, z: s.z, kind: s.kind }; } return best; },
    buildBay: (i, lod) => { const s = lod < 2 && schoolInBay(i); return s ? build(s, lod) : null; },
  };
}
