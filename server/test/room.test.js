import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSION, SEND_MS, CLOSE, WHY, NO, ASK_MS, packState, packLook } from '../../src/live_format.js';
import { allowed, enter } from '../src/gate.js';
import { Room, MAX_PEOPLE } from '../src/room.js';
import { AVATAR_PRESETS } from '../../src/avatar.js';

// A stand-in for what Cloudflare gives the room: connections with an attachment, and one alarm.
function makeRoom(t, env = {}) {
  try { t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e12 }); } catch { /* A second room in one test. */ }
  const sockets = [], alarm = { at: null };
  const ctx = {
    getWebSockets: () => sockets.filter(s => s.open), acceptWebSocket: s => sockets.push(s),
    storage: { getAlarm: async () => alarm.at, setAlarm: async at => { alarm.at = at; }, deleteAlarm: async () => { alarm.at = null; } },
  };
  const h = { room: new Room(ctx, env), alarm, sockets };
  h.connect = () => {
    const s = { open: true, got: [], kept: null, send(m) { this.got.push(m); }, close(code) { this.open = false; this.code ??= code; },
      serializeAttachment(v) { this.kept = structuredClone(v); }, deserializeAttachment() { return structuredClone(this.kept); } };
    s.say = m => h.room.webSocketMessage(s, typeof m === 'string' ? m : JSON.stringify(m));
    s.last = kind => { const all = s.got.filter(m => m.startsWith(`["${kind}"`)); return all.length ? JSON.parse(all.at(-1)) : null; };
    ctx.acceptWebSocket(s);
    h.room.join(s, Date.now());
    return s;
  };
  h.hello = (name, x = 0, z = 0) => { const s = h.connect(); s.say(['h', VERSION, name, look, at(x, z)]); return s; };
  h.sleep = () => { h.room = new Room(ctx, env); }; // hibernation: only the connections and their attachments stay
  h.beat = (n = 1) => { for (let i = 0; i < n; i++) t.mock.timers.tick(SEND_MS); };
  h.wait = ms => t.mock.timers.tick(ms);
  return h;
}
const look = packLook(AVATAR_PRESETS.male);
const at = (x, z = 0) => packState({ x, y: 0, z, yaw: 0, mode: 'foot', boost: false, ground: true });

test('the door: our pages only', () => {
  const site = 'sjsu-simulator.pages.dev';
  for (const ok of [`https://${site}`, `https://live-players.${site}`]) assert.ok(allowed(ok, site), ok);
  assert.ok(allowed('http://localhost:5404', 'localhost') && allowed('http://127.0.0.1:5390', '127.0.0.1'));
  for (const bad of [null, '', 'null', 'https://evil.example', `https://${site}.evil.example`, `https://evil-${site}`, `http://${site}`, `https://${site}:8443`, 'http://localhost:5404']) {
    assert.equal(allowed(bad, site), false, String(bad));
  }
  const ask = headers => enter(new Request(`https://${site}/live`, { headers }), {}).status;
  assert.equal(ask({}), 426);
  assert.equal(ask({ Upgrade: 'websocket', Origin: 'https://evil.example' }), 403);
  assert.equal(ask({ Upgrade: 'websocket', Origin: `https://${site}` }), 503); // the room is not connected to the site yet
});

test('people nearby see each other; those far away are only a dot', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben', 50), c = h.hello('Cem', 900);
  h.beat();
  assert.deepEqual(a.last('t')[2].map(n => n[1]), ['Ben']);
  assert.equal(a.last('t')[4], 0);
  assert.deepEqual(c.last('t')[2], []);
  h.beat(20);
  assert.equal(a.last('c')[1], 3);
  assert.deepEqual(a.last('c')[2].slice(6), [3, 900, 0]);

  const heard = s => s.got.filter(m => m.startsWith('["t"')).length, before = heard(c);
  b.say(['s', Date.now() - 1e12, ...at(51)]);
  h.wait(120); b.say(['s', Date.now() - 1e12, ...at(52)]); h.wait(80);
  assert.deepEqual(a.last('t').slice(2), [[], [[2, 80, ...at(52)]], []]); // one message with the newest place, and how old it is
  assert.equal(heard(c), before);
  b.say(['s', Date.now() - 1e12, ...at(700)]);
  h.beat();
  assert.deepEqual(a.last('t')[4], [2]);
  assert.deepEqual(c.last('t')[2][0][1], 'Ben');
});

