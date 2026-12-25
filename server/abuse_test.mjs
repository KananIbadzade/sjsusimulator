// abuse_test.mjs: does the real server refuse what it should? Starts `wrangler dev` on this computer, tries each trick, and checks that
// a normal visitor beside it notices nothing. The rules themselves are tested without a server in ../test/live_room.test.js.
import assert from 'node:assert/strict';
import { startServer, PORT, ORIGIN, sleep } from './local.mjs';
import { createLive } from '../src/live.js';
import { VERSION, CLOSE, packState, packLook } from '../src/live_format.js';
import { AVATAR_PRESETS } from '../src/avatar.js';

const URL_ = `ws://localhost:${PORT}/live`;
const place = (x = 0) => ({ x, y: 0, z: 0, yaw: 0, mode: 'foot', boost: false, ground: true });
class Socket extends WebSocket { constructor(url) { super(url, { headers: { Origin: ORIGIN } }); } }

function visitor(name) {
  const live = createLive({ url: URL_, name, outfit: AVATAR_PRESETS.male, Socket, page: null });
  live.report(place());
  live.start();
  return live;
}
// A connection without our page's code. Resolves when it is open or refused.
function raw(origin = ORIGIN) {
  const s = new WebSocket(URL_, { headers: origin ? { Origin: origin } : {} });
  s.got = [];
  s.onmessage = e => s.got.push(e.data);
  s.ended = new Promise(r => { s.onclose = e => r(e.code); });
  s.ready = new Promise(r => { s.onopen = () => r(true); s.onerror = () => r(false); });
  return s;
}
const hello = JSON.stringify(['h', VERSION, 'Raw', packLook(AVATAR_PRESETS.male), packState(place())]);
const within = (ms, promise) => Promise.race([promise, sleep(ms).then(() => 'nothing happened')]);
async function until(what, ms = 5000) { for (let t = 0; t < ms && !what(); t += 50) await sleep(50); return what(); }
async function check(name, run) { await run(); console.log('ok  ', name); }

let server = await startServer();
let failed = false;
try {
  const ana = visitor('Ana');
  assert.ok(await until(() => ana.state === 'online'));

  await check('a wrong or missing origin is refused before the room', async () => {
    assert.equal(await raw('https://evil.example').ready, false);
    assert.equal(await raw('https://sjsu-simulator.pages.dev.evil.example').ready, false);
    assert.equal(await raw(null).ready, false);
  });
  const tricks = {
    'a giant message (2 MB)': 'x'.repeat(2e6), 'broken JSON': '["s",1,2', 'NaN': '["s",1,NaN,0,0,0,0,0]', 'infinity': '["s",1,1e999,0,0,0,0,0]',
    'a place outside the world': '["s",1,99999999,0,0,0,0,0]', 'binary data': new Uint8Array(64), 'a second hello': hello,
  };
  for (const [name, message] of Object.entries(tricks)) await check(`${name} ends the connection`, async () => {
    const s = raw();
    assert.ok(await s.ready);
    s.send(hello);
    s.send(message);
    assert.equal(await within(3000, s.ended), CLOSE.bad);
  });
  await check('an old page is told so', async () => {
    const s = raw();
    await s.ready;
    s.send('["h",0]');
    assert.equal(await within(3000, s.ended), CLOSE.version);
  });
  await check('a flood of 5000 messages ends the connection', async () => {
    const s = raw();
    await s.ready;
    s.send(hello);
    for (let i = 0; i < 5000; i++) s.send(`["s",${i},${i},0,0,0,0,2]`);
    assert.equal(await within(5000, s.ended), CLOSE.tooFast);
  });
  await check('an impossible name becomes a default name', async () => {
    const s = raw();
    await s.ready;
    s.send(hello.replace('Raw', '<b>'));
    assert.ok(await until(() => s.got.length));
    const [kind, , name, refused] = JSON.parse(s.got[0]);
    assert.deepEqual([kind, /^User \d+$/.test(name), refused], ['w', true, 1]);
    s.close();
  });
  await check('a flood of chat messages: one goes through, and the others hear only that one', async () => {
    const s = raw(), heard = [];
    ana.listen((what, m) => { if (what === 'said') heard.push(m.text); });
    await s.ready;
    s.send(hello);
    await sleep(3300);
    for (let i = 0; i < 15; i++) s.send(JSON.stringify(['x', `Hello number ${i}`]));
    s.send(JSON.stringify(['x', 'see www.example.org']));
    assert.ok(await until(() => heard.length));
    await sleep(500);
    assert.deepEqual(heard, ['Hello number 0']);
    s.close();
  });
  await check('the normal visitor stayed online and is alone again', async () => {
    assert.ok(await until(() => ana.people.size === 0));
    assert.equal(ana.state, 'online');
  });

  const ben = visitor('Ben');
  await check('two visitors see each other', async () => {
    assert.ok(await until(() => ana.people.size === 1 && ben.people.size === 1));
    assert.equal([...ana.people.values()][0].name, 'Ben');
  });
  await check('they still do after the room hibernated for a while', async () => {
    const s = raw();
    await s.ready;
    s.send(hello);
    await sleep(14000);
    const before = s.got.length;
    ben.report(place(3));
    assert.ok(await until(() => s.got.length > before));
    assert.equal(JSON.parse(s.got[before])[4], 0); // "start again": it had to load itself anew, so it did hibernate
    s.close();
    assert.ok(await until(() => { ana.update(); return [...ana.people.values()][0]?.person.x === 3; }));
  });
  await check('the server stops and starts again: solo, then online with the same names', async () => {
    await server.stop();
    assert.ok(await until(() => ana.state !== 'online' && ben.state !== 'online'));
    assert.equal(ana.people.size, 0);
    server = await startServer();
    assert.ok(await until(() => ana.people.size === 1 && ben.people.size === 1, 40000));
    assert.deepEqual([ana.name, ben.name], ['Ana', 'Ben']);
  });
  await check('a visitor who vanishes without a goodbye is gone', async () => {
    const { spawn } = await import('node:child_process');
    const code = `const s = new WebSocket(${JSON.stringify(URL_)}, { headers: { Origin: ${JSON.stringify(ORIGIN)} } }); s.onopen = () => s.send(${JSON.stringify(hello)}); setInterval(() => {}, 1000);`;
    const other = spawn(process.execPath, ['-e', code]);
    assert.ok(await until(() => ana.people.size === 2));
    other.kill('SIGKILL');
    assert.ok(await until(() => ana.people.size === 1));
  });
  await check('one address cannot open connections without end', async () => {
    const codes = [], open = [];
    for (let i = 0; i < 70; i++) { const s = raw(); open.push(s); s.ended.then(c => codes.push(c)); await s.ready; }
    await sleep(500);
    assert.ok(codes.length >= 8 && codes.every(c => c === CLOSE.tooMany), codes.join());
    for (const s of open) s.close();
  });
  ana.close(); ben.close();
  assert.ok(!/Ana|Ben|Hello number|127\.0\.0\.1:\d{5}/.test(server.log()), 'names or addresses in the log');
  console.log('ok   no names and no addresses in the server log');
} catch (e) {
  failed = true;
  console.error('FAIL', e, server.log().slice(-1500));
} finally { await server.stop(); }
process.exit(failed ? 1 : 0);
