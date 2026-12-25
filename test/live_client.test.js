import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSION, SEND_MS, CLOSE, packState, packLook } from '../src/live_format.js';
import { createTrack, DELAY } from '../src/live_motion.js';
import { createLive, liveAddress } from '../src/live.js';
import { AVATAR_PRESETS } from '../src/avatar.js';

const person = { x: 0, y: 0, z: 0, yaw: 0, mode: 'foot', boost: false, ground: true, seat: 0.46 };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('movement: between two places, never past the last one', () => {
  const k = createTrack(), out = {};
  k.push(1000, { ...person }); k.push(1200, { ...person, z: -1 });
  near(k.at(1100, out).z, -0.5);
  near(out.speed, 5); near(out.vFwd, 5); near(out.vRight, 0);
  near(k.at(5000, out).z, -1); near(out.speed, 0);
  near(k.at(0, out).z, 0); near(out.speed, 0);
});

test('movement: the short way round, a jump instead of a slide, and no slow slide after a rest', () => {
  const k = createTrack(), out = {}, deg = Math.PI / 180;
  k.push(1000, { ...person, yaw: 350 * deg }); k.push(1200, { ...person, yaw: 10 * deg });
  near(k.at(1100, out).yaw, 360 * deg);
  k.push(1400, { ...person, x: 400 });
  near(k.at(1390, out).x, 0); near(out.speed, 0); near(k.at(1400, out).x, 400);
  k.push(9400, { ...person, x: 401 });
  near(k.at(9200, out).x, 400); near(k.at(9300, out).x, 400.5);
});

test('movement: a walk that arrives unevenly is drawn evenly', () => {
  const k = createTrack(), out = {};
  let next = 0, before = null, most = 0, least = 9;
  for (let t = 0; t < 6000; t += 16) {
    while (next * SEND_MS + 60 + (next * 37) % 180 <= t) { k.push(next * SEND_MS, { ...person, x: next * 0.9 }); next++; }
    if (t < 1000) continue;
    const { x } = k.at(t - 60 - DELAY, out);
    if (before !== null) { most = Math.max(most, x - before); least = Math.min(least, x - before); }
    before = x;
  }
  near(most, 0.072, 0.002); near(least, 0.072, 0.002);
});

test('the address: the site itself, and on this computer only on request', () => {
  const at = u => liveAddress(new URL(u));
  assert.equal(at('https://sjsu-simulator.pages.dev/?data=sjsu'), 'wss://sjsu-simulator.pages.dev/live');
  assert.equal(at('http://localhost:5404/'), null);
  assert.equal(at('http://localhost:5404/?live'), 'ws://localhost:8787/live');
  assert.equal(at('http://127.0.0.1:5404/?live=5404'), 'ws://127.0.0.1:5404/live');
});

function setup(t, options = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 50000 });
  const sockets = [], page = new EventTarget();
  page.hidden = false;
  class Socket {
    constructor(url) { this.url = url; this.readyState = 0; this.sent = []; sockets.push(this); }
    send(m) { this.sent.push(m); }
    close(code) { this.readyState = 3; this.closed = code; }
    open() { this.readyState = 1; this.onopen(); this.get(['w', 7, 'User 4', 0]); }
    get(m) { this.onmessage({ data: typeof m === 'string' ? m : JSON.stringify(m) }); }
    end(code) { this.readyState = 3; this.onclose({ code }); }
  }
  const live = createLive({ url: 'ws://x/live', outfit: AVATAR_PRESETS.male, Socket, page, now: () => Date.now(), random: () => 0.5, ...options });
  return { live, sockets, page, wait(ms) { for (let i = 0; i < ms; i += 20) t.mock.timers.tick(Math.min(20, ms - i)); }, hide(hidden) { page.hidden = hidden; page.dispatchEvent(new Event('visibilitychange')); } };
}
const look = packLook(AVATAR_PRESETS.female), state = o => packState({ ...person, ...o });

