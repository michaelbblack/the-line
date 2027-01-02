// The identity of places along the 170 km: one source for the map, the Places menu and
// any module that wants to know where it is. Pure data and arithmetic, no scene, no state.
// It imports config.js only, so layout.js and every world module may import it.
//
// Everything here describes what the model really holds (surveyed from the code, 2027-01-01).
// status is 'built' for all of it today; 'reserved' is for bays set aside before a district is
// built (the map draws those dashed), as the luxury quarter was until world/luxury.js was made.
//
// Units. X is the absolute position in metres (bay i is centred on X = i * BAY). km is the
// distance from the coast end of the building, (X - X_WEST) / 1000, as the map shows it.
// level: 0 canyon floor, 1-4 the decks, 5 the roof, -1 the railway, null for a place that
// spans levels or lies outside. side: -1 north (z < 0), 1 south (z > 0), 0 both or the middle.
// Angles are degrees as in places.js: yaw 0 looks inland, 90 looks south.
//
// What is real and what is ours. The order of landscapes and the ground heights come from
// the survey used in world/exterior-geo.js (heights are of the real ground above the sea; the
// model keeps the building on one level). The names are our own plain names, except
// "Hidden Marina", which the brief uses.
import { BAY, BAYS, MODULE, X_WEST, X_EAST, GATE_BAYS, HARBOUR_BAYS, STATION_BAYS, SHUTTLE_EVERY, RAIL_Y, FACE, isExpress } from './config.js';

/** Distance from the coast in kilometres. */
export const kmOf = X => (X - X_WEST) / 1000;
const west = bay => bay * BAY - BAY / 2, round = (v, n = 100) => Math.round(v * n) / n;
const span = (b0, b1) => ({ bays: [b0, b1], x0: west(b0), x1: west(b1 + 1), km0: round(kmOf(west(b0))), km1: round(kmOf(west(b1 + 1))) });
const reach = (x0, x1) => ({ bays: null, x0, x1, km0: round(kmOf(x0)), km1: round(kmOf(x1)) });

