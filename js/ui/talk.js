// The conversation panel at the foot of the screen: who speaks, his words in Arabic and English as he says them, and what
// one can answer. Drawn straight on the view like the trip readout. It decides nothing: whoever opens it is told what was picked.
import { h } from './dom.js';

/** host: { opened(), closed(), usingPad() } */
export function createTalk(ctx, parent, host) {
  const nameEn = h('b'), role = h('span'), nameAr = h('b', { lang: 'ar', dir: 'rtl' }), ar = h('p', { class: 'ar', lang: 'ar', dir: 'rtl' }), en = h('p', { class: 'en' }), list = h('ul'), live = h('p', { class: 'aloud', role: 'status' });
  const box = h('input', { type: 'checkbox', onchange: () => { now?.onVoice?.(box.checked); box.blur(); } }), voice = h('label', { class: 'voice' }, box, 'Voice ', h('kbd', {}, 'V')), leave = h('button', { type: 'button', class: 'leave', onclick: () => now?.onLeave() }, 'Leave ', h('kbd', {}, 'Esc'));
  const el = h('section', { id: 'talk', hidden: true, 'aria-label': 'Conversation' }, h('header', {}, nameEn, role, nameAr), h('div', { class: 'words', onclick: () => now?.onHurry?.() }, ar, en), list, h('footer', {}, voice, leave), live); parent.prepend(el);
  let now = null, answers = [], at = 0, open = false, fade = 0, words = [[], []], lastPad = null, gone = null;
  const wrap = (p, text) => { const out = []; let n = 0; p.replaceChildren(...text.split(/(?<= )/).map(w => { const s = h('span', {}, w); n += w.length; out.push([s, n]); return s; })); return out; };
  const mark = () => answers.forEach((a, i) => a.row.classList.toggle('at', i === at));
  const pads = () => { const on = host.usingPad(); if (on !== lastPad) { lastPad = on; leave.lastChild.textContent = on ? 'B' : 'Esc'; voice.lastChild.textContent = on ? 'X' : 'V'; } };
  function head(who) { nameEn.textContent = who.name.en; role.textContent = who.role.en; nameAr.textContent = who.name.ar; }
  /** Whoever has a word in passing on show is told that it is gone. */
  const taken = () => { const f = gone; gone = null; f?.(); };
  const api = {
    /** spec: { who: { name, role }, voice: null | boolean, onPick(i), onHurry(), onLeave(), onVoice(on) } */
    start(spec) { taken(); now = spec; open = true; fade = 0; head(spec.who); api.voice(spec.voice); ar.textContent = en.textContent = ''; words = [[], []]; api.answers([]); el.classList.remove('hail', 'go'); el.hidden = false; lastPad = null; pads(); host.opened(); },
    voice(v) { voice.hidden = v == null; box.checked = !!v; },
    /** A new line. `said(a, b)` then shows it, each text up to a share 0..1 of its length. */
    line({ ar: a, en: b }, next = []) { words = [wrap(ar, a), wrap(en, b)]; live.textContent = a + ' ' + b; api.answers(next, true); },
    said(a, b) { [a, b].forEach((k, i) => { const w = words[i], n = w.length ? w[w.length - 1][1] * k : 0; w.forEach(([s, end], j) => s.classList.toggle('on', k >= 1 || (j ? w[j - 1][1] : 0) < n)); }); },
    /** rows: [{ en, ar }]. waiting: they take their room already, but are not to be seen or picked until ready() */
    answers(rows, waiting = false) { at = 0; answers = rows.map((q, i) => { const b = h('button', { type: 'button', tabindex: 0, onclick: () => { b.blur(); if (!el.classList.contains('wait')) now?.onPick(i); }, onpointerenter: () => { at = i; mark(); }, onfocus: () => { at = i; mark(); } }, h('kbd', {}, i + 1), h('span', {}, q.en), h('span', { lang: 'ar', dir: 'rtl' }, q.ar)); return { row: b }; }); list.replaceChildren(...answers.map(a => h('li', {}, a.row))); el.classList.toggle('wait', waiting); mark(); },
    ready() { el.classList.remove('wait'); },
    /** One remark without a conversation: shown whole, gone after some seconds. `over` is called if something else takes it away before. */
    hail(who, { ar: a, en: b }, secs = 4.5, over = null) { if (open) return; taken(); gone = over; head(who); api.voice(null); ar.textContent = a; en.textContent = b; live.textContent = a + ' ' + b; list.replaceChildren(); answers = []; el.classList.add('hail'); el.classList.remove('go', 'wait'); el.hidden = false; fade = secs; },
    close() { if (!open) return; open = false; now = null; el.hidden = true; el.classList.remove('wait'); live.textContent = ''; host.closed(); },
    /** Takes a remark away, if it is still the one that was shown with this `over`. */
    unhail(over) { if (!open && over && gone === over) { gone = null; el.hidden = true; fade = 0; } },
    /** Keys while it is open; true if the key was used. */
    key(c, e) {
      if (!open) return false; const n = /^(?:Digit|Numpad)([1-9])$/.exec(c), wait = el.classList.contains('wait');
      if (c === 'Escape') { now.onLeave(); return true; }
      if (c === 'KeyV') { if (!voice.hidden) box.click(); return true; }
      if (c === 'Enter') { const t = e?.target; if (t === box) { box.click(); return true; } if (t && el.contains(t) && !list.contains(t)) return false; }      // the browser presses the button that has the focus
      if (n || c === 'Enter' || c === 'KeyE') { if (wait || !answers.length) { now.onHurry?.(); return true; } const i = n ? n[1] - 1 : at; if (answers[i]) now.onPick(i); return true; }
      const d = { ArrowDown: 1, ArrowUp: -1 }[c]; if (d) { if (answers.length && !wait) { at = (at + d + answers.length) % answers.length; mark(); } return true; } return false;
    },
    hush() { if (open) now.onLeave(true); else if (!el.hidden) { el.hidden = true; fade = 0; taken(); } },
    update(dt) { if (open) pads(); else if (fade > 0 && (fade -= dt) < .6) { el.classList.add('go'); if (fade <= 0) { el.hidden = true; gone = null; } } },
    get open() { return open; }, el,
  };
  return api;
}
