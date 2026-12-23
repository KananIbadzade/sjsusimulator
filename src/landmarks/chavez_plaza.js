// landmarks/chavez_plaza.js: the white arch, the round plaza under it and the small fountain in front of it, on the walk from
// the 7th Street Paseo to the Student Union terrace.
//
// Campus frame around (-16.8, -64.3): u runs ENE along the walk, v SSE across it. The LiDAR gives the arch (u 8.5 to 11.3,
// 8.5 m wide, 6.9 m high), the fountain bowl (u 0.8) and the big trees. Three photos, solved for their camera against those
// points, give the ring, the tile field, the curbs, the terrace wall, the lamps and the utility boxes to about half a metre.
// The murals are plain shapes in the colours of the real ones, not copies of the artwork.
import { palette } from '../look.js';
import { placeKit, circle } from './place_kit.js';

const OX = -16.8, OZ = -64.3, COS = 0.8585, SIN = 0.5128;
const at = (u, v) => [OX + u * COS + v * SIN, OZ - u * SIN + v * COS];
const DISC = { u: 10.6, v: -0.25, r: 7.7 };                      // outer edge of the ring of tiles
const FOUNTAIN = [0.8, -0.2], TILE = { u: -1.75, v0: -3.55, v1: 3.15 };
const ARCH = { u0: 8.47, u1: 11.27, v: -0.3, top: 6.9 };
const WALL = [[-1, -13.1], [10, -11.6], [15, -9.3], [20.6, -4.1]]; // retaining wall of the Student Union terrace
const ringU = (v, side, r = DISC.r) => DISC.u + side * Math.sqrt(r * r - (v - DISC.v) ** 2);

const SLAB = '#dcd7cc', GREY = '#c4c0b7', MULCH = '#8d6349', GRAVEL = '#bfa886', TAN = '#cdbd84';
const GRAVELED = [[-8.9, -9.7], [5, -8.6], [5, -12.3], [-1, -13.1], [-8.9, -13.6]];
const MULCHED = [[5, -8.6], [9.6, -8.2], ...Array.from({ length: 9 }, (_, k) => [10 + k, DISC.v - Math.sqrt(Math.max(0, DISC.r ** 2 - (10 + k - DISC.u) ** 2))]), [20.6, -3.8], [20.6, -4.1], [15, -9.3], [10, -11.6], [5, -12.3]];
// The two palms beside the way in stand here, not on its axis, where the surveyed row of trees.js has one.
const PALMS = [[-10.8, -4.4], [-10.9, 4.1]], OLD_WELL = [[-12.5, -3.3], [-8.8, -3.3], [-8.8, 0.1], [-12.5, 0.1]];
// Two trees of the LiDAR bake stood where the paving is now. A spot of open ground is left under each, so that trees.js still
// counts them in its random order and every other tree on campus stays as it is; the model covers the spots.
const FELLED = [[16.1, -7.3], [-8.4, 4.4]].map(([u, v]) => [[u - 1, v - 1], [u + 1, v - 1], [u + 1, v + 1], [u - 1, v + 1]]);
const world = ring => ring.map(p => at(...p));
export const place = {
  name: 'Chavez plaza',
  paving: [
    { color: GRAVEL, ring: world(GRAVELED) },
    { color: MULCH, ring: world(MULCHED.map(([u, v]) => [u, Math.max(v, -11)])) }, // clear of a third tree behind the wall
    { color: SLAB, ring: world([[-9.2, -9.4], [9.8, -7.9], [10.6, 7.4], [8.6, 8.9], [-9.2, 9.5]]) },
    { color: GREY, ring: world([[16, -3.6], [19.8, -3.7], [19.8, -5.4], [26.2, -5.4], [26.2, -3.7], [66, -3.7], [66, 3.4], [16, 3]]) },
    { color: TAN, ring: world(circle(DISC.u, DISC.v, DISC.r - 0.1, 40)) },
    { color: SLAB, ring: world(OLD_WELL) },
    ...FELLED.map(ring => ({ color: palette.grass, ring: world(ring) })),
  ],
  clear: [world([[-9.9, -10.5], [-9.9, -3.7], [-12.5, -3.7], [-12.5, 0.4], [-9.9, 0.4], [-9.9, 10], [-8, 14], [15, 11.5], [27, 9], [27, -3.7], [21, -3.7], [20, -14], [-6, -15.5]])],
  trees: [
    [...at(3, -13.9), 0, 12.6, 5, '#77893b'], [...at(13.4, -8.7), 0, 13, 5, '#7c8c3c'],     // pepper trees
    [...at(12.6, 9.4), 0, 9.2, 4.8, '#42733a'], [...at(19, 6.4), 0, 9.7, 4.6, '#4c8040'], [...at(24.4, 5.8), 0, 9.2, 4.2, '#4c8040'],
    [...at(-3, 11.9), 0, 5.8, 3.2, '#5d9a3f'], ...PALMS.map(p => [...at(...p), 2, 9.6, 3]),
  ],
  seats: [[-16.76, -52.54, 0.043, -0.423, 0.538, 2.7, 0.46, -0.402]],
};

