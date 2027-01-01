// Parts shared by rooms one can walk into: a geometry writer that splits large faces so that light can be stored
// at its corners, shapes for furniture and goods, the interior surface, and sliding doors.
//
// Light indoors is worked out beforehand by tools/bake-room.mjs: for every vertex, what reaches it from the street
// through the openings (aD, for a street of radiance 1) and from the lamps (aL), with shadows and two bounces.
// While running, aD is scaled by the street outside, so the room follows the hour. Mirrors and polish look into a
// small cube picture of the room. Nothing here sees the sun's shadow maps.
import * as THREE from 'three';
import { Skin } from './luxury-kit.js';

/** Surface patterns of the interior material (fourth value of aS). */
export const FIN = { PAINT: 0, SLAB: 1, TRAVERTINE: 2, WALNUT: 3, METAL: 4, LEATHER: 5, CLOTH: 6, RUG: 7, MIRROR: 8, MARBLE: 9, MALACHITE: 10 };
export const BAKE_RANGE = 4;                 // light is stored as sqrt(value / BAKE_RANGE) in a byte

const TAU = Math.PI * 2, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => a + (b - a) * t;

export class Fine extends Skin {
  constructor() { super(); this.cell = .45; this.m = null; }
  /** Everything written inside fn stands at x, y, z, turned by yaw and scaled. */
  at(x, y, z, yaw, s, fn) { const old = this.m, c = Math.cos(yaw), n = Math.sin(yaw); this.m = { x, y, z, c, n, s, up: old }; fn(); this.m = old; }
  vert(q, n) {
    let [x, y, z] = q, [a, b, c] = n;
    for (let m = this.m; m; m = m.up) { const X = x * m.s, Z = z * m.s; x = m.x + X * m.c + Z * m.n; z = m.z - X * m.n + Z * m.c; y = m.y + y * m.s; const A = a; a = A * m.c + c * m.n; c = -A * m.n + c * m.c; }
    return super.vert([x, y, z], [a, b, c]);
  }
  quad(a, b, c, d, n) {
    n ??= unit(cross(sub(b, a), sub(d, a))); const nu = Math.max(1, Math.ceil(Math.hypot(...sub(b, a)) / this.cell - .01)), nv = Math.max(1, Math.ceil(Math.hypot(...sub(d, a)) / this.cell - .01));
    this.grid(nu, nv, (u, v) => [[0, 1, 2].map(k => mix(mix(a[k], b[k], u), mix(d[k], c[k], u), v)), n]);
  }
  /** Surface f(u, v) -> [point, normal] over the unit square; u runs to the right and v up, seen from its front. */
  grid(nu, nv, f) {
    const k = this.p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [q, n] = f(i / nu, j / nv); this.vert(q, n); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k + j * (nu + 1) + i, c = a + nu + 1; this.i.push(a, a + 1, c + 1, a, c + 1, c); }
  }
  /** As grid, from points alone: normals come from the surface. both: also seen from behind. */
  sheet(nu, nv, p, both = false, flip = false) {
    const e = 1e-3, N = (u, v, s) => { const a = p(u - e, v), b = p(u + e, v), c = p(u, v - e), d = p(u, v + e), n = unit(cross(sub(b, a), sub(d, c))); return n.map(q => q * s); };
    if (!flip || both) this.grid(nu, nv, (u, v) => [p(u, v), N(u, v, 1)]);
    if (flip || both) this.grid(nu, nv, (u, v) => { const n = N(1 - u, v, -1), q = p(1 - u, v); return [both ? q.map((w, k) => w + n[k] * .004) : q, n]; });
  }
  /** Block with soft edges (and no underside), standing on y = 0 and centred on x and z. shape(x, y, z) may move the points. */
  soft(w, h, d, r, n = 4, shape = null, faces = 'xXYzZ') {
    const R = [w / 2 - r, h / 2 - r, d / 2 - r];
    const split = (half) => { const o = []; for (let i = 0; i <= n; i++) o.push([-half, i / n - 1]); for (let i = 0; i <= n; i++) o.push([half, i / n]); return o; };
    for (const f of faces) {
      const ax = 'xyz'.indexOf(f.toLowerCase()), s = f < 'a' ? 1 : -1, b = (ax + 1) % 3, c = (ax + 2) % 3, U = split(R[b]), V = split(R[c]), nu = U.length - 1, nv = V.length - 1;
      const pt = (i, j) => { const q = [0, 0, 0], v = [0, 0, 0]; v[ax] = s; v[b] = Math.tan(U[i][1] * Math.PI / 4); v[c] = Math.tan(V[j][1] * Math.PI / 4); const m = unit(v); q[ax] = s * R[ax] + m[ax] * r; q[b] = U[i][0] + m[b] * r; q[c] = V[j][0] + m[c] * r; q[1] += h / 2; return [shape ? shape(...q) : q, m]; };
      const P = (u, v) => pt(Math.round((s > 0 ? u : 1 - u) * nu), Math.round(v * nv)); this.grid(nu, nv, P);
    }
  }
  /** Turned body: profile [[radius, y], ...] from the foot up. flute(angle) may scale the radius. */
  turn(profile, seg = 20, flute = null) {
    const n = profile.length - 1, at = (a, j) => { const [r, y] = profile[j], k = flute ? flute(a, y) : 1; return [Math.cos(a) * r * k, y, Math.sin(a) * r * k]; };
    this.grid(seg, n, (u, v) => { const j = Math.round(v * n), a = -u * TAU, lo = profile[Math.max(0, j - 1)], hi = profile[Math.min(n, j + 1)], dr = hi[0] - lo[0], dy = hi[1] - lo[1]; let m = unit([Math.cos(a) * dy, -dr, Math.sin(a) * dy]);
      if (flute) { const e = .02, p = at(a - e, j), q = at(a + e, j), t = unit(sub(q, p)), up = unit([Math.cos(a) * dr, dy, Math.sin(a) * dr]); m = unit(cross(up, t)); if (m[0] * Math.cos(a) + m[2] * Math.sin(a) < 0) m = m.map(w => -w); }
      return [at(a, j), m]; });
  }
  /** Round bar along points. r may be a function of the share of the way. */
  bar(points, r, sides = 7) {
    const n = points.length - 1, R = typeof r === 'function' ? r : () => r; let side = null;
    const rings = points.map((p, i) => { const t = unit(sub(points[Math.min(n, i + 1)], points[Math.max(0, i - 1)])); side = side ? unit(sub(side, t.map(w => w * (side[0] * t[0] + side[1] * t[1] + side[2] * t[2])))) : unit(cross(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); return [p, side, cross(t, side)]; });
    this.grid(sides, n, (u, v) => { const i = Math.round(v * n), [p, a, b] = rings[i], g = u * TAU, m = [0, 1, 2].map(k => a[k] * Math.cos(g) + b[k] * Math.sin(g)), q = R(i / n); return [p.map((w, k) => w + m[k] * q), m]; });
  }
}

