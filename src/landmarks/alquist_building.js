// landmarks/alquist_building.js: Alfred E. Alquist Building (ALQ, OSM r5333616), a three-storey concrete frame block
// whose wings stand around open courts, between S 2nd and S 3rd Street on the Paseo de San Antonio.
// Heights are measured from USGS LiDAR (2020), not from the baked h: floors at 4.4 and 8.4 m, flat roof at 12.5 m, roof
// monitors 14.2-15 m, court decks at 4.4 m. The north and centre courts and the wells in three others reach the ground.
// The only photo is the overhead (data-images/main-campus/ALQ/alquist-building.jpg). It decided: pale floor bands, paired
// columns and set-back walls (west, south, courts), the blank south block, the south grilles and louvres, west planters,
// blue court glass, diagonal beams and stair in the north court, stair shafts, brick monitor ends, the solar monitor.
// Inferred: the north, diagonal and east walls (same rhythm), the west and south court walls, windows behind the frame
// and the rounded corner's glass. No door or sign is modelled.

export default function alquistBuilding({ THREE, building, palette, paint, mergeGeometries, material }) {
  // Local frame: origin at the footprint's north-west corner, +u along the north face (east-north-east), +v along the
  // S 2nd Street face (south-south-east).
  const O = building.rings[0][3], SW = building.rings[0][2];
  const theta = Math.atan2(SW[1] - O[1], SW[0] - O[0]) - Math.PI / 2, cT = Math.cos(theta), sT = Math.sin(theta);
  const RINGS = building.rings.map(r => r.map(([x, z]) => {
    const dx = x - O[0], dz = z - O[1];
    return [dx * cT + dz * sT, -dx * sT + dz * cT];
  }));
  // Outer ring order: P0, P1 south block west side, P2 SW corner, P3 NW corner, P4..P8 rounded north corner,
  // P9 end of the diagonal, P10 NE corner, P11 SE corner, P12, P13 south block east side.
  const P = RINGS[0];
  // Holes: 1 + 6 north court (split by the diagonal beams), 2 SW, 3 W, 4 NW, 5 NE, 7 centre, 8 SE. Holes 3, 4 and 5 are
  // only the part of their court that is open down to the ground; above the 4.4 m deck the court is wider (LiDAR, overhead).
  const [, N1, SWC, WC, NWC, NEC, N2, CC, SEC] = RINGS;
  const NORTH = [N2[3], N1[2], N1[1], N1[0], N2[1], N2[0]]; // both halves of the north court as one opening
  const WU = SWC[0][0], EU = SEC[2][0]; // outer sides of the western and eastern courts
  const NWO = [[WU, NWC[8][1]], NWC[8], NWC[7], NWC[6], NWC[5], NWC[4], NWC[3], [WU, NWC[3][1]]];
  const WO = [[WU, WC[5][1]], WC[4], WC[3], [WU, WC[3][1]]], NEO = [NEC[2], [EU, NEC[2][1]], [EU, NEC[3][1]], NEC[3]];
  const SWO = [SWC[0], SWC[1], SWC[2], [24.6, 78], [21, 78], [21, 75.2], [24.6, 75.2], SWC[3]]; // stair shaft (both sources)
  const COURTS = [NORTH, CC, NWO, WO, NEO, SWO, SEC], WELLS = [NORTH, CC, NWC, WC, NEC];

  const C = {
    frame: '#ecebe7',           // pale concrete (overhead): floor bands, columns, parapet caps
    wall: palette.wallModern,   // blank south block, ground walls, parapet faces
    back: '#b7b6b4',            // grey walls in the shade behind the frame
    glass: palette.glass,
    blue: '#3f5f93',            // blue glazing in the courts (overhead)
    grille: '#4b4e50', bar: '#2b2d2f', // dark ground-floor grilles, south wings (overhead)
    louvre: '#dcd9d4',
    brick: palette.wallBrick,   // brick-red ends of the roof monitors (overhead)
    sheet: '#e2e2df',           // pale monitor roofs (overhead)
    solar: '#27314a',
    roof: palette.roof, paving: palette.paving, grass: palette.grass, curb: palette.curb,
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const box = (u0, u1, yA, yB, v0, v1, col) =>
    push(new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col);
  // Vertical prism from a (u, v) polygon with optional holes.
  const prism = (pts, yA, yB, col, holes = []) => {
    const vec = ([u, v]) => new THREE.Vector2(u, -v), contour = pts.map(vec);
    if (THREE.ShapeUtils.isClockWise(contour)) contour.reverse(); // ExtrudeGeometry then winds the hole walls correctly
    const shape = new THREE.Shape(contour);
    for (const h of holes) shape.holes.push(new THREE.Path(h.map(vec)));
    push(new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, yA, 0), col);
  };
  // A (v, y) profile extruded along u from u0 to u1.
  const alongU = (pts, u0, u1, col) => push(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([v, y]) => new THREE.Vector2(v, y))),
    { depth: u1 - u0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(u1, 0, 0), col);

  // Edges of a ring with unit direction t and normal n pointing out of the building mass (into the court for a hole).
  const edgesOf = (ring, hole = false) => {
    let area = 0;
    ring.forEach(([u, v], i) => { const [p, q] = ring[(i + 1) % ring.length]; area += u * q - p * v; });
    const s = (area > 0 ? 1 : -1) * (hole ? -1 : 1);
    return ring.map((a, i) => {
      const b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      return { a, b, L, t, n: [t[1] * s, -t[0] * s] };
    });
  };
  // Move every edge d(edge, index) metres into the building mass. Collinear neighbours with different depths get a step.
  const inset = (E, d) => {
    const out = [], D = E.map(d);
    E.forEach((e, i) => {
      const k = (i - 1 + E.length) % E.length, f = E[k], cr = f.t[0] * e.t[1] - f.t[1] * e.t[0], q = e.a;
      const p0 = [q[0] - f.n[0] * D[k], q[1] - f.n[1] * D[k]], p1 = [q[0] - e.n[0] * D[i], q[1] - e.n[1] * D[i]];
      if (Math.abs(cr) < 0.05) { out.push(p0); if (Math.abs(D[k] - D[i]) > 1e-3) out.push(p1); return; }
      const w = ((p1[0] - p0[0]) * e.t[1] - (p1[1] - p0[1]) * e.t[0]) / cr;
      out.push([p0[0] + f.t[0] * w, p0[1] + f.t[1] * w]);
    });
    return out;
  };
  // Box on an edge: s along it, y up, o outward from it.
  const edgeBox = (e, s0, s1, yA, yB, o0, o1, col, glow = 0) => {
    const g = new THREE.BoxGeometry(s1 - s0, yB - yA, o1 - o0).rotateY(Math.atan2(-e.t[1], e.t[0]));
    const s = (s0 + s1) / 2, o = (o0 + o1) / 2;
    push(g.translate(e.a[0] + e.t[0] * s + e.n[0] * o, (yA + yB) / 2, e.a[1] + e.t[1] * s + e.n[1] * o), col, glow);
  };

  // Heights above building.base (LiDAR): band tops are the floor levels, the roof is almost level with its rim.
  const B1 = [3.4, 4.4], B2 = [7.4, 8.4], B3 = [11.3, 12.15], DECK = 12.42, CAP = 12.45, ROOF = 12.6;
  // Wall depth behind the frame: open galleries, the Paseo side (thinner beside the north court), other court walls.
  const DEEP = 1.6, PASEO = 1.2, SHALLOW = 0.35;
  const outer = edgesOf(P), courts = COURTS.map(r => edgesOf(r, true)), wells = WELLS.map(r => edgesOf(r, true));
  const isBlock = i => i === 0 || i === 12 || i === 13;              // the blank south block
  const isGallery = e => e.n[1] > 0.9 && e.L > 5;                    // a court's north wall (seen in the overhead)
  const courtDepth = e => (isGallery(e) ? DEEP : SHALLOW);

  // 1. Paving under everything, lawns on the ground in the wells and on the 4.4 m deck of the two southern courts (overhead).
  prism(P, -0.7, 0.2, C.paving);
  for (const r of WELLS) prism(r, 0, 0.3, C.grass);
  for (const r of [SWO, SEC]) prism(r, B1[1] - 0.1, B1[1] + 0.1, C.grass);
  for (const E of wells.slice(2)) prism(inset(E, () => 0.2), B1[1] - 0.1, B1[1] + 0.9, C.frame, [inset(E, () => 0.04)]); // low walls

  // 2. Floor bands: full plates with the courts cut out, their edges on the footprint line.
  const plate = inset(outer, (e, i) => (isBlock(i) ? 0.06 : 0));
  prism(plate, ...B1, C.frame, WELLS);
  for (const [a, b] of [B2, B3]) prism(plate, a, b, C.frame, COURTS);

  // 3. Ground floor: walls set back behind the columns, almost flush on the south wings.
  const south = [P[1], [23.4, P[1][1]], ...P.slice(2)];             // a deeper bay beside the south block (overhead)
  const gE = edgesOf([P[0], ...south]);
  const ground = inset(gE, (e, i) => (i === 0 || i >= 13 ? 0.06 : i === 1 ? 1 : i === 2 || i === 12 ? 0.25 : i > 3 && i < 11 ? PASEO : DEEP));
  prism(ground, 0, B1[0] + 0.05, C.wall, wells.map((E, i) => inset(E, i < 2 ? courtDepth : () => SHALLOW)));

  // 4. Upper floors. South of the SW and SE courts the frame is open to the street, so there the wall runs around the court.
  const [s0, s1] = [P[1][1], P[12][1]];
  const swSide = [[SWO[2][0], s0], ...SWO.slice(3), SWO[0], [SWO[1][0], s0]], seSide = [[SEC[2][0], s1], SEC[3], SEC[0], [SEC[1][0], s1]];
  const upperRing = [P[0], P[1], ...swSide, ...P.slice(2, 12), ...seSide, P[12], P[13]];
  const iW = 2 + swSide.length, iE = iW + 10, last = upperRing.length;                     // indexes of P2 and of the SE court
  const upperE = edgesOf(upperRing);
  const isCourtSide = i => (i >= 2 && i < iW - 1) || (i >= iE && i < iE + 3), isShell = i => i === 0 || i >= last - 2;
  const upper = inset(upperE, (e, i) => (isShell(i) ? 0.06 : isCourtSide(i) ? courtDepth(e) : i > iW && i < iW + 8 ? PASEO : DEEP));
  const upperHoles = courts.slice(0, 5).map(E => inset(E, courtDepth));
  for (const [a, b] of [[B1[1], B2[0]], [B2[1], B3[0]]]) prism(upper, a - 0.05, b + 0.05, C.back, upperHoles);

  // 5. Glazing on the recessed walls: a strip above a sill, pale mullions every 3.3 m or so.
  const glaze = (e, yA, yB, sill, col = C.glass) => {
    if (e.L < 1.2) return;
    const m = e.L > 4 ? 0.4 : 0.2, n = Math.max(1, Math.round((e.L - 2 * m) / 3.3)), w = (e.L - 2 * m) / n;
    edgeBox(e, m, e.L - m, yA + sill, yB - 0.25, -0.05, 0.04, col, 0.85);
    for (let k = 1; k < n; k++) edgeBox(e, m + k * w - 0.06, m + k * w + 0.06, yA + sill, yB - 0.25, 0.04, 0.09, C.frame);
  };
  const storeys = [[B1[1], B2[0]], [B2[1], B3[0]]];
  // Court sides seen in the overhead: blue glass on the north walls and on the east walls of the two eastern courts (full
  // height there); the other east walls are plain.
  const glazeCourt = (e, a, b) => {
    const east = e.n[0] < -0.9;
    if (e.n[1] > 0.9 && e.L < 5) return; // south side of a stair shaft
    if (east && e.a[0] > 60) glaze(e, a, b, 0.1, C.blue);
    else if (!east) glaze(e, a, b, 0.95, e.n[1] > 0.9 ? C.blue : C.glass);
  };
  for (const [a, b] of storeys) {
    edgesOf(upper).forEach((e, i) => {
      if (isCourtSide(i)) glazeCourt(e, a, b);
      else if (i > 1 && i < last - 3) glaze(e, a, b, 0.95);
    });
    upperHoles.forEach(r => edgesOf(r, true).forEach(e => glazeCourt(e, a, b)));
  }
  edgesOf(ground).forEach(e => { // ground floor: windows on the street sides, none on the south wings or the block
    if (e.n[1] < 0.5 && e.L > 1.2 && e.a[1] < 84 && e.b[1] < 84) glaze(e, 0, B1[0], 1.1);
  });

  // 6. Columns, in pairs. West pairs stand on the 14.1 m roof monitor module; the south pairs are measured from the overhead.
  const column = (e, s, yA = 0.15) => {
    for (const [a, b] of [[yA, B1[0]], ...storeys]) if (a >= yA) edgeBox(e, s - 0.27, s + 0.27, a - 0.02, b + 0.02, -0.7, -0.12, C.frame);
  };
  const west = outer[2], east = outer[10], MODULE = 14.1, PAIR = 2.5;
  for (let k = 0; k < 6; k++) for (const d of [-PAIR, PAIR]) {
    column(west, west.L - (6 + k * MODULE + d));
    if (k < 4) column(east, 6.7 + k * 13.9 + d);
  }
  for (const u of [4.2, 7.5, 15.2, 18.5]) { column(outer[1], outer[1].L - u, B1[1]); column(outer[11], u, B1[1]); }
  const pairs = (e, yA) => { const n = Math.max(1, Math.round(e.L / 11)); for (let k = 0; k < n; k++) for (const d of [-1.65, 1.65]) column(e, (k + 0.5) * e.L / n + d, yA); };
  for (const i of [3, 8, 9]) pairs(outer[i], 0.15);
  courts.forEach((E, i) => E.filter(isGallery).forEach(e => pairs(e, i < 2 ? 0.15 : B1[1])));

  // 7. South block: blank wall from the ground to the cap, with stacked ledges on its west side.
  const TOP = CAP + 0.02;
  edgeBox(outer[13], 0, outer[13].L, 0, TOP, -0.3, 0, C.wall);
  edgeBox(outer[0], 0.3, outer[0].L, 0, TOP, -0.3, 0, C.wall);
  edgeBox(outer[12], 0, outer[12].L - 0.3, 0, TOP, -0.3, 0, C.wall);
  for (let y = 1.8; y < 12; y += 1.9) edgeBox(outer[0], 0.35, outer[0].L - 0.1, y, y + 0.35, 0, 0.12, C.frame);
  for (const E of [courts[2], courts[5]]) for (const e of E) // ledges on the stair shafts in the NW and SW courts (overhead)
    if (e.n[0] < -0.9 && e.a[0] < 23) for (const y of [5.4, 6.4, 9.4, 10.4]) edgeBox(e, 0.1, e.L - 0.1, y, y + 0.3, -SHALLOW - 0.05, -0.1, C.frame);

  // 8. South wings: dark ground-floor grilles, louvres in the outer bays of the open floors. u is mirrored on the east wing.
  for (const [e, flip, full, high] of [
    [outer[1], true, [[0.3, 1.6], [11, 15]], [1.6, 11]],
    [outer[11], false, [[0.3, 1.8], [12, 16]], [1.8, 12]],
  ]) {
    const put = (a, b, ...rest) => (flip ? edgeBox(e, e.L - b, e.L - a, ...rest) : edgeBox(e, a, b, ...rest));
    for (const [a, b, y] of [[...full[0], 0.15], [...high, 1.15], [...full[1], 0.15]]) {
      put(a, b, y, B1[0] - 0.05, -0.27, -0.2, C.grille);
      const n = Math.round((b - a) / 0.75);
      for (let k = 0; k <= n; k++) { const s = a + 0.04 + k * (b - a - 0.08) / n; put(s - 0.035, s + 0.035, y, B1[0] - 0.05, -0.2, -0.14, C.bar); }
    }
    for (const [, b] of storeys) for (let k = 0; k < 4; k++) for (const [a, c] of [[0.8, 3.8], [4.6, 7.1], [7.9, 12.6]])
      put(a, c, b - 0.45 - k * 0.36, b - 0.25 - k * 0.36, -0.5, -0.42, C.louvre);
  }

  // 9. West planters between the column pairs, in the setback (overhead).
  for (let k = -1; k < 6; k++) {
    const v0 = Math.max(0.4, 6 + k * MODULE + PAIR + 0.45), v1 = Math.min(83, 6 + (k + 1) * MODULE - PAIR - 0.45);
    if (v1 - v0 < 1) continue;
    box(0.1, 1.5, 0, 0.4, v0, v1, C.curb);
    box(0.25, 1.35, 0.3, 0.55, v0 + 0.15, v1 - 0.15, C.grass);
  }

  // 10. North court: the diagonal beams on the strip between its two halves, and a stair along the north gallery.
  const beam = [[N2[2][0], N2[2][1] - 0.1], [N1[2][0], N1[2][1] - 0.1], [N1[0][0] + 0.1, N1[0][1]], [N2[1][0], N2[1][1] + 0.1]];
  for (const [a, b] of [B1, B2, B3]) prism(beam, a + 0.05, b - 0.05, C.frame);
  for (const y of [0.25, B1[1]]) { // two flights rising east, a landing at the top of each
    const top = y ? (y < 1 ? B1[1] : B2[1]) : 0, n = 14, u0 = 47.6, run = 5.2, v0 = 30.05, v1 = 31.9;
    for (let k = 0; k < n; k++) {
      const yt = y + (top - y) * (k + 1) / n - 0.05;
      box(u0 + run * k / n, u0 + run * (k + 1) / n, Math.max(0.15, yt - 0.55), yt, v0, v1, C.frame);
    }
    box(u0 + run, N1[1][0] - 0.05, top - 0.5, top - 0.05, 29.8, v1 + 0.03, C.frame);
  }

  // 11. Roof: deck, parapets set back on the top band, pale caps. The rim is nearly level with the deck (LiDAR).
  const blockOr = (block, d) => (e, i) => (isBlock(i) ? block : d);
  const ringAt = (E, d) => inset(E, () => d);
  prism(inset(outer, blockOr(0.31, 0.12)), B3[1], CAP, C.wall, [ringAt(outer, 0.6)]);
  prism(inset(outer, blockOr(-0.03, 0)), CAP, ROOF, C.frame, [ringAt(outer, 0.65)]);
  prism(ringAt(outer, 0.5), B3[1] - 0.05, DECK, C.roof, courts.map(E => ringAt(E, 0.5)));
  for (const E of courts) {
    prism(ringAt(E, 0.6), B3[1], CAP, C.wall, [ringAt(E, 0.12)]);
    prism(ringAt(E, 0.65), CAP, ROOF, C.frame, [E.map(e => e.a)]);
  }

  // 12. Roof monitors: sloped roofs, high side north with a clerestory, brick ends (overhead). Ridge 15 m, south edge 14.2 m,
  //     plan positions from the LiDAR.
  const monitor = (u0, u1, v0, v1, top = 15, low = 14.2) => {
    const yN = top - 0.2, yS = low - 0.2, yB = DECK - 0.1, at = v => yN + (yS - yN) * (v - v0) / (v1 - v0);
    const strip = (a, b, lo, hi) => [[a, at(a) + lo], [a, at(a) + hi], [b, at(b) + hi], [b, at(b) + lo]];
    alongU([[v0, yB], [v0, yN], [v1, yS], [v1, yB]], u0, u1, C.brick);
    alongU(strip(v0 - 0.15, v1 + 0.12, 0.01, 0.2), u0 - 0.08, u1 + 0.08, C.sheet);
    box(u0 + 0.3, u1 - 0.3, 12.95, yN - 0.15, v0 - 0.05, v0 + 0.05, C.glass);
    box(u0 + 0.05, u1 - 0.05, yB, yS - 0.05, v1 - 0.05, v1 + 0.05, C.sheet);
    return strip;
  };
  for (let k = 0; k < 6; k++) monitor(1.1, k % 2 ? 12.5 : 22.1, 3.9 + k * MODULE, 9.7 + k * MODULE);
  for (let k = 0; k < 4; k++) monitor(k % 2 ? 71.5 : 62.3, 82.95, 31.8 + k * 13.9, 37.6 + k * 13.9);
  monitor(31.9, 42.2, 18.5, 24.2);
  monitor(31.8, 52.8, 45.8, 51.6);
  // Solar monitor on the south block: a taller north part with a tilted panel up to 18.2 m, then a long slope with three more.
  monitor(38.2, 46.3, 72.2, 76.2, 16.8, 16);
  alongU([[73, 16.4], [73, 18.05], [75.8, 16.3], [75.8, 15.9]], 40.3, 44.5, C.sheet);
  alongU([[73, 18.1], [73, 18.18], [75.8, 16.43], [75.8, 16.35]], 40.3, 44.5, C.solar);
  const slope = monitor(39.8, 44.9, 76.4, 84.6, 16.3, 14.6);
  for (let k = 0; k < 3; k++) alongU(slope(76.8 + k * 2.4, 78.8 + k * 2.4, 0.24, 0.32), 40.2, 44.5, C.solar);

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(O[0], building.base, O[1]);
  mesh.rotation.y = -theta;
  return mesh;
}
