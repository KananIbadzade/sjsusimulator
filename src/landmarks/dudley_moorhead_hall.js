// landmarks/dudley_moorhead_hall.js: Dudley Moorhead Hall (DMH, OSM w25774770).
//
// The OSM footprint is one C-shaped ring: a west wing, a north wing and a south wing around an open court that opens
// to the east. The court lies outside the ring, so it stays ground. The south wing is the Instructional Resource
// Center (IRC, a later wave). The DMH/IRC boundary is the line of the west wing's court face (ring vertex
// (-226.7, -112.5)) carried straight across the south wing to its outer wall. West of it is DMH; east of it is a
// plain IRC shell (palette walls, flat roof, base course) at the extrusion's height, with no IRC detail.
//
// DMH from the photos in data-images/main-campus/DMH/:
//   ground-front.jpg  three storeys of ochre-tan stucco; ribbon windows with orange-brown frames; a pale horizontal
//                     louvre sunshade over each window row; the NW stair bay projects from the west wing face, with a
//                     tall glazed strip over a double door at its south end.
//   dudley-moorhead-hall.jpg (overhead)  C plan open to the east; striped sunshade bands on the west face, the
//                     north wing's court face and the west wing's south end; flat roofs.
// All sizes come from the footprint and building.h; the photos give only proportions.

