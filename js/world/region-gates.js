// Where the four regions between km 10 and 79 begin: the named beam over the walks that the other stretches have
// (threshold() in crags.js) in the stone of the region, and at km 10, where the ordinary city ends, the first of the
// Long Frames thrown right across the canyon, seven of them one above the other and no two at the same place.
import * as THREE from 'three';
import { THEMES } from '../layout.js';
import { patch } from '../core/shared.js';
import { threshold } from './crags.js';

// [own name, name of the neighbour to the west, unused here], stone, letters
const GATES = {
  frames: { names: [['The Long Frames', 'الأطر الطويلة'], ['To the sea', 'إلى البحر'], ['', '']], stone: [.50, .46, .38], ink: 0x6d6252 },
  tide: { names: [['The Tidewater', 'ماء المدّ'], ['The Long Frames', 'الأطر الطويلة'], ['', '']], stone: [.24, .28, .22], ink: 0x3a4036 },
  folds: { names: [['Red Foothills', 'التلال الحمراء'], ['The Tidewater', 'ماء المدّ'], ['', '']], stone: [.44, .40, .33], ink: 0x5d5548 },
  glass: { names: [['Wadi Ranges', 'سلاسل الوادي'], ['Red Foothills', 'التلال الحمراء'], ['', '']], stone: [.050, .056, .052], ink: 0x1c201f },
};
const made = new Map();
const stoneOf = id => { if (!made.has(id)) made.set(id, patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(...GATES[id].stone), roughness: .84 }), 'region-gate', {
  color: 'diffuseColor.rgb*=(.80+.28*lnHash(vec2(floor(vWP.y/.16),3.)))*(.78+.34*lnFbm(vec2(vWP.x+vWP.z,vWP.y*.3)*.5));',
  emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*lnArt(vWP)*vec3(1.,.84,.64)*.06;' })); return made.get(id); };
let glow; const glowOf = () => glow ??= patch(new THREE.MeshStandardMaterial({ color: 0x1a140e }), 'region-gate-lamp', { emissive: 'totalEmissiveRadiance+=vec3(1.,.66,.36)*(.10+lnArt(vWP)*1.5);' });

/** Seven hollow beams of concrete, lips unbroken from wall to wall, open to the west and the east with a floor and a strip of light inside. */
function beams() {
  const P = [], N = [], I = [], p = [], n = [], ix = [];
  const box = (x0, x1, y0, y1, z0, z1, A = P, B = N, C = I) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), q = g.attributes, k = A.length / 3; for (let i = 0; i < q.position.count; i++) { A.push(q.position.getX(i) + (x0 + x1) / 2, q.position.getY(i) + (y0 + y1) / 2, q.position.getZ(i) + (z0 + z1) / 2); B.push(q.normal.getX(i), q.normal.getY(i), q.normal.getZ(i)); } C.push(...[...g.index.array].map(i => i + k)); g.dispose(); };
  for (const [k, y, h, x, w] of [[0, 46, 11, -70, 9], [1, 30, 8, -66, 8], [1, 64, 12, -73, 11], [2, 34, 10, -69, 9], [3, 26, 9, -73, 8], [3, 62, 12, -66, 10], [4, 25, 10, -70, 9]]) {
    const a = k * 100 + y, b = a + h, x0 = x - w / 2, x1 = x + w / 2, Z = 54, t = .8;
    box(x0, x1, a, a + t, -Z, Z); box(x0, x1, b - t, b, -Z, Z); box(x - .5, x + .5, a + t, b - t, -Z, Z);      // floor, roof, and a web in the middle: looked at along the canyon it is a deep open box
    for (let z = -Z + 9; z < Z - 4; z += 18) box(x0 + 1.6, x1 - 1.6, a + t, b - t, z - .25, z + .25);
    for (const e of [-1, 1]) box(x + e * .62 - .08, x + e * .62 + .08, b - t - .2, b - t, -Z, Z, p, n, ix);
  }
  const geo = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b), 3)); g.setIndex(c); return g; };
  return [{ geometry: geo(P, N, I), material: stoneOf('frames'), cast: true, receive: true }, { geometry: geo(p, n, ix), material: glowOf(), cast: false, receive: false }];
}

// a place to arrive at in each region, on the boulevard 300 m up where its character shows best
export const views = [['long-frames', 'The Long Frames', 129], ['tidewater', 'The Tidewater', 249], ['red-foothills', 'Red Foothills', 393], ['wadi-ranges', 'Wadi Ranges', 489]]
  .map(([id, name, bay]) => ({ id, group: 'Regions', name, X: bay * 140 + 62, y: 300, z: -28, yaw: 18, pitch: 9, hour: 15.6, fov: 70 }));

export function create() {
  const at = new Map(THEMES.filter(t => GATES[t.id]).map(t => [t.from, t]));
  return { name: 'regionGates', buildBay(i, lod) {
    const t = at.get(i); if (!t) return null; const g = GATES[t.id], out = lod < 2 ? threshold(i, t, stoneOf(t.id), g.names, g.ink) : { meshes: [], solid: [] };
    if (t.id === 'frames' && lod < 4) out.meshes.push(...beams()); return out.meshes.length ? out : null;
  } };
}
