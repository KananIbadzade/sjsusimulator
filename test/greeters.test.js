import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WELCOMES, LINES, READ, LONGEST } from '../src/greeter_lines.js';
import { createScript, createGreeterTalk, readingTime } from '../src/greeter_talk.js';
import { createPetitioners, STATIONS } from '../src/campus_life.js';

test('every fact names the public page where it was read, and every line is short', () => {
  assert.match(READ, /^\d{4}-\d\d-\d\d$/);
  for (const { text, from, tip, at = [] } of LINES) {
    assert.ok(tip ? !from : new URL(from).protocol === 'https:', text);
    assert.ok(at.every(i => STATIONS[i]), text);
  }
  for (const text of [...WELCOMES, ...LINES.map(l => l.text)]) assert.ok(text.length >= 10 && text.length <= LONGEST, text);
  assert.equal(new Set(LINES.map(l => l.text)).size, LINES.length);
  for (const { text } of LINES.filter(l => /U\.S\. News|Wall Street|Money mag/.test(l.text))) assert.match(text, /20\d\d/, `${text}: no year`);
});

test('no line comes twice before all were told, and lines about the place come first', () => {
  for (const station of STATIONS.keys()) {
    const script = createScript(), told = LINES.map(() => script.next(station)), here = LINES.filter(l => l.at?.includes(station)).map(l => l.text);
    assert.equal(new Set(told).size, LINES.length);
    assert.deepEqual(new Set(told.slice(0, here.length)), new Set(here));
    assert.notEqual(script.next(station), told.at(-1), 'the second round starts with another line');
  }
  const script = createScript(new Set([0, 1, 2])), told = Array.from({ length: LINES.length - 3 }, () => script.next(4));
  assert.ok(LINES.slice(0, 3).every(l => !told.includes(l.text)), 'a visitor who comes back hears new lines');
});

test('the nearest greeter speaks, and nobody speaks to a visitor far away', () => {
  const people = createPetitioners(() => 0, {});
  STATIONS.forEach(([x, z], station) => {
    people.update(1 / 60, { x: 500, z: 500 });
    assert.equal(people.update(1 / 60, { x, z: z + 40 }), null);
    people.update(1 / 60, { x: x + 3, z });
    assert.equal(people.update(1 / 60, { x: x + 3, z }).station, station);
  });
});

test('hello first, then lines one after the other; the bubble goes away with the visitor and stays on the screen', () => {
  Object.assign(globalThis, { innerWidth: 390, innerHeight: 844 });
  const el = { hidden: true, textContent: '', offsetWidth: 250, offsetHeight: 60, style: { setProperty() {} } };
  const camera = new THREE.PerspectiveCamera(75, 390 / 844, 0.1, 100), talk = createGreeterTalk({ el, camera });
  camera.position.set(0, 1.6, 6);
  const who = { station: 1, x: 0, y: 0, z: 0 }, lines = LINES.map(l => l.text), heard = [];
  for (let t = 0; t < 60; t += 1 / 30) { talk.update(1 / 30, who); if (heard.at(-1) !== el.textContent) heard.push(el.textContent); }
  assert.ok(!el.hidden && WELCOMES.includes(heard[0]) && heard.length > 6 && heard.slice(1).every(l => lines.includes(l)));
  assert.ok(readingTime(heard[1]) > 5);
  for (const x of [-2.4, 2.4]) {
    talk.update(1 / 30, { ...who, x });
    const at = +el.style.transform.match(/-?[\d.]+/)[0];
    assert.ok(at >= 125 && at <= 265, `bubble at ${at}`);
  }
  talk.update(1 / 30, null);
  assert.ok(el.hidden);
  talk.update(1 / 30, who);
  assert.ok(lines.includes(el.textContent), 'no second hello from the same person');
  talk.update(1 / 30, { ...who, z: 12 });
  assert.ok(el.hidden, 'behind the camera');
});

test('a greeter is a light person who stands on the ground, with the cap under the bubble and the paper at the hand', () => {
  const { group } = createPetitioners(() => 0, {}), [body, arm] = group.children;
  assert.equal(group.children.length, 2);
  assert.ok(group.children.every(m => m.isInstancedMesh));
  const triangles = group.children.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
  assert.ok(triangles > 1500 && triangles <= 3200, `${triangles} triangles`);
  for (const { geometry } of [body, arm]) geometry.computeBoundingBox();
  const { min, max } = body.geometry.boundingBox;
  assert.ok(Math.abs(min.y) < 0.02, `soles at ${min.y}`);
  assert.ok(max.y > 1.68 && max.y < 2.1, `cap at ${max.y}`);
  assert.ok(max.z > -min.z, 'looks along +z, where the visitor is');
  assert.ok(arm.geometry.boundingBox.max.y > 0.7 && arm.geometry.boundingBox.min.y > -0.1, 'the arm goes up from the shoulder');
});
