// landmarks/dudley_moorhead_hall.js: Dudley Moorhead Hall (DMH) & Instructional Resource Center (IRC), OSM w25774770.
//
// The OSM footprint is one C-shaped ring: a west wing, a north wing and a south wing around an open court that opens
// to the east. The court lies outside the ring, so it stays ground. The DMH/IRC boundary is the line of the west
// wing's court face (ring vertex (-226.7, -112.5)) carried straight across the south wing to its outer wall. West of
// it is DMH (Wave 1); east of it is the Richard B. Lewis Instructional Resource Center (IRC, Wave 11).
//
// DMH from the photos in data-images/main-campus/DMH/:
//   ground-front.jpg  three storeys of ochre-tan stucco; ribbon windows with orange-brown frames; a pale horizontal
//                     louvre sunshade over each window row; the NW stair bay projects from the west wing face, with a
//                     tall glazed strip over a double door at its south end.
//   dudley-moorhead-hall.jpg (overhead)  C plan open to the east; striped sunshade bands on the west face, the
//                     north wing's court face and the west wing's south end; flat roofs.
//
// IRC from photos + cached 2020 USGS LiDAR:
//   data-images/main-campus/IRC/instructional-resource-center.jpg (overhead)  three-storey south wing with recessed
//                     south-west notch between DMH and IRC, pale projecting horizontal floor-slab bands and south cheek
//                     walls, pale east stair tower, and a west-central rooftop mechanical penthouse box.
//   SJSU Campus Map photo (assets.concept3d.com/assets/2189/SJSU_Campus_Photos_for_Interactive_Map00144_6a8bc9fc601ec.jpeg,
//                     17 Jun 2025, south face looking WNW): recessed ochre-tan stucco behind pale cream concrete floor
//                     slabs (3 storeys) and full-height end cheek walls (with paired vertical pipes on the east cheek);
//                     full-width 3rd-floor ribbon windows + slatted louvre hood; partial central-east 2nd-floor ribbon
//                     windows + louvre hood on dark brackets; blank east ground-floor studio wall with a short
//                     central-west ground-floor window band + louvre hood.
//   SJSU Campus Map photo (assets.concept3d.com/assets/2189/DSC_6742_67c7640c1919a.jpg, 28 Feb 2025, NE corner looking
//                     SW across courtyard): pale cream concrete slabs wrapping around IRC's NE corner over recessed
//                     ochre-tan stucco; 2nd & 3rd floor pale-framed ribbon windows on north & east faces (no louvres);
//                     confirmed ground-floor glazed storefront entrance on the east face north of the stair tower;
//                     pale cream east stair tower with a 3-storey open/glazed railed stair bay on its north return;
//                     solid ground-floor north wall near NE corner with IRC lettering and recessed glazing further west.
//   USGS 2020 LiDAR:  IRC main roof & east stair tower 10.65 m (matching DMH 10.66 m, H = 10.81 m); floor slabs at
//                     3.55 m and 7.10 m; rooftop penthouse u = -3.4..10.7, v = 18.0..27.3 at 14.26 m (vent peak 15.57 m);
//                     south-west notch empty at u = -9..-6, v = 24.5..31.3.
//   Inferred:         east and south faces of the east stair tower are left plain pale cream (no close ground photo
//                     seen); double-door glazing inside the recessed south-west notch follows the mapped walkway & blue
//                     accessible route.
// All sizes come from the footprint, building.h, and 2020 LiDAR; the photos give proportions and details.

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
    wall: '#d6b58e',      // DMH ochre-tan stucco (ground-front.jpg)
    coping: '#e0c39e',    // DMH parapet cap
    frame: '#9a5a36',     // DMH orange-brown window frames and mullions (ground-front.jpg)
    shade: '#ddd9ce',     // pale louvre sunshades (ground-front.jpg & IRC south photo)
    door: '#c3c6c8',      // brushed-metal double door
    canopy: '#4a4440',    // dark entry canopy / sunshade brackets
    ircWall: '#cb9e74',   // IRC warm ochre-tan recessed stucco (2025 SJSU photos)
    ircCream: '#e4ddd1',  // IRC pale cream concrete floor slabs, cheek walls & east stair tower
    ircFrame: '#d2cec6',  // IRC pale silver-white upper window mullions
    ircDark: '#7b4c34',   // IRC dark bronze ground-floor window & storefront frames
    ircRail: '#6e6a64',   // IRC east stair bay horizontal metal railings
    pentWall: '#cfc8bc',  // IRC rooftop mechanical penthouse walls
    pentVent: '#5a5652',  // penthouse intake louvre recess & exhaust cap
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
  const dmhSeam = iCorner; // edge index of the seam in dmhRing (corner -> pCross)

  // IRC notched outer outline (SW entry notch u = uB..-5.0, v = 24.8..31.35 confirmed by overhead + LiDAR)
  const uNotch = -5.0, vNotch = 24.8;
  const vSouthAt = u => pA[1] + (pB[1] - pA[1]) * ((u - pA[0]) / (pB[0] - pA[0]));
  const ircRing = [
    ...R.slice(iCorner, N),
    [uNotch, vSouthAt(uNotch)],
    [uNotch, vNotch],
    [uB, vNotch],
  ];
  const ircSeam = ircRing.length - 1; // edge index of the seam in ircRing ([uB, vNotch] -> R[iCorner])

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
  // Axis-aligned box in the local (u, v) campus-grid frame.
  const ubox = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    if (u1 - u0 < 0.005 || yB - yA < 0.005 || v1 - v0 < 0.005) return;
    const g = new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0);
    g.translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2);
    push(g, col, glow);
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

  // ---- DMH base course, walls, parapets and roofs (Wave 1, preserved intact) ----
  prism(offset(dmhRing, i => (i === dmhSeam ? 0 : 0.06)), -0.9, PLINTH, palette.base);
  const shell = (pts, seam, wallCol, capCol) => {
    prism(pts, PLINTH, ROOF, wallCol);
    // Parapet cap 4 cm proud of the wall, except along the seam, where the two shells meet flush.
    const outer = offset(pts, i => (i === seam ? 0 : 0.04));
    prism(outer, ROOF, H, capCol, offset(pts, -0.30));
    prism(offset(pts, -0.28), ROOF - 0.02, ROOF + 0.04, palette.roof); // its edge hides inside the parapet
  };
  shell(dmhRing, dmhSeam, C.wall, C.coping);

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

  // ---- IRC (Instructional Resource Center, south wing of w25774770, Wave 11) ----
  // LiDAR-verified floor slabs at y = 3.55 m and 7.10 m, main roof at 10.65 m (H = 10.81 m), penthouse at 14.26 m.
  {
    const vN = 12.50, vS = 31.34;        // outer overhang lines (north court & south facade)
    const uE = 25.51, uBayE = 29.48;     // east main overhang & east stair tower outer face
    const vBayN = 20.65, vBayS = 29.49;  // east stair tower north & south lines
    const recN = 1.10, recS = 0.90;      // stucco recess behind cantilevered slabs (LiDAR: ~1.2m N/E, ~1.0m S)
    const vNWall = vN + recN;            // 13.60: recessed IRC north (court) stucco face
    const vSWall = vS - recS;            // 30.44: recessed IRC south stucco face
    const uEWall = uE - recN;            // 24.41: recessed IRC east stucco face (north of stair tower)
    const uCheekW = uNotch + 0.56;       // -4.44: inner face of west cheek wall on south facade
    const uCheekE = uE - 0.58;           // 24.93: inner face of east cheek wall on south facade

    const slab2A = 3.38, slab2B = 3.62;  // 2nd floor pale cream slab overhang (24 cm sleek cantilever)
    const slab3A = 6.93, slab3B = 7.17;  // 3rd floor pale cream slab overhang
    const roofSlabA = 10.38, roofSlabB = 10.54;

    // 1. Recessed main IRC warm ochre-tan stucco core + sunken base course
    const ircCore = [
      [uB, vNWall],
      [uEWall, vNWall],
      [uEWall, vBayN],
      [uE, vBayN],
      [uE, vBayS],
      [uCheekE, vBayS],
      [uCheekE, vSWall],
      [uNotch, vSWall],
      [uNotch, vNotch],
      [uB, vNotch],
    ];
    prism(offset(ircCore, i => (i === ircCore.length - 1 ? 0 : 0.04)), -0.9, PLINTH, palette.base);
    prism(ircCore, PLINTH, roofSlabA, C.ircWall);

    // Flat entry paving pad inside the recessed SW notch
    ubox(uB, uNotch, -0.6, 0.04, vNotch, vS, palette.base);

    // 2. East projecting stair tower (pale cream stucco, full height, matching 2025 photo & overhead)
    ubox(uE, uBayE, -0.9, PLINTH, vBayN, vBayS, palette.base);
    ubox(uE, uBayE, PLINTH, roofSlabA, vBayN, vBayS, C.ircCream);

    // 3. Full-height pale cream concrete end cheek walls framing the south facade (2025 south photo)
    ubox(uNotch, uCheekW, -0.9, PLINTH, vSWall, vS, palette.base);
    ubox(uNotch, uCheekW, PLINTH, roofSlabA, vSWall, vS, C.ircCream);
    ubox(uCheekE, uE, -0.9, PLINTH, vBayS, vS, palette.base);
    ubox(uCheekE, uE, PLINTH, roofSlabA, vBayS, vS, C.ircCream);
    // Paired vertical rainwater/utility pipes on outer east face of east cheek wall (2025 south photo)
    ubox(uE, uE + 0.13, -0.5, roofSlabA, 30.72, 30.85, C.pentWall);
    ubox(uE, uE + 0.13, -0.5, roofSlabA, 30.98, 31.11, C.pentWall);
    for (const y of [2.4, 5.6, 8.8]) ubox(uE, uE + 0.16, y, y + 0.08, 30.68, 31.15, C.ircRail);

    // 4. Projecting pale cream horizontal concrete floor-slab ledges (2nd & 3rd floor)
    for (const [yA, yB] of [[slab2A, slab2B], [slab3A, slab3B]]) {
      // North court overhang + wrapping east overhang (abutting stair tower cleanly at vBayN)
      ubox(uB, uE, yA, yB, vN, vNWall, C.ircCream);
      ubox(uEWall, uE, yA, yB, vNWall, vBayN, C.ircCream);
      // South facade overhang spanning cleanly between west & east cheek walls
      ubox(uCheekW, uCheekE, yA, yB, vSWall, vS, C.ircCream);
    }

    // 5. Continuous IRC roof slab, pale cream parapet rim & flat roof membrane (over entire ircRing)
    const roofOuter = offset(ircRing, i => (i === ircSeam ? 0 : 0.04));
    prism(ircRing, roofSlabA, roofSlabB, C.ircCream);
    prism(roofOuter, roofSlabB, H, C.ircCream, offset(ircRing, -0.32));
    prism(offset(ircRing, -0.30), roofSlabB, roofSlabB + 0.06, palette.roof);

    // Helper: recessed ribbon window on a south (+v) or north (-v) wall
    const hWindow = (uA, uB0, yS, yH, vFace, dir, frameCol, bayW = 1.45, transom = true) => {
      const s = dir; // +1 for south (+v outward), -1 for north (-v outward)
      const v0 = Math.min(vFace, vFace + s * 0.05), v1 = Math.max(vFace, vFace + s * 0.05);
      ubox(uA, uB0, yS, yH, v0, v1, palette.glass, 0.48);
      const fv0 = Math.min(vFace, vFace + s * 0.09), fv1 = Math.max(vFace, vFace + s * 0.09);
      ubox(uA - 0.05, uB0 + 0.05, yS - 0.08, yS, fv0, fv1, frameCol); // sill
      ubox(uA - 0.05, uB0 + 0.05, yH, yH + 0.07, fv0, fv1, frameCol); // head
      if (transom) {
        const yt = yS + (yH - yS) * 0.66;
        ubox(uA, uB0, yt - 0.035, yt + 0.035, fv0, fv1, frameCol);
      }
      const bays = Math.max(1, Math.round((uB0 - uA) / bayW)), step = (uB0 - uA) / bays;
      for (let i = 0; i <= bays; i++) {
        const u = uA + i * step;
        ubox(u - 0.04, u + 0.04, yS, yH, fv0, fv1, frameCol);
      }
    };

    // Helper: slatted horizontal sunshade louvre hood projecting south (+v) from vSWall (2025 south photo)
    const southLouvre = (uA, uB0, yA, blades) => {
      const dy = 0.15, topY = yA + (blades - 1) * dy + 0.065;
      for (let i = 0; i < blades; i++) {
        const y = yA + i * dy;
        ubox(uA - 0.06, uB0 + 0.06, y, y + 0.06, vSWall + 0.12, vSWall + 0.78, C.shade);
      }
      // Slim dark charcoal end cheek plates & intermediate outrigger brackets flush with blade band
      const nb = Math.max(2, Math.round((uB0 - uA) / 4.5));
      for (let i = 0; i <= nb; i++) {
        const u = uA + (i * (uB0 - uA)) / nb;
        const hw = (i === 0 || i === nb) ? 0.04 : 0.025;
        ubox(u - hw, u + hw, yA, topY, vSWall, vSWall + 0.79, C.canopy);
      }
    };

    // 6. South facade openings & louvres (exact asymmetric layout from 2025 south photo)
    // 3rd floor: full-width ribbon windows tucked under roof slab + full-width slatted louvre hood
    hWindow(uCheekW + 0.35, uCheekE - 0.35, 8.05, roofSlabA - 0.08, vSWall, 1, C.ircFrame, 1.4);
    southLouvre(uCheekW + 0.28, uCheekE - 0.28, 9.35, 6);
    // 2nd floor: partial central-east ribbon windows + louvre hood (solid tan stucco piers at east & west ends)
    hWindow(1.5, 22.1, 4.48, 6.48, vSWall, 1, C.ircFrame, 1.4);
    southLouvre(1.42, 22.18, 5.56, 6);
    // 1st floor: solid windowless studio wall on east half (11.4..24.93); short central-west window band + louvre hood
    hWindow(2.0, 11.2, 1.00, 2.75, vSWall, 1, C.ircDark, 1.3, false);
    southLouvre(1.92, 11.28, 2.24, 5);

    // 7. North (court-facing) facade openings (2025 NE photo — tucked right under slabs, no external louvres)
    // 3rd & 2nd floor ribbon windows leaving the ~2 m solid stucco NE corner pier
    hWindow(uB + 1.2, uEWall - 1.9, 8.15, roofSlabA - 0.06, vNWall, -1, C.ircFrame, 1.5);
    hWindow(uB + 1.2, uEWall - 1.9, 4.65, slab3A - 0.06, vNWall, -1, C.ircFrame, 1.5);
    // 1st floor: solid tan wall near NE corner (14.5..24.41, building lettering zone), recessed glazing further west
    hWindow(uB + 1.4, 14.0, 0.90, slab2A - 0.12, vNWall, -1, C.ircDark, 1.6, true);
    // Subtle raised silver-grey plaque bar representing the "RICHARD B. LEWIS / INSTRUCTIONAL RESOURCES CENTER" lettering
    ubox(16.4, 22.6, 2.08, 2.22, vNWall - 0.04, vNWall, C.ircFrame);
    ubox(16.4, 21.6, 1.84, 1.96, vNWall - 0.04, vNWall, C.ircFrame);

    // 8. East main facade (north of stair tower, u = uEWall, v = vNWall..vBayN) — CONFIRMED ENTRANCE (2025 NE photo)
    const eWindow = (vA, vB, yS, yH, frameCol, bayW = 1.35) => {
      ubox(uEWall, uEWall + 0.05, yS, yH, vA, vB, palette.glass, 0.5);
      ubox(uEWall, uEWall + 0.09, yS - 0.08, yS, vA - 0.05, vB + 0.05, frameCol);
      ubox(uEWall, uEWall + 0.09, yH, yH + 0.06, vA - 0.05, vB + 0.05, frameCol);
      const yt = yS + (yH - yS) * 0.66;
      ubox(uEWall, uEWall + 0.09, yt - 0.035, yt + 0.035, vA, vB, frameCol);
      const bays = Math.max(1, Math.round((vB - vA) / bayW)), step = (vB - vA) / bays;
      for (let i = 0; i <= bays; i++) {
        const v = vA + i * step;
        ubox(uEWall, uEWall + 0.09, yS, yH, v - 0.04, v + 0.04, frameCol);
      }
    };
    eWindow(vNWall + 0.9, vBayN - 0.55, 8.15, roofSlabA - 0.06, C.ircFrame, 1.3);
    eWindow(vNWall + 0.9, vBayN - 0.55, 4.65, slab3A - 0.06, C.ircFrame, 1.3);
    // Ground-floor east storefront glazed entrance with double doors under the 2nd-floor slab overhang
    {
      const vA = vNWall + 0.85, vB = vBayN - 0.4, vm = (vA + vB) / 2;
      ubox(uEWall, uEWall + 0.06, 0.04, slab2A - 0.08, vA, vB, palette.glass, 0.55);
      ubox(uEWall, uEWall + 0.10, slab2A - 0.12, slab2A, vA - 0.06, vB + 0.06, C.ircDark); // header
      ubox(uEWall, uEWall + 0.10, 2.38, 2.48, vA, vB, C.ircDark);                         // door transom bar
      for (const v of [vA, vm - 0.95, vm, vm + 0.95, vB]) {
        ubox(uEWall, uEWall + 0.10, 0.04, slab2A - 0.08, v - 0.05, v + 0.05, C.ircDark);
      }
      // Double doors with brushed-metal kickplates & mid push bars
      ubox(uEWall + 0.04, uEWall + 0.11, 0.04, 0.35, vm - 0.90, vm - 0.04, C.door);
      ubox(uEWall + 0.04, uEWall + 0.11, 0.04, 0.35, vm + 0.04, vm + 0.90, C.door);
      ubox(uEWall + 0.06, uEWall + 0.12, 1.05, 1.14, vm - 0.88, vm - 0.08, C.door);
      ubox(uEWall + 0.06, uEWall + 0.12, 1.05, 1.14, vm + 0.08, vm + 0.88, C.door);
      // Entry threshold pad under overhang
      ubox(uEWall, uE + 0.2, -0.5, 0.04, vNWall, vBayN, palette.base);
    }

    // 9. East stair tower north return: 3-storey vertical glazed & railed stair bay (2025 NE photo)
    {
      const uSA = uE + 0.65, uSB = uBayE - 0.65, uSm = (uSA + uSB) / 2;
      ubox(uSA, uSB, 0.04, roofSlabA - 0.08, vBayN - 0.06, vBayN, palette.glass, 0.45);
      // Outer surround & vertical center divider
      ubox(uSA - 0.08, uSA, 0.04, roofSlabA - 0.02, vBayN - 0.10, vBayN, C.ircRail);
      ubox(uSB, uSB + 0.08, 0.04, roofSlabA - 0.02, vBayN - 0.10, vBayN, C.ircRail);
      ubox(uSm - 0.04, uSm + 0.04, 0.04, roofSlabA - 0.08, vBayN - 0.10, vBayN, C.ircRail);
      ubox(uSA - 0.08, uSB + 0.08, roofSlabA - 0.12, roofSlabA - 0.02, vBayN - 0.10, vBayN, C.ircRail);
      // Intermediate concrete landing slabs & pale metal guardrails visible at 2nd & 3rd floor
      for (const [sA, sB] of [[slab2A, slab2B], [slab3A, slab3B]]) {
        ubox(uSA - 0.04, uSB + 0.04, sA, sB, vBayN - 0.12, vBayN, C.ircCream);
        ubox(uSA, uSB, sB, sB + 0.98, vBayN - 0.09, vBayN - 0.05, C.pentWall);
        ubox(uSA, uSB, sB + 0.94, sB + 1.02, vBayN - 0.13, vBayN - 0.03, C.ircRail);
        ubox(uSA, uSB, sB + 0.46, sB + 0.52, vBayN - 0.12, vBayN - 0.04, C.ircRail);
      }
      // Ground-floor stair exit door
      ubox(uSA + 0.12, uSm - 0.06, 0.04, 2.35, vBayN - 0.10, vBayN - 0.04, C.door);
      ubox(uSm + 0.06, uSB - 0.12, 0.04, 2.35, vBayN - 0.10, vBayN - 0.04, C.door);
      ubox(uSA - 0.08, uSB + 0.08, 2.35, 2.48, vBayN - 0.30, vBayN, C.canopy);
    }

    // 10. South-west notch entrance at v = vNotch (follows mapped walkway & accessible route)
    {
      const uDA = uB + 0.35, uDB = uNotch - 0.35, uDm = (uDA + uDB) / 2;
      ubox(uDA, uDB, 0.04, 2.65, vNotch, vNotch + 0.06, palette.glass, 0.55);
      ubox(uDA - 0.06, uDB + 0.06, 2.62, 2.74, vNotch, vNotch + 0.10, C.ircDark);
      ubox(uDA - 0.06, uDA, 0.04, 2.65, vNotch, vNotch + 0.10, C.ircDark);
      ubox(uDB, uDB + 0.06, 0.04, 2.65, vNotch, vNotch + 0.10, C.ircDark);
      ubox(uDA + 0.10, uDm - 0.03, 0.04, 2.30, vNotch + 0.05, vNotch + 0.11, C.door);
      ubox(uDm + 0.03, uDB - 0.10, 0.04, 2.30, vNotch + 0.05, vNotch + 0.11, C.door);
      ubox(uDA - 0.15, uDB + 0.15, 2.74, 2.90, vNotch, vNotch + 0.55, C.canopy);
    }

    // 11. Rooftop mechanical penthouse box (2020 LiDAR: u = -3.4..10.7, v = 18.0..27.3, top 14.26 m; overhead)
    {
      const pu0 = -3.4, pu1 = 10.7, pv0 = 18.0, pv1 = 27.3;
      const pyBase = roofSlabB, pyWall = 14.04, pyTop = 14.30;
      const pentRing = [[pu0, pv0], [pu1, pv0], [pu1, pv1], [pu0, pv1]];
      prism(pentRing, pyBase, pyWall, C.pentWall);
      prism(offset(pentRing, 0.05), pyWall, pyTop, C.ircCream, offset(pentRing, -0.25));
      prism(offset(pentRing, -0.23), pyWall, pyWall + 0.08, palette.roof);
      // Recessed mechanical louvre grilles on north and east penthouse faces
      ubox(pu0 + 2.2, pu1 - 2.2, 11.3, 13.2, pv0 - 0.05, pv0, C.pentVent);
      ubox(pu1, pu1 + 0.05, 11.3, 13.2, pv0 + 1.8, pv1 - 1.8, C.pentVent);
      for (let y = 11.5; y <= 13.05; y += 0.25) {
        ubox(pu0 + 2.25, pu1 - 2.25, y, y + 0.07, pv0 - 0.08, pv0 - 0.02, C.pentWall);
        ubox(pu1 + 0.02, pu1 + 0.08, y, y + 0.07, pv0 + 1.85, pv1 - 1.85, C.pentWall);
      }
      // Small rooftop exhaust stack measured by LiDAR at (u = 10.8, v = 26.3, y = 15.57 m)
      ubox(9.95, 10.65, pyWall, 15.45, 25.85, 26.55, C.pentWall);
      ubox(9.88, 10.72, 15.45, 15.58, 25.78, 26.62, C.pentVent);
    }
  }

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -theta;
  return mesh;
}
