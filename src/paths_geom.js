// paths_geom.js: crisp walks, roads and curbs as real geometry over the painted ground.
//
// The ground canvas holds about 2 px per metre on desktop and less than 1 on phones, so a walk edge painted there is a
// soft blur. Here every OSM road, foot path and step run on the main campus becomes a thin strip that follows
// heightAt a few centimetres above the lawn:
// - foot paths: a light core and darker borders, as painted. The core sits higher than the borders, so where two paths
//   overlap the core always wins and two colours never fight for the same depth;
// - roads: asphalt, plus 15 cm concrete curbs on streets 7 m or wider, left out where another road or a foot path
//   meets the curb (driveways, crossings);
// - OSM paving areas and the hard plazas painted by ground.js: a band in their own colour along every edge that meets
//   lawn;
// - ordinary buildings of 300 m2 or more (not landmarks, which have their own plinths): a 0.9 m concrete apron where
//   the wall meets lawn, so walls stand on a crisp edge instead of a blurred texel.
// Strips stop exactly at building footprints, at hard plazas (their own paint stays) and under raised landmark floors.
// Where street_edges.js has the real street edges (`streets`), it draws them here in place of these strips.
// Everything is merged into 200 m chunks on one shared solidMaterial and drawn only near the camera; further out the
// painted canvas looks the same.
import * as THREE from 'three';
import { palette, solidMaterial } from './look.js';
import { toPts, inside, closest, area, Grid } from './geom.js';

const BOX = [-560, -440, 560, 560];  // main campus and the streets around it (local metres: x0, z0, x1, z1)
const CHUNK = 200, STEP = 2.5;        // chunk size and the longest strip step along a path (m)
const PATH_MIN = 3.2;                 // the same minimum foot way width ground.js paints
const EDGE = 0.425;                   // ground.js paints a darker border this wide on each side of a foot way
const BLUR = 0.25;                    // reach past a painted edge, to cover its blurred half texel on desktop
const LIFT = { road: 0.02, edge: 0.04, core: 0.065, steps: 0.07, band: 0.045 }; // above heightAt (m)
const CURB = { minWidth: 7, top: 0.25, height: 0.15, probe: 0.6 };
const BAND = { inside: 0.5, outside: 0.3, probe: 0.9, minArea: 40 };
const APRON = { width: 0.9, lift: 0.05, probe: 0.4, minArea: 300 };

