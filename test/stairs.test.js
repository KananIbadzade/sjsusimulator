import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeHeightField } from '../src/terrain.js';
import { buildBuildings } from '../src/buildings.js';
import { LANDMARKS, buildLandmarks } from '../src/landmarks/index.js';
import { inside, closest } from '../src/geom.js';
import { createView, NEAR } from '../src/view.js';

const data = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));
const { heightAt } = makeHeightField(data.terrain);
const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS)));
const landmarks = buildLandmarks(buildings.records, heightAt, buildings.grid);
landmarks.group.updateMatrixWorld(true);
const floor = (x, z, y) => Math.max(heightAt(x, z), landmarks.floorAt(x, z, y));
const R = 0.38, STEP = 0.5; // player radius; the highest step a player may meet

// The same rules as collide() in src/player.js: building outlines first, then the landmarks' own blocks.
function collide(pos) {
  const near = new Set([[R, R], [-R, R], [R, -R], [-R, -R]].flatMap(([a, b]) => buildings.grid.at(pos.x + a, pos.z + b)));
  for (const b of near) {
    if (pos.y > b.top - 0.2 || pos.y + 1.8 < b.base - 2) continue;
    const rings = b.collide || b.rings;
    let best = null;
    for (const r of rings) r.forEach((p, i) => { const c = closest(pos.x, pos.z, ...p, ...r[(i + 1) % r.length]); if (!best || c[2] < best[2]) best = c; });
    if (!best) continue;
    const d = Math.sqrt(best[2]), into = inside(rings, pos.x, pos.z);
    if (!into && d >= R) continue;
    const k = (into ? -R : R) / (d || 1);
    pos.x = best[0] + (pos.x - best[0]) * k; pos.z = best[1] + (pos.z - best[1]) * k;
  }
  landmarks.resolveCollision(pos, R);
}

// Walks through world points like the player does. Returns the last height, the highest step up and down, and whether it arrived.
function walk(points, y, speed = 4.6, dt = 1 / 30, each = null) { // each(place, yaw): after every step
  collide({ x: 1e5, y: 0, z: 1e5 }); // away from every landmark: forgets the walk before
  const p = { x: points[0][0], y: 0, z: points[0][1] };
  p.y = floor(p.x, p.z, y ?? heightAt(p.x, p.z));
  let vy = 0, up = 0, drop = 0;
  for (let i = 1; i < points.length; i++) {
    const [gx, gz] = points[i], near = i === points.length - 1 ? 0.08 : 0.3;
    for (let still = 0, last = Infinity, n = 0; ; n++) {
      const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
      if (d < near) break;
      still = d > last - 0.01 ? still + 1 : 0; last = d;
      if (still > 25 || n > 2000) return { arrived: false, y: p.y, up, drop };
      const x0 = p.x, z0 = p.z, y0 = p.y, m = Math.min(d, speed * dt);
      p.x += dx / d * m; p.z += dz / d * m;
      collide(p);
      const g = floor(p.x, p.z, p.y);
      drop = Math.max(drop, p.y - g);
      vy -= 16 * dt; p.y += vy * dt;
      if (p.y <= g || (p.y - g < 0.45 && vy <= 0)) { p.y = g; vy = 0; }
      const room = landmarks.ceilAt(p.x, p.z, p.y) - g;
      if (room < 1.85 && room < landmarks.ceilAt(x0, z0, p.y) - floor(x0, z0, p.y)) { p.x = x0; p.z = z0; p.y = y0; }
      up = Math.max(up, p.y - y0);
      each?.(p, Math.atan2(-dx, -dz));
    }
  }
  return { arrived: true, y: p.y, up, drop };
}

const meshOf = id => landmarks.group.children.find(o => o.name === `landmark:${id}`);
const at = (id, pts) => pts.map(([u, v]) => { const p = meshOf(id).localToWorld(new THREE.Vector3(u, 0, v)); return [p.x, p.z]; });
const EC = 'w25774723', KING = 'w25774796', SU = 'w25774831', COURT = 'theater-courtyard', SB = 'w411543435', ATM = 'w411542756';
const CARLOS = 'san-carlos-walk', GARDEN = 'clark-walks', TERRACE = 'union-terrace', onGround = (u, v, id = CARLOS) => heightAt(...at(id, [[u, v]])[0]) - meshOf(id).position.y;
const world = (id, y) => y - meshOf(id).position.y; // the Student Union and its courtyard share a frame; their heights are world heights
const scale = (id, h) => buildings.records.find(r => r.id === id).h / h;
const portal = (u, v) => [-52.45 + 0.8639 * u + 0.5058 * v, -27.05 - 0.5036 * u + 0.8626 * v]; // King Library, from its corner at 4th Street

