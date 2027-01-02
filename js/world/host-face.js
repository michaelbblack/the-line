// What a face does while it talks: from a line of text to mouth shapes in time, and the names of the expressions.
// English is read by letters and pairs of letters, Arabic by letters, with a short vowel after a consonant that shows none.
// That is not phonetics, but lips close on m, b and p, teeth meet lips on f, and the pace is that of speech, which is what one sees.

/** Expressions by name: shares of the figure's morph targets, below .75, where he looks best. */
export const FACES = {
  plain: { smile: .08 }, warm: { smile: .60, squint: .15, browInnerUp: .1, browOuterUp: .08 }, polite: { smile: .34, browOuterUp: .12, squint: .08 }, dry: { smirk: .7, browOuterUp: .36, squint: .18 },
  grave: { browDown: .3, lipsClosed: .15 }, sorry: { browInnerUp: .45, smile: .12 }, ask: { browInnerUp: .2, browOuterUp: .42, smile: .28 }, think: { browDown: .18, squint: .2, smirk: .12 },
};
const EN = { th: [['TH', .6, 1]], sh: [['U', .45, .8], ['SS', .4, .4]], ch: [['SS', .5, .7], ['U', .3, .4]], oo: [['U', .65, 1.4]], ee: [['I', .6, 1.3]], ea: [['I', .55, 1.2]], ou: [['aa', .45, .8], ['U', .5, .8]], ow: [['O', .55, 1], ['U', .45, .6]], ai: [['E', .55, 1], ['I', .4, .5]], ay: [['E', .55, 1], ['I', .4, .5]], oa: [['O', .6, 1.2]], ph: [['FF', .6, .8]], ck: [['E', .15, .6]], gh: [['E', .12, .4]], qu: [['U', .5, .8]], wh: [['U', .5, .7]], ng: [['E', .15, .7]],
  a: [['aa', .55, 1.1]], e: [['E', .45, .9]], i: [['I', .45, .9]], o: [['O', .55, 1.1]], u: [['U', .42, .9]], y: [['I', .4, .8]], m: [['PP', .7, .8]], b: [['PP', .7, .7]], p: [['PP', .7, .7]], f: [['FF', .6, .8]], v: [['FF', .55, .8]], s: [['SS', .5, .8]], z: [['SS', .5, .8]], c: [['SS', .3, .7]], x: [['SS', .45, .9]], j: [['SS', .45, .7]], w: [['U', .55, .7]], r: [['O', .28, .7]], t: [['SS', .3, .6]], d: [['TH', .25, .6]], n: [['TH', .25, .7]], l: [['TH', .35, .7]], h: [['aa', .18, .5]], k: [['E', .18, .6]], g: [['E', .2, .6]], q: [['U', .3, .6]] };
const AR = {}; for (const [l, v] of [['اآأىع', [['aa', .55, 1.5]]], ['إ', [['I', .45, 1.1]]], ['وؤ', [['U', .55, 1.3]]], ['يئ', [['I', .52, 1.3]]], ['بم', [['PP', .7, .9]]], ['ف', [['FF', .6, .9]]], ['ثذظ', [['TH', .55, .9]]], ['سزص', [['SS', .5, .9]]], ['شج', [['SS', .4, .7], ['U', .3, .5]]], ['تدطضن', [['TH', .25, .8]]], ['ل', [['TH', .35, .8]]], ['ر', [['O', .25, .8]]], ['كقغخ', [['E', .2, .8]]], ['هحة', [['aa', .25, .8]]], ['ء', [['aa', .12, .5]]]]) for (const c of l) AR[c] = v;
const LONG = new Set('اآأإىويؤئةع '), OPEN = { aa: .22, O: .1, E: .08, I: .03, U: .02 };
const REST = { ',': .2, '،': .2, ';': .3, '؛': .3, ':': .28, '.': .42, '?': .42, '؟': .42, '!': .4 };

/** -> { keys: [[t, shape | null, weight]], at: Float32Array (second at which each character is reached), length } */
export function mouthTrack(text, lang) {
  const keys = [], at = new Float32Array(text.length + 1), s = text.toLowerCase(), unit = lang === 'ar' ? .07 : .068; let t = .12;
  const say = list => { for (const [shape, w, d] of list) { keys.push([t, shape, w]); t += d * unit; } };
  for (let i = 0; i < s.length; i++) {
    at[i] = t; const c = s[i], two = EN[c + s[i + 1]]; if (REST[c]) { keys.push([t, null, 0]); t += i === s.length - 1 ? .12 : REST[c]; continue; } if (c === ' ') { t += unit * .35; continue; }
    if (lang === 'ar') { const q = AR[c]; if (!q) continue; say(q); if (!LONG.has(c) && !LONG.has(s[i + 1] ?? ' ')) say([[i % 3 ? 'E' : 'aa', .32, .7]]); continue; }
    if (two && !/^[aeiou]$/.test(c) || two && s[i + 1] !== ' ') { say(two); at[++i] = t; continue; }
    if (c === 'e' && !/[a-z]/.test(s[i + 1] || ' ') && /[a-z][a-z]/.test(s.slice(Math.max(0, i - 2), i))) continue;      // silent at the end of a word
    if (c === s[i + 1] && !/[aeiou]/.test(c)) continue; if (EN[c]) say(EN[c]);
  }
  at[s.length] = t; keys.push([t, null, 0]); return { keys, at, length: t + .15 };
}
/** Weights of the mouth shapes at second t, into `out` (by name of morph target). Shapes run into one another, as lips do. */
export function mouthAt(track, t, out) {
  const k = track.keys; let n = track.n || 0; if (k[n] && k[n][0] > t) n = 0; while (n + 1 < k.length && k[n + 1][0] <= t) n++; track.n = n;
  const [t0, shape, w] = k[n] || [0, null, 0]; if (t < t0 || !shape) return; const t1 = k[n + 1] ? k[n + 1][0] : t0 + .1, u = Math.min(1, (t - t0) / Math.max(.02, t1 - t0)), lead = k[n + 1]?.[1];
  const a = u < .55 ? 1 : 1 - (u - .55) / .9; out['viseme_' + shape] = w * a; if (OPEN[shape]) out.jawOpen = OPEN[shape] * w * a; if (lead && u > .55) out['viseme_' + lead] = Math.max(out['viseme_' + lead] || 0, k[n + 1][2] * (u - .55) / .9);
}
/** Seconds to characters: how much of the text has been said. */
export function saidBy(track, t) { const a = track.at; let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= t) lo = m; else hi = m - 1; } return lo; }