test('a visitor who only chooses a name is not shown and not counted', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.connect();
  b.say(['h', VERSION, 'Ben', look, null]);
  h.beat(20);
  assert.deepEqual([b.last('w')[2], b.last('t'), a.last('c')[1], a.last('t')[2]], ['Ben', null, 1, []]);
  b.say(['s', Date.now() - 1e12, ...at(5)]);
  h.beat();
  assert.deepEqual([a.last('t')[2][0][1], b.last('t')[2][0][1], a.last('c')[1]], ['Ben', 'Ana', 2]);
});

test('places that arrive unevenly keep the time when they were sent', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben', 5), times = [];
  h.beat();
  for (let i = 0; i < 20; i++) { // sent every 200 ms by a clock of its own, on the way for 0 to 150 ms
    const late = (i * 70) % 160;
    h.wait(late); b.say(['s', 7000 + i * 200, ...at(5 + i)]); h.wait(200 - late);
    const m = a.last('t'); if (m[3].length) times.push(m[1] - m[3][0][1]);
  }
  const steps = times.slice(1).map((x, i) => x - times[i]).filter(Boolean);
  assert.ok(steps.length > 10 && steps.slice(3).every(s => Math.abs(s - 200) < 25 || Math.abs(s - 400) < 25), steps.join());
  b.say(['s', 1e12 - 1, ...at(9)]); // a clock that makes no sense
  h.beat();
  assert.ok(a.last('t')[3][0][1] <= SEND_MS);
});

test('a new name or outfit is told, a bad name is replaced', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('<b>');
  assert.match(b.last('w')[2], /^User 1$/);
  assert.equal(b.last('w')[3], 1);
  h.beat();
  b.say(['i', 'Ben', look]);
  h.beat();
  assert.equal(b.last('w')[3], 0);
  assert.equal(a.last('t')[2][0][1], 'Ben');
});

test('the beat stops when nothing changes, and hibernation loses nobody', async t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben', 10);
  h.beat(20);
  assert.equal(h.room.timer, null);
  h.sleep();
  h.room.webSocketClose(b, 1001);
  h.beat();
  assert.deepEqual(a.last('t').slice(2), [[], [], 0]); // it does not know what Ana saw, so it says: start again, nobody is here
  h.sleep();
  const c = h.hello('Cem', 5);
  h.beat();
  assert.equal(a.last('t')[2][0][1], 'Cem');
  assert.notEqual(c.last('w')[1], a.last('w')[1]);
  a.say(['s', Date.now() - 1e12, ...at(3)]);
  h.beat();
  assert.deepEqual(c.last('t')[3], [[a.last('w')[1], SEND_MS, ...at(3)]]);
  await h.room.webSocketClose(a, 1000); await h.room.webSocketClose(c, 1000);
  assert.equal(h.room.timer, null);
  assert.equal(h.alarm.at, null);
});

test('at most 40 people around one visitor, the nearest', t => {
  const h = makeRoom(t), a = h.hello('Ana');
  for (let i = 1; i <= 60; i++) h.hello('P' + (100 + i), i);
  h.beat();
  const seen = a.last('t')[2].map(n => n[4] / 100);
  assert.equal(seen.length, 40);
  assert.equal(Math.max(...seen), 40);
});

test('a flood, broken messages and wrong versions end the connection', t => {
  const h = makeRoom(t), a = h.hello('Ana');
  for (let i = 0; i < 20; i++) { h.wait(200); a.say(['s', Date.now() - 1e12, ...at(i)]); }
  assert.ok(a.open);
  for (let i = 0; i < 100; i++) a.say(['s', Date.now() - 1e12, ...at(i)]);
  assert.equal(a.code, CLOSE.tooFast);
  for (const bad of ['{', '["s",1,NaN,0,0,0,0,0]', 'x'.repeat(5000), ['h', VERSION, 'Twice', look, at(0)]]) {
    const s = h.hello('Ben');
    s.say(bad);
    assert.equal(s.code, CLOSE.bad);
  }
  const early = h.connect(); early.say(['s', Date.now() - 1e12, ...at(0)]);
  assert.equal(early.code, CLOSE.bad);
  const old = h.connect(); old.say(['h', VERSION + 1, { any: 'thing' }]);
  assert.equal(old.code, CLOSE.version);
  h.beat();
  assert.equal(h.room.people.size, 0);
});

