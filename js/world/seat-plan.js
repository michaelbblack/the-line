// The Seat (bays 566 to 581): where the city is governed. Who sits where, and the front each house shows. Pure data, no three.js.
// How it follows the Kingdom: a governor's house, shut and guarded, without a name on it, and next door the
// office and open majlis where anyone may bring a petition, answering to the emirate and the Interior Ministry; beside it
// the Friday mosque and the courts round one square, as at Qasr al-Hukm in Riyadh; a municipality on a track of its own; a council
// of officials and ten residents; branches of the ministries. What is different here: an authority of the economic zone with one
// counter for licences, customs and tax; an operations centre for a city that is one line; water, power and food kept in reserve,
// and borders, ports and rescue run from here, since the next city is far away. All names describe an office; no real seal is shown.
import { THEMES } from '../layout.js';
export const SEAT = THEMES.find(t => t.id === 'seat'), LEVEL = 2, SQUARE = 573;     // the square lies between this bay and the next
export const inSeat = i => i >= SEAT.from && i <= SEAT.to;

// room designs in street-rooms.js (OFFICE): 0 desks 1 by appointment 2 open floor 3 service hall 4 majlis 5 chamber 6 operations 7 prayer hall 8 court
// a house: [English, Arabic, colour, trim, H, { rows: [[foot, head, openings in a wing, share open, form]], crown, foot, rake }, rooms of the two wings, look]
// forms: f flat a round arch p pointed t triangle v leaning s slit-and-head   crown: teeth slab horns fins step plain   foot: what stands before the ground floor
const SAND = 0xcdb592, LIME = 0xe2d8c4, EARTH = 0xb48a62, GREY = 0xa8a8a2, WHITE = 0xe9e6dd, SLATE = 0x6c7374, ROSE = 0xc39a84, OCHRE = 0xc9a468, BRONZE = 0x6a4a2c, GREEN = 0x2f5a48, BRASS = 0xa8823c;
const H = (en, ar, hex, trim, top, rows, crown, foot, rooms, look = 0) => ({ en, ar, hex, trim, top, rows, crown, foot, rooms, look });
/** [north, south] for each bay from the west. Without a name and rooms a house is closed: see `gate` in seat.js. */
export const HOUSES = [
  [H('Zone Authority: Licences', 'هيئة المنطقة: التراخيص', WHITE, BRONZE, 40, [[17, 36, 14, .62, 'v']], 'slab', 'blades', [3, 0], 2), H('Customs & Tax', 'الجمارك والضرائب', GREY, SLATE, 38, [[16, 21, 9, .7, 'f'], [23, 28, 9, .7, 'f'], [30, 35, 9, .7, 'f']], 'plain', 'piers', [3, 2], 2)],
  [H('Economic Zone Authority', 'هيئة المنطقة الاقتصادية', LIME, BRASS, 45, [[16.5, 41, 8, .6, 'a']], 'fins', 'round', [2, 1], 0), H('Commercial Court', 'المحكمة التجارية', SAND, BRONZE, 41, [[17, 37, 11, .5, 'p']], 'step', 'piers', [8, 0], 1)],
  [H('Civil Status & Passports', 'الأحوال المدنية والجوازات', SAND, GREEN, 37, [[16, 24, 12, .55, 'a'], [26, 33, 24, .5, 'a']], 'slab', 'piers', [3, 3], 0), H('Land & Address Registry', 'السجل العقاري والعنوان', EARTH, BRONZE, 39, [[17, 20, 16, .5, 't'], [22, 25, 16, .5, 't'], [27, 30, 16, .5, 't'], [32, 35, 16, .5, 't']], 'plain', 'none', [0, 0], 1)],
  [H('Municipality of The Line', 'أمانة ذا لاين', WHITE, GREEN, 44, [[16, 27, 7, .74, 'a'], [29.5, 40, 7, .74, 'a']], 'slab', 'round', [3, 1], 0), H('Line Operations Centre', 'مركز عمليات ذا لاين', SLATE, BRASS, 40, [[16.5, 36.5, 28, .5, 'f']], 'fins', 'blades', [6, 2], 2)],
  [H('Planning & Building', 'التخطيط والبناء', GREY, BRONZE, 36, [[16, 32, 10, .68, 's']], 'plain', 'piers', [0, 2], 3), H('Water, Power & Food Reserve', 'احتياطي الماء والطاقة والغذاء', OCHRE, SLATE, 42, [[18, 21, 6, .8, 'f'], [23, 26, 6, .8, 'f'], [28, 31, 6, .8, 'f'], [33, 36, 6, .8, 'f']], 'step', 'none', [6, 0], 3)],
  [H('Council of The Line', 'مجلس ذا لاين', LIME, GREEN, 46, [[16, 42, 5, .78, 'p']], 'horns', 'round', [5, 1], 0), H('Desert & Coast', 'الصحراء والساحل', EARTH, GREEN, 38, [[16.5, 34, 13, .55, 'a']], 'teeth', 'piers', [0, 1], 3)],
  [H('Secretariat', 'الأمانة العامة', SAND, BRONZE, 41, [[16, 22, 10, .5, 'p'], [24, 37, 20, .46, 'p']], 'plain', 'piers', [1, 0], 1), H('Public Prosecution', 'النيابة العامة', GREY, BRONZE, 43, [[16, 39, 16, .46, 'f']], 'slab', 'blades', [0, 1], 2)],
  [H('', '', EARTH, BRONZE, 46, [[18, 19.6, 22, .36, 't'], [23, 24.6, 22, .36, 't'], [28, 38, 6, .3, 's']], 'teeth', 'none', null, 1), H('Grand Mosque', 'الجامع الكبير', LIME, BRASS, 42, [[16, 38, 9, .66, 'p']], 'teeth', 'round', [7, 7], 0)],
  [H('Petitions Office', 'مكتب المراجعين', EARTH, BRONZE, 42, [[18, 19.6, 22, .36, 't'], [23, 34, 9, .3, 's']], 'horns', 'none', [3, 4], 1), H('House of Justice', 'دار العدل', WHITE, BRASS, 46, [[16, 42, 18, .5, 's']], 'slab', 'round', [8, 8], 1)],
  [H('Health', 'الصحة', WHITE, GREEN, 37, [[16, 33, 20, .6, 'v']], 'plain', 'blades', [3, 0], 2), H('Labour & Housing', 'العمل والإسكان', ROSE, BRONZE, 40, [[16, 22, 8, .7, 'a'], [24, 29, 16, .6, 'f'], [31, 36, 8, .7, 'a']], 'step', 'piers', [3, 8], 3)],
  [H('Education', 'التعليم', OCHRE, GREEN, 39, [[16, 20, 14, .6, 'a'], [22, 26, 14, .6, 'a'], [28, 35, 7, .7, 'a']], 'horns', 'round', [0, 1], 3), H('Residents & Work Permits', 'المقيمون وتصاريح العمل', SAND, SLATE, 38, [[17, 34, 7, .7, 'v']], 'slab', 'piers', [3, 0], 2)],
  [H('Public Safety', 'السلامة العامة', SLATE, BRASS, 41, [[16.5, 25, 12, .6, 's'], [27, 37, 12, .6, 's']], 'plain', 'blades', [6, 3], 2), H('Civil Defence & Rescue', 'الدفاع المدني والإنقاذ', ROSE, SLATE, 39, [[16, 35, 6, .8, 'f']], 'fins', 'piers', [6, 0], 3)],
  [H('Borders, Ports & Airspace', 'الحدود والموانئ والأجواء', GREY, GREEN, 43, [[17, 39, 24, .5, 'v']], 'horns', 'blades', [6, 1], 2), H('Ambulance & Blood Bank', 'الإسعاف وبنك الدم', LIME, ROSE, 36, [[16, 32, 11, .6, 'a']], 'plain', 'round', [3, 2], 3)],
  [H('Ministry Branches', 'فروع الوزارات', SAND, BRONZE, 42, [[16, 21, 12, .6, 'f'], [22.5, 27.5, 12, .6, 'f'], [29, 38, 12, .6, 'p']], 'slab', 'piers', [0, 0], 1), H('Audit & Treasury', 'المراجعة والخزانة', GREY, BRASS, 40, [[17, 36, 9, .34, 'f']], 'step', 'none', [1, 2], 0)],
  [H('Guest House', 'دار الضيافة', ROSE, BRASS, 41, [[16, 37, 7, .62, 'p']], 'teeth', 'round', [4, 1], 1), H('Liaison: Tabuk & Riyadh', 'الارتباط: تبوك والرياض', LIME, BRONZE, 38, [[16, 24, 15, .56, 'a'], [26, 34, 15, .56, 'p']], 'plain', 'piers', [1, 1], 0)],
  [H('Archive of The Line', 'أرشيف ذا لاين', EARTH, SLATE, 38, [[17, 34, 30, .3, 'f']], 'step', 'none', [0, 1], 1), H('Public Gazette', 'الجريدة الرسمية', WHITE, SLATE, 36, [[16, 32, 13, .7, 'f']], 'fins', 'blades', [0, 2], 2)],
];
/** The house of design v on one side, with its number among the signs. */
/** True in front of the closed house: nothing for the public stands at its doors, and nothing grows on them. */
export const shutAt = (v, side, level) => { if (level !== LEVEL) return false; const h = houseOf(v, side); return !!h && !h.rooms; };
export const houseOf = (v, side) => { const k = v - SEAT.first; return k < 0 || k >= SEAT.count ? null : { ...HOUSES[k][side < 0 ? 0 : 1], n: k * 2 + (side < 0 ? 0 : 1), k }; };
