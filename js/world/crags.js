// High Crags (bays 608 to 807): granite left standing inside the city, weathered stacks in the garden on the canyon
// floor, and the two thresholds where one leaves the ordinary city and comes back to it. Where things stand is in
// crags-plan.js. The designs, finishes, planting and shops of this stretch follow from themeOf() in js/layout.js.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { THEMES, themeOf } from '../layout.js';
import { patch } from '../core/shared.js';
import { tex } from '../core/assets.js';
import { outcropsOf, torsOf, rockD, footOf } from './crags-plan.js';

const T = THEMES.find(t => t.id === 'crags');
export const views = [
  { id: 'crag-walk', group: 'In the canyon', name: 'High Crags, boulevard', note: 'Granite in the face of the city, juniper and maple', X: 85560, y: 300, z: 27.5, yaw: -42, pitch: 8, hour: 15.6 },
  { id: 'crag-foot', group: 'In the canyon', name: 'High Crags, foot of the granite', note: 'The rock comes down between the shops', X: 85621, y: 300, z: -36, yaw: -32, pitch: 10, hour: 15.6 },
  { id: 'crag-night', group: 'In the canyon', name: 'High Crags at night', note: 'The crag lit from its foot', X: 85560, y: 200, z: 27.5, yaw: -42, pitch: 8, hour: 20.4 },
  { id: 'crag-floor', group: 'In the canyon', name: 'High Crags, canyon floor', note: 'Weathered stacks beside the stream', X: 85700, y: 0, z: 20.5, yaw: -150, pitch: 10, hour: 12.2 },
  { id: 'crag-gate', group: 'In the canyon', name: 'Threshold of High Crags', note: 'Where the ordinary city ends, 85 km inland', X: T.from * BAY - 80, y: 300, z: 36.2, yaw: 5, pitch: 5, hour: 16 },
];

