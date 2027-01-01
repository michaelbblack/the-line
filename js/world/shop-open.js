// Takes the painted shop windows out of the facades where a real shop stands behind the sign, and the block of solid
// building behind them out of the walker's way. As in luxury-clear.js a bay's copy of the facade shares every vertex
// with the original and only has a shorter index; here all the openings of a bay are made in one pass.
import * as THREE from 'three';

/** boxesOf(i): [{ x0, x1, y0, y1, z0, z1, back }] in bay-local metres, or null. back: how far the room goes, |z|. */
export function createOpenings(ctx, boxesOf) {
  const cut = new Map(), done = new WeakSet(), stats = { meshes: 0, triangles: 0, solids: 0 };
  function thin(g, i, boxes) {
    const key = g.uuid + '|' + i; let out = cut.get(key); if (out) return out; out = g; const pos = g.attributes.position, idx = g.index;
    if (pos && idx && !g.groups.length && g.drawRange.start === 0 && g.drawRange.count === Infinity && !g.userData.split) {
      if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, list = boxes.filter(q => b.max.y > q.y0 && b.min.y < q.y1 && b.max.z > q.z0 && b.min.z < q.z1);
      if (list.length) {
        const il = pos.isInterleavedBufferAttribute, arr = il ? pos.data.array : pos.array, st = il ? pos.data.stride : 3, off = il ? pos.offset : 0, src = idx.array, n = idx.count, keep = new src.constructor(n); let k = 0;
        const ya = Math.min(...list.map(q => q.y0)), yb = Math.max(...list.map(q => q.y1)), within = (o, q) => arr[o] >= q.x0 && arr[o] <= q.x1 && arr[o + 1] >= q.y0 && arr[o + 1] <= q.y1 && arr[o + 2] >= q.z0 && arr[o + 2] <= q.z1;
        for (let t = 0; t < n; t += 3) { const a = src[t] * st + off, y = arr[a + 1]; let gone = false; if (y >= ya && y <= yb) for (const q of list) if (within(a, q)) { gone = within(src[t + 1] * st + off, q) && within(src[t + 2] * st + off, q); if (gone) break; } if (!gone) { keep[k] = src[t]; keep[k + 1] = src[t + 1]; keep[k + 2] = src[t + 2]; k += 3; } }
        if (k < n) {
          out = new THREE.BufferGeometry(); for (const name in g.attributes) out.setAttribute(name, g.attributes[name]); out.setIndex(new THREE.BufferAttribute(keep.slice(0, k), 1)); out.boundingBox = g.boundingBox; out.boundingSphere = g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere); out.userData = { ...g.userData, shared: true }; stats.triangles += (n - k) / 3; stats.meshes++;
          const gone = () => { g.removeEventListener('dispose', gone); cut.delete(key); out.dispose(); }; g.addEventListener('dispose', gone); out.userData.release = () => { g.removeEventListener('dispose', gone); for (const name in out.attributes) out.deleteAttribute(name); out.dispose(); };
        }
      }
    }
    cut.set(key, out); return out;
  }
  /** What is left of solid s round the room: a piece on each side and one behind. */
  function carve(s, q) {
    const za = Math.min(q.z0, q.back), zb = Math.max(q.z1, q.back); if (s.x1 <= q.x0 || s.x0 >= q.x1 || s.z1 <= za || s.z0 >= zb || s.y1 <= q.y0 + .1 || s.y0 >= q.y1 - .1) return [s]; const out = [];
    if (s.x0 < q.x0) out.push({ ...s, x1: q.x0 }); if (s.x1 > q.x1) out.push({ ...s, x0: q.x1 }); const m = { ...s, x0: Math.max(s.x0, q.x0), x1: Math.min(s.x1, q.x1) }; if (m.z0 < za) out.push({ ...m, z1: za }); if (m.z1 > zb) out.push({ ...m, z0: zb }); stats.solids++; return out;
  }
  /** own: the module that fills the rooms; its obstacles stay. */
  return { stats, forget(far) { for (const [key, out] of cut) if (far(+key.split('|')[1])) { out.userData.release?.(); cut.delete(key); } }, update(bays) { for (const i of bays) { const c = ctx.chunks.live.get(i); if (!c || c.lod || done.has(c)) continue; done.add(c); const boxes = boxesOf(i); if (!boxes?.length) continue;
    for (const o of c.group.children) if (o.geometry && !o.isInstancedMesh && o.userData.mod === 'buildings') o.geometry = thin(o.geometry, i, boxes);
    for (const q of boxes) { const next = []; for (const s of c.solid) s.room ? next.push(s) : next.push(...carve(s, q)); c.solid.length = 0; c.solid.push(...next); } } } };
}
