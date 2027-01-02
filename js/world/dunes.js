// Dune Plateau (bays 915 to 1129): walls carved by the wind, shade sails over the canyon, wind towers in the garden on its
// floor, screens of pierced timber before the windows, and the gate at either end. Where things stand is in dunes-plan.js and
// crags-plan.js. The designs, finishes, planting and shops of this stretch follow from themeOf() in js/layout.js.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { THEMES, themeOf } from '../layout.js';
import { rng } from '../core/rng.js';
import { patch } from '../core/shared.js';
import { outcropsOf, footOf } from './crags-plan.js';
import { outcrop, geometryOf, threshold } from './crags.js';
import { massing, USE } from './buildings-layout.js';
import { sailsOf, windTowersOf } from './dunes-plan.js';

const T = THEMES.find(t => t.id === 'dunes');
const NAMES = [['Dune Plateau', 'هضبة الكثبان'], ['The Scarp', 'المنحدر'], ['East End', 'الطرف الشرقي']];
const group = 'In the canyon';
export const views = [
  { id: 'dune-walk', group, name: 'Dune Plateau, boulevard', note: 'Earth walls, palms and sails over the canyon', X: 129640, y: 200, z: -28, yaw: 140, pitch: 12, hour: 11 },
  { id: 'dune-carved', group, name: 'Dune Plateau, carved wall', note: 'An earth wall worn smooth between the shops', X: 128803, y: 200, z: -36, yaw: -36, pitch: 14, hour: 11 },
  { id: 'dune-night', group, name: 'Dune Plateau at night', note: 'Lamps behind pierced screens', X: 128800, y: 200, z: 27.5, yaw: -42, pitch: 8, hour: 20.4 },
  { id: 'dune-floor', group, name: 'Dune Plateau, canyon floor', note: 'Date palms, raked sand and wind towers', X: 128098, y: 0, z: 20, yaw: -60, pitch: 16, hour: 11 },
  { id: 'dune-gate', group, name: 'Threshold of Dune Plateau', note: 'Where the high sand begins, 128 km inland', X: T.from * BAY - 80, y: 300, z: 36.2, yaw: 5, pitch: 5, hour: 16 },
];

