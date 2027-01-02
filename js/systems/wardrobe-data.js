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
  Business_Male_02: [[0.0258, 0.0242, 0.0252, 0.0343], [0.0169, 0.0152, 0.0168, 0.0222], [0.0088, 0.0086, 0.0091, 0.0075]],
  Business_Male_05: [[0.0151, 0.016, 0.0152, 0.0123], [0.0094, 0.0097, 0.0091, 0.008], [0.0142, 0.0152, 0.0144, 0.0137]],
  Male_Adult_03: [[0.0642, 0.0742, 0.063, 0.0482], [0.0086, 0.0086, 0.0086, 0.008], [0.0377, 0.0395, 0.0382, 0.0331]],
  Male_Adult_04: [[0.0162, 0.016, 0.0168, 0.013], [0.0329, 0.0423, 0.0319, 0.0185], [0.2518, 0.2623, 0.2502, 0.2423]],
  Male_Adult_21: [[0.5725, 0.5841, 0.5711, 0.5457], null, [0.0168, 0.0168, 0.0168, 0.0168]],
  Business_Female_01: [[0.011, 0.011, 0.011, 0.011], [0.0073, 0.007, 0.0075, 0.0086], [0.0054, 0.0065, 0.0052, 0.004]],
  Business_Female_03: [[0.1013, 0.1356, 0.0908, 0.0685], [0.058, 0.0782, 0.0513, 0.0382], [0.0367, 0.0437, 0.0343, 0.0284]],
  Female_Adult_09: [[0.0748, 0.0931, 0.0704, 0.0467], [0.0071, 0.007, 0.0075, 0.0056], [0.0604, 0.063, 0.0578, 0.0437]],
  Female_Adult_15: [[0.0722, 0.0595, 0.0685, 0.1329], [0.0054, 0.006, 0.0056, 0.0048], [0.0124, 0.0137, 0.0116, 0.011]],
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
  Business_Male_02: [      // suit, shirt and tie: jacket and trousers of one cloth
    ['quiet', null, null, { bag: ['case', COCOA] }], ['quiet', 0x2b2c31, 0x2b2c31, {}], ['quiet', 'glen', 0x3a3a3f, { bag: ['case', BLACK] }], ['quiet', STONE, STONE, {}],
    ['loud', 'brocade', BLACK, { silk: 1 }], ['loud', WINE, WINE, { silk: 1, bag: ['paper', 0, 'l_corvanza'] }], ['loud', CAMEL, IVORY, { bag: ['paper', 0, 'l_ostrevel'] }],
    ['office', null, null, { trim: ['badge', TEAL], bag: ['case', BLACK] }], ['office', SLATE, SLATE, { trim: ['badge', NAVY] }], ['office', 0x565a63, 0x565a63, { bag: ['pack', BLACK] }], ['office', COAL, COAL, { trim: ['badge', RUST] }], ['office', 0x1e2a33, 0x1e2a33, { bag: ['tote', BLACK, 'l_lindqvard'] }],
    ['street', 0x5d6168, 0x5d6168, {}], ['staff', FOREST, BLACK, { trim: ['badge', CAMEL] }]],
  Business_Male_05: [
    ['quiet', null, null, { bag: ['case', TAN] }], ['quiet', NAVY, NAVY, {}], ['quiet', 'glen', COAL, { bag: ['case', COCOA] }], ['quiet', CAMEL, COCOA, {}],
    ['loud', 'm_fv', BLACK, { silk: 1, bag: ['paper', 0, 'l_fioravane'] }], ['loud', 0x28485a, 0x28485a, { silk: 1 }], ['loud', 0xb8ab96, COCOA, { bag: ['paper', 0, 'l_vellerin'] }],
    ['office', null, null, { trim: ['badge', CORAL] }], ['office', 0x4a4d55, 0x4a4d55, { bag: ['case', BLACK] }], ['office', 0x2c3a5a, 0x2c3a5a, { trim: ['badge', TEAL], bag: ['pack', COAL] }], ['office', COCOA, COCOA, { bag: ['tote', 0, 'l_kestelund'] }],
    ['street', OLIVE, OLIVE, {}], ['staff', WINE, BLACK, { trim: ['badge', MUSTARD] }]],
  Male_Adult_03: [         // an older figure, sports jacket over an open shirt
    ['quiet', null, null, {}], ['quiet', CAMEL, NAVY, { bag: ['case', TAN] }], ['quiet', NAVY, STONE, {}], ['quiet', OLIVE, CAMEL, { bag: ['tote', IVORY, 'l_aumerle'] }], ['quiet', IVORY, COAL, {}],
    ['loud', 'brocade', BLACK, { bag: ['paper', 0, 'l_marrowick'] }], ['loud', 'm_c', COCOA, {}],
    ['office', COAL, COAL, { trim: ['badge', NAVY], bag: ['case', COCOA] }], ['office', SLATE, COAL, { bag: ['case', BLACK] }],
    ['street', null, SLATE, { bag: ['tote', 0, 'stitch'] }], ['street', COCOA, STONE, {}], ['street', SAGE, COCOA, { bag: ['paper', 0, 'l_aumerle'] }], ['street', FOREST, OLIVE, {}]],
  Male_Adult_04: [         // hooded jacket, zipped: graphics go on the back
    ['street', null, null, {}], ['street', OLIVE, NAVY, { bag: ['pack', BLACK] }], ['street', 'wind', COAL, { back: ['wind', .34] }], ['street', RUST, COCOA, {}], ['street', SLATE, 0x8a7a62, { bag: ['pack', MUSTARD] }], ['street', 'hours', NAVY, { back: ['hours', .34] }], ['street', TEAL, BLACK, { bag: ['tote', 0, 'rings'] }], ['street', MUSTARD, COAL, {}],
    ['loud', 'pieces', BLACK, { back: ['pieces', .36], bag: ['paper', 0, 'l_ostrevel'] }], ['loud', 'seven', 0x7d7466, { back: ['seven', .34] }], ['loud', 'm_os', BLACK, { bag: ['pack', BLACK, 'm_os'] }], ['loud', 'l_corvanza', CAMEL, { back: ['l_corvanza', .32] }], ['loud', 'tape', COCOA, { silk: 1, bag: ['paper', 0, 'l_orsavanne'] }],
    ['quiet', CAMEL, COAL, {}], ['quiet', NAVY, NAVY, { bag: ['pack', COCOA] }], ['office', COAL, NAVY, { trim: ['badge', CORAL], bag: ['pack', SLATE] }], ['staff', 0x2d5d78, BLACK, { trim: ['bands', 0xd5d8d2] }]],
  Male_Adult_21: [         // thobe and keffiyeh, younger
    ['quiet', null, null, { bag: ['case', BLACK] }], ['quiet', 0xe4dccb, null, { scarf: WHITE, silk: 1 }], ['quiet', 0x4c5058, null, { scarf: WHITE, bag: ['case', COCOA] }],
    ['loud', 0x4e3d31, null, { scarf: WHITE, silk: 1, bag: ['paper', 0, 'l_lindqvard'] }], ['loud', 0x27324a, null, { scarf: WHITE, silk: 1, bag: ['paper', 0, 'l_marrowick'] }],
    ['office', null, null, { trim: ['badge', NAVY], bag: ['pack', BLACK] }], ['office', 0xe9e9e6, null, { scarf: WHITE, trim: ['badge', WINE], bag: ['case', TAN] }],
    ['street', null, null, {}], ['street', 0xc9c2b0, null, { bag: ['tote', 0, 'flax'] }], ['street', 0xb9c3c9, null, {}], ['street', 0x75695a, null, {}], ['street', WHITE, null, { scarf: WHITE, bag: ['pack', OLIVE] }]],
  Business_Female_01: [    // trouser suit
    ['quiet', null, null, { bag: ['hand', COCOA] }], ['quiet', IVORY, IVORY, { bag: ['hand', CAMEL] }], ['quiet', CAMEL, CAMEL, { bag: ['hand', BLACK] }], ['quiet', NAVY, NAVY, {}],
    ['loud', 'm_os', BLACK, { bag: ['hand', WINE, 'm_os'] }], ['loud', 0x8c2f39, 0x8c2f39, { bag: ['paper', 0, 'l_orsavanne'] }], ['loud', MUSTARD, IVORY, { bag: ['hand', BLACK, 'm_fv'] }],
    ['office', null, null, { trim: ['badge', CORAL], bag: ['tote', BLACK, 'l_quarrendon'] }], ['office', SLATE, SLATE, { bag: ['case', BLACK] }], ['office', 'glen', COAL, { trim: ['badge', TEAL] }], ['office', 0x35524a, 0x35524a, { bag: ['tote', IVORY, 'l_vellerin'] }], ['office', BLUSH, COAL, { trim: ['badge', NAVY] }],
    ['street', SAGE, COAL, {}], ['staff', NAVY, NAVY, { trim: ['badge', MUSTARD] }]],
  Business_Female_03: [    // skirt suit
    ['quiet', null, null, { bag: ['hand', WINE] }], ['quiet', 'glen', BLACK, { bag: ['hand', BLACK] }], ['quiet', IVORY, NAVY, { bag: ['hand', NAVY] }], ['quiet', 0x6c7a86, 0x6c7a86, {}],
    ['loud', 'brocade', BLACK, { silk: 1, bag: ['hand', MUSTARD] }], ['loud', ROSE, ROSE, { bag: ['paper', 0, 'l_fioravane'] }],
    ['office', COAL, COAL, { trim: ['badge', RUST], bag: ['case', COCOA] }], ['office', FOREST, BLACK, { bag: ['tote', 0, 'l_kestelund'] }], ['office', NAVY, STONE, { trim: ['badge', TEAL] }],
    ['street', OLIVE, COCOA, { bag: ['tote', 0, 'thread'] }], ['staff', WINE, BLACK, { trim: ['badge', CAMEL] }]],
  Female_Adult_09: [       // long cardigan
    ['quiet', IVORY, 0x8a7a66, { bag: ['hand', TAN] }], ['quiet', CAMEL, COCOA, { bag: ['tote', BLACK, 'l_ostrevel'] }], ['quiet', COAL, BLACK, {}],
    ['loud', 'brushed', BLACK, { bag: ['paper', 0, 'l_lindqvard'] }], ['loud', 'iris', NAVY, { silk: 1, bag: ['hand', RUST] }], ['loud', 'm_c', COCOA, { bag: ['hand', COCOA, 'm_c'] }],
    ['office', NAVY, COAL, { trim: ['badge', CORAL], bag: ['tote', 0, 'l_kestelund'] }], ['office', 0x7b8794, BLACK, { bag: ['pack', NAVY] }],
    ['street', null, null, {}], ['street', RUST, null, { bag: ['tote', 0, 'hours'] }], ['street', TEAL, COAL, {}], ['street', 'breton', NAVY, { bag: ['tote', 0, 'flax'] }], ['street', MUSTARD, COCOA, {}], ['street', 'fennel', OLIVE, { bag: ['pack', TAN] }], ['street', LILAC, COAL, {}]],
  Female_Adult_15: [       // shirt, skirt and boots, long hair
    ['quiet', WHITE, CAMEL, { bag: ['hand', CAMEL] }], ['quiet', 'pinstripe', NAVY, { bag: ['hand', NAVY] }], ['quiet', IVORY, BLACK, { silk: 1 }],
    ['loud', 'orbit', BLACK, { silk: 1, bag: ['paper', 0, 'l_quarrendon'] }], ['loud', 'ribbon', WINE, { silk: 1, bag: ['hand', WINE] }], ['loud', 'm_fv', BLACK, { silk: 1, bag: ['hand', BLACK, 'm_fv'] }],
    ['office', SKY, COAL, { trim: ['badge', NAVY], bag: ['tote', BLACK, 'l_ostrevel'] }], ['office', 'check', NAVY, { bag: ['case', COCOA] }],
    ['street', null, null, {}], ['street', 'sardine', NAVY, { bag: ['tote', 0, 'slowly'] }], ['street', CORAL, COAL, {}], ['street', FOREST, CAMEL, { bag: ['pack', COCOA] }], ['street', 'namestripe', IVORY, {}], ['street', ROSE, WINE, { bag: ['tote', 0, 'stitch'] }], ['staff', BLACK, BLACK, { trim: ['apron', WINE] }]],
};
/** Passers-by put together by tools/crowd-mix.mjs: whose body, and so whose cloth, each has. Their outfits are their own. */
export const BODY = {
  Thobe_Male_01: 'Male_Adult_19', Thobe_Male_02: 'Male_Adult_21', Thobe_Male_03: 'Male_Adult_19', Thobe_Male_04: 'Male_Adult_21', Street_Male_01: 'Male_Adult_08', Street_Male_02: 'Male_Adult_04', Street_Male_03: 'Male_Adult_12',
  Scarf_Female_01: 'Female_Adult_09', Scarf_Female_02: 'Female_Adult_10', Scarf_Female_03: 'Female_Adult_10', Scarf_Female_04: 'Business_Female_01',  Street_Female_01: 'Female_Adult_15',
  Nomad_Male_01: 'Male_Adult_04', Nomad_Male_02: 'Male_Adult_12', Nomad_Male_03: 'Male_Adult_08', Nomad_Female_01: 'Female_Adult_09', Nomad_Female_02: 'Female_Adult_02', Nomad_Female_03: 'Female_Adult_11',
};
Object.assign(FITS, {
  Thobe_Male_01: [      // an older man
    ['quiet', 0xf1ede2, null, { scarf: WHITE, silk: 1 }], ['quiet', 0x5b4a3c, null, { scarf: WHITE }], ['quiet', 0xa89f8e, null, { scarf: WHITE, bag: ['case', WINE] }], ['loud', 0x2a2d35, null, { scarf: WHITE, silk: 1, bag: ['paper', 0, 'l_aumerle'] }],
    ['office', 0xe3ded0, null, { trim: ['badge', FOREST], bag: ['case', TAN] }], ['street', 0xe6e1d3, null, { scarf: WHITE }], ['street', 0xc4b79d, null, {}], ['street', 0x7c8288, null, {}]],
  Thobe_Male_02: [
    ['quiet', 0xf4f2ec, null, { scarf: WHITE, silk: 1, bag: ['case', BLACK] }], ['quiet', 0x3e4a44, null, { scarf: WHITE }], ['loud', 0x46303a, null, { scarf: WHITE, silk: 1, bag: ['paper', 0, 'l_corvanza'] }], ['loud', 0xb7c2cc, null, { silk: 1, bag: ['hand', BLACK, 'm_fv'] }],
    ['office', 0xf2f0ea, null, { scarf: WHITE, trim: ['badge', NAVY], bag: ['pack', BLACK] }], ['street', 0xf0ede4, null, { bag: ['paper', 0, 'l_kestelund'] }], ['street', 0xd3dade, null, { scarf: WHITE }], ['street', 0x9c9182, null, { bag: ['pack', OLIVE] }]],
  Thobe_Male_03: [
    ['quiet', 0xdcd3bf, null, { scarf: WHITE }], ['quiet', 0x27303f, null, { scarf: WHITE, silk: 1 }], ['loud', 0x7a6a52, null, { silk: 1, bag: ['paper', 0, 'l_fioravane'] }], ['office', 0xcfd6d8, null, { scarf: WHITE, trim: ['badge', WINE], bag: ['case', COCOA] }],
    ['street', 0xefeadd, null, {}], ['street', 0xb9b2a4, null, { scarf: WHITE, bag: ['tote', 0, 'rings'] }], ['street', 0x6d7a70, null, {}], ['street', 0xe2d6bd, null, { scarf: WHITE }]],
  Thobe_Male_04: [
    ['quiet', 0xe9e4d6, null, { scarf: WHITE, bag: ['case', CAMEL] }], ['quiet', 0x55606e, null, {}], ['loud', 0x1f2a28, null, { scarf: WHITE, silk: 1, bag: ['paper', 0, 'l_marrowick'] }], ['office', 0xefece3, null, { trim: ['badge', CORAL], bag: ['tote', BLACK, 'l_vellerin'] }],
    ['street', 0xf3f0e8, null, { scarf: WHITE, bag: ['pack', NAVY] }], ['street', 0xc9cfc8, null, {}], ['street', 0x8a7560, null, { scarf: WHITE }], ['street', 0xdad2c0, null, { bag: ['paper', 0, 'l_ostrevel'] }]],
  Street_Male_01: [
    ['quiet', 0xdfe4e6, COAL, { bag: ['case', CAMEL] }], ['quiet', 0x39434f, STONE, {}], ['loud', 'iris', BLACK, { silk: 1, bag: ['paper', 0, 'l_aumerle'] }], ['loud', 'tape', COCOA, { silk: 1 }], ['office', 0xc9d6e2, 0x2f3440, { trim: ['badge', CORAL], bag: ['pack', SLATE] }], ['office', 'pinstripe', NAVY, { trim: ['badge', FOREST], bag: ['case', WINE] }],
    ['street', MUSTARD, NAVY, { bag: ['tote', 0, 'wind'] }], ['street', 0x7f9aa6, COCOA, {}], ['street', 'glen', STONE, { bag: ['pack', WINE] }], ['street', BLUSH, OLIVE, {}], ['staff', FOREST, BLACK, { trim: ['apron', CAMEL] }]],
  Street_Male_02: [
    ['quiet', STONE, COAL, {}], ['loud', 'm_c', BLACK, { bag: ['pack', COCOA, 'm_c'] }], ['loud', BLACK, CAMEL, { back: ['wind', .32], bag: ['paper', 0, 'l_kestelund'] }], ['office', COAL, NAVY, { trim: ['badge', MUSTARD], bag: ['pack', BLACK] }],
    ['street', WINE, COAL, { bag: ['tote', 0, 'hours'] }], ['street', 0x3f5566, STONE, { back: ['rings', .31] }], ['street', SAGE, COCOA, { bag: ['pack', TAN] }], ['street', MUSTARD, BLACK, {}], ['street', 0x6f5a78, NAVY, {}], ['staff', 0xe07b2a, COAL, { trim: ['bands', 0xd5d8d2] }]],
  Street_Male_03: [
    ['quiet', CAMEL, COAL, {}], ['loud', 'orbit', WHITE, { silk: 1, bag: ['paper', 0, 'l_quarrendon'] }], ['loud', CORAL, BLACK, { back: ['seven', .32], bag: ['pack', CORAL] }], ['office', NAVY, STONE, { trim: ['badge', TEAL], bag: ['pack', CAMEL] }],
    ['street', FOREST, CAMEL, { back: ['slowly', .33] }], ['street', MUSTARD, OLIVE, { bag: ['tote', 0, 'flax'] }], ['street', 0xb9c4c9, BLACK, {}], ['street', TEAL, COCOA, { bag: ['pack', MUSTARD] }], ['street', 'fennel', NAVY, {}]],
  Scarf_Female_01: [
    ['quiet', WHITE, NAVY, { scarf: 'iris', silk: 1, bag: ['hand', NAVY] }], ['quiet', CAMEL, COCOA, { scarf: IVORY, bag: ['hand', BLACK] }], ['loud', 'ribbon', IVORY, { scarf: WINE, silk: 1, bag: ['paper', 0, 'l_vellerin'] }], ['office', 0xd7dde3, COAL, { scarf: NAVY, trim: ['badge', CORAL], bag: ['tote', COAL, 'l_lindqvard'] }],
    ['street', SKY, STONE, { scarf: 0xe9e2d2, bag: ['tote', 0, 'rings'] }], ['street', 'fennel', FOREST, { scarf: FOREST }], ['street', CORAL, NAVY, { scarf: BLUSH, bag: ['pack', NAVY] }], ['street', 0x8fa79a, COAL, { scarf: 0x5d7a6c }], ['staff', NAVY, BLACK, { scarf: 0x2c3a52, trim: ['apron', SKY] }]],
  Scarf_Female_02: [
    ['quiet', 0x1f2023, null, { scarf: 0x242529, silk: 1, bag: ['hand', WINE] }], ['quiet', 0x7d6f60, null, { scarf: 0xd8cbb6, trim: gold, silk: 1, bag: ['hand', CAMEL] }], ['loud', BLACK, null, { scarf: 'orbit', trim: gold, silk: 1, bag: ['hand', IVORY, 'm_c'] }], ['office', 0x2e3440, null, { scarf: 0x8f9bab, trim: ['badge', NAVY], bag: ['tote', COCOA, 'l_aumerle'] }],
    ['street', 0x232326, null, { scarf: 0x1e1e21 }], ['street', 0x5f6b5c, null, { scarf: 0xcdd3c2, bag: ['tote', 0, 'thread'] }], ['street', 0x4f4a55, null, { scarf: 0xb9aebf }], ['street', 0x9a8a76, null, { scarf: 0xefe6d6, bag: ['paper', 0, 'l_orsavanne'] }]],
  Scarf_Female_03: [
    ['quiet', 0x3b2f2a, null, { scarf: 0xc8ad8b, silk: 1, bag: ['hand', TAN] }], ['quiet', 0x26313a, null, { scarf: 0xe4e6e4, trim: silver }], ['loud', 0x5a2f3c, null, { scarf: 'ribbon', trim: gold, silk: 1, bag: ['paper', 0, 'l_marrowick'] }], ['office', 0x3a3a3e, null, { scarf: 0xa7b0a2, trim: ['badge', RUST], bag: ['case', BLACK] }],
    ['street', 0x1d1d20, null, { scarf: 0x6b5a4c, bag: ['tote', 0, 'slowly'] }], ['street', 0x38505a, null, { scarf: 0x9fc0c4 }], ['street', 0x6d4f45, null, { scarf: 0xe0b9a4 }], ['street', 0x2b2c31, null, { scarf: 0xd9a441, bag: ['pack', BLACK] }]],
  Scarf_Female_04: [
    ['quiet', STONE, STONE, { scarf: 0x6f5c4a, silk: 1, bag: ['hand', COCOA] }], ['quiet', NAVY, NAVY, { scarf: 0xc9d3dd, bag: ['hand', NAVY, 'm_os'] }], ['loud', 'brocade', BLACK, { scarf: MUSTARD, silk: 1, bag: ['hand', MUSTARD] }], ['office', COAL, COAL, { scarf: 0xbfa98c, trim: ['badge', TEAL], bag: ['case', COCOA] }], ['office', 0x6a7686, 0x2f3440, { scarf: IVORY, trim: ['badge', MUSTARD] }],
    ['street', OLIVE, COCOA, { scarf: 0xd6cfae, bag: ['tote', 0, 'stitch'] }], ['street', ROSE, WINE, { scarf: 0xefd6cd }], ['street', TEAL, NAVY, { scarf: 0x1f4f57, bag: ['paper', 0, 'l_fioravane'] }], ['street', 'glen', BLACK, { scarf: 0x8c3b3b }]],
  Street_Female_01: [
    ['quiet', BLACK, STONE, { silk: 1, bag: ['hand', CAMEL] }], ['loud', 'iris', NAVY, { silk: 1, bag: ['paper', 0, 'l_corvanza'] }], ['loud', WHITE, WINE, { bag: ['hand', WINE, 'm_c'] }], ['office', 0x8b97a6, COAL, { trim: ['badge', NAVY], bag: ['tote', NAVY, 'l_quarrendon'] }],
    ['street', LILAC, NAVY, { bag: ['tote', 0, 'hours'] }], ['street', 'sardine', FOREST, {}], ['street', 0x5f8f7d, BLACK, { bag: ['pack', SAGE] }], ['street', MUSTARD, COCOA, {}], ['staff', WINE, BLACK, { trim: ['apron', IVORY] }]],
});
// From abroad with a laptop: soft clothes, washed colours, a backpack rather than a briefcase, graphics rather than labels.
Object.assign(FITS, {
  Nomad_Male_01: [
    ['nomad', 0x8d9a8a, 0x3a3f47, { back: ['hours', .32], bag: ['pack', 0x394536] }], ['nomad', 0x2f4858, 0x8a7a62, { bag: ['pack', 0x1e1f22] }], ['nomad', 0xc9a24a, 0x2c3038, { back: ['wind', .31] }], ['nomad', 0x6b2f2a, 0x4a4f55, { bag: ['tote', 0, 'thread'] }], ['nomad', 0xb8b4aa, 0x50563f, { back: ['slowly', .33], bag: ['pack', 0x8a5a34] }], ['nomad', 0x4a5a78, 0x1f2125, {}], ['nomad', 0x26282c, 0x7b6a55, { back: ['pieces', .31], bag: ['pack', 0xb5623a] }],
    ['street', 0x7a8fa0, 0x2b2e35, { bag: ['pack', 0x22324a] }], ['street', 0x93704f, 0x3b3a38, {}]],
  Nomad_Male_02: [
    ['nomad', 0x6f8296, 0x2a2c30, { bag: ['pack', 0x6b6f5a] }], ['nomad', 0x4c5a44, 0xa39779, { back: ['club', .31] }], ['nomad', 'brushed', 0x33363d, { bag: ['pack', 0x2a2b2e] }], ['nomad', 0xb78a5a, 0x3d4650, { bag: ['tote', 0, 'stitch'] }], ['nomad', 0x23303c, 0x6a6d70, { back: ['seven', .32] }], ['nomad', 0xa4a89f, 0x4b3b30, { bag: ['pack', 0x7a2f2a] }], ['nomad', 0x7d4a3a, 0x24262b, {}],
    ['street', 0x5a6a5e, 0x2f3238, {}], ['street', 0xc2b59a, 0x46413c, { bag: ['tote', 0, 'hours'] }]],
  Nomad_Male_03: [
    ['nomad', 0xe6ded0, 0x6d705a, { bag: ['pack', 0x3c4a58] }], ['nomad', 'sardine', 0x3a4250, { bag: ['tote', 0, 'rings'] }], ['nomad', 0x8fb0b5, 0xb3a48a, {}], ['nomad', 'fennel', 0x54483c, { bag: ['pack', 0x4f5b46] }], ['nomad', 0xd98f6a, 0x2c313a, {}], ['nomad', 'glen', 0x77695a, { bag: ['pack', 0x26272a] }], ['nomad', 0x5c7a8c, 0xc7bda8, { bag: ['tote', 0, 'wind'] }],
    ['street', 0xa9b89a, 0x353a42, {}], ['street', 0xd6cdbb, 0x4a5563, { bag: ['pack', 0x6e5236] }]],
  Nomad_Female_01: [
    ['nomad', 0xd9cbb3, 0x2d3440, { bag: ['tote', 0, 'flax'] }], ['nomad', 0x7f8f78, 0x4a4038, { bag: ['pack', 0xb08a4a] }], ['nomad', 'breton', 0x26324a, {}], ['nomad', 0xb56a4c, 0x3b3d42, { bag: ['tote', 0, 'hours'] }], ['nomad', 0x5b6f88, 0xb9ae98, { bag: ['pack', 0x2d2e33] }], ['nomad', 0xe3c98f, 0x54604e, {}], ['nomad', 0x8a7290, 0x2a2b30, { bag: ['tote', 0, 'slowly'] }],
    ['street', 0xaeb7bd, 0x3a332e, {}], ['street', 0x94523f, 0x6c6f73, { bag: ['pack', 0x50616b] }]],
  Nomad_Female_02: [
    ['nomad', 0xf0ebe0, 0x6b7a5c, { bag: ['tote', 0, 'rings'] }], ['nomad', 'iris', 0xcbbfa6, { bag: ['pack', 0x7c8b72] }], ['nomad', 0x9fc0c6, 0x3a4658, {}], ['nomad', 0xe0a98a, 0x5a4a3c, { bag: ['pack', 0x39424c] }], ['nomad', 'check', 0x2b2e36, { bag: ['tote', 0, 'stitch'] }], ['nomad', 0x6e8a72, 0xd1c5ae, {}], ['nomad', 0xc7b6cf, 0x46505c, { bag: ['pack', 0xa4523c] }],
    ['street', 0xd8d2a8, 0x3c3f45, {}], ['street', 0x7895ad, 0x8a7c68, { bag: ['tote', 0, 'thread'] }]],
  Nomad_Female_03: [
    ['nomad', 0x3f5a50, null, { bag: ['pack', 0xc09a5a] }], ['nomad', 0xc98a5a, null, { bag: ['tote', 0, 'wind'] }], ['nomad', 0x8c9bb0, null, {}], ['nomad', 0xded3c0, null, { bag: ['pack', 0x5a3b34] }], ['nomad', 0x7a3b46, null, { bag: ['tote', 0, 'flax'] }], ['nomad', 0xa7ae8c, null, { bag: ['pack', 0x2c3a46] }], ['nomad', 'namestripe', null, {}],
    ['street', 0x566474, null, { bag: ['tote', 0, 'hours'] }], ['street', 0xb89e74, null, {}]],
});
FITS.Street_Male_02.push(['nomad', 0x5d6f5a, 0xb7a88c, { back: ['hours', .31], bag: ['pack', 0x2b3440] }], ['nomad', 0x9aa3ab, 0x3a2f28, { bag: ['pack', 0xa8743e] }], ['nomad', 0x8a4a3c, 0x2a2d33, { back: ['stitch', .32] }]);
FITS.Street_Male_03.push(['nomad', 0x7c8a98, 0x54493d, { bag: ['pack', 0x3d4a3a] }], ['nomad', 0x3a3d42, 0xc4b8a0, { back: ['flax', .32] }], ['nomad', 0xa58a5e, 0x2b3038, { bag: ['tote', 0, 'slowly'] }]);
FITS.Female_Adult_15.push(['nomad', 0xcfd8d2, 0x6a4a3a, { bag: ['tote', 0, 'rings'] }], ['nomad', 0x6a8894, 0xa4957c, { bag: ['pack', 0x2e2f33] }], ['nomad', 0xd7a65e, 0x36404c, {}]);
for (const n in BODY) CLOTH[n] = CLOTH[BODY[n]];
/** Staff of the better shops: all in black, or nearly. */
for (const n in FITS) FITS[n].push(['house', /_(19|21)$|^Thobe/.test(n) ? COAL : BLACK, BLACK, /_(19|21)$|^Thobe/.test(n) ? { scarf: WHITE } : /^Scarf|^Female_Adult_06/.test(n) ? { scarf: 0x55504c } : {}]);
/** Figures in the uniform of a trade, who stand where it is practised: callers of stand() in people.js ask for the trade. */
export const TRADES = {
  Medical_Female_02: 'doctor', Medical_Male_01: 'doctor', Medical_Male_03: 'doctor', Chef_Female_01: 'chef', Police_01: 'police', Police_02: 'police', Guard_Male_01: 'guard', Guard_Female_01: 'guard', Construction_Male_03: 'builder', Construction_Male_08: 'builder', Construction_Male_07: 'builder',
};
