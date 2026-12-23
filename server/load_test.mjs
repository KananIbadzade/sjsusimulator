// load_test.mjs: how much traffic do many people make? Starts `wrangler dev` on this computer, lets simulated people walk about for a
// minute with the page's own code (src/live.js), and prints the numbers.   node load_test.mjs [people ...]   default: 50 100
import { startServer, PORT, ORIGIN, sleep } from './local.mjs';
import { createLive } from '../src/live.js';
import { AVATAR_PRESETS } from '../src/avatar.js';
import { MAX_PEOPLE } from './src/room.js';

const SECONDS = +process.env.SECONDS || 60;
const FREE_REQUESTS = 100000, MESSAGES_PER_REQUEST = 20, FREE_GBS = 13000, GB = 0.128; // Cloudflare's free plan, Dec 2026
const sizes = process.argv.slice(2).map(Number);
const quantile = (list, q) => list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))];

async function run(people) {
  const count = { in: 0, out: 0, bytesIn: 0, bytesOut: 0 }, delays = [], born = new Map(); // born: "x,y,z" -> when that place was sent
  class Counted extends WebSocket {
    constructor(url) {
      super(url, { headers: { Origin: ORIGIN } });
      this.addEventListener('message', ({ data }) => {
        count.out++; count.bytesOut += Buffer.byteLength(data);
        if (!data.startsWith('["t"')) return;
        const now = performance.now();
        for (const m of JSON.parse(data)[3]) { const t = born.get(m.slice(2, 5).join()); if (t) delays.push(now - t); }
      });
    }
    send(m) {
      count.in++; count.bytesIn += m.length;
      if (m.startsWith('["s"')) born.set(JSON.parse(m).slice(1, 4).join(), performance.now());
      super.send(m);
    }
  }

  const crowd = Array.from({ length: people }, (_, i) => {
    const live = createLive({ url: `ws://localhost:${PORT}/live`, name: `Walker ${i}`, outfit: AVATAR_PRESETS[i % 2 ? 'male' : 'female'], Socket: Counted, page: null });
    // Everybody walks in circles on the main campus, about 500 x 400 m.
    return { live, cx: Math.random() * 500 - 300, cz: Math.random() * 400 - 200, r: 5 + Math.random() * 30, a: Math.random() * 6 };
  });
  const step = (p, dt) => {
    p.a += 4.6 / p.r * dt;
    p.live.report({ x: p.cx + Math.cos(p.a) * p.r, y: 0.2, z: p.cz + Math.sin(p.a) * p.r, yaw: -p.a, mode: 'foot', boost: false, ground: true });
    p.live.update();
  };
  const frames = setInterval(() => crowd.forEach(p => step(p, 1 / 50)), 20);
  crowd.forEach(p => p.live.start());
  await sleep(4000);
  const online = crowd.filter(p => p.live.state === 'online').length;
  for (const k in count) count[k] = 0;
  delays.length = 0;
  const from = performance.now();
  await sleep(SECONDS * 1000);
  const s = (performance.now() - from) / 1000, c = { ...count };
  const seen = crowd.reduce((n, p) => n + p.live.people.size, 0) / people;
  clearInterval(frames);
  crowd.forEach(p => p.live.close());
  await sleep(500);

  const perHour = c.in / s * 3600 / MESSAGES_PER_REQUEST, awake = 3600 * GB;
  console.log(`
${people} people, all walking for ${s.toFixed(0)} s (online ${online}, each sees ${seen.toFixed(0)} others)
  messages to the server    ${(c.in / s).toFixed(0)} a second, ${(c.in / s / people).toFixed(1)} per person, ${(c.bytesIn / c.in).toFixed(0)} bytes each
  messages from the server  ${(c.out / s).toFixed(0)} a second, ${(c.out / s / people).toFixed(1)} per person
  data to each person       ${(c.bytesOut / s / people / 1000).toFixed(1)} kB a second
  delay of a place          half within ${quantile(delays, 0.5).toFixed(0)} ms, 95 of 100 within ${quantile(delays, 0.95).toFixed(0)} ms (${delays.length} measured; no internet in between)
  billed requests           ${perHour.toFixed(0)} an hour, ${(perHour * 24).toFixed(0)} for a whole day like this
  free plan                 ${FREE_REQUESTS} a day: used up after ${(FREE_REQUESTS / perHour).toFixed(1)} hours like this, ${(FREE_REQUESTS / perHour * people).toFixed(0)} hours of walking for all together
  active time               ${awake.toFixed(0)} GB-s an hour, ${(awake * 24).toFixed(0)} for a whole day; free: ${FREE_GBS}`);
}

const server = await startServer('--var', 'JOINS_PER_MINUTE:1000'); // here everybody comes from one address
try {
  for (const n of sizes.length ? sizes : [50, MAX_PEOPLE]) await run(n);
} finally { await server.stop(); }
process.exit(0);
