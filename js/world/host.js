// People one can talk to. Who they are: host-plan.js; what they say: host-talk.js; body: host-figure.js, movement: host-pose.js,
// mouth: host-face.js, voice: host-voice.js, panel: ui/talk.js. Nothing is loaded until the visitor is within REACH of one.
import * as THREE from 'three';
import { glb } from '../core/assets.js';
import { rng } from '../core/rng.js';
import { BAY } from '../config.js';
import { HOSTS, views } from './host-plan.js';
import { farFigure, nearFigure, soleOf, prime } from './host-figure.js';
import { createLife, applyLife, rigOf } from './host-pose.js';
import { mouthTrack, mouthAt, saidBy } from './host-face.js';
import { speak, canSpeak } from './host-voice.js';
import { settings, save } from '../ui/settings.js';
import { store } from '../ui/dom.js';
export { views };

const REACH = 120, DROP = 170, FETCH = 45;       // metres: drawn and loaded; taken off the graphics card again; the near figure is fetched
const CLOSE = 7, CLOSE_OUT = 7.8, FADE = .4;     // near and far change places here, in so many seconds
const AWAY = 20 * 60e3;      // after so many milliseconds a talk was `last time`
const TALK = 2.9, LOST = 4.8, HAIL = 4.4, ROOM = .36, KEEP = 1.9;
const wait = s => new Promise(q => setTimeout(q, s * 1e3));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

let soft = null;
/** The dark under hem and sandals. The crowd's own patch is too faint for somebody one stands before, and is not always drawn. */
function shadeUnder() {
  if (!soft) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), spot = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [t, k] of [[0, 1], [.35, .8], [.7, .25], [1, 0]]) q.addColorStop(t, `rgba(0,0,0,${a * k})`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    spot(64, 64, 62, 60, .82); spot(64, 64, 40, 38, .80); spot(53, 70, 12, 24, .7); spot(75, 70, 12, 24, .7); soft = new THREE.CanvasTexture(c); }      // strong, because the paving is many times brighter than white here
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.raycast = () => {}; m.visible = false; return m;
}

