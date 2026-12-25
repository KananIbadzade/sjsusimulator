// street_edges.js: real street edges for the streets on and around campus, from data/streets.json.
//
// tools/measure_curbs.py writes the "blocks": a stretch of street between two junctions with, for each side, the measured
// curb offset along it ("c": [[metre, offset], ...]), what lies behind the curb ("z"), the mapped sidewalk line ("o") and
// the driveways ("d"). Here blocks become legs of junctions, each leg running to the middle of its block, and everything
// is drawn corner by corner. A corner owns one curb line: from the middle of one leg, round the corner, to the middle of
// the next.
// - curb: 15 cm high, lowered to the road where a crossing or a driveway meets it;
// - sidewalk: concrete at curb height, from the curb or behind a planted strip, out to its back line or the buildings;
// - road: asphalt between the curbs. Crosswalk bars lie flat on it, one set for each foot crossing that is tagged or seen
//   with stripes (bike crossings are separate ways, and are not foot crossings).
// Outside the network the old drawing goes on (paths_geom.js). Where an outer street leaves it, the last 10 m taper to the
// old width.
//
// planStreetEdges() needs no heights. paths_geom.js calls draw() and merges the triangles into its own chunks, so there
// is no extra draw call; only the slab joints are built apart, near the camera. lift(x, z) is the height of the drawn
// surface above heightAt, for the player.
import * as THREE from 'three';
import { palette, solidMaterial } from './look.js';
import { toPts, inside, insideOf, closest, Grid } from './geom.js';

const CURB = { height: 0.15, top: 0.25, lip: 0.01 };
const ROAD = 0.02, BAR = 0.04, TOL = 0.012; // above heightAt; the road follows the ground to TOL, so bars stay on top
const RADIUS = 5;                   // corner radius (m), judged from photos of the library corner; streets.radii has the others
const RAMP = { depth: 1.5, flare: 1.2, merge: 2.5 }; // run behind the curb, side slopes, joins two ramps closer than this
const HALF_WALK = 1.3, MIN_WALK = 2.2; // half the sidewalk's width round its mapped line; least depth of paving at a curb
const OUT = { stop: 19, taper: 10, lift: 0.07, run: 2 }; // an outer street ends 19 m short of its last junction
const CROSS = { width: 3, bar: 0.6, pitch: 1.2, inset: 0.3, clear: 0.2, past: 1 }; // photos: 0.6 m bars, gaps as wide
const SLAB = 2.4, JOINT = 0.04, STEP = 6;
const JOINTS = { cell: 24, range: 45 }; // slab joints: built and drawn in cells near the camera
const TREE = { behind: 0.8, shift: 1.5, wall: 1.2, clear: 0.4, pass: 1.7 }; // trunk this far behind the curb face; furthest move; from a wall; from a ramp; from the far edge of the paving, to walk past
const STRIPED = new Set(['zebra', 'ladder', 'yes', 'zebra:paired', 'ladder:skewed', 'zebra:double']);

