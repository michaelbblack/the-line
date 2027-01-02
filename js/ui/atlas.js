// The atlas: all 170 km on one sheet, read from js/districts.js and nothing else (the lists are read again
// each time the sheet opens, so a district added since is drawn).
// An overview strip of the whole length (the real ground under it, a band for each region), then
// two bands that share one zoomable, pannable stretch: a plan over the model's own terrain, and
// a side elevation with the decks every 100 m, so a place can be read by level and by side.
// Choosing a region or a place fills the card: what it is, what you would see, how to get there.
//
// Cheap on purpose: two 2D canvases and a little DOM, drawn only when the view, the selection or
// the theme changes. The terrain is sampled from world/exterior-geo.js in short slices after the
// sheet is open, and the atlas still works if that file cannot be loaded.
//
// createAtlas(ctx, { travel, canTravel, close, targets, lockedNote }) -> { title, el, box, open(), update(), key(code), select(id) }
//   travel     the interface's travel(): { place } or { bay, level, side }; { target, name } too when targets is true
//   canTravel  () => boolean. False: no Go button, the card says how to get there by train, lift and shuttle
//   close      called by the Close button of box, the ready-made sheet (a host may wrap el in its own instead)
import { h, s, clamp, whole } from './dom.js';
import { BAY, BAYS, X_WEST, X_EAST, MODULE, HEIGHT, HALF, EDGE, FACE, CORE_BACK, CORE_HALF_X, DECK_PITCH, DECK_T, bayAt, moduleAt, kindOf } from '../config.js';
import { REGIONS, DISTRICTS, NETWORK, kmOf, regionAt, distanceTo } from '../districts.js';

const ZSPAN = 4500;                     // the plan shows this far either side of the centre line until the zoom is true to scale
const HO = 76, E_TOP = 36;              // height of the overview drawing, and where the roof sits in the elevation, px
const SEA = -3, FONT = "Zain,'Gill Sans','Trebuchet MS',sans-serif";
const STATION = 'station';              // the one district type the atlas treats as a network, not a place

// One small sign for each type of district, in a 16 by 16 box. A type that is not listed gets the diamond.
const GLYPH = {
  harbour: 'M8 4.5v8.5M5 7.5h6M3.2 9.8c.8 4.2 8.8 4.2 9.6 0M8 2.2a1.1 1.1 0 1 0 0 2.2a1.1 1.1 0 1 0 0-2.2',
  gateway: 'M3 13.5V7a5 5 0 0 1 10 0v6.5M6.2 13.5V7.4a1.8 1.8 0 0 1 3.6 0v6.1',
  landmark: 'M8 1.8l2.2 6.2L8 14.2 5.8 8z',
  lagoon: 'M2 6c2-2 4 2 6 0s4-2 6 0M2 10.5c2-2 4 2 6 0s4-2 6 0',
  'nomad quarter': 'M4 4h8v6H4zM2 12.5h12',
  'commercial quarter': 'M2 3h12v7H2zM5 13h6M8 10v3M4.5 5.5h4M4.5 7.5h7',
  'luxury quarter': 'M4.2 3h7.6l2.7 3.6L8 14 1.5 6.6zM1.5 6.6h13M6 3l2 3.6L10 3',
  'government quarter': 'M2 6.2L8 2.4l6 3.8zM3.6 6.4v5.4M6.5 6.4v5.4M9.5 6.4v5.4M12.4 6.4v5.4M2 13.4h12',
  'great park': 'M5 13.6v-3.4M1.9 7.3a3.1 3.1 0 1 0 6.2 0a3.1 3.1 0 1 0-6.2 0M11.6 13.6V9.4M9.4 7a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0M1.5 13.8h13',
  garden: 'M3 13C3 6.5 7 3 13 3c0 6.5-3.5 10-10 10zM3 13l5.5-5.5',
  park: 'M8 14.2V10M4 6.2a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
  falls: 'M8 2c3 4 4.5 6.2 4.5 8a4.5 4.5 0 0 1-9 0C3.5 8.2 5 6 8 2z',
  boulevard: 'M3.5 2v12M12.5 2v12M8 3v2.2M8 7v2.2M8 11v2.2',
  gallery: 'M2.5 4h11v8.5h-11zM5.6 12.5V7.4h4.8v5.1',
  'shuttle stop': 'M3 6.2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2V10H3zM2 12.6h12M6 6.6v1.4M10 6.6v1.4',
  outlook: 'M1.5 8c3-5 10-5 13 0-3 5-10 5-13 0zM8 6.3a1.7 1.7 0 1 0 0 3.4a1.7 1.7 0 1 0 0-3.4',
  roof: 'M2 9l6-5 6 5M4.2 12.2h7.6',
  station: 'M4 3h8v8H4zM5.6 13.6L7 11M10.4 13.6L9 11M4 7.2h8',
  'class terrace': 'M1.5 6.4L8 3.4l6.5 3L8 9.4zM4.6 8v3c2 1.6 4.8 1.6 6.8 0V8',
  other: 'M8 2.6l5.4 5.4L8 13.4 2.6 8z',
};
const glyphOf = d => GLYPH[d.type] || GLYPH.other, paths = new Map();
const path2d = d => { const k = glyphOf(d); let q = paths.get(k); if (!q) paths.set(k, q = new Path2D(k)); return q; };
const icon = d => s('svg', { viewBox: '0 0 16 16', class: 'aglyph', 'aria-hidden': 'true' }, s('path', { d: glyphOf(d) }));

