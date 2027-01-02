// What the crowd wears. Patterns, graphics and logos are the client's own designs (invented labels), in assets/people/cloth.webp,
// six to a row, 512 px each; regions.png says which part of each figure's flat pattern is top (red), bottom (green) or shoes (blue).
// Colours here are measured from the pictures, linear: the mean of a repeat, the cloth behind a graphic or logo.
export const TILES = [
  ['pinstripe', [0.6804, 0.6745, 0.6434]],
  ['iris', [0.3792, 0.3362, 0.2377]],
  ['orbit', [0.0793, 0.0655, 0.057]],
  ['fennel', [0.7954, 0.7436, 0.6151]],
  ['sardine', [0.7156, 0.6306, 0.446]],
  ['brocade', [0.0605, 0.057, 0.0728]],
  ['tape', [0.2972, 0.202, 0.1436]],
  ['ribbon', [0.5207, 0.3836, 0.3348]],
  ['namestripe', [0.0162, 0.0286, 0.0758]],
  ['brushed', [0.5715, 0.4397, 0.3443]],
  ['hours', [0.9301, 0.9131, 0.8714]],
  ['seven', [0.007, 0.0123, 0.0331]],
  ['wind', [0.5972, 0.5711, 0.5149]],
  ['club', [0.0091, 0.0423, 0.0273]],
  ['pieces', [0.0052, 0.0052, 0.0052]],
  ['stitch', [0.7758, 0.6867, 0.521]],
  ['flax', [0.8879, 0.8469, 0.7379]],
  ['rings', [0.8796, 0.8148, 0.6724]],
  ['thread', [0.9216, 0.8963, 0.8388]],
  ['slowly', [0.7682, 0.7011, 0.5776]],
  ['l_ostrevel', [0.8388, 0.8228, 0.7758]],
  ['l_vellerin', [0.8963, 0.855, 0.7682]],
  ['l_kestelund', [0.5841, 0.5583, 0.5029]],
  ['l_orsavanne', [0.0065, 0.0144, 0.0423]],
  ['l_lindqvard', [0.7231, 0.6514, 0.5333]],
  ['l_quarrendon', [0.0137, 0.0185, 0.0296]],
  ['l_aumerle', [0.8632, 0.8148, 0.7011]],
  ['l_corvanza', [0.147, 0.0561, 0.0212]],
  ['l_fioravane', [0.0048, 0.008, 0.0194]],
  ['l_marrowick', [0.0086, 0.0369, 0.0252]],
  ['m_os', [0.0641, 0.0616, 0.0686]],
  ['m_c', [0.2032, 0.1115, 0.0653]],
  ['m_fv', [0.0296, 0.0256, 0.0252]],
  ['check', [0.7552, 0.7195, 0.6569]],
  ['breton', [0.5557, 0.5332, 0.4927]],
  ['glen', [0.1176, 0.1168, 0.1263]],
];
/** As photographed: [brightness, r, g, b] of top, bottom and shoes, linear. */
export const CLOTH = {
  Female_Adult_02: [[0.4674, 0.4678, 0.4735, 0.4125], [0.028, 0.0185, 0.0307, 0.0382], [0.0209, 0.0212, 0.0212, 0.016]],
  Female_Adult_06: [[0.1215, 0.159, 0.117, 0.0382], [0.0751, 0.1022, 0.0704, 0.0222], [0.0125, 0.0137, 0.0123, 0.0097]],
  Female_Adult_10: [[0.0075, 0.0075, 0.0075, 0.0075], null, [0.0153, 0.0203, 0.0137, 0.008]],
  Female_Adult_11: [[0.0161, 0.0262, 0.0123, 0.008], null, [0.0122, 0.0212, 0.0091, 0.006]],
  Male_Adult_02: [[0.3218, 0.3968, 0.3005, 0.2122], [0.0142, 0.0168, 0.0137, 0.0097], [0.0427, 0.0704, 0.0356, 0.0232]],
  Male_Adult_08: [[0.3387, 0.2542, 0.3564, 0.4678], [0.0197, 0.0168, 0.0203, 0.0252], [0.0082, 0.008, 0.0086, 0.0065]],
  Male_Adult_12: [[0.0425, 0.0356, 0.0437, 0.0545], [0.1174, 0.0887, 0.1248, 0.1559], [0.4508, 0.4508, 0.4508, 0.4508]],
  Male_Adult_15: [[0.6205, 0.6584, 0.6172, 0.5271], [0.4083, 0.4452, 0.402, 0.3372], [0.0415, 0.0529, 0.0382, 0.0262]],
  Male_Adult_19: [[0.5422, 0.552, 0.5457, 0.5271], null, [0.0394, 0.0545, 0.0343, 0.0252]],
};

