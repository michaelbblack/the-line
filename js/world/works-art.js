// What the works look like: the printed sheet (hoardings of shops to come, closing-down posters, permits, the new shops' signs)
// and the surface that carries it. Every firm is invented, and each has its own colours, mark and words.
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { tex } from '../core/assets.js';
import { FIRMS } from './works-firms.js';
import { ARABIC, arabicSheet } from './brand-arabic.js';
export { FIRMS };

const LAT = '"Avenir Next","Segoe UI","Helvetica Neue",Inter,"DejaVu Sans",Arial,sans-serif', AR = '"Geeza Pro","Segoe UI","Noto Kufi Arabic","Noto Sans Arabic","DejaVu Sans",Tahoma,Arial,sans-serif', TAU = Math.PI * 2;
export const TONES = [[.72, .46, .16], [.10, .42, .44], [.86, .30, .12], [.16, .36, .20], [.52, .12, .16], [.08, .20, .48]];
const MARK = {
  loaf: (g, c) => { g.beginPath(); g.ellipse(0, 6, 46, 30, 0, Math.PI, 0); g.rect(-46, 6, 92, 22); g.fill(); g.strokeStyle = c; g.lineWidth = 6; for (const x of [-20, 2, 24]) { g.beginPath(); g.moveTo(x - 8, -12); g.lineTo(x + 6, 10); g.stroke(); } },
  moon: (g, c) => { g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(18, -10, 38, 0, TAU); g.fill(); }, paw: g => { g.beginPath(); g.ellipse(0, 16, 26, 22, 0, 0, TAU); g.fill(); for (const [x, y] of [[-34, -8], [-13, -28], [13, -28], [34, -8]]) { g.beginPath(); g.ellipse(x, y, 10, 14, x / 80, 0, TAU); g.fill(); } },
  grid: g => { for (let i = 0; i < 9; i++) if (i !== 4) g.fillRect(-42 + i % 3 * 30, -42 + (i / 3 | 0) * 30, 24, 24); }, drop: g => { g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(50, 10, 34, 46, 0, 46); g.bezierCurveTo(-34, 46, -50, 10, 0, -46); g.fill(); },
  book: (g, c) => { g.fillRect(-46, -30, 92, 62); g.fillStyle = c; g.fillRect(-3, -30, 6, 62); for (const x of [-38, 10]) for (let k = 0; k < 4; k++) g.fillRect(x, -18 + k * 12, 28, 4); }, flower: (g, c) => { for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * TAU / 8); g.beginPath(); g.ellipse(0, -28, 11, 20, 0, 0, TAU); g.fill(); g.restore(); } g.fillStyle = c; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); },
  peaks: g => { g.beginPath(); g.moveTo(-50, 40); g.lineTo(-16, -34); g.lineTo(2, 4); g.lineTo(18, -16); g.lineTo(50, 40); g.fill(); }, thread: g => { g.lineWidth = 6; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(0, -28 + k * 14, 34, 9, -.2, 0, TAU); g.stroke(); } }, waves: g => { g.lineWidth = 9; for (let k = 0; k < 4; k++) { g.beginPath(); for (let x = -46; x <= 46; x += 4) g.lineTo(x, -30 + k * 20 + Math.sin(x / 9 + k) * 7); g.stroke(); } },
  cone: g => { g.beginPath(); g.arc(0, -14, 28, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(-26, -8); g.lineTo(26, -8); g.lineTo(0, 48); g.fill(); }, cog: (g, c) => { for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * TAU / 8); g.fillRect(-9, -46, 18, 20); g.restore(); } g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); },
  dunes: g => { for (const [x, r] of [[-22, 30], [24, 24]]) { g.beginPath(); g.arc(x, 34, r, Math.PI, 0); g.fill(); } g.beginPath(); g.arc(12, -24, 13, 0, TAU); g.fill(); }, strings: g => { for (let k = -3; k < 4; k++) g.fillRect(k * 13 - 2, -40 + Math.abs(k) * 8, 4, 80 - Math.abs(k) * 16); }, pot: g => { g.beginPath(); g.moveTo(-18, -38); g.lineTo(18, -38); g.bezierCurveTo(10, -20, 46, -6, 40, 14); g.bezierCurveTo(36, 36, 20, 42, 0, 42); g.bezierCurveTo(-20, 42, -36, 36, -40, 14); g.bezierCurveTo(-46, -6, -10, -20, -18, -38); g.fill(); },
  leaf: g => { for (const s of [-1, 1]) { g.save(); g.rotate(s * .6); g.beginPath(); g.ellipse(s * 4, -14, 14, 32, 0, 0, TAU); g.fill(); g.restore(); } g.fillRect(-3, 8, 6, 34); }, rays: g => { for (let k = -4; k < 5; k++) { g.beginPath(); g.moveTo(0, 40); g.lineTo(k * 18 - 6, -40); g.lineTo(k * 18 + 6, -40); g.fill(); } }, weave: g => { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) g.fillRect(-45 + i * 18, -45 + j * 18, 18, 18); },
  wheel: g => { g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 42, 0, TAU); g.stroke(); g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(Math.cos(k * TAU / 6) * 42, Math.sin(k * TAU / 6) * 42); g.lineTo(0, 0); g.stroke(); } }, square: g => { g.lineWidth = 8; g.strokeRect(-38, -38, 76, 76); }, nib: (g, c) => { g.beginPath(); g.moveTo(0, 46); g.lineTo(-24, -6); g.lineTo(-14, -42); g.lineTo(14, -42); g.lineTo(24, -6); g.fill(); g.fillStyle = c; g.fillRect(-2, -4, 4, 44); },
  star: g => { g.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 20 : 46; g.lineTo(Math.cos(k * TAU / 16) * r, Math.sin(k * TAU / 16) * r); } g.fill(); }, rings: g => { g.lineWidth = 7; for (const r of [14, 29, 44]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } }, cross: g => { g.fillRect(-14, -44, 28, 88); g.fillRect(-44, -14, 88, 28); },
};
const SALE = [['EVERYTHING', 'MUST GO', 'تصفية شاملة', '#e0162b', '#fff'], ['LAST', '5 DAYS', 'آخر ٥ أيام', '#ffd400', '#111'], ['−70%', 'even the shelves', 'حتى الرفوف', '#111', '#ffe04a'], ['CLOSING', 'DOWN', 'إغلاق نهائي', '#fff', '#d01020'], ['THANK YOU', 'for eleven years', 'شكراً لكم', '#f3ead8', '#3a2a1c'], ['WE HAVE', 'MOVED UP', 'انتقلنا للأعلى ↑', '#0d5a8a', '#fff'], ['GONE', 'SURFING', 'عدنا إلى البحر', '#12a5a0', '#fff'], ['FIXTURES', 'FOR SALE', 'التجهيزات للبيع', '#ff7a1a', '#1a0a00'],
  ['RETIRED', 'at last', 'تقاعدنا أخيراً', '#5a2a5e', '#ffdff0'], ['HALF', 'OF HALF', 'نصف النصف', '#1f9a4a', '#fff'], ['LEASE', 'ENDED', 'انتهى العقد', '#d9d4c8', '#222'], ['GOODBYE', 'level three', 'وداعاً', '#223a7a', '#ffe9b0'], ['LAST', 'COFFEE', 'آخر فنجان', '#3a1f12', '#ffcf9a'], ['BUY ONE', 'take two', 'خذ اثنين', '#ff4f93', '#fff'], ['FINAL', 'FINAL', 'الأخير الأخير', '#b00020', '#ffe04a'], ['UNIT', 'TO LET', 'للإيجار', '#f7f7f4', '#0a3d91']];
