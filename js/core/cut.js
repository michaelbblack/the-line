// Cuts a part (see chunks.js) off at a height: what lies above is left out, walls that cross it end there.
// The part must be made for the purpose, since its geometry is changed in place unless it is shared.
import * as THREE from 'three';

/** Takes out of a triangle mesh what lies in the box g (both signs of z), cutting long pieces at its two x planes. */
function bite(G, g) {
  const P = G.attributes.position, N = P.count, src = G.index, n = src ? src.count : N, at = src ? i => src.getX(i) : i => i, names = Object.keys(G.attributes), pos = names.indexOf('position'), extra = [], out = []; let count = N, hit = false;
  const inBox = i => { const y = P.getY(i), z = Math.abs(P.getZ(i)); return y > g.y0 - .5 && y < g.y1 && z > g.z0 && z < g.z1; }, read = (q, a) => q < N ? Array.from({ length: G.attributes[names[a]].itemSize }, (_, c) => G.attributes[names[a]].getComponent(q, c)) : extra[q - N][a], X = i => i < N ? P.getX(i) : extra[i - N][pos][0];
  const mid = (i, j, t) => { extra.push(names.map((_, a) => { const u = read(i, a), w = read(j, a); return u.map((v, c) => v + (w[c] - v) * t); })); return count++; };
  const clip = (poly, x, keep) => { const o = []; poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], da = (X(a) - x) * keep, db = (X(b) - x) * keep; if (da >= 0) o.push(a); if (da > 0 && db < 0 || da < 0 && db > 0) o.push(mid(a, b, da / (da - db))); }); return o; };
  for (let i = 0; i < n; i += 3) { const t = [at(i), at(i + 1), at(i + 2)], lo = Math.min(...t.map(X)), hi = Math.max(...t.map(X)); if (hi <= g.x0 || lo >= g.x1 || !t.every(inBox) || t.every(v => P.getY(v) < g.y0)) { out.push(...t); continue; } hit = true; for (const [x, k] of [[g.x0, -1], [g.x1, 1]]) { const q = clip(t, x, k); for (let j = 1; j + 1 < q.length; j++) out.push(q[0], q[j], q[j + 1]); } }
  if (!hit) return G; const H = new THREE.BufferGeometry();
  names.forEach((k, a) => { const A = G.attributes[k], s = A.itemSize, B = new THREE.BufferAttribute(new A.array.constructor(count * s), s, A.normalized); for (let i = 0; i < N; i++) for (let c = 0; c < s; c++) B.setComponent(i, c, A.getComponent(i, c)); extra.forEach((v, j) => v[a].forEach((q, c) => B.setComponent(N + j, c, q))); H.setAttribute(k, B); });
  H.setIndex(count > 65535 ? new THREE.Uint32BufferAttribute(out, 1) : new THREE.Uint16BufferAttribute(out, 1)); H.userData = { ...G.userData, shared: false }; return H;
}
export function cutPart(p, top, gap = null) {
  if (!p) return p; const meshes = [];
  for (let m of p.meshes || []) {
    if (m.y0 !== undefined && m.y0 > top - 1) continue;
    if (m.matrices) {
      const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const hi = g.boundingBox.max.y, M = m.matrices, n = m.count ?? M.length / 16, keep = [];
      for (let i = 0; i < n; i++) { const o = i * 16; if (!(gap && M[o + 12] > gap.x0 && M[o + 12] < gap.x1 && M[o + 13] > gap.y0 - .3 && M[o + 13] < gap.y1 && Math.abs(M[o + 14]) > gap.z0 && Math.abs(M[o + 14]) < gap.z1) && M[o + 13] < top - .5 && M[o + 13] + hi * Math.abs(M[o + 5]) < top + .3) keep.push(i); } if (!keep.length) continue;
      const A = new Float32Array(keep.length * 16), C = m.colors && new Float32Array(keep.length * 3); keep.forEach((i, k) => { A.set(M.subarray(i * 16, i * 16 + 16), k * 16); C && C.set(m.colors.subarray(i * 3, i * 3 + 3), k * 3); });
      const q = { ...m, matrices: A, count: keep.length }; if (C) q.colors = C; delete q.attr; delete q.cattr; delete q.sphere; delete q.top;
      // geometry that carries values per instance has to lose the same ones
      const own = Object.entries(g.attributes).filter(([, a]) => a.isInstancedBufferAttribute); if (own.length && keep.length < n) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; h.userData = { ...g.userData, shared: true }; for (const [k, a] of own) { const s = a.itemSize, b = new a.array.constructor(keep.length * s); keep.forEach((i, j) => b.set(a.array.subarray(i * s, i * s + s), j * s)); h.setAttribute(k, new THREE.InstancedBufferAttribute(b, s, a.normalized)); } q.geometry = h; }
      meshes.push(q); continue;
    }
    if (gap && !m.geometry.groups.length && m.geometry.drawRange.count === Infinity && !m.geometry.userData.split) { const g = bite(m.geometry, gap); if (g !== m.geometry) { m = { ...m, geometry: g }; delete m.top; } }
    let g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (g.boundingBox.max.y <= top + .01) { meshes.push(m); continue; } if (g.boundingBox.min.y >= top) continue;
    if (g.userData.shared) { const u = g.userData; g = g.clone(); g.userData = { ...u, shared: false }; }
    const pos = g.attributes.position, n = g.index ? g.index.count : pos.count, at = g.index ? i => g.index.getX(i) : i => i, out = [], groups = [], end = Math.min(n, g.drawRange.start + g.drawRange.count), run = (a, b) => { for (let i = a; i < b; i += 3) { const u = at(i), v = at(i + 1), w = at(i + 2); if (pos.getY(u) < top || pos.getY(v) < top || pos.getY(w) < top) out.push(u, v, w); } };
    if (g.groups.length) { for (const q of g.groups) { const s = out.length; run(q.start, Math.min(n, q.start + q.count)); groups.push({ ...q, start: s, count: out.length - s }); } g.groups = groups; } else run(g.drawRange.start, end);
    if (!out.length) continue; for (let i = 0; i < pos.count; i++) if (pos.getY(i) > top) pos.setY(i, top);
    g.setIndex(pos.count > 65535 ? new THREE.Uint32BufferAttribute(out, 1) : new THREE.Uint16BufferAttribute(out, 1)); g.setDrawRange(0, Infinity); g.computeBoundingBox(); g.computeBoundingSphere(); const q = { ...m, geometry: g }; delete q.top; meshes.push(q);
  }
  const low = a => (a || []).filter(s => (s.y ?? s.y0) < top).map(s => s.y1 !== undefined && s.y0 !== undefined && s.y1 > top ? { ...s, y1: top } : s);
  const open = a => !gap ? a : a.flatMap(s => { const z0 = Math.min(Math.abs(s.z0), Math.abs(s.z1)), z1 = Math.max(Math.abs(s.z0), Math.abs(s.z1)); if (s.y1 < gap.y0 || s.y0 > gap.y1 || z1 < gap.z0 || z0 > gap.z1 || s.x1 < gap.x0 || s.x0 > gap.x1 || z1 - z0 > 9) return [s]; return [{ ...s, x1: gap.x0 }, { ...s, x0: gap.x1 }].filter(q => q.x1 > q.x0); });
  return { ...p, meshes, walk: low(p.walk), solid: open(low(p.solid)) };
}