function createHost(ctx, D) {
  const P = ctx.player, r = rng(Math.round(D.X), 77, 5), life = createLife({ home: D.yaw, r, eye: D.eye, sights: D.sights }), KEY = 'line-host-' + D.id, T = D.talk;
  let far = null, near = null, state = 0, fetching = false, mix = 0, close = false, d = 1e9, memory = {}, hailed = -1e9, clock = 0, talk = null, remark = null, came = false, tilt = 0, told = false, shade = null;
  try { memory = JSON.parse(store.get(KEY) || '{}') || {}; } catch { memory = {}; }
  const keep = (k, v) => { memory[k] = v; store.set(KEY, JSON.stringify(memory)); };
  const who = { x: 0, y: 0, z: 0 }, mouth = {}, order = { talking: false, speaking: false, mouth, point: null, pointT: 0, hand: 0, tilt: 0 };

  // ---------------------------------------------------------------- loading
  /** True once these files are here. A line that drops is tried again while the visitor is near, later and later. */
  async function have(...files) {
    for (let s = 3; d < DROP; s = Math.min(40, s * 2)) { try { await Promise.all(files.map(glb)); return true; } catch (e) { if (!told) { told = true; ctx.problem('host', e); } await wait(s); } } return false;
  }
  async function wake() {
    state = 1; if (!await have(D.far, 'people/anims.glb')) { state = 0; return; }
    try { const f = await farFigure(D.far), a = await glb('people/anims.glb'); far = rigOf(f, a.animations.find(c => c.name === D.clip)); far.rig.mixer.setTime(0); far.foot = soleOf(far); far.root.visible = false; ctx.scene.add(far.root); far.show(0); shade = shadeUnder(); ctx.scene.add(shade); state = 2; }
    catch (e) { state = -1; ctx.problem('host', e); }
  }
  async function dress() {
    fetching = true; if (!await have(D.near, 'people/anims.glb')) { fetching = false; return; }
    try { const n = await nearFigure(D.near), a = await glb('people/anims.glb'); rigOf(n, a.animations.find(c => c.name === D.clip)); n.foot = far.foot; n.root.visible = false; n.show(1); await prime(ctx, n); ctx.scene.add(n.root); const R = ctx.renderer, was = R.getRenderTarget(); let job; R.setRenderTarget(ctx.pipeline.main); n.root.visible = true; try { job = R.compileAsync(n.root, ctx.camera, ctx.scene); } finally { R.setRenderTarget(was); n.root.visible = false; } await Promise.race([job, new Promise(q => setTimeout(q, 15000))]); near = n; if (state !== 2) rest(); }      // he may be long out of sight by now
    catch (e) { ctx.problem('host', e); }
  }
  /** Far away again: give the graphics card its memory back. Everything returns by itself when drawn again. */
  function rest() { for (const f of [far, near]) if (f) for (const m of f.meshes) { m.geometry.dispose(); m.skeleton.dispose(); for (const k of ['map', 'normalMap']) m.material[k]?.dispose(); } for (const t of near?.more || []) t.dispose(); state = 3; }

  // ---------------------------------------------------------------- saying a line
  /** { line, track, t, lang, voice } : the clock of the words is the voice's where there is one. */
  function utter(line) {
    const mute = l => settings.voice && !canSpeak(l), lang = line.tongue === 'ar' && (!mute('ar') || mute('en')) ? 'ar' : 'en', text = line[lang], u = { line, lang, text, track: mouthTrack(text, lang), t: 0, pace: 1, wait: 0, over: false, voice: null }, V = D.voice?.[lang] || {}; if (!settings.voice) return u;
    u.voice = speak(text, { lang, sex: D.sex, volume: settings.volume, ...V, start() { u.wait = 0; }, word(i) { const at = u.track.at[Math.min(i, text.length)], e = at - u.t; if (e > .25) u.t = at; u.pace = Math.max(.55, Math.min(1.5, 1 + e * .8)); }, end() { u.voice = null; u.wait = 0; u.t = Math.max(u.t, u.track.length - .1); } });
    if (u.voice) u.wait = 1.2; return u;      // the first word may take a moment; if nothing comes, go on without it
  }
  const hush = u => { u?.voice?.stop(); if (u) u.voice = null; };
  function step(u, dt) { for (const k in mouth) mouth[k] = 0; if (!u || u.over) return false; if (u.wait > 0) { u.wait -= dt; return true; } u.t += dt * (u.voice ? u.pace : 1); if (u.voice && u.t > u.track.length - .15) { u.t = Math.min(u.t, u.track.length - .15); u.hang = (u.hang || 0) + dt; if (u.hang > 4) hush(u); } mouthAt(u.track, u.t, mouth); if (u.t >= u.track.length) { u.over = true; for (const k in mouth) mouth[k] = 0; } return !u.over; }
  const act = line => { life.express(line.face || 'plain'); if (line.do === 'nod') life.nodNow(.17); if (line.do === 'point') { order.point = D.point; order.pointT = 0; } };

  // ---------------------------------------------------------------- the conversation
  const panel = () => ctx.ui.talk;
  const pickLine = s => { if (Array.isArray(s)) return s; const h = ctx.env.hour; return [s.hours.find(([a, b]) => h >= a && h < b || h + 24 >= a && h + 24 < b)[2]]; };
  function begin() {
    if (talk || !panel()?.start) return; quiet(); const back = T.again && memory[T.again.key], recent = Date.now() - (memory.left || 0) < AWAY, first = recent ? T.still || T.start : T.again?.[back] || T.start;
    talk = { id: '', lines: [], n: 0, u: null, pool: [...T.open], used: new Set(), count: 0, offer: [], after: 0, face: 0, yaw: P.yaw, pitch: P.pitch };
    panel().start({ who: { name: D.name, role: D.role }, voice: canSpeak() ? settings.voice : null, onPick: pick, onHurry: hurry, onLeave: silent => end(!silent && !talk.done), onVoice(on) { settings.voice = on; save(); if (!on) hush(talk?.u); else if (talk?.u && !talk.u.over) { const l = talk.u.line; talk.u = utter(l); } } });
    hailed = clock; go(first);
  }
  function go(id) {
    const L = T.lines[id]; talk.id = id; talk.lines = pickLine(L.say); talk.n = 0; for (const q of L.more || []) if (!talk.used.has(q) && !talk.pool.includes(q)) talk.pool.unshift(q); if (L.keep) { keep(...L.keep); }
    if (id === T.turn) talk.turned = true; next();
  }
  /** What can be said after this: the answers to his question, or whatever has not been asked yet, newest thought first. */
  function offers() { const L = T.lines[talk.id]; if (talk.lines[talk.lines.length - 1].do === 'end') return []; return L.answers || [...talk.pool.slice(0, T.max), T.last]; }
  const asksNow = () => T.turn && !talk.turned && !memory[T.again?.key] && talk.count >= T.turnAfter && !T.lines[talk.id].answers && talk.lines[talk.lines.length - 1].do !== 'end';
  function next() {
    const line = talk.lines[talk.n++], last = talk.n >= talk.lines.length; order.point = null; talk.offer = last && !asksNow() ? offers() : []; talk.after = 0;
    talk.u = utter(line); act(line); panel().line(line, talk.offer.map(q => T.ask[q])); panel().said(0, 0);
  }
  function hurry() { if (!talk?.u) return; if (!talk.u.over) { hush(talk.u); talk.u.over = true; for (const k in mouth) mouth[k] = 0; talk.after = -.6; } else talk.after = 9; }
  function pick(i) { const q = talk.offer[i]; if (!q || !talk.u?.over) return; const A = T.ask[q]; talk.used.add(q); talk.pool = talk.pool.filter(k => k !== q); if (q !== T.again?.ask && !T.lines[talk.id].answers) talk.count++; if (q === D.knownBy) keep('known', true); life.nodNow(.06); go(A.to); }
  /** polite: he says goodbye to somebody who leaves in the middle. */
  function end(polite) { if (!talk) return; hush(talk.u); talk = null; keep('left', Date.now()); order.point = null; for (const k in mouth) mouth[k] = 0; panel().close(); life.express('polite', 2); hailed = clock; if (polite && d < 9 && ctx.ui.free !== false) say(T.hail.left); }
  /** A word in passing. Its sound stops when its text is taken away, by whomever. */
  function say(line) { quiet(); const u = remark = utter(line); act(line); u.gone = () => { hush(u); if (remark === u) remark = null; }; panel()?.hail?.({ name: D.name, role: D.role }, line, Math.max(3.6, u.track.length + 2), u.gone); }
  function quiet() { if (!remark) return; const u = remark; panel()?.unhail?.(u.gone); u.gone(); }

  /** The visitor's view drifts to his face as the talk begins, until the visitor moves it himself. */
  function face(dt) {
    if (talk.face < 0 || ctx.reduceMotion || (talk.face += dt) > 1.6) return; if (talk.face > dt * 1.5 && (Math.abs(P.yaw - talk.yaw) > .004 || Math.abs(P.pitch - talk.pitch) > .004)) { talk.face = -1; return; }
    const dx = D.X - P.X, dz = D.z - P.z, D2 = Math.hypot(dx, dz), want = Math.atan2(dz, dx), up = Math.atan2(D.y + D.eye + .01 - P.y - P.eye, D2) - .15, k = 1 - Math.exp(-dt * 4); P.yaw += wrap(want - P.yaw) * k; P.pitch += (up - P.pitch) * k; talk.yaw = P.yaw; talk.pitch = P.pitch;
  }

  function update(dt) {
    clock += dt; const dx = P.X - D.X, dy = P.y - D.y, dz = P.z - D.z; d = Math.hypot(dx, dy, dz);
    if (d < REACH && state === 0) wake(); if (state < 2) return; if (d > DROP && state === 2) rest(); if (d < REACH) state = 2;
    if (talk && (d > LOST || Math.abs(dy) > 1.5 || P.vehicle || P.mode !== 'walk')) end(d < 12);
    far.root.visible = d < REACH; if (d > REACH) { shade.visible = false; if (near) near.root.visible = false; return; }
    if (d < FETCH && !fetching) dress();
    const want = near && d < (close ? CLOSE_OUT : CLOSE) ? 1 : 0; close = !!want; mix = ctx.shot ? want : Math.max(0, Math.min(1, mix + (want ? dt : -dt) / FADE)); far.show(mix); if (near) near.show(mix);
    // greeting: once for each time somebody comes up to him and has him in view
    const flat = Math.hypot(dx, dz), aim = P.dir(), sees = flat < .8 || -(dx * aim.x + dz * aim.z) / flat > .45, here = Math.abs(dy) < 1.5 && P.mode === 'walk' && !P.vehicle;
    if (d > 9) { came = false; quiet(); } if (here && !talk && !came && d < HAIL && sees && mix > .5 && ctx.ui.free) { came = true; if (clock - hailed > 45) { hailed = clock; say(memory.seen ? T.hail.again : T.hail.first); keep('seen', true); } }
    // the words
    if (talk) {
      const u = talk.u, run = step(u, dt), A = u.over ? 1 : saidBy(u.track, u.t) / u.text.length; panel().said(A, A); if (!run) { talk.after += dt; const last = talk.n >= talk.lines.length;
        if (!last) { if (talk.after > .9) next(); } else if (talk.offer.length) { if (!talk.shown || talk.shown !== u) { talk.shown = u; panel().ready(); if (order.point == null) life.express('polite'); } } else if (talk.lines[talk.n - 1].do === 'end') { talk.done = true; if (talk.after > 1.8) end(false); } else if (talk.after > 1.3) go(T.turn); }
      order.speaking = run && u.wait <= 0; if (talk) { order.hand = order.speaking ? u.line.hand || 0 : 0; if (talk) face(dt); }
    } else if (remark) { order.speaking = step(remark, dt); order.hand = 0; if (remark?.over) remark = null; } else { order.speaking = false; order.hand = 0; }
    order.talking = !!talk; if (order.point != null && (order.pointT += dt) > 5.5) order.point = null; if ((tilt -= dt) < 0) { tilt = r.range(3, 7); order.tilt = talk ? r.range(-.06, .06) : 0; }
    who.x = dx; who.z = dz; who.y = dy + P.eye; const seen = here || d < 6;
    life.update(Math.min(dt, .1), seen ? who : null, order);
    const x = ctx.rx(D.X); shade.visible = d < 40; shade.position.set(x, D.y + .03, D.z); shade.rotation.y = life.yaw; if (mix < 1 || far.meshes[0].castShadow) applyLife(far, life, x, D.y, D.z); if (near && mix > 0) applyLife(near, life, x, D.y, D.z);
  }
  /** Somebody at (X, y, z) with radius s would stand in him. Whoever is already too close may always step away. */
  const solid = (X, y, z, s = .35) => { const a = X - D.X, b = z - D.z, q = a * a + b * b, R = s + ROOM - .1; if (q > R * R || Math.abs(y - D.y) > 1.5) return false; const e = P.X - D.X, g = P.z - D.z, was = e * e + g * g; return !(was < R * R && q > was); };
  /** The crowd keeps off him, off the strip between him and the house, and out of the talk. */
  const room = (i, x, z, level) => { if (i !== D.bay || level !== D.level) return false; for (const g of D.guard || []) if (x > g.x[0] && x < g.x[1] && z * D.side > g.z) return true; const a = x - (D.X - D.bay * BAY), b = (z - D.z) * -D.side; if (a * a + b * b < KEEP * KEEP || Math.abs(a) < 1 && b < 0) return true; if (!talk) return false; const ex = P.X - D.bay * BAY - x, ez = P.z - z; return ex * ex + ez * ez < 1.2 || (Math.abs(a) < 1.6 && b > 0 && b < 3); };
  const post = { X: D.X, y: D.y, z: D.z, out: -D.side, get r() { return talk ? 2.8 : 1.3; } };
  return { D, update, solid, room, post, get distance() { return d; }, get talk() { return talk; }, get figures() { return { far, near, mix }; }, life, begin,
    use: { X: D.X, y: D.y, z: D.z, r: TALK, get label() { return memory.known ? D.known : D.call; }, act: begin }, get ready() { return !!far && !talk && ctx.ui.free && P.mode === 'walk' && !P.vehicle; } };
}

export function create(ctx) {
  const hosts = HOSTS.map(D => createHost(ctx, D)); let hooked = false;
  ctx.chunks.extraSolid.push((X, y, z, r) => { for (const h of hosts) if (h.solid(X, y, z, r)) return true; return false; });
  return {
    hosts,
    update(dt) { const people = ctx.systems.people; if (!hooked && people?.keepOut) { hooked = true; for (const h of hosts) { people.keepOut.push(h.room); people.posts?.push(h.post); } } for (const h of hosts) h.update(dt); },
    interactables() { const out = []; for (const h of hosts) if (h.ready && h.distance < TALK + 1) out.push(h.use); return out; },
  };
}
