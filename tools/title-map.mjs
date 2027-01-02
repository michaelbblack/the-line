#!/usr/bin/env node
// Makes js/ui/title-map-data.js, the outline behind the title: Saudi Arabia, its neighbours' coasts and the route of the building,
// in kilometres on an equal-area plane about 45 E 24 N (x east, y south). Source: Natural Earth (public domain), from the npm
// packages world-atlas 2.0.2 and topojson-client 3.   node tools/title-map.mjs <folder that holds countries-10m.json and land-10m.json> <topojson-client.js>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const [dir, client] = process.argv.slice(2), { feature } = createRequire(import.meta.url)(path.resolve(client)), read = f => JSON.parse(fs.readFileSync(path.join(dir, f)));
const R = 6371, rad = Math.PI / 180, LON0 = 45 * rad, LAT0 = 24 * rad;
const plane = ([lon, lat]) => { const a = lon * rad - LON0, b = lat * rad, k = Math.sqrt(2 / (1 + Math.sin(LAT0) * Math.sin(b) + Math.cos(LAT0) * Math.cos(b) * Math.cos(a))); return [R * k * Math.cos(b) * Math.sin(a), -R * k * (Math.cos(LAT0) * Math.sin(b) - Math.sin(LAT0) * Math.cos(b) * Math.cos(a))]; };
// The route: 170.1 km on a bearing of 95.9 degrees. Its west end is fitted, not surveyed: on the shore of the Strait of Tiran, where that
// bearing keeps the bay to the south as the model has it, closest (about 1 km) near km 39 and left behind after km 64. Good to a few km,
// which is less than the width of the stroke. (config.js LAT, LON are rounded and only serve the sun.)
const LAT = 28.15, LON = 34.715;
const go = (d, brg) => { const b = LAT * rad, q = d / R, t = brg * rad, lat = Math.asin(Math.sin(b) * Math.cos(q) + Math.cos(b) * Math.sin(q) * Math.cos(t)); return [LON + Math.atan2(Math.sin(t) * Math.sin(q) * Math.cos(b), Math.cos(q) - Math.sin(b) * Math.sin(lat)) / rad, lat / rad]; };
const A = plane([LON, LAT]), B = plane(go(170.1, 95.9)), mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
const BOX = [-1500, -1000, -250, 300], tol = p => Math.min(3.2, .25 + Math.max(0, Math.hypot(p[0] - mid[0], p[1] - mid[1]) - 300) / 130);      // fine round the route, where the picture begins, coarse elsewhere
const inside = p => p[0] > BOX[0] && p[0] < BOX[2] && p[1] > BOX[1] && p[1] < BOX[3];
function thin(p) { if (p.length < 3) return p; const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const todo = [[0, p.length - 1]];
  while (todo.length) { const [a, b] = todo.pop(), [x, y] = p[a], dx = p[b][0] - x, dy = p[b][1] - y, l = Math.hypot(dx, dy); let m = 0, w = 0; for (let i = a + 1; i < b; i++) { const d = (l ? Math.abs((p[i][0] - x) * dy - (p[i][1] - y) * dx) / l : Math.hypot(p[i][0] - x, p[i][1] - y)) / tol(p[i]); if (d > m) { m = d; w = i; } } if (m > 1) { keep[w] = 1; todo.push([a, w], [w, b]); } }
  return p.filter((_, i) => keep[i]); }
const rings = g => g.type === 'Polygon' ? g.coordinates : g.coordinates.flat(), size = p => { let a = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; a += q[0] * n[1] - n[0] * q[1]; }); return Math.abs(a / 2); };
/** The parts of an outline inside the frame, thinned. */
function cut(p) { const out = []; let run = []; const end = () => { if (run.length > 1) { const q = run.length >> 1; out.push([...thin(run.slice(0, q + 1)), ...thin(run.slice(q)).slice(1)]); } run = []; }; p.forEach(q => inside(q) ? run.push(q) : end()); end(); return out; }
const flat = p => p.flatMap(q => q.map(v => +v.toFixed(1)));
const W = read('countries-10m.json'), near = p => Math.hypot(p[0][0] - mid[0], p[0][1] - mid[1]) < 260;
const land = rings(feature(W, W.objects.countries.geometries.find(g => g.id === '682')).geometry).map(r => r.map(plane)).filter(p => size(p) > (near(p) ? 4 : 120)).flatMap(cut);
// every coast within the frame, cut where it leaves it
const L = read('land-10m.json'), coast = []; for (const f of feature(L, L.objects.land).features || [feature(L, L.objects.land)]) for (const r of rings(f.geometry)) { if (!r.some(([x, y]) => x > 20 && x < 70 && y > 5 && y < 42)) continue; const p = r.map(plane); if (size(p) < (near(p) ? 4 : 250)) continue;
  coast.push(...cut(p)); }
const to = ([lon, lat]) => plane([lon, lat]).map(v => +v.toFixed(1));
const out = { route: [...A, ...B].map(v => +v.toFixed(1)), land: land.map(flat), coast: coast.map(flat), places: { aqaba: to([34.72, 28.78]), sea: to([35.2, 27.45]), saudi: to([36.3, 27.5]) } };
const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../js/ui/title-map-data.js');
fs.writeFileSync(file, `// Made by tools/title-map.mjs from Natural Earth (public domain). Kilometres, x east, y south, about 45 E 24 N.\nexport default ${JSON.stringify(out)};\n`);
console.log(out.route, 'points', land.flat().length, coast.flat().length, fs.statSync(file).size, 'bytes'); if (!land.length) throw Error('no outline'); let b = [1e9, 1e9, -1e9, -1e9]; for (const r of land) for (const [x, y] of r) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; console.log('bounds', b.map(Math.round));
