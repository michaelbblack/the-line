// The machines themselves: geometry and materials. Our own designs in the city's
// language: pale ceramic shells, brushed metal, dark glass, and one accent, the
// sea-green status light (amber while a unit gives way).
//
// Each near model is one mesh. Its moving parts (wheels, rotors, brushes, heads) carry a
// pivot and turn in the vertex shader, and parts that belong to one variant only are
// folded away for the others, so a whole kind of machine costs one draw call.
import * as THREE from 'three';
import { patch, shaderMaterial } from '../core/shared.js';
import { Geo } from './lifts-kit.js';

// finishes: [r, g, b, roughness, metalness, glow, kind]   kind 1: status light, 3: brushed
const CER = [.80, .79, .76, .3, 0, 0, 0], GREY = [.50, .52, .53, .42, 0, 0, 0], MET = [.55, .58, .62, .36, .9, 0, 3];
const DARK = [.05, .053, .06, .55, .3, 0, 0], RUB = [.028, .028, .031, .9, 0, 0, 0], LENS = [.012, .014, .02, .07, .5, 0, 0];
const STAT = [.22, .95, .78, .5, 0, 2.2, 1], WARM = [1, .84, .64, .5, 0, 2.4, 0];
export const ACCENT = [.22, .95, .78], AMBER = [1, .5, .1];
// kinds of motion: the shader turns a part about its pivot by one of the per-unit angles
const WHEEL = 1, HEAD = 2, ROTOR = 3, ROTOR_BACK = 4, BRUSH = 5;

