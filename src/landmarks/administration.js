// landmarks/administration.js: Administration Building (ADM, OSM w25774774).
//
// A low two-storey, flat-roofed office block in salmon pink stucco: a north wing along the street, an east wing and a
// deep south wing wrap a C around an open lawn court (the court is outside the footprint). The long faces carry two
// bands of dark horizontal sunshade louvers over recessed ribbon windows, framed by solid pale end bays. The pale
// south-west end wall of the south wing has a recessed glass entry at its north corner, a flush service door, a
// small louvered vent near the top, and a thin grey metal coping.
// Sources (data-images/main-campus/ADM/): ground-side.jpg (end wall, recessed entry, louver bands, coping, cream
// colour) and administration.jpg (overhead: C plan, flat grey roofs, banded court face of the north wing, roof seam
// between the south wing and the L of the north and east wings). The other faces have no photo and are inferred.
// Sizes come from the 16-point OSM footprint and h = 7.5 m; proportions only from the photos.
// One merged mesh on the shared material: 1 draw call.

export default function administration({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;
  const H = building.h || 7.5;

  // Campus-grid frame from the long north-west (street) wall, 14 -> 15 in the ring.
  const ring = building.rings[0];
  let bestL = 0, theta = -0.5332;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > bestL && Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) + 0.53) < 0.2) { bestL = L; theta = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  const cosT = Math.cos(theta), sinT = Math.sin(theta);
  const P = ring.map(([wx, wz]) => { const dx = wx - cx, dz = wz - cz; return [dx * cosT + dz * sinT, -dx * sinT + dz * cosT]; });
  const N = P.length;

  const C = {
    wall: '#d9b1a1',     // salmon pink stucco (street level pictures of 2024 and 2026; it was cream before)
    wallShade: '#c29a8a',// darker pink of the recess reveals and soffits
    coping: '#a9b3bc',   // thin grey metal roof coping (ground-side.jpg)
    roof: palette.roof,  // flat grey roof membrane (administration.jpg)
    louver: '#68717b',   // dark charcoal sunshade slats (ground-side.jpg)
    backing: '#363b40',  // shadowed wall behind the slats (reads as one dark band in ground-side.jpg)
    glass: '#2c3a44',    // dark ribbon windows behind the louvers
    mullion: '#3a4046',
    base: palette.base,
    door: '#e6cbbb',     // flush pale service door
    vent: '#6e6a62',
  };

  const parts = [];
  const push = (g, col, glow = 0) => parts.push(paint(g, col, glow));

  // ---- plan helpers -------------------------------------------------------------------------------------------
  let area = 0;
  for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; area += a[0] * b[1] - b[0] * a[1]; }
  const sgn = Math.sign(area);
  const E = P.map((a, i) => {
    const b = P[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const out = sgn > 0 ? [t[1], -t[0]] : [-t[1], t[0]];
    return { a, b, L, t, out };
  });
  const cross = (p, q) => p[0] * q[1] - p[1] * q[0];
  const convexAt = i => sgn * cross(E[(i + N - 1) % N].t, E[i].t) > 0; // corner at the start of edge i

  // Polygon with each edge moved inward by d[i] (all corners here are right angles).
  function offsetRing(d) {
    return E.map((e, i) => {
      const p = E[(i + N - 1) % N];
      const pa = [p.a[0] - p.out[0] * d[(i + N - 1) % N], p.a[1] - p.out[1] * d[(i + N - 1) % N]];
      const qa = [e.a[0] - e.out[0] * d[i], e.a[1] - e.out[1] * d[i]];
      const den = cross(p.t, e.t);
      const s = cross([qa[0] - pa[0], qa[1] - pa[1]], e.t) / den;
      return [pa[0] + p.t[0] * s, pa[1] + p.t[1] * s];
    });
  }
  const shapeOf = pts => { const s = new THREE.Shape(); pts.forEach(([u, v], i) => (i ? s.lineTo(u, -v) : s.moveTo(u, -v))); s.closePath(); return s; };
  function prism(shape, yA, yB, col) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, yA, 0); push(g, col);
  }

  // Box in an edge's frame: s along the edge from its start, d outward from the footprint line (negative = inside).
  function ebox(e, s0, s1, dA, dB, yA, yB, col, tilt = 0, glow = 0) {
    if (s1 - s0 < 0.005 || dB - dA < 0.005 || yB - yA < 0.005) return;
    const g = new THREE.BoxGeometry(s1 - s0, yB - yA, dB - dA);
    if (tilt) g.rotateX(tilt); // lowers the outer (+d) edge
    g.rotateY(Math.atan2(e.out[0], e.out[1]));
    const sm = (s0 + s1) / 2, dm = (dA + dB) / 2;
    g.translate(e.a[0] + e.t[0] * sm + e.out[0] * dm, (yA + yB) / 2, e.a[1] + e.t[1] * sm + e.out[1] * dm);
    push(g, col, glow);
  }

  // ---- facade programme per edge (ring order) -----------------------------------------------------------------
  // 'L' louvered long face (recessed ribbon windows behind two sunshade bands), 'E' the photographed end wall with
  // the recessed entry, 'S' plain solid stucco.
  const R = 1.0, RE = 1.5; // louver recess depth; entry recess depth
  const kind = E.map(e => (e.L > 12 ? 'L' : 'S'));
  // The south-west end wall of the south wing (8.7 m, ring 1 -> 2) is the one in ground-side.jpg; the short
  // recessed face beside it (ring 5 -> 6, 9.4 m) shows the same louvers behind the tree in that photo.
  const endIdx = E.findIndex(e => e.L > 8 && e.L < 9.2 && Math.abs(e.out[0] + 1) < 0.1 && e.a[1] > 15);
  if (endIdx >= 0) kind[endIdx] = 'E';
  const shortLouver = E.findIndex(e => e.L > 9 && e.L < 10 && Math.abs(e.out[0] + 1) < 0.1);
  if (shortLouver >= 0) kind[shortLouver] = 'L';
  const inset = kind.map(k => (k === 'L' ? R : k === 'E' ? RE : 0));

  const TOP = H - 0.06;              // coping top sits at h
  const SLAB0 = TOP - 0.5;           // underside of the roof slab / top of the upper louver band
  const FL2 = 3.75;                  // second floor level
  const B = 3.6;                     // solid pale end bay length on louvered faces (ground-side.jpg)

  // Sunken plinth (5 cm proud of the walls) and the inset wall core.
  prism(shapeOf(offsetRing(E.map(() => -0.05))), -0.8, 0.12, C.base);
  prism(shapeOf(offsetRing(inset)), 0.1, SLAB0, C.wall);
  // Roof slab over the whole footprint (overhangs the louver recesses), coping ring and membrane.
  prism(shapeOf(P), SLAB0, TOP - 0.12, C.wall);
  const cop = shapeOf(offsetRing(E.map(() => -0.06)));
  cop.holes.push(new THREE.Path(offsetRing(E.map(() => 0.3)).map(([u, v]) => new THREE.Vector2(u, -v))));
  prism(cop, TOP - 0.22, TOP, C.coping);
  prism(shapeOf(offsetRing(E.map(() => 0.3))), TOP - 0.2, TOP - 0.08, C.roof);

  E.forEach((e, i) => {
    const d = inset[i];
    if (!d) return;
    const prev = (i + N - 1) % N, next = (i + 1) % N;
    const s0 = convexAt(i) ? inset[prev] : 0;
    const s1 = e.L + (!convexAt(next) ? inset[next] : 0);
    const dIn = -d - 0.05;

    if (kind[i] === 'E') {
      // Pale end wall with the recessed glass entry at its north corner (ring 2 end), as in ground-side.jpg.
      const dA = Math.max(s0, 0), dB = e.L - 0.3, doorA = dB - 2.4, DH = 2.75;
      ebox(e, s0, s1, dIn, 0, DH, SLAB0, C.wall);
      ebox(e, s0, doorA, dIn, 0, 0.1, DH, C.wall);
      ebox(e, dB, s1, dIn, 0, 0.1, DH, C.wall);
      ebox(e, doorA, dB, -d + 0.02, -d + 0.07, 0.12, DH - 0.05, '#93a5aa', 0, 0.7);  // light glass doors at the back
      for (const s of [doorA + 0.05, doorA + 0.8, dB - 0.8, dB - 0.05]) ebox(e, s - 0.05, s + 0.05, -d + 0.05, -d + 0.12, 0.12, DH - 0.05, C.door);
      for (const y of [0.12, DH - 0.6, DH - 0.15]) ebox(e, doorA, dB, -d + 0.05, -d + 0.11, y, y + 0.1, C.door);
      ebox(e, doorA + 0.55, doorA + 0.85, 0, 0.12, DH + 0.85, DH + 1.15, '#8a7a4c');  // small wall lamp
      // Flush service door near the south corner, and the small louvered vent high on the wall.
      ebox(e, dA + 1.0, dA + 2.2, 0, 0.03, 0.12, 2.2, C.door);
      ebox(e, dA + 1.15, dA + 1.75, 0, 0.04, TOP - 1.6, TOP - 0.75, C.vent);
      for (let y = TOP - 1.5; y < TOP - 0.8; y += 0.16) ebox(e, dA + 1.15, dA + 1.75, 0.04, 0.07, y, y + 0.06, C.wallShade);
      return;
    }

    // Louvered long face: solid end bays, recessed ribbon windows, two bands of dark sloped sunshade slats.
    const bay = Math.min(B, (e.L - 2) / 3);
    ebox(e, s0, Math.max(s0 + 0.01, bay), dIn, 0, 0.1, SLAB0, C.wall);
    ebox(e, e.L - bay, s1, dIn, 0, 0.1, SLAB0, C.wall);
    const a = bay, b = e.L - bay;
    if (b - a < 1) return;
    // Recessed infill: ground-floor windows and upper ribbon windows (dark glass, night glow).
    ebox(e, a, b, -d - 0.02, -d + 0.03, 0.6, 1.95, C.glass, 0, 0.6);
    ebox(e, a, b, -d - 0.02, -d + 0.03, FL2 + 0.3, SLAB0 - 1.15, C.glass, 0, 0.6);
    const n = Math.max(1, Math.round((b - a) / 1.6));
    for (let k = 1; k < n; k++) {
      const s = a + (k * (b - a)) / n;
      ebox(e, s - 0.05, s + 0.05, -d + 0.03, -d + 0.08, 0.6, 1.95, C.mullion);
      ebox(e, s - 0.05, s + 0.05, -d + 0.03, -d + 0.08, FL2 + 0.3, SLAB0 - 1.15, C.mullion);
    }
    // Dark backing behind both louver bands, 2 cm proud of the recessed wall.
    ebox(e, a, b, -d - 0.02, -d + 0.02, SLAB0 - 1.15, SLAB0, C.backing);
    ebox(e, a, b, -d - 0.02, -d + 0.02, 1.95, FL2 + 0.3, C.backing);
    // Sunshade slats: outer edge 5 cm past the footprint line, tilted down-out (ground-side.jpg).
    const slat = (yc) => ebox(e, a, b, -0.55, 0.05, yc - 0.03, yc + 0.03, C.louver, 0.45);
    for (let y = SLAB0 - 0.15; y > SLAB0 - 1.25; y -= 0.25) slat(y);        // upper band (top of the upper floor)
    for (let y = FL2 + 0.1; y > 2.0; y -= 0.25) slat(y);                     // lower band (slab and ground-floor head)
    // Thin end hangers where the slats meet the solid bays.
    for (const s of [a + 0.03, b - 0.03]) {
      ebox(e, s - 0.03, s + 0.03, -0.6, 0.02, SLAB0 - 1.35, SLAB0, C.louver);
      ebox(e, s - 0.03, s + 0.03, -0.6, 0.02, 1.95, FL2 + 0.2, C.louver);
    }
  });

  // Roof seam between the south wing and the L of the north and east wings (administration.jpg): a raised coping
  // strip along the line through the court's inner corner (ring 9) to the east wall.
  const inner = E.find(e => e.L > 24 && e.L < 28);
  const eastE = E.find(e => e.L > 50 && Math.abs(e.out[0] - 1) < 0.15);
  if (inner && eastE) {
    const v = inner.b[1], du = eastE.b[0] - eastE.a[0], dv = eastE.b[1] - eastE.a[1];
    const uEast = eastE.a[0] + du * (v - eastE.a[1]) / dv;
    const g = new THREE.BoxGeometry(uEast + 0.04 - inner.b[0], 0.16, 0.3);
    g.translate((uEast + 0.04 + inner.b[0]) / 2, TOP - 0.1, v);
    push(g, C.coping);
    // A solid pale pier on the east face where the two blocks meet.
    const sAt = (v - eastE.a[1]) / eastE.t[1];
    ebox(eastE, sAt - 0.6, sAt + 0.6, -R - 0.05, 0.08, 0.1, SLAB0, C.wall);
  }

  const cleaned = parts.map(g => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    if (ng.attributes.normal) ng.deleteAttribute('normal');
    return ng;
  });
  const geo = mergeGeometries(cleaned, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -theta;
  return mesh;
}
