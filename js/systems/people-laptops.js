// The laptops on the cafe tables, each with a cup beside it. One shape drawn once for all; lid, stickers, what is on the screen
// and the cup come from a number of its own, so that no two in view are alike.
import * as THREE from 'three';
import { patch } from '../core/shared.js';

const CAP = 72, FAR = 46;
/** Origin: the middle of the keyboard, on the table. The one who types sits at -z. aPart: 0 body 1 keys 2 screen 3 back of the lid 4 cup 5 its lid; aFace: metres on that face. */
function shape() {
  const P = [], N = [], A = [], I = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const quad = (p, part, uv) => { const o = P.length / 3; n.crossVectors(a.fromArray(p[1]).sub(b.fromArray(p[0])), new THREE.Vector3().fromArray(p[3]).sub(b)).normalize(); p.forEach((q, i) => { P.push(...q); N.push(n.x, n.y, n.z); A.push(part, ...(uv ? uv[i] : [0, 0])); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const w = .155, d = .108, h = .014, U = [[-w, 0], [w, 0], [w, .205], [-w, .205]];
  quad([[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]], 1, [[-w, d], [w, d], [w, -d], [-w, -d]]);
  quad([[-w, .002, -d], [-w, h, -d], [w, h, -d], [w, .002, -d]], 0); quad([[w, .002, d], [w, h, d], [-w, h, d], [-w, .002, d]], 0); quad([[w, .002, -d], [w, h, -d], [w, h, d], [w, .002, d]], 0); quad([[-w, .002, d], [-w, h, d], [-w, h, -d], [-w, .002, -d]], 0);
  const t = .32, up = [Math.cos(t), Math.sin(t)], L = .205, at = (x, v, e) => [x, h + up[0] * v + up[1] * -e, d + up[1] * v + up[0] * e];      // leaning back
  quad([at(w, 0, 0), at(-w, 0, 0), at(-w, L, 0), at(w, L, 0)], 2, U); quad([at(-w, 0, .006), at(w, 0, .006), at(w, L, .006), at(-w, L, .006)], 3, U);
  quad([at(-w, L, 0), at(-w, L, .006), at(w, L, .006), at(w, L, 0)], 0); for (const s of [-1, 1]) { const q = [at(s * w, 0, 0), at(s * w, L, 0), at(s * w, L, .006), at(s * w, 0, .006)]; quad(s > 0 ? q : q.reverse(), 0); }
  const cx = .215, cz = .03, k = 10, ring = [[.027, 0], [.036, .088], [.038, .089], [.036, .1], [0, .101]];
  for (let r = 0; r < ring.length - 1; r++) for (let j = 0; j < k; j++) { const p = (q, c) => [cx + Math.cos(q / k * 6.2832) * ring[c][0], ring[c][1], cz + Math.sin(q / k * 6.2832) * ring[c][0]]; quad([p(j + 1, r), p(j, r), p(j, r + 1), p(j + 1, r + 1)], r ? 5 : 4, [[j + 1, ring[r][1]], [j, ring[r][1]], [j, ring[r + 1][1]], [j + 1, ring[r + 1][1]]]); }
  const g = new THREE.BufferGeometry(); for (const [name, v] of [['position', P], ['normal', N], ['aPart', A]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(v), 3)); g.setIndex(I); return g;
}
const LID = [[.62, .63, .65], [.20, .21, .23], [.055, .06, .065], [.60, .53, .44], [.09, .13, .20], [.66, .67, .68]];

export function createLaptops(ctx) {
  const g = shape(), look = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); look.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iLap', look);
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0 }), 'ppl-laptop', {
    vPars: 'attribute vec3 aPart; attribute vec4 iLap; varying vec3 vPart; varying vec4 vLap;', vertex: 'vPart = aPart; vLap = iLap;',
    fPars: /* glsl */`varying vec3 vPart; varying vec4 vLap; vec3 lpGlow;
      float lpH(float n){ return fract(sin(n * 12.9898 + vLap.w * 78.233) * 43758.5453); }
      vec3 lpInk(float h){ return .12 + .78 * clamp(abs(fract(h + vec3(0., .67, .33)) * 6. - 3.) - 1., 0., 1.); }`,
    color: /* glsl */`{ vec3 c = vLap.rgb; lpGlow = vec3(0.); vec2 q = vPart.yz; float p = vPart.x, fp = fwidth(q.x) + .0004;
      if (p > 4.5) c = lpH(3.) < .5 ? vec3(.85) : vec3(.05);
      else if (p > 3.5) { c = lpH(3.) < .45 ? vec3(.78, .74, .68) : lpInk(lpH(4.)) * .55; if (q.y > .03 && q.y < .06) c *= .55; }
      else if (p > 2.5) {      // stickers, no two sets the same
        for (int i = 0; i < 9; i++) { float k = float(i) * 7.; if (lpH(k + 1.) > .2 + lpH(99.) * .7) continue; vec2 o = vec2(mix(-.125, .125, lpH(k + 2.)), mix(.03, .175, lpH(k + 3.))); float an = (lpH(k + 4.) - .5) * .9, R = mix(.014, .032, lpH(k + 5.)); vec2 e = mat2(cos(an), -sin(an), sin(an), cos(an)) * (q - o);
          float kind = lpH(k + 6.), asp = mix(.45, 1., lpH(k + 7.)), ang = atan(e.y, e.x), D = kind < .4 ? length(e) - R : kind < .75 ? max(abs(e.x), abs(e.y) / asp) - R : length(e) - R * (.78 + .22 * cos(ang * floor(5. + 4. * lpH(k + 8.))));
          vec3 ink = lpInk(lpH(k + 9.)), ground = lpH(k + 10.) < .4 ? vec3(.86) : lpH(k + 10.) < .6 ? vec3(.04) : lpInk(lpH(k + 11.)) * .7; float in1 = lpH(k + 12.) < .5 ? step(abs(D + R * .5), R * .16) : step(abs(e.y / asp + R * .2 * sin(e.x / R * 4.)), R * .22) * step(D, -R * .22);
          vec3 s = mix(ground, ink, in1); s = mix(vec3(.88), s, smoothstep(0., -.0016, D + .0014)); c = mix(c, s, smoothstep(fp, 0., D)); } }
      else if (p > 1.5) {      // what they are at: code, a sheet, a drawing board, faces on a call, a page of text
        vec2 s = vec2(q.x / .147, (q.y - .105) / .092); c = vec3(.01); if (max(abs(s.x), abs(s.y)) < 1.) { float w = floor(lpH(20.) * 5.), line = floor((s.y + 1.) * 11.), u = s.x * .5 + .5; vec3 g;
          if (w < 1.) { float ind = floor(lpH(line + 30.) * 4.) * .06 + .08, len = .15 + .6 * lpH(line + 60.); g = vec3(.012, .016, .03) + lpInk(lpH(line + 90.) * .6 + .3) * .55 * step(ind, u) * step(u, ind + len) * step(.35, fract((s.y + 1.) * 11.)) * step(.18, fract(u * 17. + line * .3)); }
          else if (w < 2.) { vec2 cell = fract(vec2(u * 7., (s.y + 1.) * 8.)); g = vec3(.80) - .25 * step(min(cell.x, cell.y), .07); g = mix(g, lpInk(lpH(5.)), .55 * step(lpH(floor(u * 7.) + line * 3.), .18)); }
          else if (w < 3.) { g = vec3(.20); vec2 m = s - vec2(.1, 0.); g = mix(g, vec3(.85), step(max(abs(m.x) * 1.3, abs(m.y)), .7)); g = mix(g, lpInk(lpH(6.)), step(length(m - vec2(.1, .1)), .32)); g = mix(g, lpInk(lpH(7.)), step(max(abs(m.x + .2), abs(m.y + .25)), .2)); }
          else if (w < 4.) { vec2 t = fract(vec2(u * 3., s.y + 1.)) - .5, id = floor(vec2(u * 3., s.y + 1.)); g = .12 + .35 * lpInk(lpH(id.x + id.y * 3. + 40.)); g = mix(g, mix(vec3(.55, .36, .25), vec3(.80, .58, .45), lpH(id.x + id.y * 3. + 50.)), step(length(t - vec2(0., .08)), .17) + step(length(t - vec2(0., -.42)), .3)); g *= step(max(abs(t.x), abs(t.y)), .47); }
          else { g = vec3(.86); float len = .55 + .3 * lpH(line + 70.); g = mix(g, vec3(.15), .7 * step(.5, fract((s.y + 1.) * 11.)) * step(.14, u) * step(u, .14 + len) * step(lpH(line + 80.), .85)); }
          lpGlow = g * (gl_FrontFacing ? 1. : 0.); } }
      else if (p > .5) { vec2 k = vec2(q.x / .0195, (q.y - .012) / .0195); if (abs(q.x) < .137 && q.y > -.012 && q.y < .088) { vec2 f = abs(fract(k) - .5); c = mix(c * .55, vec3(.025), step(max(f.x, f.y), .42)); } else if (abs(q.x) < .045 && q.y < -.026 && q.y > -.092) c *= .82; }
      diffuseColor.rgb = c; }`,
    emissive: 'totalEmissiveRadiance += lpGlow * .55;',
  });
  const mesh = new THREE.InstancedMesh(g, mat, CAP); mesh.count = 0; mesh.frustumCulled = false; mesh.visible = false; mesh.raycast = () => {}; mesh.receiveShadow = true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ctx.scene.add(mesh); let n = 0;
  return {
    begin() { n = 0; },
    /** On the table at (x, y, z) in the scene, for somebody who faces `yaw`. id: whose it is. */
    add(x, y, z, yaw, id, cam) { if (n >= CAP || Math.hypot(x - cam.x, y - cam.y, z - cam.z) > FAR) return; const m = mesh.instanceMatrix.array, o = n * 16, c = Math.cos(yaw), s = Math.sin(yaw), l = LID[id % LID.length], q = .88 + (id >>> 3) % 7 * .03; m.fill(0, o, o + 16); m[o] = c; m[o + 2] = -s; m[o + 5] = 1; m[o + 8] = s; m[o + 10] = c; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1; look.array.set([l[0] * q, l[1] * q, l[2] * q, (id % 9973) / 9973], n * 4); n++; },
    end() { mesh.count = n; mesh.visible = n > 0; if (n) for (const a of [mesh.instanceMatrix, look]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } },
    mesh,
  };
}