const GL = /* glsl */`
uniform float uNight, uCap, uLamp; uniform vec3 uSkyAmb; uniform vec4 uBounce; uniform samplerCube tRoom; uniform vec3 uEye, uBoxA, uBoxB;
varying vec3 vP, vN, vC, vW, vD, vL; varying vec4 vS;
float h1(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float ns(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p){ return ns(p) * .5 + ns(p * 2.03 + 7.) * .27 + ns(p * 4.1 + 3.) * .15 + ns(p * 8.3) * .08; }
vec3 street(){ return mix(uSkyAmb * .42 + uBounce.rgb * .8 + vec3(.10, .085, .065), vec3(.30, .22, .14), uNight); }   // what the openings look out on
float line(float x, float w, float fw){ float q = abs(fract(x + .5) - .5); return (1. - smoothstep(w, w + fw * 1.2 + 1e-5, q)) * (1. - smoothstep(.06, .35, fw)); }
void main(){
  vec3 n = normalize(vN), V = normalize(vW - cameraPosition), a = vC; float rough = vS.x, metal = vS.y, kind = floor(vS.w + .5), hgt = 0., dist = length(vW - cameraPosition), fine = 1. - smoothstep(3., 9., dist);
  vec3 ab = abs(n); vec2 t = ab.y > .7 ? vP.xz : ab.x > ab.z ? vP.zy : vP.xy; vec2 w = fwidth(t) + 1e-5;
  if (kind == 1.) { vec2 g = t / vec2(1.8, .9); g.x += .5 * mod(floor(g.y), 2.); vec2 id = floor(g); float s = h1(vec3(id, 3.)), v = fb(vec3(t * vec2(.9, 2.6) + s * 40., s * 9.));       // honed limestone slabs
    a *= .88 + .10 * s + .30 * (v - .45); a *= 1. - .10 * smoothstep(.62, .75, fb(vec3(t * 5. + s * 20., 1.))); float j = max(line(g.x, .0018, w.x / 1.8), line(g.y, .0035, w.y / .9)); a *= 1. - .34 * j; rough += .22 * j + .10 * (v - .4); }
  else if (kind == 2.) { vec2 g = t / vec2(1.45, 2.9); vec2 id = floor(g); float s = h1(vec3(id, 5.)), y = t.y * 1. + s * 30., v = fb(vec3(t.x * .55 + s * 9., y * 7., s)), v2 = ns(vec3(t.x * 1.6, y * 30., s * 7.));       // travertine panels, bedded level
    a *= .80 + .44 * v * (.8 + .4 * v2) + .05 * s; float pit = smoothstep(.70, .80, ns(vec3(t.x * 16., y * 75., s)) * (.55 + .6 * v)) * fine; a *= 1. - .42 * pit; hgt = -pit * .004; float j = max(line(g.x, .0022, w.x / 1.45), line(g.y, .0011, w.y / 2.9)); a *= 1. - .45 * j; }
  else if (kind == 3.) { vec2 g = vec2(ab.y > .7 ? t.y : t.x, ab.y > .7 ? t.x : t.y); float id = floor(g.x / .24), s = h1(vec3(id, 1., 7.)); float wv = fb(vec3(g.x * 9. + s * 17., g.y * .7 + s * 31., s)), ring = .5 + .5 * sin((g.x * 42. + wv * 15.));      // walnut, grain along the long way
    a *= .74 + .30 * wv + .16 * ring * (1. - smoothstep(.01, .04, max(w.x, w.y))) + .12 * (s - .5); float po = ns(vec3(g.x * 420., g.y * 9., 1.)); a *= 1. - .16 * smoothstep(.6, .8, po) * fine; rough += .08 * (wv - .5); }
  else if (kind == 4.) { float s = ns(vec3(t.x * 3., t.y * 240., 1.)); rough += .06 * (s - .5) * fine; a *= .96 + .07 * ns(vP * 6.); }
  else if (kind == 5.) { float g = ns(vP * 420.) * .6 + ns(vP * 210.) * .4; hgt = g * .0011 * (1. - smoothstep(.6, 2.4, dist)); a *= .90 + .14 * ns(vP * 11.) + .05 * g; }                       // leather
  else if (kind == 6.) { vec2 q = t * 90.; float weave = .5 + .25 * sin(q.x * 6.2832) * sin(q.y * 6.2832) + .5 * (ns(vP * 130.) - .5), f2 = 1. - smoothstep(.0016, .005, max(w.x, w.y)); a *= mix(.95, .78 + .36 * weave, f2) * (.94 + .12 * ns(vP * 3.)); hgt = weave * .0012 * f2; }      // cloth
  else if (kind == 7.) { float p = fb(vP * vec3(1.1, 1., 1.1) + 4.), q = smoothstep(.47, .49, p) - smoothstep(.53, .55, p); a = mix(a, a * vec3(.52, .40, .32), q * .8); a *= .82 + .36 * ns(vP * 160.) * (1. - smoothstep(2., 7., dist)) ; a *= .94 + .1 * ns(vP * 9.); }                      // rug
  else if (kind == 9.) { float v = fb(vP * 1.7 + fb(vP * 2.3) * 2.2), vein = 1. - smoothstep(.0, .045, abs(v - .5)), v3 = 1. - smoothstep(0., .02, abs(fb(vP * 3.1 + 9.) - .46)); a *= 1. - .50 * vein * ns(vP * 2.) - .22 * v3; }                                 // marble
  else if (kind == 10.) { float v = fb(vP * 1.25 + ns(vP * 2.6) * .55), q = v * 21. + .35 * ns(vP * 9.), b = .5 + .5 * sin(q * 6.2832), c = .5 + .5 * sin(q * 1.7 + 1.); a *= mix(vec3(.34, .42, .40), vec3(.92, .96, .94), b * (.3 + .7 * c)) * (.8 + .4 * v); }      // malachite, in rings
  else if (kind == 0.) a *= .97 + .05 * fb(vP * 2.2);
  if (hgt != 0.) { vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 gr = sign(det) * (dFdx(hgt) * r1 + dFdy(hgt) * r2); n = normalize(abs(det) * n - gr + 1e-12 * n); }
  vec3 raw = normalize(vN), D = vD * vD * ${BAKE_RANGE.toFixed(1)}, L = vL * vL * ${(BAKE_RANGE).toFixed(1)} * uLamp, l = D * street() * 1.15 + L;
  l *= clamp(1. + .9 * (n.y - raw.y), .3, 1.7);
  vec3 c = a * l * (1. - metal) + vS.z * vC * uLamp;
  if (uCap > .5) { gl_FragColor = vec4(c + a * l * metal * .6, 1.); return; }
  // polish: the cube picture of the room, looked up where the mirrored ray meets the walls
  float nv = clamp(dot(-V, n), 0., 1.), one = 1. - nv, fr = one * one * one * one * one; rough = clamp(rough, .03, 1.);
  vec3 r = reflect(V, n), rr = mix(r, sign(r + 1e-6) * 1e-3, step(abs(r), vec3(1e-3))), m = max((uBoxA - vP) / rr, (uBoxB - vP) / rr); vec3 hit = vP + rr * min(min(m.x, m.y), m.z) - uEye;
  float lum = dot(l, vec3(.3, .6, .1)), occ = clamp(lum * 2.6 + .12 + .3 * metal, 0., 1.);
  vec3 env = textureLod(tRoom, hit, clamp(sqrt(rough) * 8.4 - 1.5, 0., 7.)).rgb * occ;
  vec3 f0 = mix(vec3(.04), a, metal), F = f0 + (max(vec3(1. - rough), f0) - f0) * fr; F *= mix(1., .55, rough * (1. - metal));
  gl_FragColor = vec4(c + env * F, 1.);
}`;

