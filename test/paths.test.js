import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeHeightField } from '../src/terrain.js';
import { buildBuildings } from '../src/buildings.js';
import { LANDMARKS, buildLandmarks } from '../src/landmarks/index.js';
import { buildPathGeometry } from '../src/paths_geom.js';

const data = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));
const field = makeHeightField(data.terrain), { heightAt } = field, skipIds = new Set(Object.keys(LANDMARKS));
const buildings = buildBuildings(data, heightAt, skipIds), { floorAt } = buildLandmarks(buildings.records, heightAt, buildings.grid);

// heightAt equals the drawn terrain triangles (terrain.test.js), so this compares drawn surface with drawn surface.
test('no ground shows through a road, walk or step strip, sampled every 0.25 m or finer', () => {
  const { group } = buildPathGeometry({ data, field, heightAt, buildings, ground: { plazas: [], blocked: () => false }, floorAt, skipIds });
  const places = new Map();
  let samples = 0;
  for (const mesh of group.children.filter(o => o.isMesh)) {
    const a = mesh.geometry.attributes.position.array;
    for (let k = 0; k < a.length; k += 9) {
      const ux = a[k + 3] - a[k], uy = a[k + 4] - a[k + 1], uz = a[k + 5] - a[k + 2], vx = a[k + 6] - a[k], vy = a[k + 7] - a[k + 1], vz = a[k + 8] - a[k + 2];
      if (Math.abs(uz * vx - ux * vz) < 2e-3) continue; // a curb's upright face
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz), Math.hypot(ux - vx, uz - vz)) / 0.25));
      for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
        const x = a[k] + (ux * i + vx * j) / n, z = a[k + 2] + (uz * i + vz * j) / n;
        samples++;
        if (a[k + 1] + (uy * i + vy * j) / n < heightAt(x, z)) places.set(`${Math.round(x / 5) * 5}, ${Math.round(z / 5) * 5}`, true);
      }
    }
  }
  assert.ok(samples > 1e6, `${samples} samples`);
  assert.deepEqual([...places.keys()], [], 'places where the ground is above a strip');
});
