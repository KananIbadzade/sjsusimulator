import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeHeightField, buildTerrain } from '../src/terrain.js';

const { terrain } = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));
const field = makeHeightField(terrain, []), { heightAt, core, x0, z0, cx, cz } = field;
const { core: _, ...coarse } = terrain;
const old = makeHeightField(coarse);
const geo = buildTerrain(field, null).children[0].geometry;
const P = geo.attributes.position.array, I = geo.index.array;
const inData = v => P[v * 3] >= x0 - 0.01 && P[v * 3] <= x0 + field.W + 0.01 && P[v * 3 + 2] >= z0 - 0.01 && P[v * 3 + 2] <= z0 + field.D + 0.01;
const tris = [];
for (let k = 0; k < I.length; k += 3) if (inData(I[k]) && inData(I[k + 1]) && inData(I[k + 2])) tris.push([I[k], I[k + 1], I[k + 2]]);

test('heightAt matches the drawn terrain in every triangle, in the core, at its seam and outside', () => {
  let worst = 0, seam = 0;
  for (const [a, b, c] of tris) for (const [u, v] of [[1 / 3, 1 / 3], [0.02, 0.02], [0.96, 0.02], [0.02, 0.96]]) {
    const w = 1 - u - v, at = i => P[a * 3 + i] * u + P[b * 3 + i] * v + P[c * 3 + i] * w;
    worst = Math.max(worst, Math.abs(at(1) - heightAt(at(0), at(2))));
  }
  for (const v of new Set(tris.flat())) seam = Math.max(seam, Math.abs(P[v * 3 + 1] - heightAt(P[v * 3], P[v * 3 + 2])));
  assert.ok(worst < 0.002, `worst difference inside a triangle: ${worst} m`);
  assert.ok(seam < 0.002, `worst difference at a vertex: ${seam} m`);
});

test('the terrain mesh is watertight and covers the data once: no crack or overlap at the core seam', () => {
  const edges = new Map();
  let flat = 0;
  for (const t of tris) {
    const [a, b, c] = t;
    const area = ((P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2])) / 2;
    assert.ok(area > 0, 'every triangle faces up');
    flat += area;
    for (let k = 0; k < 3; k++) { const p = t[k], q = t[(k + 1) % 3], key = p < q ? `${p},${q}` : `${q},${p}`; edges.set(key, (edges.get(key) || 0) + 1); }
  }
  assert.ok(Math.abs(flat / (field.W * field.D) - 1) < 1e-4, 'covers the data area exactly once');
  const open = [...edges].filter(([, n]) => n !== 2);
  assert.equal(open.length, 2 * (field.sx + field.sz), 'only the outer border has open edges');
});

test('the fine core leaves the ground outside its box as it was', () => {
  const uv = (x, z) => [0.8585 * x - 0.5128 * z, 0.5128 * x + 0.8585 * z];
  let outside = 0, moved = 0;
  for (let x = x0 + 3; x < x0 + field.W; x += 7.3) for (let z = z0 + 3; z < z0 + field.D; z += 7.1) {
    const [u, v] = uv(x, z), d = Math.abs(heightAt(x, z) - old.heightAt(x, z));
    if (u < -449 || u > 437 || v < -521 || v > 461) outside = Math.max(outside, d); else moved = Math.max(moved, d);
  }
  assert.ok(outside < 1e-9, `moved ${outside} m outside`);
  assert.ok(moved > 1, 'the core did change');
  assert.ok(core.n >= 2 && cx / core.n < 5 && cz / core.n < 5, 'core spacing');
});

// LiDAR levels (USGS 3DEP class 2) in the world's zero. The walk and the yard beside it differ by over 3 m.
test('measured places keep their level', () => {
  for (const [name, x, z, y] of [
    ['dorm walk foot', 196, 98, 0.67], ['dorm walk', 210, 89, 1.38], ['dorm walk', 223, 81, 2.15], ['dorm walk top', 233, 75, 2.54],
    ['Dining Commons yard', 230, 88, -0.83], ['dorm quad', 285, 38, 2.63], ['JWH-CVA road', 277, 50, 2.70], ['JWH-CVA road', 318, 119, 1.29],
    ['CV2-CVC way', 273, 40, 2.55], ['CV2-CVC way', 232, -28, 0.82], ['Boccardo court', 206, -158, -1.38], ['Boccardo court', 192, -138, -1.36],
    ['Boccardo court', 224, -202, -1.36], ['walk beside Boccardo', 170, -170, 0.38], ['Student Union lower entrance', 118, -185, -3.72],
  ]) assert.ok(Math.abs(heightAt(x, z) - y) < 0.25, `${name}: ${heightAt(x, z).toFixed(2)} m, LiDAR ${y} m`);
});