const NOTE = [['PERMIT', '#f4f1e6'], ['HARD HATS', '#ffd400'], ['NO ENTRY', '#fff'], ['ROBOTS AT WORK', '#ffb000'], ['TO LET', '#fff'], ['NIGHT WORKS', '#1d2340'], ['MIND THE STEP', '#ffd400'], ['WORK IN PROGRESS', '#e9eef2'], ['NEW DOOR THIS WAY', '#dff2e0'], ['WET PAINT', '#fff'], ['NOISE UNTIL 20:00', '#f4f1e6'], ['FINAL INSPECTION', '#e4f0ff'], ['HIRING', '#ffe3ea'], ['SORRY FOR THE DUST', '#efe4d2'], ['FINISHED ON TIME, ALMOST', '#fff'], ['LOST CAT', '#fdf6dc']];

const NOTE_AR = ['تصريح', 'الخوذة إلزامية', 'ممنوع الدخول', 'روبوتات تعمل', 'للإيجار', 'أعمال ليلية', 'انتبه للدرجة', 'العمل جار', 'الباب الجديد من هنا', 'دهان رطب', 'ضوضاء حتى ٢٠:٠٠', 'الفحص النهائي', 'مطلوب موظفون', 'نعتذر عن الغبار', 'انتهى في موعده، تقريباً', 'قطة مفقودة'];

