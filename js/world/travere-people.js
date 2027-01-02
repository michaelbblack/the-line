// Staff and shoppers in Travère. They come in from the street, look at tables and shelves, sit, go up to the salon,
// stop at the counter and leave again; how many there are follows the boulevard outside (demand.js) and the opening
// hours. Figures and walk are those of the crowd (people-rig.js), lit by the shop's own stored light.
// Everything is in the room's metres: bay-local x and z, y from the deck. An angle is that of the direction a figure
// faces: 0 looks to +x, a quarter turn to +z (the street).
import * as THREE from 'three';
import { WEAR_VP, WEAR_V, WEAR_FP } from '../systems/wardrobe.js';
import { CLIP, WALK_FRAMES, IDLE_FRAMES } from '../systems/people-rig.js';
import { foot } from '../systems/demand.js';
import { rng } from '../core/rng.js';
import { X0, X1, Z0, G, STAIR, DOOR, RING } from './travere-room.js';
import { BAKE_RANGE } from './interior-kit.js';

export const OPENS = 10, SHUTS = 22;
const STAFF_IN = 9.6, STAFF_OUT = 22.3, H = Math.PI / 2, CELL = .25, BODY = .3, STEP = .04;
const TIERS = { low: { most: 7, near: 1, mid: 4 }, medium: { most: 14, near: 3, mid: 9 }, high: { most: 18, near: 5, mid: 14 } };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
export const isOpen = h => h >= OPENS && h < SHUTS;

// where one can stand or sit: [x, z, facing, floor (0 hall, 1 gallery), kind]
const SPOTS = [];
for (const x of [22.6, 27.2, 39.6]) { SPOTS.push([x - (x > 39 ? -.1 : .5), -46.72, -H, 0, 'look'], [x + .7, -46.72, -H, 0, 'look'], [x + .1, -51.9, H, 0, 'look'], [x - .6, -49.3, -H - .2, 0, 'look']); }
for (const x of [29.6, 32, 36.7, 41.4, 53.1, 55.4]) SPOTS.push([x, -64.75, -H, 0, 'look']);
SPOTS.push([45.4, -47.7, H, 0, 'look'], [58.2, -48.3, 1.35, 0, 'look'], [34.1, -48.7, H, 0, 'look'], [50.1, -55.2, -.8, 0, 'look'], [46.3, -59.45, -H, 0, 'pay'], [48.3, -59.45, -H, 0, 'pay']);
for (const x of [29.6, 34.3, 39.1, 53.1, 57.6]) SPOTS.push([x, -64.75, -H, 1, 'look']);
SPOTS.push([37.6, -58.9, -H, 1, 'look'], [39.3, -58.9, -H, 1, 'look'], [31.2, -60.3, H, 1, 'look'], [45.2, -59.4, H, 1, 'look'], [47, -56.15, H, 1, 'look'], [25.3, -59.2, 1.6, 1, 'look'], [52.2, -56.15, 1.9, 1, 'look']);
for (let k = 0; k < 7; k++) { const a = k * .9 + .3; SPOTS.push([RING.x + Math.cos(a) * 2.3, RING.z + Math.sin(a) * 2.3, a + Math.PI, 0, 'look']); }
SPOTS.push([33.2, -47.95, H, 0, 'look'], [36.2, -47.95, H + .2, 0, 'look']);      // the back of the window
// seats: where the hips go, and where one stands up to
const SEATS = [[57.2, -61.35, H - .35, 0], [59.6, -61.35, H + .35, 0], [53.95, -61.2, H, 1], [55.85, -61.2, H, 1], [50.75, -60.9, 0, 1], [50.75, -59.4, 0, 1]];
for (const [x, z, a, f] of SEATS) SPOTS.push([x + Math.cos(a) * .85, z + Math.sin(a) * .85, a, f, 'sit', x, z]);
const POSTS = [[46.5, -61.85, H, 0], [48.9, -61.85, H, 0], [48.1, -46.6, .5, 0], [42.2, -47.4, -.9, 0], [49, -57.6, .9, 1]];      // staff; the third stands by the door
const FLOORS = [0, G.y];

