import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeats } from '../src/seats.js';
import { Grid } from '../src/geom.js';
import { buildWorld, triangles } from './world.js';

const world = buildWorld(), { heightAt, streets } = world;
const seats = createSeats({ benches: world.props.benches, heightAt: world.standing }), { list, spots } = seats;

// Drawn triangles near the seats, for rays straight down.
const near = new Grid(2), wanted = new Grid(2);
for (const s of spots) wanted.add(s, s.x - 2, s.z - 2, s.x + 2, s.z + 2);
for (const o of [world.landmarks.group, ...world.props.group.children.filter(c => c.name === 'benches')]) triangles(o, (...t) => {
  const x0 = Math.min(t[0], t[3], t[6]), z0 = Math.min(t[2], t[5], t[8]), x1 = Math.max(t[0], t[3], t[6]), z1 = Math.max(t[2], t[5], t[8]);
  if (x1 - x0 < 150 && [[x0, z0], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]].some(p => wanted.at(...p).length) || x1 - x0 > 2 && x1 - x0 < 150) near.add(t, x0, z0, x1, z1);
});
// The highest drawn surface at (x, z) that is not above y.
function top(x, z, y) {
  let best = heightAt(x, z) + Math.max(0, streets.lift(x, z));
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of near.at(x, z)) {
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const h = u * ay + v * by + (1 - u - v) * cy;
    if (h <= y && h > best) best = h;
  }
  return best;
}
const sides = s => [[s.x, s.z, s.yaw, s.floor], ...(s.seat.back ? [[s.x + Math.sin(s.yaw) * s.seat.back, s.z + Math.cos(s.yaw) * s.seat.back, s.yaw + Math.PI, s.seat.backFloor]] : [])];

test('every place to sit lies on a drawn seat, with the drawn ground under the feet', () => {
  assert.ok(list.length > 200 && world.props.benches.length === 25);
  for (const s of spots) for (const [x, z, yaw, floor] of sides(s)) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), at = `${s.seat.group} at ${x.toFixed(2)}, ${z.toFixed(2)}`;
    const under = Math.max(...[-0.1, -0.05, 0, 0.05].map(k => top(x + fx * k, z + fz * k, s.y + 0.1))); // a slat, or the gap beside it
    assert.ok(Math.abs(under - s.y) < 0.03, `${at}: seat at ${s.y.toFixed(2)}, drawn at ${under.toFixed(2)}`);
    const ground = Math.min(...[-0.1, 0, 0.1].map(q => top(x + fx * 0.33 - fz * q, z + fz * 0.33 + fx * q, s.y - 0.12))); // beside a table leg
    assert.ok(Math.abs(ground - floor) < 0.08, `${at}: feet at ${floor.toFixed(2)}, drawn at ${ground.toFixed(2)}`);
    assert.ok(s.y - floor > 0.3 && s.y - floor < 0.85, `${at}: ${(s.y - floor).toFixed(2)} m high`);
  }
});

test('people on one bench have room, and nobody sits by Duncan Hall and ISB', () => {
  spots.forEach((a, i) => { for (const b of spots.slice(i + 1)) if (a.seat === b.seat) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.69); });
  assert.ok(spots.every(s => Math.hypot(s.x + 103.8, s.z - 255.8) > 25));
});

test('nearest() gives the side where the visitor stands, and never a seat in use', () => {
  const s = spots.find(q => q.seat.back && q.seat.group === 'Campus Village'), fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
  const front = seats.nearest(s.x + fx * 0.6, s.floor, s.z + fz * 0.6), behind = seats.nearest(s.x - fx * 1.1, s.floor, s.z - fz * 1.1);
  assert.equal(front.spot, s); assert.equal(front.yaw, s.yaw);
  assert.equal(behind.spot, s); assert.ok(Math.abs(behind.yaw - s.yaw - Math.PI) < 1e-9);
  s.by = 'someone';
  assert.notEqual(seats.nearest(s.x + fx * 0.6, s.floor, s.z + fz * 0.6)?.spot, s);
  s.by = null;
});
