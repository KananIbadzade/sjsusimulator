// landmarks/parking_lots.js: stall lines and parked cars on the three open car parks of the main campus.
//
//   lotTenthStreet       between Corporation Yard B and the Associated Students House, entered from S 10th Street
//   lotCorporationYard   the yard between the two Corporation Yard buildings
//   lotAdministration    between Administration and Clark Hall, entered from E San Fernando Street
//
// The map gives the outline of each car park and the lanes. Overhead pictures give the rows of stalls: which run along a lane,
// which are double. The stall width is the usual one. Which stalls are taken is made up, and is the same for every visitor.
// Everything is in the campus frame: u to the east-north-east, v to the south-south-east. People walk between the cars.
import { placeKit } from './place_kit.js';
import { buildParkedCars, mulberry32, CAR_COLORS } from './garage_kit.js';

const PITCH = 2.65, LINE = '#dcdcd6', world = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v], TURN = Math.atan2(0.5128, 0.8585);

// A row is [u0, u1, v0, v1, along]: along 'v' its stalls follow each other in v and the cars stand across, along u.
const LOTS = {
  tenth: { at: [268, -165], seed: 11, taken: 0.62, rows: [
    [232, 276, -188.4, -183.2, 'u'], [283.6, 307, -188.4, -183.2, 'u'], [228.4, 233.6, -180, -146, 'v'], [240.7, 245.9, -174.4, -149, 'v'], [245.9, 251.1, -174.4, -149, 'v'],
    [258.1, 262.95, -174.4, -149, 'v'], [262.95, 267.8, -174.4, -149, 'v'], [274.2, 279.4, -174.4, -151, 'v'],
    [286.8, 292, -174.4, -151, 'v'], [292, 297.2, -174.4, -151, 'v'], [304.4, 309.6, -174.4, -151, 'v'],
  ] },
  yard: { at: [275, -248], seed: 23, taken: 0.55, rows: [
    [257.2, 261.95, -258.4, -239.8, 'v'], [261.95, 266.7, -258.4, -239.8, 'v'], [273.2, 278.5, -258.4, -239.8, 'v'],
    [285.6, 299, -254.6, -249.4, 'u'], [285.6, 299, -249.4, -244.2, 'u'],
  ] },
  administration: { at: [-30, -210], seed: 37, taken: 0.66, rows: [
    [-12.5, -7.3, -260.6, -202, 'v'], [-0.8, 4.4, -260.6, -199, 'v'], [-84, -24, -191.2, -186, 'u'],
  ] },
};

const build = name => ctx => {
  const { THREE, heightAt, material } = ctx, { at: O, rows, seed, taken } = LOTS[name], rand = mulberry32(seed);
  const k = placeKit(ctx, (p, q) => world(p + O[0], q + O[1]), TURN), spots = [];
  for (const [u0, u1, v0, v1, along] of rows) {
    const a0 = along === 'v' ? v0 : u0, n = Math.floor(((along === 'v' ? v1 : u1) - a0) / PITCH);
    const line = (p, q) => k.line([p[0] - O[0], p[1] - O[1]], [q[0] - O[0], q[1] - O[1]], 0.1, LINE, 0.075);
    for (let i = 0; i <= n; i++) { const a = a0 + i * PITCH; along === 'v' ? line([u0, a], [u1, a]) : line([a, v0], [a, v1]); }
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + 0.5) * PITCH + (rand() - 0.5) * 0.2, b = ((along === 'v' ? u0 + u1 : v0 + v1) + (rand() - 0.5) * 0.4) / 2;
      const free = rand() > taken, back = rand() < 0.3 ? Math.PI : 0, kind = rand() < 0.4 ? 'suv' : 'sedan', colorHex = CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)];
      if (free) continue;
      const [u, v] = along === 'v' ? [b, a] : [a, b], [hu, hv] = along === 'v' ? [2.25, 0.93] : [0.93, 2.25], y = heightAt(...world(u, v));
      spots.push({ u, v, y, yaw: (along === 'v' ? Math.PI / 2 : 0) + back, kind, colorHex });
      k.kit.wall(u - hu - O[0], u + hu - O[0], v - hv - O[1], v + hv - O[1], y - k.y0 - 0.5, y - k.y0 + 1.5);
    }
  }
  const group = k.finish(), cars = buildParkedCars({ THREE, material, spots, toWorld: (u, y, v, yaw) => [u - O[0], y - k.y0, v - O[1], yaw] });
  group.add(cars);
  return group;
};
export const lotTenthStreet = build('tenth'), lotCorporationYard = build('yard'), lotAdministration = build('administration');
