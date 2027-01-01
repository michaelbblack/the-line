// What the commercial stretches say: advertisements, cheerful announcements of a city authority, painted walls and
// shop signs, all invented, drawn once on two sheets; and the surfaces that show them.
//   sheet A: eight wide pictures (2:1) on the left half, eight tall ones (1:2) on the right half
//   sheet B: four printed walls (2:1), then sixteen shop signs (4:1)
import * as THREE from 'three';
import { patch, shaderMaterial, U } from '../core/shared.js';
import { mediaUniforms } from './buildings-media.js';

const LAT = '"Avenir Next","Segoe UI","Helvetica Neue",Inter,"DejaVu Sans",Arial,sans-serif', AR = '"Geeza Pro","Segoe UI","Noto Kufi Arabic","Noto Sans Arabic","DejaVu Sans",Tahoma,Arial,sans-serif';
const TAU = Math.PI * 2;
/** Drawing helpers on a picture of w x h units. */
function pen(g, w, h) {
  const t = {
    bg(...c) { const q = g.createLinearGradient(0, 0, w, h); c.forEach((k, i) => q.addColorStop(c.length > 1 ? i / (c.length - 1) : 0, k)); g.fillStyle = q; g.fillRect(0, 0, w, h); },
    dot(x, y, r, c, sy = 1) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * sy, 0, 0, TAU); g.fill(); },
    ring(x, y, r, lw, c, a = 0, b = TAU) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); },
    box(x, y, a, b, r, c) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); },
    poly(c, ...p) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.closePath(); g.fill(); },
    /** Text that never runs wider than max. */
    say(s, x, y, size, c, max = w * .9, align = 'left', weight = 800) {
      const ar = /[\u0600-\u06ff]/.test(s); g.direction = ar ? 'rtl' : 'ltr'; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c;
      g.font = `${weight} ${size}px ${ar ? AR : LAT}`; const m = g.measureText(s).width; if (m > max) g.font = `${weight} ${size * max / m}px ${ar ? AR : LAT}`; g.fillText(s, x, y);
    },
    blur(c, x, y, r) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); },
  };
  return t;
}
const smile = (t, x, y, r, c, ink) => { t.dot(x, y, r, c); t.dot(x - r * .35, y - r * .2, r * .1, ink, 1.6); t.dot(x + r * .35, y - r * .2, r * .1, ink, 1.6); t.ring(x, y + r * .05, r * .55, r * .09, ink, .25, Math.PI - .25); };
const seal = (t, x, y, r, c) => { for (const k of [1, .68, .36]) t.ring(x, y, r * k, r * .12, c, Math.PI, TAU); };      // the mark of the City Experience Authority
// --- wide, 1024 x 512
const WIDE = [
  t => { t.bg('#ff7a00', '#ffb400'); t.blur('rgba(255,240,160,.9)', 760, 250, 330); t.dot(760, 190, 165, '#d98a3a', .72); for (const [x, y] of [[690, 120], [740, 100], [800, 110], [850, 145], [770, 150]]) t.dot(x, y, 7, '#fff1c8', .6); t.box(590, 212, 340, 34, 17, '#58b030'); t.box(600, 240, 320, 30, 12, '#e33b22'); t.box(594, 264, 332, 62, 28, '#5b2c14'); t.poly('#ffd23a', 600, 262, 920, 262, 870, 306, 820, 264, 740, 310, 690, 264); t.box(600, 322, 320, 64, 30, '#d98a3a');
    t.say('زازا برغر', 500, 130, 110, '#fff', 430, 'right'); t.say('ZAZA', 60, 260, 150, '#fff', 430); t.say('NOW WITH MORE MORE', 62, 372, 44, '#7a1d00', 430); },
  t => { t.bg('#05123f', '#0a3ea8', '#00c2c9'); for (let i = 0; i < 7; i++) t.ring(860, 420, 90 + i * 70, 10, `rgba(120,240,255,${.6 - i * .075})`, Math.PI, TAU * .8); t.box(740, 90, 170, 330, 26, '#0b0f22'); t.box(752, 104, 146, 302, 16, '#19e3c2'); t.dot(825, 220, 44, '#fff'); t.dot(842, 206, 40, '#19e3c2');
    t.say('أقرب من أي وقت', 640, 130, 92, '#fff', 560, 'right'); t.say('QAMAR 9G', 60, 270, 104, '#fff', 560); t.say('Closer than your neighbours', 62, 380, 42, '#8ff3ff', 560, 'left', 600); },
  t => { t.bg('#0716b8', '#1428ee'); for (const k of [1, .76, .52]) t.ring(512, 420, 330 * k, 22 * k, '#fff', Math.PI, TAU); t.say('الغد بدأ هنا', 512, 300, 92, '#fff', 420, 'center'); t.say('TOMORROW STARTED HERE', 512, 395, 44, '#fff', 480, 'center'); t.say('City Experience Authority', 984, 478, 24, '#a9b6ff', 400, 'right', 500); },
  t => { t.bg('#1a0526', '#5b1070', '#c0308a'); t.blur('rgba(255,190,110,.75)', 770, 260, 280); t.box(670, 180, 200, 250, 34, '#f4b75a'); t.box(690, 200, 160, 210, 22, '#8d2b5e'); t.box(735, 110, 70, 72, 10, '#f7dca2'); t.dot(770, 305, 48, '#f4b75a'); t.dot(786, 292, 44, '#8d2b5e');
    t.say('ليالي', 560, 170, 170, '#ffe2b0', 500, 'right'); t.say('LAYALI', 60, 320, 96, '#ffe2b0', 480, 'left', 300); t.say('the scent of being looked at', 62, 410, 38, '#f2a9d4', 480, 'left', 400); },
  t => { t.bg('#ff2e88', '#7b2cff', '#00b7ff'); for (let i = 0; i < 90; i++) { const a = i * 2.399, r = 22 * Math.sqrt(i) * 2.3; t.dot(512 + Math.cos(a) * r, 256 + Math.sin(a) * r * .6, 5 + i % 4 * 3, ['#ffe14a', '#fff', '#35ffd0', '#ff9df0'][i % 4]); } t.box(112, 110, 800, 300, 60, 'rgba(20,0,70,.72)'); t.say('موسم الأنوار', 512, 200, 120, '#ffe14a', 720, 'center'); t.say('SEASON OF LIGHTS', 512, 305, 76, '#fff', 720, 'center'); t.say('14 zones · 200 nights · 1 wristband', 512, 372, 34, '#9ff7ff', 720, 'center', 600); },
  t => { t.bg('#f6b56a', '#f9dcb0', '#9fd4e8'); t.dot(800, 150, 70, '#fff3cf'); for (let i = 0; i < 9; i++) { const x = 560 + i * 52, y = 220 + (i * 97 % 130); t.box(x, y, 44, 420 - y + 92, 4, ['#3b5560', '#6b8893', '#223a44'][i % 3]); for (let k = 0; k < 7; k++) t.box(x + 8, y + 14 + k * 32, 28, 10, 2, 'rgba(255,238,190,.85)'); } t.box(0, 440, 1024, 72, 0, '#223a44');
    t.say('تملّك قطعة من السماء', 560, 120, 74, '#40210b', 510, 'right'); t.say('OWN A PIECE', 50, 220, 84, '#40210b', 500); t.say('OF THE SKY', 50, 308, 84, '#40210b', 500); t.say('Residences from 4.9 million · Views vary', 50, 476, 32, '#f9dcb0', 920, 'left', 600); },
  t => { t.bg('#005c2e', '#18b04f', '#b6f04a'); for (let i = 0; i < 26; i++) t.dot((i * 197) % 1024, (i * 131) % 512, 8 + i % 5 * 7, 'rgba(255,255,255,.18)'); t.box(740, 60, 180, 400, 40, '#fff'); t.box(740, 150, 180, 210, 0, '#7a1f2b'); t.say('تمر', 830, 222, 84, '#ffd76a', 160, 'center'); t.say('FIZZ', 830, 310, 54, '#fff', 150, 'center'); t.say('طاقة التمر', 660, 130, 110, '#fff', 560, 'right'); t.say('DATES. BUT', 60, 260, 92, '#fff', 620); t.say('EXTREME.', 60, 356, 112, '#f6ff8a', 620); },
  t => { t.bg('#ffe02e', '#ffc400'); smile(t, 810, 256, 180, '#fff', '#16130a'); t.say('جودة الحياة', 580, 120, 96, '#16130a', 520, 'right'); t.say('98.7%', 50, 268, 170, '#16130a', 540); t.say('of residents are satisfied', 54, 380, 42, '#16130a', 540, 'left', 600); t.say('The rest have been contacted', 54, 434, 30, '#7c6200', 540, 'left', 600); },
];
// --- tall, 512 x 1024
const TALL = [
  t => { t.bg('#00e0ff', '#2b2bff'); t.poly('#fff', 60, 640, 120, 430, 210, 400, 290, 500, 450, 560, 470, 650, 440, 690, 70, 690); t.poly('#ff3b6b', 66, 650, 466, 650, 456, 720, 76, 720); t.poly('#16130a', 210, 440, 330, 540, 300, 560, 190, 470); for (const k of [0, 1, 2]) t.box(236 + k * 34, 470 + k * 26, 44, 10, 5, '#ffe14a'); t.say('خطوة', 256, 180, 170, '#fff', 440, 'center'); t.say('DROP 47', 256, 310, 100, '#fff', 440, 'center'); t.say('SOLD OUT SINCE 46', 256, 850, 46, '#fff', 440, 'center'); },
  t => { t.bg('#120036', '#4b00a8', '#ff2ea6'); for (let i = 0; i < 40; i++) t.dot((i * 173) % 512, (i * 311) % 900, 1.5 + i % 3, '#fff'); t.dot(256, 430, 150, '#ffd9f4'); t.dot(300, 390, 140, '#35007e'); t.say('قمر', 256, 690, 150, '#fff', 440, 'center'); t.say('YOUR BEST SELF', 256, 820, 56, '#fff', 440, 'center'); t.say('in 9 filters', 256, 884, 44, '#ffc4ec', 440, 'center', 500); },
  t => { t.bg('#ff1f2d', '#c50018'); t.say('تخفيضات', 256, 170, 110, '#fff', 450, 'center'); t.say('70', 220, 440, 380, '#ffe600', 420, 'center', 900); t.say('%', 440, 560, 130, '#ffe600', 120, 'center', 900); t.say('OFF THINGS', 256, 740, 72, '#fff', 440, 'center'); t.say('YOU DID NOT NEED', 256, 820, 50, '#fff', 440, 'center'); t.say('until the next sale', 256, 920, 34, '#ffb3b8', 440, 'center', 500); },
  t => { t.bg('#0716b8', '#1428ee'); seal(t, 256, 250, 150, '#fff'); t.say('ابتسم', 256, 430, 150, '#fff', 440, 'center'); t.say('أنت المستقبل', 256, 560, 84, '#fff', 440, 'center'); t.say('SMILE', 256, 720, 110, '#fff', 440, 'center'); t.say('you are the future', 256, 806, 48, '#a9b6ff', 440, 'center', 500); t.say('City Experience Authority', 256, 950, 28, '#a9b6ff', 440, 'center', 500); },
  t => { t.bg('#2b1408', '#7a4a22'); t.blur('rgba(255,200,120,.5)', 256, 520, 300); t.poly('#fff6e6', 130, 430, 382, 430, 350, 760, 162, 760); t.dot(256, 430, 126, '#fff6e6', .25); t.dot(256, 432, 108, '#4a230c', .22); t.ring(392, 560, 60, 24, '#fff6e6', -1.3, 1.5); t.say('قهوة', 256, 200, 160, '#ffdf9e', 440, 'center'); t.say('BEAN THERE', 256, 850, 64, '#ffdf9e', 440, 'center'); t.say('gold leaf at no extra shame', 256, 920, 34, '#e9b87a', 440, 'center', 500); },
  t => { t.bg('#ffd1dc', '#ff8fb3', '#ffb37a'); t.dot(256, 440, 170, '#f0b892', 1.25); t.dot(200, 420, 13, '#3a1c22', .5); t.dot(312, 420, 13, '#3a1c22', .5); t.dot(256, 548, 34, '#e0305a', .45); t.ring(256, 440, 196, 30, '#fff'); t.say('إشراقة', 256, 130, 140, '#fff', 440, 'center'); t.say('GLOW', 256, 770, 150, '#fff', 440, 'center'); t.say('now in adult sizes', 256, 870, 42, '#8c1f45', 440, 'center', 600); },
  t => { t.bg('#000', '#14052e'); for (let i = 0; i < 16; i++) { const h = 90 + Math.abs(Math.sin(i * 1.9)) * 330; t.box(36 + i * 28, 640 - h, 18, h, 9, `hsl(${180 + i * 11},100%,60%)`); } t.say('الليلة', 256, 130, 130, '#35ffd0', 440, 'center'); t.say('DJ FALAK', 256, 740, 96, '#fff', 440, 'center'); t.say('LIVE · LEVEL 400', 256, 830, 48, '#35ffd0', 440, 'center'); t.say('seated, until 23:00', 256, 900, 36, '#9a86d8', 440, 'center', 500); },
  t => { t.bg('#00382e', '#00836a', '#e8c26a'); t.ring(256, 400, 130, 40, '#ffe3a0'); t.poly('#dff6ff', 256, 170, 320, 232, 256, 300, 192, 232); t.poly('#a9dcf2', 256, 170, 256, 300, 192, 232); t.say('نعم', 256, 660, 150, '#ffe3a0', 440, 'center'); t.say('SHE SAID MAYBE', 256, 790, 60, '#fff', 440, 'center'); t.say('so go bigger', 256, 860, 44, '#ffe3a0', 440, 'center', 500); },
];
// --- printed walls, 1024 x 512
function wing(g, s) {
  const c = ['#ff3b8d', '#ff8a00', '#ffd400', '#21c77a', '#1aa6ff', '#7a3cff'];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const a = -.95 + i * .2 + row * .05, L = 330 - row * 88 - Math.abs(i - 2.5) * 16; g.save(); g.translate(512 + s * 52, 262); g.scale(s, 1); g.rotate(a); g.fillStyle = c[(i + row) % 6]; g.beginPath(); g.ellipse(L / 2, 0, L / 2, 25 - row * 3, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.stroke(); g.restore(); }
}
const PRINT = [
  (t, g) => { t.bg('#fff6ee', '#ffe3ee'); wing(g, 1); wing(g, -1); t.say('#MyBestSelf', 984, 480, 34, '#ff3b8d', 400, 'right'); t.say('حلّق', 40, 470, 54, '#7a3cff', 300, 'left'); },
  (t, g) => { t.bg('#1b2a30', '#2c4249'); for (let i = 0; i < 24; i++) t.blur(`hsla(${i * 47 % 360},95%,60%,.35)`, i * 173 % 1024, i * 97 % 512, 130); g.save(); g.translate(512, 230); g.rotate(-.06); t.say('DREAM BIG*', 6, 8, 170, '#101010', 900, 'center', 900); t.say('DREAM BIG*', 0, 0, 170, '#ffe14a', 900, 'center', 900); g.restore(); t.say('*subject to approval', 980, 440, 40, '#fff', 500, 'right', 600); for (let i = 0; i < 12; i++) t.box(120 + i * 70, 318, 6, 40 + i * 37 % 90, 3, '#ffe14a'); },
  t => { t.bg('#1e1a5e', '#2a2585'); for (const x of [110, 914]) { for (let i = 0; i < 9; i++) t.poly('#fff', x - 60 + i * 13, 190 - i * 12, x - 54 + i * 13, 190 - i * 12, x - 54 + i * 13, 330 - i * 6, x - 60 + i * 13, 330 - i * 6); } t.say('نعمل على تحسين تجربتك', 512, 200, 76, '#fff', 620, 'center', 600); t.say('We are working to enhance', 512, 310, 50, '#fff', 620, 'center', 500); t.say('your experience', 512, 368, 50, '#fff', 620, 'center', 500); },
  (t, g) => { t.bg('#ff5fa2', '#ffb14a'); for (let i = 0; i < 5; i++) { const x = 130 + i * 190, y = 250 + (i % 2) * 36, r = 84; g.save(); g.translate(x, y); g.scale(r / 84, r / 84); g.fillStyle = ['#fff', '#16130a', '#2bd1ff', '#ffe14a', '#fff'][i]; g.beginPath(); g.moveTo(0, 70); g.bezierCurveTo(-120, -10, -60, -95, 0, -38); g.bezierCurveTo(60, -95, 120, -10, 0, 70); g.fill(); g.restore(); } t.say('BE DIFFERENT, TOGETHER', 512, 440, 64, '#16130a', 940, 'center', 900); t.say('معاً مختلفون', 512, 84, 76, '#fff', 800, 'center'); },
];
const SIGNS = [['ZAZA', 'زازا', '#ff7a00', '#fff'], ['QAMAR', 'قمر', '#0a3ea8', '#9ff7ff'], ['LAYALI', 'ليالي', '#5b1070', '#ffe2b0'], ['KHATWA', 'خطوة', '#101014', '#00e0ff'], ['BEAN THERE', 'قهوة', '#4a230c', '#ffdf9e'], ['GLOW BAR', 'إشراقة', '#ff5f95', '#fff'], ['TAMR FIZZ', 'تمر', '#0d8a3e', '#f6ff8a'], ['MEGA MINI', 'ميني', '#ffe02e', '#16130a'],
  ['PIZZA SAMA', 'بيتزا سما', '#c50018', '#fff'], ['DONUT WORRY', 'دونات', '#ff3b8d', '#fff3b0'], ['GAMEPLEX', 'ألعاب', '#3b12c9', '#35ffd0'], ['ABAYA EDIT', 'عباية', '#16130a', '#f4d9a6'], ['KARAK & CO', 'كرك', '#b8530c', '#fff'], ['OPTICA', 'نظارات', '#fff', '#16130a'], ['SKY HOMES', 'منازل', '#00695a', '#ffe3a0'], ['PHONE CASE WORLD', 'أغطية', '#00b0d8', '#fff']];
