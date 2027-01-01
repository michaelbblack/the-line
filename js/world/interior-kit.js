// Parts shared by rooms one can walk into: an interior surface lit by its own openings and lamps, and
// sliding doors. Geometry comes from Skin (luxury-kit.js) in bay-local metres.
//
// Nothing indoors sees the sun's shadow maps, so a room brings its own light. Daylight is the exact
// view a point has of each opening (windows are short stacks of squares); lamps are ceiling coves; corners
// and the space under a gallery are darkened by distance. All of it is worked out per pixel, without shadows.
import * as THREE from 'three';
import { U } from '../core/shared.js';

const f = v => { const s = (+v).toFixed(3); return s; }, v3 = a => `vec3(${a.map(f).join(',')})`;

/**
 * room: { box: [x0, x1, y0, y1, z0, z1], openings: [{ x, y, w, h }] in the front plane z1 (looking to -z),
 * gallery: { y0, y1, z } (a slab from the back wall to z; its underside has lamps of its own) }.
 */
export function roomMaterial(room) {
  const [x0, x1, y0, y1, z0, z1] = room.box, g = room.gallery, parts = [];
  for (const o of room.openings) { const n = Math.max(1, Math.round(o.h / Math.max(o.w, 2.4))); for (let i = 0; i < n; i++) parts.push([o.x, o.y + o.h * (i + .5) / n, o.w * o.h / n]); }
  return new THREE.ShaderMaterial({
    uniforms: { uNight: U.uNight, uSkyAmb: U.uSkyAmb, uBounce: U.uBounce },
    vertexShader: `attribute vec3 color; attribute vec4 aS; varying vec3 vP, vN, vC, vW; varying vec4 vS;
      void main(){ vP = position; vN = normal; vC = color; vS = aS; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uNight; uniform vec3 uSkyAmb; uniform vec4 uBounce; varying vec3 vP, vN, vC, vW; varying vec4 vS;
      const vec3 A = ${v3([x0, y0, z0])}, B = ${v3([x1, y1, z1])};
      vec3 street(){ return mix(uSkyAmb * .42 + uBounce.rgb * .8 + vec3(.10, .085, .065), vec3(.30, .22, .14), uNight); }   // what the openings look out on
      float seen(vec3 p, vec3 n, vec3 c, float area){ vec3 d = c - p; float r2 = dot(d, d); d /= sqrt(r2); return area * max(dot(n, d), 0.) * max(d.z, 0.) / (3.14159 * r2 + area); }
      float under(vec3 p){ return (1. - smoothstep(${f(g.y1 - .2)}, ${f(g.y1)}, p.y)) * (1. - smoothstep(-1.2, 2.2, p.z - ${f(g.z)})); }
      vec3 light(vec3 p, vec3 n){
        float up = n.y * .5 + .5, u = under(p); vec3 day = vec3(0.);
        ${parts.map(p => `day += street() * seen(p, n, ${v3([p[0], p[1], z1])}, ${f(p[2])});`).join('\n        ')}
        vec3 lamp = vec3(1., .86, .68), c = lamp * mix(mix(.20, .52, up), mix(.19, .44, up), u);
        vec3 a = min(p - A, B - p), k = 1. - abs(n); vec3 e = exp(-max(a, 0.) / vec3(.9, .7, .9)) * smoothstep(.2, .8, k);
        float ao = (1. - .34 * e.x) * (1. - .30 * e.y) * (1. - .34 * e.z); return day * 1.1 + c * ao * .88; }
      // the openings and the lit ceiling line mirrored in a polished floor
      vec3 mirror(vec3 p, vec3 r, float rough){ vec3 c = vec3(.10, .085, .065); float s = .05 + rough * 3.;
        ${room.openings.map(o => `if (r.z > .01) { vec2 q = (p + r * ((B.z - p.z) / r.z)).xy; c += street() * .55 * smoothstep(${f(o.w / 2)} + s, ${f(o.w / 2)} - s * .6, abs(q.x - ${f(o.x)})) * smoothstep(${f(o.h / 2)} + s, ${f(o.h / 2)} - s * .6, abs(q.y - ${f(o.y + o.h / 2)})); }`).join('\n        ')}
        return c; }
      void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition), a = vC, l = light(vP + n * .02, n); float rough = vS.x;
        vec2 t = abs(n.y) > .7 ? vP.xz : abs(n.x) > .7 ? vP.zy : vP.xy, w = fwidth(t) + 1e-4;
        if (vS.w > .5) { vec2 j = vS.w < 1.5 ? vec2(1.6, .8) : vec2(2.4, 1.2), q = abs(fract(t / j + .5) - .5) * j; vec2 on = 1. - smoothstep(vec2(.004), vec2(.004) + w * 1.2, q); float fade = 1. - smoothstep(.05, .3, max(w.x, w.y)); a *= 1. - .28 * max(on.x, on.y) * fade; }
        float fr = pow(1. - clamp(dot(-v, n), 0., 1.), 5.), k = (.045 + .6 * fr * (1. - rough)) * (1. - smoothstep(.3, .6, rough));
        vec3 c = a * l + vS.z * a; if (k > .002) c = mix(c, mirror(vP, reflect(v, n), rough), k);
        gl_FragColor = vec4(c, 1.); }`,
  });
}

/** A pair of leaves that slide apart. leaf(e) builds the one on side e (-1, 1) with its closed edge at x = 0. */
export class Slider {
  constructor(travel, leaf) { this.travel = travel; this.open = 0; this.group = new THREE.Group(); this.leaves = [-1, 1].map(e => { const o = leaf(e); this.group.add(o); return o; }); }
  /** Ease towards open (true) or shut; speed: share of the travel a second. */
  update(dt, want, speed = 1.7) { this.open = Math.min(1, Math.max(0, this.open + (want ? dt : -dt) * speed)); const u = this.open * this.open * (3 - 2 * this.open) * this.travel; this.leaves[0].position.x = -u; this.leaves[1].position.x = u; }
}
