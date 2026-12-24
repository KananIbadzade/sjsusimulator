// landmarks/boccardo_business_center.js: Boccardo Business Center (BBC, OSM w25774691), the four-storey L-shaped
// business classroom block that joins Business Tower (BT) on its north side. Not the Boccardo Gate landmark.
//
// Built on the baked 7-point OSM footprint and h only; proportions come from two local references
// (data-images/main-campus/BBC/):
// - ground-plaza.jpg (Wikimedia Commons, "Boccardo business complex", Stuart ching, CC BY-SA 3.0), taken from the
//   north plaza looking south-east: the bar's north face is three storeys of glass behind tall pale fins under a pale
//   concrete cap; the west end is a brick wall with one tall narrow framed window strip; the ground floor is recessed
//   (teal panels, cream square columns) under a red-brown band; a pale-capped ramp with a salmon side leaves the west
//   end wall.
// - five street level pictures of August 2024: the west end with its wide window bay in a teal frame, the door under it at
//   the head of the stair, two lines of letters, teal wall flush with the brick below; cream piers and beams over the brick
//   paving of the arcade.
// - boccardo-business-center.jpg (overhead): the same fins on the bar's south face (west part) and on the wing's west
//   face; the south face under the wing is brick with a glazed strip; the west end window strip sits a little north of
//   the middle and the ramp starts below it; flat roof with a parapet, one penthouse and solar panel arrays.
// Inferred with no photo: the east face (brick, one window strip on the bar part, mirroring the west end), the wing's
// north face (plain brick, mostly hidden by Business Tower), the floor heights, and the penthouse/solar sizes.
// The west ramp climbs to the second floor and is open underneath (photo, overhead). It is walkable up to its door.
//
// Upper floors stand flush on the footprint edge; the ground floor is pulled in (inside the footprint). The OSM
// footprint blocks the player, except in the arcade on the two sides of the court. One merged mesh, shared material, 1 draw call.

import { inside as inPolygon } from '../geom.js';
import { addBlockText } from './garage_kit.js';
import { walkKit } from './walk_kit.js';

