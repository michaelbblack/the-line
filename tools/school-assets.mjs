// School figures: four Rocketbox children and two adults, thinned for a static class group.
// Each becomes one .glb with its skeleton, one 512x512 picture (body in the top half, head in the
// bottom half) and the number of triangles given in CAST.
// The children's tops are recoloured to one school colour.
//   node school-assets.mjs <out dir>     (the result is copied to assets/people/school/)
// Inputs, outside the repository: S/rbkids/<name>/ holds each child's Export/<name>.fbx and Textures/*_body_color.tga,
// *_head_color.tga from github.com/microsoft/Microsoft-Rocketbox (MIT), S/kconv/<name>.glb is FBX2glTF --binary of that fbx;
// the adults come the same way from the files the crowd was made from. Needs node packages @gltf-transform/{core,extensions,functions},
// meshoptimizer and sharp, and python3 with Pillow and numpy.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { quantize, prune, dedup, weld, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp'; import fs from 'fs';
import { execFileSync } from 'child_process';

const S = '/tmp/claude-0/s/450599321351/scratchpad', OUT = process.argv[2] || `${S}/school-out`;
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(`${S}/school-tmp`, { recursive: true });
const UNIFORM = [66, 138, 140];                    // school top: soft teal
// [name, glb, texture dir, triangles, hue range of the top in degrees (or null), min saturation, min value, lowest row of the top (0..1), max value, colour,
//  scarf: { above: metres, within: metres from the middle, rgb } - the part of the body's cloth that high up gets its own colour]
const CAST = [
  ['Female_Child_01', `${S}/kconv`, `${S}/rbkids`, 745, [280, 335], .45, .2],
  ['Female_Child_02', `${S}/kconv`, `${S}/rbkids`, 745, [80, 160], .12, .08],
  ['Male_Child_01', `${S}/kconv`, `${S}/rbkids`, 745, [195, 235], .55, .15],
  ['Male_Child_02', `${S}/kconv`, `${S}/rbkids`, 745, [8, 30], .5, .42, .8],
  ['Female_Adult_10', `${S}/dl/conv`, `${S}/dl/rbraw`, 1000, [0, 360], 0, 0, 1, .2, [196, 176, 150], { above: 1.36, within: .22, rgb: [34, 60, 96] }],   // the teacher's black abaya becomes a sand-coloured one, which reads in shade; her headscarf a deep blue, so that she has a head
  ['Male_Adult_15', `${S}/dl/conv`, `${S}/dl/rbraw`, 1000, null],
];
const PY = `
import sys
from PIL import Image, ImageFilter
import numpy as np
src, dst, w, h, h0, h1, smin, vmin, r, g, b = sys.argv[1:12]
ymax = float(sys.argv[13])
vmax = float(sys.argv[14])
im = Image.open(src)
alpha = im.mode == 'RGBA' and sys.argv[12] == '1'
rgb = im.convert('RGB')
if h0 != 'x':
    a = np.asarray(rgb).astype(np.float32) / 255
    hsv = np.asarray(rgb.convert('HSV')).astype(np.float32)
    hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    m = (hue >= float(h0)) & (hue <= float(h1)) & (sat >= float(smin)) & (val >= float(vmin)) & (val <= vmax)
    m[int(m.shape[0] * ymax):] = False
    mi = Image.fromarray((m * 255).astype(np.uint8))
    mi = mi.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))            # drop specks
    mi = mi.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.MinFilter(31))          # close prints and seams
    mi = mi.filter(ImageFilter.GaussianBlur(2))
    k = np.asarray(mi).astype(np.float32)[..., None] / 255
    L = a @ np.array([.3, .59, .11], np.float32)
    ref = np.median(L[np.asarray(mi) > 128]) if (np.asarray(mi) > 128).any() else .5
    shade = np.clip(L / ref, .25, 1.45)[..., None]
    shade = 1 + (shade - 1) * .8
    target = np.array([float(r), float(g), float(b)], np.float32) / 255 * shade
    a = a * (1 - k) + np.clip(target, 0, 1) * k
    if len(sys.argv) > 15 and sys.argv[15] != 'x':
        import json
        from PIL import ImageDraw
        sm = Image.new('L', rgb.size, 0)
        dr = ImageDraw.Draw(sm)
        W, H = rgb.size
        for q in json.load(open(sys.argv[15])):
            dr.polygon([(q[i] * W, q[i + 1] * H) for i in (0, 2, 4)], fill=255, outline=255)
        sm = sm.filter(ImageFilter.GaussianBlur(W / 340))
        ks = np.asarray(sm).astype(np.float32)[..., None] / 255 * k
        scarf = np.array([float(x) for x in sys.argv[16:19]], np.float32) / 255 * shade
        a = a * (1 - ks) + np.clip(scarf, 0, 1) * ks
    rgb = Image.fromarray((a * 255 + .5).astype(np.uint8))
out = rgb.resize((int(w), int(h)), Image.LANCZOS)
if alpha:
    out.putalpha(im.getchannel('A').resize((int(w), int(h)), Image.LANCZOS))
out.save(dst)
`;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;
for (const [n, glbDir, texDir, target, hue, smin = 0, vmin = 0, ymax = 1, vmax = 1, rgb = UNIFORM, scarf] of CAST) {
  const d = await io.read(`${glbDir}/${n}.glb`); d.createExtension(EXTTextureWebP).setRequired(true);
  const files = fs.readdirSync(`${texDir}/${n}`), root = d.getRoot();
  // the children's skeleton is the adults' under another name: the shared walking and standing clips bind by name
  for (const nd of root.listNodes()) nd.setName(nd.getName().replace(/^Bip02/, 'Bip01'));
  // eyelash and hair cards are too fine to matter here, and without them every figure is solid
  for (const me of root.listMeshes()) for (const p of me.listPrimitives()) if (/opacity/.test(p.getMaterial().getName())) { const m = p.getMaterial(); p.dispose(); m.dispose(); }
  // tile: [x, y, w, h] in the 512 square, y from the top
  const TILE = { body: [0, 0, 512, 256], head: [0, 256, 512, 256] };
  const layers = [];
  // the scarf: every triangle of the body's cloth that lies wholly above a height and near the middle, as it is laid out in the picture
  let scarfAt = 'x';
  if (scarf) { const tris = [], a = [0, 0, 0], u = [0, 0];
    for (const me of root.listMeshes()) for (const p of me.listPrimitives()) if (/_body$/.test(p.getMaterial().getName())) { const P = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices();
      for (let t = 0; t < I.getCount(); t += 3) { const tri = []; let all = true;
        for (let k = 0; k < 3; k++) { const i = I.getScalar(t + k); P.getElement(i, a); if (!(a[2] > scarf.above && Math.abs(a[0]) < scarf.within)) all = false; U.getElement(i, u); tri.push(u[0] - Math.floor(u[0]), u[1] - Math.floor(u[1])); }
        if (all) tris.push(tri); } }
    if (!tris.length) throw new Error(`${n}: no scarf found`);
    scarfAt = `${S}/school-tmp/${n}_scarf.json`; fs.writeFileSync(scarfAt, JSON.stringify(tris)); }
  for (const m of root.listMaterials()) {
    const part = m.getName().split('_').slice(1).join('_'), f = files.find(f => f.endsWith(`_${part}_color.tga`)), t = TILE[part];
    if (!f || !t) throw new Error(`${n}: no picture for ${part}`);
    const png = `${S}/school-tmp/${n}_${part}.png`, top = part === 'body' && hue;
    execFileSync('python3', ['-I', '-c', PY, `${texDir}/${n}/${f}`, png, t[2], t[3], ...(top ? [hue[0], hue[1], smin, vmin] : ['x', 'x', 0, 0]), ...rgb, part === 'opacity' ? '1' : '0', ymax, vmax, ...(top && scarf ? [scarfAt, ...scarf.rgb] : ['x'])]);
    layers.push({ input: png, left: t[0], top: t[1] });
    m.setExtras({ tile: t, cut: part === 'opacity' });
  }
  const sheet = await sharp({ create: { width: 512, height: 512, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).composite(layers).webp({ quality: 84, alphaQuality: 90 }).toBuffer();
  fs.writeFileSync(`${S}/school-tmp/${n}_sheet.webp`, sheet);
  const tex = d.createTexture(n).setImage(sheet).setMimeType('image/webp');
  for (const m of root.listMaterials()) {
    const { tile: t, cut } = m.getExtras();
    for (const x of [m.getNormalTexture(), m.getEmissiveTexture(), m.getOcclusionTexture(), m.getMetallicRoughnessTexture(), m.getBaseColorTexture()]) x && x.dispose();
    for (const e of m.listExtensions()) e.dispose();
    m.setBaseColorTexture(tex).setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(.8).setEmissiveFactor([0, 0, 0]);
    m.setAlphaMode(cut ? 'MASK' : 'OPAQUE').setDoubleSided(cut); if (cut) m.setAlphaCutoff(.35);
    // move the coordinates into the tile, half a texel inside its edge
    for (const me of root.listMeshes()) for (const p of me.listPrimitives()) if (p.getMaterial() === m) {
      const uv = p.getAttribute('TEXCOORD_0'), a = uv.getArray().slice(), wrap = x => x < 0 || x > 1 ? x - Math.floor(x) : x;
      for (let i = 0; i < a.length; i += 2) { a[i] = (t[0] + 1 + wrap(a[i]) * (t[2] - 2)) / 512; a[i + 1] = (t[1] + 1 + wrap(a[i + 1]) * (t[3] - 2)) / 512; }
      uv.setArray(a);
    }
    m.setExtras({});
  }
  for (const me of root.listMeshes()) for (const p of me.listPrimitives()) for (const s of p.listSemantics()) if (/COLOR|TEXCOORD_1|TANGENT/.test(s)) p.setAttribute(s, null);
  const count = () => root.listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
  const before = count();
  await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: target / before, error: .05, lockBorder: false }), dedup(), prune(), quantize({ quantizePosition: 14, quantizeTexcoord: 12 }));
  await io.write(`${OUT}/${n}.glb`, d);
  console.log(n, before, '->', count(), 'triangles,', fs.statSync(`${OUT}/${n}.glb`).size, 'bytes');
}
