// What people carry: canvas totes, paper bags from the shops, handbags, briefcases and backpacks. Five small shapes, each drawn
// once for everybody near who has one, hung from the hand or the back as the walk of its owner moves it. The face carries a tile
// of the wardrobe's sheet (a label, a graphic, a monogram) or plain leather.
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { WALK_FRAMES, CLIP } from './people-rig.js';

const TEXW = 240, CAP = 48, FAR = 36;
// [width, height, depth of the body, drop from the hand to its top, taper of the top, roundness, roughness]
const KIND = { tote: [.35, .37, .06, .17, 1, .12, .92], paper: [.27, .33, .11, .09, 1, 0, .8], hand: [.27, .19, .10, .10, .80, .22, .42], case: [.38, .27, .075, .035, 1, .12, .45], pack: [.29, .43, .15, 0, .86, .5, .8] };

/** One bag: face along x (out from the thigh), width along z, the hand at the origin. aPart: 0 cloth, 1 handle or strap, 2 metal; uv: metres from the middle of the face. */
function shape(kind) {
  const [w, h, d, drop, taper, round] = KIND[kind], P = [], N = [], T = [], K = [], I = [];
  const add = (g, part, f) => { const a = g.attributes, o = P.length / 3; for (let i = 0; i < a.position.count; i++) { const p = [a.position.getX(i), a.position.getY(i), a.position.getZ(i)], n = [a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)], face = part === 0 && Math.abs(n[0]) > .9; f?.(p, n); P.push(...p); N.push(...n); T.push(face ? p[2] * (p[0] > 0 ? -1 : 1) : 9, p[1] + drop + h / 2); K.push(part); } const x = g.index; for (let i = 0; i < x.count; i++) I.push(o + x.getX(i)); g.dispose(); };
  const V = (...a) => new THREE.Vector3(...a), body = new THREE.BoxGeometry(d, h, w, 2, 6, 6).translate(0, -drop - h / 2, 0), tube = (pts, r, part = 1) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r, 5), part);
  add(body, 0, (p, n) => { const t = (p[1] + drop + h) / h, u = Math.abs(p[2]) / (w / 2), q = Math.abs(2 * t - 1), k = 1 - round * (u ** 4 + q ** 4) * .5; p[2] *= (1 + (taper - 1) * t) * (1 - round * .35 * q ** 6); p[1] = -drop - h / 2 + (p[1] + drop + h / 2) * (1 - round * .25 * u ** 6); p[0] *= k * (kind === 'tote' ? 1 - .55 * t : kind === 'hand' ? 1 - .45 * t : 1); });
  const top = -drop - .012, a = w * .24;
  if (kind === 'pack') { add(new THREE.BoxGeometry(.05, .17, w * .72, 1, 1, 1).translate(d / 2, -h * .66, 0), 0); tube([V(-.02, .0, -.03), V(-.03, .05, 0), V(-.02, .0, .03)], .008); }
  else if (kind === 'case') { tube([V(0, top, -.07), V(0, 0, -.055), V(0, 0, .055), V(0, top, .07)], .009); for (const s of [-1, 1]) add(new THREE.BoxGeometry(.008, .035, .028).translate(d / 2 + .002, top - .04, s * .1), 2); }
  else for (const s of kind === 'hand' ? [0] : [-1, 1]) tube([V(s * d * .28, top, -a), V(s * .012, -drop * .35, -a * .72), V(s * .006, .004, 0), V(s * .012, -drop * .35, a * .72), V(s * d * .28, top, a)], kind === 'paper' ? .0035 : kind === 'hand' ? .007 : .0085);
  if (kind === 'hand') { add(new THREE.BoxGeometry(.006, h * .42, w * .76, 1, 1, 1).translate(d * .36, -drop - h * .24, 0), 1); add(new THREE.BoxGeometry(.01, .022, .034).translate(d * .36 + .006, -drop - h * .42, 0), 2); }
  const g = new THREE.BufferGeometry(); for (const [n, v, s] of [['position', P, 3], ['normal', N, 3], ['aFace', T, 2], ['aPart', K, 1]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(v), s)); g.setIndex(I); return g;
}

