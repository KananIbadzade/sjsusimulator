// ground.js: paint land cover into one canvas texture that the terrain shader samples in world space.
//
// Order: lawns first, faint grass variation, then paving and water, then roads and paths on top so the
// variation does not speckle a walk. Foot ways with no OSM width are stroked at least 3.2 m, with a darker edge.
// A coarse mask (1 px per metre) records where trees must not grow. trees.js asks it through blocked(x, z).
import * as THREE from 'three';
import { palette } from './look.js';
import { toPts, rng } from './geom.js';

const NO_TREES = new Set(['pitch', 'paving', 'water']);
const PATH_MIN = 3.2; // metres. Most OSM foot ways have no width and arrive as 2.4, which vanishes at this map scale.

function paintAreas(ctx, data, field, s, kinds, mask) {
  const { x0, z0 } = field, X = x => (x - x0) * s, Z = z => (z - z0) * s;
  const ring = r => { ctx.moveTo(X(r[0][0]), Z(r[0][1])); for (const p of r) ctx.lineTo(X(p[0]), Z(p[1])); ctx.closePath(); };
  for (const k of kinds) {
    if (mask && !NO_TREES.has(k)) continue;
    ctx.fillStyle = mask ? '#fff' : palette[k];
    for (const a of data.areas) if (a.k === k) { ctx.beginPath(); a.rings.map(toPts).forEach(ring); ctx.fill('evenodd'); }
  }
}

function strokeOne(ctx, field, s, pts, width) {
  const { x0, z0 } = field, X = x => (x - x0) * s, Z = z => (z - z0) * s;
  ctx.lineWidth = width * s;
  ctx.beginPath(); ctx.moveTo(X(pts[0][0]), Z(pts[0][1]));
  for (const q of pts) ctx.lineTo(X(q[0]), Z(q[1]));
  ctx.stroke();
}

function paintWays(ctx, data, field, s, mask) {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const k of ['road', 'path', 'steps']) {
    for (const p of data.paths) if (p.k === k) {
      const pts = toPts(p.p);
      if (pts.length < 2) continue;
      if (mask) { ctx.strokeStyle = '#fff'; strokeOne(ctx, field, s, pts, p.w + 2); continue; }
      if (k === 'path') {
        const w = Math.max(p.w, PATH_MIN);
        ctx.strokeStyle = palette.pathEdge;
        strokeOne(ctx, field, s, pts, w + 0.85);
        ctx.strokeStyle = palette.path;
        strokeOne(ctx, field, s, pts, w);
      } else {
        ctx.strokeStyle = palette[k];
        strokeOne(ctx, field, s, pts, p.w);
      }
    }
  }
}

export function paintGround(data, field, renderer, maxSide = 4096) {
  // Budget the color texture before allocation; keep placement tests at 1 px/m.
  const s = Math.min(2, maxSide / Math.max(field.W, field.D)); // pixels per metre
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(field.W * s); canvas.height = Math.ceil(field.D * s);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = palette.ground; ctx.fillRect(0, 0, canvas.width, canvas.height);
  paintAreas(ctx, data, field, s, ['grass', 'park', 'wood', 'pitch'], false);
  // Lawn variation stays under the hard surfaces, so paths and paving are not speckled.
  const r = rng(1);
  for (let i = 0; i < canvas.width * canvas.height / 9000; i++) {
    const x = r() * canvas.width, y = r() * canvas.height, rad = (8 + r() * 30) * s;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,240,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < canvas.width * canvas.height / 120; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.035)';
    ctx.fillRect(r() * canvas.width, r() * canvas.height, 1 + r() * 2 * s, 1 + r() * 2 * s);
  }
  paintAreas(ctx, data, field, s, ['paving', 'water'], false);
  paintWays(ctx, data, field, s, false);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  // tree mask, 1 px per metre
  const m = document.createElement('canvas');
  m.width = Math.ceil(field.W); m.height = Math.ceil(field.D);
  const mc = m.getContext('2d', { willReadFrequently: true });
  paintAreas(mc, data, field, 1, ['pitch', 'paving', 'water'], true);
  paintWays(mc, data, field, 1, true);
  const px = mc.getImageData(0, 0, m.width, m.height).data;
  const blocked = (x, z) => {
    const i = Math.floor(x - field.x0), j = Math.floor(z - field.z0);
    return i < 0 || j < 0 || i >= m.width || j >= m.height || px[(j * m.width + i) * 4] > 127;
  };
  return { texture: tex, blocked };
}
