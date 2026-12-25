// landmarks/smith_carlos_figures.js: the two athletes of the statue, after photos from all sides. Tommie Smith stands with the right
// arm up and holds a box with an olive branch; John Carlos has an open jacket, beads, the left arm up and the right hand behind
// his back. Both wear navy mosaic, black gloves and black socks, and bow their heads.
//
// buildAthlete('smith' | 'carlos', { paint, glyph }) returns painted parts, 4.25 m from sole to crown, feet at y = 0, facing -z,
// his right hand at +x. Shapes come from avatar_shapes.js.
import * as THREE from 'three';
import { loft, ball, tube, stroke, rowAt } from '../avatar_shapes.js';

const TILES = ['#18264f', '#1c2f62', '#141f42', '#213870', '#192852', '#121b3a', '#294479', '#1d3164', '#566a9a'];
const SKIN = '#3b302b', LIGHT = '#4b3d36', HAIR = '#1f1c1b', GLOVE = '#1c1d21', SOCK = '#26282d';
const WHITE = '#e9e6dd', RED = '#b8423b', INK = '#1b1d22', RIBBON = '#3f9a63', GOLD = '#d2a13c';
const TORSO = [ // [y, half width, front, back, roundness, shift]
  [1.9, 0.33, 0.24, 0.24, 2.3], [2.15, 0.40, 0.26, 0.29, 2.4], [2.45, 0.395, 0.25, 0.27, 2.4], [2.6, 0.385, 0.25, 0.25, 2.4], [2.9, 0.41, 0.28, 0.26, 2.4],
  [3.2, 0.465, 0.31, 0.29, 2.4], [3.42, 0.48, 0.28, 0.29, 2.3], [3.6, 0.40, 0.21, 0.24, 2.1], [3.72, 0.25, 0.16, 0.19, 2], [3.82, 0.17, 0.15, 0.16, 2],
];
const HEAD = [[0, 0.075, 0.13, 0.02, 2.2, 0], [0.05, 0.125, 0.18, 0.08, 2.3, 0], [0.15, 0.158, 0.195, 0.16, 2.3, 0], [0.27, 0.178, 0.195, 0.205, 2.2, 0], [0.38, 0.182, 0.19, 0.215, 2.1, 0], [0.48, 0.155, 0.155, 0.185, 2, 0]];
const wide = (rows, d) => rows.map(([y, x, f, b, n, z = 0]) => [y, x + d, f + d, b + d, n, z]);
const behind = rows => rows.map(([y, x, f, b, n, z = 0]) => [y, x, b, f, n, -z]);
const between = (rows, y0, y1, n) => Array.from({ length: n + 1 }, (_, i) => rowAt(rows, y0 + (y1 - y0) * i / n));
const chance = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

// Stone tiles: the corners move a little and each four-cornered piece gets its own blue. Flat, so that they glint one by one.
function mosaic(g, seed) {
  const p = g.attributes.position, color = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = Math.round(x * 500) + Math.round(y * 500) * 1.7 + Math.round(z * 500) * 3.1;
    p.setXYZ(i, x + (chance(k, 1) - 0.5) * 0.02, y + (chance(k, 2) - 0.5) * 0.04, z + (chance(k, 3) - 0.5) * 0.02);
    const n = chance(Math.floor(i / 6), seed);
    c.set(TILES[n > 0.96 ? 8 : Math.floor(n / 0.96 * 8)]).toArray(color, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(p.count), 1));
  g.computeVertexNormals();
  return g;
}