export function workSheet() {
  const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d');
  const say = (s, x, y, size, col, max, al = 'left', w = 800) => { const ar = /[\u0600-\u06ff]/.test(s); g.direction = ar ? 'rtl' : 'ltr'; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; const f = k => { g.font = `${w} ${k}px ${ar ? AR : LAT}`; }; f(size); const m = g.measureText(s).width; if (m > max) f(size * max / m); g.fillText(s, x, y); };
  const mark = (q, x, y, k, ink, bg) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = g.strokeStyle = ink; MARK[q](g, bg); g.restore(); }, cut = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(); g.restore(); };
  const SOON = [['OPENING SOON', 'قريباً'], ['ALMOST THERE', 'اقتربنا'], ['COMING THIS SEASON', 'هذا الموسم'], ['SOON, WE PROMISE', 'قريباً، وعد']];
  FIRMS.forEach(([n, ar, line, bg, ink, , q, logo], i) => {
    if (logo !== undefined) {      // the picture is laid over the left part, or over all of a sign (works-build.js)
      cut((i % 4) * 512, (i >> 2) * 170.67, 512, 170.67, () => { g.fillStyle = bg; g.fillRect(0, 0, 513, 172); say(SOON[i % 4][0], 244, 32, 36, ink, 250, 'left', 900); say(SOON[i % 4][1], 494, 70, 26, ink, 250, 'right'); say(ARABIC[logo][0], 494, 110, 38, ink, 250, 'right', 900); say(line, 245, 148, 20, ink, 250, 'left', 600); }); cut((i % 6) * 341.33, 1408 + (i / 6 | 0) * 128, 341.33, 128, () => { g.fillStyle = bg; g.fillRect(0, 0, 342, 129); }); return;
    }
    cut((i % 4) * 512, (i >> 2) * 170.67, 512, 170.67, () => { g.fillStyle = bg; g.fillRect(0, 0, 513, 172); const r = i % 3; if (r === 0) { mark(q, 78, 86, 1.15, ink, bg); say(n, 156, 62, 56, ink, 340); say(line, 158, 108, 21, ink, 336, 'left', 500); say(SOON[i % 4][0], 158, 144, 17, ink, 165, 'left', 700); say(ar, 496, 144, 24, ink, 150, 'right'); } else if (r === 1) { mark(q, 434, 72, 1.1, ink, bg); say(SOON[i % 4][0], 18, 26, 17, ink, 220, 'left', 700); say(n, 16, 78, 66, ink, 350); say(line, 18, 134, 22, ink, 330, 'left', 500); say(ar, 494, 146, 26, ink, 150, 'right'); } else { say(ar, 256, 34, 36, ink, 460, 'center'); say(n, 256, 86, 60, ink, 390, 'center'); say(line, 256, 132, 21, ink, 460, 'center', 500); say(SOON[i % 4][0], 256, 156, 13, ink, 400, 'center', 700); for (const x of [34, 478]) mark(q, x, 86, .5, ink, bg); } });
    cut((i % 6) * 341.33, 1408 + (i / 6 | 0) * 128, 341.33, 128, () => { g.fillStyle = bg; g.fillRect(0, 0, 342, 129); mark(q, 52, 64, .78, ink, bg); say(n, 104, i % 2 ? 50 : 78, 44, ink, 226); say(ar, 328, i % 2 ? 98 : 30, 28, ink, 216, 'right'); });
  });
  SALE.forEach(([a, b, ar, bg, ink], i) => cut(i * 128, 1024, 128, 192, () => { g.fillStyle = bg; g.fillRect(0, 0, 129, 193); say(a, 64, 54, 40, ink, 114, 'center', 900); say(b, 64, 94, 30, ink, 114, 'center', 900); say(ar, 64, 146, 28, ink, 112, 'center'); g.strokeStyle = ink; g.lineWidth = 3; if (i % 3 === 0) g.strokeRect(6, 6, 116, 180); }));
  NOTE.forEach(([a, bg], i) => cut(i * 128, 1216, 128, 192, () => { g.fillStyle = bg; g.fillRect(0, 0, 129, 193); const ink = i === 5 ? '#ffe9a0' : i === 2 || i === 9 ? '#c8102e' : '#22262c'; const w = a.split(' '); w.forEach((s, k) => say(s, 64, 34 + k * 26, 27, ink, 112, 'center', 800)); const y = 46 + w.length * 26; if (i === 15) { g.fillStyle = '#6a4a30'; g.beginPath(); g.arc(64, y + 34, 24, 0, TAU); g.moveTo(42, y + 20); g.lineTo(44, y - 4); g.lineTo(60, y + 12); g.moveTo(86, y + 20); g.lineTo(84, y - 4); g.lineTo(68, y + 12); g.fill(); } else for (let k = 0; y + k * 11 < 176; k++) { g.fillStyle = ink; g.globalAlpha = .5; g.fillRect(16, y + k * 11, 96 - (k * 37 % 46), 3); g.globalAlpha = 1; } g.fillStyle = bg; g.fillRect(0, 158, 129, 35); say(NOTE_AR[i], 64, 174, 24, ink, 116, 'center', 800); }));
  ['CITY WORKS · أعمال المدينة', 'BUILT BY ROBOTS · بنته الروبوتات', 'PARDON THE VIEW · نعتذر عن المنظر', 'REPAIRING THE FUTURE · نصلح المستقبل'].forEach((s, i) => cut(i * 512, 1920, 512, 128, () => { g.fillStyle = ['#e8ebe6', '#16324a', '#d9642a', '#2f6b52'][i]; g.fillRect(0, 0, 513, 129); say(s, 256, 66, 40, i ? '#fff' : '#1c2a30', 480, 'center'); }));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const box = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048];