export const SIGN_COUNT = SIGNS.length;
const SIGN_GLOW = SIGNS.map(s => s[2]);
export const signColour = n => SIGN_GLOW[n];

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function texture(c, aniso) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
export function sheets(quality) {
  const k = quality === 'low' ? .5 : quality === 'high' ? 1 : .75, A = canvas(4096 * k, 2048 * k), B = canvas(2048 * k, 1536 * k);
  const cell = (c, x, y, w, h, f) => { const g = c.getContext('2d'); g.save(); g.setTransform(k, 0, 0, k, x * k, y * k); g.beginPath(); g.rect(0, 0, w, h); g.clip(); f(pen(g, w, h), g); g.restore(); };
  WIDE.forEach((f, n) => cell(A, n % 2 * 1024, (n >> 1) * 512, 1024, 512, f)); TALL.forEach((f, n) => cell(A, 2048 + n % 4 * 512, (n >> 2) * 1024, 512, 1024, f));
  PRINT.forEach((f, n) => cell(B, n % 2 * 1024, (n >> 1) * 512, 1024, 512, f));
  SIGNS.forEach(([la, ar, bg, ink], n) => cell(B, n % 4 * 512, 1024 + (n >> 2) * 128, 512, 128, t => { t.bg(bg); t.say(la, 24, 67, 64, ink, 290, 'left', 900); t.say(ar, 488, 64, 62, ink, 160, 'right'); }));
  return [texture(A, quality === 'low' ? 4 : 8), texture(B, quality === 'low' ? 4 : 8)];
}

