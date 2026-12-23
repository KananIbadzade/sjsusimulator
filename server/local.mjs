// local.mjs: starts and stops the server on this computer, for load_test.mjs and abuse_test.mjs. It never touches a Cloudflare account.
import { spawn } from 'node:child_process';

export const PORT = 8787, ORIGIN = 'http://localhost:5404';
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function startServer(...args) {
  const url = `http://localhost:${PORT}/live`;
  if (await fetch(url).catch(() => null)) throw new Error(`Port ${PORT} is in use. Stop the other server first.`);
  const child = spawn('node_modules/.bin/wrangler', ['dev', '--port', PORT, '--show-interactive-dev-session=false', ...args],
    { cwd: import.meta.dirname, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI: '1' } });
  let log = '';
  for (const s of [child.stdout, child.stderr]) s.on('data', d => { log += d; });
  for (let i = 0; i < 120; i++) {
    if ((await fetch(url).catch(() => null))?.status === 426) {
      return { log: () => log, async stop() { try { process.kill(-child.pid, 'SIGTERM'); } catch { /* It has ended. */ } await sleep(800); } };
    }
    await sleep(250);
  }
  try { process.kill(-child.pid, 'SIGKILL'); } catch { /* It has ended. */ }
  throw new Error(`The server did not start.\n${log}`);
}