// [name, landmark, way up in the model's own metres, height of the last point above the model's zero]
const STAIRS = [
  ['Event Center, north entrance', EC, [[-78, -12.3], [-73, -12.3], [-62, -12.3], [-59, -20], [-41, -23], [-33, -23], [-30.7, -20]], 6.37],
  ['Event Center, south entrance', EC, [[-78, 21.2], [-73, 21.2], [-59, 21.2], [-50, 21.2], [-40, 23.7], [-30.7, 23.7]], 6.37],
  ['Event Center, from the Paseo in under the overhang', CARLOS, [[140, 84], [140, 79], [137, 76.6]], onGround(137, 76.6)],
  ['Paseo de San Carlos, across the planting strip to the south walk', CARLOS, [[40.5, 84], [49, 95.4], [49, 96]], onGround(49, 96)],
  ['Event Center, across the upper deck to the rotunda terrace', EC, [[-78, 21.2], [-59, 21.2], [-40, 23.7], [-30.7, 20], [-30.7, -20], [-33, -23], [-41, -23], [-59, -20], [-58, -14]], 4.25],
  ['Boccardo, west stairs', 'w25774691', [[-50, 6.2], [-40, 6.1], [-36, 6]], 4.88],
  ['Associated Students House, front steps', 'w372288906', [[5.05, 15], [5.05, 10.2]], 1.05 * scale('w372288906', 10.7)],
  ['Associated Students House, side steps', 'w372288906', [[-9.2, 10.1], [-5.5, 10.1]], 1.05 * scale('w372288906', 10.7)],
  ['Associated Students House, ramp', 'w372288906', [[8.96, -4.5], [8.96, 9.6], [6.2, 9.6]], 1.05 * scale('w372288906', 10.7)],
  ['Clark Hall, south-west stairs', 'w411542659', [[-28.9, 26.5], [-28.9, 23.15], [-36.86, 23.15], [-36.86, 16.2]], 4.35],
  ['Clark Hall, south-east stairs', 'w411542659', [[28.9, 26.5], [28.9, 23.15], [36.86, 23.15], [36.86, 16.4]], 4.35],
  ['Clark Hall, main entrance', 'w411542659', [[-14.15, 30], [-14.15, 23.6]], 0.3],
  ['Clark Hall gardens, through the gap in the grove', GARDEN, [[-16.5, -111.5], [-16.5, -126]], onGround(-16.5, -126, GARDEN)],
  ['Clark Hall gardens, ramp at the east end', GARDEN, [[-2.1, -138.4], [-2.1, -148]], onGround(-2.1, -139.6, GARDEN) + 0.55],
  ['Dwight Bentel Hall, arch steps', 'w25774647', [[-7.75, 22], [-7.75, 14.4], [-7.1, 13.65]], 0.6],
  ['Dwight Bentel Hall, arch ramp', 'w25774647', [[-5.15, 22], [-5.15, 14.4], [-5.8, 13.65]], 0.6],
  ['Dwight Bentel Hall, east terrace', 'w25774647', [[19.4, 23], [19.4, 18], [24.5, 17.8]], 0.6],
  ['Industrial Studies, west ramp', 'w25774737', [[132.55, -244], [132.55, -253]], 0.75],
  ['Industrial Studies, west steps', 'w25774737', [[132.5, -236.5], [132.5, -240]], 0.75],
  ['International House, portico steps', 'w359599137', [[15.45, -5], [15.45, -1.2]], 0.6],
  ['International House, ramp', 'w359599137', [[32, -6.75], [23.7, -6.75], [23.7, -0.9], [21, -0.85]], 0.6],
  ['International House, side door', 'w359599137', [[-2.5, 9.1], [-0.5, 9.1]], 0.3],
  ['Central Classroom, main entrance', 'w25774674', [[19, 3], [15.2, 3]], 0.36],
  ['Central Classroom, garden ramp and arcade', 'w25774674', [[-12, 24], [-12, 21.2], [-9.35, 21.2], [-9.35, 25], [-6, 25], [-6, 41]], 0.48],
  ['Washington Square Hall, main entrance', 'w25774768', [[-39, 2.95], [-31, 2.95]], 1.05 * scale('w25774768', 12.14)],
  ['Spartan Complex East, porch steps', 'r7974256', [[67, -33.5], [67, -29.1], [65.8, -28.85], [65.55, -27.5]], 0.16],
  ['Spartan Complex East, porch side walk', 'r7974256', [[54.5, -28.8], [64.9, -28.87], [65.55, -27.5]], 0.16],
  ['Arch plaza, from the Paseo past the fountain and through the arch', 'chavez-plaza', [[-20, 3.5], [-3, 3.2], [3, 2.6], [6.5, 0.2], [13, 0.1], [16.5, 0.2]], 0.16],
  ['Arch plaza, from the Student Union walk through the arch', 'chavez-plaza', [[60, 0], [20, -0.5], [13, 0], [6.5, 0.2]], 0.08],
  ['Art Building courtyard, from the walk over the garden hill', 'art-courtyard', [[30.5, -63], [30.5, -56], [34.4, -48.6], [36.4, -48.4], [40.6, -44]], 0.75],
  ['Art Building courtyard, into the planted bed from the east', 'art-courtyard', [[49.4, -63], [51.4, -58], [52.4, -50], [51.4, -45.6], [47.5, -46.6]], 0.33],
  ['Art Building, ramp to the door of the west wing', 'art-walks', [[-5, -57.6], [1.4, -54.5], [6, -54.5], [8.55, -52.8], [8.55, -54.3]], 0.535 - meshOf('art-walks').position.y],
  ['Art Building, north door of the east wing', 'w25774609', [[69.8, -62], [69.8, -56], [69.85, -52.8]], 0.02],
  ['Art Building, small steps in the east wall', 'art-walks', [[85, -22], [81, -21.9], [79.2, -21.9]], heightAt(...at('art-walks', [[78.7, -21.9]])[0]) + 0.2 - meshOf('art-walks').position.y],
  ['Student Union, steps to the café terrace', 'w25774831', [[-70.1, 37], [-70.1, 33], [-70.1, 28.5]], 0.04],
  ['Music Building, north door', 'w25774728', [[5.75, -35], [5.75, -31.7]], 0.34],
  ['Music Building, south door', 'w25774728', [[11.35, 38], [11.35, 35.1]], 0.34],
  ['Music Building, north-west door', 'w25774728', [[-2, -15.5], [1.1, -15.5]], 0.30],
  ['Music Building, south-west door', 'w25774728', [[-1.5, 18], [1.2, 18]], 0.28],
  ['Corporation Yard, west steel stairs', 'w25790942', [[242, -191.15], [250.5, -191]], 3.2],
  ['Corporation Yard, east steel stairs', 'w25790942', [[287, -191.15], [295.5, -191]], 3.2],
  ['Hugh Gillis Hall, north entrance', 'w25774784', [[-202.77, -261], [-202.77, -257.4]], 0],
  ['King Library, corner steps on San Fernando Street', KING, [portal(10, -4), portal(10, 4)], 1.08],
  ['King Library, corner steps on 4th Street', KING, [portal(-4, 10), portal(4, 10)], 1.08],
  ['Student Union, main entrance', SU, [[38.9, 37.5], [38.9, 32], [38.9, 23]], world(SU, 0.78)],
  ['Student Union, terrace beside the main entrance', SU, [[38.9, 37.5], [38.9, 32.2], [28, 32.2]], world(SU, 0.78)],
  ['Student Union, north doors', SU, [[-4, -37], [-4, -30], [-5.4, -21.6]], world(SU, 0.78)],
  ['Student Union, ramp beside the north doors', SU, [[-12.7, -36], [-12.7, -32.5], [-12.7, -25.4]], world(SU, 0.78)],
  ['Student Union, Welcome Center', SU, [[29, -39], [29, -34], [29, -27.4]], world(SU, 0.78)],
  ['Student Union, under the canopy to a door in the glass wall', TERRACE, [[-77.6, 11.5], [-77.6, 8.2]], onGround(-77.6, 8.2, TERRACE)],
  ['Student Union, east entrance from the 9th Street walk', SU, [[107, 16], [100, 15.2]], world(SU, 0.75)],
  ['Student Union, east entrance from the south', SU, [[98.2, 27.5], [98.2, 20.6]], world(SU, 0.75)],
  ['Student Union, east entrance, corner of the steps', SU, [[102.4, 5.6], [99.8, 11]], world(SU, 0.75)],
  ['Theater courtyard, long stair from the theater doors', COURT, [[78, 6.9], [79.9, 5], [79.9, 1.9], [78.9, 0], [78.4, -7], [78, -9.5], [78, -17.1]], world(COURT, 0.19)],
  ['Theater courtyard, wide seat steps', COURT, [[86.4, -5], [86.4, -15.6]], world(COURT, 0.14)],
  ['Theater courtyard, seat steps from the plaza', COURT, [[86, -5], [89.2, -13.5], [89.1, -15.9]], world(COURT, 0.14)],
  ['Theater courtyard, outside stair to the upper doors', COURT, [[70, -19], [70, -15.1], [73.3, -15.1], [73.3, -7], [68, -5], [66, -5]], world(COURT, 3.82)],
  ['Dining Commons, outside stair of the gallery', 'dining-yard', [[11.1, 18], [11.1, 16.8], [11.1, 8.9]], world('dining-yard', 3.8)],
  ['Washburn Hall, steps to the lawn', 'washburn-lawn', [[-16.5, -23], [-16.5, -18.7]], heightAt(0.8585 * 43.5 + 0.5128 * 197.2, -0.5128 * 43.5 + 0.8585 * 197.2) + 0.1 - meshOf('washburn-lawn').position.y],
  ['Boccardo court, wide stair', 'boccardo-court', [[-11.4, -8.6], [-11.4, -18.35]], heightAt(...[[244.3, -60]].map(([u, v]) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v])[0]) - meshOf('boccardo-court').position.y],
  ['Service Building, front steps', SB, [[1.2, 1.3], [5.5, 1.4], [8, 1.6]], 1.17 - meshOf(SB).position.y],
  ['Service Building, long ramp', SB, [[0.6, 5.2], [15.1, 5.2], [15.1, 1.6], [8, 1.6]], 1.17 - meshOf(SB).position.y],
  ['Service Building, east ramp', SB, [[20.5, -17.4], [20.5, -11], [18.85, -11], [18.85, -17]], 1.17 - meshOf(SB).position.y],
];