test('it says hello, then sends only what is new: once a second alone, 5 times a second in company', t => {
  const { live, sockets, wait } = setup(t);
  live.report(person);
  live.start();
  const s = sockets[0];
  s.open();
  assert.deepEqual(JSON.parse(s.sent[0]), ['h', VERSION, '', packLook(AVATAR_PRESETS.male), state({})]);
  assert.deepEqual([live.state, live.name], ['online', 'User 4']);
  const walk = frames => { const n = s.sent.length; for (let i = 0; i < frames; i++) { wait(20); live.report({ ...person, x: walk.x = (walk.x || 0) + 0.1 }); } return s.sent.length - n; };
  assert.ok(Math.abs(walk(200) - 4) <= 1);
  s.get(['t', Date.now(), [[9, 'Ana', look, 0, ...state({ x: 5 })]], [], 0]);
  assert.ok(Math.abs(walk(200) - 20) <= 1);
  wait(1000);
  live.report({ ...person, x: walk.x });
  const n = s.sent.length;
  for (let i = 0; i < 200; i++) { wait(20); live.report({ ...person, x: walk.x }); }
  assert.equal(s.sent.length, n); // standing still costs nothing
});

test('in the character editor it has a name but no place; a change while it connects is not lost', t => {
  const { live, sockets, wait } = setup(t), heard = [];
  live.listen(what => heard.push(what));
  live.start();
  const s = sockets[0];
  s.readyState = 1; s.onopen();
  assert.equal(JSON.parse(s.sent[0])[4], null);
  live.identify({ name: 'Ana' });
  s.get(['w', 7, 'User 4', 0]);
  assert.deepEqual(JSON.parse(s.sent.at(-1)), ['i', 'Ana', packLook(AVATAR_PRESETS.male)]);
  assert.ok(!heard.includes('name')); // the answer to the old question is not news
  s.get(['w', 7, 'Ana', 0]);
  assert.deepEqual([live.state, live.name, heard.at(-1)], ['online', 'Ana', 'name']);
  live.report(person); // on the campus: at once
  assert.deepEqual(JSON.parse(s.sent.at(-1)), ['s', Date.now(), ...state({})]);
  live.identify({ outfit: AVATAR_PRESETS.female });
  assert.deepEqual(JSON.parse(s.sent.at(-1)), ['i', 'Ana', look]);
  live.close(); wait(100);
});

test('it shows the others smoothly and forgets them when they go', t => {
  const { live, sockets, wait } = setup(t);
  live.report(person); live.start();
  const s = sockets[0];
  s.open();
  s.get(['t', 1000, [[9, 'Ana', look, 0, ...state({})]], [], 0]);
  for (let i = 1; i < 10; i++) { wait(200); s.get(['t', 1000 + i * 200, [], [[9, 0, ...state({ x: i })]], []]); }
  live.update();
  const ana = live.people.get(9);
  near(ana.person.x, 9 - DELAY / 200, 0.01); near(ana.person.speed, 5, 0.01);
  assert.deepEqual([ana.name, ana.person.outfit, ana.person.mode], ['Ana', AVATAR_PRESETS.female, 'foot']);
  s.get(['c', 3, [7, 0, 0, 9, 9, 0, 12, 800, -300]]);
  assert.equal(live.online, 3);
  assert.deepEqual([...live.dots], [[12, [800, -300]]]);
  s.get(['t', 3000, [], [], [9]]);
  assert.equal(live.people.size, 0);
});

test('without a server it is solo and tries again with growing pauses', t => {
  const { live, sockets, wait } = setup(t);
  live.report(person); live.start();
  const pauses = [];
  for (let i = 0; i < 11; i++) {
    sockets.at(-1).end(1006);
    assert.equal(live.state, 'solo');
    const n = sockets.length, from = Date.now();
    while (sockets.length === n) wait(500);
    pauses.push((Date.now() - from) / 1000);
  }
  assert.deepEqual(pauses, [1, 2, 4, 8, 16, 32, 64, 128, 256, 300, 300]);
});

test('a connection that never opens is given up', t => {
  const { live, sockets, wait } = setup(t);
  live.report(person); live.start();
  wait(7000); assert.equal(live.state, 'connecting');
  wait(1100); assert.deepEqual([live.state, sockets[0].closed], ['solo', 1000]);
  wait(1000); assert.equal(sockets.length, 2);
});

