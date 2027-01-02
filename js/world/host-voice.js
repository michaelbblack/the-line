// Speech by the browser itself, if the visitor switches it on and the machine has a voice of its own for the language.
// Voices that send the text to a service are never used. Nothing here is needed: without it the words and the mouth go on alone.
const S = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
const local = lang => { let l = []; try { l = S?.getVoices() || []; } catch {} return l.filter(v => v.localService === true && v.lang.toLowerCase().replace('_', '-').startsWith(lang)); };
const MAN = /\b(male|man|daniel|alex|fred|arthur|oliver|george|david|mark|james|ryan|guy|maged|majed|naayf|hamed|tarik|rishi|aaron)\b/i, WOMAN = /\b(female|woman|samantha|karen|moira|tessa|fiona|kate|serena|martha|hazel|susan|sonia|libby|zira|jenny|aria|victoria|ava|allison|laila|zariyah|hoda|salma|mariam)\b/i;
const isMan = v => MAN.test(v.name) && !WOMAN.test(v.name), isWoman = v => WOMAN.test(v.name) && !isMan(v);
const LIKE = { en: 'en-GB', ar: 'ar-SA' };
/** sex: 'man' or 'woman'; the accent matters less than that, and any voice is better than none. */
const pick = (lang, sex = 'man') => { const l = local(lang), fit = sex === 'woman' ? isWoman : isMan; return l.find(v => fit(v) && v.lang.startsWith(LIKE[lang])) || l.find(fit) || l[0] || null; };
/** Is there any voice on this machine, for one language or for either? The list may come late. */
export const canSpeak = lang => lang ? !!pick(lang) : !!(pick('en') || pick('ar'));
try { S?.getVoices(); } catch {}

/** o: { lang, sex, volume, rate, pitch, start(), word(charIndex), end() } -> { stop() } or null if this cannot be said. end comes after a failure too. */
export function speak(text, o) {
  const v = pick(o.lang, o.sex); if (!v || o.volume <= .01) return null; let over = false; const end = () => { if (!over) { over = true; o.end(); } };
  try {
    S.cancel(); const u = new SpeechSynthesisUtterance(text); Object.assign(u, { voice: v, lang: v.lang, volume: o.volume, rate: o.rate || 1, pitch: o.pitch || 1 });
    u.onstart = () => { if (!over) o.start(); }; u.onboundary = e => { if (!over && e.name !== 'sentence') o.word(e.charIndex); }; u.onend = u.onerror = end; S.speak(u);
    return { stop() { over = true; try { S.cancel(); } catch {} }, hold: u };
  } catch { return null; }
}
