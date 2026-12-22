import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planStreetEdges, bars } from '../src/street_edges.js';
import { inside } from '../src/geom.js';

const json = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = json('sjsu'), baked = json('streets');
const streets = planStreetEdges({ data, streets: baked }), { junctions } = streets, crossings = junctions.flatMap(J => J.crossings.map(x => [J, x]));

test('the south crosswalk of 10th and San Fernando is straight and ends at the corner island', () => {
  const [J, x] = crossings.find(([, c]) => c.id === 547322523), d = [x.b[0] - x.a[0], x.b[1] - x.a[1]], L = Math.hypot(...d);
  assert.ok(Math.abs(d[0] * x.leg.u[0] + d[1] * x.leg.u[1]) / L < 0.1, 'square to 10th Street');
  assert.ok(Math.max(...x.moved) < 1, `ends moved ${x.moved}`);
  assert.ok(bars(J, x).length >= 9 && [x.a, x.b].some(p => baked.islands.some(([ax, az, bx, bz, w]) => Math.hypot(p[0] - (ax + bx) / 2, p[1] - (az + bz) / 2) < Math.hypot(ax - bx, az - bz) / 2 + w)));
  assert.ok(crossings.some(([, c]) => c.id === 547322524 && c.link), 'the short crossing from the island to the curb');
});

test('no island reaches into a crosswalk, except where crossings end on the 10th and San Fernando corner', () => {
  const islands = streets.cells.filter(c => c.kind === 'island'), corner = c => inside([c.poly], 129.1, -395);
  assert.equal(islands.filter(corner).length, 1);
  for (const [, x] of crossings) if (!x.link) for (const c of islands) if (!corner(c)) {
    const d = [x.b[0] - x.a[0], x.b[1] - x.a[1]], L = Math.hypot(...d), into = ([px, pz]) => { const q = [px - x.a[0], pz - x.a[1]], along = (q[0] * d[0] + q[1] * d[1]) / L; return along > 0 && along < L ? x.width / 2 - Math.abs(q[1] * d[0] - q[0] * d[1]) / L : -1; };
    assert.ok(c.poly.every((p, i) => { const q = c.poly[(i + 1) % c.poly.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1])); return Array.from({ length: n + 1 }, (_, k) => into([p[0] + (q[0] - p[0]) * k / Math.max(n, 1), p[1] + (q[1] - p[1]) * k / Math.max(n, 1)])).every(v => v < 0); }), `crossing ${x.id}, island at ${c.poly[0].map(v => v.toFixed(1))}`);
  }
});
