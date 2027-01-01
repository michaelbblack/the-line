// Maxland: what happens when somebody with a very large following is given a hall off the boulevard. A park of contests run
// as one endless advertisement: a gate with the host's head on it, a vault of prize money, people holding on to a golden
// drone for as long as they can, and a climb against the clock that the visitor can take. The host is made up.
import * as THREE from 'three';
import { BAY } from '../config.js';
import { Skin, KIND } from './luxury-kit.js';
import { skinMaterial } from './luxury-materials.js';
import { createClearing } from './luxury-clear.js';
import { Boards, boardMaterial } from './strip-ads.js';
import { ball, limb, ringLight } from './strip-art.js';
import { PARK, parkBox } from './strip-plan.js';
import { M as MAT } from '../materials.js';
import { rng } from '../core/rng.js';
import { createFolk } from './folk.js';

const Q = parkBox(), CX = (Q.x0 + Q.x1) / 2, Y = PARK.level * 100, BX = PARK.bay * BAY, RED = 0xe00018, YEL = 0xffd000, CYAN = 0x00b4ff, INK = 0x15151a;
export const views = [
  { id: 'maxland', name: 'Maxland', note: 'A creator, his park and your money', X: BX + CX - 3.2, y: Y, z: -30, yaw: -87, pitch: 13, hour: 20.4, fov: 74 },
  { id: 'maxland-climb', name: 'Maxland, the Climb', X: BX + CX + 1, y: Y, z: -61.5, yaw: -90, pitch: 11, hour: 17, fov: 74 },
];
/* ---------- the climb: two flights of blocks, each .4 above the last, the second behind the first ---------- */
const N = 11, L = 1.75, RISE = .4, ROW = [-74, -77.6], HALF = 1.5, LEFT = CX - N * L / 2;
const block = (row, k) => { const i = row ? N - 1 - k : k, top = (row * (N + 1) + k + 1) * RISE; return { x0: LEFT + i * L, x1: LEFT + (i + 1) * L, z0: ROW[row] - HALF, z1: ROW[row] + HALF, top }; };
const BLOCKS = [0, 1].flatMap(r => Array.from({ length: N }, (_, k) => ({ ...block(r, k), r, k })));
const TURN = { x0: LEFT + N * L, x1: LEFT + N * L + 2.6, z0: ROW[1] - HALF, z1: ROW[0] + HALF, top: (N + 1) * RISE }, TOP = { x0: LEFT - 3, x1: LEFT, z0: ROW[1] - HALF, z1: ROW[1] + HALF, top: (2 * N + 2) * RISE };
const STEPS = [...BLOCKS, TURN, TOP], START = { x: LEFT - 1.9, z: ROW[0] + .6 }, BUZZ = { x: (TOP.x0 + TOP.x1) / 2, z: ROW[1] };
/** Padded balls that swing across the flights: middle of their path, and when. */
const SWING = [[0, 3, 0], [0, 7, 1.9], [1, 2, .8], [1, 5, 2.6], [1, 8, 4.1]].map(([r, k, at]) => { const b = block(r, k); return { x: (b.x0 + b.x1) / 2, z: ROW[r], y: b.top, at, r, k }; });
const ROPE = 5.2, REACH = .62, ball_ = .62;
const DRONE = { x: CX + 8.2, z: -60 }, VAULT = { x: CX - 7.6, z: -59 };

