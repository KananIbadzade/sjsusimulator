// landmarks/union_terrace.js: the south side of the Student Union: the walk along the curved glass wall from the 7th Street
// entrance, the bed of grasses beside it, and the umbrella tables on the terrace. The model of the building draws the terrace.
//
// Frame of student_union.js: u to the east-north-east, v to the south-south-east, from the middle of the building.
// Photos seen: five pictures of August 2024 and two older ones. Inferred: the number of bins and grasses.
import { placeKit } from './place_kit.js';
import { gardenKit, rect } from './garden_kit.js';
import { shrink } from './san_carlos_walk.js';

export const TURN = 0.5344, at = (u, v) => [45.75 + u * Math.cos(TURN) + v * Math.sin(TURN), -143 - u * Math.sin(TURN) + v * Math.cos(TURN)];
export const world = ring => ring.map(p => at(...p));
const WALK = '#bdb8ad', EARTH = '#8a7157';
// The foot of the glass, and the outer side of the walk 5 m from it; past u -72 the walk goes up to the edge of the terrace.
const GLASS = [[-99.4, 7.22], [-89.22, 7.19], [-81.11, 7.35], [-73.76, 7.72], [-66.39, 8.27], [-59.06, 9.07], [-51.81, 10.16], [-44.63, 11.49], [-37.5, 13.02], [-29.65, 14.99], [-21.89, 17.13]];
const OUTER = [[-99.4, 12.27], [-89.26, 12.24], [-81.28, 12.4], [-74.18, 14.6], [-67.01, 15.2], [-59.93, 15.9], [-52.94, 16.95], [-45.96, 18.25], [-39.04, 19.75], [-31.39, 21.65], [-28.1, 22.6]];
const FLOORS = [
  ...GLASS.slice(1).map((g, i) => [WALK, [GLASS[i], g, OUTER[i + 1], OUTER[i]]]), [WALK, rect(-104.3, -99.4, -4.6, 12.27)],
  [EARTH, [[-92, 12.24], [-81.28, 12.4], [-81.34, 14.1], [-92, 14]]], 
];
const TABLES = [[-77, 19.5], [-70.5, 18.8], [-64, 18.6], [-57.5, 19], [-73.5, 24], [-67, 23.6], [-60.5, 23.8], [-51.5, 21.2], [-45.5, 21.8], [-39.5, 22.6], [-34, 23.2]]; // their seats are in seats.js

export const place = {
  name: 'Student Union walk',
  // under the shapes: one soft shape for the walk with its bed, one for the entrance; both keep grass and trees away
  paving: [[...GLASS, ...OUTER.map(([u, v], i) => [u, i > 0 && i < 3 ? 13.8 : v - 0.4]).reverse()], shrink(rect(-104.3, -99, -4.6, 12.27))].map(ring => ({ color: WALK, ring: world(ring) })),
  clear: FLOORS.map(([, ring]) => world(ring)),
  trees: [],
};

export default function unionTerrace(ctx) {
  const { THREE } = ctx, k = placeKit(ctx, at, TURN), { y0, line, box, ground, kit, finish } = k, { rnd, sheet, tuft, table } = gardenKit(THREE, k, 17);
  const C = { joint: '#908c83', straw: ['#b08a4e', '#a3793f', '#8f8a4a'], top: '#3d444b', cloth: '#2c60ad', steel: '#b4b9bc', dark: '#565c61' };
  for (const [color, ring] of FLOORS) sheet(ring, color);
  for (let i = 1; i < GLASS.length; i++) for (const t of [0.33, 0.66, 1]) { const m = l => [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]; line(m(GLASS), m(OUTER), 0.035, C.joint, 0.098); }
  for (let u = -91; u < -81.6; u += 1.1) tuft(u, 13.1 + (rnd() - 0.5) * 0.7, 0.7, 0.8, C.straw, 16);
  const floor = 0.2305 - y0; // the terrace
  for (const [u, v] of TABLES) table(u, v, { top: C.top, seat: C.top, leg: C.top }, C.cloth, floor, true, 0, 0.78);
  for (const [u, v] of [[-69.4, 15.9], [-55.2, 17.4], [-42.6, 19.8], [-31.2, 22.4]]) { // steel bins
    const y = Math.max(ground(u, v), floor);
    box(u, v, 0.6, 0.6, y - 0.3, y + 1.05, C.steel); box(u, v, 0.62, 0.4, y + 0.15, y + 0.9, C.dark); kit.wall(u - 0.3, u + 0.3, v - 0.3, v + 0.3, -2, y + 1.05);
  }
  return finish();
}
