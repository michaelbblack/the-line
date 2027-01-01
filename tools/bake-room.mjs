// Works out the light of an indoor room and writes it to assets/rooms/. Run it after any change to the room:
//   node tools/bake-room.mjs [travere|home]            (about a minute or two on four cores)
//   node tools/bake-room.mjs [travere|home] --check    (does the stored light still fit the geometry?)
//
// For every vertex: direct light of the street openings and of each lamp, with shadows, then two rounds of light
// gathered from the surfaces around it. File: "ROOM", vertex count, index count (uint32), then per vertex three bytes
// of street light and three of lamp light, each sqrt(value / BAKE_RANGE).
import './three-in-node.mjs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';

const ROOM = (isMainThread ? process.argv[2] : '') === 'home' ? 'home' : 'travere', OUT = new URL(`../assets/rooms/${ROOM}.bin`, import.meta.url), GATHER = 320, ROUNDS = 2;

/* ---------- rays against a tree of boxes ---------- */
function makeTree(P, I) {
  const n = I.length / 3, order = new Uint32Array(n).map((_, i) => i), cen = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3);
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const a = P[I[t * 3] * 3 + k], b = P[I[t * 3 + 1] * 3 + k], c = P[I[t * 3 + 2] * 3 + k]; lo[t * 3 + k] = Math.min(a, b, c); hi[t * 3 + k] = Math.max(a, b, c); cen[t * 3 + k] = (a + b + c) / 3; }
  const box = [], info = []; const area = b => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; return x * y + y * z + z * x; };
  const grow = (b, t) => { for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], lo[t * 3 + k]); b[k + 3] = Math.max(b[k + 3], hi[t * 3 + k]); } }, none = () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  const build = (s, e) => {
    const id = info.length / 2, b = none(), cb = none(); info.push(0, 0); for (let i = s; i < e; i++) { const t = order[i]; grow(b, t); for (let k = 0; k < 3; k++) { cb[k] = Math.min(cb[k], cen[t * 3 + k]); cb[k + 3] = Math.max(cb[k + 3], cen[t * 3 + k]); } } box.push(...b);
    let best = 1e18, ax = -1, cut = 0; if (e - s > 4) for (let k = 0; k < 3; k++) { const w = cb[k + 3] - cb[k]; if (w < 1e-6) continue; const B = Array.from({ length: 12 }, () => [0, none()]); for (let i = s; i < e; i++) { const q = B[Math.min(11, Math.floor((cen[order[i] * 3 + k] - cb[k]) / w * 12))]; q[0]++; grow(q[1], order[i]); }
      const join = (x, y) => [0, 1, 2].map(j => Math.min(x[j], y[j])).concat([3, 4, 5].map(j => Math.max(x[j], y[j]))), R = Array(12); let nb = none(), c = 0; for (let j = 11; j > 0; j--) { nb = join(nb, B[j][1]); c += B[j][0]; R[j] = c ? c * area(nb) : 0; } nb = none(); c = 0; for (let j = 0; j < 11; j++) { nb = join(nb, B[j][1]); c += B[j][0]; if (!c || c === e - s) continue; const v = c * area(nb) + R[j + 1]; if (v < best) { best = v; ax = k; cut = cb[k] + w * (j + 1) / 12; } } }
    if (ax < 0) { info[id * 2] = s; info[id * 2 + 1] = e - s; return id; }
    let i = s, j = e - 1; while (i <= j) { if (Math.min(11, Math.floor((cen[order[i] * 3 + ax] - cb[ax]) / (cb[ax + 3] - cb[ax]) * 12)) < Math.round((cut - cb[ax]) / (cb[ax + 3] - cb[ax]) * 12)) i++; else { const q = order[i]; order[i] = order[j]; order[j] = q; j--; } }
    if (i === s || i === e) i = s + e >> 1; build(s, i); info[id * 2] = build(i, e); info[id * 2 + 1] = 0; return id; };
  build(0, n);
  const T = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const t = order[i]; for (let k = 0; k < 3; k++) { const a = P[I[t * 3] * 3 + k]; T[i * 9 + k] = a; T[i * 9 + 3 + k] = P[I[t * 3 + 1] * 3 + k] - a; T[i * 9 + 6 + k] = P[I[t * 3 + 2] * 3 + k] - a; } }
  return { box: new Float32Array(box), info: new Uint32Array(info), order, T };
}
const stack = new Uint32Array(96), HIT = { t: 0, i: -1, u: 0, v: 0 };
/** Nearest hit before tMax (any: the first one found will do). */
function cast({ box, info, T }, ox, oy, oz, dx, dy, dz, tMax, any) {
  const ix = 1 / (Math.abs(dx) < 1e-9 ? 1e-9 : dx), iy = 1 / (Math.abs(dy) < 1e-9 ? 1e-9 : dy), iz = 1 / (Math.abs(dz) < 1e-9 ? 1e-9 : dz); let sp = 0, best = tMax; stack[sp++] = 0; HIT.i = -1;
  while (sp) {
    const id = stack[--sp], b = id * 6; let a = (box[b] - ox) * ix, c = (box[b + 3] - ox) * ix, lo = a < c ? a : c, hi = a < c ? c : a; a = (box[b + 1] - oy) * iy; c = (box[b + 4] - oy) * iy; if (a > c) { const q = a; a = c; c = q; } if (a > lo) lo = a; if (c < hi) hi = c; a = (box[b + 2] - oz) * iz; c = (box[b + 5] - oz) * iz; if (a > c) { const q = a; a = c; c = q; } if (a > lo) lo = a; if (c < hi) hi = c;
    if (hi < lo || hi < 0 || lo > best) continue; const n = info[id * 2 + 1]; if (!n) { stack[sp++] = info[id * 2]; stack[sp++] = id + 1; continue; }
    for (let i = info[id * 2], e = i + n; i < e; i++) { const t = i * 9, e1x = T[t + 3], e1y = T[t + 4], e1z = T[t + 5], e2x = T[t + 6], e2y = T[t + 7], e2z = T[t + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-12 && det < 1e-12) continue;
      const f = 1 / det, sx = ox - T[t], sy = oy - T[t + 1], sz = oz - T[t + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue; const d = (e2x * qx + e2y * qy + e2z * qz) * f; if (d > 1e-4 && d < best) { best = d; HIT.t = d; HIT.i = i; HIT.u = u; HIT.v = v; if (any) return true; } }
  }
  return HIT.i >= 0;
}

if (isMainThread) {
  const { buildRoom, OPENINGS } = await import(`../js/world/${ROOM}-room.js`), { BAKE_RANGE } = await import('../js/world/interior-kit.js');
  const { S, lights } = buildRoom(), nV = S.p.length / 3, nI = S.i.length; console.log(`${nV} vertices, ${nI / 3} triangles, ${lights.length} lamps`);
  if (process.argv.includes('--check')) { const h = new DataView(readFileSync(OUT).buffer.slice(0)), b = readFileSync(OUT); void h; const ok = b.readUInt32LE(4) === nV && b.readUInt32LE(8) === nI; console.log(ok ? 'the stored light fits' : 'STALE: run node tools/bake-room.mjs'); process.exit(ok ? 0 : 1); }
  const t0 = Date.now(), sh = (A, v) => { const a = new A(new SharedArrayBuffer(v.length * A.BYTES_PER_ELEMENT)); a.set(v); return a; }, P = sh(Float32Array, S.p), N = sh(Float32Array, S.n), I = sh(Uint32Array, S.i), C = sh(Float32Array, S.c), M = sh(Float32Array, S.s);
  const tree = makeTree(P, I); for (const k in tree) tree[k] = sh(tree[k].constructor, tree[k]); console.log('tree', Date.now() - t0, 'ms');
  // rays leave from just inside the faces a vertex belongs to, so that a corner does not start in the next wall
  const O = new Float32Array(new SharedArrayBuffer(nV * 12)), w = new Float32Array(nV), sum = new Float32Array(nV * 3); for (let i = 0; i < nI; i += 3) for (let a = 0; a < 3; a++) { const v = I[i + a]; w[v] += 3; for (let b = 0; b < 3; b++) for (let k = 0; k < 3; k++) sum[v * 3 + k] += P[I[i + b] * 3 + k]; }
  for (let v = 0; v < nV; v++) { const d = [0, 1, 2].map(k => sum[v * 3 + k] / (w[v] || 1) - P[v * 3 + k]), l = Math.hypot(...d) || 1, m = Math.min(.03, l * .3) / l; for (let k = 0; k < 3; k++) O[v * 3 + k] = P[v * 3 + k] + d[k] * m + N[v * 3 + k] * .004; }
  const f6 = () => new Float32Array(new SharedArrayBuffer(nV * 24)), direct = f6(), now = f6(), next = f6(), shut = new Uint8Array(new SharedArrayBuffer(nV)), head = new Int32Array(new SharedArrayBuffer(4)), nT = Math.min(8, availableParallelism());
  const ws = Array.from({ length: nT }, () => new Worker(new URL(import.meta.url), { workerData: { P, N, I, C, M, O, tree, direct, now, next, shut, head, lights, openings: OPENINGS, GATHER } }));
  const run = job => { head[0] = 0; return Promise.all(ws.map(k => new Promise((ok, no) => { k.once('message', ok); k.once('error', no); k.postMessage(job); }))); };
  await run('direct'); now.set(direct); console.log('direct', Date.now() - t0, 'ms');
  for (let r = 0; r < ROUNDS; r++) { await run('gather'); for (let i = 0; i < now.length; i++) now[i] = direct[i] + next[i]; console.log('round', r + 1, Date.now() - t0, 'ms'); }
  for (const k of ws) k.terminate();
  // vertices buried in something take the light of their neighbours
  let left = shut.reduce((a, b) => a + b, 0); console.log('buried', left); for (let pass = 0; pass < 6 && left; pass++) { const add = new Float32Array(nV * 6), c = new Uint16Array(nV); for (let i = 0; i < nI; i += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const v = I[i + a], q = I[i + b]; if (shut[v] && !shut[q]) { c[v]++; for (let k = 0; k < 6; k++) add[v * 6 + k] += now[q * 6 + k]; } } for (let v = 0; v < nV; v++) if (c[v]) { for (let k = 0; k < 6; k++) now[v * 6 + k] = add[v * 6 + k] / c[v]; shut[v] = 0; left--; } }
  const b = Buffer.alloc(12 + nV * 6); b.write('ROOM', 0, 'latin1'); b.writeUInt32LE(nV, 4); b.writeUInt32LE(nI, 8); const enc = v => Math.min(255, Math.max(0, Math.round(Math.sqrt(Math.min(1, v / BAKE_RANGE)) * 255)));
  for (let v = 0; v < nV; v++) for (let k = 0; k < 3; k++) { b[12 + v * 3 + k] = enc(now[v * 6 + k]); b[12 + nV * 3 + v * 3 + k] = enc(now[v * 6 + 3 + k]); }
  writeFileSync(OUT, b); const mean = k => { let s = 0, c = 0; for (let v = 0; v < nV; v++) if (N[v * 3 + 1] > .9 && P[v * 3 + 1] < .1) { s += now[v * 6 + k]; c++; } return (s / c).toFixed(3); }; console.log('floor: street', mean(1), 'lamps', mean(4), '|', b.length, 'bytes', Date.now() - t0, 'ms');
} else {
  const { P, N, I, C, M, O, tree, direct, now, next, shut, head, lights, openings, GATHER } = workerData, nV = N.length / 3, STEP = 512;
  const dirs = []; for (let i = 0; i < GATHER; i++) { const u = (i + .5) / GATHER, a = i * 2.399963229728653, r = Math.sqrt(u); dirs.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]); }      // the same rays at every vertex: no speckle between neighbours
  const panes = []; for (const o of openings) { const nx = Math.max(2, Math.round(o.w / (o.w > 6 ? 1.6 : 1.2))), ny = Math.max(3, Math.round(o.h / 1.1)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u = o.w * ((i + .5) / nx - .5); panes.push([o.x + (o.east ? 0 : u), o.y + o.h * (j + .5) / ny, o.z + (o.east ? u : 0), o.w * o.h / nx / ny, o.east, o.k ?? 1]); } }
  const lamps = lights.flatMap(l => { const m = l.r > .07 ? 3 : 1; return Array.from({ length: m }, (_, i) => ({ ...l, e: l.e / m, p: m > 1 ? [l.p[0] + l.r * Math.cos(i * 2.1), l.p[1], l.p[2] + l.r * Math.sin(i * 2.1)] : l.p })); });
  parentPort.on('message', job => {
    for (;;) {
      const s = Atomics.add(head, 0, STEP); if (s >= nV) break;
      for (let v = s; v < Math.min(nV, s + STEP); v++) {
        const ox = O[v * 3], oy = O[v * 3 + 1], oz = O[v * 3 + 2], nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2], o = v * 6;
        if (job === 'direct') {
          let d = 0; for (const [x, y, z, A, east, k] of panes) { let dx = x - ox, dy = y - oy, dz = z - oz; const r2 = dx * dx + dy * dy + dz * dz, r = Math.sqrt(r2), c = (nx * dx + ny * dy + nz * dz) / r, e = (east ? dx : dz) / r; if (c <= 0 || e <= 0) continue; const q = A * c * e / (Math.PI * r2 + A); if (q > 1e-4 && !cast(tree, ox, oy, oz, dx / r, dy / r, dz / r, r - .02, true)) d += q * k; }
          let L = [0, 0, 0]; for (const l of lamps) { const dx = l.p[0] - ox, dy = l.p[1] - oy, dz = l.p[2] - oz, r2 = Math.max(.01, dx * dx + dy * dy + dz * dz), r = Math.sqrt(r2), c = (nx * dx + ny * dy + nz * dz) / r; if (c <= 0) continue; let e = l.e * c / r2; if (l.n) { const g = -(l.n[0] * dx + l.n[1] * dy + l.n[2] * dz) / r; if (g <= 0) continue; e *= Math.pow(g, l.k); } if (e > 2e-4 && !cast(tree, ox, oy, oz, dx / r, dy / r, dz / r, r - .05, true)) for (let k = 0; k < 3; k++) L[k] += e * l.c[k]; }
          for (let k = 0; k < 3; k++) { direct[o + k] = d; direct[o + 3 + k] = Math.min(6, L[k]); }
        } else {
          const sg = nz >= 0 ? 1 : -1, a = -1 / (sg + nz), b = nx * ny * a, t = [1 + sg * nx * nx * a, sg * b, -sg * nx], q = [b, sg + ny * ny * a, -ny], R = [0, 0, 0, 0, 0, 0]; let inside = 0;
          for (const [x, y, z] of dirs) { const dx = t[0] * x + q[0] * y + nx * z, dy = t[1] * x + q[1] * y + ny * z, dz = t[2] * x + q[2] * y + nz * z; if (!cast(tree, ox, oy, oz, dx, dy, dz, 90, false)) continue;
            const f = tree.order[HIT.i] * 3, A = I[f], B = I[f + 1], D = I[f + 2], u = HIT.u, w = HIT.v, m = 1 - u - w; if (N[A * 3] * dx + N[A * 3 + 1] * dy + N[A * 3 + 2] * dz > .15) { inside++; continue; }
            const metal = M[A * 4 + 1]; for (let k = 0; k < 6; k++) R[k] += (now[A * 6 + k] * m + now[B * 6 + k] * u + now[D * 6 + k] * w) * C[A * 3 + k % 3] * (1 - .3 * metal); }
          for (let k = 0; k < 6; k++) next[o + k] = R[k] / dirs.length; shut[v] = inside > dirs.length * .45 ? 1 : 0;
        }
      }
    }
    parentPort.postMessage(1);
  });
}
