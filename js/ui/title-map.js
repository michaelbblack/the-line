// The map behind the title. It opens as the line the title stands on, from edge to edge of the window. Then the line draws in
// a little and the corner of Saudi Arabia it was to cross appears round it: the Gulf of Aqaba, the Red Sea coast and the border to
// the north, turned six degrees so that the line stays level. Line art only. The line fills as the city loads.
// The same file is the page's side and, where the browser can draw in a worker, the worker's: loading keeps the page too busy
// for a smooth movement.
import DATA from './title-map-data.js';

const HOLD = .9, MOVE = 4.2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * t * (t * (t * 6 - 15) + 10), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const [AX, AY, BX, BY] = DATA.route, LEN = Math.hypot(BX - AX, BY - AY), COS = (BX - AX) / LEN, SIN = (BY - AY) / LEN;

/** The view at t from 0 to 1 as [a, b, x, y]: px = a X + b Y + x, py = -b X + a Y + y. The line is level at height `base`. */
function view(t, w, base) {
  const to = w < 700 ? .66 : .52, at = w < 700 ? .2 : .165, k = w / LEN * Math.pow(to, t), x0 = w * at * (1 - Math.pow(to, t)) / (1 - to), a = k * COS, b = k * SIN;
  return [a, b, x0 - a * AX - b * AY, base + b * AX - a * AY];
}

function painter(canvas) {
  const g = canvas.getContext('2d'); let s = null, load = 0, shown = 0;
  const stroke = (lines, [a, b, x, y], alpha, width) => { if (alpha < .004) return; g.globalAlpha = alpha; g.lineWidth = width; g.beginPath(); for (const p of lines) for (let i = 0; i < p.length; i += 2) { const u = a * p[i] + b * p[i + 1] + x, v = -b * p[i] + a * p[i + 1] + y; i ? g.lineTo(u, v) : g.moveTo(u, v); } g.stroke(); };
  return {
    set(v) { s = v; canvas.width = Math.round(s.w * s.dpr); canvas.height = Math.round(s.h * s.dpr); },
    load(f) { load = f; },
    /** Draws the moment `sec`; true while there is more to come. */
    draw(sec, still) {
      if (!s) return true; const t = still ? 1 : ease(clamp((sec - HOLD) / MOVE, 0, 1)), V = view(t, s.w, s.base); shown += (load - shown) * (still ? 1 : .12); if (load - shown < .002) shown = load;
      g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); g.clearRect(0, 0, s.w, s.h); g.strokeStyle = '#f4f7f6'; g.lineJoin = 'round'; g.lineCap = 'round';
      stroke(DATA.coast, V, .36 * smooth(.05, .9, t), 1); stroke(DATA.land, V, .5 * smooth(.05, .9, t), 1.2);
      // the map keeps clear of the words
      g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .72; for (const b of s.clear) { g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(b.w / 2 + 46, b.h / 2 + 30); const c = g.createRadialGradient(0, 0, 0, 0, 0, 1.25); c.addColorStop(0, '#000'); c.addColorStop(.66, '#000'); c.addColorStop(1, '#0000'); g.fillStyle = c; g.fillRect(-1.25, -1.25, 2.5, 2.5); g.restore(); } g.globalCompositeOperation = 'source-over';
      const w = Math.max(2, s.w * 500 / 170100); g.lineCap = 'butt'; stroke([[AX, AY, BX, BY]], V, .32, w); if (shown > 0) stroke([[AX, AY, AX + (BX - AX) * shown, AY + (BY - AY) * shown]], V, 1, w);
      return t < 1 || shown !== load;
    },
  };
}

const inWorker = typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope;
function runner(p, still) {
  let t0 = 0, on = false; const tick = now => { t0 ||= now; on = p.draw((now - t0) / 1000, still); if (on) requestAnimationFrame(tick); };
  return () => { if (!on) { on = true; requestAnimationFrame(tick); } };
}
if (inWorker) { let p, go; self.onmessage = ({ data: d }) => { if (d.canvas) { p = painter(d.canvas); go = runner(p, d.still); } if (d.size) p.set(d.size); if (d.load !== undefined) p.load(d.load); go(); }; }

/** Starts the map in `canvas`. Returns { load(0..1), stop() }. names: the element with the place names, which appear as the movement ends; words: elements the map keeps clear of. */
export function titleMap(canvas, names, words, still) {
  let send, worker = null, done = false;
  const local = () => { const p = painter(canvas), go = runner(p, still); send = d => { if (d.size) p.set(d.size); if (d.load !== undefined) p.load(d.load); go(); }; };
  if (canvas.transferControlToOffscreen && window.Worker && window.OffscreenCanvas) try { worker = new Worker(new URL('./title-map.js', import.meta.url), { type: 'module' }); const c = canvas.transferControlToOffscreen(); worker.postMessage({ canvas: c, still }, [c]); send = d => worker.postMessage(d); } catch { worker?.terminate(); worker = null; }
  if (!send) try { local(); } catch { send = () => {}; }
  const size = () => { if (done) return; const w = innerWidth, h = innerHeight, base = h * (h <= 520 ? .44 : .54) + Math.max(2, w * 500 / 170100) / 2, clear = words.map(e => e.getBoundingClientRect()).filter(b => b.width).map(b => ({ x: b.x, y: b.y, w: b.width, h: b.height }));
    send({ size: { w, h, dpr: Math.min(2, devicePixelRatio || 1), base, clear } });
    const taken = [...clear, ...[...canvas.closest('#title').querySelectorAll('h1')].flatMap(e => { const r = document.createRange(); return [...e.childNodes].map(n => { r.selectNodeContents(n); const b = r.getBoundingClientRect(); return { x: b.x, y: b.y + b.height * .1, w: b.width, h: b.height * .8 }; }); })], [a, b, x, y] = view(1, w, base); for (const el of names.children) { const q = DATA.places[el.dataset.at], u = a * q[0] + b * q[1] + x, v = -b * q[0] + a * q[1] + y; el.style.left = u + 'px'; el.style.top = v + 'px'; const r = el.getBoundingClientRect(); el.style.visibility = r.left < 8 || r.right > w - 8 || r.top < 8 || r.bottom > h - 8 || taken.some(c => r.right > c.x - 8 && r.left < c.x + c.w + 8 && r.bottom > c.y - 6 && r.top < c.y + c.h + 6) ? 'hidden' : ''; } };
  size(); document.fonts?.ready.then(size); addEventListener('resize', size); names.style.animationDelay = still ? '0s' : HOLD + MOVE - 1 + 's'; names.classList.add('on');
  return { load: f => { if (!done) send({ load: f }); }, size, stop() { done = true; removeEventListener('resize', size); worker?.terminate(); } };
}
