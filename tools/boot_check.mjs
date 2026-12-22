#!/usr/bin/env node
// boot_check.mjs: serve dist/ locally, boot desktop & mobile in headless Chrome, fail on any error or dev leak.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.gz': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
};

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('FAIL: dist/index.html missing. Run `npm run build` first.');
  process.exit(1);
}

// Parse global /* headers from dist/_headers so headless Chrome enforces the production CSP.
const globalHeaders = {};
if (existsSync(join(DIST, '_headers'))) {
  let inGlobal = false;
  for (const line of readFileSync(join(DIST, '_headers'), 'utf8').split('\n')) {
    if (!line.trim()) { inGlobal = false; continue; }
    if (!/^\s/.test(line)) { inGlobal = line.trim() === '/*'; continue; }
    if (inGlobal) {
      const i = line.indexOf(':');
      if (i > 0) globalHeaders[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
}

const server = createServer((req, res) => {
  const clean = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
  const full = resolve(DIST, rel);
  if (!full.startsWith(DIST) || !existsSync(full) || statSync(full).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { ...globalHeaders, 'Content-Type': MIME[extname(full)] || 'application/octet-stream' });
  res.end(readFileSync(full));
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/`;
const cdpPort = 9260 + (port % 30);

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${cdpPort}`,
  '--window-size=1280,800',
  '--use-gl=angle',
  '--use-angle=metal',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--no-first-run',
  '--no-default-browser-check',
  `--user-data-dir=/tmp/sjsu-boot-check-${port}`,
  'about:blank',
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitCdp() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
      const list = await res.json();
      const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error('Headless Chrome did not expose CDP');
}

try {
  const wsUrl = await waitCdp();
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 0;
  const pending = new Map();
  const errors = [], failedNet = [], externalNet = [];

  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(msg.params.args.map(a => a.value ?? a.description ?? '').join(' '));
    } else if (msg.method === 'Network.loadingFailed') {
      failedNet.push(msg.params.errorText);
    } else if (msg.method === 'Network.requestWillBeSent') {
      const u = msg.params.request.url;
      if (u.startsWith('http') && !u.startsWith(baseUrl)) externalNet.push(u);
    }
  };

  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async expression => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  async function verifyProfile(label, width, height, mobile) {
    errors.length = 0; failedNet.length = 0; externalNet.length = 0;
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile });
    await send('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    await send('Page.navigate', { url: baseUrl });
    let loaded = false;
    for (let i = 0; i < 60; i++) {
      loaded = await evalJs(`Boolean(document.getElementById('loading')?.classList.contains('done'))`);
      if (loaded) break;
      await sleep(300);
    }
    if (!loaded) throw new Error(`${label}: loading screen never finished`);
    const pre = await evalJs(`({
      screen: document.body.dataset.screen,
      hasToolkit: typeof window.toolkit !== 'undefined',
      touch: document.body.classList.contains('touch'),
      credit: document.getElementById('credit')?.textContent || '',
      px: [document.getElementById('view').width, document.getElementById('view').height],
    })`);
    await evalJs(`document.getElementById('play').click()`);
    await sleep(450);
    const screenAfter = await evalJs(`document.body.dataset.screen`);
    if (pre.hasToolkit) throw new Error(`${label}: window.toolkit leaked into production build`);
    if (screenAfter !== 'play') throw new Error(`${label}: clicking Play left screen="${screenAfter}"`);
    if (!pre.credit.includes('OpenStreetMap')) throw new Error(`${label}: missing OSM credit`);
    if (pre.px[0] <= 0 || pre.px[1] <= 0) throw new Error(`${label}: empty WebGL canvas`);
    if (errors.length) throw new Error(`${label}: console errors: ${errors.join('; ')}`);
    if (failedNet.length) throw new Error(`${label}: failed requests: ${failedNet.join('; ')}`);
    if (externalNet.length) throw new Error(`${label}: external CDN request leaked: ${externalNet.join('; ')}`);
    console.log(`PASS ${label}: screen=${screenAfter}, px=${pre.px.join('x')}, touch=${pre.touch}, toolkit=stripped, errors=0`);
  }

  await verifyProfile('desktop', 1280, 800, false);
  await verifyProfile('mobile', 390, 844, true);
  ws.close();
} finally {
  chrome.kill('SIGTERM');
  server.close();
}
