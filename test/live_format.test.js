import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSION, MAX_MESSAGE, packState, unpackState, packLook, unpackLook, readMessage, cleanName } from '../src/live_format.js';

const me = { x: -12.344, y: 3.2, z: 250.5, yaw: -Math.PI / 2, mode: 'bike', boost: true, ground: true };
const outfit = { body: 'female', hairStyle: 'long', skin: '#00c6a5', hair: '#2a2420', top: '#0055a2', pants: '#2d3748', backpack: '#e5a823' };

test('a state survives the way there and back', () => {
  assert.deepEqual(packState(me), [-1234, 320, 25050, 270, 1, 3]);
  const back = unpackState(packState(me));
  assert.ok(Math.abs(back.x - me.x) < 0.01 && Math.abs(back.yaw - 1.5 * Math.PI) < 0.01);
  assert.deepEqual([back.mode, back.boost, back.ground], ['bike', true, true]);
  assert.equal(unpackState(packState({ ...me, mode: 'sit', seat: 0.52 })).seat, 0.52);
  assert.deepEqual(unpackLook(packLook(outfit)), outfit);
});

test('a person outside the world or with a broken number is not sent', () => {
  for (const bad of [{ x: NaN }, { y: Infinity }, { z: 9999 }, { x: -5000 }, { yaw: NaN }, { mode: 'dance' }]) assert.equal(packState({ ...me, ...bad }), null);
});

test('the server reads our messages and nothing else', () => {
  const state = packState(me), look = packLook(outfit);
  assert.equal(readMessage(JSON.stringify(['h', VERSION, 'Ana', look, state])).name, 'Ana');
  assert.equal(readMessage(JSON.stringify(['h', VERSION, 'Ana', look, null])).state, null);
  assert.equal(unpackState(packState({ ...me, mode: 'swim' })).mode, 'swim');
  assert.equal(readMessage(JSON.stringify(['h', 99])).version, 99);
  assert.deepEqual(readMessage(JSON.stringify(['s', 5, ...state])).state, state);
  assert.equal(readMessage(JSON.stringify(['i', 'Ana', look])).kind, 'i');
  for (const bad of ['', '{', 'null', '{}', '[]', '["s"]', '["s",1,NaN,0,0,0,0,0]', '["s",1,1e999,0,0,0,0,0]', '["s",1,null,0,0,0,0,0]', '["s",1,1.5,0,0,0,0,0]',
    '["s",1,"1",0,0,0,0,0]', '["s",1,999999999,0,0,0,0,0]', '["s",1,0,0,0,360,0,0]', '["s",1,0,0,0,0,9,0]', '["s",1,0,0,0,0,4,0]', '["s",1,0,0,0,0,0,0,46]', '["s",-1,0,0,0,0,0,0]', '["s",0,0,0,0,0,0]', '["x",1]',
    `["h",${VERSION},"Ana"]`, `["h",${VERSION},7,${JSON.stringify([look, state]).slice(1)}`, '["i","Ana",[0,0,0,0,0,0,16777216]]',
    JSON.stringify(['i', 'a'.repeat(MAX_MESSAGE), look]), new ArrayBuffer(8)]) assert.equal(readMessage(bad), null, String(bad).slice(0, 60));
});

test('names: any language, 2 to 15 characters, tidied', () => {
  for (const good of ['Al', 'José', 'Zoë-Ann', 'Nguyễn Văn', 'Анна', '李小龍', 'สมชาย', 'प्रिया', 'فاطمة', 'J. R. Smith', 'x_X_99', 'O.K.', '٣٤ علي']) {
    assert.deepEqual(cleanName(good), { name: good.normalize('NFKC'), problem: '' }, good);
  }
  assert.equal(cleanName('  Ana \n\t Maria ').name, 'Ana Maria');
  assert.equal(cleanName('Ｆｕｌｌ').name, 'Full');                     // wide letters
  assert.equal(cleanName('A\u200bn\u202ea\u2066\ufeff').name, 'Ana');   // invisible, right-to-left override
  assert.equal(cleanName('Jose\u0301').name, 'José');
  for (const bad of ['', 'A', '\u200b\u200b\u200b', 'a'.repeat(16), '--', '. .', '<b>hi', 'a@b', 'hi 😀', 'a\u0301\u0301\u0301\u0301b', '\u0301\u0301ab', 'ﷺ', '\u3164\u3164\u3164']) {
    assert.notEqual(cleanName(bad).problem, '', JSON.stringify(bad));
  }
});

test('lying on the grass and the cap and gown go through', () => {
  const me = { x: 1, y: 2, z: 3, yaw: 0, mode: 'lie', boost: false, ground: true, gown: false }, back = unpackState(packState(me));
  assert.deepEqual([back.mode, back.gown, back.ground], ['lie', false, true]);
  const robed = unpackState(packState({ ...me, mode: 'foot', gown: true })); assert.deepEqual([robed.gown, robed.ground, robed.boost], [true, true, false]);
});