const add = (p, u, k) => [p[0] + u[0] * k, p[1] + u[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = v => Math.hypot(v[0], v[1]);
const unit = v => { const l = len(v); return [v[0] / l, v[1] / l]; };
const mix = (a, b, t) => a + (b - a) * t;
const mix2 = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
const clamp = t => Math.min(1, Math.max(0, t));
// Where p + a u meets q + b v: returns a.
const meet = (p, u, q, v) => { const d = sub(q, p); return (d[0] * v[1] - d[1] * v[0]) / (u[0] * v[1] - u[1] * v[0]); };
// A profile [[metre, value], ...] at one metre, flat past its ends.
const prof = (p, s) => {
  if (s <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (s <= p[i][0]) return mix(p[i - 1][1], p[i][1], (s - p[i - 1][0]) / (p[i][0] - p[i - 1][0]));
  return p[p.length - 1][1];
};

export function planStreetEdges({ data, streets }) {
  const crossings = streets.ways.filter(w => w.k === 'crossing').map(w => ({ ...w, pts: toPts(w.p) }));
  const nodes = new Map();
  for (const b of streets.blocks) {
    const pts = toPts(b.x), at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + len(sub(pts[i], pts[i - 1])));
    const block = { ...b, pts, at, L: at[at.length - 1] };
    [[pts[0], false], [pts[pts.length - 1], true]].forEach(([p, rev]) => {
      const k = p.map(v => v.toFixed(1)).join();
      (nodes.get(k) || nodes.set(k, []).get(k)).push(leg(block, p, rev));
    });
  }
  // A node where only one block ends is the outer end of a street, or a dead end inside campus: its block runs on to it.
  const last = [...nodes.values()].filter(l => l.length === 1).map(([l]) => l);
  const islands = (streets.islands || []).map(([ax, az, bx, bz, w, paved]) => Object.assign(capsule([ax, az], [bx, bz], w / 2), { paved: !!paved }));
  const junctions = [];
  for (const legs of nodes.values()) if (legs.length > 1) {
    for (const l of legs) {
      const far = last.find(q => q.block === l.block);
      if (!far) { l.end = l.block.L / 2; continue; }
      l.cap = l.block.b === 'end' && l.block.n === '7th';
      l.outer = !l.cap;
      l.end = l.block.L - (l.cap ? 0 : l.block.b === 'end' ? 4 : OUT.stop);
    }
    junctions.push(junction(legs, crossings, data.paths, islands, streets.radii || []));
  }

  // Everything drawn, as convex pieces in a grid: which one is under a point, and its height above the ground.
  const cells = [], grid = new Grid(8);
  const put = c => {
    const x = c.poly.map(p => p[0]), z = c.poly.map(p => p[1]);
    c.box = [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)];
    grid.add(cells.length, ...c.box); cells.push(c);
  };
  islands.forEach(poly => put({ kind: 'island', poly }));
  for (const J of junctions) {
    for (const c of J.lines) {
      for (const s of c.segs) put({ kind: 'walk', poly: [s.p.p, s.q.p, s.bq, s.bp], c, s });
      if (c.piece) put({ kind: 'piece', poly: c.piece, c });
    }
    J.road.forEach(poly => put({ kind: 'road', poly, J }));
  }
  const find = (x, z) => {
    for (const i of grid.at(x, z)) {
      const { box: b, poly } = cells[i];
      if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && inside([poly], x, z)) return cells[i];
    }
    return null;
  };
  const lift = (x, z) => {
    const at = find(x, z);
    if (!at) return -Infinity;
    if (at.kind === 'road') return ROAD;
    if (at.kind !== 'walk') return CURB.height;
    const { p, q } = at.s, e = closest(x, z, ...p.p, ...q.p);
    return liftAt(at.c, p.u + Math.hypot(e[0] - p.p[0], e[1] - p.p[1]), Math.sqrt(e[2]), at.c.base([x, z]));
  };
  const all = junctions.flatMap(j => j.legs.filter(l => l.outer).map(l => ({ l, o: l.axis(l.end) })));
  // The old strips run on 0.3 m under the new ones at the outer ends, so no ground shows in the cut.
  const covers = (x, z) => {
    if (!grid.at(x, z).length || !find(x, z)) return false;
    return !all.some(({ o }) => Math.abs(x - o.p[0]) < 25 && Math.abs(z - o.p[1]) < 25 && dot(sub([x, z], o.p), o.u) > -0.3);
  };
  const paint = [];
  for (const J of junctions) {
    for (const c of J.lines) {
      const pull = (p, b) => { const L = len(sub(b, p)); return L > 1 ? mix2(p, b, 1 - 0.35 / L) : b; }; // half a texel in, so the blur stays under the slab
      const back = c.segs.flatMap(s => [pull(s.p.p, s.bp), pull(s.q.p, s.bq)]).reverse();
      paint.push({ ring: [...c.line.map(s => s.p), ...back], color: palette.sidewalk });
      if (c.piece) paint.push({ ring: c.piece, color: palette.sidewalk });
      for (const s of c.segs) if (s.fp) paint.push({ ring: [s.p.p, s.q.p, s.fq, s.fp], color: palette.ground });
    }
    paint.push({ ring: J.lines.flatMap(c => c.line.map(s => s.p)), color: palette.road, seam: true });
  }
  islands.forEach(ring => paint.push({ ring, color: ring.paved ? palette.sidewalk : palette.ground }));

  // The parts of an old way that the new streets do not replace, for ground.js.
  const x = cells.map(c => c.box), region = [Math.min(...x.map(b => b[0])), Math.min(...x.map(b => b[1])), Math.max(...x.map(b => b[2])), Math.max(...x.map(b => b[3]))];
  const outside = pts => {
    if (pts.every(p => p[0] < region[0]) || pts.every(p => p[0] > region[2]) || pts.every(p => p[1] < region[1]) || pts.every(p => p[1] > region[3])) return [pts];
    const out = []; let run = null, any = false;
    for (let i = 0; i + 1 < pts.length; i++) {
      const n = Math.max(1, Math.ceil(len(sub(pts[i + 1], pts[i])) / 1.5));
      for (let k = i ? 1 : 0; k <= n; k++) { const p = mix2(pts[i], pts[i + 1], k / n); if (covers(...p)) { run = null; any = true; } else { if (!run) out.push(run = []); run.push(p); } }
    }
    return any ? out.filter(r => r.length > 1) : [pts];
  };

  // In the paving a trunk goes toward the nearer edge until a person can walk past on the other side.
  const aside = p => {
    const at = find(...p), s = at?.kind === 'walk' && at.s;
    if (!s) return p;
    const off = (a, b) => Math.sqrt(closest(...p, ...a, ...b)[2]), front = s.fp ? len(sub(s.fp, s.p.p)) : CURB.top;
    const before = off(s.p.p, s.q.p) - front, behind = off(s.bp, s.bq), more = TREE.pass - Math.max(before, behind);
    return before > 0 && more > 0 ? add(p, unit(sub(s.bp, s.p.p)), before > behind ? more : -Math.min(more, before)) : p;
  };
  // Where a LiDAR tree stands on the new streets. Its point is the top of the crown, not the trunk, so it may move up to
  // 1.5 m to stand behind the curb and clear of a ramp. null: not on these streets. { why }: no place for it.
  let edges = null;
  const tree = (x, z, inBuilding) => {
    const at = grid.at(x, z).length ? find(x, z) : null;
    if (!at) return null;
    if (at.kind === 'island') return at.poly.paved ? { why: 'on a paved island' } : { x, z, move: 0 };
    if (!edges) {
      edges = new Grid(8); const pad = 3;
      for (const J of junctions) for (const c of J.lines) for (const g of c.segs) { const [a, b] = [g.p.p, g.q.p]; edges.add({ c, g }, Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad); }
    }
    let best = 9, hit = null;
    for (const e of edges.at(x, z)) { const q = closest(x, z, ...e.g.p.p, ...e.g.q.p); if (q[2] < best) { best = q[2]; hit = { ...e, q }; } }
    if (!hit) {
      if (at.kind === 'road') return { why: 'in the road' };
      const p = aside([x, z]);
      return { x: p[0], z: p[1], move: Math.hypot(p[0] - x, p[1] - z) };
    }
    const { c, g, q } = hit, road = at.kind === 'road', v = (road ? -1 : 1) * Math.sqrt(best), n = unit(mix2(g.p.n, g.q.n, 0.5)), d = unit(sub(g.q.p, g.p.p));
    const u = g.p.u + Math.hypot(q[0] - g.p.p[0], q[1] - g.p.p[1]), out = Math.max(0, TREE.behind - v);
    let slide = 0;
    const ramp = c.ramps.find(r => u > r.a - TREE.clear && u < r.b + TREE.clear);
    if (ramp && v < CURB.top + RAMP.depth + TREE.clear) slide = u - ramp.a < ramp.b - u ? ramp.a - TREE.clear - u : ramp.b + TREE.clear - u;
    const move = Math.hypot(out, slide);
    if (move > TREE.shift) return { why: out > TREE.shift || !ramp ? 'in the road' : 'on a ramp or driveway' };
    const p = aside(add(add([x, z], n, out), d, slide)), to = find(...p);
    if (!to || to.kind === 'road') return { why: 'in the road' };
    for (const [a, b] of [[0, 0], [TREE.wall, 0], [-TREE.wall, 0], [0, TREE.wall], [0, -TREE.wall]]) if (inBuilding(p[0] + a, p[1] + b)) return { why: 'too near a building' };
    return { x: p[0], z: p[1], move: Math.hypot(p[0] - x, p[1] - z) };
  };

  let joints = null;
  return {
    junctions, cells, find, lift, covers, paint, outside, tree,
    draw(kit) { junctions.forEach(j => drawJunction(j, kit)); islands.forEach(r => drawIsland(r, kit)); (streets.pads || []).forEach(p => tools(kit).fill(toPts(p), CURB.height, kit.colour(palette.sidewalk))); joints = jointCells(junctions, lift, kit); },
    get joints() { return joints?.group; },
    update: cam => joints?.update(cam),
  };
}