test('a silent visitor is dropped, one who only pings stays', async t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben');
  for (let i = 0; i < 4; i++) { h.wait(30000); a.say('p'); }
  h.sleep(); // the last sign of life is in the attachment
  await h.room.alarm();
  assert.deepEqual([a.open, b.open, b.code], [true, false, CLOSE.silent]);
  assert.ok(h.alarm.at > Date.now());
  assert.equal(a.got.at(-1), 'q');
});

test('the room has a top number of people, and one address cannot join too often', async t => {
  const h = makeRoom(t, { JOINS_PER_MINUTE: '1000' }), answers = [];
  // Node has no WebSocketPair, and its Response does not know status 101.
  const plain = globalThis.Response;
  globalThis.WebSocketPair = function () { this[0] = {}; this[1] = { accept() {}, serializeAttachment() {}, close(code) { answers.push(code); } }; };
  globalThis.Response = function () {};
  t.after(() => { delete globalThis.WebSocketPair; globalThis.Response = plain; });
  const come = (address = '203.0.113.7') => h.room.fetch(new Request('https://x/live', { headers: { 'CF-Connecting-IP': address } }));
  for (let i = 0; i < MAX_PEOPLE; i++) await come();
  assert.deepEqual(answers, []);
  await come();
  assert.deepEqual(answers, [CLOSE.full]);
  h.room.people.clear();
  h.room.joins = 60;
  await come();
  assert.equal(answers.at(-1), CLOSE.tooMany);
  for (let i = 0; i < 61; i++) await come(`2001:db8:1:2::${i}`); // one home, many addresses
  assert.equal(answers.length, 3);
  assert.ok(!JSON.stringify([...h.room.addresses.count]).includes('203.0'));
  h.wait(61000);
  await come();
  assert.equal(answers.length, 3);
});

test('chat: everybody on the campus hears it at once, whoever chooses a name does not', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben', 2000), c = h.connect();
  c.say(['h', VERSION, 'Cem', look, null]);
  assert.equal(a.last('w')[4], 2);
  h.wait(4000);
  a.say(['x', '  Hello\n<b>you</b> ']);
  for (const s of [a, b]) assert.deepEqual(s.last('x'), ['x', 1, 'Ana', 'Hello <b>you</b>']);
  assert.equal(c.last('x'), null);
  c.say(['x', 'Hello']); assert.equal(a.got.filter(m => m.startsWith('["x"')).length, 1);
  a.say(['x', 'Too soon']);
  assert.deepEqual(a.last('n'), ['n', WHY.early, 6]); assert.equal(b.last('n'), null); assert.equal(b.last('x')[3], 'Hello <b>you</b>');
  h.wait(7000); a.say(['x', 'hello <b>YOU</b>']); assert.equal(a.last('n')[1], WHY.same);
  assert.ok(!JSON.stringify(h.sockets.map(s => s.kept)).includes('Hello'), 'no text is kept');
});
test('chat: a pause outlives hibernation, and the switch turns the chat off', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben');
  h.wait(4000);
  for (let i = 0; i < 3; i++) { a.say(['x', 'see www.example.org']); h.wait(1000); }
  assert.equal(a.last('n')[1], WHY.contact);
  h.room.people.get(a).talk.pause = Date.now() + 200000; h.room.keep(a, h.room.people.get(a));
  h.sleep(); a.say(['x', 'Hello again']);
  assert.deepEqual(a.last('n'), ['n', WHY.paused, 200]); assert.equal(b.last('x'), null);
  const off = makeRoom(t, { CHAT: 'off' }), c = off.hello('Cem');
  assert.equal(c.last('w')[4], 0); off.wait(9000); c.say(['x', 'Hello']); assert.deepEqual([c.last('n'), c.last('x')], [['n', WHY.off, 0], null]);
});
test('a wave goes to people nearby, once a second; nonsense ends the connection', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben', 50), c = h.hello('Cem', 900);
  h.wait(2000); a.say(['m', 2]); a.say(['m', 1]);
  assert.deepEqual([b.last('m'), c.last('m'), a.last('m')], [['m', 1, 2], null, null]);
  h.wait(1000); a.say(['m', 1]); assert.deepEqual(b.last('m'), ['m', 1, 1]);
  for (const bad of [['m', 6], ['m', -1], ['m', 'x'], ['x', 5], ['x'], ['x', 'a', 'b']]) { const s = h.hello('Dan'); s.say(bad); assert.equal(s.code, CLOSE.bad, JSON.stringify(bad)); }
});

