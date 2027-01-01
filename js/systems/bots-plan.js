// Where the city's machines are and how they move. Pure arithmetic (no three.js), so a
// node script can ask the same questions as the page. Everything is a function of the
// bay, the level, the side and the clock: nothing is stored, so the whole 170 km is
// populated and a machine is in the same place whoever looks.
//
//  ground units   a beat in one half of a bay, out along one line of the boulevard and
//                 back along another, with a tight U-turn at each end
//  scouts         the same kind of beat in the canyon air just outside the balustrade,
//                 between the bridges, hovering at intervals
//  pads           a landing pad on a mast at the balustrade, here and there
//  couriers       fly pad to pad: lift, out to the lane in mid-canyon, climb, cruise,
//                 and the same in reverse; some routes join two levels, with a
//                 vertical climb in the lane beside the upper pad
import { BAY, BAYS, HARBOUR_BAYS, DECK_PITCH, hasShuttleStop } from '../config.js';
import { planOf, heroOf, cutOf } from '../layout.js';
import { hash } from '../core/rng.js';

export const PATROL = 0, SWEEPER = 1, CART = 2, SCOUT = 3, COURIER = 4;
// SALT shuffles who is where and T0 sets the fleet's clock; both were picked so that the opening views have machines in sight.
const SALT = 325, T0 = 2911;
const h01 = (a, b, c, d, e = 0) => hash(a, b, c, d, e + SALT) / 4294967296;
const wrapPi = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Bays with ordinary boulevards: not the gateway or the harbour, not a hand-made district. */
export const bayOk = i => i >= HARBOUR_BAYS && i < BAYS - 1 && !heroOf(i) && !cutOf(i);

/* ---------- beats ---------- */
const RAMP = 1.2;                                  // seconds to reach speed or to stop
// v: speed, every: metres between halts, dwell: seconds halted, vt: speed in the U-turn, pause: seconds before and after it
export const SPEC = [
  { v: .9, every: 12, dwell: 7, vt: .45, pause: .5 },      // patrol: walks its beat, stops to look round
  { v: .55, every: 400, dwell: 0, vt: .4, pause: .3 },     // sweeper: never stops
  { v: 1.5, every: 12, dwell: 9, vt: .5, pause: .6 },      // cart: waits at a door
  { v: 3.2, every: 34, dwell: 6.5, vt: 2.4, pause: .2 },   // scout
];
// The two lines of a beat as |z|, and the range the unit may use to steer round people. On the decks and the roof there are
// two corridors: the promenade between the benches at the balustrade and the guideway piers, and the paving in front of the shops.
const FLOOR = { a: 35.2, b: 36.25, lo: 34.75, hi: 37.5 }, PROM = { a: 28.05, b: 28.95, lo: 27.98, hi: 29.1 }, SHOPS = { a: 36.3, b: 37.35, lo: 35.9, hi: 37.75 }, ROOF = { a: 43.25, b: 44.3, lo: 42.95, hi: 45 };
// a sweeper's brushes reach .47 m to each side, so it keeps further from the benches at the balustrade and the planters of the floor
const FLOOR_W = { ...FLOOR, lo: 34.9 }, PROM_W = { ...PROM, a: 28.2, lo: 28.2 };
/** Half width and half length of each ground unit (the sweeper's with its brushes). */
export const HALF_W = [.3, .47, .37], HALF_L = [.32, .55, .55];
/** The corridor of one beat. At a shuttle stop the escalator stands on the promenade, so everything keeps to the shops. */
export const lanesOf = (i, k, side, slot, type = PATROL) => {
  const wide = type === SWEEPER;
  return k === 0 ? (wide ? FLOOR_W : FLOOR) : (k < 5 && hasShuttleStop(i)) || h01(i, k, side, slot, 14) > .62 ? (k === 5 ? ROOF : SHOPS) : wide ? PROM_W : PROM;
};
export const SCOUT_Z = [17.5, 21.5], SCOUT_DY = 3.6;      // clear of the planted upstands and the stop canopies (|z| >= 24.1)
const BEATS = [[-64, -39.5], [-37, -12], [12, 37], [39.5, 64]];   // four to a bay and side; the lift lobby in the middle stays empty
export const SLOTS = BEATS.length;