for (const [name, id, way, height] of STAIRS) test(`${name}: up and down`, () => {
  const pts = at(id, way), top = meshOf(id).position.y + height;
  for (const [mode, speed, dt] of [['walking', 3.0, 1 / 30], ['sprinting', 6.5, 1 / 60], ['on a bike', 7.5, 1 / 60]]) {
    const up = walk(pts, undefined, speed, dt);
    assert.ok(up.arrived, `${mode} up: stopped at height ${up.y.toFixed(2)}`);
    assert.ok(Math.abs(up.y - top) < 0.12, `${mode} up: ends at ${up.y.toFixed(2)}, not ${top.toFixed(2)}`);
    assert.ok(up.up <= STEP, `${mode} up: a step of ${up.up.toFixed(2)} m`);
    const down = walk([...pts].reverse(), top + 0.05, speed, dt);
    assert.ok(down.arrived, `${mode} down: stopped at height ${down.y.toFixed(2)}`);
    assert.ok(down.y < heightAt(...pts[0]) + 0.35, `${mode} down: ends at ${down.y.toFixed(2)}, above the ground`);
    assert.ok(down.drop <= (mode === 'sprinting' ? 1.1 : STEP + 0.1), // a sprinter may run over the edge of a low ramp
      `${mode} down: a drop of ${down.drop.toFixed(2)} m`);
  }
  // The floor is where the model draws it.
  const [x, z] = pts.at(-1), ray = new THREE.Raycaster(new THREE.Vector3(x, top + 1, z), new THREE.Vector3(0, -1, 0));
  const hit = ray.intersectObject(meshOf(id))[0];
  assert.ok(hit && Math.abs(hit.point.y - top) < 0.1, `drawn surface at ${hit?.point.y.toFixed(2)}, floor at ${top.toFixed(2)}`);
});

