import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planStreetEdges, bars } from '../src/street_edges.js';
import { planMarkings } from '../src/street_markings.js';
import { planSigns, SIGNS } from '../src/street_signs.js';
import { roadRings } from '../src/minimap.js';
import { inside } from '../src/geom.js';

const json = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const data = json('sjsu'), baked = json('streets'), marks = json('street_marks');
const streets = planStreetEdges({ data, streets: baked }), { junctions } = streets, crossings = junctions.flatMap(J => J.crossings.map(x => [J, x]));
const plan = planMarkings(streets, marks, baked), signs = planSigns(plan.frames, marks), road = p => streets.find(...p)?.kind === 'road';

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

test('the curb drop at the North Garage lines up with its entrance', () => {
  const f = plan.frames.get('San Fernando 9th-10th'), u = [0.8585, -0.5128], v = [0.5128, 0.8585]; // garage frame, north_parking_garage.js
  const door = [230.2, 237.6].map(q => u.map((_, h) => q * [0.8585, -0.5128][h] + -299.6 * v[h])); // both jambs of the west bay
  const along = p => { const o = f.at(0, 0), d = f.axis(20).u; return (p[0] - o[0]) * d[0] + (p[1] - o[1]) * d[1]; }, [a, b] = door.map(along);
  const low = s => { const p = f.at(s, -f.l(s) - 0.12); return streets.lift(...p); };
  assert.ok(low((a + b) / 2) < 0.06 && low(b) < 0.06 && low(27.2) < 0.06, 'low in front of the door and where the mapped way enters');
  assert.ok(low(b + 8) > 0.14 && low(12) > 0.14, 'full curb on both sides of it');
  for (let t = -f.l(24) + 1; t < 0; t += 0.5) assert.ok(road(f.at(24, t)), 'nothing between the lane and the drop');
});

test('every item has a source and draws something; a photo has its date', () => {
  const drawn = new Set([...plan.shapes.map(s => s.item), ...signs.map(s => s.item), ...junctions.flatMap(J => J.lines.flatMap(c => c.segs.map(s => s.red)))]);
  for (const [k, [kind, date]] of Object.entries(marks.sources)) assert.ok(['tag', 'photo', 'drawing'].includes(kind) && (kind !== 'photo' || /^20\d\d-\d\d-\d\d$/.test(date)), k);
  for (const i of marks.items) assert.ok(i.src.length && i.src.every(s => marks.sources[s]) && drawn.has(i), JSON.stringify(i));
});

test('paint lies on the road, clear of the crosswalk bars', () => {
  const all = crossings.filter(([, x]) => x.striped || x.lined).flatMap(([J, x]) => bars(J, x));
  assert.ok(plan.shapes.length > 1500);
  for (const { poly, item } of plan.shapes) {
    assert.ok(poly.every(road), JSON.stringify(item));
    for (const b of all) if (Math.hypot(b[0][0] - poly[0][0], b[0][1] - poly[0][1]) < 12) assert.ok(!poly.some(p => inside([b], ...p)) && !b.some(p => inside([poly], ...p)), JSON.stringify(item));
  }
});

test('no sign or signal stands in a road, crossing, ramp or driveway, and every signal arm reaches over a road', () => {
  const posts = signs.filter(s => !s.type.startsWith('posts'));
  assert.ok(posts.length > 40);
  for (const { x, z, yaw, arm, item } of posts) {
    const at = streets.find(x, z), note = JSON.stringify(item);
    assert.ok(SIGNS[item.k] && at?.kind !== 'road', note);
    if (at) assert.ok(streets.lift(x, z) > 0.13, `${note} on a ramp`);
    if (arm) assert.ok(road([x - Math.cos(yaw) * arm, z + Math.sin(yaw) * arm]), `${note} arm`);
  }
  assert.ok(signs.filter(s => s.type.startsWith('posts')).every(s => road([s.x, s.z])), 'flexible posts stand on the paint');
});

test('the minimap draws the measured road widths', () => {
  const rings = roadRings(streets), wide = (key, s) => { const f = plan.frames.get(key); let n = 0; for (let t = -20; t <= 20; t += 0.1) if (rings.some(r => inside([r], ...f.at(s, t)))) n++; return [n / 10, f.l(s) + f.r(s)]; };
  for (const [key, s] of [['San Fernando 5th-6th', 50], ['4th San Fernando-San Carlos', 180], ['10th San Carlos-San Salvador', 90], ['San Salvador 7th-8th', 50], ['8th San Salvador-William', 60]]) { const [got, want] = wide(key, s); assert.ok(Math.abs(got - want) < 0.3, `${key}: ${got} for ${want.toFixed(1)}`); }
});