function build() {
  const S = new Skin(), B = new Boards(), solid = [], r = rng(991, 4), box = (x0, x1, a, b, z0, z1, f = 'flrtb') => S.box(x0, x1, Y + a, Y + b, z0, z1, f), keep = (x0, x1, z0, z1, h, y = 0) => solid.push({ x0, x1, y0: Y + y, y1: Y + h, z0, z1 });
  // the floor: stripes running in from the gate
  for (let k = 0; k < 14; k++) { S.set(k & 1 ? 0x1aa6ff : 0x0f7fe0, .45, .05); const w = (Q.x1 - Q.x0 - .8) / 14; S.flat(Q.x0 + .4 + k * w, Q.x0 + .4 + (k + 1) * w, -88, -46.2, Y + .035, 1); } S.set(YEL, .5, 0, .3); S.flat(CX - 1.5, CX + 1.5, -70, -46.2, Y + .04, 1);
  // the gate, with the host looking out over it
  for (const e of [-1, 1]) { for (let k = 0; k < 7; k++) { S.set(k & 1 ? 0xffffff : RED, .35); S.tube(CX + e * 8, -46.6, Y + k, Y + k + 1, 1.05, 1.05, 24); } keep(CX + e * 8 - 1.05, CX + e * 8 + 1.05, -47.65, -45.55, 7); S.set(0xffc46a, .5, 0, 4); for (let k = 0; k < 12; k++) ball(S, [CX + e * 8 + Math.cos(k * .7854) * 1.1, Y + .8 + k * .5, -46.6 + Math.sin(k * .7854) * 1.1], .1, 6); }
  S.set(YEL, .35); box(CX - 9.6, CX + 9.6, 7, 10.2, -47.3, -45.9, 'flrtbu'); S.set(0xffc46a, .5, 0, 4); for (let k = 0; k < 40; k++) for (const h of [7.14, 10.06]) ball(S, [CX - 9.4 + k * .482, Y + h, -45.86], .09, 5);
  const H = (x, y, z, q, n = 22) => ball(S, [CX + x, Y + 12.9 + y, -46.9 + z], q, n); S.set(0xd99a6c, .45, 0, .3); H(0, 0, 0, [2.5, 2.8, 2.3], 30); for (const e of [-1, 1]) H(e * 2.5, -.1, 0, [.35, .6, .4], 12); S.set(0x2a1408, .8); H(0, -1.55, .25, [2.2, 1.45, 2.05], 26); S.set(0xd99a6c, .45, 0, .3); H(0, -.75, .75, [1.75, 1.35, 1.65], 24);
  S.set(RED, .35, 0, .35); H(0, 1.35, -.05, [2.62, 1.9, 2.42], 30); S.set(0xa80012, .4); limb(S, Array.from({ length: 13 }, (_, i) => { const a = .5 + i / 12 * 2.14; return [CX + Math.cos(a) * 2.45, Y + 13.75, -46.9 + Math.sin(a) * 2.9 - .1, .34]; }), 8);
  S.set(0xffffff, .2, 0, .5); for (const e of [-1, 1]) H(e * .88, .25, 1.95, [.62, .72, .42]); S.set(0x0a0608, .1); for (const e of [-1, 1]) H(e * .84, .2, 2.26, [.27, .31, .16], 14); S.set(0x2a1408, .8); for (const e of [-1, 1]) limb(S, [[CX + e * .35, Y + 13.95, -44.75, .13], [CX + e * .9, Y + 14.15, -44.75, .15], [CX + e * 1.45, Y + 13.9, -44.95, .1]], 7);
  S.set(0xd99a6c, .45, 0, .3); H(0, -.35, 2.35, [.36, .4, .4], 14); S.set(0x5a0c14, .5); H(0, -1.45, 1.95, [1.0, .9, .52]); S.set(0xffffff, .2, 0, .5); H(0, -.9, 2.22, [.72, .2, .28], 14); S.set(0xe0506a, .4); H(0, -1.9, 2.18, [.55, .3, .25], 14);
  // the vault
  { const { x, z } = VAULT; S.set(INK, .3, .4); box(x - 3.1, x + 3.1, 0, .5, z - 2.6, z + 2.6); S.set(YEL, .4, 0, 1.6); box(x - 3.12, x + 3.12, .42, .5, z - 2.62, z + 2.62, 'flrb'); keep(x - 3.1, x + 3.1, z - 2.6, z + 2.6, 5);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) { const h = Math.max(1, Math.round(9 - Math.hypot(i - 5, (j - 3) * 1.3) * 1.5 + r() * 2)), u = x - 2.5 + i * .46, v = z - 1.9 + j * .55, y = h * .2; S.set((i * 7 + j * 3) % 5 ? 0x9fd49a : 0xb4dfae, .8, 0, .22); box(u, u + .42, .5, .5 + y, v, v + .5); S.set(0xf2efe2, .7, 0, .25); for (let k = 0; k < h; k++) box(u + .14, u + .28, .5 + k * .2 + .03, .5 + k * .2 + .17, v + .5, v + .503, 'f'); box(u + .14, u + .28, .5 + y, .503 + y, v, v + .5, 't'); }
    S.set(0xe6b24c, .28, 1, .1, KIND.GOLD); for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = 1.5 + r() * .9; ball(S, [x + Math.cos(a) * q * 1.15, Y + .56 + r() * .1, z + Math.sin(a) * q * .95], [.11, .05, .11], 7); } S.set(INK, .3, .6); for (const a of [-3, 3]) for (const b of [-2.5, 2.5]) box(x + a - .05, x + a + .05, .5, 5, z + b - .05, z + b + .05); box(x - 3.05, x + 3.05, 5, 5.12, z - 2.55, z + 2.55, 'flrtbu'); }
  // the golden drone, and a stage for holding on to it
  { const { x, z } = DRONE, G = () => S.set(0xe6b24c, .26, 1, .14, KIND.GOLD); S.set(RED, .4); S.tube(x, z, Y, Y + .22, 4, 4, 40, true); S.set(0xffffff, .4, 0, 1.4); S.tube(x, z, Y + .09, Y + .14, 4.01, 4.01, 40); S.set(INK, .3, .5); S.tube(x, z, Y + .2, Y + .95, .7, .5, 18); G(); ball(S, [x, Y + 1.25, z], [1.15, .34, 1.15], 26); ball(S, [x, Y + 1.5, z], [.6, .3, .6], 20);
    for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .785, c = Math.cos(a), s = Math.sin(a); limb(S, [[x + c * .7, Y + 1.25, z + s * .7, .13], [x + c * 2.05, Y + 1.55, z + s * 2.05, .09]], 9); S.tube(x + c * 2.05, z + s * 2.05, Y + 1.45, Y + 1.75, .13, .13, 12, true); S.tube(x + c * 2.05, z + s * 2.05, Y + 1.76, Y + 1.79, .8, .8, 26, true); S.tube(x + c * 2.05, z + s * 2.05, Y + 1.66, Y + 1.84, .84, .84, 26); } keep(x - 1.1, x + 1.1, z - 1.1, z + 1.1, 2); }
  for (const [x, z] of [[DRONE.x - 4.3, -56.6], [CX + 3.2, -66]]) { ringLight(S, x, Y, z); keep(x - .2, x + .2, z - .2, z + .2, 2); }
  // the climb
  const HUE = [0xff3b6b, 0xff8a00, 0xffd000, 0x21c77a, 0x1aa6ff, 0x8a3cff]; STEPS.forEach((b, i) => { S.set(b === TOP ? 0xffffff : b === TURN ? INK : HUE[(b.r * 3 + b.k) % 6], .5); S.box(b.x0, b.x1, Y, Y + b.top, b.z0, b.z1, 'flrtb'); S.set(0xffffff, .5, 0, .5); S.box(b.x0, b.x1, Y + b.top - .07, Y + b.top - .02, b.z1, b.z1 + .012, 'f'); solid.push({ x0: b.x0, x1: b.x1, y0: Y, y1: Y + b.top, z0: b.z0, z1: b.z1 }); void i; });
  // low rails, so that nobody walks off by mistake, a frame for the swinging balls and arrows for those in doubt
  const rail = (x0, x1, z, h, e = 1) => { S.set(0xffffff, .5); const yy = h => Y + h; limb(S, [[x0, yy(h[0]), z, .045], [x1, yy(h[1]), z, .045]], 6); void e; }; rail(LEFT, LEFT + N * L, ROW[0] + HALF - .06, [RISE + .75, N * RISE + .75]); rail(LEFT + N * L, LEFT, ROW[1] - HALF + .06, [(N + 2) * RISE + .75, (2 * N + 1) * RISE + .75]);
  for (const s of SWING) { S.set(INK, .4, .6); const h = s.y + ROPE + 1.35, e = HALF + .18; for (const d of [-e, e]) if (!(s.r === 1 && d > 0) && !(s.r === 0 && d < 0)) box(s.x - .07, s.x + .07, 0, h, s.z + d - .07, s.z + d + .07); box(s.x - .07, s.x + .07, h - .14, h, s.r ? s.z - e : s.z - HALF, s.r ? s.z + HALF : s.z + e, 'flrtbu'); }
  // start and finish
  S.set(0xffffff, .4); S.tube(START.x, START.z, Y + .03, Y + .09, 1.5, 1.5, 32, true); S.set(0x21c77a, .4, 0, .5); S.tube(START.x, START.z, Y + .09, Y + .12, 1.2, 1.2, 32, true); S.set(INK, .4); S.tube(START.x - 1.1, START.z + 1.2, Y, Y + 1, .1, .1, 10, true); S.set(0x21c77a, .3, 0, 1.4); ball(S, [START.x - 1.1, Y + 1.04, START.z + 1.2], [.2, .12, .2], 14); keep(START.x - 1.25, START.x - .95, START.z + 1.05, START.z + 1.35, 1.1);
  S.set(INK, .4); S.tube(BUZZ.x - .7, BUZZ.z, Y + TOP.top, Y + TOP.top + .85, .32, .28, 16); S.set(RED, .25, 0, .9); ball(S, [BUZZ.x - .7, Y + TOP.top + .9, BUZZ.z], [.36, .22, .36], 18); keep(BUZZ.x - 1, BUZZ.x - .4, BUZZ.z - .3, BUZZ.z + .3, TOP.top + 1.1, TOP.top); S.set(0xffffff, .5); limb(S, [[TOP.x0 + .06, Y + TOP.top + .95, TOP.z0 + .06, .045], [TOP.x0 + .06, Y + TOP.top + .95, TOP.z1 - .06, .045], [TOP.x1, Y + TOP.top + .95, TOP.z1 - .06, .045]], 6);
  // the screen behind everything, the host everywhere else
  S.set(INK, .4, .4); box(CX - 9.3, CX + 9.3, 12.4, 22.3, -85, -84.4, 'flrtbu'); for (const e of [-7.5, 7.5]) box(CX + e - .25, CX + e + .25, 0, 12.4, -85, -84.5); B.front(CX - 9, CX + 9, Y + 13, Y + 22, -84.35, 5, 8);
  for (const [x, n] of [[Q.x0 + 2.1, 8], [Q.x1 - 2.1, 10]]) { S.set(INK, .4, .4); box(x - 1.2, x + 1.2, 0, 4.9, -52.3, -52); B.front(x - 1.1, x + 1.1, Y + .4, Y + 4.8, -51.98, 4, n); keep(x - 1.2, x + 1.2, -52.3, -52, 4.9); }
  return { S, B, solid };
}
/** A picture drawn on a canvas that can be drawn again. */
function plate(w, h, px, draw) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: false })); m.userData.draw = s => { draw(c.getContext('2d'), c.width, c.height, s); t.needsUpdate = true; }; m.material.color.setScalar(1.15); return m; }
const FONT = '"Avenir Next","Segoe UI","Helvetica Neue","Geeza Pro","DejaVu Sans",Arial,sans-serif';
const text = (g, s, x, y, size, c, max, align = 'center') => { g.direction = /[\u0600-\u06ff]/.test(s) ? 'rtl' : 'ltr'; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.font = `900 ${size}px ${FONT}`; g.fillText(s, x, y, max); };
const secs = t => t.toFixed(1) + ' s';

