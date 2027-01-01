// The flock in Travère: small gilded machines that climb out of the great bag in the window, circle up behind the
// glass, cross the hall and are gone over the gallery. One draw call; every place follows from the clock.
import * as THREE from 'three';
import { rng } from '../core/rng.js';
import { SLOT } from './travere-room.js';

const X = SLOT.x, TAU = Math.PI * 2;
const WAY = [[X, 2.9, -45.5], [X, 4.6, -45.5], [X - .5, 6.6, -45.4], [X + .6, 8.6, -45.6], [X + 2, 10.3, -46.6], [40.5, 11, -48.6], [44.6, 10.3, -51], [48.4, 8.9, -52], [51.6, 8.6, -50.4], [51.4, 9.6, -47.6], [47.6, 10.6, -46.8], [44.4, 11.2, -49.4], [47, 11.5, -53], [52.5, 11.3, -56], [56.5, 11.2, -59.5]];
const WIDE = [.35, .6, 1.25, 1.5, 1.2, 1.1, 1.3, 1.5, 1.5, 1.4, 1.2, 1.1, 1, 1, .8];

function bird() {
  const p = [], w = [], i = [], v = (x, y, z, f) => { p.push(x, y, z); w.push(f); return p.length / 3 - 1; }, tri = (...a) => i.push(...a);      // faces +z; f: how much of the wing beat reaches the point
  const nose = v(0, .01, .2, 0), top = v(0, .05, .03, 0), low = v(0, -.03, .04, 0), l = v(-.035, .01, .04, 0), r = v(.035, .01, .04, 0), end = v(0, .015, -.14, 0), tl = v(-.075, .02, -.27, 0), tr = v(.075, .02, -.27, 0);
  tri(nose, r, top, nose, top, l, nose, low, r, nose, l, low, end, top, r, end, l, top, end, r, low, end, low, l, end, tr, tl);
  for (const e of [-1, 1]) { const a = v(e * .03, .02, .11, 0), b = v(e * .03, .02, -.06, 0), c = v(e * .20, .03, .12, .42), d = v(e * .19, .03, -.05, .42), t = v(e * .44, .03, -.03, 1); tri(a, c, b, b, c, d, c, t, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aBeat', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(i); return g;
}

/** room: the room's material, whose cube picture and lamps the birds reflect. */
export function createFlock(room, n) {
  const r = rng(77, 5), curve = new THREE.CatmullRomCurve3(WAY.map(q => new THREE.Vector3(...q)), false, 'centripetal'), N = 600, L = curve.getLength(), P = new Float32Array((N + 1) * 4), q = new THREE.Vector3();
  for (let k = 0; k <= N; k++) { const t = curve.getUtoTmapping(k / N), f = t * (WAY.length - 1), j = Math.min(WAY.length - 2, Math.floor(f)); curve.getPoint(t, q); P.set([q.x, q.y, q.z, WIDE[j] + (WIDE[j + 1] - WIDE[j]) * (f - j)], k * 4); }
  const g = bird(), beat = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iBeat', beat);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { tRoom: room.uniforms.tRoom, uLamp: room.uniforms.uLamp },
    vertexShader: `attribute float aBeat, iBeat; varying vec3 vW; void main(){ vec3 p = position; float a = iBeat * aBeat; p.y += a * .26; p.x *= 1. - .22 * a * a; vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform samplerCube tRoom; uniform float uLamp; varying vec3 vW; void main(){ vec3 V = normalize(vW - cameraPosition), n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, V) > 0.) n = -n; vec3 g = vec3(.95, .58, .20), e = textureLod(tRoom, reflect(V, n), 3.5).rgb;
      gl_FragColor = vec4(g * (e * 1.5 + (.16 + .34 * max(n.y, 0.) + .16 * max(n.z, 0.)) * (.25 + .75 * uLamp)), 1.); }` });
  const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.raycast = () => {};
  const birds = Array.from({ length: n }, (_, k) => ({ u: (k + r() * .9) / n, a: r() * TAU, w: r.range(-.35, .55), r: Math.sqrt(r.range(.06, 1)), s: r.range(.75, 1.25), f: r.range(5, 7.5), p: r() * TAU }));
  const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), Q = new THREE.Quaternion(), bank = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, 1); let t = 40;
  const at = (b, u, out) => { const f = Math.min(N - .001, Math.max(0, u * N)), k = Math.floor(f), e = f - k, c = i => P[k * 4 + i] + (P[k * 4 + 4 + i] - P[k * 4 + i]) * e, R = c(3) * b.r, a = b.a + u * 21 + b.w * 4 * u; return out.set(c(0) + Math.cos(a) * R, c(1) + .35 * R * Math.sin(a * 1.7 + b.p), c(2) + Math.sin(a) * R * .8); };
  return { mesh: o, update(dt, pace = 1) {
    t += dt * pace; for (let k = 0; k < n; k++) { const b = birds[k], u = (b.u + t * .62 / L) % 1, s = b.s * Math.min(1, u / .03, (1 - u) / .05); at(b, u, A); at(b, Math.min(1, u + .006), B); M.lookAt(B, A, UP); Q.setFromRotationMatrix(M).multiply(bank.setFromAxisAngle(FWD, .35 * Math.sin(b.p + t * .5))); M.compose(A, Q, S.setScalar(Math.max(.001, s))); M.toArray(o.instanceMatrix.array, k * 16);
      const glide = Math.min(1, Math.max(0, .5 + 1.6 * Math.sin(t * .45 + b.p))); beat.array[k] = .22 + (Math.sin(t * b.f + b.p) * .75) * (.12 + .88 * glide); }
    o.instanceMatrix.needsUpdate = beat.needsUpdate = true; } };
}