/**
 * A rest-to-rest run of `len` metres. Fills o.d (metres done) and o.v (speed now) after u seconds; returns its duration.
 */
function run(u, len, v, o, ramp = RAMP) {
  v = Math.min(v, len / ramp); const T = len / v + ramp;
  if (o) {
    if (u < ramp) { o.d = v * u * u / (2 * ramp); o.v = v * u / ramp; }
    else if (u < T - ramp) { o.d = v * (u - ramp / 2); o.v = v; }
    else { const w = Math.max(0, T - u); o.d = len - v * w * w / (2 * ramp); o.v = v * w / ramp; }
  }
  return T;
}
const seg = { d: 0, v: 0 };
/**
 * A beat: two straights of L metres joined by half circles of radius R. tau: the unit's own clock.
 * Fills o: u (along the straight, 0..L), w (across, 0..2R), a (heading, radians from +u towards +w),
 * v (speed), d (metres travelled, for the wheels), halt (0..1 through a halt, or -1), turn (0..1 through a U-turn, or -1),
 * rev (on a straight: how many seconds ago the unit was at this same spot going the other way on the other line; else -1).
 */
export function beat(tau, L, R, sp, o) {
  const n = Math.max(1, Math.round(L / sp.every)), sl = L / n, arc = Math.PI * R;
  const ts = run(0, sl, sp.v), tt = run(0, arc, sp.vt), half = n * ts + (n - 1) * sp.dwell + 2 * sp.pause + tt, loop = 2 * L + 2 * arc;
  let u = tau % (2 * half); if (u < 0) u += 2 * half;
  const laps = Math.floor(tau / (2 * half)), back = u >= half; if (back) u -= half;
  // a straight is the same run backwards (equal stages, equal halts), so turning round on the spot is a jump of the clock
  const straight = n * ts + (n - 1) * sp.dwell; o.rev = u < straight ? half - straight + 2 * u : -1;
  let d = 0; o.halt = o.turn = -1; o.v = 0;
  walk: {
    for (let i = 0; i < n; i++) {
      if (u < ts) { run(u, sl, sp.v, seg); d = i * sl + seg.d; o.v = seg.v; break walk; }
      u -= ts; const wait = i < n - 1 ? sp.dwell : sp.pause;
      if (u < wait) { d = (i + 1) * sl; if (i < n - 1) o.halt = u / wait; break walk; }
      u -= wait;
    }
    if (u < tt) { run(u, arc, sp.vt, seg); d = L + seg.d; o.v = seg.v; o.turn = seg.d / arc; } else d = L + arc;
  }
  o.d = laps * loop + (back ? L + arc : 0) + d;
  if (d <= L) { o.u = d; o.w = 0; o.a = 0; } else { const t = (d - L) / R; o.u = L + R * Math.sin(t); o.w = R - R * Math.cos(t); o.a = t; }
  if (back) { o.u = L - o.u; o.w = 2 * R - o.w; o.a += Math.PI; }
  return o;
}

