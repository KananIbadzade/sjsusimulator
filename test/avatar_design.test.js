import test from 'node:test';
import assert from 'node:assert/strict';
import { SKELETON, bodyParts, headParts, hairParts } from '../src/avatar_design.js';

const SEXES = ['male', 'female'], STYLES = ['short', 'fade', 'ponytail', 'long'];
const triangles = specs => specs.reduce((n, [, g]) => n + g.attributes.position.count / 3, 0);
const lowest = specs => Math.min(...specs.map(([, g]) => { g.computeBoundingBox(); return g.boundingBox.min.y; }));

test('a person has at most 3,200 triangles and clean numbers', () => {
  for (const sex of SEXES) for (const style of STYLES) {
    const { torso, ...limbs } = bodyParts(sex), { head, eyes, eyeY } = headParts(sex), hair = hairParts(style);
    const all = triangles([...torso, ...head, ...eyes, ...hair]) + 2 * triangles(Object.values(limbs).flat());
    assert.ok(all > 2000 && all <= 3200, `${sex}, ${style}: ${all} triangles`);
    assert.ok(eyeY > 0.1 && eyeY < 0.25);
    for (const [tone, g] of [...torso, ...head, ...eyes, ...hair, ...Object.values(limbs).flat()]) {
      for (const name of ['position', 'normal']) assert.ok(g.attributes[name].array.every(Number.isFinite), `${sex}, ${style}, ${tone}: ${name}`);
      const n = g.attributes.normal;
      for (let i = 0; i < n.count; i++) assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 1e-3, `${sex}, ${style}, ${tone}: normal ${i}`);
    }
  }
});

test('the soles are at ground level when a person stands', () => {
  for (const sex of SEXES) {
    const S = SKELETON[sex];
    assert.ok(Math.abs(lowest(bodyParts(sex).shin) + S.hip - S.thigh) < 0.012, sex);
  }
});

test('the two builds differ clearly', () => {
  const { male, female } = SKELETON;
  assert.ok(male.shoulder[0] - female.shoulder[0] > 0.04);
  assert.ok(male.hip - female.hip > 0.03);
});