/** Ways round the furniture: a grid for each floor, searched once for every pair of places. */
function createWays(solid) {
  const nx = Math.ceil((X1 - X0) / CELL), nz = Math.ceil((-44.3 - Z0) / CELL), grids = FLOORS.map((y, f) => { const g = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + (i + .5) * CELL, z = Z0 + (j + .5) * CELL; g[j * nx + i] = f && z > G.z - .25 || solid(x, y, z, BODY) ? 1 : solid(x, y, z, .55) ? 2 : 0; } return g; }), cache = new Map();
  const free = (f, x, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i >= 0 && j >= 0 && i < nx && j < nz && grids[f][j * nx + i] !== 1; };
  const clear = (f, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1); for (let i = 1; i < n; i++) if (!free(f, lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n))) return false; return true; };
  const nearest = (f, x, z) => { let b = -1, bd = 9; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (grids[f][j * nx + i] !== 1) { const d = Math.hypot(X0 + (i + .5) * CELL - x, Z0 + (j + .5) * CELL - z); if (d < bd) { bd = d; b = j * nx + i; } } return b; };
  function search(f, a, b) {
    const s = nearest(f, ...a), e = nearest(f, ...b), g = grids[f], cost = new Float32Array(nx * nz).fill(1e9), from = new Int32Array(nx * nz).fill(-1), ex = e % nx, ez = Math.floor(e / nx), open = Array.from({ length: 1200 }, () => []); cost[s] = 0; open[0].push(s);
    for (let q = 0; q < open.length; q++) for (let m = 0; m < open[q].length; m++) { const c = open[q][m]; if (c === e) { q = open.length; break; } const ci = c % nx, cj = Math.floor(c / nx);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = ci + di, j = cj + dj; if (!di && !dj || i < 0 || j < 0 || i >= nx || j >= nz) continue; const k = j * nx + i; if (g[k] === 1 || di && dj && (g[cj * nx + i] === 1 || g[j * nx + ci] === 1)) continue; const v = cost[c] + (di && dj ? 1.414 : 1) * (g[k] === 2 ? 1.6 : 1); if (v < cost[k] - 1e-4) { cost[k] = v; from[k] = c; const h = v + Math.hypot(i - ex, j - ez); open[Math.min(open.length - 1, Math.floor(h * 2))].push(k); } } }
    if (from[e] < 0 && e !== s) return null; const cells = []; for (let k = e; k >= 0; k = from[k]) cells.push([X0 + (k % nx + .5) * CELL, Z0 + (Math.floor(k / nx) + .5) * CELL]); cells.reverse();
    const out = [a]; let i = 0; while (i < cells.length - 1) { let j = Math.min(cells.length - 1, i + 60); while (j > i + 1 && !clear(f, i ? cells[i] : a, cells[j])) j--; i = j; out.push(cells[j]); } out[out.length > 1 ? out.length - 1 : 0] = b; return out.length > 1 ? out : [a, b];
  }
  const level = (f, a, b) => { const k = [f, ...a, ...b].map(v => v.toFixed(2)).join(); if (!cache.has(k)) cache.set(k, search(f, a, b)); return cache.get(k); };
  const zs = (STAIR.z0 + STAIR.z1) / 2, low = [STAIR.x0 + .55, zs], high = [STAIR.land + 1, zs], top = [STAIR.land + 1, G.z - .6];
  /** Points [x, y, z] from a to b; each is [x, z, floor]. null if there is no way. */
  return { free, way(a, b) {
    const side = a[2] === b[2] ? 0 : .3, up = (p, f) => p.map(([x, z]) => [x, FLOORS[f], z]); if (!side) { const p = level(a[2], [a[0], a[1]], [b[0], b[1]]); return p && up(p, a[2]); }
    const o = b[2] ? side : -side, L = [low[0], zs + o], stair = [[STAIR.x0, 0, zs + o], [STAIR.x1, G.y, zs + o], [high[0], G.y, zs + o], [top[0] + o, G.y, top[1]]], T = [top[0] + o, top[1]];
    if (b[2]) { const p = level(0, [a[0], a[1]], L), q = level(1, T, [b[0], b[1]]); return p && q && [...up(p, 0), ...stair, ...up(q, 1).slice(1)]; }
    const p = level(1, [a[0], a[1]], T), q = level(0, L, [b[0], b[1]]); return p && q && [...up(p, 1), ...stair.reverse().slice(1), ...up(q, 0)];
  } };
}

