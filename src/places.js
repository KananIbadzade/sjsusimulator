// places.js: outdoor places rebuilt from photos, where the map knows only lawn and walks.
//
// Each place is one file in landmarks/ with the model as its default export and a `place` beside it, which says what the
// rest of the world does there:
//   name    for the seats table
//   paving  [{ ring, color }]  painted over the ground in this order; walks end at its edge; palette.grass opens a lawn again
//   clear   [ring]             no tree of the LiDAR bake, no surveyed palm, no bench and no lamp of street_props.js inside
//   trees   [[x, z, kind, height, crown radius, color]]  planted by hand, also inside `clear`; kind 0 round, 1 conifer,
//                              2 fan palm, 3 date palm; the color of the crown may be left out
//   pits    [{ ring, y }]      the ground inside lies at y and is not drawn: the model draws floor and walls. The hole in the
//                              terrain reaches up to 4.5 m past the ring, so the model covers that rim too
//   seats   the lines of the table in seats.js
//   gone    [[x0, z0, x1, z1]]  ways of the map that no longer exist, each by its first and last point
//   cut     [[x0, z0, x1, z1, x, z]]  ways that begin at (x, z) instead of at their first point
// Rings are [[x, z], ...] in world metres.
import { insideOf } from './geom.js';
import { place as chavezPlaza } from './landmarks/chavez_plaza.js';
import { place as artCourtyard } from './landmarks/art_courtyard.js';
import { place as artWalks } from './landmarks/art_walks.js';
import { place as theaterCourtyard } from './landmarks/theater_courtyard.js';
import { place as northWalk } from './landmarks/north_walk.js';
import { place as boccardoCourt } from './landmarks/boccardo_court.js';
import { place as sanCarlosWalk } from './landmarks/san_carlos_walk.js';
import { place as clarkWalks } from './landmarks/clark_walks.js';
import { place as unionTerrace } from './landmarks/union_terrace.js';
import { place as unionNorth } from './landmarks/union_north.js';
import { place as ninthWalk } from './landmarks/ninth_walk.js';
import { place as plantYard } from './landmarks/plant_yard.js';
import { place as diningYard } from './landmarks/dining_yard.js';
import { place as washburnLawn } from './landmarks/washburn_lawn.js';
import { place as seventhWalk } from './landmarks/seventh_walk.js';
import { place as towerCrossing } from './landmarks/tower_crossing.js';
import { place as towerWalk } from './landmarks/tower_walk.js';
import { place as uchidaCourt } from './landmarks/uchida_court.js';
import { place as isbLawn } from './landmarks/isb_lawn.js';
import { place as garageWalk } from './landmarks/garage_walk.js';
import { place as macquarriePlaza } from './landmarks/macquarrie_plaza.js';
import { place as fernandoSide } from './landmarks/fernando_side.js';
import { place as southGarage } from './landmarks/south_parking_garage.js';

export const PLACES = [chavezPlaza, artCourtyard, theaterCourtyard, northWalk, boccardoCourt, southGarage, artWalks, sanCarlosWalk, clarkWalks, unionTerrace, unionNorth, ninthWalk, plantYard, diningYard, washburnLawn, seventhWalk, towerCrossing, towerWalk, uchidaCourt, isbLawn, garageWalk, macquarriePlaza, fernandoSide];
const all = key => PLACES.flatMap(p => p[key] || []);
export const PAVING = all('paving'), PLANTED = all('trees'), PITS = all('pits');
export const PLACE_SEATS = Object.fromEntries(PLACES.filter(p => p.seats).map(p => [p.name, p.seats]));
const GONE = all('gone'), CUT = all('cut');
export const dropOldWays = data => { data.paths = data.paths.filter(({ p }) => !GONE.some(([a, b, c, d]) => p[0] === a && p[1] === b && p.at(-2) === c && p.at(-1) === d)); for (const { p } of data.paths) for (const [a, b, c, d, x, z] of CUT) if (p[0] === a && p[1] === b && p.at(-2) === c && p.at(-1) === d) p.splice(0, 2, x, z); }; // once, before the world is built
const clear = all('clear').map(r => insideOf([r]));
export const keptClear = (x, z) => clear.some(on => on(x, z));
