// Geometry writers for the luxury quarter. Everything is written in bay-local metres
// (x from -70 to 70, y absolute, z signed) and merged into one mesh per material.
//   Skin: opaque surfaces. Each vertex carries its colour and aS = (roughness, metalness, glow, kind),
//         where kind picks the fine surface pattern in luxury-materials.js (KIND below).
//   Glass: shop windows. Each pane carries the room behind it, drawn by the window shader.
//   Cards: quads with uv, for the wordmarks.
import * as THREE from 'three';

export const KIND = { PLAIN: 0, TRAVERTINE: 1, BRONZE: 2, CASTGLASS: 3, TIMBER: 4, BASALT: 5, CERAMIC: 6, MARBLE: 7, MIRROR: 8, PAVING: 9, GOLD: 10 };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Skin {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.i = []; this.col = [1, 1, 1]; this.mat = [.6, 0, 0, 0]; }
  /** Colour (0xrrggbb, sRGB) and surface for what follows. */
  set(hex, rough = .6, metal = 0, glow = 0, kind = 0) { const c = new THREE.Color(hex); this.col = [c.r, c.g, c.b]; this.mat = [rough, metal, glow, kind]; return this; }
  vert(q, n) { this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.c.push(this.col[0], this.col[1], this.col[2]); this.s.push(this.mat[0], this.mat[1], this.mat[2], this.mat[3]); return this.p.length / 3 - 1; }
  /** Four corners, anticlockwise seen from the side the face looks at. */
  quad(a, b, c, d, n) { n ??= unit(cross(sub(b, a), sub(d, a))); const k = this.vert(a, n); this.vert(b, n); this.vert(c, n); this.vert(d, n); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  /** As quad, with a normal for each corner (smooth surfaces). */
  quadN(a, b, c, d, na, nb, nc, nd) { const k = this.vert(a, na); this.vert(b, nb); this.vert(c, nc); this.vert(d, nd); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  tri(a, b, c, n) { n ??= unit(cross(sub(b, a), sub(c, a))); const k = this.vert(a, n); this.vert(b, n); this.vert(c, n); this.i.push(k, k + 1, k + 2); }
  /** Upright face looking to +z (into the canyon from the north side) in the plane z. */
  front(x0, x1, y0, y1, z) { if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4) this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1]); }
  /** As front, with the glow running from g0 at the foot to g1 at the head (light rising inside a block). */
  frontGlow(x0, x1, y0, y1, z, g0, g1) {
    const n = [0, 0, 1], g = this.mat[2]; this.mat[2] = g0; const k = this.vert([x0, y0, z], n); this.vert([x1, y0, z], n); this.mat[2] = g1; this.vert([x1, y1, z], n); this.vert([x0, y1, z], n); this.mat[2] = g;
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** One vertex with a colour and glow of its own (for surfaces shaded by hand); returns its index. */
  vertC(q, n, shade, glow) { const c = this.col, g = this.mat[2]; this.col = [c[0] * shade, c[1] * shade, c[2] * shade]; this.mat[2] = glow; const k = this.vert(q, n); this.col = c; this.mat[2] = g; return k; }
  /** Level face looking up (dir 1) or down (dir -1); z0 < z1. */
  flat(x0, x1, z0, z1, y, dir = 1) { if (dir > 0) this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0]); else this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0]); }
  /** Upright face in the plane x, looking to +x (dir 1) or -x; z0 < z1. */
  side(x, y0, y1, z0, z1, dir = 1) { if (dir > 0) this.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], [1, 0, 0]); else this.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [-1, 0, 0]); }
  /** Box. faces: any of f(ront, +z) b(ack) l(eft, -x) r(ight) t(op) u(nderside). */
  box(x0, x1, y0, y1, z0, z1, faces = 'flrt') {
    for (const f of faces) {
      if (f === 'f') this.front(x0, x1, y0, y1, z1);
      else if (f === 'b') this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
      else if (f === 'l') this.side(x0, y0, y1, z0, z1, -1); else if (f === 'r') this.side(x1, y0, y1, z0, z1, 1);
      else if (f === 't') this.flat(x0, x1, z0, z1, y1, 1); else if (f === 'u') this.flat(x0, x1, z0, z1, y0, -1);
    }
  }
  /** A wall in the plane z between x0..x1 and y0..y1 with rectangular holes [[hx0, hx1, hy0, hy1], ...] left open. */
  wall(x0, x1, y0, y1, z, holes = []) {
    const xs = [...new Set([x0, x1, ...holes.flatMap(h => [h[0], h[1]])])].filter(v => v >= x0 && v <= x1).sort((a, b) => a - b);
    const ys = [...new Set([y0, y1, ...holes.flatMap(h => [h[2], h[3]])])].filter(v => v >= y0 && v <= y1).sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) {
      let run = null;                                   // merge the cells of a column that are solid and touch
      for (let j = 0; j < ys.length - 1; j++) {
        const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2, open = holes.some(h => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3]);
        if (!open) { run ??= ys[j]; if (j === ys.length - 2) this.front(xs[i], xs[i + 1], run, ys[j + 1], z); } else if (run !== null) { this.front(xs[i], xs[i + 1], run, ys[j], z); run = null; }
      }
    }
  }
  /** The four inner faces of an opening that runs back from the plane zf to zb (zb < zf). */
  reveal(x0, x1, y0, y1, zf, zb, sill = true) {
    this.side(x0, y0, y1, zb, zf, 1); this.side(x1, y0, y1, zb, zf, -1); this.flat(x0, x1, zb, zf, y1, -1); if (sill) this.flat(x0, x1, zb, zf, y0, 1);
  }
  /** Upright round post or drum, n sides, radius r0 at y0 and r1 at y1. */
  tube(x, z, y0, y1, r0, r1 = r0, n = 8, cap = false) {
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.2831853, b = (k + 1) / n * 6.2831853, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      this.quadN([x + ca * r0, y0, z + sa * r0], [x + ca * r1, y1, z + sa * r1], [x + cb * r1, y1, z + sb * r1], [x + cb * r0, y0, z + sb * r0], [ca, 0, sa], [ca, 0, sa], [cb, 0, sb], [cb, 0, sb]);
      if (cap) this.tri([x, y1, z], [x + cb * r1, y1, z + sb * r1], [x + ca * r1, y1, z + sa * r1], [0, 1, 0]);
    }
  }
  get tris() { return this.i.length / 3; }
  geometry() {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry(), n = this.p.length / 3;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(this.s), 4));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

