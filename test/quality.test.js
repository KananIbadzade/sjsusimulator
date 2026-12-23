import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuality } from '../src/quality.js';
import { U } from '../src/look.js';

function machine(touch = false) {
  Object.assign(globalThis, { innerWidth: 1200, innerHeight: 800, devicePixelRatio: 2, addEventListener() {} });
  const log = [], quality = createQuality({
    renderer: { setDrawingBufferSize() {} }, camera: { updateProjectionMatrix() {} }, trees: { setQuality() {} }, shadows: { setQuality: n => log.push(n) }, touch, recovering: false,
  });
  return { quality, log, run: (ms, frames) => { for (let i = 0; i < frames; i++) quality.sample(ms); return quality.state(); } };
}

test('a slow machine on Auto loses its shadows before any resolution, and gets them back when it runs well', () => {
  const { run } = machine();
  assert.deepEqual(run(16.7, 300), { mode: 'auto', tier: 'high', scale: 1, shadows: true });
  assert.deepEqual(run(24, 40), { mode: 'auto', tier: 'high', scale: 1, shadows: false });
  assert.deepEqual(run(16.7, 1000), { mode: 'auto', tier: 'high', scale: 1, shadows: false });
  assert.equal(run(16.7, 400).shadows, true);
  for (let i = 0; i < 3; i++) { run(24, 40); run(16.7, 1400); }
  assert.equal(run(16.7, 3000).shadows, false, 'it does not try for ever');
});

test('a machine that stays slow then loses resolution and levels as before', () => {
  const { run } = machine(), state = run(30, 2000);
  assert.equal(state.tier, 'low');
  assert.equal(state.shadows, false);
});

test('Low and phones have no shadow maps and no fine surfaces', () => {
  const pc = machine(), phone = machine(true);
  assert.equal(phone.log.at(-1), 0);
  assert.equal(U.uDetail.value, 0);
  pc.quality.setMode('medium');
  assert.equal(pc.log.at(-1), 1024);
  assert.equal(U.uDetail.value, 1);
  pc.quality.setMode('low');
  assert.equal(pc.log.at(-1), 0);
  assert.equal(U.uDetail.value, 0);
});