// Height of the curb and sidewalk above the ground: u along the curb line, v behind its street face.
function liftAt(c, u, v, base) {
  let k = 0;
  for (const r of c.ramps) if (u > r.a - RAMP.flare && u < r.b + RAMP.flare) k = Math.max(k, clamp(1 - Math.max(r.a - u, u - r.b) / RAMP.flare));
  const front = CURB.height - k * (CURB.height - ROAD - CURB.lip);
  return mix(front, base, clamp((v - CURB.top) / RAMP.depth));
}

// One end of a block, seen from its junction: s runs outward, sides are left and right looking out.
function leg(block, node, rev) {
  const { pts, at, L } = block;
  const raw = S => { let i = 0; while (i + 2 < pts.length && at[i + 1] < S) i++; return i; };
  const axis = s => {
    const S = rev ? L - s : s, i = raw(S), d = unit(sub(pts[i + 1], pts[i])); let u = d;
    for (const [j, k] of [[i, i - 1], [i + 1, i + 1]]) if (k >= 0 && k + 1 < pts.length && Math.abs(at[j] - S) < 3) { // turn over 6 m at a bend
      const e = unit(sub(pts[k + 1], pts[k])), t = 0.5 - Math.abs(at[j] - S) / 6; u = unit(add([d[0] * (1 - t), d[1] * (1 - t)], e, t));
    }
    return { p: add(pts[i], d, S - at[i]), u: rev ? [-u[0], -u[1]] : u };
  };
  const { u } = axis(0), l = { block, node, rev, axis, u, right: [-u[1], u[0]] };
  l.sides = [-1, 1].map(sign => { // 0: left, 1: right
    const d = (sign > 0) === !rev ? block.r : block.l, S = s => (rev ? L - s : s);
    const zone = s => { let z = d.z[0]; for (const q of d.z) if (q[0] <= S(s)) z = q; return z; };
    return { leg: l, sign, d, S, zone, curb: s => prof(d.c, S(s)), walk: s => (d.o ? prof(d.o, S(s)) : null) };
  });
  return l;
}

// What lies behind the curb at one point of a leg side, as distances from the curb face: planted out to f, paved to b.
function behind(side, s, zone, paved) {
  const c = side.curb(s), o = side.walk(s), kind = zone[1], least = MIN_WALK;
  let f = 0, b = o === null ? least : Math.max(o + HALF_WALK - c, least);
  if (kind === 'full') b = Math.max((zone[2] || 0) - c, b);
  else if (zone[2]) b = zone[2] - c;
  if (kind === 'strip' && !paved) f = Math.max(o - HALF_WALK - c, 0.6);
  if (kind === 'none') b = paved ? least : CURB.top;
  return { f, b };
}

function junction(legs, crossings, old, islands, radii) {
  const node = legs[0].node, J = { node, legs, islands };
  legs.sort((a, b) => Math.atan2(a.u[1], a.u[0]) - Math.atan2(b.u[1], b.u[0])); // clockwise on the map
  J.lines = legs.map((a, i) => corner(J, a, legs[(i + 1) % legs.length], old, radii));
  for (const l of legs) if (l.cap) J.lines.push(cap(l));
  J.crossings = crossings.map(w => crossing(J, w)).filter(Boolean);
  for (const c of J.lines) finish(J, c);
  // Road: cross strips along each leg, and one polygon in the middle.
  J.road = []; const middle = [];
  for (const l of legs) {
    const pair = [J.lines.find(c => c.sides[1]?.leg === l), J.lines.find(c => c.sides[0]?.leg === l && !c.capped)], from = Math.max(...pair.map((c, i) => c.sides[1 - i].from));
    const stops = [from, l.end, ...pair.flatMap((c, i) => c.sides[1 - i].stations.filter(s => s > from))], far = s => [0, 1].map(i => pair[i].sides[1 - i].at(s).p);
    for (let s = from + STEP; s < l.end; s += STEP) stops.push(s);
    stops.sort((x, y) => x - y);
    for (let i = 0; i + 1 < stops.length; i++) if (stops[i + 1] - stops[i] > 0.01) { const [a, b] = far(stops[i]), [d, c] = far(stops[i + 1]); J.road.push([a, b, c, d]); }
    l.mouth = far(from);
  }
  legs.forEach((l, i) => { // round the middle: across each leg, then along the corner to the next
    middle.push(...l.mouth);
    const c = J.lines[i], next = legs[(i + 1) % legs.length].mouth[0];
    const u0 = c.uAt(l.mouth[1]), u1 = c.uAt(next);
    for (const s of c.line) if (s.u > u0 + 0.01 && s.u < u1 - 0.01) middle.push(s.p);
  });
  J.middle = middle.filter((p, i, r) => len(sub(p, r[(i + 1) % r.length])) > 0.01);
  for (const f of THREE.ShapeUtils.triangulateShape(J.middle.map(p => new THREE.Vector2(...p)), [])) J.road.push(f.map(i => J.middle[i]));
  return J;
}

