import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeHeightField } from '../src/terrain.js';
import { buildBuildings } from '../src/buildings.js';
import { LANDMARKS, buildLandmarks } from '../src/landmarks/index.js';
import { buildPathGeometry } from '../src/paths_geom.js';
import { buildTrees } from '../src/trees.js';
import { planStreetEdges, bars } from '../src/street_edges.js';
import { palette } from '../src/look.js';
import { inside } from '../src/geom.js';

const json = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = json('sjsu'), baked = json('streets'), field = makeHeightField(data.terrain), { heightAt } = field, skipIds = new Set(Object.keys(LANDMARKS));
const buildings = buildBuildings(data, heightAt, skipIds), { floorAt } = buildLandmarks(buildings.records, heightAt, buildings.grid);
const inBuilding = (x, z) => buildings.grid.at(x, z).some(b => inside(b.rings, x, z)), byWall = (x, z) => [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([a, b]) => inBuilding(x + a, z + b));
const streets = planStreetEdges({ data, streets: baked }), { junctions } = streets, lines = junctions.flatMap(j => j.lines), crossings = junctions.flatMap(J => J.crossings.map(x => [J, x]));
const build = edges => buildPathGeometry({ data, field, heightAt, buildings, ground: { plazas: [], blocked: () => false }, floorAt, skipIds, streets: edges }).group.children.filter(o => o.isMesh).map(m => [m.geometry.attributes.position.array, m.geometry.attributes.color.array]);
const after = build(streets);

// 2 m buckets of the drawn triangles, and the highest one over a point with its colour name.
const cells = new Map(), names = new Map(Object.entries(palette).filter(([, v]) => typeof v === 'string').map(([k, v]) => [new THREE.Color(v).toArray().map(Math.fround).join(), k]));
after.forEach(([p], m) => {
  for (let k = 0; k < p.length; k += 9) {
    const x0 = Math.floor(Math.min(p[k], p[k + 3], p[k + 6]) / 2), x1 = Math.floor(Math.max(p[k], p[k + 3], p[k + 6]) / 2), z0 = Math.floor(Math.min(p[k + 2], p[k + 5], p[k + 8]) / 2), z1 = Math.floor(Math.max(p[k + 2], p[k + 5], p[k + 8]) / 2);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const c = i * 65536 + j; (cells.get(c) || cells.set(c, []).get(c)).push(m, k); }
  }
});
const top = (x, z) => {
  let y = -Infinity, at = null;
  const list = cells.get(Math.floor(x / 2) * 65536 + Math.floor(z / 2)) || [];
  for (let i = 0; i < list.length; i += 2) {
    const p = after[list[i]][0], k = list[i + 1], ax = p[k], az = p[k + 2], bx = p[k + 3] - ax, bz = p[k + 5] - az, cx = p[k + 6] - ax, cz = p[k + 8] - az, d = bx * cz - cx * bz;
    if (Math.abs(d) < 1e-7) continue;
    const u = ((x - ax) * cz - cx * (z - az)) / d, v = (bx * (z - az) - (x - ax) * bz) / d;
    if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
    const h = p[k + 1] + (p[k + 4] - p[k + 1]) * u + (p[k + 7] - p[k + 1]) * v;
    if (h > y) { y = h; at = i; }
  }
  if (at === null) return { y, name: null };
  const c = after[list[at]][1], k = list[at + 1];
  return { y, name: names.get([c[k], c[k + 1], c[k + 2]].join()) };
};
const ends = junctions.flatMap(j => j.legs.filter(l => l.outer).map(l => l.axis(l.end)));
const atEnd = (x, z) => ends.some(e => Math.abs(x - e.p[0]) < 30 && Math.abs(z - e.p[1]) < 30 && (x - e.p[0]) * e.u[0] + (z - e.p[1]) * e.u[1] > -0.6); // old strips end in the last 0.3 m

