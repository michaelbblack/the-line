// Lift stops between the decks: a landing at a core from which a home is reached. A stop is named by a level that is
// not a whole number (2.211 is 221.1 m up), so routes and heights need no special case.
export const HOME_STOPS = [{ i: 12, side: -1, level: 2.211, name: 'Homes, floor 221' }];
export const homeStops = (i, side) => HOME_STOPS.filter(s => s.i === i && s.side === side);
/** The level at which someone at height y on this side of this core would call a cabin. */
export const levelAt = (i, side, y) => homeStops(i, side).find(s => Math.abs(y - s.level * 100) < 4)?.level ?? (y < -40 ? -1 : Math.round(y / 100));