// The curb line of the block between leg A (on its right) and leg B (on its left).
function corner({ node }, A, B, old, radii) {
  const straight = dot(A.u, B.u) < -0.9; // the far side of a T-junction: no corner
  const sides = [A.sides[1], B.sides[0]].map((d, i) => {
    const l = d.leg, other = i ? A.sides[1] : B.sides[0], oldHalf = l.block.w / 2, e = l.axis(l.end);
    const n = s => { const { u } = l.axis(s); return d.sign > 0 ? [-u[1], u[0]] : [u[1], -u[0]]; };
    let oldBack = null;
    const curb = s => {
      let c = d.curb(s);
      if (straight && s < 8) c = mix((d.curb(0) + other.curb(0)) / 2, c, s / 8);
      if (l.outer) { const t = clamp((s - l.end + OUT.taper) / OUT.taper); c = mix(c, oldHalf, t * t * (3 - 2 * t)); }
      return c;
    };
    const at = s => ({ p: add(l.axis(s).p, n(s), curb(s)), n: n(s), s, side: i });
    const back = (s, zone, paved) => {
      const { f, b } = behind(d, s, zone, paved), c0 = d.curb(s), o = l.axis(s).p, m = n(s), c = curb(s); let bb = c0 + b;
      if (l.outer && s > l.end - OUT.taper) {
        oldBack ??= oldEdge(e.p, e.u, n(l.end), oldHalf, c0 + b + 4, old); const t = clamp((s - l.end + OUT.taper) / OUT.taper); bb = mix(bb, oldBack, t * t * (3 - 2 * t));
      }
      return { f: f ? add(o, m, Math.max(c0 + f, c + CURB.top + 0.1)) : null, b: add(o, m, Math.max(bb, c + CURB.top)) };
    };
    return { leg: l, d, n, at, back, from: 0, corner: 0, own: 0, stations: [], end: l.end };
  });
  const [a, b] = sides, c = { sides, ramps: [], straight };
  // At the Dining Commons the terrain already reaches the first riser (1.17 m). Ease the walk down
  // over the two 2 m tapers, keeping the curb up but leaving only the road lift under the stairs.
  let apron;
  for (const { d, leg } of sides) {
    const zones = d.d.z, i = zones.findIndex(z => z[1] === 'apron');
    if (i >= 0) apron = { u: leg.u, start: zones[i][0], end: zones[i + 1][0] };
  }
  c.base = p => { // the back of the paving, lowered at the outer ends
    if (apron) {
      const s = dot(sub(p, node), apron.u);
      const depth = Math.min(s - apron.start, apron.end - s);
      if (depth > 0) return mix(CURB.height, ROAD, clamp(depth / 2));
    }
    let t = 0;
    for (const { leg: l } of sides) if (l.outer) { const e = l.far ||= l.axis(l.end), k = dot(sub(p, e.p), e.u) + OUT.run; if (k > 0 && len(sub(p, e.p)) < 40) t = Math.max(t, clamp(k / OUT.run)); }
    return mix(CURB.height, OUT.lift, t);
  };
  let arc = [];
  if (!straight) {
    // near the corner each side is a straight line, at the curb and back offsets it has there
    const near = [a, b].map(q => { const s = 14, o = q.at(s).p, z = q.d.zone(s); return { u: q.leg.u, curb: dot(sub(o, node), q.n(0)), back: dot(sub(q.back(s, z, true).b, node), q.n(0)) }; });
    const cross = (ka, kb) => { const p = add(node, a.n(0), ka); return add(p, a.leg.u, meet(p, a.leg.u, add(node, b.n(0), kb), b.leg.u)); };
    const K = cross(near[0].curb, near[1].curb), M = cross(near[0].back, near[1].back), half = Math.acos(clamp(dot(a.leg.u, b.leg.u) / 2 + 0.5) * 2 - 1) / 2;
    const radius = radii.find(([x, z]) => len(sub(K, [x, z])) < 3)?.[2] ?? RADIUS;
    const tan = radius / Math.tan(half), O = add(K, unit(add(a.leg.u, b.leg.u, 1)), radius / Math.sin(half));
    for (const q of sides) { q.corner = dot(sub(K, node), q.leg.u); q.from = q.corner + tan; q.own = Math.max(q.from, dot(sub(M, node), q.leg.u)); }
    const ta = sub(a.at(a.from).p, O), a0 = Math.atan2(ta[1], ta[0]), tb = sub(b.at(b.from).p, O);
    let turn = Math.atan2(tb[1], tb[0]) - a0; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const steps = Math.ceil(Math.abs(turn) * radius / 0.8), r0 = len(ta), r1 = len(tb);
    for (let k = 1; k < steps; k++) { const t = a0 + turn * k / steps, n = [-Math.cos(t), -Math.sin(t)]; arc.push({ p: add(O, n, -mix(r0, r1, k / steps)), n }); }
    c.M = M;
  }
  const legLine = q => {
    const L = q.leg.block.L, stops = [q.from, q.own, q.leg.end, ...[...q.d.d.c, ...(q.d.d.o || []), ...q.d.d.z].map(v => (q.leg.rev ? L - v[0] : v[0]))];
    if (q.leg.outer) stops.push(q.leg.end - OUT.run, q.leg.end - OUT.taper, q.leg.end - OUT.taper * 0.75, q.leg.end - OUT.taper / 2, q.leg.end - OUT.taper / 4);
    if (straight) stops.push(4, 8);
    for (let i = 1; i + 1 < q.leg.block.pts.length; i++) { const v = q.leg.block.at[i], s = q.leg.rev ? L - v : v; stops.push(s - 3, s, s + 3); }
    const end = q.leg.cap ? q.leg.end - 3 : q.leg.end, use = [...new Set(stops.filter(s => s >= q.from && s <= end).concat(end).map(s => +s.toFixed(2)))].sort((x, y) => x - y), out = [];
    q.end = end;
    use.forEach((s, i) => { const n = i ? Math.ceil((s - use[i - 1]) / STEP) : 1; for (let k = 1; k <= n; k++) out.push(i ? mix(use[i - 1], s, k / n) : s); });
    q.stations = out.filter((s, i) => !i || s - out[i - 1] > 0.02);
    return q.stations.map(s => q.at(s));
  };
  const la = legLine(a), lb = legLine(b);
  if (straight) { lb.shift(); la[0].shared = true; } // both legs own the station at the node
  c.line = [...la.slice().reverse(), ...arc, ...lb];
  // Where the curb runs at a slant to the street (bays, extensions, tapers), depths along n stretch by k to stay square to it.
  const across = c.line.slice(1).map((q, i) => { const e = unit(sub(q.p, c.line[i].p)), n = [-e[1], e[0]]; return dot(n, q.n) < 0 ? [-n[0], -n[1]] : n; });
  c.line.forEach((q, i) => { q.k = 1 / Math.max(0.5, (dot(q.n, across[Math.max(0, i - 1)]) + dot(q.n, across[Math.min(across.length - 1, i)])) / 2); });
  c.curve = [la[0], lb[0]];
  return c;
}

// The closed end of a street: square, with small corners. A narrow walk behind it.
function cap(l) {
  const e = l.axis(l.end), left = [l.right[0] * -1, l.right[1] * -1], w = [l.sides[0].curb(l.end), l.sides[1].curb(l.end)], r = 3, line = [];
  const L = add(e.p, left, w[0]), R = add(e.p, l.right, w[1]), O = [add(add(R, l.u, -r), left, r), add(add(L, l.u, -r), l.right, r)];
  // from the left curb to the right one, so the block behind stays on the same hand as at a corner
  [[O[1], left, l.u], [O[0], l.u, l.right]].forEach(([o, u, v]) => { for (let k = 0; k <= 5; k++) { const t = k / 5 * Math.PI / 2, n = add([u[0] * Math.cos(t), u[1] * Math.cos(t)], v, Math.sin(t)); line.push({ p: add(o, n, r), n, k: 1, cap: true }); } });
  return { line, sides: [], ramps: [], capped: l, straight: true, base: () => CURB.height, curve: [line[0], line[line.length - 1]] };
}

// How far out the old drawing paves at the end of a leg: the outer edge of the last old foot way before `back`.
function oldEdge(p, u, n, from, back, old) {
  let edge = 0;
  for (const w of old) if (w.k === 'path') {
    for (let i = 0; i + 3 < w.p.length; i += 2) {
      const a = [w.p[i] - p[0], w.p[i + 1] - p[1]], b = [w.p[i + 2] - p[0], w.p[i + 3] - p[1]], sa = dot(a, u), sb = dot(b, u);
      if (sa * sb > 0 || sa === sb) continue;
      const t = mix(dot(a, n), dot(b, n), sa / (sa - sb));
      if (t > from && t < back) edge = Math.max(edge, t + Math.max(w.w, 3.2) / 2 + 0.675); // half width, border and blur of paths_geom.js
    }
  }
  return edge || from + MIN_WALK;
}