/* ---------- building ---------- */
/** A quad wound so that it faces away from `ref` (or towards it). */
function face(K, a, b, c, d, ref, f, inward = false) {
  const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
  const out = (uy * vz - uz * vy) * ((a[0] + c[0]) / 2 - ref[0]) + (uz * vx - ux * vz) * ((a[1] + c[1]) / 2 - ref[1]) + (ux * vy - uy * vx) * ((a[2] + c[2]) / 2 - ref[2]) > 0;
  if (out !== inward) K.quad(a, b, c, d, f); else K.quad(d, c, b, a, f);
}
/** Rounded outline in plan: half sizes a (along x) and b, squareness e (2 = ellipse, 5 = nearly a rectangle). */
function ring(cx, y, cz, a, b, n, e = 2) {
  const sp = v => Math.sign(v) * Math.abs(v) ** (2 / e);
  return Array.from({ length: n }, (_, i) => { const t = (i + .5) / n * 2 * Math.PI; return [cx + a * sp(Math.cos(t)), y, cz + b * sp(Math.sin(t))]; });
}
const mid = r => { const c = [0, 0, 0]; for (const p of r) { c[0] += p[0] / r.length; c[1] += p[1] / r.length; c[2] += p[2] / r.length; } return c; };
/** Skin between successive outlines. fin: one finish, one per band, or (band, i, n) => finish. refDy: for a flat band, -1 faces it up and 1 down. */
function loft(K, rings, fin, inward = false, refDy = 0) {
  for (let s = 0; s + 1 < rings.length; s++) {
    const A = rings[s], B = rings[s + 1], n = A.length, ca = mid(A), cb = mid(B), ref = [(ca[0] + cb[0]) / 2, (ca[1] + cb[1]) / 2 + refDy, (ca[2] + cb[2]) / 2];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = typeof fin === 'function' ? fin(s, i, n) : Array.isArray(fin[0]) ? fin[s] : fin; face(K, A[i], A[j], B[j], B[i], ref, f, inward); }
  }
}
/** Close an outline with a fan. up: +1 faces up, -1 down. */
function cap(K, r, f, up = 1, dy = 0) {
  const c = mid(r); c[1] += dy; const ref = [c[0], c[1] - up, c[2]];
  for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; face(K, c, r[i], r[j], r[j], ref, f); }
}
/** Round off the facets made since quad n0: corners that share a place share a normal unless the faces meet more sharply than `crease` (cosine). */
function soften(K, n0, crease = .5) {
  const at = new Map(), P = K.P, N = K.N, v0 = n0 * 4, v1 = K.n * 4, out = new Float32Array((v1 - v0) * 3);
  for (let v = v0; v < v1; v++) { const k = Math.round(P[v * 3] * 2e3) + ',' + Math.round(P[v * 3 + 1] * 2e3) + ',' + Math.round(P[v * 3 + 2] * 2e3); (at.get(k) || at.set(k, []).get(k)).push(v); }
  for (const g of at.values()) for (const v of g) {
    let x = 0, y = 0, z = 0;
    for (const w of g) if (N[v * 3] * N[w * 3] + N[v * 3 + 1] * N[w * 3 + 1] + N[v * 3 + 2] * N[w * 3 + 2] > crease) { x += N[w * 3]; y += N[w * 3 + 1]; z += N[w * 3 + 2]; }
    const l = Math.hypot(x, y, z) || 1, o = (v - v0) * 3; out[o] = x / l; out[o + 1] = y / l; out[o + 2] = z / l;
  }
  N.set(out, v0 * 3);
}
/** Marks the quads made by `make` as one moving part (pivot x, y, z and kind of motion) and, or, as belonging to one variant. */
function part(K, tags, piv, variant, make) { const n0 = K.n; make(); tags.push({ n0, n1: K.n, piv, variant }); }
function finish(K, tags) {
  const g = K.build(), n = K.n * 4, piv = new Float32Array(n * 4), va = new Float32Array(n).fill(-1);
  for (const t of tags) for (let v = t.n0 * 4; v < t.n1 * 4; v++) { if (t.piv) piv.set(t.piv, v * 4); if (t.variant >= 0) va[v] = t.variant; }
  g.setAttribute('aPiv', new THREE.BufferAttribute(piv, 4)); g.setAttribute('aVar', new THREE.BufferAttribute(va, 1));
  g.userData.tris = K.n * 2; return g;
}
/** Rubber tyre and metal hub turning about the z axis. zo: the face that shows. */
function wheel(K, tags, x, r, z0, z1, zo, variant = -1) {
  part(K, tags, [x, r, 0, WHEEL], variant, () => {
    const n0 = K.n, o = Math.sign(zo), disc = (rad, z, n, f) => { const c = [x, r, z], ref = [x, r, z - o]; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI;
      face(K, c, [x + rad * Math.cos(a), r + rad * Math.sin(a), z], [x + rad * Math.cos(b), r + rad * Math.sin(b), z], [x + rad * Math.cos(b), r + rad * Math.sin(b), z], ref, f); } };
    K.rod('z', z0, z1, x, r, r, RUB, 12, false); soften(K, n0, .6); disc(r, zo, 12, RUB);             // the inner face is never seen
    K.rod('z', Math.min(zo, zo + o * .012), Math.max(zo, zo + o * .012), x, r, r * .58, MET, 8, false); disc(r * .58, zo + o * .012, 8, MET);
    K.box(x - r * .45, x + r * .45, r - .014, r + .014, Math.min(zo, zo + o * .018), Math.max(zo, zo + o * .018), DARK, o > 0 ? 'z' : 'Z');   // a bar across the hub, so that one sees it turn
  });
}
const rodY = (K, x, z, y0, y1, r, f, n = 10) => K.rod('y', y0, y1, x, -z, r, f, n);