test('every street point shows asphalt, bars, curb, concrete or planting, and never the ground', () => {
  const wrong = [], seen = new Set(); let n = 0, notch = 0;
  for (const c of streets.cells) for (let x = Math.floor(c.box[0]) + 0.13; x < c.box[2]; x += 0.5) for (let z = Math.floor(c.box[1]) + 0.37; z < c.box[3]; z += 0.5) {
    const key = `${x},${z}`;
    if (seen.has(key) || !inside([c.poly], x, z)) continue;
    seen.add(key);
    const kind = streets.find(x, z).kind;
    if (inBuilding(x, z) || atEnd(x, z)) continue;
    const hit = top(x, z), ok = kind === 'road' ? ['road', 'crosswalk'] : ['sidewalk', 'curbTop', 'joint', 'ground']; n++;
    if (hit.name === null && byWall(x, z)) { notch++; continue; } // a corner of a facade notch, under a metre across
    if (!(hit.y > heightAt(x, z)) || !ok.includes(hit.name)) wrong.push([kind, x.toFixed(2), z.toFixed(2), hit.name, (hit.y - heightAt(x, z)).toFixed(3)]);
  }
  assert.ok(n > 400000 && notch < 5, `${n} samples, ${notch} in notches`);
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} of ${n}`);
});

test('no building stands on a road', () => {
  for (const b of buildings.records) for (const r of b.rings) for (const [i, p] of r.entries()) {
    const q = r[(i + 1) % r.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]));
    for (let k = 0; k < n; k++) assert.notEqual(streets.find(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n)?.kind, 'road', `${b.id} ${b.name || ''}`);
  }
});

test('8th Street leaves a continuous paved walk in front of the Dining Commons stairs', () => {
  // Campus axes of dining_commons.js. The first step begins at u = 111.9 and rises to y = 1.31.
  const point = (u, v) => [0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v];
  for (let v = 224; v <= 234; v += 0.5) {
    assert.equal(top(...point(109, v)).name, 'road');
    for (const u of [110.35, 111, 111.75]) {
      const p = point(u, v), hit = top(...p);
      assert.equal(hit.name, 'sidewalk');
      assert.ok(Math.abs(hit.y - heightAt(...p) - streets.lift(...p)) < 0.02);
      if (u === 111.75) assert.ok(hit.y < 1.24);
    }
  }
});

test('the player stands on the drawn surface', () => {
  let worst = [0], high = 0;
  for (const c of lines) for (let i = 0; i + 1 < c.line.length; i++) for (const v of [-2, -0.4, 0.1, 0.6, 1.2, 2.1]) {
    const [x, z] = [0, 1].map(h => (c.line[i].p[h] + c.line[i + 1].p[h]) / 2 + 0.01 + c.line[i].n[h] * v), l = streets.lift(x, z);
    if (l === -Infinity || inBuilding(x, z) || atEnd(x, z)) continue;
    const off = Math.abs(top(x, z).y - heightAt(x, z) - l);
    if (off > 0.045) high++;
    if (off > worst[0]) worst = [off, x.toFixed(1), z.toFixed(1), v];
  }
  // Bars lie 20 mm proud. The driveway on the slanted curb of the Duncan Hall bus bay is off by up to 7 cm.
  assert.ok(worst[0] < 0.08 && high <= 4, `${high} spots, worst ${worst.join(' ')}`);
});

test('curbs run without a gap, and drop only at crossings and driveways', () => {
  let ramps = 0;
  for (const c of lines) {
    ramps += c.ramps.length;
    assert.ok(c.ramps.every(r => r.kinds.length));
    for (let i = 0; i + 1 < c.line.length; i++) {
      const [p, q] = [c.line[i], c.line[i + 1]], u = (p.u + q.u) / 2, m = [0, 1].map(h => (p.p[h] + q.p[h]) / 2 + p.n[h] * 0.12);
      if (q.u - p.u < 0.05 || inBuilding(...m)) continue;
      const { y, name } = top(...m), h = y - heightAt(...m), low = c.ramps.some(r => u > r.a - 1.2 && u < r.b + 1.2);
      assert.equal(name, 'curbTop', `${m}`);
      assert.ok(low ? h > 0.01 : Math.abs(h - 0.15) < 0.015, `curb ${h.toFixed(3)} m high at ${m.map(v => v.toFixed(1))}`);
    }
  }
  assert.ok(ramps > 90, `${ramps} ramps`);
});

test('one crosswalk for each foot crossing, its bars on the road and apart from each other', () => {
  const ids = crossings.map(([, x]) => x.id), all = crossings.filter(([, x]) => x.striped || x.lined).map(([J, x]) => bars(J, x));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 50 && all.length >= 35, `${ids.length} crossings, ${all.length} marked`);
  for (const b of all) assert.ok(b.length >= 2, `${b.length} bars`);
  assert.ok(all.filter(b => b.length < 7).length <= 1, 'only the short crossing at the 10th Street island has few bars');
  assert.ok(all.flat(2).every(p => streets.find(...p)?.kind === 'road'));
  const mid = b => [0, 1].map(h => b.reduce((s, p) => s + p[h], 0) / 4);
  all.forEach((a, i) => all.slice(i + 1).forEach(b => a.forEach(p => b.forEach(q => { if (Math.hypot(p[0][0] - q[0][0], p[0][1] - q[0][1]) < 6) assert.ok(!inside([q], ...mid(p)) && !p.some(c => inside([q], ...c))); }))));
});

test('trees stand clear of roads and ramps, and every tree off the streets is unchanged', () => {
  const list = edges => { const out = []; const m = new THREE.Matrix4(), c = new THREE.Color(); buildTrees(data, heightAt, buildings, { blocked: () => false }, edges).group.children.forEach((q, i) => { if (i % 2) return; for (let k = 0; k < q.count; k++) { q.getMatrixAt(k, m); q.getColorAt(k, c); out.push([m.elements[12], m.elements[14], m.elements.join() + c.getHex()]); } }); return out; };
  const a = list(null), b = list(streets), off = t => !streets.find(t[0], t[1]), B = new Set(b.filter(off).map(t => t[2])), A = a.filter(off);
  assert.equal(b.filter(t => streets.find(t[0], t[1])?.kind === 'road').length, 0);
  assert.ok(A.length > 10000 && A.length === B.size && A.every(t => B.has(t[2])));
});

test('nothing changes away from the streets', () => {
  const box = streets.cells.map(c => c.box), near = new Set();
  for (const b of box) for (let i = Math.floor(b[0] / 8) - 1; i <= Math.floor(b[2] / 8) + 1; i++) for (let j = Math.floor(b[1] / 8) - 1; j <= Math.floor(b[3] / 8) + 1; j++) near.add(i * 65536 + j);
  const away = list => { const s = new Set(); for (const [p] of list) for (let k = 0; k < p.length; k += 9) if (![0, 3, 6].some(h => near.has(Math.floor(p[k + h] / 8) * 65536 + Math.floor(p[k + h + 2] / 8)))) s.add(Array.from(p.subarray(k, k + 9), v => v.toFixed(3)).join()); return s; };
  const a = away(build(null)), b = away(after);
  assert.ok(a.size > 5e4, `${a.size}`);
  assert.deepEqual([[...a].filter(k => !b.has(k)).length, [...b].filter(k => !a.has(k)).length], [0, 0]);
});

test('curb offsets are measured: plausible widths, and the first corner stays where it was approved', () => {
  for (const b of baked.blocks) for (const s of [b.l, b.r]) for (const [, c] of s.c) assert.ok(c > 3.4 && c < 14, `${b.n} ${b.a} ${b.b} ${c}`);
  const at = (n, b) => { const q = baked.blocks.find(v => v.n === n && v.b === b); return [q.l.c[0][1], q.r.c[0][1]]; };
  for (const [got, want] of [[at('4th', 'San Carlos'), [12, 7.8]], [at('San Fernando', '5th'), [8, 11.3]], [at('San Fernando', '3rd'), [10.9, 8.3]], [at('4th', 'Santa Clara'), [8.3, 9.4]]]) got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.6, `${v} for ${want[i]}`));
});