// light that reaches everything here, as on the buildings: the sky slot by day, lamps by night
const GLOW = 'vec3 e=lnGlow(vWP.y)*vec3(1.06,1.,.90)*.27*(1.-.78*uNight)+vec3(1.,.78,.55)*art*.07*(1.-.5*uNight);';
let earth, cloth, timber;
/** aR: x shade, y metres above the foot, z 0 carved wall, 1 plaster, 2 dark opening, 3 timber. */
function carved() {
  return earth ??= patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, metalness: 0 }), 'dunes-earth', {
    vPars: 'attribute vec3 aR; varying vec3 vR;', vertex: 'vR=aR;', fPars: 'varying vec3 vR; vec3 dnB;',
    color: /* glsl */`{ vec3 p=vec3(mod(vWP.x+uOriginX,1400.),vWP.yz); float fp=max(length(dFdx(vWP)),length(dFdy(vWP))), fine=1.-smoothstep(.04,.2,fp); dnB=vec3(0.);
      vec2 s=vec2(p.x+p.z*.7,p.y); float n=lnNoise(s*.5), m=lnNoise(s*2.7+9.); vec3 c;
      if(vR.z<.5){                                                       // beds of old sand, sinking and swelling along the wall
        float y=p.y+2.6*lnNoise(vec2(p.x*.045,p.y*.03)+3.)+.5*lnNoise(vec2(p.x*.19,p.y*.3)), b=y/.62+1.2*lnNoise(vec2(y*.23,1.)), i=floor(b), f=b-i, h=lnHash(vec2(i,7.)), h1=lnHash(vec2(i+1.,7.)), k=mix(h,h1,smoothstep(.72,1.,f));
        float big=lnNoise(vec2(y*.13,5.)); c=mix(vec3(.63,.385,.245),vec3(.79,.585,.415),.55*k+.45*big); c=mix(c,vec3(.83,.71,.56),smoothstep(.84,.95,k)*.6); c=mix(c,vec3(.50,.27,.165),(1.-smoothstep(.04,.13,k))*.55);
        float fb=abs(fract(y*4.7+.4*m)-.5)*2.; c*=1.-.13*smoothstep(.55,.95,fb)*(1.-smoothstep(.04,.14,fp)); c*=.90+.20*n; c*=.95+.10*mix(.5,m,fine); dnB=vec3(0.,(fb-.5)*.10*fine+(k-.5)*.05,0.);
      } else if(vR.z<1.5){ c=mix(vec3(.66,.50,.355),vec3(.80,.665,.50),n); c*=.93+.13*lnHash(vec2(floor(p.y/1.1+.15*n),3.)); c*=.94+.12*mix(.5,lnNoise(s*vec2(8.,15.)),fine); dnB=(vec3(lnNoise(p.yz*1.3),lnNoise(p.zx*1.3),lnNoise(p.xy*1.3))-.5)*.14; }
      else if(vR.z<2.5) c=vec3(.045,.032,.024); else c=vec3(.30,.20,.125)*(.75+.5*lnNoise(vec2(s.x*1.1,s.y*9.)));
      diffuseColor.rgb=c*vR.x; }`,
    normal: 'normal=normalize(normal+(viewMatrix*vec4(dnB,0.)).xyz);',
    emissive: /* glsl */`{ float art=lnArt(vWP); ${GLOW}
      if(vR.z<1.5) e+=vec3(1.,.66,.38)*art*(vR.z<.5?1.:mix(.16,.5,uNight))*(.50*exp(-vR.y/7.)+.09*exp(-vR.y/26.)); vec3 add=diffuseColor.rgb*e; if(vR.z>1.5&&vR.z<2.5) add+=vec3(1.,.56,.24)*art*.35*exp(-fract(vR.y)*2.);
      totalEmissiveRadiance+=add*lnInside(vWP); }`,
  });
}
/** Cloth: uv across the sail, aC its colour and weave. Light comes through, so the side away from the sun glows. */
function canvas() {
  return cloth ??= patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0, side: THREE.DoubleSide }), 'dunes-sail', {
    vPars: 'attribute vec4 aC; varying vec4 vC4; varying vec2 vSu;', vertex: 'vC4=aC; vSu=uv;', fPars: 'varying vec4 vC4; varying vec2 vSu;',
    color: /* glsl */`{ float f=fwidth(vSu.x)*18., e=min(min(vSu.x,1.-vSu.x),min(vSu.y,1.-vSu.y)), st=vC4.w; vec3 c=vC4.rgb;
      float s=vSu.y*18., seam=(1.-smoothstep(.02,.03+f,abs(fract(s/2.)-.5)*2.))*min(1.,.06/(f+.01));
      if(st>.5&&st<1.5) c=mix(c,vec3(.80,.71,.56),smoothstep(.5-f*.5,.5+f*.5,abs(fract(s*.5)-.5)*2.));                                              // broad stripes
      else if(st>1.5&&st<2.5){ float q=abs(fract(s*.25)-.5)*4.; c=mix(c,vec3(.36,.11,.07),(1.-smoothstep(.10,.12+f,abs(q-1.)))*.85); }                 // a pair of narrow ones
      else if(st>2.5){ float z=abs(fract(vSu.x*12.)-.5), b=1.-smoothstep(.0,.02+f*.04,abs(vSu.y-.5)-.07-z*.05); c=mix(c,vec3(.78,.69,.55),b*.9); }      // a woven band of teeth along the middle
      c*=1.-.22*seam; c*=1.-.25*(1.-smoothstep(.006,.016,e)); c*=.94+.12*lnNoise(vSu*vec2(7.,9.)+vC4.r*40.); diffuseColor.rgb=c; }`,
    emissive: /* glsl */`{ float art=lnArt(vWP); ${GLOW} e+=uSunColor*max(uSunDir.y,0.)*.055*(1.-uNight)*smoothstep(0.,300.,vWP.y+120.)+vec3(1.,.70,.42)*art*.10; totalEmissiveRadiance+=diffuseColor.rgb*e*lnInside(vWP); }`,
  });
}
/** Pierced timber before a window: uv in metres, aC = pattern, seed, width, height. The holes are painted, dark by day and warm by night. */
function lattice() {
  return timber ??= patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, metalness: 0 }), 'dunes-screen', {
    vPars: 'attribute vec4 aC; varying vec4 vC4; varying vec2 vSu;', vertex: 'vC4=aC; vSu=uv;', fPars: 'varying vec4 vC4; varying vec2 vSu; float dnH, dnL;',
    color: /* glsl */`{ vec2 m=vSu; float f=max(length(dFdx(m)),length(dFdy(m))), k=vC4.x, fr=min(min(m.x,vC4.z-m.x),min(m.y,vC4.w-m.y)), d=1.;
      vec2 bayS=vec2(vC4.z/max(1.,floor(vC4.z/2.6+.5)),vC4.w/max(1.,floor(vC4.w/3.5+.5))), b=mod(m,bayS); fr=min(fr,min(min(b.x,bayS.x-b.x),min(b.y,bayS.y-b.y))+.04);
      if(k<.5){ vec2 q=abs(fract(m/.62)-.5)*.62; d=max(max(q.x,q.y)*1.0,(q.x+q.y)*.7071)-.20; d=min(d,max(abs(.31-q.x),abs(.31-q.y))-.07); }                     // octagons, a small square between them
      else if(k<1.5){ vec2 q=vec2(m.x+m.y,m.x-m.y)/.52; q=abs(fract(q)-.5); d=(max(q.x,q.y)-.36)*.37; }                                                           // crossed laths
      else if(k<2.5){ vec2 g=vec2(.58,.50), q=m/g; q.x+=.5*mod(floor(q.y),2.); q=fract(q)-.5; q*=g; d=max(abs(q.x)*1.05-(.20-(q.y+.2)*.48),abs(q.y)-.19); }        // triangles
      else if(k<3.5){ vec2 q=abs(fract(m/.74)-.5)*.74; float a=max(q.x,q.y)-.19, c2=(q.x+q.y)*.7071-.19; d=min(a,c2); d=max(d,-(length(q)-.11)); d=max(d,.0-(length(q)-.06)*-1.-.5); } // eight-pointed stars, a boss in each
      else { vec2 q=m/vec2(.16,1.15); q.y+=.5*mod(floor(q.x),2.); q=abs(fract(q)-.5)*vec2(.16,1.15); d=max(q.x-.048,q.y-.50); }                                     // upright turned bars
      d=max(d,.10-fr); float open=(1.-smoothstep(-.006-f*.6,.006+f*.6,d)), mean=k<.5?.47:k<1.5?.5:k<2.5?.27:k<3.5?.42:.52; open=mix(open,mean*step(.1,fr),smoothstep(.10,.30,f)); dnH=open;
      float h=lnHash(floor(m/bayS)+vC4.y), g=lnNoise(vec2(m.x*1.1,m.y*13.)+vC4.y); dnL=(step(.35,h)*(.3+.7*fract(h*17.)))*(.55+.45*b.y/bayS.y);
      vec3 c=mix(vec3(.335,.205,.115),vec3(.50,.335,.20),fract(vC4.y*.37))*(.78+.44*g); c*=1.+.35*(1.-smoothstep(.0,.03+f,abs(d-.015)))*(1.-smoothstep(.02,.12,f)); diffuseColor.rgb=mix(c,vec3(.035,.026,.02),open); }`,
    emissive: /* glsl */`{ float art=lnArt(vWP); ${GLOW} totalEmissiveRadiance+=(diffuseColor.rgb*e+vec3(1.,.60,.28)*dnH*dnL*(.03+.75*art))*lnInside(vWP); }`,
  });
}