// A foot crossing of one leg. OSM ends both crossings of a corner on one shared point, which would lay them over each
// other; each end is moved out along the street until the crossing is clear of the other street's curb line. An end on a
// raised island stays where it is mapped, and a short crossing from an island to the curb is a link, not across the street.
function crossing(J, w) {
  const a = w.pts[0], b = w.pts[w.pts.length - 1], d = sub(b, a);
  if (Math.min(len(sub(a, J.node)), len(sub(b, J.node))) > 260) return null;
  const onIsland = [a, b].map(q => J.islands.some(r => r.paved && (inside([r], ...q) || r.some(p => len(sub(p, q)) < 1))));
  const striped = STRIPED.has(w.m || w.t?.['crossing:markings']);
  if (onIsland[0] !== onIsland[1] && len(d) < 8 && len(sub(a, J.node)) < 30) {
    const [p, q] = onIsland[0] ? [a, b] : [b, a], v = unit(sub(q, p));
    return { id: w.id, a: p, b: add(q, v, 1.5), link: true, width: w.g ? CROSS.width : w.w, moved: [0, 0], striped };
  }
  for (const l of J.legs) {
    const S = len(sub(mix2(a, b, 0.5), J.node));
    if (S > l.end + 20 || dot(sub(mix2(a, b, 0.5), J.node), l.u) < 2) continue;
    const e = l.axis(Math.min(S, l.end)), right = [-e.u[1], e.u[0]], t = -dot(sub(a, e.p), right) / dot(d, right);
    if (!(t > 0 && t < 1) || Math.abs(dot(unit(d), right)) < 0.75) continue;
    const s = dot(sub(add(a, d, t), J.node), l.u);
    if (s < 0 || s > l.end - 1) continue;
    const width = w.g ? CROSS.width : w.w, sides = [J.lines.find(c => c.sides[1]?.leg === l).sides[1], J.lines.find(c => c.sides[0]?.leg === l && !c.capped).sides[0]];
    if (len(d) < sides[0].d.curb(s) + sides[1].d.curb(s) - 5) continue; // too short to cross this street: a crossing of a driveway
    const ends = [a, b].map((q, i) => {
      if (onIsland[i]) return q;
      const o = sub(q, J.node), side = sides[dot(sub(q, e.p), right) > 0 ? 1 : 0];
      return add(q, l.u, side.corner ? Math.max(0, side.corner + CROSS.clear + width / 2 - dot(o, l.u)) : 0);
    });
    // run it past both curbs, so the ramps are found where the mapped line stops short
    const v = unit(sub(ends[1], ends[0])), t0 = dot(sub(ends[0], e.p), right), t1 = dot(sub(ends[1], e.p), right), sign = Math.sign(t1 - t0), k = Math.abs(dot(v, right));
    const need = [sides[sign > 0 ? 0 : 1], sides[sign > 0 ? 1 : 0]].map((q, i) => (onIsland[i] ? 0 : q.d.curb(s) + 0.6));
    const p = add(ends[0], v, -Math.max(0, need[0] - Math.abs(t0)) / k), q = add(ends[1], v, Math.max(0, need[1] - Math.abs(t1)) / k);
    return { id: w.id, a: p, b: q, leg: l, s, u: e.u, right, width, moved: [a, b].map((q0, i) => len(sub(q0, ends[i]))), mark: w.t?.['crossing:markings'], striped, lined: (w.m || w.t?.['crossing:markings']) === 'lines' };
  }
  return null;
}