/* ---------- patrol unit: 1.14 m, two drive wheels under a tapering shell, a head that turns ---------- */
export function buildPatrol() {
  const K = new Geo(), tags = [], N = 24;
  for (const s of [-1, 1]) wheel(K, tags, 0, .15, s > 0 ? .228 : -.298, s > 0 ? .298 : -.228, s * .298);
  for (const x of [-.215, .215]) K.rod('z', -.03, .03, x, .045, .045, RUB, 8);                     // castors
  let n0 = K.n;
  const body = [[.07, .292, .238, 3.4, 0], [.105, .322, .262, 3.4, 0], [.175, .322, .262, 3.4, 0], [.185, .312, .254, 3.2, 0], [.33, .318, .26, 3, -.004], [.52, .292, .244, 2.7, -.012],
    [.655, .246, .212, 2.4, -.02], [.69, .232, .202, 2.4, -.022], [.79, .188, .168, 2.2, -.026], [.845, .168, .152, 2, -.028]];
  loft(K, body.map(([y, a, b, e, cx]) => ring(cx, y, 0, a, b, N, e)), [RUB, RUB, RUB, CER, CER, CER, STAT, CER, CER]);
  cap(K, ring(0, .07, 0, .292, .238, N, 3.4), DARK, -1);
  loft(K, [ring(-.028, .845, 0, .176, .16, N), ring(-.028, .88, 0, .176, .16, N)], MET); loft(K, [ring(-.028, .88, 0, .176, .16, N), ring(-.028, .88, 0, .13, .13, N)], MET, false, -1);   // collar
  soften(K, n0, .72);
  // the chest: a dark sensor window and a low warm lamp
  K.box(.262, .296, .44, .51, -.085, .085, LENS, 'x'); K.box(.296, .326, .215, .232, -.1, .1, WARM, 'x'); K.box(-.33, -.3, .3, .37, -.05, .05, MET, 'X');
  part(K, tags, [-.028, 0, 0, HEAD], -1, () => {
    n0 = K.n; const c = -.028, visor = (s, i, n) => { const t = (i + .5) / n; return s === 1 && (t < .34 || t > .66) ? LENS : CER; };
    const prof = [[.885, .135], [.91, .172], [1.0, .172], [1.045, .152], [1.075, .095]];
    loft(K, prof.map(([y, r]) => ring(c, y, 0, r, r, N)), visor); cap(K, ring(c, 1.075, 0, .095, .095, N), CER, 1, .012); soften(K, n0, .7);
    K.rod('x', c + .168, c + .186, 0, .955, .036, MET, 10); K.rod('x', c + .186, c + .19, 0, .955, .026, LENS, 10);      // the eye
    rodY(K, c, 0, 1.08, 1.105, .05, MET, 12); rodY(K, c, 0, 1.105, 1.135, .043, DARK, 12);                            // ranging turret
  });
  return finish(K, tags);
}