/** Collects quads with uv and the four numbers of aC. */
class Sheets {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  quad(a, b, c, d, n, uv, k) { const i = this.P.length / 3; this.P.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) { this.N.push(...n); this.C.push(...k); } this.U.push(...uv); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  done() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['aC', this.C, 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); g.setIndex(this.I); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
}
/** Solid pieces in the earth material. */
class Earth {
  constructor() { this.P = []; this.R = []; this.I = []; }
  /** A block between two rectangles at heights y0 and y1: [x0, x1, z0, z1] each, faces apart so edges stay sharp. */
  block(y0, a, y1, b, mat, foot = 0, shade = 1) {
    const v = (q, y) => [[q[0], y, q[2]], [q[1], y, q[2]], [q[1], y, q[3]], [q[0], y, q[3]]], A = v(a, y0), B = v(b, y1), face = (...p) => { const k = this.P.length / 3; for (const q of p) { this.P.push(...q); this.R.push(shade, q[1] - foot, mat); } this.I.push(k, k + 2, k + 1, k, k + 3, k + 2); };
    face(A[0], A[1], B[1], B[0]); face(A[1], A[2], B[2], B[1]); face(A[2], A[3], B[3], B[2]); face(A[3], A[0], B[0], B[3]); face(B[0], B[1], B[2], B[3]); face(A[3], A[2], A[1], A[0]);
  }
  /** A bar of square section from a to b. */
  bar(a, b, w, mat) { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(), u = new THREE.Vector3(0, 1, 0).cross(d).normalize().multiplyScalar(w), v = d.clone().cross(u), c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => u.clone().multiplyScalar(i).addScaledVector(v, j)), k = this.P.length / 3;
    for (const e of [a, b]) for (const o of c) { this.P.push(e[0] + o.x, e[1] + o.y, e[2] + o.z); this.R.push(1, 5, mat); } for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.I.push(k + i, k + j, k + 4 + j, k + i, k + 4 + j, k + 4 + i); } }
  get any() { return this.I.length > 0; }
  mesh(cast) { return { geometry: geometryOf(this.P, this.R, this.I), material: carved(), cast, receive: true }; }
}