/* ---------- what stands in each bay ---------- */
const bays = new Map();
const PAD_X = [-63, -49, -35, -21, 21, 35, 49, 63];       // between the benches and telescopes at the balustrade
export const PAD = { z: 25.5, mast: 26.2, top: 3.3, half: .62 };
/** { ok, pad[k*2+side01] -> bay-local x or NaN (levels 1-4), air[k*2], air[k*2+1] -> free stretch of canyon air on level k } */
export function bay(i) {
  let b = bays.get(i); if (b) return b;
  if (bays.size > 160) bays.clear();
  b = { i, ok: bayOk(i), pad: new Float32Array(10).fill(NaN), air: new Float32Array(12) };
  if (b.ok) {
    const p = planOf(i), stop = hasShuttleStop(i);
    for (let k = 1; k <= 5; k++) {
      const br = p.bridges.filter(q => q.level === k).map(q => [q.x - q.w / 2, q.x + q.w / 2]).sort((a, c) => a[0] - c[0]);
      // the longest stretch of air between the bridges of this level
      let x = -66, a = 0, c = 0; for (const [l, r] of [...br, [71, 72]]) { const e = Math.min(66, l - 5); if (e - x > c - a) { a = x; c = e; } x = Math.max(x, r + 5); }
      if (c - a > 90) { const m = (a + c) / 2; a = m - 45; c = m + 45; }
      b.air[k * 2] = a; b.air[k * 2 + 1] = c;
      if (k < 5 && !stop) for (let s = 0; s < 2; s++) {
        if (h01(i, k, s, 41) > .6) continue;
        const free = PAD_X.filter(q => br.every(([l, r]) => q < l - 10 || q > r + 10));
        if (free.length) b.pad[k * 2 + s] = free[hash(i, k, s, 42) % free.length];
      }
    }
  }
  bays.set(i, b); return b;
}
/** Absolute X of the pad on (bay, level, side), or NaN. */
export const padX = (i, k, side) => { if (i < 0 || i >= BAYS) return NaN; const x = bay(i).pad[k * 2 + (side > 0 ? 1 : 0)]; return x === x ? i * BAY + x : NaN; };

export const groundId = (i, k, side, slot) => ((i * 6 + k) * 2 + (side > 0 ? 1 : 0)) * 4 + slot;
/**
 * Ground unit `slot` (0..3, west to east) of (bay, level, side) at time t, or null when there is none.
 * share: 0..1, how much of the full fleet is out. Fills o: type, X, z, heading (radians, 0 = +x, towards +z), v, d, halt, turn, id, L.
 */
export function ground(i, k, side, slot, t, share, o, lag = 0) {
  const h = h01(i, k, side, slot, 11); if (h >= share) return null; t += T0;
  const type = h01(i, k, side, slot, 12); o.type = type < .42 ? PATROL : type < .7 ? SWEEPER : CART;
  const ln = lanesOf(i, k, side, slot, o.type), R = (ln.b - ln.a) / 2, x0 = BEATS[slot][0], x1 = BEATS[slot][1], L = x1 - x0 - 2 * R;
  beat(t + h01(i, k, side, slot, 13) * 4000 - lag, L, R, SPEC[o.type], o);
  o.X = i * BAY + x0 + R + o.u; o.z = side * (ln.a + o.w); o.heading = side * o.a; o.y = k * DECK_PITCH;
  o.id = groundId(i, k, side, slot); o.L = L; o.lane = ln;
  return o;
}
/** The beat (0..3) whose stretch of the bay holds bay-local x. */
export const slotAt = x => x < -38.25 ? 0 : x < 0 ? 1 : x < 38.25 ? 2 : 3;
/** Scout `slot` (0 or 1: a long stretch of air is two beats) of (bay, level 1..5, side), or null. Adds o.y, o.roll and o.pitch. */
export function scout(i, k, side, slot, t, share, o) {
  const b = bay(i); let a = b.air[k * 2], c = b.air[k * 2 + 1];
  if (c - a >= 56) { const m = (a + c) / 2; if (slot) a = m + 1.5; else c = m - 1.5; } else if (slot) return null;
  if (c - a < 26 || h01(i, k, side, 21 + slot * 7) >= share) return null; t += T0;
  const R = (SCOUT_Z[1] - SCOUT_Z[0]) / 2, L = c - a - 2 * R, sp = SPEC[SCOUT];
  beat(t + h01(i, k, side, 22 + slot * 7) * 4000, L, R, sp, o);
  o.type = SCOUT; o.X = i * BAY + a + R + o.u; o.z = side * (SCOUT_Z[0] + o.w); o.heading = side * o.a;
  o.y = k * DECK_PITCH + SCOUT_DY + .3 * (h01(i, k, side, 23 + slot * 7) - .5);
  o.pitch = -.05 * o.v; o.roll = o.turn < 0 ? 0 : side * Math.sin(o.turn * Math.PI) * Math.atan(o.v * o.v / (R * 9.8));
  o.id = 1e7 + ((i * 6 + k) * 2 + (side > 0 ? 1 : 0)) * 2 + slot; o.power = 1; o.landed = false;
  return o;
}