/** Flat pictures. kind 0 wide screen, 1 tall screen (both change picture by themselves), 2 lit sign, 3 printed wall. */
export class Boards {
  constructor() { this.p = []; this.n = []; this.u = []; this.a = []; this.i = []; }
  quad(a, b, c, d, n, kind, seed, w, h) { const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.n.push(...n); this.u.push(u, v); this.a.push(kind, seed, w, h); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  front(x0, x1, y0, y1, z, kind, seed) { this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], kind, seed, x1 - x0, y1 - y0); }
  side(x, y0, y1, z0, z1, dir, kind, seed) { const [p, q] = dir > 0 ? [z1, z0] : [z0, z1]; this.quad([x, y0, p], [x, y0, q], [x, y1, q], [x, y1, p], [dir, 0, 0], kind, seed, z1 - z0, y1 - y0); }
  geometry() {
    if (!this.i.length) return null; const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
    A('position', this.p, 3); A('normal', this.n, 3); A('aU', this.u, 2); A('aA', this.a, 4); g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
export function boardMaterial(quality) {
  const [A, B] = sheets(quality), m = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: .42, metalness: 0 });
  return patch(m, 'strip-board', {
    uniforms: { tAdA: { value: A }, tAdB: { value: B }, uMediaT: mediaUniforms().uMediaT }, vPars: 'attribute vec2 aU; attribute vec4 aA; varying vec2 vU; varying vec4 vA;', vertex: 'vU = aU; vA = aA;',
    fPars: /* glsl */`varying vec2 vU; varying vec4 vA; uniform sampler2D tAdA, tAdB; uniform float uMediaT; vec3 spPic, spLit;
      vec4 spCell(float kind, float n){                                       // lower left corner and size of a picture on its sheet
        if (kind < .5) return vec4(mod(n, 2.) * .25, .75 - floor(n / 2.) * .25, .25, .25);
        if (kind < 1.5) return vec4(.5 + mod(n, 4.) * .125, .5 - floor(n / 4.) * .5, .125, .5);
        if (kind < 2.5) return vec4(mod(n, 4.) * .25, .25 - floor(n / 4.) / 12., .25, 1. / 12.);
        return vec4(mod(n, 2.) * .5, 2. / 3. - floor(n / 2.) / 3., .5, 1. / 3.); }`,
    color: /* glsl */`{ vec2 gx = dFdx(vU), gy = dFdy(vU), u = vU * .992 + .004; float kind = floor(vA.x + .5), fp = max(length(gx), length(gy)) * max(vA.z, vA.w);
      spLit = vec3(0.);
      if (kind < 1.5) {
        float T = uMediaT / 9. + fract(vA.y * .137), n = floor(T), f = fract(T) * 9., on = step(kind < .5 ? u.x : 1. - u.y, f / .8);      // each picture stays nine seconds and is wiped in
        float id = mod((n - 1. + on) * 3. + floor(vA.y), 8.); vec4 c = spCell(kind, id); vec2 q = (u - .5) * (1. - .035 * (f / 9.) * on) + .5;
        vec3 t = textureGrad(tAdA, c.xy + q * c.zw, gx * c.zw, gy * c.zw).rgb;
        vec2 e = abs(fract(vU * vA.zw / .05) - .5); float led = mix(1., 1.35 - 1.1 * smoothstep(.22, .5, max(e.x, e.y)), 1. - smoothstep(.006, .022, fp));       // the lamps of the screen, close to
        float band = u.x + u.y * .5 - fract(uMediaT * .07 + vA.y * .31) * 3.2 + .6; spLit = t * led * (1. + .35 * exp(-band * band * 60.)) * mix(1.15, .95, uNight);
      } else { vec4 c = spCell(kind, floor(vA.y + .5)); vec3 t = textureGrad(tAdB, c.xy + u * c.zw, gx * c.zw, gy * c.zw).rgb;
        if (kind < 2.5) spLit = t * mix(.9, 1.25, uNight); else { diffuseColor.rgb = t * .8; spLit = t * lnArt(vWP) * .22; } } }`,
    emissive: 'totalEmissiveRadiance += spLit;',
  });
}
/** Coloured light lying on the paving after dark: washes with a pattern of round spots. Added to what is there. */
export class Washes {
  constructor() { this.p = []; this.u = []; this.c = []; this.i = []; }
  add(x0, x1, z0, z1, y, ca, cb) { const k = this.p.length / 3, a = new THREE.Color(ca), b = new THREE.Color(cb); this.p.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0); this.u.push(x0, z1, 0, 1, x1, z1, 1, 1, x1, z0, 1, 0, x0, z0, 0, 0); for (const q of [a, b, b, a]) this.c.push(q.r, q.g, q.b); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  geometry() { if (!this.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(this.u), 4)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
export const washMaterial = () => shaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {},
  vertexShader: 'attribute vec4 aU; attribute vec3 aC; varying vec4 vU; varying vec3 vC, vP; void main(){ vU = aU; vC = aC; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */`varying vec4 vU; varying vec3 vC, vP;
    void main(){ float night = uNight; if (night < .01) discard;
      vec2 m = vU.xy; float d = length(vP - cameraPosition), edge = smoothstep(0., .18, vU.w) * (1. - .55 * vU.w) * smoothstep(0., .03, vU.z) * smoothstep(0., .03, 1. - vU.z);
      float cx = (fract(m.x / 14.) - .5) * 14., r = length(vec2(cx, (m.y + 38.6) * 1.15)), a = atan(m.y + 38.6, cx) + uTime * .05;       // one round pattern in every 14 m
      float rows = floor(r / .34), seg = max(6., floor(rows * 6.)), s = length(vec2(fract(r / .34) - .5, (fract(a / 6.2831853 * seg + rows * .5) - .5) * 1.)), spots = (1. - smoothstep(.26, .40, s)) * (1. - smoothstep(2.2, 2.5, r)) * (1. - smoothstep(25., 60., d));
      gl_FragColor = vec4(vC * (.17 + .09 * lnNoise(m * .4)) * edge * night + mix(vC, vec3(1., .95, .9), .6) * spots * .34 * night * exp(-d / 260.), 1.); }`,
});