/**
 * Shop windows. A pane shows a room: room = { d: depth, a: [kind, pitch] of the row of objects near the glass,
 * b: [kind, pitch] of the row further in, wall: 0xrrggbb, accent: 0xrrggbb, back: style of the back wall, seed }.
 * Object kinds and back wall styles are listed in luxury-materials.js.
 */
export class Glass {
  constructor() { this.p = []; this.n = []; this.w = []; this.r = []; this.o = []; this.c = []; this.k = []; this.i = []; }
  /** A pane with corners a (lower left seen from outside), b, c, d. (u0, v0)..(u1, v1) is where it lies on the room's front, in metres. */
  pane(a, b, c, d, room, u0, v0, u1, v1, W, H, normals) {
    const n = unit(cross(sub(b, a), sub(d, a))), k = this.p.length / 3, wall = new THREE.Color(room.wall ?? 0xd8cbb8), acc = new THREE.Color(room.accent ?? 0x8a2d2d);
    [a, b, c, d].forEach((q, j) => {
      const m = normals ? normals[j] : n; this.p.push(q[0], q[1], q[2]); this.n.push(m[0], m[1], m[2]);
      this.w.push(j === 0 || j === 3 ? u0 : u1, j < 2 ? v0 : v1, W, H); this.r.push(room.d ?? 7, (room.back ?? 0) + (room.from ?? 0) / 4, room.seed ?? 1, room.lux ?? 1);
      this.o.push(room.a?.[0] ?? 0, room.a?.[1] ?? 2, room.b?.[0] ?? 0, room.b?.[1] ?? 2.4); this.c.push(acc.r, acc.g, acc.b); this.k.push(wall.r, wall.g, wall.b);
    });
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** A flat pane set `from` metres (under 2) behind the front of a wider room it shares with the panes beside it. part: [u0, v0, W, H]. */
  share(x0, x1, y0, y1, z, room, [u0, v0, W, H], from) { this.pane([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { ...room, from }, u0, v0, u0 + x1 - x0, v0 + y1 - y0, W, H); }
  /** A flat pane looking to +z whose room is exactly as wide and high as the pane. */
  front(x0, x1, y0, y1, z, room) { this.pane([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], room, 0, 0, x1 - x0, y1 - y0, x1 - x0, y1 - y0); }
  get tris() { return this.i.length / 3; }
  geometry() {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry(), A = (name, a, n) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(a), n));
    A('position', this.p, 3); A('normal', this.n, 3); A('aW', this.w, 4); A('aR', this.r, 4); A('aO', this.o, 4); A('aC', this.c, 3); A('aK', this.k, 3);
    g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

/** Quads with uv, looking to +z. */
export class Cards {
  constructor() { this.p = []; this.uv = []; this.c = []; this.i = []; }
  /** rect: [u0, v0, u1, v1] in the atlas; tint: colour and brightness of the letters. */
  front(x0, x1, y0, y1, z, rect, tint = [1, 1, 1]) {
    const k = this.p.length / 3; this.p.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); this.uv.push(rect[0], rect[1], rect[2], rect[1], rect[2], rect[3], rect[0], rect[3]);
    for (let j = 0; j < 4; j++) this.c.push(tint[0], tint[1], tint[2]); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** A card with corners a (lower left as it is read), b, c, d anywhere in space. */
  quad(a, b, c, d, rect, tint = [1, 1, 1]) {
    const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); this.uv.push(rect[0], rect[1], rect[2], rect[1], rect[2], rect[3], rect[0], rect[3]);
    for (let j = 0; j < 4; j++) this.c.push(tint[0], tint[1], tint[2]); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  geometry() {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.p.length).map((_, j) => j % 3 === 2 ? 1 : 0), 3));
    g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