export async function create(ctx) {
  const skin = skinMaterial(), board = boardMaterial(ctx.q.name), P = ctx.player, root = new THREE.Group(); ctx.scene.add(root); root.visible = false; let made = null;
  const inBox = { bays: [PARK.bay], x: [Q.x0 - .05, Q.x1 + .05], y0: Y - .05, z0: -89, z1: -45.2, deck: Y + .025 }, clearing = createClearing(ctx, [{ mod: 'public', ...inBox, y1: Y + 9 }, { mod: 'greenery', ...inBox, y1: Y + 6, deck: Y - 1 }]);
  const get = () => made ??= build();
  function buildBay(i, lod) { if (i !== PARK.bay || lod > 1) return null; const { S, B, solid } = get(); return { meshes: [{ geometry: S.geometry(), material: skin, cast: false }, { geometry: B.geometry(), material: board, cast: false }], solid, walk: STEPS.map(b => ({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y: Y + b.top })) }; }

  // ---- what moves
  const put = (o, x, y, z) => { o.position.set(x, Y + y, z); root.add(o); return o; };
  const title = put(plate(18.6, 2.7, 1536, (g, w, h) => { g.fillStyle = '#ffd000'; g.fillRect(0, 0, w, h); text(g, 'MAXLAND', w * .33, h * .54, h * .8, '#e00018', w * .6); text(g, 'ماكس لاند', w * .82, h * .5, h * .62, '#16130a', w * .32); }), CX, 8.6, -45.88); title.userData.draw();
  const sign = (w, h, x, y, z, a, b, c) => { const m = put(plate(w, h, 768, (g, W, H) => { g.fillStyle = '#15151a'; g.fillRect(0, 0, W, H); text(g, a, W / 2, H * .26, H * .38, '#ffd000', W * .94); text(g, b, W / 2, H * .58, H * .2, '#fff', W * .94); text(g, c, W / 2, H * .83, H * .24, '#ffd000', W * .94); }), x, y, z); m.userData.draw(); return m; };
  sign(5.6, 1.1, VAULT.x, 5.75, VAULT.z + 2.56, '1,000,000*', '*in Max Store credit', '*رصيد في متجر ماكس'); sign(5.2, 1.1, DRONE.x, 3.6, DRONE.z - 2.6, 'LAST HAND ON WINS', 'day 41 · four left · do not feed', 'آخر يد تفوز · اليوم ٤١');
  const clock = put(plate(9, 2.6, 768, (g, w, h, s) => { g.fillStyle = '#07070c'; g.fillRect(0, 0, w, h); text(g, s.big, w * .5, h * .36, h * .52, s.hue, w * .94); text(g, s.small, w * .5, h * .74, h * .15, '#fff', w * .96); text(g, s.ar, w * .5, h * .91, h * .15, '#fff', w * .96); }), CX, 10.9, -84.3); let shown = ''; const say = (big, small, hue = '#ffd000', ar = run >= 0 ? 'إلى الزر الأحمر' : 'هل تغلب ماكس؟ اضغط الزر الأخضر ثم اركض') => { const k = big + small; if (k !== shown) { shown = k; clock.userData.draw({ big, small, hue, ar }); } };
  const glass = new THREE.Mesh(new THREE.BoxGeometry(6, 4.5, 5).translate(0, 2.25, 0), MAT.glassRail); glass.renderOrder = 4; put(glass, VAULT.x, .5, VAULT.z);
  const arms = SWING.map((s, k) => { const A = new Skin(); A.set(INK, .4, .6); limb(A, [[0, 0, 0, .035], [0, -ROPE + .3, 0, .035]], 6); A.set([0xff3b6b, 0x1aa6ff, 0xffd000, 0x21c77a, 0x8a3cff][k], .6); ball(A, [0, -ROPE, 0], ball_, 18); A.set(0xffffff, .6); A.tube(0, 0, -ROPE - .07, -ROPE + .07, ball_ + .01, ball_ + .01, 20); const m = new THREE.Mesh(A.geometry(), skin); return put(m, s.x, s.y + ROPE + REACH + .55, s.z); });
  const HUES = [0xff3b6b, 0xffd000, 0x21c77a, 0x1aa6ff, 0xffffff], bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .15), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 220), fly = Array.from({ length: 220 }, () => ({})); bits.visible = false; bits.frustumCulled = false; root.add(bits); { const c = new THREE.Color(); for (let i = 0; i < 220; i++) bits.setColorAt(i, c.set(HUES[i % 5])); } let party = 0; const M = new THREE.Matrix4(), E = new THREE.Euler(), T = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const cheer = () => { party = 6; for (const b of fly) { const a = Math.random() * 6.28, q = 1 + Math.random() * 2.6; Object.assign(b, { x: BUZZ.x, y: TOP.top + 1.4, z: BUZZ.z, vx: Math.cos(a) * q, vy: 3 + Math.random() * 4.5, vz: Math.sin(a) * q + 1, s: Math.random() * 6 }); } };

  // ---- the game
  let run = -1, best = null, last = null, t = 0, stun = 0; try { best = +localStorage.getItem('line.maxland') || null; } catch { best = null; }
  const lx = () => P.X - BX, here = () => P.y > Y - 1 && P.y < Y + 14 && P.z < -44 && P.z > -90 && lx() > Q.x0 && lx() < Q.x1;
  const begin = () => { run = 0; last = null; ctx.ui.toast('Go! Up both flights to the red button. Mind the balls.', 4); };
  function finish() { last = run; run = -1; const record = best === null || last < best; if (record) { best = last; try { localStorage.setItem('line.maxland', String(best)); } catch { /* private window: the time is kept for this visit */ } } cheer(); ctx.ui.toast(`${secs(last)}. ${record ? 'Your best yet. ' : `Your best is ${secs(best)}. `}You have won store credit, and we own the footage.`, 7); }
  function play(dt) {
    if (run < 0) { say(last === null ? 'THE CLIMB' : secs(last), best ? `your best ${secs(best)} · press the green button to go` : 'press the green button, then run', last === null ? '#ffd000' : '#35ffd0'); return; }
    run += dt; say(secs(run), best ? `to beat: ${secs(best)}` : 'to the red button', '#ffffff'); if (!here() || P.mode !== 'walk' || run > 180) { run = -1; last = null; return; }
    if (stun > 0) { stun -= dt; } else for (const [k, s] of SWING.entries()) { const a = arms[k].rotation.x, bz = s.z - Math.sin(a) * ROPE, by = s.y + ROPE + REACH + .55 - Math.cos(a) * ROPE; if (Math.hypot(lx() - s.x, P.z - bz) < ball_ + .3 && Math.abs(P.y - Y + .9 - by) < ball_ + .9) { const b = block(s.r, Math.max(0, s.k - 2)); P.X = BX + (b.x0 + b.x1) / 2; P.z = s.z; P.y = Y + b.top; stun = .8; ctx.ui.toast('Bonk. Two blocks back.', 2); break; } }
    if (P.y > Y + TOP.top - .1 && Math.hypot(lx() - BUZZ.x + .7, P.z - BUZZ.z) < 1.6) finish();
  }
  function interactables(p) { if (!root.visible || p.mode !== 'walk' || !here() || run >= 0) return []; const d = Math.hypot(lx() - START.x, P.z - START.z); return d < 2.2 ? [{ X: BX + START.x, y: Y, z: START.z, r: 2.2, label: 'Start the Climb', act: begin }] : []; }

  // ---- the people: four who will not let go, a host's stand-in with a camera on him, and those who watch
  let folk = null, passed = 0;
  function guests(stand) {
    const h = ctx.env.hour; if (!root.visible || Math.abs(P.y - Y) > 16 || !(h > 9 || h < 1) || Math.hypot(lx() - CX, P.z + 60) > 48) return; const at = (x, z, yaw, id, pose) => { const d = Math.hypot(lx() - x, P.z - z); if (d > .6) stand(BX + x, z > -71 && Math.hypot(x - DRONE.x, z - DRONE.z) < 4 ? Y + .22 : Y + .035, z, yaw, id, d < 4 ? 0 : d < 14 ? 1 : 2, id % 11, -1, pose); };
    [0, 1.45, 3.3, 4.6].forEach((a, k) => at(DRONE.x + Math.sin(a) * 1.5, DRONE.z + Math.cos(a) * 1.5, a + Math.PI, 8101 + k * 37, 'film')); at(DRONE.x - 4.3, -58.3, .1, 8300, null); at(CX + 3.2, -67.6, 0, 8401, null);
    // the public: round the vault and the stage, up to the foot of the climb, in by the gate and out again
    folk ??= createFolk({ x0: Q.x0 + .8, x1: Q.x1 - .8, z0: -71.2, z1: -47.8, y: Y, solid: [...get().solid, { x0: DRONE.x - 3.9, x1: DRONE.x + 3.9, y0: Y, y1: Y + 1.2, z0: DRONE.z - 3.9, z1: DRONE.z + 3.9 }], staff: [[START.x + 2.2, -71, Math.PI]], door: [CX + 1, -48.2], out: [CX + 1, -42.6], most: 10,
      spots: [...Array.from({ length: 6 }, (_, k) => [VAULT.x - 2.6 + k * 1.05, VAULT.z + 3.6 + .4 * Math.sin(k * 4), Math.PI]), ...Array.from({ length: 6 }, (_, k) => [CX - 5 + k * 1.9, -69.6 + .6 * Math.sin(k * 5), Math.PI]), ...[1.9, 2.7, 4, 5.6, 6.1].map(a => [DRONE.x + Math.sin(a) * 4.7, DRONE.z + Math.cos(a) * 4.7, a + Math.PI])] }, 8800);
    folk.step(passed, lx(), P.z); folk.all.forEach((f, k) => { const d = Math.hypot(f.x - lx(), f.z - P.z); if (d > .55 && f.fade > .02) stand(BX + f.x, Y + .035, f.z, f.a, f.id, d < 4 ? 0 : d < 14 ? 1 : 2, k % 11, f.path ? f.far : -1, null, f.fade); });
  }
  let hooked = false;
  function update(dt) { passed = dt;
    clearing.update(); const people = ctx.systems.people; if (!hooked && people) { hooked = true; people.guests?.push(guests); people.keepOut?.push((i, x, z, level) => i === PARK.bay && level === PARK.level && z < -44.5 && x > Q.x0 - .5 && x < Q.x1 + .5); }
    const live = ctx.chunks.live.get(PARK.bay), near = !!live && live.lod < 2 && P.y > Y - 120 && P.y < Y + 120; root.visible = near; if (!near) { run = -1; return; } root.position.x = ctx.rx(BX); t += dt;
    SWING.forEach((s, k) => { arms[k].rotation.x = .62 * Math.sin(t * 1.55 + s.at); }); if (here() || run >= 0) play(dt); else say('THE CLIMB', best ? `your best ${secs(best)}` : 'can you beat a man named Max?');
    if (party > 0) { party -= dt; bits.visible = party > 0; fly.forEach((b, i) => { b.vy -= 5 * dt; b.vy = Math.max(b.vy, -1.5); b.vx *= 1 - .5 * dt; b.vz *= 1 - .5 * dt; b.x += b.vx * dt; b.y = Math.max(.06, b.y + b.vy * dt); b.z += b.vz * dt; M.compose(V.set(b.x, Y + b.y, b.z), T.setFromEuler(E.set(b.s + t * 5, b.s * 2 + t * 3, 0)), ONE); bits.setMatrixAt(i, M); }); bits.instanceMatrix.needsUpdate = true; }
  }
  return { name: 'maxland', views, buildBay, update, interactables, steps: STEPS, start: START, buzz: BUZZ, get running() { return run; }, get last() { return last; }, cleared: clearing.stats };
}
