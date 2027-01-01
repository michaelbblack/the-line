// Speed test: the button in the settings, or #speed-test (or ?bench=1) in the address. Visits the main places, times real frames (CPU and GPU together),
// then takes two of them apart. #speed-hold holds one view for fifteen minutes to see how far a fanless machine slows down. Nothing is sent anywhere.
import { PLACES } from './places.js';
const STOPS = ['boulevard', 'floor', 'roof', 'quay', 'gateway', 'desert', 'garden', 'park', 'falls', 'night', 'station', 'gale', 'travere-in'];
const R = Math.PI / 180, nap = ms => new Promise(r => setTimeout(r, ms));
const pick = (a, f) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))];

/** Two maths cases the shading language leaves undefined: does this GPU still give the usual answer? */
function probe({ THREE, renderer }) {
  const rt = new THREE.WebGLRenderTarget(1, 1), out = new Uint8Array(4), m = new THREE.ShaderMaterial({ uniforms: { n: { value: -3 }, a: { value: .8 }, b: { value: .2 }, x: { value: .35 } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy*2.,0.,1.);}', fragmentShader: 'uniform float n,a,b,x;void main(){gl_FragColor=vec4(abs(pow(n,2.)-9.)<.01?1.:0.,abs(smoothstep(a,b,x)-.84375)<.01?1.:0.,0.,1.);}' });
  const s = new THREE.Scene(), g = new THREE.PlaneGeometry(1, 1), q = new THREE.Mesh(g, m); q.frustumCulled = false; s.add(q);
  renderer.setRenderTarget(rt); renderer.render(s, new THREE.OrthographicCamera()); renderer.readRenderTargetPixels(rt, 0, 0, 1, 1, out); renderer.setRenderTarget(null); rt.dispose(); m.dispose(); g.dispose();
  return `negative power ${out[0] > 127 ? 'ok' : 'BAD'}, falling smoothstep ${out[1] > 127 ? 'ok' : 'BAD'}`;
}

export async function run(ctx, only) {
  if (document.getElementById('speed')) return; const Q = ctx.params, gl = ctx.renderer.getContext(), px = new Uint8Array(4), hold = only === 'hold' ? 900 : +(Q.get('hold') ?? 0), shots = +(Q.get('n') ?? 45);
  const box = document.createElement('div'), pre = document.createElement('textarea'), copy = document.createElement('button'), say = document.createElement('p');
  box.id = 'speed'; box.style.cssText = 'position:fixed;z-index:99;left:16px;top:16px;width:min(680px,calc(100vw - 32px));padding:16px;box-sizing:border-box;background:#14191af2;color:#e8eceb;font:14px/1.45 ui-monospace,Menlo,monospace;border-radius:8px';
  pre.readOnly = true; pre.setAttribute('aria-label', 'Speed test results'); pre.style.cssText = 'width:100%;height:320px;box-sizing:border-box;background:#0c1011;color:inherit;border:1px solid #3a4547;font:12px/1.45 inherit;font-family:inherit;padding:8px';
  copy.textContent = 'Copy results'; copy.style.cssText = 'margin-top:10px;padding:8px 14px;font:inherit;cursor:pointer'; copy.hidden = true;
  copy.onclick = async () => { pre.select(); try { await navigator.clipboard.writeText(pre.value); } catch { document.execCommand('copy'); } copy.textContent = 'Copied'; };
  say.style.margin = '0 0 10px'; box.append(say, pre, copy); document.body.append(box); const hide = ['title', 'ui', 'scale'].map(i => document.getElementById(i)).filter(Boolean); hide.forEach(e => { e.style.visibility = 'hidden'; });
  const line = t => { pre.value += t + '\n'; pre.scrollTop = pre.scrollHeight; };

  ctx.paused = true; ctx.scale = 1; ctx.resize();
  // Reading one pixel back makes the CPU wait for the GPU, so this is the whole cost of a frame.
  let cpu = 0, twice = false; const grey = new ctx.THREE.MeshBasicMaterial({ color: 0x808080 }); const timed = dt => { if (twice) return both(dt); const t = performance.now(); ctx.frame(dt, false); cpu = performance.now() - t; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  const both = dt => { const t = performance.now(); ctx.frame(dt, false); ctx.frame(dt, false); cpu = (performance.now() - t) / 2; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / 2; };
  const go = async id => {
    const a = PLACES.find(p => p.id === id); if (!a) return false;
    Object.assign(ctx.player, { X: a.X, y: a.y, z: a.z, yaw: a.yaw * R, pitch: a.pitch * R, mode: a.mode || 'walk' }); ctx.setHour(a.hour);
    const t = performance.now(); let worst = 0, ok = false;
    while (!ok && performance.now() - t < 120000) { const s = performance.now(); ok = ctx.chunks.update(a.X, 8); worst = Math.max(worst, performance.now() - s); await nap(0); }
    const shop = ctx.systems.travere; if (id.startsWith('travere') && shop) while (!shop.room && performance.now() - t < 120000) { shop.update(.016); await nap(8); }      // the furnished room is made in slices
    return { load: (performance.now() - t) / 1000, worst };
  };
  const s = ctx.renderer.domElement;
  line(`The Line speed test, quality ${ctx.q.name}`); line(ctx.gpu); line(navigator.userAgent);
  line(`${s.width}x${s.height} drawn, window ${innerWidth}x${innerHeight} at ${devicePixelRatio}x, ${navigator.hardwareConcurrency} cores`); line('');
  line(`depth reversed ${ctx.renderer.capabilities.reversedDepthBuffer}, texture units ${ctx.renderer.capabilities.maxTextures}, ${probe(ctx)}`); line('');
  line('place        median   p95 ms   Mtris  calls   load s  worst build ms');
  for (const id of only ? [] : Q.get('stops')?.split(',') || STOPS) {
    say.textContent = `Testing ${id}. Leave this window in front.`; await nap(30);
    try {
      const g = await go(id); if (!g) { line(id.padEnd(12) + ' missing'); continue; }
      for (let i = 0; i < 12; i++) { timed(1 / 60); await nap(0); }                 // shaders compile on first sight
      const ms = []; for (let i = 0; i < shots; i++) { ms.push(timed(1 / 60)); if (i % 6 === 5) await nap(0); }
      const r = ctx.renderer.info.render;
      line(id.padEnd(12) + pick(ms, .5).toFixed(1).padStart(7) + pick(ms, .95).toFixed(1).padStart(9) + (r.triangles / 1e6).toFixed(2).padStart(8) + String(r.calls).padStart(7) + g.load.toFixed(1).padStart(9) + g.worst.toFixed(0).padStart(10));
    } catch (e) { line(`${id.padEnd(12)} failed: ${e.message}`); }
  }
  // Where the time goes: the same view again with one thing changed each time. "cpu" is the part spent before the GPU is asked to finish.
  const P = ctx.pipeline.skip, S = ctx.skip, O = ctx.pipeline.opt, pre0 = O.prepass, main = ctx.pipeline.main, scale = k => { ctx.scale = k; ctx.resize(); }, aa = n => { main.samples = n; main.dispose(); };
  const reps = +(Q.get('reps') ?? 40);
  // cut-out leaves and figures after every solid surface, so that what the solids hide is rejected before it is shaded
  const leaves = on => ctx.scene.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || !(m.alphaTest > 0) || m.transparent) return; if (on) { o.userData.ro ??= o.renderOrder; o.renderOrder = o.userData.ro + 1; } else if (o.userData.ro !== undefined) { o.renderOrder = o.userData.ro; delete o.userData.ro; } });
  const CASES = [['as shipped'], ['half the pixels', () => scale(.707), () => scale(1)], ['quarter of the pixels', () => scale(.5), () => scale(1)], ['no edge smoothing (MSAA)', () => aa(0), () => aa(ctx.q.msaa || 0)],
    ['no ambient shading', () => { P.ao = 1; }, () => { P.ao = 0; }], ['no light shafts', () => { P.shafts = 1; }, () => { P.shafts = 0; }], ['no bloom', () => { P.bloom = 1; }, () => { P.bloom = 0; }],
    ['finishing passes swapped for a plain copy', () => { P.post = 1; }, () => { P.post = 0; }], ['shadow maps frozen', () => { S.shadows = 1; }, () => { S.shadows = 0; }], ['moving things frozen', () => { S.updates = 1; }, () => { S.updates = 0; }],
    ['empty scene, finishing passes only', () => { ctx.scene.visible = false; }, () => { ctx.scene.visible = true; }], ['empty scene, plain copy only', () => { ctx.scene.visible = false; P.post = 1; }, () => { ctx.scene.visible = true; P.post = 0; }],
    ['everything drawn in flat grey', () => { ctx.scene.overrideMaterial = grey; }, () => { ctx.scene.overrideMaterial = null; }], ['flat grey and a plain copy', () => { ctx.scene.overrideMaterial = grey; P.post = 1; }, () => { ctx.scene.overrideMaterial = null; P.post = 0; }],
    ['depth not drawn first (as before)', () => { O.prepass = false; }, () => { O.prepass = pre0; }],
    ['TRY: leaves drawn last, depth not first', () => { O.prepass = false; leaves(true); }, () => { O.prepass = pre0; leaves(false); }], ['TRY: leaves drawn last, depth first', () => { O.prepass = true; leaves(true); }, () => { O.prepass = pre0; leaves(false); }],
    ['two pictures per reading, halved', () => { twice = true; }, () => { twice = false; }], ['as shipped, again']];
  for (const id of only === 'hold' ? [] : Q.get('split')?.split(',') || ['boulevard', 'floor']) {
    say.textContent = `Taking ${id} apart. Leave this window in front.`; await nap(30);
    try {
      if (!await go(id)) continue; line(''); line(`${id}: one change at a time            median   p95 ms   cpu ms  pixels drawn`);
      for (const [name, on, off] of CASES) {
        on?.(); for (let i = 0; i < Math.min(12, reps); i++) { timed(1 / 60); await nap(0); }
        const ms = [], c = []; for (let i = 0; i < reps; i++) { ms.push(timed(1 / 60)); c.push(cpu); if (i % 6 === 5) await nap(0); }
        line(name.padEnd(42) + pick(ms, .5).toFixed(1).padStart(7) + pick(ms, .95).toFixed(1).padStart(9) + pick(c, .5).toFixed(1).padStart(9) + `${s.width}x${s.height}`.padStart(13)); off?.();
      }
    } catch (e) { line(`${id} failed: ${e.message}`); Object.keys(P).forEach(k => { P[k] = 0; }); Object.keys(S).forEach(k => { S[k] = 0; }); ctx.scene.visible = true; ctx.scene.overrideMaterial = null; twice = false; O.prepass = pre0; leaves(false); scale(1); }
  }
  if (hold > 0) {
    say.textContent = `Holding one view for ${hold} seconds to see if the machine slows as it warms.`; await go('boulevard');
    const t0 = performance.now(), all = []; let i = 0;
    while (performance.now() - t0 < hold * 1000) { if (i % 60 === 0) say.textContent = `Holding one view to see if the machine slows as it warms: ${Math.ceil(hold - (performance.now() - t0) / 1000)} s left.`; all.push([performance.now() - t0, timed(1 / 60)]); if (++i % 4 === 0) await nap(0); }
    const mins = Math.max(1, Math.round(hold / 60)); line(''); line('median ms in each minute: ' + Array.from({ length: mins }, (_, m) => { const g = all.filter(x => Math.min(mins - 1, Math.floor(x[0] / hold / 1000 * mins)) === m).map(x => x[1]); return g.length ? pick(g, .5).toFixed(1) : '-'; }).join('  '));
    const part = (a, b) => all.filter(x => x[0] >= a * hold * 1000 && x[0] < b * hold * 1000).map(x => x[1]), a = part(0, .2), b = part(.8, 1);
    line(''); if (a.length && b.length) line(`held ${hold} s: ${pick(a, .5).toFixed(1)} ms at first, ${pick(b, .5).toFixed(1)} ms at the end`);
  }
  line(`geometry held ${(ctx.chunks.bytes / 1e6).toFixed(0)} MB, GL error ${gl.getError()}`);
  line(ctx.problems.length ? 'problems: ' + ctx.problems.join(' | ') : 'no errors reported');
  say.textContent = 'Finished. Copy the results and paste them into the chat.'; copy.hidden = false; window.__bench = pre.value; ctx.paused = false; ctx.testing = false;
  const shut = document.createElement('button'); shut.textContent = 'Close'; shut.style.cssText = copy.style.cssText + ';margin-left:8px'; shut.onclick = () => { box.remove(); hide.forEach(e => { e.style.visibility = ''; }); }; box.append(shut);
}