/* ---------- couriers ---------- */
export const LANE_Z = 9.5, SKID = .33, COURIER_SCALE = 1.25;
const LIFT = 2.8, R = 6, V1 = 3.5, V2 = 10, ACC = 1.2, T_PAD = 9, T_LIFT = 3, MID = 12.5, CRUISE = 22, STEP = 7, EASE = 1.5;
const S1 = PAD.z - LANE_Z - R, ARC = Math.PI * R / 2, LS = S1 + ARC, DA = (V2 * V2 - V1 * V1) / (2 * ACC), TA = (V2 - V1) / ACC, TS = LS / V1 + EASE / 2;
export const GROUP = 3;                            // one route in every three bays, level and side at most
const MIN_RUN = 40;                                // a route between two levels needs this much of the lane
/** The first and last pad of (group, level, side) as absolute X in o.XA and o.XB (NaN when there is none); false if the group has a bay without ordinary boulevards. */
function ends(g, k, side, o) {
  let a = NaN, c = NaN;
  for (let i = g * GROUP; i < g * GROUP + GROUP; i++) { if (i >= BAYS || !bay(i).ok) return false; const x = padX(i, k, side); if (x === x) { if (a !== a) a = x; c = x; } }
  o.XA = a; o.XB = c; return true;
}
const e2 = { XA: 0, XB: 0 };
/**
 * A courier's route as absolute X of its two pads (o.XA, o.XB), or null. o.up is 1 when pad B is one level above pad A.
 * Levels 1 and 2, and 3 and 4, are joined by such a route in about half the groups where the pads allow it; it is listed
 * under the lower level, and the two levels then have no route of their own, so no pad serves two couriers.
 */
export function route(g, k, side, o) {
  const low = k & 1 ? k : k - 1;
  if (h01(g, low, side, 33) < .5 && ends(g, low, side, o) && ends(g, low + 1, side, e2)) {
    let up = true;
    if (e2.XB - o.XA >= MIN_RUN) o.XB = e2.XB; else if (o.XB - e2.XA >= MIN_RUN) { o.XA = o.XB; o.XB = e2.XA; } else up = false;
    if (up) { o.up = 1; return k === low ? o : null; }
  }
  if (!ends(g, k, side, o) || !(o.XB - o.XA >= 90)) return null;
  o.up = 0; return o;
}
/** Metres along the level path (0 at the pad) and speed, u seconds after leaving the hover above the pad. Ltot: whole path. */
function along(u, LL, o) {
  const tc = (LL - 2 * DA) / V2, Ltot = 2 * LS + LL;
  if (u < TS) { if (u < EASE) { o.d = V1 * u * u / (2 * EASE); o.v = V1 * u / EASE; } else { o.d = V1 * (u - EASE / 2); o.v = V1; } return; }
  u -= TS; if (u < TA) { o.d = LS + V1 * u + ACC * u * u / 2; o.v = V1 + ACC * u; return; }
  u -= TA; if (u < tc) { o.d = LS + DA + V2 * u; o.v = V2; return; }
  u -= tc; if (u < TA) { o.d = LS + DA + V2 * tc + V2 * u - ACC * u * u / 2; o.v = V2 - ACC * u; return; }
  u -= TA; const w = Math.max(0, TS - u); if (w < EASE) { o.d = Ltot - V1 * w * w / (2 * EASE); o.v = V1 * w / EASE; } else { o.d = Ltot - V1 * (w - EASE / 2); o.v = V1; }
}
/**
 * The courier of group g on (level 1..4, side) at time t, or null.
 * Fills o: X, y, z, heading, pitch, roll, power (0 idle on the pad .. 1), v, landed.
 */