let stone = null;
/** aR: x shade from the joints, y metres above the foot, z 1 on the stacks of the canyon floor. */
function granite() {
  return stone ??= patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, metalness: 0, flatShading: true }), 'crags-granite', {
    uniforms: { tGravel: { value: tex('textures/gravel_light_albedo.webp', { srgb: true }) } },
    vPars: 'attribute vec3 aR; varying vec3 vR;', vertex: 'vR=aR;', fPars: 'varying vec3 vR; uniform sampler2D tGravel; vec3 cgN;',
    color: /* glsl */`{ cgN=normalize(cross(dFdx(vWP),dFdy(vWP))); vec3 a=abs(cgN); a/=a.x+a.y+a.z+1e-4; vec3 p=vec3(mod(vWP.x+uOriginX,1400.),vWP.yz), q=p/2.2; float fp=max(length(dFdx(vWP)),length(dFdy(vWP)));
      vec3 t=texture2D(tGravel,q.zy).rgb*a.x+texture2D(tGravel,q.xz).rgb*a.y+texture2D(tGravel,q.xy).rgb*a.z; vec2 s=a.z>.5?p.xy:a.x>.5?p.zy:p.xz;
      float n=lnFbm(s*.16+3.), m=lnFbm(s*1.3+9.), cry=lnHash(floor(s*46.))*(1.-smoothstep(.008,.03,fp));
      vec3 c=mix(vec3(.255,.222,.208),vec3(.36,.325,.305),smoothstep(.3,.7,n)); c=mix(c,vec3(.165,.168,.175),smoothstep(.52,.74,lnFbm(s*.07+21.))*.7);
      c*=.55+1.15*dot(t,vec3(.33)); c*=.70+.60*m; { vec2 w=s+(lnNoise(s*1.7)-.5)*.5; float k1=abs(lnNoise(w*vec2(.62,.15)+11.)-.5), k2=abs(lnNoise(w*vec2(.21,1.1)+70.)-.5), g1=smoothstep(.42,.62,lnNoise(s*.35+5.)), g2=smoothstep(.55,.72,lnNoise(s*.5+33.)), th=.004+.010*lnNoise(s*2.9), fw=fp*.35;
        float ck=max((1.-smoothstep(th,th*2.2+fw,k1))*g1,(1.-smoothstep(th*.8,th*2.+fw*1.6,k2))*g2*.8); c*=1.-.55*ck*min(1.,.02/(fw+.004)); }
      float gr=lnNoise(s*13.)*.5+lnNoise(s*31.)*.5; c*=mix(1.,.62+.76*gr,1.-smoothstep(.02,.09,fp)); c=mix(c,vec3(.05,.048,.05),step(.80,cry)*.55); c=mix(c,vec3(.50,.42,.39),step(.45,cry)*step(cry,.56)*.5);
      c*=.94+.2*cry;
      float run=smoothstep(.52,.80,lnNoise(vec2((a.z>a.x?p.x:p.z)*.55,p.y*.035))*.7+.3*m)*(1.-a.y); c*=1.-.46*run;                        // where water comes down after rain
      float vein=1.-smoothstep(.02,.05+fp*.5,abs(lnNoise(s*vec2(.11,.19)+40.)-.5)); c=mix(c,vec3(.52,.48,.45),vein*.35);
      c=mix(c,vec3(.34,.36,.19),smoothstep(.55,.74,lnFbm(s*.55+60.))*.17);
      float up=smoothstep(.35,.8,cgN.y); c=mix(c,vec3(.085,.125,.04)*(.7+.8*m),up*smoothstep(.34,.56,lnFbm(p.xz*.8+5.))*.85);
      if(vR.z>.5) c=mix(c,vec3(.07,.10,.035),(1.-smoothstep(.1,1.2,vR.y+m))*.6);
      diffuseColor.rgb=c*vR.x; }`,
    normal: /* glsl */`{ float fp=length(fwidth(vWP)), k=1.-smoothstep(.02,.15,fp); vec3 p=vWP*2.3, q=vWP*9.; vec3 b=(vec3(lnNoise(p.yz),lnNoise(p.zx+7.),lnNoise(p.xy+13.))-.5)*.9+(vec3(lnNoise(q.yz),lnNoise(q.zx+7.),lnNoise(q.xy+13.))-.5)*.8; normal=normalize(normal+(viewMatrix*vec4(b*k,0.)).xyz); }`,
    emissive: /* glsl */`{ float art=lnArt(vWP); vec3 e=lnGlow(vWP.y)*vec3(1.06,1.,.93)*.26*(1.-.78*uNight)+vec3(1.,.80,.60)*art*.06*(1.-.5*uNight);
      if(vR.z<.5) e+=vec3(1.,.62,.32)*art*(.55*exp(-vR.y/7.)+.10*exp(-vR.y/26.))*(.35+.65*clamp(.5-cgN.y,0.,1.));                         // lamps hidden along the foot of the rock wash up it
      totalEmissiveRadiance+=diffuseColor.rgb*e*lnInside(vWP); }`,
  });
}
export const geometryOf = (P, R, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(R), 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };

/** smooth: an even net for a carved wall, not one broken up as granite is. */
export function outcrop(o, step, P, R, I, smooth = false) {
  const nx = Math.ceil((o.x1 - o.x0) / step), ny = Math.ceil((o.y1 - o.y0) / step), D = new Float32Array((nx + 1) * (ny + 1)), at = (i, j) => j * (nx + 1) + i, k0 = P.length / 3, Y = o.level * 100;
  const jig = (i, j, s) => { const h = Math.sin(i * 127.1 + j * 311.7 + o.seed + s * 74.7) * 43758.5; return smooth ? 0 : (h - Math.floor(h) - .5) * .55 * step; };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const edge = !i || !j && o.y0 || i === nx || j === ny, low = !j, x = o.x0 + i * (o.x1 - o.x0) / nx + (edge ? 0 : jig(i, j, 0)), y = o.y0 + j * (o.y1 - o.y0) / ny + (edge || low ? 0 : jig(i, j, 1)), d = edge ? 58 : rockD(o, x, y); D[at(i, j)] = d; P.push(x, Y + y, o.side * d);
  }
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    let s = 0, n = 0; for (const q of [1, 2]) for (const [a, b] of [[q, 0], [-q, 0], [0, q], [0, -q]]) { const u = i + a, w = j + b; if (u >= 0 && w >= 0 && u <= nx && w <= ny) { s += D[at(u, w)]; n++; } }
    R.push(Math.min(1.08, Math.max(.42, .96 + (s / n - D[at(i, j)]) * .16)), j * (o.y1 - o.y0) / ny, 0);                     // deep in a joint it is dark
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = at(i, j), b = a + 1, c = at(i, j + 1), d = c + 1; if (Math.min(D[a], D[b], D[c], D[d]) > 56.5) continue; const q = [k0 + a, k0 + b, k0 + d, k0 + c]; o.side < 0 ? I.push(q[0], q[1], q[2], q[0], q[2], q[3]) : I.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
}
function tor(q, lod, P, R, I) {
  const parts = 2 + q.seed % 3, H = q.h / parts; let y = q.y - .5;
  for (let k = 0; k < parts; k++) {
    const g = new THREE.IcosahedronGeometry(1, lod ? 1 : 3), p = g.attributes.position, s = q.seed + k * 13, rr = q.r * (1 - .17 * k) * (.9 + .2 * Math.abs(Math.sin(s))), hh = H * (k ? 1.12 : 1.3), ox = Math.sin(s * 2.1) * q.r * .16 * k, oz = Math.cos(s * 1.7) * q.r * .16 * k, k0 = P.length / 3, turn = s % 6.28;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), v = p.getY(i), z = p.getZ(i); const m = Math.pow(x ** 4 + v ** 4 + z ** 4, -.25) * .55 + .45; x *= m; v *= m; z *= m;                    // between a ball and a block, as granite weathers
      const b = 1 + .11 * Math.sin(x * 3.1 + s) * Math.cos(z * 2.7 + s * 2) + .06 * Math.sin(v * 7.3 + x * 5 + s * 3) + .035 * Math.sin(z * 13 + v * 11), X = (x * Math.cos(turn) - z * Math.sin(turn) * .8) * b * rr + ox, Z = (x * Math.sin(turn) + z * Math.cos(turn) * .8) * b * rr + oz, Y = y + (v * b * .5 + .5) * hh;
      P.push(q.x + X, Y, q.z + Z); R.push(.62 + .4 * Math.min(1, Math.max(0, v + .9)), Y - q.y, 1); I.push(k0 + i);
    }
    g.dispose(); y += H * .93;
  }
}

