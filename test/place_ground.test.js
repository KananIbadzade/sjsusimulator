import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorld, triangles } from './world.js';

const world = buildWorld(), { heightAt, landmarks } = world;

// Paving, joints and beds of an outdoor place are thin layers over the ground: they may not sink into it or float over it.
for (const id of ['chavez-plaza', 'art-courtyard', 'art-walks', 'san-carlos-walk', 'clark-walks', 'union-terrace', 'union-north']) test(`${id}: the layers on the ground lie on the ground`, () => {
  let layers = 0;
  triangles(landmarks.group.children.find(o => o.name === `landmark:${id}`), (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const over = (a, b, c) => { const s = a + b + c, x = (a * ax + b * bx + c * cx) / s, z = (a * az + b * bz + c * cz) / s; return (a * ay + b * by + c * cy) / s - heightAt(x, z); };
    if (![[1, 0, 0], [0, 1, 0], [0, 0, 1]].every(p => over(...p) > 0.03 && over(...p) < 0.1)) return;
    layers++;
    for (const p of [[1, 1, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1], [3, 1, 0], [0, 3, 1], [1, 0, 3]])
      assert.ok(over(...p) > 0.01 && over(...p) < 0.13, `${over(...p).toFixed(3)} m over the ground near ${ax.toFixed(1)}, ${az.toFixed(1)}`);
  });
  assert.ok(layers > 1000, `${layers} triangles`);
});

test('the places stay within the budget of a landmark', () => {
  for (const id of ['chavez-plaza', 'art-courtyard', 'art-walks', 'san-carlos-walk', 'clark-walks', 'union-terrace', 'union-north']) {
    let n = 0, meshes = 0;
    landmarks.group.children.find(o => o.name === `landmark:${id}`).traverse(o => { if (o.isMesh) { meshes++; n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } });
    assert.ok(n < 20000 && meshes <= 3, `${id}: ${n} triangles in ${meshes} meshes`);
  }
});