// Ramps and planted strips of one curb line, then its segments with the ground behind each.
function finish(J, c) {
  c.line.forEach((s, i) => { s.u = i ? c.line[i - 1].u + len(sub(s.p, c.line[i - 1].p)) : 0; });
  c.uAt = p => { let best = 1e9, u = 0; for (let i = 0; i + 1 < c.line.length; i++) { const a = c.line[i], q = closest(...p, ...a.p, ...c.line[i + 1].p); if (q[2] < best) { best = q[2]; u = a.u + Math.hypot(q[0] - a.p[0], q[1] - a.p[1]); } } return u; };
  const hits = [], total = c.line[c.line.length - 1].u;
  for (const x of J.crossings) { // the stretch of curb inside the crossing's width
    let a = null, b = 0; const d = unit(sub(x.b, x.a)), n = [-d[1], d[0]], L = len(sub(x.b, x.a)), h = x.width / 2;
    for (let i = 0; i + 1 < c.line.length; i++) {
      const p = sub(c.line[i].p, x.a), q = sub(c.line[i + 1].p, x.a), vp = dot(p, n), vq = dot(q, n);
      if (Math.max(vp, vq) < -h || Math.min(vp, vq) > h || Math.max(dot(p, d), dot(q, d)) < 0 || Math.min(dot(p, d), dot(q, d)) > L) continue;
      const t = [(-h - vp) / (vq - vp), (h - vp) / (vq - vp)].map(v => (Number.isFinite(v) ? clamp(v) : 0)).sort((x0, x1) => x0 - x1);
      if (Math.abs(vq - vp) < 1e-6) { t[0] = 0; t[1] = 1; }
      a ??= mix(c.line[i].u, c.line[i + 1].u, t[0]); b = mix(c.line[i].u, c.line[i + 1].u, t[1]);
    }
    if (a !== null && b - a > 0.3) hits.push({ a, b, kinds: [`crossing ${x.id}`], x });
  }
  c.sides.forEach(q => { for (const [S, w] of q.d.d.d) { const s = q.d.S(S); if (s > q.end || s < q.from + 1) continue; const u = c.uAt(q.at(s).p); hits.push({ a: Math.max(0, u - w / 2), b: Math.min(total, u + w / 2), kinds: ['driveway'] }); } });
  hits.sort((p, q) => p.a - q.a);
  for (const h of hits) {
    const last = c.ramps[c.ramps.length - 1];
    if (last && h.a - last.b < RAMP.merge) { last.b = Math.max(last.b, h.b); last.kinds.push(...h.kinds); } else c.ramps.push({ a: h.a, b: h.b, kinds: h.kinds });
  }
  // Two crossings that share a ramp: it takes the whole curve, as at the library corner.
  const [u0, u1] = c.curve.map(s => s.u);
  if (!c.straight) for (const r of c.ramps) if (r.kinds.filter(k => k !== 'driveway').length > 1) { r.a = Math.min(r.a, u0); r.b = Math.max(r.b, u1); }
  // Paved to the curb round the corner and at every ramp; planted strips in between.
  const own = c.straight ? [] : [[c.uAt(c.sides[0].at(c.sides[0].own).p) - 1.5, c.uAt(c.sides[1].at(c.sides[1].own).p) + 1.5]];
  const paved = [...own, ...c.ramps.map(r => [r.a - RAMP.flare, r.b + RAMP.flare])];
  for (const u of [...c.ramps.flatMap(r => [r.a - RAMP.flare, r.a, r.b, r.b + RAMP.flare]), ...own.flat()]) {
    const i = c.line.findIndex(s => s.u > u + 0.02);
    if (i < 1 || u - c.line[i - 1].u < 0.02) continue;
    const p = c.line[i - 1], q = c.line[i], t = (u - p.u) / (q.u - p.u), s = { p: mix2(p.p, q.p, t), n: unit(mix2(p.n, q.n, t)), k: mix(p.k, q.k, t), u, cap: p.cap };
    const k = p.shared ? q.side : q.shared ? p.side : p.side === q.side ? p.side : undefined;
    if (k !== undefined) { s.side = k; s.s = mix(p.s, q.s, t); }
    c.line.splice(i, 0, s);
  }
  const V = CURB.top + RAMP.depth; c.segs = [];
  for (let i = 0; i + 1 < c.line.length; i++) {
    const p = c.line[i], q = c.line[i + 1], um = (p.u + q.u) / 2, isPaved = paved.some(([a, b]) => um > a && um < b), k = p.shared ? q.side : p.side ?? q.side, side = c.sides[k];
    const seg = { p, q, paved: isPaved };
    const onLeg = side && [p, q].every(s => s.side === k || s.shared) && (p.s + q.s) / 2 > side.own;
    if (p.cap) { seg.bp = add(p.p, p.n, MIN_WALK); seg.bq = add(q.p, q.n, MIN_WALK); }
    else if (onLeg) {
      const zone = side.d.zone((p.s + q.s) / 2), get = s => side.back(s.s, zone, isPaved);
      seg.apron = zone[1] === 'apron';
      const bp = get(p), bq = get(q); seg.bp = bp.b; seg.bq = bq.b; if (bp.f && bq.f) { seg.fp = bp.f; seg.fq = bq.f; }
      if (bp.b && len(sub(bp.b, p.p)) < CURB.top + 0.05) seg.bare = true;
    } else { seg.bp = add(p.p, p.n, V * p.k); seg.bq = add(q.p, q.n, V * q.k); seg.inner = true; }
    c.segs.push(seg);
  }
  if (!c.straight) { // the square behind the curve
    const inner = c.segs.filter(s => s.inner), ring = inner.length ? [inner[0].bp, ...inner.map(s => s.bq)] : [];
    const first = c.segs[c.segs.indexOf(inner[0]) - 1], last = c.segs[c.segs.indexOf(inner[inner.length - 1]) + 1];
    if (ring.length) c.piece = [...ring, last ? last.bp : ring[ring.length - 1], c.M, first ? first.bq : ring[0]].filter((p, i, r) => len(sub(p, r[(i + 1) % r.length])) > 0.01);
  }
}

const capsule = (a, b, r) => {
  const u = unit(sub(b, a)), n = [-u[1], u[0]], out = [];
  for (const [o, s] of [[b, 1], [a, -1]]) for (let k = 0; k <= 6; k++) { const t = k / 6 * Math.PI; out.push(add(add(o, n, s * r * Math.cos(t)), u, s * r * Math.sin(t))); }
  return out;
};