export function buildAthlete(who, { paint, glyph }) {
  const smith = who === 'smith', out = [];
  let seed = smith ? 3 : 57;
  const put = (g, color) => { g.userData.smooth = true; out.push(paint(g, color)); };
  const tiles = g => { g.userData.smooth = true; out.push(mosaic(g, seed++)); };
  // A limb with points close enough together for tiles of about 10 cm.
  function cloth(path, radii, seg) {
    const P = [], R = [];
    path.slice(1).forEach((b, i) => { const a = path[i], n = Math.max(1, Math.round(Math.hypot(...b.map((v, k) => v - a[k])) / 0.105)); for (let q = i ? 1 : 0; q <= n; q++) { P.push(a.map((v, k) => v + (b[k] - v) * q / n)); R.push([0, 1].map(k => radii[i][k] + (radii[i + 1][k] - radii[i][k]) * q / n)); } });
    tiles(tube(P, R, seg));
  }
  const band = (rows, y, h) => [[WHITE, -0.12, 1], [RED, 0.3, 0.6]].forEach(([color, a, b], i) => put(loft(between(wide(rows, 0.024 + i * 0.006), y + h * a, y + h * b, 1), 20), color));
  const cuff = (a, b, r) => { const at = t => a.map((v, k) => v + (b[k] - v) * t); put(tube([at(0), at(1)], [r, r], 10), WHITE); put(tube([at(0.33), at(0.67)], [r + 0.007, r + 0.007], 10), RED); };

  // Legs: black socks and no shoes, cropped trousers with a white, red and white line down the outside
  for (const s of [1, -1]) {
    const x = s * 0.18;
    put(tube([[x, 0.09, 0.13], [x, 0.10, 0.02], [x + s * 0.02, 0.075, -0.2], [x + s * 0.03, 0.05, -0.38]], [[0.085, 0.09], [0.1, 0.1], [0.118, 0.072], [0.095, 0.046]], 10), SOCK);
    put(tube([[x, 0.1, 0.04], [x, 0.35, 0.05], [x, 0.7, 0.04]], [[0.088, 0.1], [0.094, 0.108], [0.12, 0.135]], 10), SOCK);
    const path = [[x, 0.56, 0.03], [x, 0.95, 0.05], [x + s * 0.005, 1.25, -0.01], [x + s * 0.012, 1.75, 0], [s * 0.185, 2.12, 0]], radii = [[0.15, 0.17], [0.172, 0.2], [0.182, 0.2], [0.205, 0.235], [0.2, 0.24]];
    cloth(path, radii, 11);
    for (const [dz, color] of [[-0.036, WHITE], [0, RED], [0.036, WHITE]]) {
      const pos = [];
      path.slice(1).forEach((b, i) => {
        const a = path[i], X = (p, r) => p[0] + s * (r[0] + 0.022), q = [[X(a, radii[i]), a[1], a[2] + dz - 0.018], [X(a, radii[i]), a[1], a[2] + dz + 0.018], [X(b, radii[i + 1]), b[1], b[2] + dz + 0.018], [X(b, radii[i + 1]), b[1], b[2] + dz - 0.018]];
        for (const k of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) pos.push(...q[k]);
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); put(g, color);
    }
  }

  // Body: a shirt or jacket, a little wider than the trousers under it
  const top = wide(TORSO, smith ? 0.012 : 0.04), hem = smith ? 2.5 : 2.36;
  tiles(loft(between(TORSO, 1.9, 2.55, 6), 22)); tiles(loft(between(top, hem, 3.76, 13), 24, { top: 'flat', bottom: 'flat' }));
  band(top, hem + 0.01, 0.13);
  const print = (rows, text, x, y, w, h, t, color, off) => glyph(rows, text, x, y, w, h, t, color, off).forEach(([g, c]) => put(g, c));
  const bib = (rows, text, x, y, w, h) => { put(stroke(rows, [-1, -0.5, 0, 0.5, 1].map(k => [x - k * w / 2, y, h / 2]), 0.032), WHITE); print(rows, text, x, y, w * 0.86 / text.length, h * 0.62, 0.02, INK, 0.04); };
  const back = g => g.rotateY(Math.PI), rear = behind(top), from = out.length;
  bib(rear, smith ? '307' : '259', 0, 3.2, 0.5, 0.34);
  out.slice(from).forEach(back);
  if (smith) bib(top, '307', 0.03, 2.86, 0.5, 0.36);
  else { // the open jacket: a dark shirt, and an edge on both sides
    put(stroke(top, [2.4, 2.65, 2.9, 3.15, 3.4, 3.62].map((y, i) => [0, y, 0.12 + i * 0.006]), 0.012), '#141c36');
    put(stroke(top, [[0.12, 2.52, 0.02], [0, 2.52, 0.02], [-0.12, 2.52, 0.02]], 0.02), WHITE);
    for (const s of [1, -1]) cloth([2.38, 2.7, 3.05, 3.35, 3.62].map((y, i) => [s * (0.135 + i * 0.008), y, -rowAt(top, y)[2] - 0.004]), Array(5).fill([0.032, 0.03]), 6);
    bib(top, '5', 0.27, 2.68, 0.2, 0.36); bib(top, '9', -0.27, 2.84, 0.2, 0.36);
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, x = Math.sin(a) * 0.115, y = 3.02 + Math.cos(a) * 0.46; put(ball(0.02, 0.024, 0.02, x, y, -rowAt(top, y)[2] - 0.035, 5, 3), [RED, GOLD, '#3b8f52'][i % 3]); }
  }
  // On the heart side a round badge over the letters USA, from top to bottom; a medal on a green ribbon
  const hx = smith ? -0.22 : -0.26;
  ['U', 'S', 'A'].forEach((c, i) => { const y = 3.35 - i * 0.115; print(top, c, hx, y, 0.12, 0.115, 0.026, WHITE, 0.026); print(top, c, hx, y, 0.12, 0.105, 0.014, RED, 0.032); });
  put(ball(0.058, 0.058, 0.012, hx + 0.03, 3.48, -rowAt(top, 3.48)[2] + 0.012, 10, 4), WHITE);
  for (const s of [1, -1]) put(stroke(top, [[s * 0.17, 3.66, 0.024], [s * 0.1, 3.42, 0.024], [0, 3.17, 0.024]], 0.04), RIBBON);
  put(ball(0.07, 0.07, 0.022, 0, 3.12, -rowAt(top, 3.12)[2] - 0.05, 12, 4), GOLD);

  // The bowed head
  const start = out.length;
  put(loft(HEAD, 16, { top: 'round', bottom: 'round' }), SKIN);
  put(ball(0.196, 0.205, 0.216, 0, 0.42, 0.026, 18, 10), HAIR); put(ball(0.19, 0.19, 0.13, 0, 0.29, 0.105, 14, 7), HAIR);
  put(ball(0.03, 0.05, 0.05, 0, 0.2, -0.195, 8, 5), LIGHT); put(ball(0.045, 0.024, 0.036, 0, 0.165, -0.195, 8, 4), LIGHT);          // nose
  put(ball(0.062, 0.016, 0.03, 0, 0.108, -0.182, 8, 4), LIGHT); put(ball(0.054, 0.016, 0.028, 0, 0.083, -0.176, 8, 4), LIGHT);        // lips
  for (const s of [1, -1]) { put(ball(0.05, 0.016, 0.03, s * 0.075, 0.292, -0.176, 8, 4), LIGHT); put(ball(0.034, 0.017, 0.02, s * 0.075, 0.25, -0.176, 8, 4), LIGHT); put(ball(0.022, 0.052, 0.035, s * 0.183, 0.23, 0.01, 7, 5), SKIN); } // brows, closed eyes, ears
  out.slice(start).forEach(g => g.translate(0, -0.1, -0.06).rotateX(-0.5).rotateY(smith ? 0 : -0.12).translate(0, 3.93, -0.05));
  put(tube([[0, 3.62, 0.04], [0, 3.8, 0.02], [0, 3.98, -0.02]], [[0.15, 0.15], [0.128, 0.135], [0.125, 0.14]], 12), SKIN);

  // Arms: sleeves to above the elbow, with a white and red end
  function arm(shoulder, elbow, wrist, end) {
    const at = t => shoulder.map((v, k) => v + (elbow[k] - v) * t);
    tiles(ball(0.185, 0.175, 0.2, ...at(0.06), 10, 6));
    cloth([at(0), at(0.5), at(end)], [[0.18, 0.19], [0.165, 0.17], [0.155, 0.158]], 10); cuff(at(end - 0.13), at(end + 0.02), 0.166);
    put(tube([at(end - 0.1), elbow, elbow.map((v, k) => v + (wrist[k] - v) * 0.3), wrist], [0.125, 0.108, 0.112, 0.07], 10), SKIN);
  }
  function fist([x, y, z]) { // raised: the fingers to the front
    put(tube([[x, y - 0.12, z], [x, y - 0.02, z]], [0.084, 0.088], 9), GLOVE); put(ball(0.105, 0.125, 0.1, x, y + 0.08, z, 10, 7), GLOVE);
    for (let i = 0; i < 4; i++) put(ball(0.03, 0.062, 0.042, x + (i - 1.5) * 0.052, y + 0.125 - Math.abs(i - 1.3) * 0.012, z - 0.075, 6, 5), '#26282d');
    put(ball(0.075, 0.03, 0.035, x - 0.01, y + 0.045, z - 0.105, 7, 4), '#26282d');
  }
  if (smith) {
    arm([0.4, 3.48, 0], [0.62, 4.08, -0.3], [0.76, 4.66, -0.6], 0.92); fist([0.775, 4.77, -0.65]);
    arm([-0.42, 3.48, 0], [-0.575, 2.78, 0.04], [-0.57, 2.28, -0.08], 0.62);
    put(ball(0.07, 0.13, 0.095, -0.57, 2.14, -0.1, 9, 6), SKIN);
    for (let i = 0; i < 4; i++) put(ball(0.032, 0.07, 0.026, -0.55, 2.06, -0.17 + i * 0.05, 6, 5), LIGHT);
    // The box at the hip: a frame, a pale picture with an olive branch
    const box = (x0, x1, y0, y1, z0, z1, color) => put(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed().translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color);
    box(-0.515, -0.43, 2.02, 2.4, -0.42, 0.34, '#b08d52'); box(-0.522, -0.5, 2.06, 2.36, -0.38, 0.3, '#d8d1b8');
    for (let i = 0; i < 9; i++) { const g = new THREE.BoxGeometry(0.008, 0.026, 0.1).toNonIndexed(); g.rotateX(i % 2 ? 0.7 : -0.7); g.translate(-0.526, 2.2 + (i % 2 ? 0.045 : -0.035), -0.3 + i * 0.065); put(g, '#3c4634'); }
    box(-0.529, -0.52, 2.2, 2.212, -0.34, 0.26, '#3c4634');
  } else {
    arm([-0.42, 3.48, 0], [-0.84, 3.98, -0.24], [-0.74, 4.54, -0.56], 0.9); fist([-0.73, 4.65, -0.61]);
    arm([0.42, 3.48, 0], [0.74, 2.86, 0.2], [0.26, 2.68, 0.43], 0.78);
    put(ball(0.12, 0.085, 0.07, 0.14, 2.68, 0.45, 9, 6), SKIN); put(tube([[0.13, 2.72, 0.46], [0.12, 2.86, 0.47]], [0.03, 0.026], 6), LIGHT); // the thumb points up
    for (let i = 0; i < 4; i++) put(ball(0.055, 0.02, 0.026, 0.09, 2.735 - i * 0.038, 0.5, 6, 4), LIGHT);
  }
  return out;
}