// ------------------------------------------------------------------ regions
// A partition of the whole length, cut on bay edges. colour is one of the map's own inks
// (css/style.css); token is its custom property. ground: lowest and highest real ground in
// the stretch, metres above the sea. built: what is hand-made there today. The Landing, The Scarp and
// East End are the standard city, twelve bay variants; the others have designs of their own (THEMES in layout.js,
// where the last 42 bays of the Wadi Ranges are The Seat and Midway Park). Everywhere a lift core every
// 140 m, a shuttle stop every 840 m on levels 1-4, a station every 3.5 km, the open roof.
const region = (id, name, b0, b1, token, colour, ground, character, see, built) => ({ id, name, ...span(b0, b1), token, colour, ground, character, see, built });
export const REGIONS = [
  region('harbour', 'Harbour Mouth', 0, 8, '--water', '#3d7f97', [18, 43],
    'The sea end: the building opens as a gateway 400 m high and the canyon floor is a harbour.',
    ['the gateway ribs and the Lantern hung between them', 'yachts, the liner and the water taxi at the quays', 'the canal, two crescent moles and a lagoon outside'],
    ['Hidden Marina (gateway, Lantern, harbour, canal, outer basin)', 'Hidden Marina station (express)']),
  region('landing', 'The Landing', 9, 71, '--you', '#0b7a57', [10, 41],
    'The first city modules behind the harbour, where every district drawn by hand stands.',
    ['the three hand-designed districts and the opening views', 'tan knolls, a rock outcrop between km 6 and 10, the sea two or three kilometres to the south'],
    ['Lantern Row, the luxury shopping street', 'The Stadium, in the roof of the city', 'Anwar Parade, the commercial blocks', 'The Basins', 'The Shore', 'Water Parasols', 'the first shade roof outside the south wall']),
  region('frames', 'The Long Frames', 72, 189, '--steel', '#8fa3a8', [17, 33],
    'Beyond the first modules the city changes character for the first time: the walls are laid in long horizontal boxes, homes for the most part, pushed in and pulled out like drawers, with a dark slot behind every lip.',
    ['long rows of homes one above another, each at a depth of its own', 'quiet walls with few openings between them', 'pale gravel plain outside, the gulf to the south, low ranges far off'],
    ['eighteen building designs of its own', 'the gate of seven hollow beams at km 10']),
  region('tide', 'The Tidewater', 190, 307, '--water', '#3d7f97', [6, 33],
    'Inland of the harbour quarter the gulf comes closest here. Indoors the walls stand upright: slender pillars side by side in clusters, each to a height of its own.',
    ['clusters of square pillars from above the shops to the next deck', 'low, broad rows of homes under a terrace', 'the sea on the south side, closest (about 1 km) near km 39 where the ground is almost at sea level', 'braided wadi beds and stray dune fields outside'],
    ['seventeen building designs of its own']),
  region('foothills', 'Red Foothills', 308, 457, '--rock', '#a98a6c', [34, 170],
    'The plain gives way to brown-red granite and the ground starts to climb. Inside, the two walls are unlike: folded metal under one broken ridge on the north, tall fluted stone with ivy on the south.',
    ['deep metal noses over the walks, with long low lines of light in the folds at night', 'here and there the two sides changing places at a lift core', 'granite rising out of flat wadi floors', 'crags closing on the wall from km 55', 'the last of the gulf falling behind near km 64'],
    ['sixteen building designs of its own']),
  region('ranges', 'Wadi Ranges', 458, 607, '--soft', '#55625f', [156, 275],
    'All granite: broken ranges 450 to 700 m high with a pale wadi between rock and mirror. Up to km 79 the city is tall sheets of nearly black glass, narrow masses parted by deep slots, and winter gardens with trees standing storey over storey.',
    ['glass fronts eight to twenty storeys high', 'jointed crags, spurs and bays beside the wall', 'black dolerite dykes across the granite', 'the ranges doubled in the glass'],
    ['fifteen building designs of its own up to km 79', 'The Seat, the government quarter', 'Midway Park']),
  region('crags', 'High Crags', 608, 807, '--ink', '#18211f', [254, 618],
    'The mountain stretch: ranges up to 900 m crowd both walls, and inside, granite stands in the face of the city.',
    ['twelve building designs of its own in granite, slate, rusted copper and charred larch', 'crags rising from the garden to the roof between the shops, lit from their feet at night', 'juniper, maple and moss, and weathered stacks beside the stream', 'the wadi between rock and mirror at km 92 to 94', 'boulders and scree at the foot of the glass', 'the wall shading the wadi in the morning, the rock lit above it'],
    ['a named threshold at either end, km 85 and km 113', 'four named viewpoints inside near km 85.6, three outside the walls at km 92.3 to 93.8']),
  region('scarp', 'The Scarp', 808, 914, '--rock', '#a98a6c', [678, 1300],
    'The real ground climbs 600 m in eight kilometres to the rim of the plateau.',
    ['the last high granite, falling away to the east', 'the first long dunes of orange sand', 'the steepest real ground on the route, drawn on the long section of the map'],
    []),
  region('plateau', 'Dune Plateau', 915, 1129, '--sun', '#e2b13c', [1052, 1230],
    'A high plateau of orange sand: long wind-drawn dunes and low dark mesas. Indoors the sand comes in too.',
    ['dunes to the horizon on both sides', 'mesas 200 m high, far apart', 'the emptiest mirror: sand and sky'],
    ['twelve building designs of its own in lime plaster, rammed earth, sandstone and aged brass', 'earth walls worn smooth as if by the wind, between the shops and up through the decks', 'date palms on raked sand, with wind towers among them, on the canyon floor', 'striped and woven sails across the canyon, pierced timber screens before the windows']),
  region('east', 'East End', 1130, BAYS - 1, '--steel', '#8fa3a8', [1151, 1309],
    'Rock returns through the sand and the building stops at a plain sheet of glass.',
    ['dark outcrops standing in sand', 'the flat east wall across the whole section', 'the last station and the last shuttle stop'],
    ['Eastern Terminus (express)', 'the east wall']),
];