const HUES = [[.78, .67, .50], [.72, .45, .24], [.60, .25, .145], [.80, .73, .60], [.70, .52, .28], [.52, .35, .24]];
function sail(s, lod, W, E) {
  const n = [10, 6, 3][lod], [A, B, C, D] = s.p, k0 = W.P.length / 3, col = [...HUES[s.hue], [0, 1, 0, 2, 3][s.seed % 5]], at = (u, v) => {                       // edges cut in towards the middle, so the cloth hangs taut from its corners
    const a = u + (.5 - u) * .30 * 4 * v * (1 - v) * Math.abs(2 * u - 1), b = v + (.5 - v) * .30 * 4 * u * (1 - u) * Math.abs(2 * v - 1); return [0, 1, 2].map(i => (A[i] * (1 - a) + B[i] * a) * (1 - b) + (D[i] * (1 - a) + C[i] * a) * b); };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n, p = at(u, v), e = .01, du = at(u + e, v), dv = at(u, v + e), a = new THREE.Vector3(du[0] - p[0], du[1] - p[1], du[2] - p[2]), b = new THREE.Vector3(dv[0] - p[0], dv[1] - p[1], dv[2] - p[2]), q = b.cross(a).normalize(); W.P.push(...p); W.N.push(q.x, q.y, q.z); W.U.push(u, v); W.C.push(...col); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = k0 + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; W.I.push(a, c, b, b, c, d); }
  if (lod < 2) s.p.forEach((p, i) => { const z = s.tie[i]; E.bar(p, [p[0] + (i === 0 || i === 3 ? -1.5 : 1.5), p[1] + 3.2, z], .035, 3); E.bar([p[0], p[1] - .5, p[2]], [p[0], p[1] + .5, p[2]], .09, 3); });
}

