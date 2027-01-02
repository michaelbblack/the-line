// People at work, put together from parts of the Microsoft Rocketbox library (MIT): the body of one figure, the head of another, the
// hat of a third, in colours of our own. They share one skeleton, so a part only has to be moved to where the neck or the head is.
//   RB=<clone of microsoft-rocketbox> GLB=<folder with the figures as .glb, by FBX2glTF> node crowd-mix.mjs <out folder> [name ...]
// Needs @gltf-transform/core, extensions and functions, sharp, and python3 with numpy and Pillow (crowd-mix.py beside this file).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { quantize, prune, dedup, unpartition } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'fs';
import { execFileSync } from 'child_process';

// body: the figure it starts from. head: whose head (with its scarf or cap). hair: its loose hair comes too. under: the head goes under a cloth, so its hair is pressed flat. hat: [whose, part, scale, up in m, 'scarf' for a headscarf]. drop: parts left out. bare: the cap that belongs to the
// head's own sheet is left out. tint: what crowd-mix.py does to each sheet.
const CAST = {
  Medical_Female_02: { body: 'Medical_Female_02', head: 'Female_Adult_06', drop: /opacity|stetoskop/, tint: { body: ['badge', 'skin'], head: ['scarf:0x9fb3b8'] } },
  Medical_Male_01: { body: 'Medical_Male_01', tint: { body: ['badge'] } }, Medical_Male_03: { body: 'Medical_Male_03', tint: { body: ['badge'] } }, Chef_Female_01: { body: 'Chef_Female_01' },
  Police_01: { body: 'Police_Male_01', bare: true, drop: /equipment|pistol/, hat: ['Police_Male_04', 'head', 1.05, 0], tint: { body: ['police'], hat: ['beret'] } },
  Police_02: { body: 'Police_Male_01', head: 'Police_Male_07', bare: true, drop: /equipment|pistol/, hat: ['Police_Male_04', 'head', 1.07, .004], tint: { body: ['skin', 'police'], hat: ['beret'] } },
  Guard_Male_01: { body: 'Security_Male_01', head: 'Wood_Male_01', drop: /equipment/, tint: { body: ['skin'], head: ['cap:0x1b1c20'] } },
  Guard_Female_01: { body: 'Security_Female_01', head: 'Female_Adult_10', drop: /pistol|hat|opacity/, hat: ['Female_Adult_06', 'head', 1.02, 0, 'scarf'], tint: { body: ['skin'], hat: ['veil:0x1d1e22'] } },
  Construction_Male_03: { body: 'Construction_Male_03', tint: { body: ['sand'] } }, Construction_Male_08: { body: 'Construction_Male_08' },
  // passers-by with a face of their own: clothes as the figure they have the body of (BODY in js/systems/wardrobe-data.js)
  Thobe_Male_01: { body: 'Male_Adult_19', head: 'Gardener_Male_01', under: true, tint: { body: ['skin'] } }, Thobe_Male_02: { body: 'Male_Adult_21', head: 'Business_Male_06', under: true, tint: { body: ['skin'] } },
  Thobe_Male_03: { body: 'Male_Adult_19', head: 'Medical_Male_01', under: true, tint: { body: ['skin'] } }, Thobe_Male_04: { body: 'Male_Adult_21', head: 'Male_Adult_20', under: true, tint: { body: ['skin'] } },
  Male_Adult_03: { body: 'Male_Adult_03', drop: /opacity/ },      // his loose hair is brown in the library, and he is grey
  Street_Male_01: { body: 'Male_Adult_08', head: 'Male_Adult_10', drop: /opacity/, tint: { body: ['skin'] } }, Street_Male_02: { body: 'Male_Adult_04', head: 'Male_Adult_06', hair: true, drop: /opacity/, tint: { body: ['skin'] } },
  Street_Male_03: { body: 'Male_Adult_12', head: 'Sports_Male_03', hair: true, drop: /opacity/, tint: { body: ['skin-dark'] } },
  Scarf_Female_01: { body: 'Female_Adult_09', head: 'Medical_Female_01', under: true, drop: /opacity/, hat: ['Female_Adult_06', 'head', 1.02, 0, 'scarf'], tint: { body: ['skin'] } },
  Scarf_Female_02: { body: 'Female_Adult_10', head: 'Business_Female_04', under: true, drop: /opacity/, tint: { body: ['skin'] } },
  Scarf_Female_03: { body: 'Female_Adult_10', head: 'Female_Party_02', under: true, drop: /opacity/, tint: { body: ['skin'] } },
  Scarf_Female_04: { body: 'Business_Female_01', head: 'Female_Adult_07', under: true, drop: /opacity/, hat: ['Female_Adult_06', 'head', 1.02, 0, 'scarf'], tint: { body: ['skin'] } },
  Nomad_Male_01: { body: 'Male_Adult_04', head: 'Male_Adult_16', hair: true, drop: /opacity/, tint: { body: ['skin'] } }, Nomad_Male_02: { body: 'Male_Adult_12', head: 'Male_Adult_01', hair: true, drop: /opacity/, tint: { body: ['skin-dark'] } },
  Nomad_Male_03: { body: 'Male_Adult_08', head: 'Sports_Male_01', drop: /opacity/, tint: { body: ['skin'] } }, Nomad_Female_01: { body: 'Female_Adult_09', head: 'Female_Adult_04', hair: true, drop: /opacity/, tint: { body: ['skin'] } },
  Nomad_Female_02: { body: 'Female_Adult_02', head: 'Female_Adult_01', hair: true, drop: /opacity/, tint: { body: ['skin'] } }, Nomad_Female_03: { body: 'Female_Adult_11', head: 'Female_Adult_14', hair: true, drop: /opacity/, tint: { body: ['skin'] } },
  Street_Female_01: { body: 'Female_Adult_15', head: 'Female_Adult_03', hair: true, drop: /opacity/, tint: { body: ['skin'] } },
  Construction_Male_07: { body: 'Construction_Male_07', head: 'Male_Adult_07', tint: { body: ['skin'] } },
};
const { RB, GLB } = process.env, [OUT, ...only] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS), here = new URL('.', import.meta.url).pathname;
const partOf = m => m.getName().split('_').slice(1).join('_').replace('A_', ''), load = n => io.read(`${GLB}/${n}.glb`);
const sheet = (n, part) => { const d = ['Adults', 'Professions'].map(k => `${RB}/Assets/Avatars/${k}/${n}/Textures`).find(fs.existsSync), f = fs.readdirSync(d).find(f => f.endsWith(`_${part}_color.tga`) || f.endsWith(`_${part}_color_a.tga`)); if (!f) throw new Error(`${n}: no sheet for ${part}`); return `${d}/${f}`; };
const prims = d => d.getRoot().listMeshes().flatMap(m => m.listPrimitives().map(p => [m, p]));
/** Where the bones of a figure are at rest. */
const rest = d => { const s = d.getRoot().listSkins()[0], ib = s.getInverseBindMatrices(), m = []; return Object.fromEntries(s.listJoints().map((j, i) => { ib.getElement(i, m); const [a, b, c, , e, f, g, , h, k, l, , x, y, z] = m, n = a * a + b * b + c * c || 1; return [j.getName(), { i, p: [-(a * x + b * y + c * z) / n, -(e * x + f * y + g * z) / n, -(h * x + k * y + l * z) / n], unit: Math.sqrt(n) }]; })); };
/** Triangles of a sheet by island of connected corners: [{ tris, u, v }]. */
function islands(p) {
  const ix = p.getIndices().getArray(), P = p.getAttribute('POSITION'), T = p.getAttribute('TEXCOORD_0'), up = Array.from({ length: P.getCount() }, (_, i) => i), at = new Map(), e = [], f = [], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < up.length; i++) { P.getElement(i, e); T.getElement(i, f); const k = [...e, ...f].map(v => v.toFixed(3)).join(); if (at.has(k)) up[root(i)] = root(at.get(k)); else at.set(k, i); }
  for (let i = 0; i < ix.length; i += 3) { up[root(ix[i + 1])] = root(ix[i]); up[root(ix[i + 2])] = root(ix[i]); }
  const out = new Map(); for (let i = 0; i < ix.length; i += 3) { const k = root(ix[i]), o = out.get(k) || { tris: [], u: 0, v: 0, n: 0 }; out.set(k, o); o.tris.push(ix[i], ix[i + 1], ix[i + 2]); for (let j = 0; j < 3; j++) { T.getElement(ix[i + j], f); o.u += f[0] - Math.floor(f[0]); o.v += f[1] - Math.floor(f[1]); o.n++; } }
  return [...out.values()].map(o => ({ tris: o.tris, u: o.u / o.n, v: o.v / o.n }));
}
/** On the sheet of a head lie the skin (above), teeth (left), an eye (beside them, at the foot) and whatever else is worn. */
const isScarf = o => !(Math.hypot(o.u - .5, o.v - .35) < .12 || (o.u < .36 && o.v > .62)), isHat = o => o.v > .56 && !(o.u < .17) && !(o.v > .84 && o.u < .345);