const VS = /* glsl */`attribute vec4 aBone, aWeight, iAnim; attribute float aCloth; attribute vec3 iLit; ${WEAR_VP} uniform highp sampler2D tBones; varying vec3 vN, vC, vL; varying vec2 vUv; varying float vFade, vH; vec4 r0, r1, r2;
void take(float b, float w, float row){ if (w <= 0.) return; ivec2 p = ivec2(int(b) * 3, int(row)); r0 += w * texelFetch(tBones, p, 0); r1 += w * texelFetch(tBones, p + ivec2(1, 0), 0); r2 += w * texelFetch(tBones, p + ivec2(2, 0), 0); }
void main(){ r0 = r1 = r2 = vec4(0.); for (int i = 0; i < 4; i++) { take(aBone[i], aWeight[i] * (1. - iAnim.z), iAnim.x); take(aBone[i], aWeight[i] * iAnim.z, iAnim.y); }
  vec4 q = vec4(position, 1.), p = vec4(dot(r0, q), dot(r1, q), dot(r2, q), 1.); vH = p.y; vN = mat3(instanceMatrix) * vec3(dot(r0.xyz, normal), dot(r1.xyz, normal), dot(r2.xyz, normal)); vC = vec3(1.); ${WEAR_V} vUv = uv; vFade = iAnim.w; vL = iLit; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * p; }`;
const FS = /* glsl */`uniform sampler2D tA; ${WEAR_FP} varying vec3 vN, vC, vL; varying vec2 vUv; varying float vFade, vH;
void main(){ vec4 t = texture2D(tA, vUv); t.rgb = lnWear(t.rgb, vUv); if (t.a < .4) discard; if (vFade < .999 && vFade <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 a = t.rgb;
  float k = .40 + .34 * max(n.y, 0.) + .13 * n.z * n.z + .10 * n.x - .12 * max(-n.y, 0.); gl_FragColor = vec4(a * vL * k * (.72 + .28 * smoothstep(0., .9, vH)) * 1.25, 1.); }`;