const NAVY = 0x222a3c, CAMEL = 0xa08868, IVORY = 0xece5d6, COAL = 0x3a3b40, STONE = 0xbdb3a2, OLIVE = 0x5a5b41, WINE = 0x5a2530, SLATE = 0x50607a, COCOA = 0x4b3428, SAGE = 0x8c967c;
const RUST = 0xb5533c, TEAL = 0x2f6f73, MUSTARD = 0xc9973a, ROSE = 0xc98a86, SKY = 0x9db9d2, LILAC = 0xa79abf, FOREST = 0x2f5140, BLACK = 0x1c1c1f, WHITE = 0xeeeeea, CORAL = 0xd97a5f, TAN = 0x9a6a42, VIS = 0xd9e021, BLUSH = 0xe3c4b8;
const gold = ['edge', 0xb9924a], silver = ['edge', 0xb9bcc2], placket = ['placket', 0xa88d5c];
/**
 * [class, top, bottom, { scarf, front: [graphic, metres], back, trim, silk, bag }]. A colour, the name of a tile, or null for
 * the cloth as photographed. Classes: quiet (old money: plain, well cut, a good bag and no logo on show), loud (labels worn to be
 * seen), office (badge, briefcase), street (everybody), staff (uniforms).
 * bag: [kind, leather or cloth colour, tile on its face]. Kinds: tote, paper (from a shop), hand, case, pack.
 */