// ---- the thresholds: a granite beam over the walk, on one pier, with the name of what lies ahead cut into either face
const NAMES = [['High Crags', 'الجروف العالية'], ['Wadi Ranges', 'سلاسل الوادي'], ['The Scarp', 'المنحدر']], carved = new Map();
/** names: of the stretch itself, of its neighbour to the west and of the one to the east. */
function lettering(names, colour) {
  if (carved.has(names)) return carved.get(names); const c = document.createElement('canvas'); c.width = 1024; c.height = 768; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 768); g.fillStyle = '#fff'; g.textBaseline = 'middle';
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  const draw = () => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 768); g.fillStyle = '#fff'; names.forEach(([en, ar], i) => { const y = i * 256 + 132; g.direction = 'ltr'; g.textAlign = 'left'; g.font = '300 104px Zain, "Helvetica Neue", Arial, sans-serif'; g.fillText(en, 30, y, 520); g.direction = 'rtl'; g.textAlign = 'right'; g.font = '400 112px Zain, "Noto Naskh Arabic", "Geeza Pro", Arial, sans-serif'; g.fillText(ar, 994, y, 420); }); t.needsUpdate = true; };
  draw(); document.fonts?.ready?.then(draw);
  const m = patch(new THREE.MeshStandardMaterial({ color: colour, roughness: .8 }), 'crags-sign', { uniforms: { tCut: { value: t } }, vPars: 'varying vec2 vCu;', vertex: 'vCu=uv;', fPars: 'varying vec2 vCu; uniform sampler2D tCut;',
    color: 'diffuseColor.rgb*=.75+.5*lnFbm(vWP.zy*2.3);', emissive: 'totalEmissiveRadiance+=vec3(1.,.72,.42)*texture2D(tCut,vCu).r*(.55+lnArt(vWP)*1.9);' }); carved.set(names, m); return m;
}
/** The gate at either end of a stretch t, in the given stone. */
export function threshold(i, t, stone, names, colour) {
  const first = i === t.from, x = first ? -67 : 67, P = [], R = [], I = [], sp = [], su = [], sn = [], si = [], solid = [];
  const box = (x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), p = g.attributes.position, k = P.length / 3; for (let n = 0; n < p.count; n++) { P.push(p.getX(n) + (x0 + x1) / 2, p.getY(n) + (y0 + y1) / 2, p.getZ(n) + (z0 + z1) / 2); R.push(1, 9, 0); } I.push(...[...g.index.array].map(q => q + k)); g.dispose(); };
  for (let level = 1; level < 5; level++) for (const s of [-1, 1]) {
    const y = level * 100, a = s * 35.3, b = s * 44, z0 = Math.min(a, b), z1 = Math.max(a, b); box(x - .8, x + .8, y + 4.3, y + 6.7, z0, z1); const p0 = s * 42.9, pa = Math.min(p0, b), pb = Math.max(p0, b); box(x - .8, x + .8, y, y + 4.3, pa, pb); solid.push({ x0: x - .8, x1: x + .8, y0: y, y1: y + 4.3, z0: pa, z1: pb });
    for (const f of [-1, 1]) {                              // the face met walking inland looks west
      const n = f < 0 ? first ? 0 : 2 : first ? 1 : 0, px = x + f * .815, m = (z0 + z1) / 2, hw = 3.9, k = sp.length / 3, l = f < 0 ? m - hw : m + hw, rr = f < 0 ? m + hw : m - hw, v1 = 1 - n / 3, v0 = v1 - 1 / 3;
      sp.push(px, y + 4.5, l, px, y + 4.5, rr, px, y + 6.5, rr, px, y + 6.5, l); su.push(0, v0, 1, v0, 1, v1, 0, v1); for (let q = 0; q < 4; q++) sn.push(f, 0, 0); si.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(sn), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(su), 2)); g.setIndex(si);
  return { meshes: [{ geometry: geometryOf(P, R, I), material: stone, cast: true, receive: true }, { geometry: g, material: lettering(names, colour), cast: false, receive: true }], solid };
}

export function create(ctx) {
  const coarse = ctx.q?.name === 'low' ? 1.7 : ctx.q?.name === 'high' ? 1 : 1.5;
  return { name: 'crags',
    buildVariant(v, lod) {
      if (themeOf(v) !== 'crags') return null; const P = [], R = [], I = [], solid = [], step = [1, 2.2, 4.5, 8][lod] * coarse;
      for (const o of outcropsOf(v)) { outcrop(o, step, P, R, I); const f = footOf(o); if (f) solid.push({ x0: f[0] + 1, x1: f[1] - 1, y0: o.level * 100, y1: o.level * 100 + 12, z0: o.side > 0 ? 42.7 : -58, z1: o.side > 0 ? 58 : -42.7 }); }
      const meshes = [{ geometry: geometryOf(P, R, I), material: granite(), cast: lod < 2, receive: true }];
      if (lod < 3) { const p = [], r = [], i = []; for (const q of torsOf(v)) { tor(q, lod, p, r, i); solid.push({ x0: q.x - q.r * .75, x1: q.x + q.r * .75, y0: -2, y1: q.y + q.h, z0: q.z - q.r * .75, z1: q.z + q.r * .75 }); } if (p.length) meshes.push({ geometry: geometryOf(p, r, i), material: granite(), cast: lod < 2, receive: true }); }
      return { meshes, solid };
    },
    buildBay: (i, lod) => lod < 2 && (i === T.from || i === T.to) ? threshold(i, T, granite(), NAMES, 0x3b3835) : null };
}