export function createShopPeople(ctx, solid) {
  const T = TIERS[ctx.q.name] || TIERS.medium, group = new THREE.Group(), r = rng(4117, 3), all = [], taken = new Set(); let ways = null, chars = null, sets = null, blobs = null, lastHour = null, wait = 0, now = 0, light = null;

  /* ---------- what the floor receives, kept as a coarse map for lighting the figures ---------- */
  function setLight(P, N, day, lamp) {
    const nx = Math.ceil(X1 - X0), nz = Math.ceil(-43.9 - Z0); light = { nx, nz, v: new Float32Array(nx * nz * 2 * 6) }; const n = new Uint16Array(nx * nz * 2), un = b => (b / 255) ** 2 * BAKE_RANGE;
    for (let i = 0; i < P.length / 3; i++) { const y = P[i * 3 + 1], f = Math.abs(y - .012) < .004 ? 0 : Math.abs(y - G.y) < .002 ? 1 : -1; if (f < 0 || N[i * 3 + 1] < .9) continue; const c = Math.min(nx - 1, Math.max(0, Math.floor(P[i * 3] - X0))) + nx * (Math.min(nz - 1, Math.max(0, Math.floor(P[i * 3 + 2] - Z0))) + nz * f); n[c]++; for (let k = 0; k < 3; k++) { light.v[c * 6 + k] += un(day[i * 3 + k]); light.v[c * 6 + 3 + k] += un(lamp[i * 3 + k]); } }
    for (let c = 0; c < n.length; c++) if (n[c]) for (let k = 0; k < 6; k++) light.v[c * 6 + k] /= n[c];
  }
  const lit = new Float32Array(3), street = new Float32Array(3);
  function lightAt(x, y, z, lamps) {
    if (!light) return lit.fill(.5); const { nx, nz, v } = light, f = y > G.y / 2 ? 1 : 0, u = clamp(x - X0 - .5, 0, nx - 1.001), w = clamp(z - Z0 - .5, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j; lit.fill(0); let sum = 0;
    for (const [p, q, k] of [[i, j, (1 - a) * (1 - b)], [i + 1, j, a * (1 - b)], [i, j + 1, (1 - a) * b], [i + 1, j + 1, a * b]]) { const c = (p + nx * (q + nz * f)) * 6; if (v[c + 4] <= 0) continue; sum += k; for (let m = 0; m < 3; m++) lit[m] += k * (v[c + m] * street[m] + v[c + 3 + m] * lamps); }
    const out = clamp((z + 45.2) / 1.6, 0, 1); for (let m = 0; m < 3; m++) lit[m] = lerp(sum > .01 ? lit[m] / sum : .4 * lamps, street[m] * 1.1, out) * .8 + .1 * lamps; return lit;
  }

  function prepare() {
    const P = ctx.systems.people; chars = P?.chars; if (!chars) return false; ways = createWays(solid);
    sets = chars.map(c => { const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, uniforms: { tA: { value: c.map }, tBones: { value: P.bones }, ...c.wearing } });
      return [c.near, c.mid, c.low].map(src => { const cap = 12, g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv', 'aBone', 'aWeight', 'aCloth', 'aFab']) g.setAttribute(n, src.attributes[n]); g.setIndex(src.index); for (const [n, s] of [['iAnim', 4], ['iFit', 1], ['iLit', 3]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
        const o = new THREE.InstancedMesh(g, m, cap); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.raycast = () => {}; o.count = 0; o.visible = false; group.add(o); return o; }); });
    const q = new THREE.PlaneGeometry(1, 1).rotateX(-H); blobs = new THREE.InstancedMesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 vQ; void main(){ vQ = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vQ; void main(){ float d = dot(vQ, vQ); gl_FragColor = vec4(.05, .035, .025, .62 * exp(-d * 3.2) * (1. - smoothstep(.7, 1., d))); }' }), 40); blobs.frustumCulled = false; blobs.renderOrder = 1; blobs.count = 0; group.add(blobs); return true;
  }

  /* ---------- people ---------- */
  const outside = () => [DOOR.x + r.range(-.8, .8), -40.9], share = () => { let s = 0; for (const c of chars) s += c.share; let u = r() * s; for (let i = 0; i < chars.length; i++) if ((u -= chars[i].share) <= 0) return i; return 0; };
  const spot = (kinds, f = null) => { const l = SPOTS.filter(s => !taken.has(s) && kinds.includes(s[4]) && (f === null || s[3] === f)); return l.length ? r.pick(l) : null; };
  function body(staff) { const c = share(), k = chars[c]; return { c, tint: r.pick(staff ? k.wear.house : r() < .55 ? k.wear.quiet : k.tints), k: r.range(.96, 1.04), ph: r.range(0, 20), staff, x: 0, y: 0, z: 0, a: 0, w: 0, far: 0, fade: 0, v: 0, ox: 0, oz: 0, path: null, seg: 0, u: 0, rest: 0, sit: 0, at: null, left: 0, stuck: 0, pace: k.stride / 1.1667 * r.range(.9, 1.08) }; }
  function put(p, s) { p.at = s; p.x = s[0]; p.z = s[1]; p.y = FLOORS[s[3]]; p.a = s[2]; p.path = null; p.rest = r.range(3, 22); p.sit = s[4] === 'sit' ? 1 : 0; }
  function walk(p, to, s, then = null) { const f = p.y > G.y / 2 ? 1 : 0, w = p.z > -44.6 ? null : ways.way([p.x, p.z, f], to); p.path = p.z > -44.6 ? (() => { const a = [lerp(p.x, DOOR.x, .4), -45.3], q = ways.way([...a, 0], to); return q && [[p.x, 0, p.z], ...q]; })() : w; if (!p.path) { p.rest = 4; return false; } if (then) p.path = [...p.path, then]; if (p.at) taken.delete(p.at); p.at = s; if (s) taken.add(s); p.seg = 0; p.u = 0; return true; }
  function shopper(inside) {
    const p = body(false); p.left = r.int(2, 6); if (inside) { const s = spot(['look', 'look', 'sit', 'pay']); if (!s) return; taken.add(s); put(p, s); p.fade = 1; p.left = r.int(1, 5); } else { const o = outside(); p.x = o[0]; p.z = o[1]; p.a = -H; const s = spot(['look'], 0); if (!s || !walk(p, [s[0], s[1], s[3]], s)) return; }
    all.push(p);
  }
  function leave(p) { const x = DOOR.x + r.range(-.8, .8); p.going = true; if (!walk(p, [x, -45.2, 0], null, [x + r.range(-.5, .5), 0, -40.9])) p.going = false; }
  function next(p, open) {
    if (p.staff) { if (p.post && r.chance(.5) && open) { p.rest = r.range(6, 20); return; } const roam = p.n > 2 && r.chance(.45) && open ? spot(['look'], p.post[3]) : null, s = roam || p.post; if (p.at === s) { p.rest = r.range(8, 25); return; } walk(p, [s[0], s[1], s[3]], s); return; }
    if (!open || p.left-- <= 0) { if (p.y < 1 && open && !p.paid && r.chance(.55)) { const s = spot(['pay']); if (s) { p.paid = true; walk(p, [s[0], s[1], 0], s); return; } } leave(p); return; }
    const f = p.y > 1 ? 1 : 0, s = spot(r.chance(.18) ? ['sit'] : ['look'], r.chance(.75) ? f : 1 - f); if (s) walk(p, [s[0], s[1], s[3]], s); else p.rest = 5;
  }
  function populate(h) {
    all.length = 0; taken.clear(); const staff = h >= STAFF_IN && h < STAFF_OUT; if (staff) POSTS.forEach((s, n) => { const p = body(true); p.post = [...s, 'post']; p.n = n; p.fade = 1; put(p, p.post); p.rest = r.range(5, 30); all.push(p); });
    if (isOpen(h)) for (let i = target(h); i > 0; i--) shopper(true);
  }
  const target = h => Math.round(T.most * clamp(foot(h) * 1.05 - .05, .15, 1) * (h > SHUTS - .75 ? .5 : 1));

  function step(p, dt, vx, vy, vz, open) {
    p.fade = Math.min(1, p.fade + dt * 2); if (!p.path) {
      p.v = 0; p.w = Math.max(0, p.w - dt * 4); const s = p.at, dv = Math.hypot(vx - p.x, vz - p.z), face = p.staff && dv < 3.6 && Math.abs(vy - p.y) < 1 ? Math.atan2(vz - p.z, vx - p.x) : s ? s[2] + .12 * Math.sin(now * .23 + p.ph) : p.a; p.a = turn(p.a, face, 1 - Math.exp(-dt * 4)); p.sit = clamp(p.sit + (s?.[4] === 'sit' && p.w <= 0 ? dt : -dt) * 1.6, 0, 1);
      p.rest -= dt; if (p.rest <= 0) next(p, open); return; }
    if (p.sit > 0) { p.sit = Math.max(0, p.sit - dt * 1.6); return; }
    const A = p.path[p.seg], B = p.path[p.seg + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1e-3, dx = (B[0] - A[0]) / L, dz = (B[2] - A[2]) / L;
    // slow down behind others, and for the visitor; after a while one squeezes past
    let gap = 9; for (const o of all) if (o !== p && Math.abs(o.y - p.y) < .9) { const ex = o.x + o.ox - p.x - p.ox, ez = o.z + o.oz - p.z - p.oz, f = ex * dx + ez * dz, side = Math.abs(ex * dz - ez * dx); if (f > 0 && side < .42) gap = Math.min(gap, f - .45 + (o.path ? .2 : 0)); }
    const ex = vx - p.x, ez = vz - p.z; if (Math.abs(vy - p.y) < 1) { const f = ex * dx + ez * dz; if (f > 0 && Math.abs(ex * dz - ez * dx) < .5) gap = Math.min(gap, f - .7); } p.stuck = gap < .25 ? p.stuck + dt : Math.max(0, p.stuck - dt * .5); const want = p.pace * (B[1] !== A[1] ? .78 : 1) * (p.stuck > 1.6 ? .8 : clamp(gap / .9, 0, 1)); p.v += (want - p.v) * (1 - Math.exp(-dt * 5)); if (p.v < .03) p.v = 0;
    const end = p.seg === p.path.length - 2 ? clamp((L - p.u) / .5, .25, 1) : 1, go = p.v * end * dt; p.u += go; p.far += go; p.w = clamp(p.v * end / .55, 0, 1); if (p.v > .1) p.a = turn(p.a, Math.atan2(dz, dx), 1 - Math.exp(-dt * 7));
    const t = Math.min(1, p.u / L); p.x = lerp(A[0], B[0], t); p.y = lerp(A[1], B[1], t); p.z = lerp(A[2], B[2], t); if (p.going && p.z > -41.9) p.fade = Math.max(0, p.fade - dt * 4);
    if (p.u >= L) { p.u -= L; if (++p.seg >= p.path.length - 1) { p.path = null; p.u = 0; if (p.going) { p.gone = true; return; } p.rest = p.at?.[4] === 'sit' ? r.range(20, 60) : p.at?.[4] === 'pay' ? r.range(12, 30) : r.range(5, 20); } }
  }
  /** People keep a little apart from one another and from the visitor, where there is room to step aside. */
  function apart(dt, vx, vy, vz) { for (const p of all) { if (p.sit > 0) { p.ox = p.oz = 0; continue; } let fx = 0, fz = 0; const push = (x, z, R) => { const ex = p.x + p.ox - x, ez = p.z + p.oz - z, d = Math.hypot(ex, ez); if (d < R) { const k = (R - d) / (d || 1); fx += d > .02 ? ex * k : k; fz += ez * k; } }; for (const o of all) if (o !== p && Math.abs(o.y - p.y) < .9) { push(o.x + o.ox, o.z + o.oz, .6); if (p.path && o.path) { const c = Math.cos(p.a), s = Math.sin(p.a), ex = o.x + o.ox - p.x - p.ox, ez = o.z + o.oz - p.z - p.oz, f = ex * c + ez * s, q = ez * c - ex * s, meet = c * Math.cos(o.a) + s * Math.sin(o.a); if (f > 0 && f < 2.2 && Math.abs(q) < .75 && (meet < -.3 || (p.stuck > .6 && meet > .3))) { const e = meet < 0 ? -1 : q > .02 ? -1 : q < -.02 ? 1 : p.ph % 2 < 1 ? 1 : -1; fx -= s * .24 * e; fz += c * .24 * e; } } } if (Math.abs(vy - p.y) < 1) push(vx, vz, .85);
    const k = 1 - Math.exp(-dt * 6), nx = clamp(p.ox + (fx - p.ox * .35) * k, -.7, .7), nz = clamp(p.oz + (fz - p.oz * .35) * k, -.7, .7), onStair = p.y > .05 && p.y < G.y - .05; if (onStair) { p.ox *= 1 - k; p.oz = clamp(p.z + nz, STAIR.z0 + .34, STAIR.z1 - .34) - p.z; } else if (p.z > -44.3) { p.ox *= 1 - k; p.oz *= 1 - k; } else if (ways.free(p.y > 1 ? 1 : 0, p.x + nx, p.z + nz)) { p.ox = nx; p.oz = nz; } else { p.ox *= 1 - k; p.oz *= 1 - k; } } }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), C = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function draw(vx, vy, vz, lamps) {
    for (const s of sets) for (const o of s) o.count = 0; let b = 0, k = 0; for (const p of all) p.d = Math.hypot(p.x - vx, p.y - vy, p.z - vz); all.sort((a, b) => a.d - b.d);
    for (const p of all) { if (p.fade <= .01) continue; const c = chars[p.c], s = p.at; let l = k < T.near && p.d < 7 ? 0 : k < T.near + T.mid && p.d < 18 ? 1 : 2; k++; const o = sets[p.c][l], i = o.count; if (i >= 12) continue; o.count++;
      const e = s?.[4] === 'sit' ? p.sit * p.sit * (3 - 2 * p.sit) : 0, x = lerp(p.x, s?.[5] ?? p.x, e) + p.ox, z = lerp(p.z, s?.[6] ?? p.z, e) + p.oz;
      M.compose(V.set(x, p.y - lerp(c.foot, c.seat, e) * p.k, z), Q.setFromAxisAngle(UP, H - p.a), C.setScalar(p.k)); M.toArray(o.instanceMatrix.array, i * 16); const g = o.geometry.attributes, wf = ((p.far / c.stride + p.ph) % 1 + 1) % 1 * WALK_FRAMES, id = ((now + p.ph) / c.idle % 1) * IDLE_FRAMES, seated = e > 0;
      // between two frames of one movement, or from one movement to the other
      const W = k => c.row + CLIP.walk + (Math.floor(wf) + k) % WALK_FRAMES, I = k => c.row + CLIP.idle + (Math.floor(id) + k) % IDLE_FRAMES;
      if (seated) g.iAnim.setXYZW(i, c.row + CLIP.sit, I(0), 1 - e, p.fade); else if (p.w > .99) g.iAnim.setXYZW(i, W(0), W(1), wf % 1, p.fade); else if (p.w < .01) g.iAnim.setXYZW(i, I(0), I(1), id % 1, p.fade); else g.iAnim.setXYZW(i, W(0), I(0), 1 - p.w, p.fade); g.iFit.array[i] = p.tint.id; g.iLit.array.set(lightAt(x, p.y, z, lamps), i * 3);
      if (b < 40 && (p.y < .01 || p.y > G.y - .01)) { M.makeScale(.95, 1, .95).setPosition(x, p.y + .022, z); M.toArray(blobs.instanceMatrix.array, b++ * 16); } }
    for (const s of sets) for (const o of s) { o.visible = o.count > 0; if (o.visible) { o.instanceMatrix.needsUpdate = true; for (const n of ['iAnim', 'iFit', 'iLit']) o.geometry.attributes[n].needsUpdate = true; } } blobs.count = b; blobs.visible = b > 0; blobs.instanceMatrix.needsUpdate = true;
  }

  /** vx, vy, vz: the visitor's feet. lamps: how far the lamps are up. outdoors: radiance of the street. */
  function update(dt, hour, vx, vy, vz, lamps, outdoors) {
    if (!sets && !prepare()) return; street.set(outdoors); now += dt; const jump = lastHour === null || Math.abs(hour - lastHour) > .15 && Math.abs(hour - lastHour) < 23.8; lastHour = hour; if (jump) populate(hour);
    const open = isOpen(hour), staff = hour >= STAFF_IN && hour < STAFF_OUT; // every frame moves everybody by its own length (in parts if it was a long one): steps of a fixed length would show as a stutter
    for (let left = Math.min(.25, dt); left > 1e-4;) { const q = Math.min(left, STEP); left -= q; for (const p of all) step(p, q, vx, vy, vz, open); apart(q, vx, vy, vz); }
    for (let i = all.length - 1; i >= 0; i--) if (all[i].gone) { if (all[i].at) taken.delete(all[i].at); all.splice(i, 1); }
    if (!staff) { for (const p of all) if (p.staff && !p.going && !p.path) leave(p); } else if (!all.some(p => p.staff)) POSTS.forEach((s, n) => { const p = body(true); p.post = [...s, 'post']; p.n = n; const o = outside(); p.x = o[0]; p.z = o[1] + n * .01; p.a = -H; p.fade = -n; walk(p, [s[0], s[1], s[3]], p.post); all.push(p); });
    wait -= dt; if (wait <= 0) { wait = r.range(4, 11); if (open && all.filter(p => !p.staff && !p.going).length < target(hour)) shopper(false); }
    draw(vx, vy, vz, lamps);
  }
  return { group, update, setLight, get people() { return all; }, get shoppers() { return all.filter(p => !p.staff).length; }, atDoor: () => all.some(p => p.path && p.y < 1 && Math.abs(p.x - DOOR.x) < 2.6 && Math.abs(p.z - DOOR.z) < 2.3),
    /** For tests: every pair of places without a way between them, and every way that meets something solid. */
    check() { if (!ways) return null; const bad = [], L = [...SPOTS, ...POSTS, [DOOR.x - .8, -45.2, 0, 0], [DOOR.x + .8, -45.2, 0, 0]]; for (const a of L) for (const b of L) if (a !== b) { const w = ways.way([a[0], a[1], a[3]], [b[0], b[1], b[3]]); if (!w) { bad.push(['none', a.slice(0, 4), b.slice(0, 4)]); continue; } for (let i = 1; i < w.length; i++) if (w[i][1] === w[i - 1][1]) for (let t = 0; t <= 1; t += .1) { const x = lerp(w[i - 1][0], w[i][0], t), z = lerp(w[i - 1][2], w[i][2], t); if (z < -53 && z > -55.6 && x < 43 && x > 29) continue; if (solid(x, w[i][1], z, .2)) { bad.push(['hit', +x.toFixed(2), w[i][1], +z.toFixed(2)]); break; } } } return bad; } };
}
