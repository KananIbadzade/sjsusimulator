import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeHeightField } from '../src/terrain.js';
import { buildBuildings } from '../src/buildings.js';
import { LANDMARKS, buildLandmarks } from '../src/landmarks/index.js';
import { inside, closest } from '../src/geom.js';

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
function walk(points, y, speed = 4.6, dt = 1 / 30) {
  collide({ x: 1e5, y: 0, z: 1e5 }); // away from every landmark: forgets the walk before
  const p = { x: points[0][0], y: 0, z: points[0][1] };
  p.y = floor(p.x, p.z, y ?? heightAt(p.x, p.z));
  let vy = 0, up = 0, drop = 0;
  for (const [gx, gz] of points.slice(1)) {
    for (let still = 0, last = Infinity, n = 0; ; n++) {
      const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.3) break;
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
    }
  }
  return { arrived: true, y: p.y, up, drop };
}

const meshOf = id => landmarks.group.children.find(o => o.name === `landmark:${id}`);
const at = (id, pts) => pts.map(([u, v]) => { const p = meshOf(id).localToWorld(new THREE.Vector3(u, 0, v)); return [p.x, p.z]; });
const EC = 'w25774723', KING = 'w25774796';
const scale = (id, h) => buildings.records.find(r => r.id === id).h / h;
const portal = (u, v) => [-52.45 + 0.8639 * u + 0.5058 * v, -27.05 - 0.5036 * u + 0.8626 * v]; // King Library, from its corner at 4th Street

// [name, landmark, way up in the model's own metres, height of the last point above the model's zero]
const STAIRS = [
  ['Event Center, north entrance', EC, [[-78, -12.3], [-73, -12.3], [-62, -12.3], [-59, -20], [-41, -23], [-33, -23], [-30.7, -20]], 6.37],
  ['Event Center, south entrance', EC, [[-78, 21.2], [-73, 21.2], [-59, 21.2], [-50, 21.2], [-40, 23.7], [-30.7, 23.7]], 6.37],
  ['Event Center, across the upper deck to the rotunda terrace', EC, [[-78, 21.2], [-59, 21.2], [-40, 23.7], [-30.7, 20], [-30.7, -20], [-33, -23], [-41, -23], [-59, -20], [-58, -14]], 4.25],
  ['Boccardo, west stairs', 'w25774691', [[-50, 6.2], [-40, 6.1], [-36, 6]], 4.88],
  ['Associated Students House, front steps', 'w372288906', [[5.05, 15], [5.05, 10.2]], 1.05 * scale('w372288906', 10.7)],
  ['Associated Students House, side steps', 'w372288906', [[-9.2, 10.1], [-5.5, 10.1]], 1.05 * scale('w372288906', 10.7)],
  ['Associated Students House, ramp', 'w372288906', [[8.96, -4.5], [8.96, 9.6], [6.2, 9.6]], 1.05 * scale('w372288906', 10.7)],
  ['Clark Hall, south-west stairs', 'w411542659', [[-36.8, 24.5], [-36.8, 16.5]], 2.15],
  ['Clark Hall, south-east stairs', 'w411542659', [[36.75, 24.5], [36.75, 16.7]], 2.15],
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
  ['Washington Square Hall, south door', 'w25774768', [[6.03, 24.5], [6.03, 21.7]], 0.52 * scale('w25774768', 12.14)],
  ['Spartan Complex East, porch steps', 'r7974256', [[67, -33.5], [67, -29.1], [65.8, -28.85], [65.55, -27.5]], 0.16],
  ['Spartan Complex East, porch side walk', 'r7974256', [[54.5, -28.8], [64.9, -28.87], [65.55, -27.5]], 0.16],
  ['Arch plaza, from the Paseo past the fountain and through the arch', 'chavez-plaza', [[-20, 3.5], [-3, 3.2], [3, 2.6], [6.5, 0.2], [13, 0.1], [16.5, 0.2]], 0.16],
  ['Arch plaza, from the Student Union walk through the arch', 'chavez-plaza', [[60, 0], [20, -0.5], [13, 0], [6.5, 0.2]], 0.08],
  ['Art Building courtyard, from the walk over the garden hill', 'art-courtyard', [[30.5, -63], [30.5, -56], [34.4, -48.6], [36.4, -48.4], [40.6, -44]], 0.75],
  ['Art Building courtyard, into the planted bed from the east', 'art-courtyard', [[49.4, -63], [51.4, -58], [52.4, -50], [51.4, -45.6], [47.5, -46.6]], 0.33],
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
];

for (const [name, id, way, height] of STAIRS) test(`${name}: up and down`, () => {
  const pts = at(id, way), top = meshOf(id).position.y + height;
  for (const [mode, speed, dt] of [['walking', 6, 1 / 30], ['sprinting', 12.4, 1 / 60], ['on a bike', 14.5, 1 / 60]]) {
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

// [name, landmark, from, toward, height of the start above the model's zero]
const WALLS = [
  ['Event Center, wall beside the north stairs', EC, [-67, -12], [-67, -20], 2.6],
  ['Event Center, wall beside the south stairs', EC, [-66, 21], [-66, 12], 3.4],
  ['Event Center, north terrace from the ground', EC, [-55, -34], [-55, -26], 0],
  ['Event Center, box office from the ground', EC, [-66, 37], [-66, 30], 0],
  ['Event Center, pylon', EC, [-78, -7.3], [-68, -7.3], 0],
  ['Event Center, closed doors on the upper deck', EC, [-30.7, 0], [-24, 0], 6.7],
  ['Event Center, railing over the Sport Club roof', EC, [-31, 5], [-38, 5], 6.7],
  ['Event Center, railing of the north terrace', EC, [-55, -26], [-55, -33], 4.6],
  ['Event Center, railing of the south terrace', EC, [-40, 30], [-40, 36], 6.7],
  ['Boccardo, parapet of the stairs', 'w25774691', [-42, 6], [-42, 10], 2.5],
  ['Boccardo, closed door', 'w25774691', [-36, 6], [-32, 6], 4.9],
  ['Associated Students House, front wall', 'w372288906', [5, 10], [5, 5], 1.05],
  ['Associated Students House, balustrade', 'w372288906', [-4.5, 10], [-4.5, 14], 1.05],
  ['Clark Hall, landing rail', 'w411542659', [-36.8, 18], [-40, 18], 2.2],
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
  ['Corporation Yard, landing rail', 'w25790942', [250.5, -191], [250.5, -187], 3.2],
  ['Hugh Gillis Hall, door', 'w25774784', [-202.77, -257.4], [-202.77, -252], 0],
  ['King Library, lobby glass', KING, portal(10, 3), portal(10, 9), 1.1],
];

test('walls, railings, columns and closed doors beside the stairs still block', () => {
  for (const [name, id, from, to, height] of WALLS) for (const [speed, dt] of [[4.6, 1 / 30], [22, id === EC ? 1 / 60 : 1 / 30]])
    assert.equal(walk(at(id, [from, to]), meshOf(id).position.y + height, speed, dt).arrived, false, `${name} at ${speed} m/s`);
});

test('a player far from every landmark gets a quick answer', () => {
  assert.equal(landmarks.floorAt(5000, 5000, 0), -Infinity);
  assert.equal(landmarks.ceilAt(5000, 5000, 0), Infinity);
});
