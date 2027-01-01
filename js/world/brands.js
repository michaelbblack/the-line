// The named shops on the boulevards: brand-plan.js says which and where, brand-build.js draws them.
import { BAY } from '../config.js';
import { Skin } from './luxury-kit.js';
import { createClearing } from './luxury-clear.js';
import { worksMaterial } from './works-art.js';
import { BRANDS, brandsOf, branch } from './brand-plan.js';
import { buildBrand } from './brand-build.js';

export const views = BRANDS.flatMap(([id, name], n) => { const s = branch(n); if (!s) return []; const t = s.side < 0 ? 1 : -1, m = (s.x0 + s.x1) / 2, off = m > 0 ? -4.2 : 4.2; return [{ id: 'shop-' + id, group: 'Shops by name', name, X: s.bay * BAY + t * (m + off), y: s.level * 100, z: s.side * 36.6, yaw: Math.atan2(s.side * 7.6, -t * off) * 180 / Math.PI, pitch: 13, hour: 16 + n % 4 * 1.4, fov: 66 }]; }).reverse();

export async function create(ctx) {
  const mat = worksMaterial();
  // in front of the shop each name is known by, the cafe or kiosk of the boulevard makes way
  const zones = BRANDS.flatMap((_, n) => { const s = branch(n); if (!s) return []; const out = []; for (let q = -5; q <= 5; q++) { const c = q * 14; if (Math.min(s.x1, c + 7) - Math.max(s.x0, c - 7) < 2.2) continue; const x = s.side < 0 ? c : -c, y = s.level * 100; out.push({ mod: 'public', bays: [s.bay], x: [x - 7.25, x + 7.25], y0: y - .05, y1: y + 9, z0: s.side < 0 ? -45.2 : 36.6, z1: s.side < 0 ? -36.6 : 45.2, deck: y + .004 }); } return out; }), clearing = createClearing({ chunks: ctx.chunks }, zones);
  function buildBay(i, lod) {
    if (lod > 1) return null; const list = brandsOf(i); if (!list.length) return null; const meshes = [], solid = [];
    for (let level = 0; level < 5; level++) {
      const S = new Skin(); for (const s of list) if (s.level === level) { const from = S.p.length, out = buildBrand(S, s, lod), south = s.side > 0; if (south) for (let k = from; k < S.p.length; k += 3) { S.p[k] = -S.p[k]; S.p[k + 2] = -S.p[k + 2]; S.n[k] = -S.n[k]; S.n[k + 2] = -S.n[k + 2]; } for (const q of out) solid.push(south ? { ...q, x0: -q.x1, x1: -q.x0, z0: -q.z1, z1: -q.z0 } : q); }
      if (S.i.length) meshes.push({ geometry: S.geometry(), material: mat, cast: !lod, y0: level * 100, y1: level * 100 + 12, ...(lod ? {} : { reach: 130 }) });
    }
    return { meshes, solid };
  }
  return { name: 'brands', buildBay, update: () => clearing.update() };
}