export default function boccardoBusinessCenter({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;
  const H = building.h || 15.3;
  const R = building.rings[0];

  // Local frame: u along the longest edge (the 59 m south face), v across it (+v = outward of the south face).
  let theta = 0, best = 0;
  for (let i = 0; i < R.length; i++) {
    const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > best) { best = L; theta = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  if (Math.cos(theta) < 0) theta -= Math.PI; // +u points east-north-east, +v south-south-east (roof layout below)
  const cT = Math.cos(theta), sT = Math.sin(theta);
  const toUV = ([x, z]) => { const dx = x - cx, dz = z - cz; return [dx * cT + dz * sT, -dx * sT + dz * cT]; };
  const P = R.map(toUV);

  // Footprint order (data/sjsu.json): P0 wing north (BT link), P1 NE, P2 SE, P3 SW, P4 NW, P5 inner corner, P6 wing NW.
  // Split the south face (P2 -> P3) where the wing's west face line meets it: brick east of it, fins west of it.
  const lineHit = (a, b, c, d) => {
    const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
    const den = r[0] * s[1] - r[1] * s[0], t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
    return [a[0] + r[0] * t, a[1] + r[1] * t];
  };
  const S = lineHit(P[2], P[3], P[5], P[6]);
  const ring = [P[0], P[1], P[2], S, P[3], P[4], P[5], P[6]];
  // Per edge: facade kind and ground-floor recess (m, inward from the footprint edge).
  const EDGES = [
    { kind: 'brick', gf: 0.25 }, // P0 -> P1  wing north face, east part (Business Tower link abuts here)
    { kind: 'brick', gf: 2.2 },  // P1 -> P2  east face (inferred brick)
    { kind: 'brick', gf: 2.2 },  // P2 -> S   south face under the wing: brick + glazed strip (overhead)
    { kind: 'fins', gf: 2.4 },   // S  -> P3  south face, west part: fins (overhead)
    { kind: 'brick', gf: 0.12 }, // P3 -> P4  west end: brick, window bay, stair; the teal wall below is flush (2024 pictures)
    { kind: 'fins', gf: 2.4 },   // P4 -> P5  bar north face: fins (photo)
    { kind: 'fins', gf: 2.4 },   // P5 -> P6  wing west face: fins (overhead)
    { kind: 'brick', gf: 2.2 },  // P6 -> P0  wing north face, west part (inferred brick)
  ];
  const n = ring.length;

  // Point-in-polygon on the local ring, to orient outward normals whatever the ring winding.
  const inside = (u, v) => {
    let c = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ui, vi] = ring[i], [uj, vj] = ring[j];
      if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) c = !c;
    }
    return c;
  };
  const E = ring.map((a, i) => {
    const b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    let nn = [t[1], -t[0]];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (inside(m[0] + nn[0] * 0.2, m[1] + nn[1] * 0.2)) nn = [-nn[0], -nn[1]];
    return { a, b, L, t, n: nn, ...EDGES[i] };
  });

  // Offset the ring inward by d[i] per edge (negative = outward). Collinear neighbours with different offsets get a step.
  const offsetRing = d => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const e0 = E[(i - 1 + n) % n], e1 = E[i], d0 = d[(i - 1 + n) % n], d1 = d[i];
      const p0 = [e0.a[0] - e0.n[0] * d0, e0.a[1] - e0.n[1] * d0], p1 = [e1.a[0] - e1.n[0] * d1, e1.a[1] - e1.n[1] * d1];
      const cr = e0.t[0] * e1.t[1] - e0.t[1] * e1.t[0];
      if (Math.abs(cr) < 0.05) {
        const q = ring[i];
        out.push([q[0] - e0.n[0] * d0, q[1] - e0.n[1] * d0]);
        if (Math.abs(d0 - d1) > 1e-3) out.push([q[0] - e1.n[0] * d1, q[1] - e1.n[1] * d1]);
      } else {
        out.push(lineHit(p0, [p0[0] + e0.t[0], p0[1] + e0.t[1]], p1, [p1[0] + e1.t[0], p1[1] + e1.t[1]]));
      }
    }
    return out;
  };
  const per = f => E.map(f);

  // Colours: SJSU palette first; per-building tints named with their photo source.
  const C = {
    brick: '#a86f63',          // rose brick of the ends and of the wall under the wing (both photos)
    band: '#b58379',           // smooth rose band over the ground floor (2024 pictures)
    fin: palette.trim,         // tall pale fins and floor mullions (ground-plaza.jpg)
    cap: '#e7e1d5',            // pale concrete cap / parapet (ground-plaza.jpg)
    glass: palette.glass,
    teal: '#5a7f6c',           // ground-floor teal panels (2024 pictures); a bluer tone would shine like glass (look.js)
    column: '#e3d9c5',         // cream square ground-floor columns (ground-plaza.jpg)
    gfGlass: '#2e3f4b',
    frame: '#3f7a82',          // teal-blue frame of the tall end-wall window strip (ground-plaza.jpg)
    stripGlass: '#5f86a3',     // lighter blue glass in the window strips (both photos)
    plinth: '#8d6052',         // brick paving of the arcade (2024 pictures)
    roof: palette.roof,
    solar: '#27314a',          // rooftop solar arrays (overhead)
    mech: '#e4ded2',
    rampSide: '#b9877b',       // rose side and underside of the west stair
    rampCap: '#ece7dd',
    rampDeck: palette.steps,
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };

  // Vertical prism from a local (u, v) polygon, with optional holes.
  const prism = (pts, yA, yB, col, holes = [], glow = 0) => {
    const shape = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, -v)));
    for (const h of holes) shape.holes.push(new THREE.Path(h.map(([u, v]) => new THREE.Vector2(u, -v))));
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2).translate(0, yA, 0);
    push(g, col, glow);
  };

  // Box in an edge frame: s along the edge from its start, y up, o outward from the edge line.
  const edgeBox = (e, s0, s1, yA, yB, o0, o1, col, glow = 0) => {
    if (s1 - s0 < 0.005 || yB - yA < 0.005 || o1 - o0 < 0.005) return;
    const g = new THREE.BoxGeometry(s1 - s0, yB - yA, o1 - o0);
    g.rotateY(Math.atan2(-e.t[1], e.t[0]));
    const sm = (s0 + s1) / 2, om = (o0 + o1) / 2;
    g.translate(e.a[0] + e.t[0] * sm + e.n[0] * om, (yA + yB) / 2, e.a[1] + e.t[1] * sm + e.n[1] * om);
    push(g, col, glow);
  };

  // A profile drawn in the (o, y) plane of an edge, extruded along the edge from s0 to s1.
  const edgeProfile = (e, s0, s1, pts, col) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([o, y]) => new THREE.Vector2(o, y))),
      { depth: s1 - s0, bevelEnabled: false, curveSegments: 1 });
    const m = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(e.n[0], 0, e.n[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(e.t[0], 0, e.t[1]));
    m.setPosition(e.a[0] + e.t[0] * s0, 0, e.a[1] + e.t[1] * s0);
    g.applyMatrix4(m);
    if (m.determinant() < 0) { // mirrored basis flips the winding: swap two indices per triangle
      const ng = g.toNonIndexed(), p = ng.attributes.position.array;
      for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const tmp = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = tmp; }
      push(ng, col);
    } else push(g, col);
  };

  // Heights (m above building.base, which is the lower court, about 2 m below the walks around it). Split by
  // ground-plaza.jpg proportions measured on the fin face from that court (ground floor ~21 %, band ~5 %, three fin
  // storeys ~63 %, cap ~11 %). K scales the levels, first drawn for 15.3 m, to building.h.
  const K = H / 15.3;
  const Y_GF = 3.6 * K, Y_BAND = 4.3 * K, Y_CAP = 13.7 * K, Y_ROOF = 14.85 * K, Y_TOP = H;
  const westStripS = E[4].L * 0.65; // west end window strip + ramp, ~35 % from the north corner (photo + overhead)
  const FIN_D = 0.75; // glass sits this far behind the fin fronts (fin fronts on the footprint edge)

  // 1. Plinth / arcade paving over the whole footprint, sunk below the base.
  prism(ring, -0.6, 0.1, C.plinth);

  // 2. Recessed ground floor: teal walls pulled in from the edge, cream columns on the edge line, dark glazing.
  const gfRing = offsetRing(per(e => e.gf));
  prism(gfRing, 0.05, Y_GF, C.teal);
  E.forEach((e, i) => {
    if (e.gf < 1) return;
    const bays = Math.max(1, Math.round(e.L / 4.65)), bay = e.L / bays;
    for (let k = 1; k < bays; k++) {
      edgeBox(e, k * bay - 0.3, k * bay + 0.3, 0.1, Y_GF, -0.65, -0.05, C.column);
    }
    const prev = E[(i - 1 + n) % n];
    if (prev.gf >= 1 && e.t[0] * prev.n[0] + e.t[1] * prev.n[1] < -0.5) // convex corner: the edge turns inward
      edgeBox(e, 0.05, 0.75, 0.1, Y_GF, -0.75, -0.05, C.column);
    for (let k = 0; k < bays; k++) {
      const m = (k + 0.5) * bay, w = Math.min(2.4, bay * 0.55);
      if (m - w / 2 < e.gf + 0.4 || m + w / 2 > e.L - e.gf - 0.4) continue; // keep clear of the recessed corners
      edgeBox(e, m - w / 2, m + w / 2, 0.35, 2.75 * K, -e.gf, -e.gf + 0.04, C.gfGlass, 0.85);
    }
  });

  // Beams from the piers to the wall, a cream lintel along the arcade; at the west end cream corners, two doors and a window.
  E.forEach(e => {
    if (e.gf < 1) return;
    const bays = Math.max(1, Math.round(e.L / 4.65)), bay = e.L / bays;
    for (let k = 1; k < bays; k++) edgeBox(e, k * bay - 0.25, k * bay + 0.25, Y_GF - 0.5, Y_GF, -e.gf, -0.6, C.column);
    edgeBox(e, 0.1, e.L - 0.1, Y_GF - 0.42, Y_GF, -0.55, -0.06, C.column);
  });
  {
    const e = E[4];
    for (const [s0, s1] of [[e.L - 1.5, e.L - 0.02], [0.02, 0.9]]) edgeBox(e, s0, s1, 0.05, Y_GF, -0.75, 0.02, C.column);
    for (const s of [e.L - 6.6, 4.2]) { edgeBox(e, s - 0.62, s + 0.62, 0.1, 2.5, -0.12, -0.04, C.column); edgeBox(e, s - 0.5, s + 0.5, 0.1, 2.38, -0.12, 0, C.gfGlass, 0.85); }
    edgeBox(e, e.L - 9.4, e.L - 8.6, 0.9, 2.4, -0.12, -0.02, C.gfGlass, 0.85);
  }

  // 3. Smooth rose band over the ground floor, a few cm proud of everything above (its underside is the arcade soffit).
  prism(offsetRing(per(() => -0.1)), Y_GF, Y_BAND, C.band);

  // 4. Upper floors: glass core (behind the fins) and a brick shell (on the brick edges, hidden behind glass elsewhere).
  prism(offsetRing(per(e => (e.kind === 'fins' ? FIN_D : 0.25))), Y_BAND, Y_CAP, C.glass, [], 0.85);
  prism(offsetRing(per(e => (e.kind === 'fins' ? FIN_D + 0.05 : 0))), Y_BAND, Y_CAP, C.brick);

  // 5. Fin facades: brick return piers where a fin face meets a brick end, a pale frame, then tall fins at 1.55 m.
  const finRun = (e, s0, s1) => {
    const count = Math.max(1, Math.round((s1 - s0) / 1.55)), step = (s1 - s0) / count;
    for (let k = 0; k <= count; k++) { const s = s0 + k * step; edgeBox(e, s - 0.11, s + 0.11, Y_BAND, Y_CAP, -FIN_D - 0.02, 0, C.fin); }
    for (const y of [Y_BAND + 0.02, Y_BAND + 3.13 * K, Y_BAND + 6.26 * K]) // floor lines on the glass
      edgeBox(e, s0, s1, y, y + 0.18, -FIN_D, -FIN_D + 0.04, C.fin);
  };
  const pier = (e, s0, s1) => edgeBox(e, s0, s1, Y_BAND, Y_CAP, -FIN_D - 0.05, 0, C.brick);
  const frame = (e, s0, s1) => edgeBox(e, s0, s1, Y_BAND, Y_CAP, -FIN_D - 0.05, 0.03, C.cap);
  // S -> P3 (south, west part): pale pilaster at the brick junction, brick pier at the west end.
  { const e = E[3]; frame(e, 0, 0.5); pier(e, e.L - 0.6, e.L); finRun(e, 0.9, e.L - 0.9); }
  // P4 -> P5 (north face): brick pier at the west end; the concave corner at P5 stays open glass.
  { const e = E[5]; pier(e, 0, 0.6); frame(e, 0.6, 0.85); finRun(e, 1.2, e.L - 1.0); }
  // P5 -> P6 (wing west face): starts clear of the north face, brick pier at the wing's north-west corner.
  { const e = E[6]; finRun(e, 1.2, e.L - 1.0); frame(e, e.L - 0.85, e.L - 0.6); pier(e, e.L - 0.6, e.L); }

  // 6. Window strips in the brick walls: framed, lighter glass, pale horizontal mullions.
  const strip = (e, sc, w, yA, yB) => {
    edgeBox(e, sc - w / 2 - 0.2, sc + w / 2 + 0.2, yA - 0.2, yB + 0.2, -0.05, 0.05, C.frame);
    edgeBox(e, sc - w / 2, sc + w / 2, yA, yB, 0.05, 0.08, C.stripGlass, 0.85);
    for (let y = yA + 0.95; y < yB - 0.3; y += 0.95) edgeBox(e, sc - w / 2, sc + w / 2, y, y + 0.06, 0.08, 0.1, C.fin);
  };
  { // West end: a wide window bay in a deep teal frame, a dark recess under it over the door, the name in two lines beside it.
    const e = E[4], a = westStripS - 1.6, b = westStripS + 1.6, yA = 7.2 * K, yB = 13.45 * K, D = 0.45;
    edgeBox(e, a, b, Y_BAND, yA, -0.05, 0.03, C.gfGlass);
    for (const [s0, s1, y0, y1] of [[a - 0.16, a, yA - 0.16, yB + 0.16], [b, b + 0.16, yA - 0.16, yB + 0.16], [a, b, yA - 0.16, yA], [a, b, yB, yB + 0.16]]) edgeBox(e, s0, s1, y0, y1, -0.05, D, C.frame);
    edgeBox(e, a, b, yA, yB, -0.05, D - 0.1, C.stripGlass, 0.85);
    for (let i = 1; i < 4; i++) edgeBox(e, a + 0.8 * i - 0.025, a + 0.8 * i + 0.025, yA, yB, D - 0.1, D - 0.06, C.frame);
    for (let y = yA + 0.9; y < yB - 0.4; y += 0.9) edgeBox(e, a, b, y, y + 0.05, D - 0.1, D - 0.06, C.frame);
    for (const [text, y] of [['JAMES F BOCCARDO', 9.6 * K], ['BUSINESS EDUCATION CENTER', 8.95 * K]])
      addBlockText(text, { sCenter: 0, yCenter: y, letterH: 0.38, maxW: 6.4, emitRect: (s0, s1, y0, y1) => edgeBox(e, (a - 0.9) / 2 - s1, (a - 0.9) / 2 - s0, y0, y1, 0, 0.05, C.cap) });
  }
  strip(E[2], E[2].L * 0.6, 2.0, 5.2 * K, 12.9 * K); // south brick wall under the wing, ~40 % from the fins (overhead)
  { const e = E[1], sBar = e.L - Math.abs(P[2][1] - P[5][1]) / 2; strip(e, sBar, 1.5, 5.8 * K, 13.1 * K); } // inferred

  // 7. Pale concrete cap flush with the fin fronts, parapet, roof deck, penthouse, solar arrays.
  const capRing = offsetRing(per(() => -0.04));
  prism(capRing, Y_CAP, Y_ROOF, C.cap);
  const deck = offsetRing(per(() => 0.32));
  prism(capRing, Y_ROOF, Y_TOP, C.cap, [deck]);
  prism(deck, Y_ROOF - 0.3, Y_ROOF + 0.03, C.roof);
  const rbox = (u0, u1, v0, v1, yA, yB, col) =>
    push(new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col);
  const yR = Y_ROOF + 0.03;
  rbox(3.5, 10.5, 5.0, 11.0, yR - 0.05, yR + 2.4, C.mech);            // penthouse (overhead)
  rbox(3.4, 10.6, 4.9, 11.1, yR + 2.4, yR + 2.55, C.cap);
  rbox(14.0, 18.0, 2.0, 3.4, yR - 0.05, yR + 0.6, C.mech);            // small roof vent (overhead)
  for (const [u0, u1, v0, v1] of [
    [-32.5, -21.0, 3.0, 17.5], [-19.0, -6.0, 0.5, 14.5],           // two arrays on the bar's west part
    [4.5, 15.5, -25.5, -9.5], [9.0, 15.5, -9.5, -4.0], [17.0, 21.5, -23.0, 2.0], // wing arrays
  ]) for (let u = u0; u < u1 - 0.5; u += 2.1) rbox(u, Math.min(u + 1.7, u1), v0, v1, yR + 0.12, yR + 0.24, C.solar); // panel rows

  let stairs = null; // sets the player hooks for the west ramp once the mesh stands in its place
  // 8. West ramp: from the second floor below the window strip, down two stepped flights with a landing between them.
  //    Its reach is about 0.55 of the end wall's length in the overhead.
  {
    const e = E[4], s0 = westStripS - 1.25, s1 = westStripS + 1.25, OUT = e.L * 0.55, T = 0.45, TOP = Y_BAND, MID = TOP / 2;
    const line = [[0.05, TOP], [OUT * 0.17, TOP], [OUT * 0.5, MID], [OUT * 0.62, MID], [OUT, 0.1]]; // (outward, height)
    const band = (lo, hi) => [...line.map(([o, y]) => [o, y + lo]), ...[...line].reverse().map(([o, y]) => [o, y + hi])];
    edgeProfile(e, s0, s1, band(-T, 0), C.rampSide);
    for (const [k, count] of [[1, 9], [3, 9]]) { // treads on the two flights
      const [oa, ya] = line[k], [ob, yb] = line[k + 1];
      for (let j = 0; j < count; j++) {
        const y = ya + (yb - ya) * j / count;
        edgeBox(e, s0 + 0.2, s1 - 0.2, y - 0.3, y + 0.02, oa + (ob - oa) * j / count, oa + (ob - oa) * (j + 1) / count - 0.04, C.rampDeck);
      }
    }
    for (const [a, b] of [[s0 - 0.03, s0 + 0.2], [s1 - 0.2, s1 + 0.03]]) edgeProfile(e, a, b, band(-0.12, 0.95).map(([o, y]) => [o === OUT ? o + 0.04 : o, y]), C.rampCap); // parapets
    edgeBox(e, s0 + 0.35, s1 - 0.35, TOP + 0.02, TOP + 2.2, 0, 0.05, C.glass); // door at the top landing
    // Walking, in (outward, along the wall): the landings and flights as drawn, and their parapets.
    const walk = walkKit();
    line.slice(1).forEach(([ob, yb], i) => {
      const [oa, ya] = line[i], rise = ya === yb ? 0 : (ya - yb) / 9;
      walk.ramp(i ? oa : 0, ob, s0, s1, ya + 0.02, yb + 0.02, 'u', { rise, deep: T });
      for (const s of [s0 + 0.085, s1 - 0.085]) walk.wall(i ? oa : 0, ob, s - 0.115, s + 0.115, yb - 0.12, ya + 0.95);
    });
    stairs = mesh => {
      const c = Math.cos(mesh.rotation.y), n = Math.sin(mesh.rotation.y), O = mesh.position;
      walk.install(mesh, {
        uv: (x, z) => { const u = (x - O.x) * c - (z - O.z) * n - e.a[0], v = (x - O.x) * n + (z - O.z) * c - e.a[1]; return [u * e.n[0] + v * e.n[1], u * e.t[0] + v * e.t[1]]; },
        xz: (o, s) => { const u = e.a[0] + e.t[0] * s + e.n[0] * o, v = e.a[1] + e.t[1] * s + e.n[1] * o; return [O.x + u * c + v * n, O.z - u * n + v * c]; },
      });
    };
  }

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -theta;
  // The arcade on the two sides of the court is open: people walk on its brick paving, between the piers and the teal wall.
  const world = ([u, v]) => [cx + u * cT - v * sT, cz + u * sT + v * cT], onEdge = (e, s, o) => world([e.a[0] + e.t[0] * s + e.n[0] * o, e.a[1] + e.t[1] * s + e.n[1] * o]);
  const block = (e, s0, s1, o0, o1) => [onEdge(e, s0, o0), onEdge(e, s1, o0), onEdge(e, s1, o1), onEdge(e, s0, o1)];
  mesh.userData.collide = [offsetRing(per((e, i) => (i === 5 || i === 6 ? e.gf : 0))).map(world), block(E[4], E[4].L - 1.5, E[4].L, -0.75, 0)];
  for (const e of [E[5], E[6]]) {
    const bays = Math.round(e.L / 4.65), bay = e.L / bays;
    for (let k = 1; k < bays; k++) mesh.userData.collide.push(block(e, k * bay - 0.3, k * bay + 0.3, -0.65, -0.05));
  }
  mesh.userData.floorAt = (x, z, y) => (y !== undefined && y < y0 + 1 && inPolygon([R], x, z) ? y0 + 0.1 : -Infinity);
  stairs(mesh);
  return mesh;
}