export function createBags(ctx, chars, wear) {
  const kinds = {};
  for (const k in KIND) {
    const g = shape(k), [w, h, , , , , rough] = KIND[k], A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, look = A('iBag', 4);
    const m = patch(new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0 }), 'ppl-bag', {
      uniforms: { tCloth: { value: wear.cloth }, uSide: { value: Math.max(w, h) * .96 } },
      vPars: 'attribute vec2 aFace; attribute float aPart; attribute vec4 iBag; varying vec2 vFace; varying float vPart; varying vec4 vBag;', vertex: 'vFace = aFace; vPart = aPart; vBag = iBag;',
      fPars: 'uniform mediump sampler2DArray tCloth; uniform float uSide; varying vec2 vFace; varying float vPart; varying vec4 vBag;',
      // a monogram repeats over the leather; a label or a graphic stands once on the face
      color: `{ vec3 c = vBag.rgb; bool mono = vBag.a > 29.5; vec2 q = vFace / (mono ? .15 : uSide), dx = dFdx(q), dy = dFdy(q); if (!mono) q = clamp(q + .5, .01, .99); q.y = 1. - q.y; dx.y = -dx.y; dy.y = -dy.y;
        vec3 t = textureGrad(tCloth, vec3(q, max(vBag.a, 0.)), dx, dy).rgb; if (vBag.a > -.5 && vPart < .5 && abs(vFace.x) < 1.) c = t; if (vPart > 1.5) c = vec3(.75, .58, .30); else if (vPart > .5) c *= dot(vBag.rgb, vec3(.33)) > .5 ? .72 : .6; diffuseColor.rgb = c; }`,
      rough: 'if (vPart > 1.5) { roughnessFactor = .3; metalnessFactor = 1.; }',
      emissive: '{ float az = abs(vWP.z), shop = smoothstep(44.1, 44.8, az) * (1. - smoothstep(55.2, 56., az)) * step(mod(vWP.y + .3, 100.), 4.6), up = inverseTransformDirection(normal, viewMatrix).y; totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .93, .85) * (shop * (.52 + .22 * up) + .13 * uNight * lnInside(vWP) * (.8 + .3 * up)); }',
    });
    const mesh = new THREE.InstancedMesh(g, m, CAP); mesh.count = 0; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.receiveShadow = true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.name = 'bag-' + k; ctx.scene.add(mesh); kinds[k] = { mesh, look, n: 0 };
  }
  const at = [0, 0, 0];
  /** A point of the figure at rest (p, moved by bone i), in the figure's own metres, between two baked poses. */
  function follow(ch, { i, p }, a, b, w) { const D = ch.pose; for (let r = 0; r < 3; r++) { let v = 0; for (const [row, k] of [[a, 1 - w], [b, w]]) { if (k <= 0) continue; const o = ((row * TEXW) + i * 3 + r) * 4; v += k * (D[o] * p[0] + D[o + 1] * p[1] + D[o + 2] * p[2] + D[o + 3]); } at[r] = v; } return at; }
  return {
    far: FAR, kinds,
    begin() { for (const k in kinds) kinds[k].n = 0; },
    /** The bag of one figure as people.js draws it. rest: 0 carried, 1 on the floor beside the feet (somebody seated or leaning); floor: height of that floor. */
    add(bag, ch, x, y, z, cos, sin, scale, rowA, rowB, blend, tx, tz, rest, floor) {
      const K = kinds[bag.kind]; if (K.n >= CAP) return; const [, h, d, drop] = KIND[bag.kind]; let lx, ly, lz, t = 0;
      if (rest) { lx = -.40; lz = .10; ly = (floor - y) / scale + drop + h; t = .04; }
      else if (bag.kind === 'pack') { const p = follow(ch, ch.back, rowA, rowB, blend); lx = p[0]; ly = p[1] + .13; lz = p[2] - .125 - d / 2; }
      else { const p = follow(ch, ch.grip, rowA, rowB, blend); lx = p[0] - d * .30; ly = p[1]; lz = p[2]; t = lz * .22; }
      const turn = bag.kind === 'pack' && !rest, n = K.n++, m = K.mesh.instanceMatrix.array, o = n * 16, s = scale;
      // axes of the bag: x out of its face, z along its width; on the back the face looks behind
      const ax = turn ? [-sin, -cos] : [-cos, sin], az = turn ? [cos, -sin] : [-sin, -cos];
      m[o] = ax[0] * s; m[o + 1] = 0; m[o + 2] = ax[1] * s; m[o + 3] = 0; m[o + 4] = (tx + sin * t) * s; m[o + 5] = s; m[o + 6] = (tz + cos * t) * s; m[o + 7] = 0; m[o + 8] = az[0] * s; m[o + 9] = 0; m[o + 10] = az[1] * s; m[o + 11] = 0;
      m[o + 12] = x + (lx * cos + lz * sin + tx * ly) * s; m[o + 13] = y + ly * s; m[o + 14] = z + (lz * cos - lx * sin + tz * ly) * s; m[o + 15] = 1;
      K.look.array.set(bag.colour, n * 4); K.look.array[n * 4 + 3] = bag.tile;
    },
    end() { for (const k in kinds) { const { mesh, look, n } = kinds[k]; mesh.count = n; mesh.visible = n > 0; if (n) for (const [a, s] of [[mesh.instanceMatrix, 16], [look, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true; } } },
  };
}