export function courier(g, k, side, t, o) {
  if (!route(g, k, side, o)) return null; t += T0;
  if (o.up) return climber(g, k, side, t, o);
  const LL = o.XB - o.XA - 2 * R, Ltot = 2 * LS + LL, tf = 2 * TS + 2 * TA + (LL - 2 * DA) / V2, T1 = T_PAD + 2 * T_LIFT + tf;
  let u = (t + h01(g, k, side, 31) * 4000) % (2 * T1); const ret = u >= T1; if (ret) u -= T1;
  const from = ret ? o.XB : o.XA, dir = ret ? -1 : 1, base = k * DECK_PITCH + PAD.top + SKID * COURIER_SCALE;
  let lift = 0, d = 0; o.v = 0; o.power = 1; o.landed = false;
  if (u < T_PAD) { o.power = .12 + .88 * Math.max(smooth(T_PAD - 1.5, T_PAD, u), 1 - smooth(0, 1.5, u)); o.landed = true; }
  else if ((u -= T_PAD) < T_LIFT) lift = smooth(0, T_LIFT, u);
  else if ((u -= T_LIFT) < tf) { lift = 1; along(u, LL, seg); d = seg.d; o.v = seg.v; }
  else { u -= tf; lift = 1 - smooth(0, T_LIFT, u); d = Ltot; }
  // the level path, folded about its middle: out from the pad, a quarter circle into the lane, along it
  const far = d > Ltot / 2, e = far ? Ltot - d : d; let x, az, hx, hz, bank = 0;
  if (e < S1) { x = 0; az = PAD.z - e; hx = 0; hz = -1; }
  else if (e < LS) { const f = (e - S1) / R; x = R * (1 - Math.cos(f)); az = LANE_Z + R - R * Math.sin(f); hx = Math.sin(f); hz = -Math.cos(f); bank = Math.sin(f * 2); }
  else { x = R + e - LS; az = LANE_Z; hx = 1; hz = 0; }
  // heading as seen from the pad this half belongs to; the second half is flown towards its pad, so it points the other way
  const sx = far ? -dir : dir; o.X = (far ? (ret ? o.XA : o.XB) : from) + sx * x; o.z = side * az;
  let dx = sx * hx, dz = side * hz; if (far) { dx = -dx; dz = -dz; }
  // it lands nose to the balustrade and waits so; it turns to the canyon as it lifts off
  o.heading = Math.atan2(dz, dx) + (o.landed ? Math.PI : d === 0 ? Math.PI * (1 - lift) : 0);
  // Two climbs. On the way in to the lane it rises to MID, under the buildings that jut out over the boulevard from +14 m and
  // over the trees of any bridge it meets soon after (the nearest is 10 m along from the pad); in the lane it goes on up to cruise.
  const cl = Math.min(50, LL / 2 - 1), climb = Math.min(smooth(LS, LS + cl, d), 1 - smooth(Ltot - LS - cl, Ltot - LS, d));
  const first = Math.min(smooth(2, LS, d), 1 - smooth(Ltot - LS, Ltot - 2, d)), hover = PAD.top + SKID * COURIER_SCALE + LIFT;
  o.y = base + lift * LIFT + first * (MID - hover) + climb * (CRUISE + (ret ? STEP : 0) - MID);
  o.pitch = -.018 * o.v; o.roll = bank * Math.atan(o.v * o.v / (R * 9.8)) * dir * side;       // a turn towards +z is a turn to the right
  o.type = COURIER; o.id = 2e7 + (g * 6 + k) * 2 + (side > 0 ? 1 : 0);
  return o;
}

const VZ = 6, T_VZ = 4, IN = PAD.z - LANE_Z, T_IN = 2, H_UP = DECK_PITCH + MID - CRUISE;
/**
 * A courier between a pad on level k (A) and one on level k + 1 (B). From A it flies like any other into the lane and along
 * it to a point level with B, stops, climbs straight up turning to face the pad, and flies in. The way back is the same
 * flight run backwards with the nose the other way. Half of each stay on a pad is at either end of the flight.
 */