/* ---------- service units: variant 0 the sweeper, variant 1 the delivery cart ---------- */
export function buildService() {
  const K = new Geo(), tags = [], N = 24; let n0;
  part(K, tags, null, 0, () => {
    n0 = K.n;
    const sh = [[.03, .5, .39, 4.5], [.12, .5, .39, 4.5], [.125, .49, .38, 4.5], [.34, .5, .39, 4.5], [.365, .5, .39, 4.5], [.45, .47, .36, 4], [.5, .38, .28, 3.4]];
    loft(K, sh.map(([y, a, b, e]) => ring(0, y, 0, a, b, N, e)), [RUB, RUB, CER, STAT, CER, CER]);
    cap(K, ring(0, .5, 0, .38, .28, N, 3.4), GREY, 1); cap(K, ring(0, .03, 0, .5, .39, N, 4.5), DARK, -1); soften(K, n0, .72);
    K.box(.485, .505, .2, .255, -.17, .17, LENS, 'x'); K.box(.49, .506, .14, .153, -.12, .12, WARM, 'x');
    rodY(K, .08, 0, .5, .514, .105, MET, 14); K.box(.02, .14, .514, .522, -.012, .012, DARK, 'y');      // tank cap with its grip
    rodY(K, -.31, 0, .49, .73, .016, MET, 8); rodY(K, -.31, 0, .73, .79, .034, STAT, 10); rodY(K, -.31, 0, .79, .8, .04, MET, 10);   // beacon on a short mast
  });
  for (const s of [-1, 1]) {
    wheel(K, tags, -.3, .1, s > 0 ? .33 : -.41, s > 0 ? .41 : -.33, s * .41, 0);
    part(K, tags, [.43, 0, s * .27, BRUSH], 0, () => {                 // disc brushes at the front corners
      rodY(K, .43, s * .27, .012, .055, .2, DARK, 14); rodY(K, .43, s * .27, .055, .1, .05, MET, 8);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; K.bar([.43 + Math.cos(a) * .06, .058, s * .27 + Math.sin(a) * .06], [.43 + Math.cos(a) * .195, .058, s * .27 + Math.sin(a) * .195], .012, GREY); }
    });
  }
  part(K, tags, null, 1, () => {
    K.box(-.5, .5, .13, .25, -.27, .27, DARK);
    n0 = K.n;
    const sh = [[.25, .5, .285, 5], [.3, .535, .31, 5], [.8, .535, .31, 5], [.825, .535, .31, 5], [.88, .53, .305, 5], [.92, .49, .27, 4.5]];
    loft(K, sh.map(([y, a, b, e]) => ring(0, y, 0, a, b, N, e)), [CER, CER, STAT, CER, CER]);
    cap(K, ring(0, .92, 0, .49, .27, N, 4.5), CER, 1); soften(K, n0, .72);
    for (const x of [-.17, .17]) K.box(x - .005, x + .005, .9205, .924, -.262, .262, DARK, 'y');        // three lids
    for (const x of [-.33, 0, .33]) K.box(x - .045, x + .045, .9205, .932, .205, .222, MET, 'y');      // their grips
    K.box(.52, .542, .56, .62, -.19, .19, LENS, 'x'); K.box(.525, .543, .33, .345, -.16, .16, WARM, 'x');
    rodY(K, -.44, .2, .9, 1.27, .011, MET, 6); rodY(K, -.44, .2, 1.27, 1.32, .026, STAT, 8);
  });
  for (const s of [-1, 1]) for (const x of [-.34, 0, .34]) wheel(K, tags, x, .13, s > 0 ? .285 : -.365, s > 0 ? .365 : -.285, s * .365, 1);
  return finish(K, tags);
}

