#!/usr/bin/env node
// build.mjs: bundle, minify, content-hash, vendor Three.js, strip debug tools, and emit Cloudflare Pages _headers.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const ASSETS = join(DIST, 'assets');

const hash = buf => createHash('sha256').update(buf).digest('hex').slice(0, 10);

// 1. Require packed gzip datasets
const packDir = join(ROOT, 'data', 'pack');
if (!existsSync(join(packDir, 'manifest.json')) || !existsSync(join(packDir, 'sjsu.json.gz'))) {
  console.error('FAIL: missing data/pack/*.gz. Run `npm run pack` first.');
  process.exit(1);
}

// 2. Clean dist/
rmSync(DIST, { recursive: true, force: true });
mkdirSync(ASSETS, { recursive: true });

// 3. Bundle & minify JS (vendor three@0.170.0 + strip src/debug.js completely)
const prodPlugin = {
  name: 'sjsu-prod',
  setup(b) {
    b.onResolve({ filter: /^\.\/debug\.js$/ }, () => ({ path: 'debug-stub', namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export function installDebug() { return () => null; }', loader: 'js' }));
    b.onResolve({ filter: /^three\/addons\// }, args => ({
      path: resolve(ROOT, 'node_modules', 'three', 'examples', 'jsm', args.path.slice('three/addons/'.length)),
    }));
  },
};

const jsOut = await build({
  entryPoints: [join(ROOT, 'src', 'main.js')],
  bundle: true,
  format: 'esm',
  minify: true,
  target: ['es2022'],
  write: false,
  plugins: [prodPlugin],
});
const jsBuf = Buffer.from(jsOut.outputFiles[0].contents);
const jsName = `app.${hash(jsBuf)}.js`;
writeFileSync(join(ASSETS, jsName), jsBuf);

// 4. Bundle & minify CSS (ui.css + mobile.css)
const cssEntry = `${readFileSync(join(ROOT, 'src', 'ui.css'), 'utf8')}\n${readFileSync(join(ROOT, 'src', 'mobile.css'), 'utf8')}`;
const cssOut = await build({
  stdin: { contents: cssEntry, loader: 'css', resolveDir: join(ROOT, 'src') },
  bundle: true,
  minify: true,
  write: false,
});
const cssBuf = Buffer.from(cssOut.outputFiles[0].contents);
const cssName = `style.${hash(cssBuf)}.css`;
writeFileSync(join(ASSETS, cssName), cssBuf);

// 5. Rewrite index.html without CDN import map or dev-only hints, pointing to hashed local assets
let html = readFileSync(join(ROOT, 'index.html'), 'utf8');
html = html.replace(/<!-- three\.js[\s\S]*?<\/script>\n?/m, '');
html = html.replace(
  /<link rel="stylesheet" href="src\/ui\.css">\s*<link rel="stylesheet" href="src\/mobile\.css">/,
  `<link rel="stylesheet" href="assets/${cssName}">`
);
html = html.replace("./src/main.js", `./assets/${jsName}`);
const strippedHint = html.replace(/\s*·\s*Q or F copies[^<]*/, '');
if (strippedHint === html) {
  console.error('FAIL: expected dev hint text not found in index.html');
  process.exit(1);
}
html = strippedHint;
const scriptMatch = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!scriptMatch) {
  console.error('FAIL: missing inline module boot script in index.html');
  process.exit(1);
}
const bootScriptHash = createHash('sha256').update(scriptMatch[1]).digest('base64');
writeFileSync(join(DIST, 'index.html'), html);

// 6. Copy static site icons/previews and packed gzip datasets only (never raw data/*.json)
cpSync(join(ROOT, 'favicon.svg'), join(DIST, 'favicon.svg'));
cpSync(join(ROOT, 'og-preview.jpg'), join(DIST, 'og-preview.jpg'));
cpSync(packDir, join(DIST, 'data', 'pack'), { recursive: true });

// 7. Write Cloudflare Pages security and cache headers
const csp = [
  "default-src 'self'",
  `script-src 'self' 'sha256-${bootScriptHash}'`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');
const headers = [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: no-referrer',
  '  X-Frame-Options: DENY',
  `  Content-Security-Policy: ${csp}`,
  '',
  '/assets/*',
  '  Cache-Control: public, max-age=31536000, immutable',
  '',
  '/data/pack/*.gz',
  '  Cache-Control: public, max-age=31536000, immutable',
  '',
  '/data/pack/manifest.json',
  '  Cache-Control: public, max-age=300',
  '',
  '/index.html',
  '  Cache-Control: no-cache',
  '',
].join('\n');
writeFileSync(join(DIST, '_headers'), headers);

// 8. Leak guard: fail build if any dev-only handle, CDN link, or local folder reaches dist/
const FORBIDDEN = ['window.toolkit', '/__snap/', 'unpkg.com', 'labs/', '.snaps/', 'Q or F copies', 'Z then Q/F'];
const walk = dir => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const files = walk(DIST);
let totalBytes = 0;
for (const p of files) {
  const size = statSync(p).size;
  totalBytes += size;
  if (/\.(html|js|css|json)$/.test(p)) {
    const txt = readFileSync(p, 'utf8');
    for (const bad of FORBIDDEN) {
      if (txt.includes(bad)) {
        console.error(`FAIL: forbidden dev string "${bad}" leaked into ${p}`);
        process.exit(1);
      }
    }
  }
}
console.log(`Built dist/ (${files.length} files, ${(totalBytes / 1024).toFixed(0)} KB total):`);
for (const p of files) console.log(`  ${p.slice(DIST.length + 1).padEnd(32)} ${(statSync(p).size / 1024).toFixed(1)} KB`);