test('private talk: ask, yes, words for two only, end', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben', 5), c = h.hello('Cem', 8), count = (s, k) => s.got.filter(m => m.startsWith(`["${k}"`)).length;
  h.wait(4000);
  a.say(['a', 2]); assert.deepEqual(b.last('a'), ['a', 1, 'Ana']);
  c.say(['a', 2]); assert.deepEqual(c.last('r'), ['r', 2, NO.busy]);
  c.say(['r', 1, 1]); assert.equal(c.last('b'), null, 'nobody can answer for somebody else');
  b.say(['r', 1, 1]); assert.deepEqual([a.last('b'), b.last('b')], [['b', 2, 'Ben'], ['b', 1, 'Ana']]);
  a.say(['y', 'Hello Ben']); assert.deepEqual([a.last('y'), b.last('y')], [['y', 1, 'Ana', 'Hello Ben'], ['y', 1, 'Ana', 'Hello Ben']]);
  a.say(['y', 'and more']); assert.equal(a.last('n')[1], WHY.early, 'the same limits');
  h.sleep(); // hibernation keeps the pair, but no words
  assert.ok(!JSON.stringify(h.sockets.map(s => s.kept)).includes('Hello'));
  b.say(['y', 'see www.example.org']); assert.equal(b.last('n')[1], WHY.contact);
  h.wait(9000); b.say(['y', 'Hi Ana']); assert.equal(a.last('y')[3], 'Hi Ana');
  assert.deepEqual([count(c, 'y'), count(c, 'x'), count(c, 'b')], [0, 0, 0]);
  c.say(['a', 1]); assert.deepEqual(c.last('r'), ['r', 1, NO.busy]);
  c.say(['y', 'let me in']); assert.equal(count(a, 'y') + count(b, 'y'), 4);
  b.say(['e']); assert.deepEqual([a.last('e'), b.last('e')], [['e', 2], ['e', 1]]);
  h.wait(9000); a.say(['y', 'Still there?']); assert.equal(b.last('y')[3], 'Hi Ana');
});
test('private talk: no, no answer, too far, and not again for five minutes', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben', 5), c = h.hello('Cem', 60);
  a.say(['a', 2]); assert.deepEqual(a.last('r'), ['r', 2, NO.later], 'not in the first seconds');
  h.wait(4000);
  a.say(['a', 3]); assert.deepEqual(a.last('r'), ['r', 3, NO.away]);
  for (const id of [1, 99]) { a.say(['a', id]); assert.deepEqual(a.last('r'), ['r', id, NO.away]); }
  a.say(['a', 2]); b.say(['r', 1, 0]); assert.deepEqual(a.last('r'), ['r', 2, NO.declined]);
  const asked = () => b.got.filter(m => m.startsWith('["a"')).length;
  h.wait(60000); a.say(['a', 2]); assert.deepEqual([a.last('r')[2], asked()], [NO.later, 1]);
  h.wait(270000); a.say(['a', 2]); assert.equal(asked(), 2);
  h.wait(ASK_MS + 100); b.say(['r', 1, 1]); assert.deepEqual([b.last('b'), b.last('r')], [null, ['r', 1, NO.away]], 'too late');
  h.wait(6000); a.say(['a', 2]); assert.equal(asked(), 2, 'no answer is a no');
  b.say(['a', 1]); assert.deepEqual(a.last('a'), ['a', 2, 'Ben'], 'but Ben may ask');
});
test('private talk: whoever leaves ends it, also a question; the switch stops it', t => {
  const h = makeRoom(t), a = h.hello('Ana'), b = h.hello('Ben', 5);
  h.wait(4000); a.say(['a', 2]); b.say(['r', 1, 1]); h.sleep();
  h.room.webSocketClose(b, 1001); assert.deepEqual(a.last('e'), ['e', 2]); a.say(['y', 'Ben?']); assert.equal(a.last('y'), null);
  const c = h.hello('Cem', 3); h.wait(6000); a.say(['a', 3]); h.room.webSocketClose(a, 1001); assert.deepEqual(c.last('e'), ['e', 1]);
  c.say(['r', 1, 1]); assert.equal(c.last('b'), null);
  const off = makeRoom(t, { CHAT: 'off' }), d = off.hello('Dan'), e = off.hello('Eli'); off.wait(4000); d.say(['a', 2]); assert.equal(e.last('a'), null);
  for (const bad of [['a'], ['a', 'x'], ['a', 0], ['r', 1], ['r', 1, 2], ['e', 1], ['y', 3]]) { const s = h.hello('Fay'); s.say(bad); assert.equal(s.code, CLOSE.bad, JSON.stringify(bad)); }
});