test('the person stays in view on every outside stair, also with the camera behind', () => {
  const view = createView({ floor, roofed: landmarks.roofed, grid: buildings.grid });
  for (const [name, id, way, height] of STAIRS) for (const down of [false, true]) for (const pitch of [-0.05, -0.18, -0.35]) {
    const pts = at(id, way), top = meshOf(id).position.y + height;
    let hidden = 0;
    walk(down ? pts.reverse() : pts, down ? top + 0.05 : undefined, 3, 1 / 30, (p, yaw) => {
      hidden += view({ x: p.x, y: p.y + 1.62, z: p.z }, { x: Math.sin(yaw) * Math.cos(pitch), y: -Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) }, 4.5) <= NEAR;
    });
    assert.ok(hidden < 10, `${name}, ${down ? 'down' : 'up'}: hidden in ${hidden} frames of 1/30 s`); // a third of a second: with the back to a door, or under a beam
  }
});

// [name, landmark, from, toward, height of the start above the model's zero]
const WALLS = [
  ['Event Center, wall beside the north stairs', EC, [-67, -12], [-67, -20], 2.6],
  ['Event Center, wall beside the south stairs', EC, [-66, 21], [-66, 12], 3.4],
  ['Event Center, north terrace from the ground', EC, [-55, -34], [-55, -26], 0],
  ['Event Center, box office from the ground', EC, [-66, 37], [-66, 30], 0],
  ['Event Center, column under the overhang', EC, [44, 28.5], [48, 28.5], 0.2],
  ['Event Center, wall under the overhang', EC, [50, 31], [50, 25], 0.2],
  ['Paseo de San Carlos, fence of the yard', CARLOS, [118, 84], [118, 80], 0.3],
  ['Paseo de San Carlos, bike racks', CARLOS, [90, 82], [90, 78.5], 0.3],
  ['Event Center, pylon', EC, [-78, -7.3], [-68, -7.3], 0],
  ['Event Center, closed doors on the upper deck', EC, [-30.7, -14.35], [-24, -14.35], 6.7],
  ['Event Center, railing over the Sport Club roof', EC, [-31, 5], [-38, 5], 6.7],
  ['Event Center, railing of the north terrace', EC, [-55, -26], [-55, -33], 4.6],
  ['Event Center, railing of the south terrace', EC, [-40, 30], [-40, 36], 6.7],
  ['Boccardo, parapet of the stairs', 'w25774691', [-42, 6], [-42, 10], 2.5],
  ['Boccardo, closed door', 'w25774691', [-36, 6], [-32, 6], 4.9],
  ['Boccardo, wall of the arcade', 'w25774691', [-10, -2], [-10, 5], 0.1],
  ['Associated Students House, front wall', 'w372288906', [5, 10], [5, 5], 1.05],
  ['Associated Students House, balustrade', 'w372288906', [-4.5, 10], [-4.5, 14], 1.05],
  ['Clark Hall, landing rail', 'w411542659', [-36.86, 17], [-40, 17], 4.35],
  ['Clark Hall, main doors', 'w411542659', [-14.15, 24], [-14.15, 20], 0.3],
  ['Clark Hall gardens, fence of the bike yard', GARDEN, [-9, -194], [-9, -188], 0],
  ['Clark Hall gardens, umbrella table', GARDEN, [-22.5, -126], [-22.5, -130.8], 0.3],
  ['Dwight Bentel Hall, terrace wall', 'w25774647', [15, 18], [15, 24], 0.6],
  ['Dwight Bentel Hall, pier of the arch', 'w25774647', [-8.3, 15], [-8.3, 12], 0.6],
  ['International House, door', 'w359599137', [14, -1], [14, 3], 0.6],
  ['International House, column', 'w359599137', [11.3, -0.8], [11.3, -4], 0.6],
  ['Central Classroom, back wall of the arcade', 'w25774674', [-6, 30], [-2, 30], 0.5],
  ['Washington Square Hall, door', 'w25774768', [-31.5, 2.95], [-27, 2.95], 1.05],
  ['Spartan Complex East, door', 'r7974256', [65.5, -28], [65.5, -24], 0.2],
  ['Arch plaza, fountain', 'chavez-plaza', [-4, -0.2], [3, -0.2], 0],
  ['Arch plaza, pier of the arch', 'chavez-plaza', [5, 2.5], [14, 2.5], 0],
  ['Art Building courtyard, table', 'art-courtyard', [33, -51.6], [36, -51.6], -0.2],
  ['Art Building courtyard, middle of the boulder', 'art-courtyard', [36, -49], [36, -46.2], -0.2],
  ['Art Building, door of the west wing', 'art-walks', [8.55, -53], [8.55, -49], 0.6],
  ['Art Building, north door of the east wing', 'art-walks', [69.85, -53], [69.85, -49], 0.6],
  ['Art Building, east door', 'art-walks', [81, -4.7], [76, -4.7], 0.6],
  ['Art Building, rail of the ramp', 'art-walks', [8, -54.5], [8, -58], 0.6],
  ['Corporation Yard, landing rail', 'w25790942', [250.5, -191], [250.5, -187], 3.2],
  ['Hugh Gillis Hall, door', 'w25774784', [-202.77, -257.4], [-202.77, -252], 0],
  ['King Library, lobby glass', KING, portal(10, 3), portal(10, 9), 1.1],
  ['Student Union, doors of the main entrance', SU, [38.9, 23], [38.9, 19], world(SU, 0.78)],
  ['Student Union, north doors closed', SU, [-5.4, -22], [-5.4, -18], world(SU, 0.78)],
  ['Student Union, doors of the Welcome Center', SU, [29, -27.4], [29, -23], world(SU, 0.78)],
  ['Student Union, curved glass wall', SU, [-60, 12], [-60, 6], world(SU, 0)],
  ['Student Union north walk, planter with canna lilies', 'union-north', [9, -39], [9, -46], 0],
  ['Student Union, low wall beside the main steps', SU, [42.5, 32.6], [47, 32.6], world(SU, 0.78)],
  ['Student Union, front wall of the terrace beside the main entrance', SU, [30, 32], [30, 36], world(SU, 0.78)],
  ['Student Union, doors of the east entrance', SU, [100, 16], [96, 16], world(SU, 0.75)],
  ['Theater courtyard, glass wall of the theater', COURT, [78, 6.8], [78, 11], world(COURT, -3.7)],
  ['Theater courtyard, tall wall with the ivy', COURT, [90, 1], [96, 1], world(COURT, -3.7)],
  ['Theater courtyard, pier of the bridge', COURT, [74, -4.8], [74, -1], world(COURT, -3.7)],
  ['Theater courtyard, railing of the terrace', COURT, [88, 8], [88, 3], world(COURT, 0.75)],
  ['Theater courtyard, railing of the bridge', COURT, [74, -5], [74, 1], world(COURT, 3.82)],
  ['Theater courtyard, railing of the outside stair', COURT, [75.5, -11], [79, -11], world(COURT, 2.2)],
  ['Theater courtyard, white wall from the plaza', COURT, [97, -6], [91, -6], world(COURT, 0.1)],
  ['Boccardo court, house with the red roof', 'boccardo-court', [12, -5], [12, -10], 0],
  ['Boccardo court, rail of the ramp', 'boccardo-court', [-23.8, 0], [-20.5, 0], -0.3],
  ['Boccardo court, wall and fence of the ramp', 'boccardo-court', [-23.8, 0], [-27, 0], 0.7],
  ['Boccardo court, hedge at the drive', 'boccardo-court', [-8, 46], [-8, 52], 2],
  ['7th Street walk, planter along the recreation center', 'seventh-walk', [4, 3], [10, 3], 0.2],
  ['7th Street walk, planter before Sweeney Hall', 'seventh-walk', [-3, -10], [-9, -10], 0.2],
  ['Washburn Hall lawn, hedge along the promenade', 'washburn-lawn', [-35, -28], [-35, -20], -0.4],
  ['Dining Commons yard, brick room under the floor', 'dining-yard', [-18, 0], [-14, 0], 1],
  ['Joe West Hall, rail along the walk', 'dining-yard', [54, 15], [51, 15], 2.6],
  ['Central Plant yard, fence of the sunken dock', 'plant-yard', [-11.5, 8], [-6, 8], 0.2],
  ['Central Plant yard, fence above the service lane', 'plant-yard', [50, -39], [50, -43], 0.2],
  ['9th Street walk, bed of Campus Village 2', 'ninth-walk', [-9, 30], [-13, 30], 0.4],
  ['San Fernando Gate, pillar', 'fernando-gate', [0, -4], [0, 0], 0.1],
  ['San Fernando side, container at Hugh Gillis Hall', 'fernando-side', [-60, -20], [-60, -15.8], 0.1],
  ['ISB lawn, rain garden', 'isb-lawn', [-8, -14], [-15, -14], 0.1],
  ['South Garage walk, ivy beside Duncan Hall', 'garage-walk', [-24, 10], [-12, 10], 0.1],
  ['South Garage walk, water pipes', 'garage-walk', [-14.4, -10], [-14.4, -15], 0.1],
  ['Uchida Hall court, garden wall', 'uchida-court', [-8, -8], [-8, 2], 0.1],
  ['Uchida Hall court, curved wall at the terrace', 'uchida-court', [15, 4], [15, 12], 0.1],
  ['Washington Square Hall, buttress', 'w25774768', [9.5, 24.5], [1, 21.9], 0],
  ['Tower Hall crossing, brick planter', 'tower-crossing', [1.8, -11.5], [1.8, -7.6], 0.1],
  ['Tower Hall crossing, garden at the arch', 'tower-crossing', [29, 2], [29, 8], 0.1],
  ['Tower Hall walk, map board', 'tower-walk', [0, -55.4], [7, -55.4], 0.1],
  ['Paseo de San Antonio, boulder', 'tower-walk', [33.6, 70], [33.6, 76], 0.1],
  ['Service Building, door', SB, [8, 1.6], [8, -2], 0.95],
  ['Service Building, railing of the deck', SB, [8, 1.6], [8, 4.2], 0.95],
  ['Service Building, railing of the long ramp', SB, [8, 4.95], [8, 7.5], 0.5],
  ['Service Building, railing of the east ramp', SB, [20.2, -12], [22.5, -12], 0.5],
  ['Service Building, slatted fence', SB, [35, -10], [35, -14], 0.3],
  ['Campus ATM Center, wall with the machines', ATM, [5, 2], [5, -3], 0],
  ['Campus ATM Center, column', ATM, [9.03, 1.5], [9.03, -0.5], 0],
];