/* ---------- drones: one airframe with four ducted rotors; variant 0 carries a camera ball, variant 1 a parcel ---------- */
export const DUCT = .27;                           // rotor centres at (+-DUCT, 0, +-DUCT)
export function buildDrone() {
  const K = new Geo(), tags = [], N = 12; let n0 = K.n;
  const pod = [[-.066, .09, .055], [-.045, .168, .1], [-.006, .192, .118], [.008, .192, .118], [.045, .165, .098], [.07, .085, .05]];
  loft(K, pod.map(([y, a, b]) => ring(0, y, 0, a, b, 16, 2.5)), [GREY, CER, STAT, CER, CER]);
  cap(K, ring(0, .07, 0, .085, .05, 16, 2.5), CER, 1, .008); cap(K, ring(0, -.066, 0, .09, .055, 16, 2.5), DARK, -1); soften(K, n0, .6);
  K.box(.178, .196, -.012, .012, -.03, .03, WARM, 'x');
  let q = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * DUCT, cz = sz * DUCT, l = Math.hypot(cx, cz), ux = cx / l, uz = cz / l;
    K.bar([sx * .11, .005, sz * .06], [cx - ux * .16, .005, cz - uz * .16], .013, MET);              // arm
    n0 = K.n;
    const wall = [[-.036, .164], [.03, .168], [.038, .158], [.03, .148], [-.036, .146]];
    loft(K, wall.slice(0, 3).map(([y, r]) => ring(cx, y, cz, r, r, N)), CER); loft(K, wall.slice(2).map(([y, r]) => ring(cx, y, cz, r, r, N)), DARK, true);
    loft(K, [ring(cx, -.036, cz, .164, .164, N), ring(cx, -.036, cz, .146, .146, N)], GREY, false, 1);   // lower lip
    soften(K, n0, .3);
    K.bar([cx - ux * .148, -.026, cz - uz * .148], [cx + ux * .148, -.026, cz + uz * .148], .006, DARK);   // the strut that carries the motor
    rodY(K, cx, cz, -.03, .002, .03, MET, 6);
    part(K, tags, [cx, 0, cz, q++ % 3 ? ROTOR : ROTOR_BACK], -1, () => {
      rodY(K, cx, cz, .002, .024, .024, DARK, 6);
      for (let b = 0; b < 3; b++) { const a = b * 2.0944, c = Math.cos(a), s = Math.sin(a), w = .02;
        const p = (r, t, y) => [cx + c * r - s * t, y, cz + s * r + c * t], A = p(.024, -w, .018), B = p(.14, -w * .8, .02), C = p(.14, w * .8, .008), D = p(.024, w, .004);
        K.quad(A, B, C, D, GREY); K.quad(D, C, B, A, DARK); }
    });
  }
  for (const s of [-1, 1]) {                       // legs and skids
    for (const x of [-.09, .09]) K.bar([x, -.05, s * .075], [x * 1.25, -.322, s * .19], .007, DARK);
    K.bar([-.17, -.324, s * .19], [.17, -.324, s * .19], .008, DARK);
  }
  part(K, tags, [.09, 0, 0, HEAD], 0, () => {      // camera ball on a yoke
    rodY(K, .09, 0, -.095, -.06, .022, MET, 8); n0 = K.n;
    const R = .058, cy = -.148, rings = []; for (let i = 0; i <= 5; i++) { const t = i / 5 * Math.PI, r = Math.max(.004, R * Math.sin(t)); rings.push(ring(.09, cy + R * Math.cos(t), 0, r, r, 10)); }
    loft(K, rings, LENS); soften(K, n0, -1);
    K.rod('x', .09 + R * .8, .09 + R + .012, 0, cy - .012, .026, MET, 8); K.rod('x', .09 + R + .012, .09 + R + .015, 0, cy - .012, .018, LENS, 8);
  });
  part(K, tags, null, 0, () => { rodY(K, -.07, 0, -.078, -.066, .04, STAT, 10); });                 // the sensor that looks down
  part(K, tags, null, 1, () => {                   // parcel held under the body
    n0 = K.n; const box = [[-.07, .13, .1], [-.09, .17, .118], [-.118, .17, .118], [-.13, .17, .118], [-.285, .17, .118], [-.3, .155, .105]];
    loft(K, box.map(([y, a, b]) => ring(0, y, 0, a, b, 16, 5)), [GREY, GREY, STAT, CER, CER]); cap(K, ring(0, -.3, 0, .155, .105, 16, 5), CER, -1); soften(K, n0, .7);
    for (const s of [-1, 1]) K.box(-.03, .03, -.2, -.06, s * .118, s * .127, MET);
  });
  return finish(K, tags);
}
/** A drone beyond about 30 m: four rotor housings, the body and what hangs under it. */
export function buildDroneFar() {
  const K = new Geo();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(sx * DUCT - .15, sx * DUCT + .15, -.036, .036, sz * DUCT - .15, sz * DUCT + .15, CER);
  K.box(-.19, .19, -.06, .06, -.12, .12, CER); K.box(-.12, .12, -.28, -.06, -.1, .1, GREY, 'Y');
  return finish(K, []);
}