// ---- words
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const kmText = k => `${Math.abs(k) < 10 ? k.toFixed(2).replace(/0$/, '') : k.toFixed(1)}`;
const far = m => m < 950 ? `${whole(Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`;
const levelWord = k => k === 5 ? 'the roof' : k === 0 ? 'the canyon floor' : k < 0 ? `the railway, ${-NETWORK.rail.y} m under the floor` : `level ${k}`;
const sideWord = g => g < 0 ? 'north side' : g > 0 ? 'south side' : 'both sides';
const hex = c => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((c || '').trim()); if (!m) return null; const t = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]; return [0, 2, 4].map(i => parseInt(t.slice(i, i + 2), 16)); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`, rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const luma = c => (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255;

// ---- what the data says about a district
const isStation = d => d.type === STATION;
const lineLong = d => d.x1 - d.x0 > (X_EAST - X_WEST) / 2;                       // the roof: drawn as a band, never as a point
/** Outside the building: beyond either end, or beside a wall. districts.js may say so itself (outside, z); otherwise it is read from the entry. */
const isOutside = d => d.outside ?? (d.x1 <= X_WEST || d.x0 >= X_EAST || (d.bays == null && d.level == null && (d.side !== 0 || (d.target && d.target.mode !== 'drone' && Math.abs(d.target.z) > HALF))));
const zOf = d => d.z ?? (!isOutside(d) ? d.side * (FACE + HALF) / 2 : d.target && d.target.mode !== 'drone' && Math.abs(d.target.z) > HALF ? d.target.z : d.side * 700);
/** Whether the distance of an outside place from the centre line is written in the data, not guessed. */
const zKnown = d => d.z != null || !!(d.target && d.target.mode !== 'drone' && Math.abs(d.target.z) > HALF);
const narrow = () => matchMedia('(max-width:980px)').matches;      // the one-column layout of atlas.css

let sheet = null;
function style() { if (!sheet) document.head.append(sheet = h('link', { rel: 'stylesheet', href: new URL('./atlas.css', import.meta.url).href })); }

export function createAtlas(ctx, opts = {}) {
  style();
  const p = ctx.player, travel = opts.travel || (() => {}), canTravel = opts.canTravel || (() => true);
  // What districts.js lists, read by census() when the atlas is made and again each time it opens.
  let NAMED = [], STATIONS = [], X0 = X_WEST - 1500, X1 = X_EAST + 1500, SPAN = X1 - X0, stamp = '';
  const nearestStation = X => { let best = null, m = Infinity; for (const q of STATIONS) { const v = Math.abs(q.x0 - X); if (v < m) { m = v; best = q; } } return best; };
  const view = { c: (X0 + X1) / 2, s: 1 };          // centre of the stretch shown (absolute X) and px per metre
  // Heights of the plan and the elevation (set to suit the window), the canyon floor in the elevation, and px per metre of
  // height, which is also the closest zoom: zoomed right in, both bands are true to scale.
  let HP = 216, HE = 240, E_GROUND = HE - 46, SY = (E_GROUND - E_TOP) / HEIGHT;
  let W = 600, WO = 600, G = 0, dpr = 1, sel = null, seen = false, dirty = false, anim = null, C = null, night = null, geo = null;
  const still = () => !!ctx.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  // G is a gutter on the left of both bands for the names of the levels and the sides; the stretch is drawn in the rest, WV wide
  const WV = () => W - G, x = X => (X - view.c) * view.s + G + WV() / 2, inv = px => (px - G - WV() / 2) / view.s + view.c, xo = X => (X - X0) / SPAN * WO;
  const sMin = () => WV() / SPAN, sz = () => Math.max(view.s, HP / (2 * ZSPAN));

  // ================================================================ elements
  const canvas = (cls, label) => h('canvas', { class: cls, role: 'img', 'aria-label': label });
  const oc = canvas('aocv', 'The whole line from the sea to the east wall, with the real ground under it'), win = h('i', { class: 'awin' }), youO = h('i', { class: 'ayou line' });
  const pc = canvas('', 'Plan of the stretch shown'), ec = canvas('', 'Side elevation of the stretch shown');
  const youP = h('i', { class: 'ayou dot' }, h('b', {}, 'You')), youE = h('i', { class: 'ayou dot' }, h('b', {}, 'You'));
  const regs = h('div', { class: 'aregs', role: 'group', 'aria-label': 'Regions, from the coast inland' });
  const over = h('div', { class: 'aover' }, oc, win, youO);
  const planBox = h('div', { class: 'aband', tabindex: 0, role: 'application', 'aria-label': 'Plan. Arrow keys move along the line, plus and minus zoom, 0 shows the whole line, square brackets step from place to place.' }, pc, youP);
  const elevBox = h('div', { class: 'aband' }, ec, youE);
  const range = h('input', { type: 'range', min: kmOf(X0), max: kmOf(X1), step: .05, 'aria-label': 'Position along the line, kilometres from the coast', oninput: () => { stopAnim(); view.c = +range.value * 1000 + X_WEST; changed(); } });
  const btn = (text, label, act) => h('button', { type: 'button', class: 'abtn', 'aria-label': label, onclick: act }, text);
  const ctl = h('div', { class: 'actl' }, btn('Whole line', 'Show the whole line', () => go(whole170())), btn('Around you', 'Show the few kilometres around you', () => go(around(p.X, 6000))),
    btn('\u2212', 'Zoom out', () => zoomBy(1 / 1.8)), btn('+', 'Zoom in', () => zoomBy(1.8)), h('label', { class: 'apos' }, h('span', {}, 'Along the line'), range));
  const tip = h('p', { class: 'tip', role: 'status' }), scaleNote = h('span', { class: 'anote' }), card = h('aside', { class: 'acard', tabindex: -1, 'aria-live': 'polite' });
  const chip = d => h('button', { type: 'button', class: 'achip', 'data-id': d.id, onclick: e => select(d, e) }, icon(d), h('span', {}, d.name), d.status !== 'built' && h('em', {}, d.status));
  const index = h('div', { class: 'aindex' }), lead = h('p', { class: 'alead' }), planHead = h('h3', {}, 'Plan ', scaleNote);
  const el = h('div', { class: 'atlasgrid' },
    h('div', { class: 'amain' }, lead, over, regs, ctl, planHead, planBox,
      h('h3', {}, 'Side elevation, seen from the south ', h('span', { class: 'anote' }, `Filled: south side. Outlined: north. Dashed: reserved, not built yet.${NETWORK.school ? ' Small signs: class terraces.' : ''}`)), elevBox,
      tip),
    card, index);
  /** Read the lists from districts.js. True when they have changed since the last reading; the region buttons and the index are then made again. */
  function census() {
    const k = `${DISTRICTS.length}/${REGIONS.length}`; if (k === stamp) return false; stamp = k;
    STATIONS = DISTRICTS.filter(isStation); NAMED = DISTRICTS.filter(d => !isStation(d));
    X0 = X_WEST - 1500; X1 = X_EAST + 1500; for (const d of DISTRICTS) { X0 = Math.min(X0, d.x0 - 1500); X1 = Math.max(X1, d.x1 + 1500); } SPAN = X1 - X0;
    regs.replaceChildren(...REGIONS.map(r => h('button', { type: 'button', 'data-id': r.id, title: r.name,
      style: `left:${(r.x0 - X0) / SPAN * 100}%;width:${(r.x1 - r.x0) / SPAN * 100}%`, 'aria-label': `${r.name}, kilometre ${kmText(r.km0)} to ${kmText(r.km1)}`, onclick: e => select(r, e) }, h('span', {}, r.name))));
    index.replaceChildren(h('h3', {}, 'Places'), h('div', { class: 'achips' }, NAMED.map(chip)), h('h3', {}, 'Express stations'), h('div', { class: 'achips' }, STATIONS.filter(d => d.express).map(chip)));
    if (sel && !REGIONS.includes(sel) && !DISTRICTS.includes(sel) && !sel.cls) sel = null;
    return true;
  }
  census();

  // ================================================================ class terraces: a rule in NETWORK.school, each one placed by the function it names
  let school = null; const classes = new Map();
  function loadSchool() {
    const sc = NETWORK.school; if (school !== null || !sc?.site) return; school = false;
    import(new URL('../' + sc.site.module, import.meta.url).href).then(m => { if (typeof m[sc.site.fn] === 'function') { school = m[sc.site.fn]; invalidate(); } }).catch(() => {});
  }
  /** The class terrace of module m as an entry shaped like a district, or null. Made once for each module. */
  function classOf(m) {
    let q = classes.get(m); if (q !== undefined) return q; let v = null; try { v = school(m); } catch {}
    if (v) { const X = v.bay * BAY + (v.x || 0), sc = NETWORK.school, km = Math.round(kmOf(X) * 100) / 100;
      q = { cls: true, id: `class-${m}`, name: `${sc.name || 'Class terrace'}, module ${m}`, type: 'class terrace', status: 'built', bays: null, x0: X, x1: X, km0: km, km1: km,
        level: v.level, side: Math.sign(v.z), z: v.z, onBridge: Math.abs(v.z) < EDGE, outside: false, text: sc.text || '', place: null, target: null, region: regionAt(X).id }; } else q = null;
    classes.set(m, q); return q;
  }
  /** Calls f(entry) for the class terrace of every module in view, once the stretch is close enough to show modules. */
  function eachClass(f) {
    const sc = NETWORK.school; if (!sc || MODULE * view.s <= 44) return; if (!school) return loadSchool();
    const m0 = Math.max(sc.firstModule || 1, Math.floor((inv(G) - X_WEST) / MODULE)), m1 = Math.min((sc.firstModule || 1) + sc.terraces - 1, Math.floor((inv(W) - X_WEST) / MODULE) + 2);
    for (let m = m0; m <= m1; m++) { const q = classOf(m); if (q) { const px = x(q.x0); if (px > G + 4 && px < W - 4) f(q, px); } }
  }

  // ================================================================ colours (the page's own inks, read again when night falls)
  function inks() {
    const st = getComputedStyle(el), v = n => hex(st.getPropertyValue(n)), get = (n, d) => v(n) || hex(d);
    const q = { paper: get('--paper', '#e6ebea'), ink: get('--ink', '#18211f'), soft: get('--soft', '#55625f'), rule: get('--rule', '#b9c4c1'), well: get('--well', '#d5dddb'), you: get('--you', '#0b7a57'), sun: get('--sun', '#e2b13c'), rock: get('--rock', '#a98a6c'), steel: get('--steel', '#8fa3a8'), water: get('--water', '#3d7f97') };
    q.region = new Map(REGIONS.map(r => [r.id, v(r.token) || hex(r.colour) || q.steel]));
    q.land = mix(q.paper, q.sun, .16); q.sea = mix(q.water, q.paper, .3); q.deep = mix(q.water, q.ink, .22);
    C = q; for (const b of regs.children) { const c = q.region.get(b.dataset.id); b.style.background = css(c); b.style.color = luma(c) > .5 ? '#18211f' : '#f4f7f6'; }
    if (coarse.h) paint(coarse); if (fine.ok) paint(fine);
  }

  // ================================================================ terrain: the model's own ground, sampled lazily
  const grid = () => ({ n: 0, m: 0, X: 0, dX: 1, z: 0, dz: 1, h: null, cv: null, ok: false });
  const coarse = grid(), fine = grid(); let job = 0, wait = 0;
  /** Fill g.h over its lattice a few milliseconds at a time, then colour it. A newer job cancels this one. */
  function sample(g, then) {
    const id = ++job, n = g.n, m = g.m, hgt = new Float32Array(n * m); let i = 0;
    const step = () => {
      if (id !== job || !geo) return; const t = performance.now();
      for (; i < n && performance.now() - t < 7; i++) for (let j = 0; j < m; j++) hgt[j * n + i] = geo.landHeight(g.X + i * g.dX, g.z + j * g.dz);
      if (i < n) return setTimeout(step, 0);
      g.h = hgt; g.ok = true; paint(g); then?.(); invalidate();
    };
    step();
  }
  /** Heights to colours: sea by depth, land from pale sand to granite by height, lit from the north-west. */
  function paint(g) {
    const { n, m, h: hgt } = g; if (!hgt || !C) return; g.cv ||= document.createElement('canvas'); g.cv.width = n; g.cv.height = m;
    const c2 = g.cv.getContext('2d'), img = c2.createImageData(n, m), d = img.data;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const v = hgt[j * n + i], o = (j * n + i) * 4; let c;
      if (v <= SEA + .05) c = mix(C.sea, C.deep, clamp((SEA - v) / 30, 0, 1));
      else {
        const a = hgt[j * n + Math.max(0, i - 1)], b = hgt[j * n + Math.min(n - 1, i + 1)], e = hgt[Math.max(0, j - 1) * n + i], f = hgt[Math.min(m - 1, j + 1) * n + i];
        const lit = clamp(1 + 1.5 * ((b - a) / (2 * g.dX) + (f - e) / (2 * g.dz)), .72, 1.16); c = mix(C.land, C.rock, Math.sqrt(clamp(v / 520, 0, 1)));
        c = [Math.min(255, c[0] * lit), Math.min(255, c[1] * lit), Math.min(255, c[2] * lit)];
      }
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
    c2.putImageData(img, 0, 0);
  }
  function loadGround() {
    if (geo || geo === false) return;
    geo = false; import('../world/exterior-geo.js').then(m => {
      if (typeof m.landHeight !== 'function') return; geo = m;
      Object.assign(coarse, { dX: 400, dz: 300, X: X0, z: -ZSPAN, n: Math.ceil(SPAN / 400) + 1, m: 2 * ZSPAN / 300 + 1 });
      sample(coarse, refine); invalidate();
    }).catch(() => {});
  }
  /** Once the view has been still for a moment, sample it again at the size it is drawn. */
  function refine() {
    clearTimeout(wait); if (!geo || !coarse.ok) return;
    wait = setTimeout(() => {
      const cell = 4, dX = cell / view.s, dz = cell / sz(); if (dX > coarse.dX * .7) { fine.ok = false; return; }
      const a = Math.max(X0, inv(G)), b = Math.min(X1, inv(W)), half = Math.min(ZSPAN, HP / 2 / sz());
      const g = { ...grid(), dX, dz, X: a, z: -half, n: Math.ceil((b - a) / dX) + 1, m: Math.ceil(2 * half / dz) + 1 };
      sample(g, () => Object.assign(fine, g));
    }, 160);
  }
  function drawGround(g, c, mid, k) {
    if (!g.ok || !g.cv) return; c.imageSmoothingEnabled = true;
    c.drawImage(g.cv, x(g.X - g.dX / 2), mid + (g.z - g.dz / 2) * k, g.n * g.dX * view.s, g.m * g.dz * k);
  }

  // ================================================================ the view
  const whole170 = () => ({ c: (X0 + X1) / 2, s: sMin() }), around = (X, span) => ({ c: X, s: WV() / span });
  function fix(v) { v.s = clamp(v.s, sMin(), Math.max(sMin(), SY)); const half = WV() / 2 / v.s; v.c = half * 2 >= SPAN ? (X0 + X1) / 2 : clamp(v.c, X0 + half, X1 - half); return v; }
  function changed() { fix(view); invalidate(); refine(); }
  function invalidate() { if (dirty || !el.isConnected) return; dirty = true; requestAnimationFrame(frame); }
  function stopAnim() { anim = null; }
  /** Move the view to v, gliding unless motion is reduced. */
  function go(v) {
    fix(v); if (still() || !seen) { stopAnim(); view.c = v.c; view.s = v.s; return changed(); }
    anim = { c0: view.c, s0: view.s, c1: v.c, s1: v.s, t0: performance.now() }; invalidate();
  }
  const zoomBy = (f, px = G + WV() / 2) => { stopAnim(); const X = inv(px); view.s = clamp(view.s * f, sMin(), Math.max(sMin(), SY)); view.c = X - (px - G - WV() / 2) / view.s; changed(); };
  function frame(t) {
    dirty = false; if (!el.isConnected) return;
    if (anim) {
      const k = clamp((t - anim.t0) / 320, 0, 1), e = k * k * (3 - 2 * k);
      view.s = Math.exp(Math.log(anim.s0) + (Math.log(anim.s1) - Math.log(anim.s0)) * e); view.c = anim.c0 + (anim.c1 - anim.c0) * e; fix(view);
      if (k >= 1) { anim = null; refine(); } else invalidate();
    }
    draw();
  }
  function fit(cv, w, hgt) { cv.width = Math.round(w * dpr); cv.height = Math.round(hgt * dpr); cv.style.height = hgt + 'px'; const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); return c; }
  let gO, gP, gE, tall = 0;
  function layout() {
    tall = innerHeight; const w = Math.max(260, Math.floor(planBox.clientWidth)), keep = seen ? WV() / view.s : 0; W = w; G = w < 620 ? 0 : 118;
    const room = innerHeight - 424; HP = G ? Math.round(clamp(room * .47, 156, 232)) : 200; HE = G ? Math.round(clamp(room * .53, 180, 262)) : 240; E_GROUND = HE - 46; SY = (E_GROUND - E_TOP) / HEIGHT; WO = Math.max(260, Math.floor(over.clientWidth)); dpr = Math.min(2, devicePixelRatio || 1);
    gO = fit(oc, WO, HO); gP = fit(pc, W, HP); gE = fit(ec, W, HE); if (keep) view.s = WV() / keep;
    for (const b of regs.children) b.classList.toggle('tight', b.firstChild.offsetWidth > b.clientWidth - 6);
    const say = `All ${Math.round(kmOf(X_EAST))} km, in ${REGIONS.length} stretches. Choose a stretch or a place; ${narrow() ? 'drag the plan to move along, and use + and \u2212 to zoom.' : 'drag or scroll the plan to move and zoom.'}`; if (lead.textContent !== say) lead.textContent = say;
  }

  // ================================================================ drawing
  const font = (c, px, bold) => { c.font = `${bold ? 700 : 400} ${px}px ${FONT}`; };
  const widths = new Map(), tw = (c, t) => { const k = c.font + t; let v = widths.get(k); if (v == null) widths.set(k, v = c.measureText(t).width); return v; };
  /** Text with a halo of paper behind it, so it reads over anything. */
  function label(c, t, px, py, col, align = 'left') { c.textAlign = align; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = rgba(C.paper, .88); c.strokeText(t, px, py); c.fillStyle = col; c.fillText(t, px, py); }
  function badge(c, d, px, py, on, hollow, r = 10) {
    const k = r / 10; c.beginPath(); c.arc(px, py, r, 0, 6.2832); c.fillStyle = css(hollow ? C.paper : on ? C.you : C.ink); c.fill(); c.lineWidth = on ? 2.5 : 1.5; c.strokeStyle = css(on ? C.you : C.ink); c.stroke();
    c.save(); c.translate(px - 6.4 * k, py - 6.4 * k); c.scale(.8 * k, .8 * k); c.lineWidth = 1.5; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = css(hollow ? (on ? C.you : C.ink) : C.paper); c.stroke(path2d(d)); c.restore();
  }
  const gutter = (c, hgt) => { c.fillStyle = css(C.paper); c.fillRect(0, 0, G, hgt); c.fillStyle = css(C.rule); c.fillRect(G - 1, 0, 1, hgt); };
  const rows = { n: [[], []], s: [[], []], e: [[], [], [], [], [], [], []] };
  const free = (row, a, b) => { for (let i = 0; i < row.length; i += 2) if (a < row[i + 1] + 8 && b > row[i] - 8) return false; row.push(a, b); return true; };
  const hitsP = [], hitsE = [];
  const axisStep = () => { const want = (G ? 120 : 84) / view.s; for (const v of [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000]) if (v >= want) return v; return 50000; };
  const isSel = q => sel === q;
  /** A count of places that crowd together. */
  function count(c, g, px, py, r = 12) { c.beginPath(); c.arc(px, py, r, 0, 6.2832); c.fillStyle = css(C.ink); c.fill(); c.strokeStyle = css(C.paper); c.lineWidth = 2; c.stroke();
    font(c, r < 10 ? 13 : 15, true); c.fillStyle = css(C.paper); c.textAlign = 'center'; c.fillText(String(g.length), px, py + (r < 10 ? 4 : 5)); }
  // Where "You" stands in the plan and the elevation as last drawn, so that signs and names can keep clear of it.
  const you = { px: 0, on: false, pP: 0, pE: 0, under: false };
  const span2 = (a0, a1, b0, b1) => a0 < b1 && a1 > b0;

  function drawOverview() {
    const c = gO, base = 46, top = 5, prof = geo?.PROFILE; c.clearRect(0, 0, WO, HO);
    const peak = prof ? Math.max(...prof) : Math.max(...REGIONS.map(r => r.ground[1])), yv = m => base - m / peak * (base - top);
    c.fillStyle = css(C.sea); c.fillRect(0, yv(0) - 1, xo(X_WEST), base - yv(0) + 1);
    for (const r of REGIONS) {
      const col = C.region.get(r.id); c.beginPath(); c.moveTo(xo(r.x0), base);
      if (prof) { const k0 = Math.max(0, Math.floor(r.km0)), k1 = Math.min(prof.length - 1, Math.ceil(r.km1));
        const at = k => { const i = clamp(Math.floor(k), 0, prof.length - 2), f = clamp(k - i, 0, 1); return prof[i] * (1 - f) + prof[i + 1] * f; };
        c.lineTo(xo(r.x0), yv(at(r.km0))); for (let k = k0 + 1; k < k1; k++) c.lineTo(xo(k * 1000 + X_WEST), yv(prof[k])); c.lineTo(xo(r.x1), yv(at(r.km1)));
      } else { c.lineTo(xo(r.x0), yv(r.ground[0])); c.lineTo(xo(r.x1), yv(r.ground[1])); }
      c.lineTo(xo(r.x1), base); c.closePath(); c.fillStyle = rgba(col, .8); c.fill();
    }
    c.fillStyle = css(C.ink); c.fillRect(xo(X_WEST), base, xo(X_EAST) - xo(X_WEST), 2);
    for (const q of STATIONS) c.fillRect(xo(q.x0) - (q.express ? 1 : .5), base + 3, q.express ? 2 : 1, q.express ? 9 : 5);
    for (const d of NAMED) if (!lineLong(d)) { c.beginPath(); c.arc(xo((d.x0 + d.x1) / 2), base - 4, 2, 0, 6.2832); c.fillStyle = css(isSel(d) ? C.you : C.ink); c.fill(); }
    font(c, 15); const step = WO < 620 ? 50 : 25, end = Math.floor(kmOf(X_EAST));
    for (let k = 0; k <= end; k += step) label(c, k ? `${k} km` : 'Sea', xo(k * 1000 + X_WEST), HO - 6, css(C.soft), k ? 'center' : 'left');
    if (end % step > step * .45) label(c, `${end} km`, xo(X_EAST), HO - 6, css(C.soft), 'right');
    if (WO > 700) label(c, `The real ground under the line, up to ${whole(peak)} m above the sea`, xo(X_WEST + 14000), top + 13, css(C.soft));
    const a = clamp(xo(inv(G)), 0, WO), b = clamp(xo(inv(W)), 0, WO); win.style.transform = `translateX(${a}px)`; win.style.width = `${Math.max(3, b - a)}px`; win.hidden = b - a > WO - 2;
  }

  function drawPlan() {
    const c = gP, mid = HP / 2, k = sz(), s1 = view.s, xa = x(X_WEST), xb = x(X_EAST), b0 = Math.max(0, bayAt(inv(G))), b1 = Math.min(BAYS - 1, bayAt(inv(W))), detail = HALF * k > 14;
    c.fillStyle = css(C.well); c.fillRect(0, 0, W, HP); drawGround(coarse, c, mid, k); if (fine.ok && Math.abs(fine.dX * s1 - 4) < 3) drawGround(fine, c, mid, k);
    // the building: one bar, or its two blades, boulevards, cores and shuttle stops once there is room
    const hh = Math.max(HALF * k, 3.5), l = Math.max(G - 2, xa), wd = Math.min(W + 2, xb) - l;
    c.fillStyle = css(mix(C.steel, C.ink, .25)); c.fillRect(l, mid - hh, wd, hh * 2);
    if (detail) {
      c.fillStyle = css(mix(C.steel, C.paper, .55)); c.fillRect(l, mid - FACE * k, wd, 2 * FACE * k); c.fillStyle = css(C.paper); c.fillRect(l, mid - EDGE * k, wd, 2 * EDGE * k);
      if (BAY * s1 > 7) for (let i = b0; i <= b1; i++) {
        if (kindOf(i) !== 'gate') { c.fillStyle = css(C.ink); for (const g of [-1, 1]) c.fillRect(x(i * BAY - CORE_HALF_X), mid + (g < 0 ? -CORE_BACK : FACE) * k, 2 * CORE_HALF_X * s1, (CORE_BACK - FACE) * k); }
        if (i >= NETWORK.shuttle.firstBay && (i - NETWORK.shuttle.firstBay) % NETWORK.shuttle.everyBays === 0) { c.fillStyle = css(C.sun); for (const g of [-1, 1]) c.fillRect(x(i * BAY) - 4, mid + g * 30 * k - 2, 8, 4); }
      }
    }
    if (MODULE * s1 > 44) { c.fillStyle = css(C.ink); for (let m = Math.max(0, Math.floor((inv(G) - X_WEST) / MODULE)); m * MODULE + X_WEST < Math.min(X_EAST, inv(W)); m++) c.fillRect(x(m * MODULE + X_WEST) - .5, mid - hh - 7, 1, 2 * hh + 14); }
    // regions: a ribbon along the top, a rule at each boundary, the name where it fits
    font(c, 16, true);
    for (const r of REGIONS) { const a = x(r.x0), b = x(r.x1); if (b < G || a > W) continue; const col = C.region.get(r.id);
      c.fillStyle = css(col); c.fillRect(a, 0, b - a, isSel(r) ? 8 : 5); if (a > G) { c.fillStyle = rgba(C.ink, .5); c.fillRect(a - .5, 0, 1, HP - 26); }
      const va = Math.max(a, G), vb = Math.min(b, W), t = r.name; if (vb - va > tw(c, t) + 16) label(c, t, va + 8, 22, css(C.ink)); }
    // stations on the centre line
    for (const q of STATIONS) { const px = x(q.x0); if (px < G - 8 || px > W + 8) continue; const r = q.express ? 4.5 : 2.8, on = isSel(q);
      c.beginPath(); c.arc(px, mid, on ? r + 2 : r, 0, 6.2832); c.fillStyle = css(q.express || on ? C.paper : C.ink); c.fill(); c.lineWidth = q.express ? 2.2 : 1; c.strokeStyle = css(on ? C.you : C.ink); c.stroke(); hitsP.push(px, mid, 9, q); }
    // places: footprints, then signs, with the ones that crowd together gathered into one count
    const marks = [], all = []; let group = null; rows.n[0].length = rows.n[1].length = rows.s[0].length = rows.s[1].length = 0;
    // "You": a sign that would sit on it is lifted clear on a stem and named beside itself; the word You then goes under the dot, and no name is written through it
    const yx = you.px, yy = you.pP, near = (px, py) => you.on && Math.abs(px - yx) < 24 && Math.abs(py - yy) < 24; you.under = false;
    const put = [], taken = [], hitsPut = (px, py) => { for (let i = 0; i < put.length; i += 2) if (Math.abs(put[i] - px) < 24 && Math.abs(put[i + 1] - py) < 24) return true; return false; };
    const lift = (px, py, south) => { let to = south ? yy + 28 : yy - 28; if (to < 34 || to > HP - 40 || hitsPut(px, to)) to = 2 * yy - to; if (to < yy) you.under = true; put.push(px, to);
      c.strokeStyle = css(C.ink); c.lineWidth = 1.2; c.beginPath(); c.moveTo(px, py); c.lineTo(px, to); c.stroke(); c.beginPath(); c.arc(px, py, 2, 0, 6.2832); c.fillStyle = css(C.ink); c.fill(); return to; };
    const beside = (t, px, py, bold, keep) => { font(c, 16, bold); const w = tw(c, t), right = px + 18 + w < W - 6, a = right ? px - 14 : px - 18 - w, b = right ? px + 18 + w : px + 14;
      for (let i = 0; i < taken.length; i += 3) if (span2(a, b, taken[i], taken[i + 1]) && Math.abs(taken[i + 2] - py) < 18) return;      // another name is written there: the sign alone
      taken.push(a, b, py); if (keep) for (const R of [rows.n, rows.s]) for (let i = 0; i < 2; i++) { const y = R === rows.n ? 58 - i * 18 : HP - 47 + i * 19; if (span2(py - 12, py + 12, y - 13, y + 3)) R[i].push(a, b); }
      label(c, t, right ? px + 16 : px - 16, py + 5, css(C.ink), right ? 'left' : 'right'); };
    // class terraces, under the places
    eachClass((q, px) => { const py = mid + q.z * k, on = isSel(q); badge(c, q, px, py, on, q.side < 0, on ? 9 : 7); hitsP.push(px, py, 11, q); if (on || MODULE * s1 > 700) all.push({ d: q, px, py, on, out: false, off: 0, drawn: true }); });
    for (const d of NAMED) { if (lineLong(d)) continue; const a = x(d.x0), b = x(d.x1), px = (a + b) / 2; if (b < G - 12 || a > W + 30) continue;
      const out = isOutside(d), z = zOf(d), lim = Math.max(hh + 13, Math.min(44, HP / 2 - 50)), py = out ? clamp(mid + z * k, mid - lim, mid + lim) : mid + d.side * (FACE + HALF) / 2 * k, on = isSel(d);
      const off = out && Math.abs(mid + z * k - py) > 6 ? z : 0;      // farther out than the band can show: its sign says how far
      if (d.bays && b - a > 5) { const za = d.side > 0 ? EDGE : -HALF, zb = d.side < 0 ? -EDGE : HALF, t = mid + za * k, hgt = Math.max((zb - za) * k, 7); c.fillStyle = rgba(C.you, on ? .5 : .28); c.fillRect(a, detail ? t : mid - hgt / 2, b - a, hgt);
        c.lineWidth = on ? 2.5 : 1.2; c.strokeStyle = css(on ? C.you : C.ink); c.setLineDash(d.status === 'built' ? [] : [5, 4]); c.strokeRect(a, detail ? t : mid - hgt / 2, b - a, hgt); c.setLineDash([]); }
      if (px < G - 4 || px > W + 4) continue;                    // its middle is off the drawing: the footprint alone
      all.push({ d, px, py, on, out, off }); }
    all.sort((a, b) => a.px - b.px);
    for (const m of all) { if (group && m.px - group[group.length - 1].px < 24 && m.px - group[0].px < 64 && !m.on && !group[0].on) group.push(m); else marks.push(group = [m]); }
    const place = (t, px, py, side, bold) => { font(c, 16, bold); const w = tw(c, t), a = clamp(px - w / 2, G + 6, W - w - 6), order = side > 0 ? ['s', 'n'] : ['n', 's'];
      for (const o of order) for (let i = 0; i < 2; i++) { const R = o === 'n' ? rows.n[i] : rows.s[i]; if (!free(R, a, a + w)) continue; const y = o === 'n' ? 58 - i * 18 : HP - 47 + i * 19;
        c.strokeStyle = rgba(C.ink, .55); c.lineWidth = 1; c.beginPath(); c.moveTo(px, py + (o === 'n' ? -10 : 10)); c.lineTo(clamp(px, a + 4, a + w - 4), o === 'n' ? y + 3 : y - 13); c.stroke(); label(c, t, a, y, css(C.ink)); return; } };
    // the word You keeps its own width of the rows of names clear
    if (you.on) for (const R of [rows.n, rows.s]) for (let i = 0; i < 2; i++) { const y = R === rows.n ? 58 - i * 18 : HP - 47 + i * 19; if (span2(yy - 33, yy + 33, y - 13, y + 3)) R[i].push(yx - 22, yx + 22); }
    // a sign out in the desert is named beside itself, first, and keeps that much of the rows of names clear
    const desert = m => m.out && Math.abs(m.py - mid) > 20, first = g => g.length === 1 && desert(g[0]) ? 0 : g[0].on ? 1 : 2;
    marks.sort((a, b) => first(a) - first(b) || a.length - b.length);
    for (const g of marks) {
      if (first(g) === 0) { const m = g[0], t = !m.off ? m.d.name : zKnown(m.d) ? `${m.d.name}, ${far(Math.abs(m.off) - HALF)} ${m.off < 0 ? 'north' : 'south'} of the wall` : `${m.d.name}, farther ${m.off < 0 ? 'north' : 'south'}`; font(c, 16, m.on); const w = tw(c, t);
        let right = m.px + 16 + w < W - 6; if (right && you.on && span2(m.px - 12, m.px + 16 + w, yx - 22, yx + 22) && Math.abs(m.py - yy) < 36 && m.px - 16 - w > G + 4) right = false;      // not through You
        const a = right ? m.px - 12 : m.px - 16 - w, b = right ? m.px + 16 + w : m.px + 12, R = m.py > mid ? rows.s : rows.n;
        R[0].push(a, b); R[1].push(a, b); taken.push(a, b, m.py); put.push(m.px, m.py); badge(c, m.d, m.px, m.py, m.on, true); hitsP.push(m.px, m.py, 13, m.d); label(c, t, right ? m.px + 15 : m.px - 15, m.py + 5, css(C.ink), right ? 'left' : 'right');
        if (m.off) { const g2 = Math.sign(m.off), ty = m.py + g2 * 13; c.beginPath(); c.moveTo(m.px - 5, ty); c.lineTo(m.px + 5, ty); c.lineTo(m.px, ty + g2 * 6); c.closePath(); c.fillStyle = css(C.ink); c.fill(); }      // an arrow: farther that way
        continue; }
      if (g.length > 1) { const px = (g[0].px + g[g.length - 1].px) / 2, hop = near(px, mid), py = hop ? lift(px, mid, false) : mid; count(c, g, px, py); hitsP.push(px, py, 14, g.map(m => m.d));
        if (hop) beside(`${g.length} places`, px, py, false, true); else place(`${g.length} places`, px, py, -1); continue; }
      const m = g[0], hop = near(m.px, m.py), py = hop ? lift(m.px, m.py, m.py > yy) : m.py; if (!m.drawn || hop) badge(c, m.d, m.px, py, m.on, m.drawn ? m.d.side < 0 : m.out || m.d.status !== 'built', m.drawn ? 9 : 10); hitsP.push(m.px, py, 13, m.d);
      if (hop) beside(m.d.name, m.px, py, m.on, true); else place(m.d.name, m.px, py, m.d.side || (m.out ? Math.sign(zOf(m.d)) : -1), m.on);
    }
    // kilometres
    const step = axisStep(); font(c, 15); c.fillStyle = rgba(C.paper, .8); c.fillRect(0, HP - 22, W, 22); c.fillStyle = css(C.ink);
    for (let X = Math.ceil((inv(G) - X_WEST) / step) * step + X_WEST; X < inv(W); X += step) { const px = x(X); c.fillRect(px - .5, HP - 22, 1, 5); const kmv = (X - X_WEST) / 1000;
      if (px > G + 24 && px < W - 24) { c.textAlign = 'center'; c.fillStyle = css(C.ink); c.fillText(step < 1000 ? `${kmv.toFixed(1)} km` : `${kmv} km`, px, HP - 5); } }
    if (G) { gutter(c, HP); label(c, 'North', 8, 26, css(C.soft)); label(c, 'South', 8, HP - 30, css(C.soft)); label(c, 'The Line', 8, mid + 5, css(C.ink)); }
    const ex = k / s1; scaleNote.textContent = ex > 1.05 ? `North is up. Widths are drawn ${ex < 10 ? ex.toFixed(1) : Math.round(ex)} times too large at this zoom, so the 200 m building can be seen.` : 'North is up. True to scale.';
  }

  function drawElev() {
    const c = gE, s1 = view.s, y = Y => E_GROUND - Y * SY, xa = Math.max(G - 2, x(X_WEST)), xb = Math.min(W + 2, x(X_EAST)), b0 = Math.max(0, bayAt(inv(G))), b1 = Math.min(BAYS - 1, bayAt(inv(W)));
    c.clearRect(0, 0, W, HE); c.fillStyle = css(C.well); c.fillRect(0, E_GROUND, W, HE - E_GROUND);
    if (x(X_WEST) > 0) { c.fillStyle = css(C.sea); c.fillRect(0, y(SEA), x(X_WEST), HE - y(SEA)); }
    c.fillStyle = rgba(C.steel, .5); c.fillRect(xa, y(HEIGHT), xb - xa, HEIGHT * SY);
    if (BAY * s1 > 7) { c.fillStyle = rgba(C.ink, .28); for (let i = b0; i <= b1; i++) if (kindOf(i) !== 'gate') c.fillRect(x(i * BAY - CORE_HALF_X), y(HEIGHT), Math.max(1, 2 * CORE_HALF_X * s1), HEIGHT * SY); }
    c.fillStyle = css(C.ink); for (let lv = 1; lv <= 5; lv++) c.fillRect(xa, y(lv * DECK_PITCH), xb - xa, Math.max(1.5, DECK_T * SY * .5)); c.fillRect(0, E_GROUND, W, 1.5);
    if (MODULE * s1 > 44) { font(c, 14); c.textAlign = 'center';      // the 800 m modules, numbered from the coast
      for (let m = Math.max(0, Math.floor((inv(G) - X_WEST) / MODULE)); m * MODULE + X_WEST < Math.min(X_EAST, inv(W)); m++) { const X = m * MODULE + X_WEST; c.fillStyle = css(C.ink); c.fillRect(x(X) - .5, 9, 1, y(HEIGHT) - 9);
        c.fillStyle = css(C.soft); if (G || x(X + MODULE / 2) > 130) c.fillText(MODULE * s1 > 96 ? `Module ${m + 1}` : `${m + 1}`, x(X + MODULE / 2), 19); } }
    for (const r of REGIONS) { const a = x(r.x0), b = x(r.x1); if (b < G || a > W) continue; c.fillStyle = css(C.region.get(r.id)); c.fillRect(a, 0, b - a, isSel(r) ? 8 : 5); }
    // the railway and its stations
    const ry = y(NETWORK.rail.y); c.fillStyle = rgba(C.ink, .6); c.fillRect(xa, ry, xb - xa, 1); for (const R of rows.e) R.length = 0; font(c, 15);
    const levels = lv => lv === 5 ? 'Roof, 500 m' : lv ? `Level ${lv}, ${lv * 100} m` : 'Canyon floor'; if (!G) for (let lv = 0; lv <= 5; lv++) rows.e[lv].push(W - 10 - tw(c, levels(lv)), W);      // without a gutter the levels are named at the east end, where little stands
    const last = STATIONS.length - 1, rank = (q, i) => i === 0 || i === last ? 0 : q.express ? 1 : 2;
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i <= last; i++) { const q = STATIONS[i]; if (rank(q, i) !== pass) continue; const px = x(q.x0); if (px < G - 8 || px > W + 8) continue; const on = isSel(q), w = q.express ? 9 : 5;
      c.fillStyle = rgba(C.ink, .45); c.fillRect(px - .5, E_GROUND, 1, ry - E_GROUND); c.fillStyle = css(on ? C.you : C.ink); c.fillRect(px - w / 2, ry - 2, w, q.express ? 6 : 4); hitsE.push(px, ry, 10, q);
      const t = q.name, tww = tw(c, t), a = clamp(px - tww / 2, G + 4, W - tww - 4); if (free(rows.e[6], a, a + tww)) label(c, t, a, HE - 6, css(on ? C.you : C.ink)); }
    // places, each on its own level: blocks first, then signs (those that crowd on one level gathered into a count), then names
    const marks = []; let group = null; const R0 = clamp(DECK_PITCH * SY / 2 - 1.5, 7.5, 12), RB = Math.min(10, R0), yx = you.px, yy = you.pE;      // signs small enough that two levels do not touch
    // "You": a sign that would sit on it or under its name stands beside it instead
    const clear = (px, py, r) => you.on && Math.abs(px - yx) < r + 12 && py - yy > -(r + 34) && py - yy < r + 8 ? (yx + r + 15 < W - 70 ? yx + r + 15 : yx - r - 15) : px;
    for (let lv = 0; lv <= 5; lv++) if (you.on && span2(yy - 33, yy + 8, y(lv * DECK_PITCH + 42) - 8, y(lv * DECK_PITCH + 42) + 8)) rows.e[lv].push(yx - 16, yx + 16);
    eachClass((q, px) => { const on = isSel(q), r = on ? 8.5 : 6.5, px2 = clear(px, y(q.level * DECK_PITCH) - r - 1, r), py = y(q.level * DECK_PITCH) - r - 1; badge(c, q, px2, py, on, q.side < 0, r); hitsE.push(px2, py, 10, q);
      if (on) { font(c, 15, true); const w = tw(c, q.name), lx = px2 + r + 5 + w < W - 4 ? px2 + r + 5 : px2 - r - 5 - w; label(c, q.name, lx, py + 5, css(C.ink)); rows.e[clamp(q.level, 0, 5)].push(lx, lx + w); } });
    for (const d of NAMED) { const a = x(d.x0), b = x(d.x1); if (b < G - 12 || a > W + 30) continue; const on = isSel(d), all = lineLong(d), out = isOutside(d), lv = d.level;
      if (out && d.x1 > X_WEST && d.x0 < X_EAST) continue;      // beside a wall, not beyond an end: it is on the plan, and has no place in a section of the building
      if (out || (lv == null && !d.bays)) { const px = (a + b) / 2, py = out ? y((DECK_PITCH - DECK_T) / 2) : y(HEIGHT / 2); if (px < G - 4 || px > W + 4) continue;
        if (!out) { c.strokeStyle = rgba(C.ink, .5); c.setLineDash([3, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(px, y(HEIGHT)); c.lineTo(px, E_GROUND); c.stroke(); c.setLineDash([]); }
        marks.push({ d, px, py: Math.round(py * 2) / 2, on, hollow: out, row: out ? 0 : 3, w: 0 }); continue; }
      const ya = lv == null ? 0 : lv < 0 ? NETWORK.rail.y : lv * DECK_PITCH, yb = lv == null ? HEIGHT : lv < 0 ? ya + 12 : lv === 5 ? HEIGHT + 14 : ya + DECK_PITCH - DECK_T, t = y(yb), hgt = (yb - ya) * SY, wide = b - a > 7;
      if (wide) { const l = Math.max(a, G - 4), r = Math.min(b, W + 4); c.fillStyle = rgba(C.you, d.side < 0 ? .1 : all ? .3 : on ? .6 : .4); c.fillRect(l, t, r - l, hgt);
        if (!all) { c.lineWidth = on ? 2.5 : 1.2; c.strokeStyle = css(on ? C.you : C.ink); c.setLineDash(d.status === 'built' ? [] : [5, 4]); c.strokeRect(l, t, r - l, hgt); c.setLineDash([]); } }
      if (all) { hitsE.push(clamp(x(X_WEST) + 60, G + 60, W - 60), t - 2, 13, d); continue; }
      if (wide ? Math.min(b, W) - Math.max(a, G) < 28 : (a + b) / 2 < G - 4 || (a + b) / 2 > W + 4) continue;      // too little of it in view to name
      marks.push({ d, px: clamp((a + b) / 2, Math.max(a, G + 12), Math.max(G + 12, Math.min(b, W - 12))), py: Math.round((lv == null ? y(HEIGHT) + 18 : t + hgt / 2) * 2) / 2, on, hollow: d.status !== 'built', row: lv == null ? 6 : clamp(lv, 0, 5), w: wide ? b - a : 0 }); }
    marks.sort((a, b) => a.py - b.py || a.px - b.px); const singles = [];
    for (const m of marks) { if (group && m.py === group[0].py && m.px - group[group.length - 1].px < 24 && m.px - group[0].px < 64 && !m.on && !group[0].on && m.w < 30 && group[0].w < 30) group.push(m); else singles.push(group = [m]); }
    let was = null;      // set the signs out: clear of You, then of the sign before on the same level
    for (const g of singles) { const m = g[0]; g.r = g.length > 1 ? R0 : m.w < 30 ? RB : 0; g.px = g.length > 1 ? (m.px + g[g.length - 1].px) / 2 : m.px; if (!g.r) continue; g.px = clear(g.px, m.py, g.r);
      if (was && Math.abs(was[0].py - m.py) < 1 && g.px - was.px < was.r + g.r + 2) g.px = was.px + was.r + g.r + 2; was = g; }
    for (const g of singles) {
      if (g.length > 1) { count(c, g, g.px, g[0].py, R0); hitsE.push(g.px, g[0].py, 14, g.map(m => m.d)); continue; }
      const m = g[0]; if (m.w < 30) { m.px = g.px; badge(c, m.d, m.px, m.py, m.on, m.hollow, RB); } hitsE.push(m.px, m.py, clamp(m.w / 2, 13, 40), m.d); }
    const onSign = (g, l, w) => { for (const o of singles) if (o !== g && o.r && Math.abs(o[0].py - g[0].py) < 1 && span2(l, l + w, o.px - o.r - 2, o.px + o.r + 2)) return true; return false; };      // a name does not run over the next sign
    for (const g of singles) { const m = g[0], many = g.length > 1, name = many ? `${g.length} places` : m.d.name; font(c, 15, m.on); const w = tw(c, name), px = many ? g.px : m.px, R = rows.e[m.row === 6 ? 5 : m.row];
      let lx = !many && m.w > w + 12 ? clamp(px - w / 2, G + 4, W - w - 4) : px + Math.max(m.w / 2, 10) + 5;
      if (you.on && m.w >= 30 && span2(lx, lx + w, yx - 20, yx + 20) && span2(m.py - 10, m.py + 8, yy - 33, yy + 8)) lx = yx + 38 + w < W - 4 ? yx + 38 : yx - 26 - w;      // a name inside its block steps aside for You
      const ok = l => l > G + 2 && l + w < W - 4 && !onSign(g, l, w) && free(R, l - 12, l + w), left = px - Math.max(m.w / 2, 10) - 5 - w;
      if (ok(lx)) label(c, name, lx, m.py + 5, css(C.ink)); else if (g.r && ok(left + 12)) label(c, name, left, m.py + 5, css(C.ink)); }
    if (G) gutter(c, HE); font(c, 15); for (let lv = 0; lv <= 5; lv++) label(c, levels(lv), G ? 8 : W - 6, y(lv * DECK_PITCH) + (G ? 5 : lv === 5 ? -5 : -4), css(C.soft), G ? 'left' : 'right');
    if (G) label(c, `Railway, \u2212${-NETWORK.rail.y} m`, 8, Math.max(ry + 5, E_GROUND + 21), css(C.soft));      // without a gutter the station names under the line say it
  }

  function draw() {
    if (!C) inks(); hitsP.length = hitsE.length = 0;
    you.px = x(p.X); you.on = !(you.px < G + 2 || you.px > W + 6); you.pP = clamp(HP / 2 + p.z * sz(), 8, HP - 30); you.pE = clamp(E_GROUND - p.y * SY, 6, HE - 8);
    drawOverview(); drawPlan(); drawElev(); marker(true);
    // the slider steps by a twelfth of the stretch shown (what a controller's stick moves it by); its ends are set on that grid so that the value is the true centre
    const st = Math.max(.05, +(WV() / view.s / 12000).toFixed(2)), v = kmOf(view.c);
    range.step = st; range.min = v - Math.ceil((v - kmOf(X0)) / st) * st; range.max = v + Math.ceil((kmOf(X1) - v) / st) * st; range.value = v; range.setAttribute('aria-valuetext', `Kilometre ${kmText(kmOf(view.c))}, showing ${far(WV() / view.s)}`);
  }
  let mX = NaN, mY = NaN, mZ = NaN;
  /** "You are here", in all three drawings. Moves DOM elements only, and only when you have moved. */
  function marker(force) {
    const X = p.X, Y = p.y, Z = p.z; if (!force && Math.abs(X - mX) < .5 && Math.abs(Y - mY) < .5 && Math.abs(Z - mZ) < .5) return; mX = X; mY = Y; mZ = Z;
    const px = x(X), off = px < G + 2 || px > W + 6; youP.hidden = youE.hidden = off;
    youO.style.transform = `translateX(${clamp(xo(X), 0, WO)}px)`;
    if (!force && (off === you.on || Math.abs(px - you.px) > 5 || Math.abs(clamp(E_GROUND - Y * SY, 6, HE - 8) - you.pE) > 5 || Math.abs(clamp(HP / 2 + Z * sz(), 8, HP - 30) - you.pP) > 5)) invalidate();      // moved far enough for the signs to be set out again
    if (force) youP.classList.toggle('under', you.under);
    if (!off) { youP.style.transform = `translate(${px}px,${clamp(HP / 2 + Z * sz(), 8, HP - 30)}px)`; youE.style.transform = `translate(${px}px,${clamp(E_GROUND - Y * SY, 6, HE - 8)}px)`; }
    if (force) rest();
  }
  const rest = () => { const r = regionAt(p.X), k = kmOf(p.X); tip.textContent = p.X > X_WEST && p.X < X_EAST ? `You are ${kmText(k)} km from the coast, in ${r.name}, module ${moduleAt(p.X)}.` : `You are outside the building, by ${r.name}.`; };

  // ================================================================ pointer, wheel, keys
  const hit = (list, px, py) => { let best = null, m = Infinity; for (let i = 0; i < list.length; i += 4) { const d = Math.hypot(px - list[i], py - list[i + 1]); if (d <= list[i + 2] && d < m) { m = d; best = list[i + 3]; } } return best; };
  function band(box, hits) {
    const pts = new Map(); let moved = 0, pinch = 0;
    const local = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    box.addEventListener('pointerdown', e => { if (e.button) return; stopAnim(); pts.set(e.pointerId, e.clientX); if (pts.size === 1) moved = 0; try { box.setPointerCapture(e.pointerId); } catch {} pinch = 0; });
    box.addEventListener('pointermove', e => {
      const [px, py] = local(e);
      if (!pts.has(e.pointerId)) { const q = hit(hits, px, py); box.style.cursor = q ? 'pointer' : 'grab'; const X = inv(px);
        tip.textContent = Array.isArray(q) ? `${q.length} places close together: choose to zoom in.` : q ? `${q.name}, kilometre ${kmText(q.km0)}.` : X > X_WEST && X < X_EAST ? `Kilometre ${kmText(kmOf(X))}, module ${moduleAt(X)}, ${regionAt(X).name}.` : `${far(X < X_WEST ? X_WEST - X : X - X_EAST)} beyond the ${X < X_WEST ? 'west' : 'east'} end.`; return; }
      const was = pts.get(e.pointerId); pts.set(e.pointerId, e.clientX);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.abs(a - b) || 1, r = box.getBoundingClientRect(); if (pinch) zoomBy(d / pinch, (a + b) / 2 - r.left); pinch = d; moved = 99; return; }
      const dx = e.clientX - was; moved += Math.abs(dx); if (moved > 4) { box.style.cursor = 'grabbing'; view.c -= dx / view.s; changed(); }
    });
    const up = e => { if (!pts.delete(e.pointerId)) return; pinch = 0; box.style.cursor = 'grab'; if (e.type !== 'pointerup' || moved > 4) return; const [px, py] = local(e), q = hit(hits, px, py);
      if (Array.isArray(q)) { const a = Math.min(...q.map(d => d.x0)), b = Math.max(...q.map(d => d.x1)); go({ c: (a + b) / 2, s: WV() / Math.max((b - a) * 1.5, WV() / Math.min(SY, view.s * 4)) }); }
      else if (q) select(q, null, false, box); else { const X = inv(px); if (X > X_WEST && X < X_EAST) select(regionAt(X), null, false, box); } };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('pointerleave', () => { if (!pts.size) rest(); });
    box.addEventListener('wheel', e => {
      if (!e.ctrlKey && narrow()) { const sc = el.closest('.in'); if (sc && sc.scrollHeight > sc.clientHeight + 4) return; }      // in one column the sheet is long: the wheel scrolls it, a pinch still zooms
      e.preventDefault(); const [px] = local(e);
      if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { stopAnim(); view.c += e.deltaX / view.s; return changed(); }
      zoomBy(Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey ? .012 : .0035)), px); }, { passive: false });
  }
  band(planBox, hitsP); band(elevBox, hitsE);
  { let down = false; const to = e => { const X = X0 + (e.clientX - over.getBoundingClientRect().left) / WO * SPAN; stopAnim(); if (WV() / view.s > SPAN * .6) view.s = WV() / 20000; view.c = X; changed(); };
    over.addEventListener('pointerdown', e => { if (e.button) return; down = true; try { over.setPointerCapture(e.pointerId); } catch {} to(e); });
    over.addEventListener('pointermove', e => { if (down) to(e); }); const end = () => { down = false; }; over.addEventListener('pointerup', end); over.addEventListener('pointercancel', end); }

  /** Keys for the whole sheet. Returns true when the key was used. */
  function key(code) {
    const stepX = WV() / view.s / 6;
    switch (code) {
      case 'ArrowLeft': stopAnim(); view.c -= stepX; changed(); return true;
      case 'ArrowRight': stopAnim(); view.c += stepX; changed(); return true;
      case 'Equal': case 'NumpadAdd': zoomBy(1.6); return true;
      case 'Minus': case 'NumpadSubtract': zoomBy(1 / 1.6); return true;
      case 'Digit0': case 'Numpad0': go(whole170()); return true;
      case 'Home': go({ c: X0, s: view.s }); return true;
      case 'End': go({ c: X1, s: view.s }); return true;
      case 'BracketLeft': case 'BracketRight': { const list = NAMED.filter(d => !lineLong(d)), at = list.indexOf(sel), d = code === 'BracketRight' ? 1 : -1;
        select(list[at < 0 ? (d > 0 ? 0 : list.length - 1) : (at + d + list.length) % list.length]); return true; }
    }
    return false;
  }
  el.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const inField = e.target.matches?.('input');
    if (inField) { if (/^Arrow|Home|End/.test(e.code)) e.stopPropagation(); return; }      // the slider keeps its own keys
    if (key(e.code)) { e.preventDefault(); e.stopPropagation(); }
  });

  // ================================================================ selection and the card
  /** Choose a region or a district. From the keyboard or a controller the card takes the focus, so its action is one press away. */
  function select(q, e, move = true, from = null) {
    if (!q) return; sel = q;
    if (move) { if (REGIONS.includes(q)) go({ c: (q.x0 + q.x1) / 2, s: WV() / ((q.x1 - q.x0) * 1.12) }); else if (lineLong(q)) go(whole170()); else go({ c: (q.x0 + q.x1) / 2, s: WV() / Math.max((q.x1 - q.x0) * 2.4, 2600) }); }
    fill(); invalidate();
    for (const b of el.querySelectorAll('[data-id]')) b.setAttribute('aria-pressed', String(b.dataset.id === q.id && (b.parentNode === regs) === REGIONS.includes(q)));
    const one = narrow(), keys = !!e && e.detail === 0;
    if (!move) reveal(false, from); else if (!keys || !one) reveal(true);
    if (keys) (card.querySelector('.ago') || card).focus({ preventScroll: !one });
  }
  /**
   * Keep what a choice has changed in sight when the sheet is longer than the window. map: bring the plan and the elevation
   * into view (a choice made in the index, below them). Otherwise, in one column, bring the head of the card into view (a choice made on the map, above it; from is the band it was made on).
   */
  function reveal(map, from) {
    const sc = el.closest('.in'); if (!sc || sc.scrollHeight <= sc.clientHeight + 4) return; const r = sc.getBoundingClientRect(); let dy = 0;
    if (map) { const a = planHead.getBoundingClientRect().top - r.top, b = elevBox.getBoundingClientRect().bottom - r.bottom; dy = a < 4 ? a - 4 : b > 0 ? Math.min(a - 4, b + 8) : 0; }
    else if (narrow()) dy = Math.max(0, Math.min(card.getBoundingClientRect().top + Math.min(150, card.offsetHeight) - r.bottom, from ? from.getBoundingClientRect().top - r.top - 4 : Infinity));      // never so far that the band just used leaves the top
    if (Math.abs(dy) > 2) sc.scrollBy({ top: dy, behavior: still() ? 'auto' : 'smooth' });
  }
  const goBtn = (text, req) => h('button', { type: 'button', class: 'ago', onclick: () => travel(req) }, text);
  const deck = () => clamp(Math.round(p.y / DECK_PITCH), 0, 5);

  /** What Go does for a district, or null. Uses the place id, then the written target, then the nearest lift lobby. */
  function request(d) {
    if (d.place) return ['Go there', { place: d.place }];
    const t = d.target;
    if (t && opts.targets) return ['Go there', { target: t, name: d.name }];
    if (isOutside(d) && !t) return null;
    const X = t ? t.X : clamp(p.X, d.x0, d.x1), bay = bayAt(clamp(X, X_WEST, X_EAST)), side = (t ? Math.sign(t.z) : d.side) || (p.z < 0 ? -1 : 1);
    if (t && t.y >= 0 && t.y <= HEIGHT && Math.abs(t.y % DECK_PITCH) < 1 && Math.abs(t.z) < HALF) return ['Go there', { bay, level: Math.round(t.y / DECK_PITCH), side }];
    if (d.level != null && d.level < 0) return ['Go to the canyon floor above it', { bay, level: 0, side }];
    if (isOutside(d)) return null;
    return [`Go to the nearest lift lobby, ${levelWord(d.level ?? deck())}`, { bay, level: d.level ?? deck(), side }];
  }
  /** How to reach a stretch of the line without fast travel: sentences. */
  function way(a, b, level, side, outside, brief) {
    const X = p.X, to = clamp(X, a, b), gap = Math.abs(to - X), dir = to > X ? 'inland' : 'towards the coast', out = [], net = NETWORK;
    if (brief) return [gap < 1 ? 'You are in this stretch of the line now.' : `It is ${far(gap)} ${dir} of where you are.`];
    if (outside) { out.push(`This is outside the building${a >= X_EAST ? ', beyond the east end' : b <= X_WEST ? (X_WEST - b < 5 ? ', just beyond the west end' : `, ${far(X_WEST - b)} beyond the west end`) : side ? `, off the ${sideWord(side)}` : ''}. No train, shuttle or lift goes there.`); if (b <= X_WEST || a >= X_EAST) return out; }
    const sY = nearestStation(X), sD = nearestStation(to), up = level === undefined ? '' : level == null ? 'It runs through several levels: any lift will do.' : `Take a lift to ${levelWord(level)}${side ? `, ${sideWord(side)}` : ''}; there is a lift core every ${net.lifts.everyMetres} m.`;
    const walkD = sD ? Math.abs(sD.x0 - to) : 0;
    if (!sY || sY === sD || gap < Math.abs(sY.x0 - X) + walkD) {
      out.push(gap < 1 ? 'You are in this stretch of the line now.' : `It is ${far(gap)} ${dir} of where you are.`);
      if (level != null && level < 0) out.push(`The platforms are ${-net.rail.y} m under the canyon floor: take a lift down to the transfer hall.`); else if (!outside) out.push(up);
      if (gap > 500) out.push(`The shuttle runs along levels ${net.shuttle.levels[0]} to ${net.shuttle.levels[net.shuttle.levels.length - 1]}, with a stop every ${net.shuttle.everyBays * BAY} m.`);
    } else {
      const n = Math.abs(sD.n - sY.n), ex = sY.express && sD.express;
      out.push(`By train: ${sY.name} is ${far(Math.abs(sY.x0 - X))} ${sY.x0 > X ? 'inland' : 'towards the coast'} of you. Take a lift down to the platforms, ${-net.rail.y} m under the floor.`);
      out.push(`Ride ${n} ${n === 1 ? 'stop' : 'stops'} ${dir} to ${sD.name} (kilometre ${kmText(sD.km0)})${ex ? '; express trains call at both' : n > 1 && !sD.express ? ', on a local train' : ''}.`);
      if (!(level != null && level < 0)) out.push(walkD < 1 ? (outside ? '' : up) : `From there it is ${far(walkD)} ${to > sD.x0 ? 'inland' : 'towards the coast'}. ${outside ? '' : up}`);
    }
    return out.filter(Boolean);
  }
  const fact = (k, v) => h('div', {}, h('dt', {}, k), h('dd', {}, v));
  function section(d) {
    const Y = y => HEIGHT - y, out = isOutside(d), lv = d.level, kids = [
      s('path', { class: 'ablade', d: `M${-HALF} 0V500H${-FACE}V0ZM${FACE} 0V500H${HALF}V0Z` }),
      s('path', { class: 'adeck', d: [1, 2, 3, 4, 5].map(k => `M${-HALF} ${Y(k * 100)}H${-EDGE}M${EDGE} ${Y(k * 100)}H${HALF}`).join('') + 'M-150 500H150' }),
      s('text', { x: -HALF, y: -14 }, 'N'), s('text', { x: HALF, y: -14, 'text-anchor': 'end' }, 'S')];
    const za = d.side > 0 ? EDGE : -HALF, zb = d.side < 0 ? -EDGE : HALF;
    if (out) for (const g of d.side ? [d.side] : [-1, 1]) kids.push(s('circle', { class: 'ahere', cx: g * 128, cy: 484, r: 16 }));
    else if (lv != null && lv < 0) kids.push(s('circle', { class: 'ahere', cx: 0, cy: Y(NETWORK.rail.y), r: 16 }));
    else if (lv == null) kids.push(s('rect', { class: 'ahere', x: d.bays ? -HALF : -EDGE, y: 0, width: d.bays ? 2 * HALF : 2 * EDGE, height: 500, opacity: .55 }));
    else kids.push(s('rect', { class: 'ahere', x: za, y: lv === 5 ? -18 : Y(lv * 100 + 84), width: zb - za, height: lv === 5 ? 18 : 84 }));
    return s('svg', { viewBox: '-152 -40 304 600', class: 'asec', role: 'img', 'aria-label': out ? 'Outside the walls' : lv == null ? 'Through several levels' : `${cap(levelWord(lv))}, ${sideWord(d.side)}` }, ...kids);
  }
  function fill() {
    const q = sel, ok = canTravel(); if (!q) return card.replaceChildren();
    const kids = [], locked = h('p', { class: 'fine' }, opts.lockedNote || 'Fast travel is off, so this is a map only. It can be switched on in Settings.');
    if (REGIONS.includes(q)) {
      const mine = NAMED.filter(d => d.region === q.id), st = STATIONS.filter(d => d.region === q.id), nb = q.bays[1] - q.bays[0] + 1, sh = NETWORK.shuttle;
      let stops = 0; for (let i = q.bays[0]; i <= q.bays[1]; i++) if (i >= sh.firstBay && (i - sh.firstBay) % sh.everyBays === 0) stops++;
      let classy = 0; const sc = NETWORK.school; if (sc) for (let m = sc.firstModule || 1; m < (sc.firstModule || 1) + sc.terraces; m++) { const X = X_WEST + (m - .5) * MODULE; if (X >= q.x0 && X < q.x1) classy++; }
      let bay = Math.round((q.bays[0] + q.bays[1]) / 2); for (let n = 0; n < nb && kindOf(bay) !== 'std'; n++) bay = bay < q.bays[1] ? bay + 1 : q.bays[0];
      kids.push(h('p', { class: 'akind' }, h('i', { class: 'aswatch', style: `background:${css(C.region.get(q.id))}` }), `Stretch ${REGIONS.indexOf(q) + 1} of ${REGIONS.length}`), h('h3', {}, q.name),
        h('p', { class: 'alede' }, q.character),
        h('dl', { class: 'afacts' }, fact('Where', `Kilometre ${kmText(q.km0)} to ${kmText(q.km1)}: ${far(q.x1 - q.x0)}, modules ${moduleAt(q.x0 + 1)} to ${moduleAt(q.x1 - 1)}`),
          fact('Real ground', `${whole(q.ground[0])} to ${whole(q.ground[1])} m above the sea. The model keeps the building on one level.`),
          fact('Transit', `${st.length} ${st.length === 1 ? 'station' : 'stations'}${st.some(d => d.express) ? ` (${st.filter(d => d.express).length} express)` : ''}, ${stops} shuttle ${stops === 1 ? 'stop' : 'stops'} on each of levels ${sh.levels[0]} to ${sh.levels[sh.levels.length - 1]}, ${nb} lift cores`),
          classy ? fact('Schools', `${classy} open-air class ${classy === 1 ? 'terrace' : 'terraces'}, one in each module`) : null),
        h('h4', {}, 'What you would see'), h('ul', { class: 'alist' }, q.see.map(t => h('li', {}, cap(t)))),
        h('h4', {}, 'Built by hand here'), q.built.length ? h('ul', { class: 'alist' }, q.built.map(t => h('li', {}, cap(t)))) : h('p', {}, 'Nothing yet. Inside the walls this stretch is the standard city; what sets it apart today is the land outside.'),
        mine.length ? h('h4', {}, 'Places on the map') : null, mine.length ? h('div', { class: 'achips' }, mine.map(chip)) : null,
        h('h4', {}, 'Getting there'), ok ? goBtn(`Go to the middle of it, ${levelWord(Math.max(deck(), kindOf(bay) === 'std' ? 0 : 1))}`, { bay, level: Math.max(deck(), kindOf(bay) === 'std' ? 0 : 1), side: p.z < 0 ? -1 : 1 }) : null,
        ...way(q.x0, q.x1, undefined, 0, false, ok).map(t => h('p', {}, t)), ok ? null : locked);
    } else {
      const r = REGIONS.find(a => a.id === q.region), out = isOutside(q), req = ok ? request(q) : null, point = q.x1 - q.x0 < 1;
      kids.push(h('p', { class: 'akind' }, icon(q), cap(q.type), q.status !== 'built' && h('em', {}, `${cap(q.status)}: not built yet`)), h('h3', {}, q.name),
        h('div', { class: 'awhere' }, section(q), h('dl', { class: 'afacts' },
          fact('Where', lineLong(q) ? 'The whole length of the line' : point ? `Kilometre ${kmText(q.km0)}` : `Kilometre ${kmText(q.km0)} to ${kmText(q.km1)}: ${far(q.x1 - q.x0)}`),
          fact('Level', out ? 'Outside the walls' : q.level == null ? (q.bays ? 'Every level, floor to roof' : 'Between the levels') : `${cap(levelWord(q.level))}${q.level > 0 && q.level < 5 ? `, ${q.level * DECK_PITCH} m up` : ''}`),
          fact('Side', q.onBridge ? `On a plaza bridge, ${sideWord(q.side).replace(' side', ' half')}` : q.side ? cap(sideWord(q.side)) : out ? 'Both sides' : q.level != null && q.level < 0 ? 'Under the canyon floor' : 'Across the canyon'),
          r && fact('Stretch', h('button', { type: 'button', class: 'plain', onclick: e => select(r, e) }, r.name)))),
        h('p', { class: 'alede' }, q.text),
        h('h4', {}, 'Getting there'), req && goBtn(req[0], req[1]),
        ...way(q.x0, q.x1, q.level, q.side, out, !!req).map(t => h('p', {}, t)), ok ? null : locked);
    }
    card.replaceChildren(...kids.filter(Boolean));
  }

  // ================================================================ life
  // the sheet can change width without the window doing so (its own stylesheet arriving, a phone turning)
  addEventListener('resize', () => { if (seen && el.isConnected && innerHeight !== tall) { layout(); fix(view); draw(); refine(); } });
  new ResizeObserver(() => { if (!seen || !el.isConnected || Math.floor(planBox.clientWidth) === W && Math.floor(over.clientWidth) === WO && innerHeight === tall) return; layout(); fix(view); draw(); refine(); }).observe(planBox);
  // a canvas asks for the typeface the first time it writes with it: draw again when it has arrived
  document.fonts?.addEventListener?.('loadingdone', () => { widths.clear(); if (seen && el.isConnected) { layout(); invalidate(); } });
  function open() {
    const fresh = census(); layout(); night = document.body.classList.contains('night'); inks();
    if (!seen || fresh) Object.assign(view, whole170()); if (!seen || !sel) { sel = regionAt(p.X); for (const b of regs.children) b.setAttribute('aria-pressed', String(b.dataset.id === sel.id)); }
    fix(view); seen = true; fill(); loadGround(); draw(); refine();
  }
  /** Each frame while the sheet is open: follows you, and redraws if day has turned to night. */
  function update() {
    if (!seen || !el.isConnected) return; const n = document.body.classList.contains('night');
    if (n !== night) { night = n; inks(); invalidate(); } marker(false);
  }
  const box = h('section', { class: 'paper atlas', 'data-k': 'atlas', 'aria-label': 'Atlas', tabindex: -1 }, h('header', {}, h('h2', {}, 'Atlas'), h('button', { type: 'button', class: 'x', 'aria-label': 'Close', onclick: () => opts.close?.() }, 'Close')), h('div', { class: 'in' }, el));
  return {
    title: 'Atlas', el, open, update, key,
    /** Choose a region or district by id, as a click on it would. */
    select(id) { census(); const q = REGIONS.find(r => r.id === id) || DISTRICTS.find(d => d.id === id); if (q) select(q); return !!q; },
    /** The sheet, built as the interface builds its own panels. A host that wraps el in a sheet of its own may simply overwrite this. */
    box,
  };
}