test('after a restart of the server it comes back with the same name; a full room waits longer; an old page stops', t => {
  const { live, sockets, wait } = setup(t);
  live.report(person); live.start();
  sockets[0].open();
  wait(1000);
  sockets[0].end(1006);
  wait(1000);
  sockets[1].open();
  assert.equal(JSON.parse(sockets[1].sent[0])[2], 'User 4');
  sockets[1].end(CLOSE.full);
  wait(59000); assert.equal(sockets.length, 2);
  wait(1000); assert.equal(sockets.length, 3);
  sockets[2].end(CLOSE.version);
  wait(1e6); assert.equal(sockets.length, 3);
});

test('a dead connection is noticed, a hidden tab leaves, close is final', t => {
  const { live, sockets, wait, hide } = setup(t);
  live.report(person); live.start();
  sockets[0].open(); sockets[0].get('q');
  wait(29000); assert.equal(live.state, 'online');
  wait(10000); // the next ping stays without an answer
  assert.equal(sockets[0].closed, 1000);
  assert.equal(sockets.length, 2);
  sockets[1].open(); sockets[1].get('q');
  hide(true); wait(5000); hide(false); sockets[1].get('q');
  wait(20000); assert.equal(live.state, 'online'); // a short look at another tab
  hide(true); wait(21000);
  assert.deepEqual([live.state, sockets[1].closed], ['solo', 1000]);
  wait(1e6); assert.equal(sockets.length, 2);
  hide(false); assert.equal(sockets.length, 3);
  sockets[2].end(1006); hide(true); wait(30000); hide(false);
  assert.equal(sockets.length, 4); // also if it went away during a pause
  live.close(); wait(1e6);
  assert.deepEqual([live.state, sockets.length, sockets[3].closed], ['solo', 4, 1000]);
});

test('chat and moves: words, refusals and waves are told; nothing is sent while solo', t => {
  const { live, sockets } = setup(t), heard = [];
  live.listen((what, data) => { if (data) heard.push([what, data]); });
  live.report(person); live.start(); live.say('too early'); live.move(1);
  const s = sockets[0]; s.readyState = 1; s.onopen(); s.get(['w', 7, 'User 4', 0, 1]);
  assert.equal(live.chat, true); assert.ok(!s.sent.some(m => m.includes('too early')));
  live.say('Hello "you"'); live.move(2);
  assert.deepEqual(s.sent.slice(-2).map(m => JSON.parse(m)), [['x', 'Hello "you"'], ['m', 2]]);
  s.get(['x', 9, 'Ana', '<i>hi</i>']); s.get(['n', 1, 6]); s.get(['m', 9, 0]);
  assert.deepEqual(heard, [['said', { id: 9, name: 'Ana', text: '<i>hi</i>' }], ['refused', { why: 1, seconds: 6 }], ['move', { id: 9, move: 0 }]]);
  live.close();
});

test('private talks: questions, answers and words; an older server without them is noticed', t => {
  const { live, sockets } = setup(t), heard = [];
  live.listen((what, data) => { if (data) heard.push(what, data.id); });
  live.report(person); live.start();
  const s = sockets[0]; s.readyState = 1; s.onopen(); s.get(['w', 7, 'User 4', 0, 1]); assert.equal(live.private, false);
  s.get(['w', 7, 'User 4', 0, 2]); assert.deepEqual([live.chat, live.private], [true, true]);
  live.ask(9); live.answer(9, true); live.whisper('hi'); live.leaveTalk();
  assert.deepEqual(s.sent.slice(-4).map(m => JSON.parse(m)), [['a', 9], ['r', 9, 1], ['y', 'hi'], ['e']]);
  for (const m of [['a', 9, 'Ana'], ['r', 9, 0], ['b', 9, 'Ana'], ['y', 9, 'Ana', 'hi'], ['e', 9]]) s.get(m);
  assert.deepEqual(heard, ['ask', 9, 'no', 9, 'talk', 9, 'words', 9, 'end', 9]);
  live.close();
});