export const FITS = {
  Female_Adult_02: [
    ['quiet', IVORY, CAMEL, { bag: ['hand', TAN] }], ['quiet', NAVY, STONE, { bag: ['hand', WINE] }], ['quiet', CAMEL, COAL, {}], ['quiet', SAGE, IVORY, { bag: ['tote', IVORY, 'l_aumerle'] }],
    ['loud', 'seven', BLACK, { front: ['seven', .27], bag: ['hand', NAVY, 'm_os'] }], ['loud', 'm_c', COCOA, { bag: ['paper', 0, 'l_corvanza'] }], ['loud', 'club', IVORY, { front: ['club', .27], bag: ['paper', 0, 'l_marrowick'] }],
    ['office', COAL, BLACK, { trim: ['badge', TEAL], bag: ['tote', BLACK, 'l_ostrevel'] }], ['office', SLATE, NAVY, { trim: ['badge', RUST] }],
    ['street', null, null, {}], ['street', 'wind', null, { front: ['wind', .27], bag: ['pack', NAVY] }], ['street', ROSE, null, { bag: ['tote', 0, 'stitch'] }], ['street', TEAL, BLACK, {}], ['street', MUSTARD, NAVY, { bag: ['tote', 0, 'slowly'] }], ['street', 'breton', null, { bag: ['tote', 0, 'hours'] }], ['street', LILAC, IVORY, {}], ['street', RUST, COAL, { bag: ['pack', FOREST] }], ['street', 'rings', null, { front: ['rings', .27] }], ['street', FOREST, STONE, {}],
    ['staff', BLACK, BLACK, { trim: ['apron', STONE] }]],
  Female_Adult_06: [
    ['quiet', IVORY, IVORY, { scarf: 'iris', silk: 1, bag: ['hand', FOREST] }], ['quiet', STONE, COAL, { scarf: IVORY, bag: ['hand', TAN] }], ['quiet', NAVY, NAVY, { scarf: 'orbit', silk: 1 }], ['quiet', BLUSH, STONE, { scarf: 'ribbon', silk: 1, bag: ['hand', IVORY] }],
    ['loud', 'brocade', BLACK, { scarf: BLACK, silk: 1, bag: ['hand', BLACK, 'm_fv'] }], ['loud', WINE, WINE, { scarf: 'tape', silk: 1, bag: ['paper', 0, 'l_quarrendon'] }], ['loud', 'brushed', IVORY, { scarf: RUST, bag: ['hand', RUST] }],
    ['office', SLATE, COAL, { scarf: IVORY, trim: ['badge', NAVY], bag: ['case', COCOA] }], ['office', SAGE, BLACK, { scarf: STONE, trim: ['badge', WINE] }],
    ['street', null, null, {}], ['street', 'fennel', OLIVE, { scarf: SAGE, bag: ['tote', 0, 'flax'] }], ['street', TEAL, TEAL, { scarf: 0xcfdcd8 }], ['street', ROSE, IVORY, { scarf: BLUSH, bag: ['tote', 0, 'thread'] }], ['street', 'sardine', NAVY, { scarf: IVORY }], ['street', MUSTARD, COCOA, { scarf: IVORY, bag: ['pack', COCOA] }], ['street', LILAC, COAL, { scarf: 0xd9d2e4 }], ['street', CORAL, STONE, { scarf: IVORY, bag: ['paper', 0, 'l_lindqvard'] }], ['street', FOREST, FOREST, { scarf: CAMEL }], ['street', SKY, NAVY, { scarf: WHITE, bag: ['tote', 0, 'slowly'] }],
    ['staff', TEAL, BLACK, { scarf: BLACK, trim: ['apron', BLACK] }]],
  Female_Adult_10: [
    ['quiet', null, null, { bag: ['hand', BLACK] }], ['quiet', BLACK, null, { trim: gold, silk: 1, bag: ['hand', CAMEL] }], ['quiet', 0x2a3142, null, { trim: silver, silk: 1 }], ['quiet', 0x6b5d50, null, { silk: 1, bag: ['hand', IVORY] }],
    ['loud', 'brocade', null, { silk: 1, bag: ['hand', MUSTARD] }], ['loud', BLACK, null, { trim: gold, bag: ['hand', NAVY, 'm_os'] }], ['loud', BLACK, null, { trim: ['edge', WINE], silk: 1, bag: ['paper', 0, 'l_fioravane'] }],
    ['office', 0x33343a, null, { trim: ['badge', TEAL], bag: ['tote', IVORY, 'l_vellerin'] }],
    ['street', null, null, {}], ['street', BLACK, null, { bag: ['tote', 0, 'rings'] }], ['street', 0x4a4038, null, {}], ['street', 0x3c4a46, null, { bag: ['paper', 0, 'l_aumerle'] }], ['street', 0x54404a, null, {}], ['street', 0x8a7d6c, null, { bag: ['hand', COCOA] }], ['street', 0x2c3a52, null, { bag: ['tote', 0, 'stitch'] }]],
  Female_Adult_11: [
    ['quiet', CAMEL, null, { bag: ['hand', COCOA] }], ['quiet', IVORY, null, { bag: ['hand', CAMEL] }], ['quiet', COAL, null, { silk: 1 }],
    ['loud', 'm_os', null, { bag: ['paper', 0, 'l_orsavanne'] }], ['loud', 'm_fv', null, { silk: 1, bag: ['hand', MUSTARD] }], ['loud', WINE, null, { silk: 1, bag: ['hand', TAN, 'm_c'] }],
    ['office', 'glen', null, { trim: ['badge', NAVY], bag: ['case', BLACK] }], ['office', NAVY, null, { trim: ['badge', CORAL], bag: ['tote', 0, 'l_kestelund'] }],
    ['street', null, null, {}], ['street', RUST, null, { bag: ['tote', 0, 'thread'] }], ['street', OLIVE, null, {}], ['street', TEAL, null, { bag: ['pack', CAMEL] }], ['street', 'breton', null, {}], ['street', ROSE, null, { bag: ['tote', 0, 'hours'] }], ['street', SLATE, null, {}], ['street', 'fennel', null, { bag: ['paper', 0, 'l_aumerle'] }]],
  Male_Adult_02: [
    ['quiet', null, null, {}], ['quiet', NAVY, STONE, { bag: ['case', TAN] }], ['quiet', CAMEL, COAL, {}], ['quiet', COAL, COAL, { bag: ['tote', BLACK, 'l_ostrevel'] }],
    ['loud', 'pieces', BLACK, { back: ['pieces', .34], bag: ['paper', 0, 'l_ostrevel'] }], ['loud', 'seven', NAVY, { front: ['seven', .30] }], ['loud', 'm_c', COCOA, { bag: ['pack', BLACK] }], ['loud', 'club', STONE, { front: ['club', .30], bag: ['paper', 0, 'l_kestelund'] }],
    ['office', SLATE, COAL, { trim: ['badge', NAVY], bag: ['pack', COAL] }],
    ['street', 'wind', NAVY, { front: ['wind', .30], bag: ['pack', SLATE] }], ['street', OLIVE, COAL, {}], ['street', RUST, NAVY, { bag: ['tote', 0, 'rings'] }], ['street', 'slowly', COCOA, { front: ['slowly', .30] }], ['street', 'thread', SLATE, { front: ['thread', .29] }], ['street', FOREST, STONE, { bag: ['pack', CAMEL] }], ['street', 'breton', NAVY, {}], ['street', 'flax', OLIVE, { back: ['flax', .33] }], ['street', MUSTARD, COAL, {}],
    ['staff', 0xe07b2a, NAVY, { trim: ['bands', 0xd5d8d2] }], ['staff', BLACK, BLACK, { trim: ['apron', OLIVE] }]],
  Male_Adult_08: [
    ['quiet', WHITE, NAVY, { bag: ['case', COCOA] }], ['quiet', 'pinstripe', COAL, {}], ['quiet', IVORY, CAMEL, {}], ['quiet', 'namestripe', STONE, { silk: 1, bag: ['case', NAVY] }],
    ['loud', 'brushed', IVORY, { silk: 1, bag: ['paper', 0, 'l_lindqvard'] }], ['loud', 'sardine', COCOA, { bag: ['tote', 0, 'rings'] }], ['loud', 'brocade', BLACK, { silk: 1 }], ['loud', 'm_fv', BLACK, { silk: 1, bag: ['paper', 0, 'l_fioravane'] }],
    ['office', WHITE, COAL, { trim: ['badge', TEAL], bag: ['case', BLACK] }], ['office', null, null, { trim: ['badge', WINE] }], ['office', 'check', NAVY, { trim: ['badge', NAVY], bag: ['pack', BLACK] }], ['office', 'pinstripe', BLACK, { trim: ['badge', RUST] }],
    ['street', null, null, {}], ['street', 'fennel', OLIVE, { bag: ['tote', 0, 'flax'] }], ['street', 'check', STONE, {}], ['street', SAGE, COAL, { bag: ['pack', OLIVE] }], ['street', CORAL, NAVY, {}], ['street', LILAC, COAL, { bag: ['paper', 0, 'l_marrowick'] }], ['street', TEAL, STONE, {}],
    ['staff', WHITE, BLACK, { trim: ['apron', BLACK] }], ['staff', 0x2d5d78, NAVY, { trim: ['bands', 0xd5d8d2] }]],
  Male_Adult_12: [
    ['street', null, null, {}], ['street', BLACK, null, { back: ['pieces', .34] }], ['street', OLIVE, STONE, { bag: ['pack', COCOA] }], ['street', null, BLACK, { bag: ['tote', 0, 'hours'] }], ['street', RUST, NAVY, {}], ['street', NAVY, CAMEL, { bag: ['pack', RUST] }], ['street', CAMEL, null, {}],
    ['loud', 'm_os', BLACK, { bag: ['paper', 0, 'l_orsavanne'] }], ['loud', 'club', STONE, { back: ['club', .32], bag: ['pack', NAVY, 'm_os'] }], ['loud', 'l_fioravane', WHITE, { back: ['l_fioravane', .30], bag: ['paper', 0, 'l_corvanza'] }],
    ['quiet', COAL, NAVY, { bag: ['case', TAN] }], ['office', SLATE, COAL, { trim: ['badge', CORAL], bag: ['pack', BLACK] }], ['staff', VIS, NAVY, { trim: ['bands', 0xd5d8d2] }]],
  Male_Adult_15: [
    ['quiet', IVORY, IVORY, {}], ['quiet', 0xcdd5d8, 0xcdd5d8, { silk: 1 }], ['quiet', COAL, COAL, { silk: 1, bag: ['case', COCOA] }],
    ['street', null, null, {}], ['street', SKY, SKY, {}], ['street', STONE, STONE, { bag: ['tote', 0, 'stitch'] }], ['street', SAGE, SAGE, {}], ['street', 0x6a5647, 0x6a5647, { bag: ['pack', BLACK] }], ['street', SLATE, SLATE, {}], ['street', 0xd8c9a6, IVORY, { trim: gold }],
    ['loud', WINE, IVORY, { trim: gold, silk: 1 }], ['office', 0xdfe3e2, 0xdfe3e2, { trim: ['badge', TEAL] }], ['staff', 0x3f6f62, 0x3f6f62, { trim: ['bands', 0xd5d8d2] }]],
  Male_Adult_19: [
    ['quiet', null, null, { scarf: WHITE }], ['quiet', IVORY, null, { scarf: WHITE, silk: 1, bag: ['case', COCOA] }], ['quiet', 0xcfc6b2, null, {}], ['quiet', 0x8d8a84, null, { scarf: WHITE }], ['quiet', 0x34435c, null, { bag: ['case', TAN] }],
    ['loud', 0x6a5a48, null, { scarf: WHITE, silk: 1, bag: ['paper', 0, 'l_vellerin'] }], ['office', null, null, { scarf: WHITE, trim: ['badge', TEAL], bag: ['case', BLACK] }],
    ['street', null, null, {}], ['street', IVORY, null, {}], ['street', null, null, { scarf: WHITE, bag: ['paper', 0, 'l_quarrendon'] }], ['street', 0xd9d4c6, null, {}]],
};
/** Staff of the better shops: all in black, or nearly. */
for (const n in FITS) FITS[n].push(['house', n === 'Male_Adult_19' ? COAL : BLACK, BLACK, n === 'Male_Adult_19' ? { scarf: WHITE } : n === 'Female_Adult_06' ? { scarf: 0x55504c } : {}]);
