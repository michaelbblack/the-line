// Fifty invented businesses and the pictures they hang out (assets/brands/names.webp, eight to a row, in this order), with the ordinary
// shop signs they suit. A name only takes a front whose room is of its own trade. Where that room can be entered it also brings its own
// layout and colours; elsewhere it colours the painted room. Those without a sign have no room of their trade yet, and hang nowhere.
// The last ten are finance firms: they bring their trade
// with them, and `size` is the width of front that suits it, from an exchange counter to a trading floor, `per` how many
// of them a stretch of 140 m has on average. Pure data, no three.js. The signs, in the order of the sheet in buildings-material.js: 0 bakery 2 coffee 3 clinic 4 school 6 workshop
// 7 flowers 8 grocer 9 books 10 tailor 12 pharmacy 13 kitchen.

/** id, name, sign, { bg, ink, two: the front; over: cloth ('stripes') or a slab over the window; lit: how strongly the picture shines;
 *  wall: the painted room; design and look (floor, walls, back wall, lamp, more, wood, accent): the room one can enter }. */
export const NAMES = [
  ['two-egg-tillys', "Two Egg Tilly's", 13, { bg: 0x0b1035, ink: 0x49e0e6, two: 0xff3f62, over: 'slab', lit: .9, wall: 0x6f9fa8 }],
  ['hollerin-hals', "Hollerin' Hal's", 13, { bg: 0xf2b52b, ink: 0xc4201c, two: 0x17130f, over: 'stripes', wall: 0xe3b04a }],
  ['tall-dales', "Tall Dale's", 13, { bg: 0xcfa873, ink: 0x5e171b, two: 0x3a1210, over: 'slab', wall: 0x8a5a3c }],
  ['miss-pearlines', "Miss Pearline's", 13, { bg: 0xf1e4cb, ink: 0xb54a34, two: 0xd99a3a, over: 'stripes', wall: 0xdcc8a0 }],
  ['drizzle-and-fir', 'Drizzle & Fir', 2, { bg: 0x1f3d33, ink: 0xe6dfcd, two: 0x17171a, over: 'slab', design: 1, look: [0x6a5a48, 0xcfc8b4, 0x1f3d33, 0xffe0b4, { ceil: 0x2a2c2a, rough: .5 }, 0x6a4a30, 0x28503f] }],
  ['swirly-verns', "Swirly Vern's", 13, { bg: 0xfdf0d8, ink: 0xef7f9c, two: 0x8fd4bd, over: 'stripes', wall: 0xf0b8c4 }],
  ['bushel-hollow', 'Bushel Hollow', 8, { bg: 0xb0232b, ink: 0xf3e6c8, two: 0x1f5a36, over: 'stripes', design: 0, look: [0xa87c50, 0xe4d8b8, 0x9a3a34, 0xffecd0, { floor2: 0x98704a }, 0xb07a45, 0x2b6a3e] }],
  ['halvorsens', "Halvorsen's", 12, { bg: 0xf3ecd9, ink: 0x1b2f58, two: 0xb8863a, over: 'stripes', design: 1, look: [0xe6dfcc, 0xe9e0c8, 0x2b416a, 0xffe6c0, { floor2: 0x2a3a5c, rough: .22 }, 0x6a4028, 0x1f3560] }],
  ['side-part-society', 'The Side Part Society', -1], ['iron-homeroom', 'Iron Homeroom', -1], ['curb-goblin', 'Curb Goblin', -1],
  ['pemberton-quay', 'Pemberton Quay', 10, { bg: 0xf3ecd9, ink: 0x1b2f58, two: 0x1b2f58, over: 'slab', wall: 0x33486e }],
  ['caliche-boot', 'Caliche Boot Co.', 10, { bg: 0x2a170e, ink: 0xc98f54, two: 0x8a5a30, over: 'slab', wall: 0x7a4e30 }],
  ['soggy-retriever', 'The Soggy Retriever', -1],
  ['foxglove-and-folio', 'Foxglove & Folio', 9, { bg: 0xf0e4c6, ink: 0x5a2148, two: 0x5f7a46, over: 'stripes', design: 2, look: [0x7a5538, 0xe6d8ba, 0x5f6a48, 0xffdcae, { rough: .5 }, 0x6a4028, 0x6a2a54] }],
  ['garagebyte', 'garagebyte', 6, { bg: 0xffffff, ink: 0x5a3df0, two: 0x2fd6a0, over: 'slab', wall: 0xb9b2e6 }],
  ['fold-rush', 'Fold Rush', -1],
  ['tenpenny-and-sons', 'Tenpenny & Sons', 6, { bg: 0xc79a62, ink: 0x15120e, two: 0xb22a20, over: 'slab', wall: 0xa87c4c }],
  ['far-out-fronds', 'Far Out Fronds', 7, { bg: 0x1f6a3a, ink: 0xffd23a, two: 0xe0207c, over: 'stripes', wall: 0xe07a2a }],
  ['blipworth', 'Blipworth', -1],
  ['rannat-al-nijr', 'Rannat Al-Nijr', 2, { bg: 0x2a180c, ink: 0xd9a85a, two: 0xb07a34, over: 'slab', design: 2, look: [0x5a3c26, 0xb08a5e, 0x3a2212, 0xffcf96, { ceil: 0x2c1c12, rough: .5 }, 0x4a2c18, 0x8a3a22] }],
  ['hufrat-abu-nayef', 'Hufrat Abu Nayef', 13, { bg: 0xb81f1c, ink: 0xf3c13a, two: 0x1c6a40, over: 'stripes', wall: 0xb8503a }],
  ['daftar-al-hara', 'Daftar Al-Hara', 8, { bg: 0xf8f5ea, ink: 0x2743a6, two: 0xd33a34, over: 'stripes', design: 1, look: [0xcfc8b8, 0xf0ecdd, 0xe6e6e0, 0xfff4e0, { floor2: 0xb8bcc8 }, 0xb98a5a, 0x2743a6] }],
  ['al-mirzam', 'Al-Mirzam', 10, { bg: 0x143a7c, ink: 0xffffff, two: 0xd9c04a, over: 'slab', wall: 0x2a4f8c }],
  ['attarat-umm-sulaiman', 'Attarat Umm Sulaiman', 8, { bg: 0xf0e2bd, ink: 0xa8342a, two: 0x2f7a72, over: 'stripes', design: 2, look: [0x9a6a48, 0xe3d0a4, 0x3f7a70, 0xffdcae, { rough: .6 }, 0x6a4028, 0xa8342a] }],
  ['sukkar-ziyada', 'Sukkar Ziyada', 0, { bg: 0xf97fb4, ink: 0x5a1c4c, two: 0xa8cf6a, over: 'stripes', design: 1, look: [0xf3d3dc, 0xf3b4cc, 0xf58ab8, 0xfff0e8, { floor2: 0xfff4f0 }, 0xf6ead6, 0x5a1c4c] }],
  ['naiman', "Na'iman", -1],
  ['ma-tshouf-shar', 'Ma Tshouf Shar', 12, { bg: 0xffffff, ink: 0x0f7f7c, two: 0x141416, over: 'slab', design: 0, look: [0xd6dcdc, 0xf2f5f4, 0x0f7f7c, 0xf8fbff, { rough: .2 }, 0xf0f2f0, 0x0f7f7c] }],
  ['shidd-hailak', 'Shidd Hailak', -1],
  ['hosh-al-bizran', 'Hosh Al-Bizran', 4, { bg: 0xfae39a, ink: 0x3a94d0, two: 0xe2502e, over: 'stripes' }],
  ['bissa-wa-akhawatuha', 'Bissa wa Akhawatuha', -1],
  ['al-dawwasa', 'Al-Dawwasa', 6, { bg: 0xc0925e, ink: 0x1b2a40, two: 0x1b2a40, over: 'slab', wall: 0x6f7f8c }],
  ['akhir-game', 'Akhir Game', -1],
  ['irg-akhdar', 'Irg Akhdar', 7, { bg: 0xf8f5e6, ink: 0x2444a8, two: 0x25c474, over: 'stripes', wall: 0xbfd8b0 }],
  ['ghutra-baida', 'Ghutra Baida', -1],
  ['ala-aini', 'Ala Aini', 3, { bg: 0xf2edda, ink: 0x1c50a8, two: 0xdb3420, over: 'slab', wall: 0xe4d8b4 }],
  ['shabbat-al-daw', 'Shabbat Al-Daw', -1],
  ['asriya', 'Asriya', 13, { bg: 0x4a176a, ink: 0xffbf2a, two: 0xd8206a, over: 'stripes', wall: 0xe89a3a }],
  ['foul-badri', 'Foul Badri', 13, { bg: 0xf4ecd8, ink: 0x3a2014, two: 0x1f8084, over: 'stripes', wall: 0x3f9094 }],
  ['khidab-noura', 'Khidab Noura', -1],
  ['lanthorn-stewards', 'Lanthorn Stewards', -2, { trade: 'office', size: [9.5, 16], per: 0.25, bg: 0xece1c6, ink: 0x1d4030, two: 0x8a6a34, over: 'slab', lit: .35, design: 1, look: [0x5a4230, 0xd8ccb0, 0x1d4030, 0xffdcae, { rough: .4 }, 0x4a2e1c, 0x1d4030] }],
  ['threshwell-mutual', 'Threshwell Mutual', -2, { trade: 'office', size: [7, 12], per: 0.6, bg: 0xf4efe2, ink: 0x22334a, two: 0xb98a36, over: 'slab', lit: .4, design: 0, look: [0xb49874, 0xece4d0, 0xb98a46, 0xfff0d8, {}, 0xb98a5a, 0x22334a] }],
  ['tallyglass', 'Tallyglass', -2, { trade: 'bank', size: [6, 10.5], per: 0.6, bg: 0xe8ecef, ink: 0x14224a, two: 0x62a89c, over: 'slab', lit: .5, design: 2, look: [0xb8bec2, 0xe6ebee, 0x14224a, 0xf6faff, { rough: .25 }, 0xd8dcde, 0x62a89c] }],
  ['okonski-and-bell', 'Okonski & Bell', -2, { trade: 'office', size: [6, 10], per: 0.5, bg: 0xf5eedc, ink: 0x1f3550, two: 0xb4453a, over: 'slab', lit: .4, design: 0, look: [0x8a6a4c, 0xe8deC6, 0x1f3550, 0xffe8c8, {}, 0x6a4028, 0xb4453a] }],
  ['amberyear', 'Amberyear', -2, { trade: 'office', size: [6.5, 11], per: 0.5, bg: 0xefe6d2, ink: 0x3e2a1e, two: 0xbe8a34, over: 'slab', lit: .4, design: 0, look: [0xa87c50, 0xeaddc2, 0x8a6a40, 0xffe0b4, {}, 0x9a6c44, 0xbe8a34] }],
  ['firnline-re', 'Firnline Re', -2, { trade: 'office', size: [12.2, 18], per: 0.17, bg: 0xffffff, ink: 0x2c303a, two: 0x7f9ab2, over: 'slab', lit: .5, design: 2, look: [0x8a949c, 0xe8edf0, 0x38424e, 0xf4f9ff, { rough: .25 }, 0xc8ced2, 0x7f9ab2] }],
  ['quayset-clearing', 'Quayset Clearing', -2, { trade: 'office', size: [12.2, 18], per: 0.17, bg: 0xdcdcd9, ink: 0x14474a, two: 0x14474a, over: 'slab', lit: .4, design: 2, look: [0x6a706e, 0xd6d8d4, 0x14474a, 0xf8faf4, { floor2: 0x747a78, rough: .3 }, 0x9aa09c, 0x2f6a6a] }],
  ['shizumori-counsel', 'Shizumori Counsel', -2, { trade: 'office', size: [8, 13], per: 0.25, bg: 0xf2ede0, ink: 0x2a2624, two: 0xa8452c, over: 'slab', lit: .3, design: 1, look: [0xc0a884, 0xe6dfcc, 0x6a5a4a, 0xffe6c0, {}, 0xa87c50, 0xa8452c] }],
  ['pelekea', 'Pelekea', -2, { trade: 'bank', size: [5, 7.6], per: 2, bg: 0xeadcc2, ink: 0x242c5c, two: 0xb0543a, over: 'slab', lit: .6, design: 1, look: [0xb89a78, 0xeadcc2, 0x242c5c, 0xfff0d8, {}, 0xb98a5a, 0xb0543a] }],
  ['vedstabel-sparebank', 'Vedstabel Sparebank', -2, { trade: 'bank', size: [9, 18], per: 1.3, bg: 0xf2ede0, ink: 0x1a1816, two: 0xa8452c, over: 'slab', lit: .45, design: 0, look: [0xb09878, 0xece4d2, 0xa87c50, 0xffe8c8, {}, 0xc09868, 0xa8452c] }],
].map(([id, name, sign, o = {}], n) => ({ n, id, name, sign, ...o }));
/** The names that suit each sign. */
export const BY_SIGN = Array.from({ length: 16 }, (_, k) => NAMES.filter(q => q.sign === k));