/** Four kinds of wind tower, each with its own shaft, vents and crown; height, girth and banding differ from one to the next. */
function windTower(t, lod, E) {
  const r = rng(t.seed, 5), R = t.r, y = t.y - .6, foot = t.y, H = t.h, head = H * r.range(.26, .36), slim = r.range(.72, .86), q = (w, d = w) => [t.x - w, t.x + w, t.z - d, t.z + d], base = H - head, top = y + .6 + H;
  E.block(y, q(R * 1.22), y + 1.5, q(R * 1.14), 1, foot, .92); E.block(y + 1.5, q(R), y + base, q(R * slim), 1, foot); const w = R * slim;
  const side = (fn) => { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) fn((u, v, d, hu, hv, mat) => { const a = dx ? [t.x + dx * d - .0 - Math.abs(dx) * .11, t.x + dx * d + Math.abs(dx) * .11, t.z + u - hu, t.z + u + hu] : [t.x + u - hu, t.x + u + hu, t.z + dz * d - .11, t.z + dz * d + .11]; E.block(v - hv, a, v + hv, a, mat, foot); }); };
  if (lod > 1) { E.block(y + base, q(w * .97), top, q(w * .97), 1, foot, .8); return; }
  const core = w * .74, n = [3, 5, 2, 4][t.kind], y0 = y + base, hh = top - y0;
  E.block(y0, q(core), top, q(core), 2, foot); const c = w * 1.06; E.block(y0 - .25, q(c), y0 + .25, q(c), 1, foot); E.block(top - .2, q(c), top + .45, q(c), 1, foot);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = t.x + a * w * .86, z = t.z + b * w * .86, e = w * .15, k = [x - e, x + e, z - e, z + e]; E.block(y0, k, top, k, 1, foot); }                                        // corner posts
  side(put => { for (let i = 1; i < n; i++) put((i / n - .5) * w * 1.5, (y0 + top) / 2, w * .9, w * (t.kind === 1 ? .035 : .06), hh / 2, 1); if (t.kind === 0 || t.kind === 3) put(0, y0 + hh * .52, w * .88, w * .74, .12, 1); if (t.kind === 2) for (const v of [.3, .55, .8]) put(0, y0 + hh * v, w * .88, w * .74, .09, 3); });
  if (t.kind === 1) for (const a of [-1, 1]) for (let i = 0; i < 4; i++) for (const ax of [0, 1]) { const u = (i / 3 - .5) * w * 1.3, v = top - hh - 1.1; ax ? E.bar([t.x + u, v, t.z + a * w * .9], [t.x + u, v, t.z + a * (w + .75)], .06, 3) : E.bar([t.x + a * w * .9, v, t.z + u], [t.x + a * (w + .75), v, t.z + u], .06, 3); }
  // the crown: teeth, a stepped cap, corner horns or a plain lip with poles across
  if (t.kind === 0) side(put => { for (let i = 0; i < 4; i++) { const u = ((i + .5) / 4 - .5) * w * 1.9; put(u, top + .75, c - .14, w * .17, .3, 1); put(u, top + 1.2, c - .14, w * .08, .18, 1); } });
  else if (t.kind === 1) { E.block(top + .45, q(w * .78), top + 1.2, q(w * .7), 1, foot); E.block(top + 1.2, q(w * .45), top + 1.9, q(w * .38), 1, foot); }
  else if (t.kind === 2) for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = t.x + a * w * .84, z = t.z + b * w * .84, e = w * .2; E.block(top + .45, [x - e, x + e, z - e, z + e], top + 1.9, [x - .04, x + .04, z - .04, z + .04], 1, foot); }
  else for (const u of [-.5, 0, .5]) E.bar([t.x - w * 1.35, top + .2, t.z + u * w], [t.x + w * 1.35, top + .2, t.z + u * w], .07, 3);
  // bands cut into the shaft
  if (!lod) { const m = r.int(1, 3); for (let i = 0; i < m; i++) { const f = .35 + .45 * (i + r()) / m, ww = R + (w - R) * f; side(put => { const k = [3, 5, 4][i % 3]; for (let j = 0; j < k; j++) put(((j + .5) / k - .5) * ww * 1.5, y + 1.5 + (base - 1.5) * f, ww - .085, ww * .55 / k * (t.kind === 2 ? .5 : 1), t.kind === 3 ? .5 : .24, 2); }); } }
}

