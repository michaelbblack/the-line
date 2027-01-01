// Lantern Row stands where the ordinary boulevard furniture would be (cafes, stalls, kiosks, play
// sets, bike racks, lamps and totems of the public realm). Those are built per variant, and a variant
// is shared with bays elsewhere, so they cannot be left out where they are made. Instead, when one of
// the quarter's bays has just been put together, the triangles of the named modules that lie wholly
// inside the quarter's box are left out of that bay's copy: the copy shares every vertex buffer with
// the original and only has a shorter index. The walker's obstacles in the box go the same way.
// Work is done once per source geometry (then cached), never per frame.
import * as THREE from 'three';

/**
 * zones: [{ mod, bays: [i, ...], x: [from, to], abs, y0, y1, z0, z1, deck, solid, cut, vines }] in bay-local metres. With abs, x is
 * measured from the core on both sides. Triangles lying wholly at or below `deck` are kept (paving and what is
 * set into it); solid: false leaves the walker's obstacles alone. With cut, triangles that reach into the box are cut
 * along its faces. With vines, hanging growth whose root lies in the box goes too.
 * Returns { update(), stats }; call update() every frame (a map lookup per bay when nothing is new).
 */
/** Cut triangle a b c along the box: what lies outside goes to `more` (indices) and `extra` (new corners: [a, b, c, shares]). False if it misses the box. */
function clip(a, b, c, arr, st, off, lo, hi, extra, more, base) {
  const P = [a, b, c].map(i => [arr[i * st + off], arr[i * st + off + 1], arr[i * st + off + 2]]);
  for (let d = 0; d < 3; d++) if (Math.max(P[0][d], P[1][d], P[2][d]) <= lo[d] || Math.min(P[0][d], P[1][d], P[2][d]) >= hi[d]) return false;
  const at = w => d => P[0][d] * w[0] + P[1][d] * w[1] + P[2][d] * w[2], out = []; let poly = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let d = 0; d < 3 && poly.length; d++) for (const [v, s] of [[lo[d], 1], [hi[d], -1]]) {
    const In = [], Out = []; poly.forEach((w, i) => { const q = poly[(i + 1) % poly.length], e = (at(w)(d) - v) * s, f = (at(q)(d) - v) * s; (e >= 0 ? In : Out).push(w); if (e === 0) Out.push(w); if (e * f < 0) { const u = e / (e - f), m = w.map((x, k) => x + (q[k] - x) * u); In.push(m); Out.push(m); } });
    if (Out.length > 2) out.push(Out); poly = In; if (poly.length < 3) { poly = []; break; }
  }
  if (!poly.length) return false;
  for (const q of out) { const k = base + extra.length; for (const w of q) extra.push([a, b, c, w]); for (let i = 1; i < q.length - 1; i++) more.push(k, k + i, k + i + 1); }
  return true;
}
/** An attribute with the new corners added at its end. */
function widen(at, extra) {
  const n = at.itemSize, il = at.isInterleavedBufferAttribute, src = il ? at.data.array : at.array, st = il ? at.data.stride : n, off = il ? at.offset : 0, a = new src.constructor((at.count + extra.length) * n);
  for (let i = 0; i < at.count; i++) for (let k = 0; k < n; k++) a[i * n + k] = src[i * st + off + k];
  extra.forEach(([p, q, r, w], i) => { for (let k = 0; k < n; k++) a[(at.count + i) * n + k] = src[p * st + off + k] * w[0] + src[q * st + off + k] * w[1] + src[r * st + off + k] * w[2]; });
  return new THREE.BufferAttribute(a, n, at.normalized);
}