export function buildPathGeometry({ data, field, heightAt, buildings, ground, floorAt, skipIds = new Set(), range = 360, streets = null, markings = null }) {
  const [bx0, bz0, bx1, bz1] = BOX;
  const inBox = (x, z) => x > bx0 && x < bx1 && z > bz0 && z < bz1;
  const inBuilding = (x, z) => buildings.grid.at(x, z).some(b => inside(b.rings, x, z));
  const raised = (x, z) => !!floorAt && floorAt(x, z) > heightAt(x, z) + 0.02;

  // Hard plazas from ground.js, in paint order: the last polygon that contains a point decides (a lawn patch painted
  // over a plaza opens it again).
  const plazas = ground.plazas || [], plazaGrid = new Grid(32);
  plazas.forEach((p, i) => {
    const xs = p.ring.map(q => q[0]), zs = p.ring.map(q => q[1]);
    plazaGrid.add(i, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
  });
  const hardPlaza = (x, z) => {
    let last = -1;
    for (const i of plazaGrid.at(x, z)) if (i > last && inside([plazas[i].ring], x, z)) last = i;
    return last >= 0 && plazas[last].hard;
  };
  const skip = (x, z) => !inBox(x, z) || inBuilding(x, z) || hardPlaza(x, z) || raised(x, z) || !!streets?.covers(x, z);

  // Every road and path segment near the box, to find where a curb meets another way.
  const segs = [], segGrid = new Grid(16);
  data.paths.forEach((p, id) => {
    const pts = toPts(p.p), half = (p.k === 'path' ? Math.max(p.w, PATH_MIN) : p.w) / 2;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      if (Math.max(ax, bx) < bx0 - 20 || Math.min(ax, bx) > bx1 + 20 || Math.max(az, bz) < bz0 - 20 || Math.min(az, bz) > bz1 + 20) continue;
      segGrid.add(segs.length, Math.min(ax, bx) - half, Math.min(az, bz) - half, Math.max(ax, bx) + half, Math.max(az, bz) + half);
      segs.push({ ax, az, bx, bz, half, id });
    }
  });
  const onOtherWay = (x, z, id) => segGrid.at(x, z).some(i => {
    const s = segs[i];
    return s.id !== id && closest(x, z, s.ax, s.az, s.bx, s.bz)[2] < (s.half + 0.15) ** 2;
  });

  // Geometry goes into 200 m chunks; each triangle is wound to face `hint`.
  const chunks = new Map(), rgb = {};
  const colour = hex => (rgb[hex] ||= new THREE.Color(hex).toArray());
  const chunkAt = (x, z) => {
    const k = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
    if (!chunks.has(k)) chunks.set(k, { P: [], C: [] });
    return chunks.get(k);
  };
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const tri = (ch, a, b, c, col, hint) => {
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const n = e1.cross(e2);
    if (n.x * hint[0] + n.y * hint[1] + n.z * hint[2] < 0) [b, c] = [c, b];
    ch.P.push(...a, ...b, ...c); ch.C.push(...col, ...col, ...col);
  };
  const quad = (ch, a, b, c, d, col, hint) => { tri(ch, a, b, c, col, hint); tri(ch, a, c, d, col, hint); };
  const UP = [0, 1, 0];
  // A quad draped over the ground, corners given as [x, z, lift]. Two triangles where the ground under them is flat
  // enough; otherwise the quad is cut along the edges of the terrain's own triangles (rows, columns and diagonals of the
  // small cells), so every piece lies on one of them and the strip follows the ground exactly.
  const n = field.core ? field.core.n : 1, sx = field.cx / n, sz = field.cz / n;
  const lines = [([x]) => (x - field.x0) / sx, ([, z]) => (z - field.z0) / sz, ([x, z]) => (x - field.x0) / sx + (z - field.z0) / sz];
  const cut = (polys, f) => { // split convex polygons where f crosses a whole number
    const out = [];
    for (let poly of polys) {
      const v = poly.map(f), last = Math.ceil(Math.max(...v) - 1e-6) - 1;
      for (let k = Math.floor(Math.min(...v) + 1e-6) + 1; k <= last; k++) {
        const low = [], high = [];
        poly.forEach((p, i) => {
          const q = poly[(i + 1) % poly.length], a = f(p) - k, b = f(q) - k;
          if (a <= 1e-9) low.push(p);
          if (a >= -1e-9) high.push(p);
          if (a * b < 0 && Math.abs(a) > 1e-9 && Math.abs(b) > 1e-9) { const t = a / (a - b), m = p.map((c, h) => c + (q[h] - c) * t); low.push(m); high.push(m); }
        });
        if (low.length > 2) out.push(low);
        poly = high;
      }
      if (poly.length > 2) out.push(poly);
    }
    return out;
  };
  // `tol`: how far the drawn piece may be off the ground's shape. `keep`: drops pieces it refuses.
  const drape = (ch, a, b, c, d, col, tol = 0.018, keep = null) => {
    const y = p => heightAt(p[0], p[1]), up = p => [p[0], y(p) + p[2], p[1]];
    const whole = [[a, b, c], [a, c, d]], parts = [];
    let off = 0;
    for (const t of whole) {
      const [p, q, r] = t, yp = y(p), yq = y(q), yr = y(r), det = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
      if (Math.abs(det) < 1e-6) continue;
      const pieces = lines.reduce(cut, [t]);
      for (const g of pieces) for (const m of g) {
        const u = ((m[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (m[1] - p[1])) / det, v = ((q[0] - p[0]) * (m[1] - p[1]) - (m[0] - p[0]) * (q[1] - p[1])) / det;
        off = Math.max(off, Math.abs(y(m) - yp - (yq - yp) * u - (yr - yp) * v));
      }
      parts.push(...pieces);
    }
    for (const g of off > tol ? parts : whole) if (!keep || keep(g)) for (let i = 1; i + 1 < g.length; i++) {
      tri(ch, up(g[0]), up(g[i]), up(g[i + 1]), col, UP);
      triangles++;
    }
  };
  let triangles = 0, curbMetres = 0, stripMetres = 0, bandMetres = 0;

  // Resample a polyline every <= STEP m with a left normal and a miter scale per point, then cut it into runs that
  // avoid `skip`, finding each cut by bisection so strips end on the real edge.
  function runs(pts, avoid) {
    const S = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, n = Math.ceil(L / STEP);
      for (let k = S.length && k0(S, ax, az) ? 1 : 0; k <= n; k++) S.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n, nx, nz, m: 1, v: k === 0 || k === n });
    }
    // miter at original vertices: average the two segment normals
    for (let i = 1; i + 1 < S.length; i++) {
      const p = S[i];
      if (!p.v) continue;
      const a = S[i - 1], b = S[i + 1];
      let mx = a.nx + b.nx, mz = a.nz + b.nz; const ml = Math.hypot(mx, mz);
      if (ml < 1e-3) continue;
      mx /= ml; mz /= ml;
      p.m = 1 / Math.max(0.5, mx * b.nx + mz * b.nz); p.nx = mx; p.nz = mz;
    }
    const out = []; let cur = null, prev = null, prevOut = true;
    for (const p of S) {
      const off = avoid(p.x, p.z);
      if (prev && off !== prevOut) { // bisect the edge between prev and p
        let lo = prev, hi = p;
        for (let k = 0; k < 7; k++) {
          const mid = { x: (lo.x + hi.x) / 2, z: (lo.z + hi.z) / 2, nx: p.nx, nz: p.nz, m: 1 };
          if (avoid(mid.x, mid.z) === prevOut) lo = mid; else hi = mid;
        }
        const edge = prevOut ? hi : lo;
        if (prevOut) { cur = [edge]; out.push(cur); } else { cur.push(edge); cur = null; }
      }
      if (!off) { if (!cur) { cur = []; out.push(cur); } cur.push(p); }
      prev = p; prevOut = off;
    }
    return out.filter(r => r.length > 1);
  }
  function k0(S, x, z) { const q = S[S.length - 1]; return Math.abs(q.x - x) < 1e-6 && Math.abs(q.z - z) < 1e-6; }

  // (Borders run 5 cm under the raised core, so no ground shows in the step between them.)
  // A strip across a run: bands = [[a, b, liftA, liftB, hex], ...] in metres left (+) of the centre line.
  function strip(run, bands) {
    for (let i = 0; i + 1 < run.length; i++) {
      const p = run[i], q = run[i + 1], ch = chunkAt((p.x + q.x) / 2, (p.z + q.z) / 2);
      const at = (s, o, lift) => { const x = s.x + s.nx * s.m * o, z = s.z + s.nz * s.m * o; return [x, z, lift]; };
      for (const [a, b, la, lb, hex] of bands) drape(ch, at(p, a, la), at(q, a, la), at(q, b, lb), at(p, b, lb), colour(hex));
      stripMetres += Math.hypot(q.x - p.x, q.z - p.z);
    }
  }

  // Curbs on one side of a road run (side +1 = left). A curb is left out at points where the ground just beyond it
  // belongs to another way (a driveway, a crossing road, a foot path meeting the street) or to a building.
  function curbs(run, w, id) {
    for (const side of [1, -1]) {
      const ok = run.map(p => {
        const o = side * (w / 2 + CURB.probe) * p.m, x = p.x + p.nx * o, z = p.z + p.nz * o;
        return !onOtherWay(x, z, id) && !inBuilding(x, z);
      });
      for (let i = 0; i + 1 < run.length; i++) {
        if (!ok[i] || !ok[i + 1]) continue;
        const p = run[i], q = run[i + 1], ch = chunkAt((p.x + q.x) / 2, (p.z + q.z) / 2);
        const pt = (s, o, dy) => { const x = s.x + s.nx * s.m * o, z = s.z + s.nz * s.m * o; return [x, heightAt(x, z) + dy, z]; };
        const a = side * w / 2, b = side * (w / 2 + CURB.top), top = CURB.height;
        const inward = [-side * (p.nx + q.nx) / 2, 0, -side * (p.nz + q.nz) / 2], outward = [-inward[0], 0, -inward[2]];
        const lip = colour(palette.curb);
        quad(ch, pt(p, a, LIFT.road - 0.02), pt(q, a, LIFT.road - 0.02), pt(q, a, top), pt(p, a, top), lip, inward); // face toward the street
        quad(ch, pt(p, a, top), pt(q, a, top), pt(q, b, top), pt(p, b, top), lip, UP);                             // top
        quad(ch, pt(p, b, top), pt(q, b, top), pt(q, b, -0.05), pt(p, b, -0.05), lip, outward);                    // back, tucked into the lawn
        triangles += 6; curbMetres += Math.hypot(q.x - p.x, q.z - p.z);
      }
    }
  }

  data.paths.forEach((p, id) => {
    const pts = toPts(p.p);
    if (pts.length < 2 || !pts.some(([x, z]) => inBox(x, z))) return;
    for (const run of runs(pts, skip)) {
      if (p.k === 'road') {
        const curbed = p.w >= CURB.minWidth, r = p.w / 2 + (curbed ? 0 : BLUR);
        strip(run, [[-r, r, LIFT.road, LIFT.road, palette.road]]);
        if (curbed) curbs(run, p.w, id);
      } else if (p.k === 'steps') {
        const r = p.w / 2 + BLUR;
        strip(run, [[-r, r, LIFT.steps, LIFT.steps, palette.steps]]);
      } else {
        const c = Math.max(p.w, PATH_MIN) / 2, o = c + EDGE + BLUR;
        strip(run, [
          [-o, -c + 0.05, LIFT.edge, LIFT.edge, palette.pathEdge],
          [-c, c, LIFT.core, LIFT.core, palette.path],
          [c - 0.05, o, LIFT.edge, LIFT.edge, palette.pathEdge],
        ]);
      }
    }
  });

  // Split the thin joints at every terrain triangle so they never dip into the paving.
  for (const { ring, color } of ground.inlays || []) {
    const [a, b, c, d] = ring.map(([x, z]) => [x, z, 0.015]);
    drape(chunkAt(a[0], a[1]), a, b, c, d, colour(color), 0);
  }

  // Plaza borders: a band in the plaza's own colour across each edge that meets open ground, so the plaza ends on a
  // crisp line instead of a blurred texel. Edges against other paving, a path or a building get no band. OSM paving
  // areas come first and sit 5 mm lower, as on the canvas, where ground.js paints them before the plazas.
  const edged = [
    ...data.areas.filter(a => a.k === 'paving').map(a => ({ ring: toPts(a.rings[0]), color: a.lot ? palette.road : palette.paving, hard: true, lift: LIFT.band - 0.005 })),
    ...plazas,
  ];
  for (const pl of edged) {
    if (!pl.hard || Math.abs(area(pl.ring)) < BAND.minArea || !pl.ring.some(([x, z]) => inBox(x, z))) continue;
    const r = pl.ring, lift = pl.lift ?? LIFT.band;
    for (let i = 0; i < r.length; i++) {
      const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.5) continue;
      let nx = (bz - az) / L, nz = -(bx - ax) / L; // pick the normal that points out of the plaza
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (inside([r], mx + nx * 0.2, mz + nz * 0.2)) { nx = -nx; nz = -nz; }
      const n = Math.ceil(L / STEP), S = [];
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, px = x + nx * BAND.probe, pz = z + nz * BAND.probe;
        S.push({ x, z, ok: inBox(x, z) && !streets?.covers(x, z) && !inBuilding(x, z) && !raised(x, z) && !ground.blocked(px, pz) && !inBuilding(px, pz) });
      }
      for (let k = 0; k < n; k++) {
        const p = S[k], q = S[k + 1];
        if (!p.ok || !q.ok) continue;
        const ch = chunkAt((p.x + q.x) / 2, (p.z + q.z) / 2);
        const at = (s, o) => { const x = s.x + nx * o, z = s.z + nz * o; return [x, z, lift]; };
        drape(ch, at(p, -BAND.inside), at(q, -BAND.inside), at(q, BAND.outside), at(p, BAND.outside), colour(pl.color));
        bandMetres += Math.hypot(q.x - p.x, q.z - p.z);
      }
    }
  }

  // Building aprons. Each edge runs on past both corners by the apron width, so convex corners are filled; where that
  // reaches into the building it is hidden by the walls, and over a neighbour or open hardscape it is left out.
  let apronMetres = 0;
  for (const rec of buildings.records) {
    const r = rec.rings[0];
    if (skipIds.has(rec.id) || Math.abs(area(r)) < APRON.minArea || !r.some(([x, z]) => inBox(x, z))) continue;
    for (let i = 0; i < r.length; i++) {
      const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.5) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      let nx = dz, nz = -dx;
      if (inside(rec.rings, (ax + bx) / 2 + nx * 0.2, (az + bz) / 2 + nz * 0.2)) { nx = -nx; nz = -nz; }
      const len = L + 2 * APRON.width, n = Math.ceil(len / STEP), S = [];
      for (let k = 0; k <= n; k++) {
        const t = -APRON.width + len * k / n, x = ax + dx * t, z = az + dz * t;
        const mx = x + nx * APRON.width / 2, mz = z + nz * APRON.width / 2, px = x + nx * (APRON.width + APRON.probe), pz = z + nz * (APRON.width + APRON.probe);
        S.push({ x, z, ok: inBox(x, z) && !streets?.covers(mx, mz) && !raised(mx, mz) && !inBuilding(mx, mz) && !ground.blocked(mx, mz) && !ground.blocked(px, pz) && !inBuilding(px, pz) });
      }
      for (let k = 0; k < n; k++) {
        const p = S[k], q = S[k + 1];
        if (!p.ok || !q.ok) continue;
        const ch = chunkAt((p.x + q.x) / 2, (p.z + q.z) / 2);
        const at = (s, o) => { const x = s.x + nx * o, z = s.z + nz * o; return [x, z, APRON.lift]; };
        drape(ch, at(p, -0.05), at(q, -0.05), at(q, APRON.width), at(p, APRON.width), colour(palette.paving));
        apronMetres += Math.hypot(q.x - p.x, q.z - p.z);
      }
    }
  }

  streets?.draw({ chunkAt, drape, quad, colour, heightAt, inBuilding });
  markings?.draw({ chunkAt, drape, colour });

  const material = solidMaterial(), group = new THREE.Group(), meshes = [];
  group.name = 'paths-geom';
  for (const [key, { P, C }] of chunks) {
    chunks.delete(key); // the street joints keep this scope alive, but nobody needs the raw lists again
    if (!P.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeVertexNormals(); // non-indexed: one flat normal per triangle
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    group.add(mesh); meshes.push(mesh);
  }
  const stats = { chunks: meshes.length, triangles, stripKm: +(stripMetres / 1000).toFixed(1), curbKm: +(curbMetres / 1000).toFixed(1), bandKm: +(bandMetres / 1000).toFixed(2), apronKm: +(apronMetres / 1000).toFixed(1) };
  group.userData.stats = stats;
  const update = cam => {
    for (const m of meshes) m.visible = m.geometry.boundingSphere.center.distanceTo(cam) - m.geometry.boundingSphere.radius < range;
  };
  return { group, update, stats };
}