/** Boxes of pierced timber before some of the windowed faces, each to its own pattern and size. */
export function screensOf(v) {
  const out = []; for (const L of massing(v).levels) for (const c of L.cells) {
    if (c.fixed || ![USE.HOME, USE.GLASS, USE.OFFICE, USE.STUDIO].includes(c.use) || c.d > 54) continue; const r = rng(c.r, 919), w = c.x1 - c.x0, h = c.y1 - c.y0; if (w < 4.5 || h < 4.5 || !r.chance(.62)) continue;
    const whole = r.chance(.3) && w < 16 && h < 16, sw = whole ? w - .7 : Math.min(w - .7, r.range(3.2, 9)), sh = whole ? h - .8 : Math.min(h - .8, 3.5 * r.int(1, 4) - .3), x = c.x0 + .35 + (w - .7 - sw) * r(), y = c.y0 + .4 + (h - .8 - sh) * r();
    out.push({ k: L.k, side: L.side, x0: x, x1: x + sw, y0: y, y1: y + sh, d: c.d - r.pick([1.2, 1.7, 2.4]), back: c.d + .1, kind: r.int(0, 4), seed: r.int(0, 99) });
  }
  return out;
}
function screen(q, lod, W) {
  const s = q.side, y0 = q.k * 100 + q.y0, y1 = q.k * 100 + q.y1, w = q.x1 - q.x0, h = y1 - y0, d = q.d * s, b = q.back * s, a = s > 0 ? q.x1 : q.x0, c = s > 0 ? q.x0 : q.x1, k = [q.kind, q.seed, w, h], t = Math.abs(b - d), kt = [q.kind, q.seed, t, h];
  W.quad([a, y0, d], [c, y0, d], [c, y1, d], [a, y1, d], [0, 0, -s], [0, 0, w, 0, w, h, 0, h], k); if (lod > 1) return;
  for (const [x, n] of [[q.x0, -1], [q.x1, 1]]) { const f = n * s > 0; W.quad([x, y0, f ? b : d], [x, y0, f ? d : b], [x, y1, f ? d : b], [x, y1, f ? b : d], [n, 0, 0], [0, 0, t, 0, t, h, 0, h], kt); }
  const plain = [0, q.seed, .1, .1];                                     // top and bottom boards
  W.quad([a, y1, d], [c, y1, d], [c, y1, b], [a, y1, b], [0, 1, 0], [0, 0, .1, 0, .1, .1, 0, .1], plain); W.quad([c, y0, d], [a, y0, d], [a, y0, b], [c, y0, b], [0, -1, 0], [0, 0, .1, 0, .1, .1, 0, .1], plain);
}

export function create(ctx) {
  const coarse = ctx.q?.name === 'low' ? 1.7 : ctx.q?.name === 'high' ? 1 : 1.4;
  return { name: 'dunes',
    buildVariant(v, lod) {
      if (themeOf(v) !== 'dunes') return null; const P = [], R = [], I = [], solid = [], step = [1.1, 2.2, 4.5, 8][lod] * coarse, meshes = [];
      for (const o of outcropsOf(v)) { outcrop(o, step, P, R, I, true); const f = footOf(o); if (f) solid.push({ x0: f[0] + 1, x1: f[1] - 1, y0: o.level * 100, y1: o.level * 100 + 12, z0: o.side > 0 ? 42.7 : -58, z1: o.side > 0 ? 58 : -42.7 }); }
      if (P.length) meshes.push({ geometry: geometryOf(P, R, I), material: carved(), cast: lod < 2, receive: true });
      if (lod < 3) {
        const E = new Earth(), W = new Sheets(), L = new Sheets(); for (const s of sailsOf(v)) sail(s, lod, W, E); for (const q of screensOf(v)) screen(q, lod, L);
        for (const t of windTowersOf(v)) { windTower(t, lod, E); solid.push({ x0: t.x - t.r * 1.22, x1: t.x + t.r * 1.22, y0: -2, y1: t.y + t.h, z0: t.z - t.r * 1.22, z1: t.z + t.r * 1.22 }); }
        if (E.any) meshes.push(E.mesh(lod < 2)); if (W.I.length) meshes.push({ geometry: W.done(), material: canvas(), cast: lod < 2, receive: true }); if (L.I.length) meshes.push({ geometry: L.done(), material: lattice(), cast: false, receive: true });
      }
      return { meshes, solid };
    },
    buildBay: (i, lod) => lod < 2 && (i === T.from || i === T.to) ? threshold(i, T, carved(), NAMES, 0x8a6440) : null };
}
