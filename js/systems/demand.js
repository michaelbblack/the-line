// Demand over the day: the one source for how busy the trains, the lifts and the
// boulevards are at a given in-world hour. Pure arithmetic, no scene and no state,
// so a still taken at t=8 is the same every time. The world has a day of the year
// but no day of the week, so every day is a working day.
//
// Given:   9,000,000 residents in 170 km; 1215 cores 140 m apart; 49 stations.
// Assumed: everything marked "assumed" below. Change a number here and the trains,
//          platforms, lifts, signs and the Time panel all follow.

const bump = (h, centre, width) => { let d = Math.abs(h - centre) % 24; if (d > 12) d = 24 - d; const q = d / width; return Math.exp(-q * q); };
const sum = (h, base, parts) => { let v = base; for (const [c, w, a] of parts) v += a * bump(h, c, w); return v; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// [centre hour, width in hours, height]. Widths are 1/e half-widths, so a rush of width 1.05 is about 2.5 h long.
const RAIL_PARTS = [[8.1, 1.05, .97], [12.9, .9, .22], [18.0, 1.3, .80], [21.3, 1.4, .16], [13.5, 4.0, .28]];
const LIFT_PARTS = [[8.0, 1.0, .95], [12.8, .85, .50], [18.0, 1.35, .78], [21.0, 1.5, .22], [13.5, 4.3, .30]];
const RAIL_BASE = .03, LIFT_BASE = .035;
// the railway is sized by its busiest hour, the lifts by their busiest five minutes
const RAIL_NORM = (() => { let best = 0; for (let h = 6; h < 10; h += .05) { let s = 0; for (let i = 0; i < 20; i++) s += sum(h + i * .05, RAIL_BASE, RAIL_PARTS); best = Math.max(best, s / 20); } return best; })();
const LIFT_NORM = (() => { let best = 0; for (let h = 6; h < 10; h += .02) best = Math.max(best, sum(h, LIFT_BASE, LIFT_PARTS)); return best; })();

/** Rail boardings now, as a share of the average rate over the busiest hour (so it tops out a little above 1). */
export const rail = h => sum(h, RAIL_BASE, RAIL_PARTS) / RAIL_NORM;
/** Lift boardings now, as a share of the busiest five minutes (0..1). Lunch is a real second peak here: short trips. */
export const lifts = h => sum(h, LIFT_BASE, LIFT_PARTS) / LIFT_NORM;
// People on foot, as a share of the fullest boulevard: the evening stroll is the busiest, rushes and lunch show.
const STREET = [[0, .3], [2, .08], [5, .08], [6.5, .3], [7.4, .7], [8.2, .85], [9.5, .72], [11.5, .7], [12.4, .86], [13.2, .88], [14, .783], [16, .95], [18.5, 1], [21, 1], [23, .5], [24, .3]];
export function foot(h) { h = ((h % 24) + 24) % 24; for (let i = 1; i < STREET.length; i++) if (h <= STREET[i][0]) { const [a, u] = STREET[i - 1], [b, v] = STREET[i]; return u + (v - u) * (h - a) / (b - a); } return STREET[0][1]; }

const toWork = h => bump(h, 8.1, 1.3) - bump(h, 18.0, 1.5);      // +1 in the morning rush, -1 in the evening one
/** Share of lift riders going down: 70% in the morning (homes empty towards the floor and the station), 30% in the evening, even at lunch. Assumed. */
export const liftsDown = h => .5 + .2 * toWork(h);
/** Share of rail riders heading for the coast: 55% in the morning, 45% in the evening. Assumed: a line has no centre, the port end has more work. */
export const railToCoast = h => .5 + .05 * toWork(h);

/** Short name of the part of the day. */
export function period(h) {
  h = ((h % 24) + 24) % 24;
  return h >= 7 && h < 9.5 ? 'Morning rush' : h >= 12 && h < 14 ? 'Lunch' : h >= 17 && h < 19.5 ? 'Evening rush' : h >= 22.5 || h < 5.5 ? 'Night' : 'Off-peak';
}

/* ---------------------------------------------------------------- the railway
 * 9,000,000 residents x 1 rail trip a day each x 11% of the day's trips in the busiest hour = 1,000,000 boardings an hour:
 * that is the figure the railway is sized by. The curve above is sharper than that premise: added up over the day it
 * gives 7.3 million boardings (0.8 a resident), with 14% of them in the busiest hour. RAIL_DAY below is that sum, and
 * the Time panel states it.
 * (A check from the other side: 60% of residents work or study, half of those leave their own neighbourhood by rail,
 *  45% of a 2.5 hour rush falls in its busiest hour, plus a tenth for other trips: 1.3 million. Same order.)
 * Riders past a point, each way = boardings x average trip / length / 2 = 1,000,000 x 15 / 170 / 2 = 44,100 an hour.
 * Trip lengths assumed exponential with a 15 km mean. The 9 express stations are 21 km apart, so an express only pays
 * beyond about 40 km: 7% of riders, who make 25% of the passenger-km and about 20% of the flow past a point.
 * A car as modelled is 25 x 3.4 m with 76 seats and about 37 m2 to stand on: 76 + 37 x 6 = 298 at crush, 2,384 a train.
 * Trains are added until seats are 85% full, down to the shortest headway the signalling allows with a 45 s stop:
 * 2 minutes on the local tracks (350 km/h), 2.5 on the express (500 km/h). Never fewer than four an hour.
 * Those loads are for the long middle of the line. A train starts empty: it leaves its first station with that
 * station's boarders only (one station's boarders are 170 / (49 x 15) = 23% of a through load), and the rest builds up
 * as 1 - exp(-distance / average trip), over 15 km for the locals and 55 km (40 + 15) for the expresses.
 * At a terminus both tracks of a pair leave the same way and share the station's riders evenly.
 */
export const RAIL = {
  peakHour: 1e6, tripKm: 15, lineKm: 170, stations: 49, expressStations: 9, expressRiders: .07, expressFlow: .20, expressFromKm: 40,
  cars: 8, seats: 76, standArea: 37, crushPerM2: 6, seatTarget: .85, minHeadway: { local: 120, express: 150 }, maxHeadway: 900,
  doors: 16, stand: 45, perDoorPerSecond: 2,
};
const CRUSH_CAR = RAIL.seats + RAIL.standArea * RAIL.crushPerM2;
/** Boardings over the whole day that the curve adds up to. */
export const RAIL_DAY = (() => { let s = 0; for (let i = 0; i < 1440; i++) s += rail((i + .5) / 60); return s / 60 * RAIL.peakHour; })();
const out = { headway: 0, perTrain: 0, perCar: 0, seated: 0, standing: 0, perM2: 0, ofCrush: 0, flow: 0, fill: 1, capacity: 0, boardPerTrain: 0, perDoor: 0, left: 0, word: '' };
/**
 * Service on one track at hour h. express: the express pair; toCoast: the seaward track. The returned object is reused.
 * flow: riders an hour past a point on this track; capacity: the same at crush and the shortest headway;
 * perDoor: people waiting at each train door when it arrives; left: share of them the train cannot take.
 * runKm: how far the train has come from its first station when it leaves this one (default: the middle of the line,
 * a full through load); fill: the share of a through load it then carries. turnback: a terminus, where both tracks of
 * the pair leave the same way.
 */
export function railAt(h, express, toCoast, expressStation = true, o = out, runKm = Infinity, turnback = false) {
  const rate = rail(h), dir = toCoast ? railToCoast(h) : 1 - railToCoast(h), kind = express ? 'express' : 'local';
  const through = RAIL.peakHour * rate * RAIL.tripKm / RAIL.lineKm * dir * (express ? RAIL.expressFlow : 1 - RAIL.expressFlow);
  // the timetable is set by the busiest stretch: the same trains run the whole line
  const tph = clamp(through / (RAIL.cars * RAIL.seats * RAIL.seatTarget), 3600 / RAIL.maxHeadway, 3600 / RAIL.minHeadway[kind]);
  const boardHour = RAIL.peakHour * rate * (turnback ? .5 : dir) * (express ? RAIL.expressRiders / RAIL.expressStations : 1 / RAIL.stations);
  const fill = 1 - (1 - Math.min(1, boardHour / through)) * Math.exp(-runKm / (express ? RAIL.tripKm + RAIL.expressFromKm : RAIL.tripKm)), flow = through * fill;
  const perCar = flow / tph / RAIL.cars, board = boardHour / tph;
  o.flow = flow; o.fill = fill; o.headway = 3600 / tph; o.perTrain = flow / tph; o.perCar = Math.min(perCar, CRUSH_CAR); o.seated = Math.min(perCar, RAIL.seats); o.standing = Math.max(0, o.perCar - RAIL.seats);
  o.perM2 = o.standing / RAIL.standArea; o.ofCrush = perCar / CRUSH_CAR; o.capacity = 3600 / RAIL.minHeadway[kind] * RAIL.cars * CRUSH_CAR;
  o.boardPerTrain = express && !expressStation ? 0 : board; o.perDoor = o.boardPerTrain / RAIL.doors; o.left = Math.max(0, 1 - 1 / Math.max(o.ofCrush, 1e-6));
  o.word = o.ofCrush > 1 ? 'Over capacity' : o.perM2 > 3.5 ? 'Crush' : o.perM2 > 2 ? 'Packed' : o.standing > 1 ? 'Standing' : perCar > RAIL.seats * .6 ? 'Few seats' : 'Seats free';
  return o;
}

/* ---------------------------------------------------------------- the lifts
 * 9,000,000 / 1215 cores = 7,400 residents to a core, 3,700 to each side of the canyon.
 * Busiest five minutes: 7% of them want a lift (the usual design figure for housing; every trip here changes level): 259.
 * As modelled each side has 4 shafts with 2 cabins each: 8 cabins of 2.6 x 2.4 m, 14 people at 2.5 per m2.
 * A round trip of 250 m each way at 10 m/s with four stops takes about 125 s, so 8 x 14 x 300 / 125 = 269 in five minutes.
 * 259 / 269 = 96%: the morning peak is carried only if every cabin leaves full. (A designer wanting half-minute waits
 * would run at about 60% and fit 25 to 30 cabins per core, twice what is here.)
 * Off the peak a cabin answers single calls: at least 1.5 people a trip, a round trip as short as a minute, and the
 * cabins nobody needs stand open at a lobby.
 */
export const LIFTS = { perSide: 9e6 / 1215 / 2, fiveMinShare: .07, cars: 8, carLoad: 14, roundTrip: 125, shortTrip: 60, levels: 5 };
const lo = { demand: 0, capacity: 0, use: 0, moving: 0, load: 0, wait: 0, queue: 0, interval: 0 };
/**
 * One side of one core at hour h. ground: the lobby on the canyon floor (or the station), else a lobby on a deck.
 * demand, capacity: people per five minutes; use: demand / capacity; moving: share of cabins on the move (the rest stand
 * open at a lobby); load: people in a cabin that is moving; interval, wait: seconds; queue: people waiting at this lobby.
 */
export function liftsAt(h, ground = false, o = lo) {
  const L = LIFTS, demand = L.perSide * L.fiveMinShare * lifts(h), capacity = L.cars * L.carLoad * 300 / L.roundTrip, use = demand / capacity, down = liftsDown(h);
  const load = clamp(L.carLoad * use, 1.5, L.carLoad), trip = L.shortTrip + (L.roundTrip - L.shortTrip) * load / L.carLoad;
  const moving = clamp(demand / load * trip / (L.cars * 300), 1 / L.cars, 1), u = Math.min(.97, use);
  // a cabin passes every roundTrip / cars seconds; on a deck it stops at about 3 of the 5 lobbies with room to spare
  const interval = L.roundTrip / L.cars * (ground ? 1 : L.levels / 3);
  // half an interval, plus the queueing delay of people who arrive at random and leave fourteen at a time (Kingman's formula)
  const wait = interval * (.5 + u / (1 - u) / (2 * L.carLoad));
  // share of the core's boardings made at this lobby: those going down board on the five decks; of those going up, four in
  // five start at the ground and the rest move between decks. Ground plus five decks add up to 1.
  const here = ground ? (1 - down) * .8 : (down + (1 - down) * .2) / L.levels;
  o.demand = demand; o.capacity = capacity; o.use = use; o.moving = moving; o.load = load; o.interval = interval; o.wait = wait; o.queue = demand / 300 * here * wait + Math.max(0, use - 1) * demand * here * 2;
  return o;
}

const whole = v => Math.round(v).toLocaleString('en-GB'), mmss = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** The arithmetic for the hour, as short lines for a panel: [label, figure, working]. */
export function summary(h) {
  const busy = railToCoast(h) >= .5, a = { ...railAt(h, false, busy) }, e = { ...railAt(h, true, busy) }, first = { ...railAt(h, false, busy, true, out, 0, true) }, l = { ...liftsAt(h, false) }, r = rail(h);
  return [
    ['Rail demand', `${whole(RAIL.peakHour * r)} boardings an hour`, `${whole(RAIL.peakHour * r * RAIL.tripKm / RAIL.lineKm / 2)} past a point mid-line each way (x ${RAIL.tripKm} km / ${RAIL.lineKm} km / 2). The whole day adds up to ${(RAIL_DAY / 1e6).toFixed(1)} million boardings, ${(RAIL_DAY / 9e6).toFixed(1)} a resident, ${Math.round(RAIL.peakHour / RAIL_DAY * 100)}% of them in the busiest hour`],
    ['Local trains', `every ${mmss(a.headway)}, ${whole(a.perCar)} to a car mid-line`, `${whole(a.flow)} an hour on the busier track; at crush and every ${mmss(RAIL.minHeadway.local)} the track carries ${whole(a.capacity)}: ${Math.round(a.flow / a.capacity * 100)}% of that. Each train is at ${Math.round(a.ofCrush * 100)}% of crush: ${RAIL.seats} seats, ${whole(a.standing)} standing. ${whole(a.perDoor)} waiting at each door. A train leaves a terminus with ${whole(first.perCar)} to a car and fills over the first 30 km`],
    ['Express', `every ${mmss(e.headway)}, ${whole(e.perCar)} to a car`, `${whole(e.flow)} an hour of the ${whole(e.capacity)} the track could carry: ${Math.round(e.flow / e.capacity * 100)}%. Each train is at ${Math.round(e.ofCrush * 100)}% of crush`],
    ['Lifts', `${Math.round(l.use * 100)}% of what they can carry`, `${whole(l.demand)} people in five minutes at each core side; 8 cabins of 14 move ${whole(l.capacity)}. About ${whole(l.load)} to a cabin, ${mmss(l.wait)} wait, ${whole(l.queue)} queueing on each deck`],
  ];
}