/* ---------- materials ---------- */
const v3 = c => `vec3(${c.map(v => v.toFixed(3)).join(',')})`;
let kit, block, sprite;
/** Every near machine and the far drones. Per unit iA = [wheel or rotor angle, head or brush angle, amber 0..1, variant]. */
export function kitMaterial() {
  if (kit) return kit;
  kit = patch(new THREE.MeshStandardMaterial({ vertexColors: true }), 'bots-kit', {
    vPars: `attribute vec4 aM; attribute vec4 aPiv; attribute float aVar; attribute vec4 iA; varying vec4 vM; varying float vAmber; varying vec3 vLP;
      vec3 btTurn(vec3 p, vec4 piv, vec4 a){ float k=piv.w; if(k<.5) return p;
        if(k<1.5){ float c=cos(a.x), s=sin(a.x); return vec3(p.x*c+p.y*s, p.y*c-p.x*s, p.z); }
        float g = k<2.5 ? a.y : k<3.5 ? a.x : k<4.5 ? -a.x : a.y*(piv.z<0.?-1.:1.);
        float c=cos(g), s=sin(g); return vec3(p.x*c+p.z*s, p.y, p.z*c-p.x*s); }`,
    vertex: 'transformed = aPiv.xyz + btTurn(transformed - aPiv.xyz, aPiv, iA); if(aVar>-.5 && abs(aVar-iA.w)>.5) transformed = vec3(0.); vM=aM; vAmber=iA.z; vLP=position;',
    fPars: 'varying vec4 vM; varying float vAmber; varying vec3 vLP;',
    color: `if(vM.w>.5&&vM.w<1.5) diffuseColor.rgb = mix(${v3(ACCENT)},${v3(AMBER)},vAmber)*.3;
      else if(vM.w>2.5) diffuseColor.rgb *= .9+.2*lnNoise(vec2((vLP.x+vLP.z)*70., vLP.y*9.));`,
    rough: 'roughnessFactor=vM.x; metalnessFactor=vM.y;',
    emissive: `totalEmissiveRadiance = (vM.w>.5&&vM.w<1.5 ? mix(${v3(ACCENT)},${v3(AMBER)},vAmber) : vColor.rgb) * vM.z;`,
  });
  const base = kit.onBeforeCompile;
  kit.onBeforeCompile = sh => { base(sh); sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = btTurn(objectNormal, aPiv, iA);'); };
  return kit;
}
/** Plain boxes: machines too far off for their shape to matter, and the landing pads. iBand = [from, to, glow, taper]: a strip of status light between two heights (-.5 .. .5). */
export function blockMaterial() {
  if (block) return block;
  block = patch(new THREE.MeshStandardMaterial({ roughness: .42 }), 'bots-block', {
    vPars: 'attribute vec3 iCol; attribute vec4 iBand; varying vec3 vCol; varying vec4 vBand;',
    vertex: 'transformed.xz *= mix(1., iBand.w, position.y+.5); vCol=iCol; vBand=vec4(iBand.xyz, position.y);',
    fPars: 'varying vec3 vCol; varying vec4 vBand;',
    color: 'diffuseColor.rgb = vCol;',
    emissive: `totalEmissiveRadiance += ${v3(ACCENT)} * vBand.z * step(vBand.x, vBand.w) * step(vBand.w, vBand.y);`,
  });
  return block;
}
/**
 * Soft discs, one draw for all: iP = [x, y, z, size], iC = [r, g, b, mode]. mode 0: a glow facing the eye (never smaller than a
 * few pixels, so a far machine is a point of light), 1: a glow lying on the ground, 2: a contact shadow (r = strength).
 */
export function spriteMaterial() {
  if (sprite) return sprite;
  sprite = shaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 iP; attribute vec4 iC; varying vec2 vQ; varying vec4 vC; varying float vDist;
      void main(){ vQ=position.xy*2.; vC=iC; vec4 mv;
        if(iC.a<.5){ mv=viewMatrix*vec4(iP.xyz,1.); mv.xy+=position.xy*max(iP.w,-mv.z*.006); }
        else mv=viewMatrix*vec4(iP.xyz+vec3(position.x,0.,position.y)*iP.w,1.);
        vDist=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vDist;
      void main(){ float a=clamp(1.-length(vQ),0.,1.); a*=a;
        gl_FragColor = vC.a>1.5 ? vec4(0.,0.,0.,a*vC.r) : vec4(vC.rgb*a*exp(-vDist/700.),0.); }`,
  });
  return sprite;
}