test('walls, railings, columns and closed doors beside the stairs still block', () => {
  for (const [name, id, from, to, height] of WALLS) for (const [speed, dt] of [[4.6, 1 / 30], [22, id === EC ? 1 / 60 : 1 / 30]])
    assert.equal(walk(at(id, [from, to]), meshOf(id).position.y + height, speed, dt).arrived, false, `${name} at ${speed} m/s`);
});

test('Student Union: from the plaza up the slope to the east entrance, and nobody falls into the courtyard', () => {
  const slope = walk(at(COURT, [[95.6, -6], [96.6, 0], [97.4, 5], [97.5, 8.6], [90, 9.2], [74, 6.8]]));
  assert.ok(slope.arrived && Math.abs(slope.y - 0.75) < 0.02 && slope.up <= 0.2, `slope: ${JSON.stringify(slope)}`);
  // Along the outside of its walls and railings, a step apart: the way to the middle ends at the wall or on the stairs.
  for (const [u, v] of [[66.5, -22], [73, -20], [83.5, -20], [92, -18], [94, -12], [96.5, -4]]) {
    const across = walk(at(COURT, [[u, v], [84, -2]]), undefined, 6);
    assert.ok(across.drop < 1.1, `from ${u}, ${v}: a fall of ${across.drop.toFixed(2)} m`);
  }
  const { rings } = buildings.records.find(r => r.id === SU);
  // The ground is closed everywhere on the plaza: a person stands at the height of the plaza, not below it.
  for (let u = 64; u < 107; u += 0.7) for (let v = -34; v < 34; v += 0.7) {
    const [[x, z]] = at(COURT, [[u, v]]), h = floor(x, z), pit = u > 67 && u < 92.9 && v > -17.4 && v < 12.6 || inside(rings, x, z);
    const p = { x, y: 0.1, z }; landmarks.resolveCollision({ x: 1e5, y: 0, z: 1e5 }, R); landmarks.resolveCollision(p, R);
    if (!pit && p.x === x && p.z === z) assert.ok(h > -0.15, `ground at ${h.toFixed(2)} at ${u.toFixed(1)}, ${v.toFixed(1)}`);
  }
});

test('a player far from every landmark gets a quick answer', () => {
  assert.equal(landmarks.floorAt(5000, 5000, 0), -Infinity);
  assert.equal(landmarks.ceilAt(5000, 5000, 0), Infinity);
});