export default function chavezPlaza(ctx) {
  const { THREE, heightAt, paint, mergeGeometries, material, waterMat } = ctx;
  const { y0, ground, add, quad, solid, fill, lay, line, block, box, lamp, kit, finish } = placeKit(ctx, at, Math.atan2(SIN, COS)), water = [];
  const C = {
    wall: '#f1ebdd', foot: '#e2dfd8', tile: '#2f6d58', tiles: ['#35775f', '#2d6b56', '#3b7f67'], soffit: '#8f938c', slope: '#2f5f55', inside: '#8ea5ae',
    red: '#a63c4a', blue: '#6fa5bd', leaf: '#3f7a56', flower: '#c4503f', joint: '#a8955f', field: '#46b0a2', grout: '#338a80', pit: '#46524f',
    curb: '#c3beb4', concrete: '#b9b5ac', slabJoint: '#b3aea3', stone: '#b9cdbb', pillar: '#cfd3cc', dark: '#2b3235', stream: '#dcedf3', box: '#a9b3a2', bin: '#a99a83',
  };

  // 1. The round plaza: stamped yellow paving with diagonal joints, and a ring of blue tile between two red bands.
  const ringBand = (r0, r1, hex) => {
    const out = [], n = 72, p = (r, k) => { const a = k / n * Math.PI * 2, u = DISC.u + r * Math.cos(a), v = DISC.v + r * Math.sin(a); return [u, ground(u, v) + 0.05, v]; };
    for (let k = 0; k < n; k++) out.push(...quad(p(r0, k), p(r1, k), p(r1, k + 1), p(r0, k + 1)));
    add(out, hex, [0, 1, 0]);
  };
  const R = DISC.r, inner = R - 0.84;
  lay(circle(DISC.u, DISC.v, inner, 72), TAN, 0.05);
  ringBand(inner, inner + 0.15, C.red); ringBand(inner + 0.15, R - 0.15, C.blue); ringBand(R - 0.15, R, C.red);
  for (let d = -6.6; d < 6.7; d += 0.6) for (const s of [1, -1]) {
    const h = Math.sqrt(inner * inner - d * d) * Math.SQRT1_2, o = d * Math.SQRT1_2;
    line([DISC.u + o - h, DISC.v - s * (o + h)], [DISC.u + o + h, DISC.v - s * (o - h)], 0.022, C.joint, 0.064);
  }
  for (let k = 0; k < 52; k++) {
    const a = k / 52 * Math.PI * 2, spot = (r, b, size, n, hex) => lay(circle(DISC.u + r * Math.cos(b), DISC.v + r * Math.sin(b), size, n), hex, 0.064), mid = R - 0.42 + (k % 2 ? 0.07 : -0.07);
    spot(mid, a, 0.12, 6, C.flower); spot(mid + (k % 2 ? -0.12 : 0.12), a + 0.035, 0.09, 3, C.leaf); spot(mid, a - 0.055, 0.08, 3, C.leaf);
  }

  // 2. The arch. Drawn in the plane of a face: s to the right of somebody who looks at it, y up, d into the wall.
  const { u0, u1, top } = ARCH, DEEP = u1 - u0, REC = 0.3, P = 1.65;
  const on = side => (s, y, d) => [side < 0 ? u0 + d : u1 - d, y, ARCH.v - side * s];
  const flank = [[3.86, 0], [3.84, 3.1], [3.91, 4.2], [4.03, 5.3], [4.18, 6.3], [4.27, top]], mirror = l => l.map(([s, y]) => [-s, y]).reverse();
  const crown = [[0.7, top - 0.12], [0.7, top - 0.24], [-0.42, top - 0.24], [-0.42, top - 0.12]];
  const steps = [[1.5, 4.22], [1.5, 4.58], [1.9, 4.58], [1.9, 4.94], [2.3, 4.94], [2.3, 5.3], [2.75, 5.3], [2.75, 5.66], [3.2, 5.66], [3.2, 6.02]];
  const bird = [[0.64, 4.22], ...steps, [0.98, 6.02], [0.95, 5.36], [0.42, 5.32], [0.26, 5.78], [0.56, 5.94], [0.56, 6.14], [-0.13, 6.14], [-0.13, 5.56], [-0.32, 5.36], [-0.67, 5.36], [-0.67, 6.02], ...mirror(steps), [-0.64, 4.22]];
  const niche = m => [[m - 0.7, 0.72], [m + 0.7, 0.72], ...Array.from({ length: 9 }, (_, k) => [m + 0.7 * Math.cos(k * Math.PI / 8), 2.65 + 0.7 * Math.sin(k * Math.PI / 8)])];
  const reveal = (f, ring, d0, d1, hex, open = false) => { // the edge of an opening, seen from inside it
    const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), z = f(0, 0, 0);
    ring.slice(0, open ? -1 : undefined).forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], n = f((p[1] - q[1]) * Math.sign(area), (q[0] - p[0]) * Math.sign(area), 0);
      add(quad(f(...p, d0), f(...q, d0), f(...q, d1), f(...p, d1)), hex, [0, n[1], n[2] - z[2]]);
    });
  };
  for (const side of [-1, 1]) {
    const f = on(side), out = [side, 0, 0], panel = (ring, hex, d, holes) => add(fill(ring, holes).map(t => t.map(p => f(...p, d))), hex, out);
    panel([...flank, ...crown, ...mirror(flank), [-P, 0], [-P, 2.95], ...[...bird].reverse(), [P, 2.95], [P, 0]], C.wall, 0, [niche(-2.75), niche(2.75)]);
    // the bird: courses of green tile, set back into the wall
    reveal(f, bird, 0, REC, C.wall, true);
    panel([...bird, [-0.42, 4.5], [0.42, 4.5]], C.tile, REC);
    [1.5, 1.9, 2.3, 2.75, 3.2].forEach((w, row) => {
      const y = 4.22 + row * 0.36, w0 = row ? 0 : 0.66, n = row > 2 ? 4 : 3 - (w0 ? 1 : 0);
      for (const m of [-1, 1]) for (let k = 0; k < n; k++) { const a = w0 + (w - w0) * k / n + 0.015, b = w0 + (w - w0) * (k + 1) / n - 0.015; panel([[m * a, y + 0.015], [m * b, y + 0.015], [m * b, y + 0.345], [m * a, y + 0.345]], C.tiles[(row * 2 + k + (m > 0 ? 1 : 0)) % 3], REC - 0.012); }
    });
    // the niches and their murals: a sky, a ploughed field and one person
    for (const m of [-2.75, 2.75]) {
      reveal(f, niche(m), 0, 0.22, C.wall);
      let d = 0.22;
      const shape = (hex, ...pts) => { d -= 0.008; panel(pts.map(([s, y]) => [m + s, y]), hex, d); }, oval = (hex, s, y, a, b, n = 10) => shape(hex, ...Array.from({ length: n }, (_, k) => [s + a * Math.cos(k / n * Math.PI * 2), y + b * Math.sin(k / n * Math.PI * 2)]));
      panel(niche(m), '#cf965f', d);
      shape('#a5673a', [-0.7, 0.72], [0.7, 0.72], [0.7, 2.6], [-0.7, 2.6]);
      d -= 0.008;
      for (let k = -3; k <= 3; k++) panel([[m + k * 0.2 - 0.045, 0.72], [m + k * 0.2 + 0.045, 0.72], [m + k * 0.07, 2.6]], '#7c4728', d);
      if (side < 0) { // somebody bends over the crop
        const w = Math.sign(m);
        shape('#5b3725', [-0.42 * w, 0.9], [-0.12 * w, 0.9], [0, 1.7], [-0.4 * w, 1.75]);
        oval('#d9b582', -0.08 * w, 1.75, 0.38, 0.27);
        shape('#b98250', [0.1 * w, 1.7], [0.28 * w, 1.62], [0.24 * w, 1.05], [0.12 * w, 1.05]);
        oval(m < 0 ? '#ecd3a0' : '#4c2f20', 0.3 * w, 1.86, 0.25, 0.18);
      } else { // somebody stands, with folded hands
        const shawl = m > 0, skin = shawl ? '#7d472b' : '#b0734a';
        shape(shawl ? '#e8d2a6' : '#7b3f26', [-0.52, 0.72], [0.52, 0.72], [0.44, 1.9], [0.2, 2.25], [-0.2, 2.25], [-0.44, 1.9]);
        if (shawl) shape('#8f5633', [-0.42, 0.95], [-0.1, 0.95], [-0.12, 2.0], [-0.36, 1.8]); else oval('#3c241a', 0, 2.42, 0.34, 0.5);
        oval(skin, 0, 2.5, 0.2, 0.28);
        shape(skin, [-0.16, 1.45], [0.08, 1.45], [0.02, 2.02], [-0.12, 2.02]);
      }
    }
  }
  // sides, top, and the passage: blue panels with a head and shoulders, green slopes, a grey ceiling
  const f = on(-1), rim = [...flank, ...crown, ...mirror(flank)];
  rim.slice(1).forEach((q, i) => { const p = rim[i]; add(quad(f(...p, 0), f(...q, 0), f(...q, DEEP), f(...p, DEEP)), C.wall, [0, p[0] - q[0], q[1] - p[1]]); });
  for (const m of [-1, 1]) {
    add(quad(f(m * P, 0, 0), f(m * P, 2.95, 0), f(m * P, 2.95, DEEP), f(m * P, 0, DEEP)), C.wall, [0, 0, -m]);
    const pane = (hex, d, ...pts) => add(fill(pts).map(t => t.map(([a, y]) => [u0 + a, y, ARCH.v + m * (P - d)])), hex, [0, 0, -m]), oval = (hex, d, a, y, ra, ry) => pane(hex, d, ...Array.from({ length: 10 }, (_, k) => [a + ra * Math.cos(k * Math.PI / 5), y + ry * Math.sin(k * Math.PI / 5)]));
    pane(C.inside, 0.012, [0.25, 0.5], [DEEP - 0.25, 0.5], [DEEP - 0.25, 2.8], [0.25, 2.8]);
    pane('#d9d4c4', 0.02, [0.6, 0.5], [2.2, 0.5], [2, 1.2], [1.65, 1.45], [1.15, 1.45], [0.8, 1.2]);
    oval('#33241d', 0.028, 1.4, 1.95, 0.42, 0.5); oval('#9c6540', 0.036, 1.4, 1.82, 0.32, 0.42);
    add(quad(f(m * P, 2.95, 0), f(m * 0.64, 4.22, 0), f(m * 0.64, 4.22, DEEP), f(m * P, 2.95, DEEP)), C.slope, [0, -1, 0]);
    add(quad(f(m * 0.64, 4.22, REC), f(m * 0.42, 4.5, REC), f(m * 0.42, 4.5, DEEP - REC), f(m * 0.64, 4.22, DEEP - REC)), C.slope, [0, -1, 0]);
    // the foot, wider at the ground
    const lo = [u0 - 0.2, u1 + 0.2, P - 0.14, 4.02], hi = [u0 - 0.06, u1 + 0.06, P - 0.04, 3.9], c = (q, i, y) => [q[i % 3 ? 1 : 0], y, ARCH.v + m * q[i > 1 ? 3 : 2]], mid = [(u0 + u1) / 2, ARCH.v + m * 2.78];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, a = c(lo, i, -0.3), b = c(lo, j, -0.3); add(quad(a, b, c(hi, j, 0.36), c(hi, i, 0.36)), C.foot, [(a[0] + b[0]) / 2 - mid[0], 0, (a[2] + b[2]) / 2 - mid[1]]); }
    add(quad(...[0, 1, 2, 3].map(i => c(hi, i, 0.36))), C.foot, [0, 1, 0]);
    kit.wall(u0 - 0.1, u1 + 0.1, ARCH.v + m * (P - 0.05), ARCH.v + m * 3.95, -1, top);
  }
  add(quad(f(-0.42, 4.5, REC), f(0.42, 4.5, REC), f(0.42, 4.5, DEEP - REC), f(-0.42, 4.5, DEEP - REC)), C.soffit, [0, -1, 0]);
  kit.wall(u0, u1, ARCH.v - 4.2, ARCH.v + 4.2, 4.2, top);

  // 3. The fountain: a wide bowl on a square pillar, on a field of blue-green tile that ends at the ring.
  const pour = (geometry, color) => { const w = geometry.index ? geometry.toNonIndexed() : geometry; w.deleteAttribute('uv'); w.computeVertexNormals(); water.push(paint(w, color, 0)); };
  const [fu, fv] = FOUNTAIN, arc = Array.from({ length: 11 }, (_, k) => { const v = TILE.v1 + (TILE.v0 - TILE.v1) * k / 10; return [ringU(v, -1) + 0.02, v]; });
  lay([[TILE.u, TILE.v0], [TILE.u, TILE.v1], ...arc], C.field, 0.045);
  const past = (u, v) => Math.hypot(u - DISC.u, v - DISC.v) < R + 0.02, wet = (u, v) => past(u, v) || Math.abs(u - fu) < 1 && Math.abs(v - fv) < 1;
  for (let v = TILE.v0 + 0.74; v < TILE.v1 - 0.4; v += 0.65) line([TILE.u, v], [3.6, v], 0.025, C.grout, 0.056, wet);
  for (let u = TILE.u + 0.7; u < 3.4; u += 0.65) line([u, TILE.v0], [u, TILE.v1], 0.025, C.grout, 0.056, wet);
  line([TILE.u, TILE.v0 - 0.12], [TILE.u, TILE.v1 + 0.12], 0.24, C.red, 0.068);
  for (const v of [TILE.v0, TILE.v1]) line([TILE.u, v], [ringU(v, -1), v], 0.24, C.red, 0.068);
  const g = ground(fu, fv);
  lay(circle(fu, fv, 1.42, 4, Math.PI / 4, Math.PI * 2.25), C.pit, 0.08);
  for (let k = 0; k < 4; k++) { // four short channels, turned like a wheel
    const a = k * Math.PI / 2, turn = (p, q) => [fu + p * Math.cos(a) - q * Math.sin(a), fv + p * Math.sin(a) + q * Math.cos(a)], reach = k === 0 ? 1.75 : 2.2;
    line(turn(1, 0.42), turn(reach + 0.08, 0.42), 0.46, C.red, 0.068); line(turn(0.95, 0.42), turn(reach, 0.42), 0.3, C.pit, 0.09);
    const [p, q, r, s] = [turn(0.98, 0.3), turn(reach - 0.05, 0.3), turn(reach - 0.05, 0.54), turn(0.98, 0.54)].map(([u, v]) => [u - fu, ground(u, v) - g + 0.112, v - fv]);
    pour(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([p, r, q, p, s, r].flat(), 3)), '#4f8f9d');
  }
  box(fu, fv, 0.64, 0.64, g - 0.1, g + 0.62, C.pillar);
  box(fu - 0.325, fv, 0.02, 0.46, g + 0.14, g + 0.52, C.dark);
  solid(new THREE.LatheGeometry([[0.34, 0.6], [0.62, 0.68], [0.84, 0.82], [0.97, 0.99], [1, 1.1], [0.93, 1.1], [0.88, 1.02], [0.01, 0.94]].map(p => new THREE.Vector2(...p)), 24).translate(fu, g, fv), C.stone);
  solid(new THREE.ConeGeometry(0.07, 0.24, 6).translate(fu, g + 1.15, fv), C.dark);
  for (let k = 0; k < 5; k++) { const a = (k + 0.3) / 5 * Math.PI * 2; solid(new THREE.CylinderGeometry(0.007, 0.012, 1.02, 4).translate(fu + 1.02 * Math.cos(a), g + 0.58, fv + 1.02 * Math.sin(a)), C.stream, 0.15); }
  kit.wall(fu - 0.8, fu + 0.8, fv - 0.8, fv + 0.8, -1, g + 1.1);
  pour(new THREE.CircleGeometry(0.9, 20).rotateX(-Math.PI / 2).translate(0, 1.06, 0), '#6fb0bd');
  for (const [u, v, w, d] of [[0.64, -0.31, 0.62, 1.28], [0.31, 0.64, 1.28, 0.62], [-0.64, 0.31, 0.62, 1.28], [-0.31, -0.64, 1.28, 0.62]]) pour(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(u, 0.112, v), '#4f8f9d');

  // 4. The walk from the Paseo: slabs, a red line and a low curb on both sides, and the grey walk beyond the ring.
  const covered = (u, v) => past(u, v) || u > TILE.u - 0.1 && u < 4 && v > TILE.v0 - 0.1 && v < TILE.v1 + 0.1;
  for (let v = -8; v <= 8.1; v += 1.6) line([-8.9, v], [9.6, v], 0.03, C.slabJoint, 0.055, covered);
  for (let u = -7.4; u < 10; u += 1.6) line([u, -9.3 + (u + 8.9) * 0.08], [u, 9.4 - (u + 8.9) * 0.034], 0.03, C.slabJoint, 0.055, covered);
  for (let u = 20.5; u < 66; u += 3) line([u, -3.6], [u, 3.1], 0.03, '#a5a198', 0.055);
  for (const v of [-3.45, 2.95]) line([17, v], [66, v + 0.2], 0.8, GREY, 0.045);
  line([18.4, 0], [66, 0], 0.03, '#a5a198', 0.055);
  const curb = (a, b) => { // from a to b, the walk on its right
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 2), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L, p = (t, s) => [a[0] + du * t * L + dv * s, a[1] + dv * t * L - du * s];
    line(p(0, -0.1), p(1, -0.1), 0.2, C.red, 0.06);
    for (let k = 0; k < n; k++) { const ring = [p(k / n, 0), p((k + 1) / n, 0), p((k + 1) / n, 0.32), p(k / n, 0.32)]; block(ring, Math.max(...ring.map(q => ground(...q))) + 0.13, C.curb); }
  };
  curb([-8.9, -9.4], [9.4, -7.95]); curb([8.6, 8.9], [-8.9, 9.5]); curb([10.3, 7.6], [8.6, 8.9]);
  lay(OLD_WELL, SLAB, 0.035); lay([[-10.4, 2.5], [-6.5, 2.5], [-6.5, 6.3], [-10.4, 6.3]], SLAB, 0.03);
  for (const [u, v] of PALMS) lay([[u - 1.4, v - 1.5], [u + 1.4, v - 1.5], [u + 1.4, v + 1.5], [u - 1.4, v + 1.5]], '#c8b392', 0.045);
  line([-9, -9.4], [-9, 9.5], 0.18, C.red, 0.06);
  for (const [u, v] of [[-3.6, -5.6], [-5.2, 5.4], [4.2, 7], [2.6, -6.6]]) line([u - 0.4, v], [u + 0.4, v], 0.6, '#77787a', 0.055);

  lay(MULCHED, MULCH, 0.05); lay(GRAVELED, GRAVEL, 0.04);

  // 5. Around it: the terrace wall with its big end block, a seat wall, utility boxes, lamps and shrubs.
  const wallTop = 0.6 - y0; // 0.37 m over the terrace
  WALL.slice(1).forEach((b, i) => {
    const a = WALL[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L * 0.45, -(b[0] - a[0]) / L * 0.45];
    block([a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], wallTop, C.concrete);
  });
  block([[19.6, -5.2], [20.5, -3.72], [21.9, -3.72], [21.9, -5.2]], wallTop + 0.012, C.concrete);
  block([[-7.4, 10], [-4.6, 10], [-4.6, 10.7], [-7.4, 10.7]], ground(-6, 10) + 0.46, C.curb);
  const gb = ground(1.5, -11.6);
  block([[0.3, -12], [1.5, -12], [1.5, -11.2], [0.3, -11.2]], gb + 1.25, C.box);
  for (const u of [2.7, 3.45]) block([[u - 0.32, -11.9], [u + 0.32, -11.9], [u + 0.32, -11.3], [u - 0.32, -11.3]], gb + 0.95, C.bin);
  lamp(-8.3, 10.3); lamp(5, 13.4); lamp(-7.6, -10.4);
  [[11.6, -10.2, 0.6], [16.4, -7, 0.75], [17.8, -5.7, 0.6], [14.6, -8.4, 0.5], [6.4, -11.4, 0.55], [-3, -12.6, 0.7], [-5.2, -12.4, 0.6], [-6.8, -11.6, 0.55]].forEach(([u, v, r], k) =>
    solid(new THREE.IcosahedronGeometry(r, 1).scale(1.25, 0.85, 1).translate(u, ground(u, v) + r * 0.5, v), k % 2 ? '#6f9a45' : '#5a8a3f'));
  // the pepper trees hang down: strands around the crown of the two trees of `place`
  for (const [tu, tv, h] of [[3, -13.9, 12.6], [13.4, -8.7, 13]]) for (let k = 0; k < 34; k++) {
    const a = k * 2.4, r = 1.8 + (k % 7) * 0.45, L = 3.4 + (k * 7 % 5) * 0.55;
    solid(new THREE.OctahedronGeometry(1, 1).scale(0.55, L / 2, 0.55).translate(tu + r * Math.cos(a), ground(tu, tv) + h * 0.53 - L * 0.36, tv + r * Math.sin(a)), ['#80903f', '#73863a', '#8b9a48'][k % 3]);
  }

  const round = (x, z) => { const dx = x - OX, dz = z - OZ; return (dx * COS - dz * SIN - DISC.u) ** 2 + (dx * SIN + dz * COS - DISC.v) ** 2 < R * R; };
  const group = finish((x, z) => (round(x, z) ? heightAt(x, z) + 0.05 : -Infinity)), pond = new THREE.Mesh(mergeGeometries(water), waterMat || material);
  pond.position.set(fu, g, fv);
  group.add(pond);
  return group;
}