function climber(g, k, side, t, o) {
  const dir = o.XB > o.XA ? 1 : -1, LL = Math.abs(o.XB - o.XA) - R;                 // LL: metres of lane
  // in the lane: from V1 up to vc, steady, and down to a stop under the pad
  const vc = Math.min(V2, Math.sqrt(ACC * LL + V1 * V1 / 2)), ta = (vc - V1) / ACC, da = (vc * vc - V1 * V1) / (2 * ACC), td = vc / ACC, dd = vc * vc / (2 * ACC), tc = (LL - da - dd) / vc;
  const tLane = TS + ta + tc + td, tUp = run(0, H_UP, VZ, null, T_VZ), tIn = run(0, IN, V1, null, T_IN), T1 = T_PAD + 2 * T_LIFT + tLane + tUp + tIn;
  let u = (t + h01(g, k, side, 31) * 4000) % (2 * T1); const ret = u >= T1; if (ret) u = 2 * T1 - u;
  const hover = PAD.top + SKID * COURIER_SCALE + LIFT, yA = k * DECK_PITCH, yB = yA + DECK_PITCH, out = Math.atan2(-side, 0), lane = Math.atan2(0, dir);
  let X = o.XA, az = PAD.z, y = yA + hover - LIFT, heading = out, turn = 0, bank = 0; o.v = 0; o.power = 1; o.landed = false;
  if (u < T_PAD / 2) { turn = ret ? 0 : 1; o.landed = true; o.power = .12 + .88 * smooth(T_PAD / 2 - 1.5, T_PAD / 2, u); }
  else if ((u -= T_PAD / 2) < T_LIFT) { const f = smooth(0, T_LIFT, u); y += f * LIFT; turn = ret ? 0 : 1 - f; }
  else if ((u -= T_LIFT) < tLane) {
    let d;
    if (u < TS) { if (u < EASE) { d = V1 * u * u / (2 * EASE); o.v = V1 * u / EASE; } else { d = V1 * (u - EASE / 2); o.v = V1; } }
    else if ((u -= TS) < ta) { d = LS + V1 * u + ACC * u * u / 2; o.v = V1 + ACC * u; }
    else if ((u -= ta) < tc) { d = LS + da + vc * u; o.v = vc; }
    else { const w = Math.max(0, td - (u - tc)); d = LS + LL - ACC * w * w / 2; o.v = ACC * w; }
    if (d < S1) az = PAD.z - d;
    else if (d < LS) { const f = (d - S1) / R; X += dir * R * (1 - Math.cos(f)); az = LANE_Z + R - R * Math.sin(f); heading = Math.atan2(-side * Math.cos(f), dir * Math.sin(f)); bank = Math.sin(f * 2); }
    else { X += dir * (R + d - LS); az = LANE_Z; heading = lane; }
    y = yA + hover + smooth(2, LS, d) * (MID - hover) + smooth(LS, LS + Math.min(50, LL - 1), d) * (CRUISE - MID);
  } else if ((u -= tLane) < tUp) {
    run(u, H_UP, VZ, seg, T_VZ); X = o.XB; az = LANE_Z; y = yA + CRUISE + seg.d;
    heading = lane + wrapPi(out + Math.PI - lane) * smooth(.15, .85, seg.d / H_UP);
  } else if ((u -= tUp) < tIn) {
    run(u, IN, V1, seg, T_IN); o.v = seg.v; X = o.XB; az = LANE_Z + seg.d; heading = out + Math.PI;
    y = yB + hover + (MID - hover) * (1 - smooth(1, IN - 2, seg.d));
  } else {
    u -= tIn; X = o.XB; heading = out + Math.PI; turn = ret ? -1 : 0;
    if (u < T_LIFT) { const f = smooth(0, T_LIFT, u); y = yB + hover - f * LIFT; if (ret) turn = -f; }
    else { y = yB + hover - LIFT; o.landed = true; o.power = .12 + .88 * (1 - smooth(0, 1.5, u - T_LIFT)); }
  }
  // flown backwards the nose points the other way and the turns are to the other hand; at each pad it arrives nose to the
  // balustrade, waits so, and turns to the canyon as it lifts off
  o.X = X; o.z = side * az; o.y = y; o.heading = heading + (ret ? Math.PI : 0) + turn * Math.PI;
  o.pitch = -.018 * o.v; o.roll = bank * Math.atan(o.v * o.v / (R * 9.8)) * dir * side * (ret ? -1 : 1);
  o.type = COURIER; o.id = 2e7 + (g * 6 + k) * 2 + (side > 0 ? 1 : 0);
  return o;
}