export function createClearing(ctx, zones) {
  const thinned = new Map(), done = new WeakSet(), stats = { meshes: 0, triangles: 0, solids: 0 }, bays = [...new Set(zones.flatMap(z => z.bays))];
  zones.forEach((z, k) => { z.id = k; });

  function thin(g, zone) {
    const key = g.uuid + '|' + zone.id; let out = thinned.get(key); if (out) return out;
    out = g;
    const pos = g.attributes.position, idx = g.index;
    if (pos && idx && !g.groups.length && g.drawRange.start === 0 && g.drawRange.count === Infinity && !g.userData.split && !g.morphAttributes.position) {
      if (!g.boundingBox) g.computeBoundingBox();
      const b = g.boundingBox, { y0, y1, z0, z1, deck, abs } = zone, [xa, xb] = zone.x;
      if (b.max.y > y0 && b.min.y < y1 && b.max.z > z0 && b.min.z < z1) {
        const n = idx.count, src = idx.array, p = pos.array, st = pos.isInterleavedBufferAttribute ? pos.data.stride : 3, off = pos.isInterleavedBufferAttribute ? pos.offset : 0, arr = pos.isInterleavedBufferAttribute ? pos.data.array : p;
        const keep = new src.constructor(n); let k = 0; const extra = zone.cut ? [] : null, more = [], base = pos.count;
        for (let t = 0; t < n; t += 3) {
          let inside = true, low = true;
          for (let j = 0; j < 3; j++) {
            const o = src[t + j] * st + off, x = abs ? Math.abs(arr[o]) : arr[o], y = arr[o + 1], z = arr[o + 2];
            if (x < xa || x > xb || y < y0 || y > y1 || z < z0 || z > z1) { inside = false; break; }
            if (y > deck) low = false;
          }
          if (inside && !low) continue;
          if (extra && !inside && clip(src[t], src[t + 1], src[t + 2], arr, st, off, [xa, y0, z0], [xb, y1, z1], extra, more, base)) continue;
          keep[k] = src[t]; keep[k + 1] = src[t + 1]; keep[k + 2] = src[t + 2]; k += 3;
        }
        if (k < n) {
          out = new THREE.BufferGeometry();
          for (const name in g.attributes) out.setAttribute(name, extra?.length ? widen(g.attributes[name], extra) : g.attributes[name]);
          out.setIndex(new THREE.BufferAttribute(more.length ? Uint32Array.from([...keep.subarray(0, k), ...more]) : keep.slice(0, k), 1));
          out.boundingBox = g.boundingBox; out.boundingSphere = g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere);
          out.userData = { ...g.userData, shared: true, cut: (n - k - more.length) / 3 };
          // the copy lives exactly as long as the geometry whose buffers it borrows
          const gone = () => { g.removeEventListener('dispose', gone); thinned.delete(key); out.dispose(); };
          g.addEventListener('dispose', gone); out.userData.release = () => { g.removeEventListener('dispose', gone); for (const name in out.attributes) out.deleteAttribute(name); out.dispose(); };
        }
      }
    }
    thinned.set(key, out); return out;
  }

  /** Instances (trees seen as pictures) whose middle stands in the box shrink to nothing; low ones, and what hangs from above, stay. */
  const fewer = new WeakMap();
  function prune(im, zone) {
    let out = fewer.get(im); if (out) return out; const a = im.array.slice(); let n = 0;
    for (let o = 0; o < a.length; o += 16) { const w = Math.hypot(a[o], a[o + 2]), d = Math.hypot(a[o + 8], a[o + 10]); if (w < 1.3 || Math.abs(w - d) > .01 || a[o + 12] < zone.x[0] || a[o + 12] > zone.x[1] || a[o + 13] < zone.y0 || a[o + 13] > zone.y1 || a[o + 14] < zone.z0 || a[o + 14] > zone.z1) continue; a.fill(0, o, o + 12); n++; }
    out = n ? new THREE.InstancedBufferAttribute(a, 16) : im; fewer.set(im, out); stats.plants = (stats.plants || 0) + n; return out;
  }
  // the fine plants near the visitor are laid out elsewhere (greenery-near.js), which asks here
  const vines = zones.filter(z => z.vines), green = zones.filter(z => z.mod === 'greenery' && !z.vines), before = ctx.noTrees;      // more than one place may ask for this
  ctx.noTrees = (i, t, tall) => before?.(i, t, tall) || vines.some(z => z.bays.includes(i) && t.p.startsWith('vine') && t.x >= z.x[0] && t.x <= z.x[1] && t.y >= z.y0 && t.y <= z.y1 && t.z >= z.z0 && t.z <= z.z1) || tall && green.some(z => z.bays.includes(i) && t.x >= z.x[0] && t.x <= z.x[1] && t.y >= z.y0 && t.y <= z.y1 && t.z >= z.z0 && t.z <= z.z1);

  function clear(c) {
    for (const o of c.group.children) {
      if (o.isInstancedMesh) { for (const zone of zones) if (zone.mod === 'greenery' && o.userData.mod === 'greenery' && zone.bays.includes(c.i)) o.instanceMatrix = prune(o.instanceMatrix, zone); continue; }
      if (!o.geometry) continue;
      for (const zone of zones) if (o.userData.mod === zone.mod && zone.bays.includes(c.i)) {
        const g = thin(o.geometry, zone); if (g !== o.geometry) { stats.meshes++; stats.triangles += g.userData.cut - (o.geometry.userData.cut || 0); stats[zone.mod] = (stats[zone.mod] || 0) + g.userData.cut - (o.geometry.userData.cut || 0); o.geometry = g; }
      }
    }
    if (c.solid?.length) {                                   // obstacles of what was taken away
      let k = 0;
      for (const s of c.solid) {
        let cut = false;
        for (const q of zones) if (!s.keep && q.solid !== false && q.bays.includes(c.i) && (q.abs ? Math.min(Math.abs(s.x0), Math.abs(s.x1)) >= q.x[0] && s.x0 * s.x1 > 0 : s.x0 >= q.x[0] && s.x1 <= q.x[1]) && s.y0 >= q.y0 - .05 && s.y1 <= q.y1 && s.z0 >= q.z0 && s.z1 <= q.z1) cut = true;
        if (cut) stats.solids++; else c.solid[k++] = s;
      }
      c.solid.length = k;
    }
  }

  function update() {
    const live = ctx.chunks?.live; if (!live) return;
    for (let j = 0; j < bays.length; j++) { const c = live.get(bays[j]); if (c && c.lod < 2 && !done.has(c)) { done.add(c); clear(c); } }
  }
  /** Lets go of the copies, leaving the buffers they share with the originals alone. Only once no bay shows them. */
  function drop() { for (const [, out] of thinned) if (out.userData.release) out.userData.release(); thinned.clear(); }
  return { update, stats, drop };
}