// ------------------------------------------------------------------ the luxury quarter (world/luxury.js)
// Level 2, north side, bays 10-12: the first three ordinary bays but one behind the harbour.
// Why here. Cruise visitors land at the quays (bays 3-8); the level 2 deck runs on unbroken
// above the harbour, the north-side shuttle runs inland from the stop in bay 3 to the stop in
// bay 9, and the Lantern hangs at this height at the west end of the view. Bay 9 keeps its
// shuttle stop and is left alone. On this level and side bays 10-12 have no gallery cut
// through the building (layout.js portals), no hero district (24-26, 34-36, 40-42) and no
// station (bays 5 and 30). The south side of bay 12 has a gallery: it is across the canyon.
// What stands there: ten invented maisons, each with a facade of its own, as a skin in front of
// the ordinary boulevard frontage (14 m high at |z| = 44), in four runs between the lift cores.
// The lobbies (|x| < 11 of each core, 36 < |z| < 44) stay clear.
const LUX_BAYS = [10, 11, 12], LUX_LEVEL = 2, LUX_SIDE = -1, LOBBY = 11;
export const LUXURY = {
  id: 'luxury', name: 'Lantern Row', status: 'built',
  ...span(LUX_BAYS[0], LUX_BAYS[2]),                       // x0 1330, x1 1750: 420 m
  bayList: LUX_BAYS, level: LUX_LEVEL, side: LUX_SIDE, y: LUX_LEVEL * 100,
  faceZ: LUX_SIDE * FACE,                                  // the building line the facades stand on
  height: 14,                                              // clear frontage height: the masses above jut out over the boulevard from here up
  /** Runs of frontage in absolute X, between the lift lobbies: 59, 118, 118 and 59 m. */
  frontage: [[west(10), 10 * BAY - LOBBY], [10 * BAY + LOBBY, 11 * BAY - LOBBY], [11 * BAY + LOBBY, 12 * BAY - LOBBY], [12 * BAY + LOBBY, west(13)]],
  /** Lift lobbies to keep clear, absolute X. */
  lobbies: LUX_BAYS.map(i => [i * BAY - LOBBY, i * BAY + LOBBY]),
  /** Where a visitor arrives: the lift lobby of bay 10, looking inland along the frontage. */
  arrival: { X: 10 * BAY, y: LUX_LEVEL * 100, z: -37, yaw: -14, pitch: 4 },
  /** The nearest shuttle stop on this level and side is in this bay (north side pods run inland). */
  shuttleBay: 9,
};
/** True in the bays, on the level and on the side the luxury quarter stands on. side: sign of z. */
export const inLuxury = (bay, level, side) => bay >= LUX_BAYS[0] && bay <= LUX_BAYS[2] && level === LUX_LEVEL && side === LUX_SIDE;

// ------------------------------------------------------------------ districts
// place: the id of an entry in places.js (travel({ place })) when one exists; target is the
// same arrival point written out, or a point of our own where no place exists.
const at = (X, y, z, yaw, pitch = 0, mode) => mode ? { X, y, z, yaw, pitch, mode } : { X, y, z, yaw, pitch };
const D = (id, name, type, where, level, side, text, place, target, more) => ({ id, name, type, status: 'built', ...where, level, side, text, place, target, ...more });

