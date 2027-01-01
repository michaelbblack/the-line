// The named shops in Arabic: a strip (4:1) for each, in the colours of its sign, set under the picture wherever that hangs.
import { BRANDS } from './brand-plan.js';

/** name, what it is; in the order of BRANDS. */
export const ARABIC = [
  ['أرض مستوية', 'قهوة مختصة وعربية'], ['خبز وفتات', 'مخبز'], ['صيدلية شفاء', 'دواء وعطارة'], ['الحد المستقيم', 'حلاقة رجالية'],
  ['ورشة الانسياب', 'إصلاح السكوترات والدراجات'], ['غرزة سدو', 'خياطة وتعديل'], ['آفاق صغيرة', 'حضانة أطفال'], ['القراءة الطويلة', 'كتب قديمة وجديدة'],
  ['مائدة تبوك', 'مأكولات محلية'], ['تمرة', 'تمور وعصائر'], ['صنّاع الوحدات', 'تصنيع وطباعة ثلاثية الأبعاد'], ['ظلّة وكرمة', 'زهور ونباتات'],
  ['من الملح إلى الرشفة', 'تعبئة ماء وشاي'], ['خط المرآة', 'نظارات وفحص نظر'], ['آخر ٥٠٠', 'طرود وطائرات مسيّرة'],
];
const FONT = '"Geeza Pro","Segoe UI","Noto Kufi Arabic","Noto Sans Arabic","DejaVu Sans",Tahoma,Arial,sans-serif', css = h => '#' + h.toString(16).padStart(6, '0');
/** Draws strip n, 512 x 128, at the origin of g. */
export function drawArabic(g, n) {
  const [name, what] = ARABIC[n], [, , bg, ink] = BRANDS[n], say = (s, y, size, max, w) => { const f = k => { g.font = `${w} ${k}px ${FONT}`; }; f(size); const m = g.measureText(s).width; if (m > max) f(size * max / m); g.fillText(s, 256, y); };
  g.fillStyle = css(bg); g.fillRect(0, 0, 512, 128); g.fillStyle = css(ink); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; say(name, 48, 62, 470, 800); say(what, 102, 27, 440, 600);
}
export function arabicSheet() { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); ARABIC.forEach((_, n) => { g.save(); g.translate(n % 2 * 512, (n >> 1) * 128); drawArabic(g, n); g.restore(); }); return c; }
/** Where strip n stands on that sheet. */
export const arabicBox = n => [(n % 2 + .004) / 2, 1 - ((n >> 1) + .985) / 8, (n % 2 + .996) / 2, 1 - ((n >> 1) + .015) / 8];