// Shared drawing helpers on top of the kit from paths_geom.js.
function tools({ chunkAt, drape, quad, heightAt, inBuilding }) {
  const at = (p, l) => [p[0], p[1], l], up = (p, l) => [p[0], heightAt(p[0], p[1]) + l, p[1]], mid = (p, q) => chunkAt((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  return {
    at, mid,
    open: g => g.some((p, i) => { const q = g[(i + 1) % g.length]; return !inBuilding(p[0], p[1]) || !inBuilding((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }) || !inBuilding(...[0, 1].map(h => g.reduce((s, p) => s + p[h], 0) / g.length)), // drop paving that lies wholly inside a building
    fill(ring, l, col, keep) {
      for (const f of THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(...p)), [])) { const [a, b, c] = f.map(i => at(ring[i], l)); drape(mid(a, b), a, b, c, c, col, TOL, keep); }
    },
    // an upright face from lift `l` down into the ground, cut every 3 m so it follows the slope
    face(p, q, lp, lq, low, n, col) {
      const k = Math.max(1, Math.ceil(len(sub(q, p)) / 3));
      for (let i = 0; i < k; i++) { const a = mix2(p, q, i / k), b = mix2(p, q, (i + 1) / k); quad(mid(a, b), up(a, low), up(b, low), up(b, mix(lp, lq, (i + 1) / k)), up(a, mix(lp, lq, i / k)), col, [n[0], 0, n[1]]); }
    },
  };
}

function drawJunction(J, kit) {
  const { drape, colour, inBuilding } = kit, { at, mid, open, fill, face } = tools(kit), V = CURB.top + RAMP.depth;
  const road = colour(palette.road), curbCol = colour(palette.curbTop), faceCol = colour(palette.curbFace), redCol = colour(palette.redCurb), walkCol = colour(palette.sidewalk), lawn = colour(palette.ground), jointCol = colour(palette.joint);
  for (const r of J.road) drape(mid(r[0], r[2]), at(r[0], ROAD), at(r[1], ROAD), at(r[2], ROAD), at(r[3] || r[2], ROAD), road, TOL);
  for (const c of J.lines) {
    const low = (s, v, p) => liftAt(c, s.u, v, c.base(p));
    for (const { p, q, bp, bq, fp, fq, bare, red, apron } of c.segs) {
      const ch = mid(p.p, q.p), row = (s, v) => { const x = add(s.p, s.n, v * s.k); return at(x, low(s, v, x)); };
      face(p.p, q.p, low(p, 0, p.p), low(q, 0, q.p), -0.05, [-p.n[0], -p.n[1]], red ? redCol : faceCol);
      drape(ch, row(p, 0), row(q, 0), row(q, CURB.top), row(p, CURB.top), red ? redCol : curbCol, TOL);
      if (bare) { face(add(p.p, p.n, CURB.top * p.k), add(q.p, q.n, CURB.top * q.k), low(p, 0, p.p), low(q, 0, q.p), -0.05, p.n, curbCol); continue; }
      const vp = Math.min(V, len(sub(bp, p.p)) / p.k), vq = Math.min(V, len(sub(bq, q.p)) / q.k), Bp = at(bp, c.base(bp)), Bq = at(bq, c.base(bq));
      if (fp) {
        drape(ch, row(p, CURB.top), row(q, CURB.top), at(fq, c.base(fq)), at(fp, c.base(fp)), lawn, TOL);
        drape(ch, at(fp, c.base(fp)), at(fq, c.base(fq)), Bq, Bp, walkCol, TOL, open);
      } else {
        const sloped = apron || c.ramps.some(r => p.u < r.b + RAMP.flare && q.u > r.a - RAMP.flare), full = Math.min(vp, vq) >= V - 0.01, at2 = (s, b, v) => (full ? row(s, V) : at(b, low(s, v, b)));
        drape(ch, row(p, CURB.top), row(q, CURB.top), row(q, CURB.top + JOINT), row(p, CURB.top + JOINT), jointCol, TOL);
        if (sloped) { drape(ch, row(p, CURB.top + JOINT), row(q, CURB.top + JOINT), at2(q, bq, vq), at2(p, bp, vp), walkCol, TOL, open); if (full) drape(ch, row(p, V), row(q, V), Bq, Bp, walkCol, TOL, open); }
        else drape(ch, row(p, CURB.top + JOINT), row(q, CURB.top + JOINT), Bq, Bp, walkCol, TOL, open);
      }
      if (open([bp, bq])) face(bp, bq, Bp[2], Bq[2], -0.1, p.n, walkCol);
    }
    // upright edges where the depth of the paving jumps, and at the outer ends
    c.segs.forEach((s, i) => {
      const t = c.segs[i + 1];
      if (t && !s.inner && !t.inner && len(sub(s.bq, t.bp)) > 0.05) { const n = unit(sub(t.q.p, s.p.p)), long = len(sub(s.bq, s.q.p)) > len(sub(t.bp, t.p.p)) ? 1 : -1; if (!inBuilding(...s.bq)) face(s.bq, t.bp, CURB.height, CURB.height, -0.1, [n[0] * long, n[1] * long], walkCol); }
    });
    [[c.segs[0], 'p', 'bp', 0], [c.segs[c.segs.length - 1], 'q', 'bq', 1]].forEach(([s, p, b, i]) => { const l = c.sides[i]?.leg; if (l?.outer) face(add(s[p].p, s[p].n, CURB.top), s[b], OUT.lift, OUT.lift, -0.1, l.axis(l.end).u, walkCol); });
    if (c.piece) {
      fill(c.piece, CURB.height, walkCol, open);
      const i = c.piece.indexOf(c.M), r = c.piece;
      if (i > 0) for (const [a, b] of [[r[i - 1], r[i]], [r[i], r[(i + 1) % r.length]]]) if (len(sub(a, b)) > 0.05 && open([a, b])) { const d = unit(sub(b, a)); face(a, b, CURB.height, CURB.height, -0.1, [-d[1], d[0]], walkCol); face(a, b, CURB.height, CURB.height, -0.1, [d[1], -d[0]], walkCol); }
    }
  }
  const white = colour(palette.crosswalk);
  for (const x of J.crossings) if (x.striped || x.lined) for (const [a, b, c, d] of bars(J, x)) drape(mid(a, c), at(a, BAR), at(b, BAR), at(c, BAR), at(d, BAR), white, TOL);
}

function drawIsland(ring, kit) {
  const { colour } = kit, { fill, face } = tools(kit), m = ring.reduce((s, p) => add(s, p, 1 / ring.length), [0, 0]), inner = ring.map(p => add(p, unit(sub(m, p)), CURB.top));
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], n = unit(sub(mix2(p, q, 0.5), m));
    if (len(sub(p, q)) < 0.01) return;
    face(p, q, CURB.height, CURB.height, -0.05, n, colour(palette.curbFace)); fill([p, q, inner[(i + 1) % ring.length], inner[i]], CURB.height, colour(palette.curbTop));
  });
  fill(inner, CURB.height, colour(ring.paved ? palette.sidewalk : palette.ground));
}

// White bars of a crosswalk: [[a, b, c, d], ...]. Where two crosswalks of a corner touch, the second one leaves its bar out.
export function bars(J, x) {
  const touch = (p, q) => p.some(c => inside([q], ...c)) || q.some(c => inside([p], ...c));
  return x.bars ||= barsOf(J, x).filter(b => !J.crossings.slice(0, J.crossings.indexOf(x)).some(y => (y.striped || y.lined) && bars(J, y).some(q => touch(b, q))));
}

// Each bar runs along the street and is cut off short of the curb.
function barsOf(J, x) {
  if (x.link) { // from an island to the curb: bars square to the walk, only where the road is clear
    const v = unit(sub(x.b, x.a)), n = [-v[1], v[0]], h = x.width / 2, out = [], edges = J.lines.flatMap(c => c.line.slice(1).map((s, i) => [...c.line[i].p, ...s.p]));
    const ok = p => J.road.some(q => inside([q], ...p)) && !J.islands.some(q => inside([q], ...p)) && edges.every(s => closest(...p, ...s)[2] > CROSS.inset ** 2);
    for (let t = 0; t + CROSS.bar < len(sub(x.b, x.a)); t += CROSS.pitch) {
      const bar = [[t, -h], [t, h], [t + CROSS.bar, h], [t + CROSS.bar, -h]].map(([k, m]) => add(add(x.a, v, k), n, m));
      if (bar.every(ok) && ok(mix2(bar[0], bar[2], 0.5))) out.push(bar);
    }
    return out;
  }
  const { u, right: r } = x, d = sub(x.b, x.a), out = [], o = x.leg.axis(x.s).p, sides = x.leg.sides.map(q => q.curb(x.s));
  const t0 = dot(sub(x.a, o), r), t1 = dot(sub(x.b, o), r), lo = Math.min(t0, t1), hi = Math.max(t0, t1), reach = len(d) / 2 + 4, m = mix2(x.a, x.b, 0.5);
  const near = J.lines.flatMap(c => c.line.slice(1).map((s, i) => [...c.line[i].p, ...s.p])).filter(s => closest(...m, ...s)[2] < reach * reach);
  const clear = p => (J.onRoad ||= J.road.map(q => insideOf([q]))).some(on => on(...p)) && near.every(s => closest(...p, ...s)[2] > CROSS.inset ** 2);
  const mid = (sides[1] - sides[0]) / 2; // spaced from the middle of the road, so both ends match
  // Bars stop 1 m past the straight curb line: on the curve the two crosswalks of a corner would touch.
  const past = x.lined ? -0.3 : CROSS.past, from = Math.max(lo, -sides[0] - past), to = Math.min(hi, sides[1] + past);
  if (x.lined) return [-1, 1].map(w => { // two lines along the crossing instead of bars
    const v = unit(d), n = [-v[1], v[0]], line = [from - t0, to - t0].map((t, i) => { let p = add(x.a, d, t / (t1 - t0)); const q = add(p, n, w * x.width / 2); for (let k = 0; k < 40 && !clear(add(q, n, w * 0.15)); k++) { p = add(p, v, (i ? -0.2 : 0.2) * Math.sign(t1 - t0)); q[0] = p[0] + n[0] * w * x.width / 2; q[1] = p[1] + n[1] * w * x.width / 2; } return q; });
    return [add(line[0], n, -0.15), add(line[1], n, -0.15), add(line[1], n, 0.15), add(line[0], n, 0.15)];
  });
  for (let k = Math.ceil((from - mid) / CROSS.pitch); mid + k * CROSS.pitch < to; k++) {
    const t = mid + k * CROSS.pitch, c = add(x.a, d, (t - t0) / (t1 - t0)), side = [-CROSS.bar / 2, CROSS.bar / 2].map(w => add(c, r, w)), h = x.width / 2;
    const edge = t > sides[1] - 6 || t < -sides[0] + 6; // only bars near a curb can be cut by it
    let a = edge ? null : -h, b = edge ? null : h;
    if (edge) for (let s = -h; s <= h + 1e-6; s += 0.25) if (side.every(p => clear(add(p, u, s)))) { a ??= s; b = s; }
    if (J.islands.some(q => [-h, 0, h].some(m => side.some(p => inside([q], ...add(p, u, m)))))) continue;
    if (a !== null && b - a > x.width * 0.6) out.push([add(side[0], u, a), add(side[0], u, b), add(side[1], u, b), add(side[1], u, a)]);
  }
  return out;
}