const named = [
  // outside the west end
  D('lagoon', 'West Lagoon', 'lagoon', reach(-2600, X_WEST), null, -1,
    'A crescent of shallow water round an islet, below the north wall, with the canal running out to sea beside it.', 'lagoon', at(-1250, 190, -2050, 48, -7, 'drone')),
  D('moles', 'Crescent Moles', 'harbour', reach(-1000, -112), 0, 0,
    'The outer basin: two curved piers with canopies, palms and moored boats.', 'crescents', at(-690, 190, 250, -26, -14, 'drone')),
  // Hidden Marina
  D('gateway', 'Hidden Marina: the gateway', 'gateway', span(0, GATE_BAYS - 1), null, 0,
    'A nave of stone ribs, open to the sea and tall enough for a liner.', 'gateway', at(-610, 12, 40, -3, 19, 'drone')),
  D('lantern', 'The Lantern', 'landmark', reach(30, 30), null, 0,
    'A thirty-storey tower hung upside down from the ribs, its lamp room 270 m above the water.', 'chandelier', at(176, 300, 26, 188, 6, 'drone')),
  D('harbour', 'Hidden Marina: the harbour', 'harbour', span(GATE_BAYS, HARBOUR_BAYS - 1), 0, 0,
    'Quays inside the building at the canyon floor, with yachts, the liner on the north quay and a water taxi.', 'quay', at(700, 0, 78, 197, 14)),
  // the city
  D('luxury', LUXURY.name, 'luxury quarter', span(LUX_BAYS[0], LUX_BAYS[2]), LUX_LEVEL, LUX_SIDE,
    'The luxury shopping street: ten maisons, each behind a facade of its own design, along 420 m of boulevard 200 m up on the north side, one shuttle stop inland from the harbour.',
    'luxury', at(LUXURY.x0 + 67, LUXURY.y, -36.5, -15, 7)),                    // the view world/luxury.js gives the Places menu
  D('stadium', 'The Stadium', 'sports ground', span(15, 17), null, 0,
    'A football ground of 46,000 seats in the top 90 metres of the city, its pitch 416 m up. The roof is cracked like dry ground and the cracks have filled with crystal; the same pattern runs through the seats below. Steps climb to it from the level 4 boulevards at both ends.', 'stadium', at(1990, 810, 225, -42, -46)),      // world/stadium.js
  D('parade', 'Anwar Parade', 'commercial quarter', span(20, 22), 3, 0,
    'Three blocks of boulevard given over to shops: screens, slogans, creators selling their own brands, shops to walk into behind every lit sign, and at the east end Maxland, the theme park of a creator. Smaller doses of the same turn up all along the city.', 'parade', at(2812, 300, -36.7, -9, 7)),      // world/strip.js
  D('garden', 'The Basins', 'garden', span(24, 26), null, 0,
    'Round hanging gardens on six tall stems, with pools, curved bridges and stepped water, from the forest to the roof.', 'garden', at(3512, 400, -31, 26, 7)),
  D('park', 'The Shore', 'park', span(34, 36), 3, 1,
    'Terraced parkland under three fan vaults, stepping down to a sheet of water at a window on the desert.', 'park', at(4946, 295.3, 84, 186, 15)),
  D('falls', 'Water Parasols', 'falls', span(40, 42), 3, 1,
    'Trumpet-shaped dishes that pour water from one to the next, above stepped basins and a half-moon pool.', 'falls', at(5841, 316, 11, 157, 15)),
  // the ordinary city, at the places the menu opens on
  D('boulevard', 'Boulevard, 300 m up', 'boulevard', reach(3010, 3010), 3, 1,
    'An ordinary boulevard at mid height in mid afternoon: the standard city at its best.', 'boulevard', at(3010, 300, 28, -14, 4)),
  D('gallery', 'Gallery facing the desert', 'gallery', reach(3118, 3142), 3, 1,
    'A public gallery cut through the building to the outer glass. Most bays have one or two.', 'gallery', at(3127.2, 300, 91.9, 53, -5)),
  D('shuttle', 'Shuttle stop', 'shuttle stop', reach(27 * BAY, 27 * BAY), 2, 1,
    'One of 202 stops of the guideway shuttles, in every sixth bay on levels 1 to 4.', 'shuttle', at(3820, 200, 37, -35, 8)),
  D('shade', 'Shade roof', 'outlook', reach(4718.5, 4718.5), null, 1,
    'A folded roof on timber posts in the desert, 600 m south of the wall.', 'dusk', at(4718.5, 7.8, 699, -45, 9)),
  // the mountains
  D('seat', 'The Seat', 'government quarter', span(566, 581), 2, 0,
    'Where the city is governed, near the middle of the line: the Governor\'s House, the Grand Mosque and the House of Justice round one square, the Economic Zone Authority, the Council and the municipality, one-stop counters for residents, and the centre that runs water, power, rescue and the borders. Officials live on the levels above.', 'seat-square', at(573 * BAY + 48, 200, 14, -62, 14)),      // world/seat.js
  D('midway', 'Midway Park', 'great park', span(582, 607), 4, 0,
    'The central park, 3.6 km long and as wide as the city. Nothing is built above it: woods, a lake with a bowed bridge, a great lawn, a lotus pond and a cherry walk, 400 m up under open sky between the glass walls.', 'midway', at(582 * BAY - 70 + 1008, 400, 9, -4, 4)),      // world/midway.js
  D('longtable', 'The Long Table', 'nomad quarter', span(61, 63), 3, -1,
    'Where people from abroad who work from a laptop end up: cafe tables by a coffee house, nearly every chair taken by day, backpacks on the floor. There are forty such quarters, about one every four kilometres; this is one of the first.', null, at(8660, 300, -34, -62, -3)),
  D('wadi', 'Wadi between rock and mirror', 'outlook', reach(92250, 93760), null, 0,
    'The pale wadi at the foot of the glass, between granite crags and their reflection.', 'crags', at(92927, -.4, 366, -9, 2)),
  // the whole length
  D('roof', 'Open roof', 'roof', span(0, BAYS - 1), 5, 0,
    'A roof garden 200 m wide in full sun and wind, on every bay from the gateway to the east wall.', 'roof', at(3042, 500, 26.6, -36, -16)),
  D('eastwall', 'East wall', 'landmark', reach(X_EAST, X_EAST), null, 0,
    'The end of the building: one plain sheet of glass across the whole section.', null, null),
];