for (const [name, c] of Object.entries(CAST)) {
  if (only.length && !only.includes(name)) continue; const d = await load(c.body), root = d.getRoot(), buf = root.listBuffers()[0], skin = root.listSkins()[0], here0 = rest(d), use = new Map();
  const neckOf = r => r['Bip01 Neck'] || r.Bip01_Neck, headOf = r => r['Bip01 Head'] || r.Bip01_Head; for (const [m, p] of prims(d)) { const part = partOf(p.getMaterial()); if (c.drop?.test(part) || (c.head && part === 'head')) p.dispose(); else use.set(part, [c.body, part]); }
  const host = prims(d)[0][0];
  /** Hair pressed flat against the skull, above the brow and behind the ears: the face stays as it is. Up is +z, the face looks to -y. */
  const press = from => { const r = rest(from), eye = Object.entries(r).filter(([n]) => /eye/i.test(n) && !/brow|lid/i.test(n)).map(q => q[1].p), e = eye.length ? eye.reduce((s, q) => s.map((v, k) => v + q[k] / eye.length), [0, 0, 0]) : null, h = headOf(r).p, C = e ? [0, e[1] + .075, e[2] + .015] : [0, h[1] - .005, h[2] + .075], A = [.066, .084, .088], sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const at = v => { const d = v.map((q, k) => q - C[k]), q = Math.hypot(d[0] / A[0], d[1] / A[1], d[2] / A[2]), k = d[2] < -.11 ? 0 : Math.max(sm(.025, .055, d[2]), Math.max(sm(-.03, .0, d[1]), sm(.072, .08, Math.abs(d[0]))) * sm(-.11, -.07, d[2])); return q <= 1 || !k ? v : v.map((w, j) => w + (C[j] + d[j] / q - w) * k); }; at.far = v => Math.hypot(...v.map((q, k) => (q - C[k]) / A[k])) > 1.4 && v[2] > C[2] - .01; return at; };
  /** Brings a part over from another figure. */
  function bring(from, p, tris, key, bone, grow = 1, lift = 0, shape = null) {      // its corners are in metres, the head towards +z
    const r = rest(from), a = bone(r).p, b = bone(here0).p, names = from.getRoot().listSkins()[0].listJoints().map(j => j.getName()), q = d.createPrimitive(), copy = (sem, type, fn) => { const e = [], s = p.getAttribute(sem), n = s.getCount(), w = s.getElementSize(), arr = new (type || Float32Array)(n * w); for (let i = 0; i < n; i++) { s.getElement(i, e); arr.set(fn ? fn(e) : e, i * w); } q.setAttribute(sem, d.createAccessor().setType(s.getType()).setArray(arr).setBuffer(buf)); };
    copy('POSITION', null, w => { const v = shape ? shape(w) : w; return [0, 1, 2].map(k => (v[k] - a[k]) * grow + b[k] + (k === 2 ? lift : 0)); }); copy('NORMAL'); copy('TEXCOORD_0'); copy('WEIGHTS_0'); copy('JOINTS_0', Uint16Array, v => v.map(j => { const t = here0[names[j]]; if (!t) throw new Error(name + ': no bone ' + names[j]); return t.i; }));
    if (shape) { const s = p.getAttribute('POSITION'), out = i => shape.far(s.getElement(i, [])); tris = tris.filter((_, i) => { const t = i - i % 3; return !(out(tris[t]) || out(tris[t + 1]) || out(tris[t + 2])); }); }      // curls that stand off the head are left out
    q.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(tris)).setBuffer(buf)); q.setMaterial(d.createMaterial('x_' + key)); host.addPrimitive(q);
  }
  if (c.head) { const from = await load(c.head), p = prims(from).map(x => x[1]).find(p => partOf(p.getMaterial()) === 'head'); bring(from, p, islands(p).filter(o => !(c.bare && isHat(o))).flatMap(o => o.tris), 'head', neckOf, 1, 0, c.under && press(from)); use.set('head', [c.head, 'head']); const h = c.hair && prims(from).map(x => x[1]).find(p => partOf(p.getMaterial()) === 'opacity'); if (h) { bring(from, h, [...h.getIndices().getArray()], 'opacity', neckOf); use.set('opacity', [c.head, 'opacity']); } }
  else if (c.bare) { const p = prims(d).map(x => x[1]).find(p => partOf(p.getMaterial()) === 'head'); p.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(islands(p).filter(o => !isHat(o)).flatMap(o => o.tris))).setBuffer(buf)); }
  if (c.hat) { const [who, part, grow, lift, kind] = c.hat, from = await load(who), p = prims(from).map(x => x[1]).find(p => partOf(p.getMaterial()) === part); bring(from, p, islands(p).filter(kind ? isScarf : isHat).flatMap(o => o.tris), 'hat', headOf, grow, lift); use.set('hat', [who, part]); }
  d.createExtension(EXTTextureWebP).setRequired(true); const face = sheet(...use.get('head')), done = new Set();
  for (const [, p] of prims(d)) {
    const m = p.getMaterial(); if (done.has(m)) continue; done.add(m); const part = partOf(m), png = `${GLB}/mix_${name}_${part}.png`, alpha = part === 'opacity'; execFileSync('python3', ['-I', here + 'crowd-mix.py', sheet(...use.get(part)), png, face, ...(c.tint?.[part] || [])]);
    let s = sharp(png).resize(512, 512); if (!alpha) s = s.removeAlpha(); const t = d.createTexture(`${name}_${part}`).setImage(await s.webp({ quality: 82, alphaQuality: 90 }).toBuffer()).setMimeType('image/webp');
    for (const x of [m.getNormalTexture(), m.getEmissiveTexture(), m.getOcclusionTexture(), m.getMetallicRoughnessTexture(), m.getBaseColorTexture()]) x?.dispose(); for (const e of m.listExtensions()) e.dispose();
    m.setBaseColorTexture(t).setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(.75).setEmissiveFactor([0, 0, 0]).setAlphaMode(alpha ? 'MASK' : 'OPAQUE').setDoubleSided(alpha); if (alpha) m.setAlphaCutoff(.35);
  }
  let t = 0; for (const [, p] of prims(d)) { for (const s of p.listSemantics()) if (/COLOR|TEXCOORD_1|TANGENT/.test(s)) p.setAttribute(s, null); t += p.getIndices().getCount() / 3; }
  await d.transform(dedup(), prune(), unpartition(), quantize({ quantizePosition: 14 })); await io.write(`${OUT}/${name}.glb`, d); console.log(name, t, fs.statSync(`${OUT}/${name}.glb`).size, [...use.keys()].join(' '), 'neck', neckOf(here0).p.map(v => v.toFixed(2)).join());
}