// Slab joints: thin lines every 2.4 m across and along the paving. Built when the camera first comes near a cell.
function jointCells(junctions, lift, { drape, inBuilding, colour }) {
  const col = colour(palette.joint), near = nearCells('street-joints', solidMaterial()), home = near.add;
  const line = (ch, a, b) => { // one joint from a to b, broken where a building stands
    const L = len(sub(b, a)); if (L < 0.3) return;
    const n = Math.ceil(L / 3), d = unit(sub(b, a)), w = [-d[1] * JOINT / 2, d[0] * JOINT / 2];
    for (let i = 0; i < n; i++) {
      const p = mix2(a, b, i / n), q = mix2(a, b, (i + 1) / n), h = [p, q].map(v => lift(...mix2(v, mix2(a, b, 0.5), 0.004)));
      if (inBuilding(...p) || inBuilding(...q) || h.some(v => v < 0.03)) continue;
      drape(ch, [p[0] - w[0], p[1] - w[1], h[0] + 0.014], [q[0] - w[0], q[1] - w[1], h[1] + 0.014], [q[0] + w[0], q[1] + w[1], h[1] + 0.014], [p[0] + w[0], p[1] + w[1], h[0] + 0.014], col, TOL);
    }
  };
  for (const J of junctions) for (const c of J.lines) {
    for (const s of c.segs) if (!s.inner && !s.bare) home(mix2(s.p.p, s.bp, 0.5), ch => {
      const V = CURB.top + 0.05, a0 = s.fp || add(s.p.p, s.p.n, V * s.p.k), a1 = s.fq || add(s.q.p, s.q.n, V * s.q.k);
      for (let u = Math.ceil(s.p.u / SLAB) * SLAB; u < s.q.u; u += SLAB) { const t = (u - s.p.u) / (s.q.u - s.p.u); line(ch, mix2(a0, a1, t), mix2(s.bp, s.bq, t)); }
      const depth = Math.max(len(sub(s.bp, a0)), len(sub(s.bq, a1)));
      for (let v = SLAB; v < depth - 0.6; v += SLAB) line(ch, mix2(a0, s.bp, clamp(v / len(sub(s.bp, a0)))), mix2(a1, s.bq, clamp(v / len(sub(s.bq, a1)))));
    });
    if (c.piece) home(c.M, ch => {
      const u = c.sides[0].leg.u, n = [-u[1], u[0]], o = c.sides[0].at(c.sides[0].from).p, e = [u, n].map(d => c.piece.map(p => dot(sub(p, o), d))), span = e.map(v => [Math.min(...v), Math.max(...v)]);
      for (const [d, f, S, T] of [[u, n, span[0], span[1]], [n, u, span[1], span[0]]]) for (let k = Math.ceil(T[0] / SLAB); k * SLAB < T[1]; k++) {
        const o1 = add(o, f, k * SLAB), cuts = [];
        c.piece.forEach((p, i) => { const q = c.piece[(i + 1) % c.piece.length], a = dot(sub(p, o1), f), b = dot(sub(q, o1), f); if ((a > 0) !== (b > 0)) cuts.push(dot(sub(mix2(p, q, a / (a - b)), o1), d)); });
        cuts.sort((x, y) => x - y);
        for (let i = 0; i + 1 < cuts.length; i += 2) line(ch, add(o1, d, Math.max(S[0], cuts[i])), add(o1, d, Math.min(S[1], cuts[i + 1])));
      }
    });
  }
  return near;
}

// Small things on the ground that one sees only from near. add(p, job) puts a job into the cell of point p; job(ch) writes flat
// triangles into ch.P and ch.C when the camera first comes near.
export function nearCells(name, material, { cell: size, range } = JOINTS) {
  const group = new THREE.Group(), cells = new Map();
  group.name = name;
  const add = (p, job) => { const k = `${Math.floor(p[0] / size)},${Math.floor(p[1] / size)}`; if (!cells.has(k)) cells.set(k, { jobs: [], mesh: null, x: (Math.floor(p[0] / size) + 0.5) * size, z: (Math.floor(p[1] / size) + 0.5) * size }); cells.get(k).jobs.push(job); };
  const build = c => {
    const ch = { P: [], C: [] }; c.jobs.forEach(j => j(ch)); c.jobs = null;
    if (!ch.P.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ch.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(ch.C, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(ch.P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.computeBoundingSphere();
    group.add(c.mesh = new THREE.Mesh(g, material));
    c.mesh.renderOrder = -1; // first, so that the floor under it is not shaded twice
  };
  const update = cam => {
    let built = 0;
    for (const c of cells.values()) {
      const near = Math.abs(cam.x - c.x) < range && Math.abs(cam.z - c.z) < range && cam.y < 60;
      if (near && c.jobs && built < 2) { build(c); built++; } // two cells a frame, so walking never stutters
      if (c.mesh) c.mesh.visible = near;
    }
  };
  return { group, add, update };
}