export const PIC = { soon: i => box(i % 4 * 512 + 1, (i >> 2) * 170.67 + 1, 510, 168.6), sale: i => box(i % 16 * 128 + 1, 1025, 126, 190), note: i => box(i % 16 * 128 + 1, 1217, 126, 190), sign: i => box(i % 6 * 341.33 + 1, 1409 + (i / 6 | 0) * 128, 339, 126), net: i => box(i % 4 * 512 + 1, 1921, 510, 126) };

/** Kinds: 0 plain (rough, metal, glow) 1 picture (u, v, glow) 2 net (metres) 3 brown paper 4 whitewashed glass 5 hazard stripes 6 chipboard; 10..16 a printed pattern in the vertex colour and tone z. */
export const KIND = { PLAIN: 0, PICTURE: 1, NET: 2, PAPER: 3, WASH: 4, HAZARD: 5, BOARD: 6, LOGO: 7, ARABIC: 8, PRINT: 10 };
/** Where picture n stands on the brand sheet: four to a row, four rows. */
export const logoBox = n => [(n % 4 + .002) / 4, 1 - ((n >> 2) + .997) / 4, (n % 4 + .998) / 4, 1 - ((n >> 2) + .003) / 4];
export const logoSheet = () => tex('brands/logos.webp', { srgb: true, repeat: false });
let one = null;
export const worksMaterial = () => one ??= makeMaterial();
function makeMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, vertexColors: true, side: THREE.DoubleSide });
  return patch(m, 'works', {
    uniforms: { tWk: { value: workSheet() }, tLg: { value: logoSheet() }, tAr: { value: (() => { const t = new THREE.CanvasTexture(arabicSheet()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })() } }, vPars: 'attribute vec4 aS; varying vec4 vS;', vertex: 'vS = aS;',
    fPars: `varying vec4 vS; uniform sampler2D tWk, tLg, tAr; vec3 wkTone(float i){ ${TONES.map((t, i) => `if (i < ${i}.5) return vec3(${t.map(v => v.toFixed(3)).join()});`).join(' ')} return vec3(.2); }`,
    color: /* glsl */`
float kw = floor(vS.w + .5), wR = .75, wM = 0.; vec3 wE = vec3(0.); vec2 wu = vS.xy; vec4 wp = texture2D(tWk, wu), wl = texture2D(tLg, wu), wa = texture2D(tAr, wu); float wf = max(length(dFdx(wu)), length(dFdy(wu)));
if (kw < .5) { wR = vS.x; wM = vS.y; wE = vColor * vS.z * mix(.5, 1., uNight); }
else if (kw < 1.5) { diffuseColor.rgb = wp.rgb * .88; wE = wp.rgb * vS.z * mix(.25, 1., uNight); wR = .5; }
else if (kw < 2.5) { vec2 q = abs(fract(wu / .05) - .5); if (wf < .016 && max(q.x, q.y) < .36) discard; float bay = abs(fract(wu.y / 2.05) - .5), fold = sin(wu.x * 5.2 + 2.6 * lnNoise(wu * .9)) * .5 + .5, sag = lnNoise(vec2(wu.x * .8, wu.y * .35) + 7.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.4, .5, .1))), .35); diffuseColor.rgb *= (.50 + .34 * fold + .34 * sag) * (.8 + .35 * lnNoise(wu * .4)) * (1. - .28 * smoothstep(.44, .5, bay)) * (1. - .22 * step(.47, abs(fract(wu.x / 1.8) - .5))); wE = diffuseColor.rgb * .22 * uNight * (.4 + .6 * lnNoise(wu * .25 + 3.)); }
else if (kw < 3.5) { vec2 s = wu / vec2(.92, 1.9); s.y += .37 * floor(s.x); vec2 c = floor(s), f = fract(s); float h = lnHash(c + vS.z), cr = lnFbm(wu * 3.1 + h * 20.); if (h > .93 && f.y > .55) discard; diffuseColor.rgb = vec3(.50, .36, .22) * (.74 + .3 * h) * (.78 + .42 * cr); float tape = step(.96, f.x) + step(.975, f.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .68, .60), min(tape, 1.) * .8); wE = diffuseColor.rgb * .25 * uNight * (.5 + h); }
else if (kw < 4.5) { vec2 q = wu * 1.5; float r = lnFbm(q + vec2(lnNoise(q * .8), lnNoise(q * .8 + 9.)) * 2.4 + vS.z), s = sin(length(fract(q * .55) - .5) * 42. + r * 9.); if (r + .16 * s < .36) discard; diffuseColor.rgb = vec3(.78, .79, .77) * (.8 + .3 * r); wE = diffuseColor.rgb * .18 * uNight; }
else if (kw < 5.5) { float s = step(.5, fract((wu.x + wu.y) / .5)); diffuseColor.rgb = mix(vec3(.80, .80, .76), vColor, s); wR = .45; }
else if (kw < 6.5) { vec2 q = vec2(lnNoise(wu * vec2(26., 9.)), lnNoise(wu * vec2(8., 31.) + 5.)); diffuseColor.rgb = vec3(.56, .40, .22) * (.55 + .5 * q.x + .35 * q.y); vec2 e = .5 - abs(fract(wu / vec2(1.22, 2.44)) - .5); diffuseColor.rgb *= 1. - .5 * step(min(e.x * 1.22, e.y * 2.44), .006); }
else if (kw < 7.5) { diffuseColor.rgb = wl.rgb * .62; wE = wl.rgb * vS.z * mix(.3, .8, uNight); wR = .45; }
else if (kw < 8.5) { diffuseColor.rgb = wa.rgb * .62; wE = wa.rgb * vS.z * mix(.3, .8, uNight); wR = .45; }
else { float k = kw - 10.; vec2 q = wu; vec3 b = wkTone(vS.z), a = vColor; float f = wf + .004, t = 0.;
  if (k < .5) t = smoothstep(-f, f, abs(fract((q.x + q.y) / 1.6) - .5) * 1.6 - .4);
  else if (k < 1.5) { float w = q.y - .35 * sin(q.x * 1.9); t = smoothstep(-f, f, abs(fract(w / .62) - .5) * .62 - .17); }
  else if (k < 2.5) { vec2 c = q / vec2(1.1, .95); float od = mod(floor(c.y), 2.); c.x += od * .5; vec2 g = fract(c) - .5; t = smoothstep(-f, f, .5 - g.y - abs(g.x) * 2.) * .999; }
  else if (k < 3.5) { vec2 g = vec2((fract(q.x / 1.5) - .5) * 1.5, q.y); float r = length(g); t = smoothstep(-f, f, abs(fract(r / .44) - .5) * .44 - .11); }
  else if (k < 4.5) { vec2 g = fract(q / .7 + vec2(.5 * mod(floor(q.y / .7), 2.), 0.)) - .5; t = 1. - smoothstep(.24 - f, .24 + f, length(g)); }
  else if (k < 5.5) t = smoothstep(-f, f, q.y - .9 - .5 * lnNoise(vec2(q.x * .55, 1.)) * 2.);
  else t = smoothstep(-f, f, .07 - abs(q.y - .42));
  diffuseColor.rgb = mix(a, b, t) * (.92 + .1 * lnNoise(q * 1.3)); float j = abs(fract(q.x / 1.22) - .5); diffuseColor.rgb *= 1. - .35 * step(.494, j) * step(wf, .02); wR = .42; }`,
    rough: 'roughnessFactor = clamp(wR, .05, 1.); metalnessFactor = wM;',
    emissive: 'totalEmissiveRadiance += wE + diffuseColor.rgb * lnArt(vWP) * vec3(1., .88, .7) * .34;',
  });
}