export default function dudleyMoorheadHall({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base, H = building.h || 11;
  const ring = building.rings[0];

  // Campus-grid frame from the longest footprint edge (the north wing's outer wall).
  let best = 0, theta = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > best) { best = L; theta = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  const cT = Math.cos(theta), sT = Math.sin(theta);
  const R = ring.map(([x, z]) => { const dx = x - cx, dz = z - cz; return [dx * cT + dz * sT, -dx * sT + dz * cT]; });

  const C = {
    wall: '#d6b58e',   // ochre-tan stucco (ground-front.jpg)
    coping: '#e0c39e', // parapet cap, a shade lighter than the stucco
    frame: '#9a5a36',  // orange-brown window frames and mullions (ground-front.jpg)
    shade: '#ddd9ce',  // pale louvre sunshades (ground-front.jpg)
    door: '#c3c6c8',   // brushed-metal double door (ground-front.jpg)
    canopy: '#4a4440', // dark entry canopy over the door (ground-front.jpg)
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };

  // ---- the DMH / IRC split (see header) ----
  const N = R.length; // 22 points
  const iCorner = 15; // inner court corner of the west and south wings
  const iSouthEnd = N - 1; // last vertex: east end of the south wing's outer wall, which runs back to vertex 0
  const uB = R[iCorner][0];
  const pA = R[iSouthEnd], pB = R[0], k = (uB - pA[0]) / (pB[0] - pA[0]);
  const pCross = [uB, pA[1] + (pB[1] - pA[1]) * k];
  const dmhRing = [...R.slice(0, iCorner + 1), pCross];
  const ircRing = [...R.slice(iCorner, N), pCross];
  const dmhSeam = iCorner; // edge index of the seam in dmhRing (corner -> pCross)
  const ircSeam = ircRing.length - 1; // edge index of the seam in ircRing (pCross -> corner)

  const area = pts => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  // Outward unit normal and unit direction of edge i.
  const edge = (pts, i) => {
    const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], sg = area(pts) > 0 ? 1 : -1;
    return { a, b, L, e, n: [sg * e[1], -sg * e[0]] };
  };
  // Move every edge outward by d(i) (negative = inward) and rejoin neighbouring edges at their intersection.
  const offset = (pts, d) => pts.map((p, i) => {
    const j = (i - 1 + pts.length) % pts.length, E0 = edge(pts, j), E1 = edge(pts, i);
    const d0 = typeof d === 'function' ? d(j) : d, d1 = typeof d === 'function' ? d(i) : d;
    const p0 = [E0.a[0] + E0.n[0] * d0, E0.a[1] + E0.n[1] * d0], p1 = [p[0] + E1.n[0] * d1, p[1] + E1.n[1] * d1];
    const den = E0.e[0] * E1.e[1] - E0.e[1] * E1.e[0];
    if (Math.abs(den) < 1e-6) return p1;
    const t = ((p1[0] - p0[0]) * E1.e[1] - (p1[1] - p0[1]) * E1.e[0]) / den;
    return [p0[0] + E0.e[0] * t, p0[1] + E0.e[1] * t];
  });
  const toShape = pts => {
    const s = new THREE.Shape();
    pts.forEach(([u, v], i) => (i ? s.lineTo(u, -v) : s.moveTo(u, -v)));
    s.closePath();
    return s;
  };
  // Vertical prism of a (u, v) outline from yA to yB; `hole` cuts an inner outline (parapets).
  const prism = (pts, yA, yB, col, hole) => {
    const shape = toShape(pts);
    if (hole) shape.holes.push(new THREE.Path(toShape(hole).getPoints()));
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2).translate(0, yA, 0);
    push(g, col);
  };
  // Box on edge E: t along the edge from its start, s outward from the wall face, y up.
  const ebox = (E, t0, t1, yA, yB, s0, s1, col, glow = 0) => {
    if (t1 - t0 < 0.005 || yB - yA < 0.005 || s1 - s0 < 0.005) return;
    const tm = (t0 + t1) / 2, sm = (s0 + s1) / 2;
    const g = new THREE.BoxGeometry(t1 - t0, yB - yA, s1 - s0);
    g.rotateY(Math.atan2(-E.e[1], E.e[0]));
    g.translate(E.a[0] + E.e[0] * tm + E.n[0] * sm, (yA + yB) / 2, E.a[1] + E.e[1] * tm + E.n[1] * sm);
    push(g, col, glow);
  };

  // ---- heights (fractions of building.h; three storeys from ground-front.jpg) ----
  const PLINTH = 0.35, ROOF = H - 0.4, FH = (H - 0.9 - PLINTH) / 3;

  // ---- base course, walls, parapets and roofs ----
  prism(offset(R, 0.06), -0.9, PLINTH, palette.base); // one base course under the whole footprint, sunk below the pad
  const shell = (pts, seam, wallCol, capCol) => {
    prism(pts, PLINTH, ROOF, wallCol);
    // Parapet cap 4 cm proud of the wall, except along the seam, where the two shells meet flush.
    const outer = offset(pts, i => (i === seam ? 0 : 0.04));
    prism(outer, ROOF, H, capCol, offset(pts, -0.30));
    prism(offset(pts, -0.28), ROOF - 0.02, ROOF + 0.04, palette.roof); // its edge hides inside the parapet
  };
  shell(dmhRing, dmhSeam, C.wall, C.coping);
  shell(ircRing, ircSeam, palette.wall, palette.trim); // IRC: plain shell only (a later wave models it)

  // ---- DMH ribbon windows and sunshades ----
  const ribbon = (E, shades) => {
    const m = 1.2, tA = m, tB = E.L - m;
    if (tB - tA < 2) return;
    const bays = Math.max(1, Math.round((tB - tA) / 1.6)), step = (tB - tA) / bays;
    for (let f = 0; f < 3; f++) {
      const F = PLINTH + f * FH, yS = F + 0.85, yH = F + 2.5;
      ebox(E, tA, tB, yS, yH, -0.02, 0.04, palette.glass, 0.5);
      ebox(E, tA - 0.06, tB + 0.06, yS - 0.08, yS, -0.02, 0.10, C.frame); // sill
      ebox(E, tA - 0.06, tB + 0.06, yH, yH + 0.08, -0.02, 0.08, C.frame); // head
      for (let b = 0; b <= bays; b++) {
        const t = tA + b * step;
        ebox(E, t - 0.045, t + 0.045, yS, yH, -0.02, 0.08, C.frame);
      }
      if (!shades) continue;
      // Louvre band: seven close blades standing off the wall over the window head, on light outriggers.
      for (let s = 0; s < 7; s++) {
        const y = F + 2.34 + s * 0.14;
        ebox(E, tA - 0.1, tB + 0.1, y, y + 0.09, 0.32, 0.72, C.shade);
      }
      const nb = Math.max(1, Math.round((tB - tA) / 5));
      for (let b = 0; b <= nb; b++) {
        const t = tA + (b * (tB - tA)) / nb;
        ebox(E, t - 0.04, t + 0.04, F + 2.3, F + 3.27, 0.0, 0.78, C.shade);
      }
    }
  };
  ribbon(edge(dmhRing, 0), true);         // west wing, outer (west) face: ground-front.jpg
  ribbon(edge(dmhRing, 5), false);        // north wing, outer (north) face: no photo, windows only
  ribbon(edge(dmhRing, 11), true);        // north wing, court face: striped bands in the overhead
  ribbon(edge(dmhRing, 13), true);        // north wing, court face past the 1 m jog
  ribbon(edge(dmhRing, 14), false);       // west wing, court face: not seen in any photo, windows only
  ribbon(edge(dmhRing, dmhSeam + 1), true); // west wing, south end: striped bands in the overhead

  // ---- NW stair bay: tall glazed entrance strip over a double door (ground-front.jpg) ----
  {
    const E = edge(dmhRing, 2); // bay's west face, running north from its south return
    const tA = 0.7, tB = 2.9, yDoor = PLINTH + 2.4, yTop = ROOF - 0.5;
    ebox(E, tA - 0.12, tB + 0.12, PLINTH - 0.05, yTop + 0.12, -0.02, 0.06, C.frame); // frame surround
    ebox(E, tA, tB, yDoor + 0.15, yTop, -0.02, 0.09, palette.glass, 0.6);
    ebox(E, tA, tB, PLINTH, yDoor, -0.02, 0.09, palette.glass, 0.6);
    const rows = 5, rh = (yTop - yDoor - 0.15) / rows;
    for (let r = 0; r <= rows; r++) {
      const y = yDoor + 0.15 + r * rh;
      ebox(E, tA, tB, y - 0.05, y + 0.05, -0.02, 0.13, C.frame);
    }
    ebox(E, (tA + tB) / 2 - 0.05, (tA + tB) / 2 + 0.05, yDoor + 0.15, yTop, -0.02, 0.13, C.frame);
    const dA = tA + 0.2, dB = tB - 0.2, dm = (dA + dB) / 2;
    ebox(E, dA, dm - 0.02, PLINTH, yDoor - 0.15, 0.08, 0.14, C.door);
    ebox(E, dm + 0.02, dB, PLINTH, yDoor - 0.15, 0.08, 0.14, C.door);
    ebox(E, tA - 0.15, tB + 0.15, yDoor, yDoor + 0.15, -0.02, 0.45, C.canopy);
  }

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -theta;
  return mesh;
}