/** The one material of a room. box: [x0, x1, y0, y1, z0, z1]; eye: where its cube picture is taken. U: shared uniforms. */
export function roomMaterial(U, { box, eye, size = 512 }) {
  const target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), blank = new THREE.WebGLCubeRenderTarget(1, { type: THREE.HalfFloatType }), cam = new THREE.CubeCamera(.1, 80, target);
  // radiance of the street, as street() in the shader has it
  const street = [0, 0, 0], outdoors = () => { const n = U.uNight.value, a = U.uSkyAmb.value, b = U.uBounce.value, f = (p, q, c, d) => (p * .42 + q * .8 + c) * (1 - n) + d * n; street[0] = f(a.r, b.x, .1, .3); street[1] = f(a.g, b.y, .085, .22); street[2] = f(a.b, b.z, .065, .14); return street; };
  const m = new THREE.ShaderMaterial({
    uniforms: { uNight: U.uNight, uSkyAmb: U.uSkyAmb, uBounce: U.uBounce, uCap: { value: 0 }, uLamp: { value: 1 }, tRoom: { value: target.texture }, uEye: { value: new THREE.Vector3(...eye) }, uBoxA: { value: new THREE.Vector3(box[0], box[2], box[4]) }, uBoxB: { value: new THREE.Vector3(box[1], box[3], box[5]) } },
    vertexShader: `attribute vec3 color, aD, aL; attribute vec4 aS; varying vec3 vP, vN, vC, vW, vD, vL; varying vec4 vS;
      void main(){ vP = position; vN = normal; vC = color; vS = aS; vD = aD; vL = aL; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GL,
  });
  // the room is carried to a scene of its own for the picture, with plain bright panes for the openings
  const stage = new THREE.Scene(), pane = new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide });
  m.userData.capture = (renderer, objects, openings) => {
    const home = objects.map(o => [o, o.parent, o.position.clone()]), c = outdoors(); pane.color.setRGB(c[0], c[1], c[2]);
    if (!stage.userData.panes) stage.userData.panes = openings.map(o => { const q = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), pane); q.position.set(o.x, o.y + o.h / 2, o.z); if (o.east) q.rotation.y = Math.PI / 2; stage.add(q); return q; });
    for (const o of objects) { o.position.set(0, 0, 0); stage.add(o); } const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    m.uniforms.uCap.value = 1; m.uniforms.tRoom.value = blank.texture; cam.position.set(...eye); cam.update(renderer, stage); m.uniforms.uCap.value = 0; m.uniforms.tRoom.value = target.texture; renderer.shadowMap.autoUpdate = auto;
    for (const [o, p, q] of home) { p.add(o); o.position.copy(q); }
  };
  m.userData.outdoors = outdoors; return m;
}

/** Geometry of a Fine with its light. bake: { day, lamp } bytes per vertex, or null for an even light (things that move). */
export function litGeometry(S, bake = null, even = [.22, .62]) {
  const g = S.geometry(), n = S.p.length / 3, fill = v => { const a = new Uint8Array(n * 3); return a.fill(Math.round(255 * v)); };
  g.setAttribute('aD', new THREE.BufferAttribute(bake ? bake.day : fill(even[0] * .5), 3, true)); g.setAttribute('aL', new THREE.BufferAttribute(bake ? bake.lamp : fill(even[1] * .62), 3, true)); return g;
}

/** A pair of leaves that slide apart. leaf(e) builds the one on side e (-1, 1) with its closed edge at x = 0. */
export class Slider {
  constructor(travel, leaf) { this.travel = travel; this.open = 0; this.group = new THREE.Group(); this.leaves = [-1, 1].map(e => { const o = leaf(e); this.group.add(o); return o; }); }
  /** Ease towards open (true) or shut; speed: share of the travel a second. */
  update(dt, want, speed = 1.7) { this.open = Math.min(1, Math.max(0, this.open + (want ? dt : -dt) * speed)); const u = this.open * this.open * (3 - 2 * this.open) * this.travel; this.leaves[0].position.x = -u; this.leaves[1].position.x = u; }
}