// Railway stations: 49, every 25 bays from bay 5; every sixth is an express station. Named as the platform
// signs name them. The platforms are 48 m below the canyon floor; the target is the island platform.
// On the canyon floor the way down is a head-house 21 to 41.5 m inland of the core on the south side and
// the same distance seaward on the north side; at Hidden Marina, where the floor is water, by lift only.
const LAST = STATION_BAYS.length - 1;
const stations = STATION_BAYS.map((bay, n) => D('station-' + (n + 1),
  n === 0 ? 'Hidden Marina station' : n === LAST ? 'Eastern Terminus' : 'Station ' + (n + 1), 'station', reach(bay * BAY, bay * BAY), -1, 0,
  isExpress(bay) ? 'Express and local trains, with the lift transfer hall above the platforms.' : 'Local trains, with the lift transfer hall above the platforms.',
  n === 0 ? 'station' : null, at(bay * BAY - 6, RAIL_Y, 8.6, 5, 4), { bay, n, express: isExpress(bay) }));

/** Every named place, ordered from the coast inland by its western end. */
export const DISTRICTS = [...named, ...stations].sort((a, b) => a.x0 - b.x0 || a.x1 - b.x1);
for (const d of DISTRICTS) d.region = d.id === 'roof' ? null : REGIONS[regionIndex((d.x0 + d.x1) / 2)].id;      // the roof runs through them all

/** Repeating things that are not listed one by one. */
export const NETWORK = {
  rail: { stations: STATION_BAYS.length, express: STATION_BAYS.filter(isExpress).length, everyBays: 25, firstBay: 5, y: RAIL_Y },
  shuttle: { stops: Math.floor((BAYS - 4) / SHUTTLE_EVERY) + 1, everyBays: SHUTTLE_EVERY, firstBay: 3, levels: [1, 2, 3, 4] },
  lifts: { cores: BAYS - GATE_BAYS, everyMetres: BAY },
  // Open-air class terraces (world/school.js): one in every 800 m module behind the harbour, on a plaza bridge of
  // levels 1-4 where the module has one free, otherwise on the roof. Where each stands is worked out from the
  // module number by site.fn in site.module (a path from js/), which a map may load to draw them one by one.
  school: { terraces: Math.ceil((X_EAST - X_WEST) / MODULE) - 1, everyMetres: MODULE, firstModule: 2, levels: [1, 2, 3, 4, 5], name: 'Class terrace',
    text: 'An open-air class: a lawn under shade masts where children sit round their teacher.', site: { module: 'world/school-plan.js', fn: 'schoolOf' } },
};

// ------------------------------------------------------------------ lookups
function regionIndex(X) {
  if (X < REGIONS[0].x1) return 0;
  for (let i = 1; i < REGIONS.length; i++) if (X < REGIONS[i].x1) return i;
  return REGIONS.length - 1;
}
/** The region at absolute X. Positions beyond either end belong to the end regions. */
export const regionAt = X => REGIONS[regionIndex(X)];
/** Metres along the line from X to a district: 0 inside its range. */
export const distanceTo = (d, X) => X < d.x0 ? d.x0 - X : X > d.x1 ? X - d.x1 : 0;
/**
 * Districts within `range` metres of X along the line, nearest first. Fills and returns `out`
 * (pass your own array to avoid a new one each call). type: keep only that type; 'named' leaves out the stations.
 */
export function districtsNear(X, range = 1000, out = [], type = null) {
  out.length = 0;
  for (let i = 0; i < DISTRICTS.length; i++) {
    const d = DISTRICTS[i]; if (d.x0 - X > range) break;      // sorted by x0: nothing farther on can be in range
    if (X - d.x1 > range || (type === 'named' ? d.type === 'station' : type && d.type !== type)) continue;
    let n = out.length; const far = distanceTo(d, X);
    while (n > 0 && distanceTo(out[n - 1], X) > far) { out[n] = out[n - 1]; n--; }
    out[n] = d;
  }
  return out;
}
/** A district by id, or null. */
export const districtById = id => DISTRICTS.find(d => d.id === id) ?? null;
