// landmarks/mlk_library.js: Dr. Martin Luther King, Jr. Library (KING, OSM w25774796).
// Joint SJSU + City of San José 8-story library at 4th & E. San Fernando (Gunnar Birkerts & Anderson Brulé Architects, 2003).
//
// Architectural composition aligned directly to the 19-vertex OSM footprint:
// - Civic granite plinth sunk 0.8 m below building.base across the exact OSM ring.
// - Two parallel 8-story precast & glass tower bars rotated onto the campus/atrium axis (+34.3 deg):
//     * NE Bar (facing Hugh Gillis / Tower Lawn): warm precast panels, stepped blue ribbon windows, flush 4th-floor
//       reading-room ribbon wrapping Vertex 9, bronze brise-soleil louvers on the SSE face, and NW corner glass stair tower.
//     * SW Bar (facing 4th St & Campus Paseo): 8-story louvered & ribbon-glazed tower with recessed ground café canopy
//       on 4th St and full-height 8-story reflective glass curtain wall lining the Campus V-courtyard.
// - Central glass atrium spine joining both bars with a glazed rooftop skylight strip:
//     * NW (4th & San Fernando) iconic slanted diagonal glass sail rising above the 8-story roofline with top truss
//       and recessed dark vertical reveal separating it from the blank North Tower slab.
//     * SE (SJSU Campus Paseo) V-shaped recessed glass atrium with triangular skylight prism & dark bronze cantilevered fascia.
// - Three 4-story street-grid podium volumes (NW open 2-story corner portal at 4th & San Fernando, San Fernando NE wing,
//   and 4th St SW wing) with deeply recessed paired/single punched windows on levels 3-4.
// - Stepped, light-capped rooftop mechanical penthouse and crisp parapet coping.
export default function mlkLibrary({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const y0 = building.base;
  const H = building.h || 33.9; // 33.9 m parapet height (8 main stories)

  // Local 2D vertices relative to box center: P[0..18]
  const P = building.rings[0].map(([x, z]) => [x - cx, z - cz]);

  // Exact architectural axes derived from the OSM ring
  // Rotated atrium axis `a` along 8->9 (NW -> SE), cross axis `b` perpendicular (NE -> SW)
  const aDx = P[9][0] - P[8][0], aDz = P[9][1] - P[8][1], aLen = Math.hypot(aDx, aDz) || 1;
  const ax = aDx / aLen, az = aDz / aLen;
  const bx = -az, bz = ax; // +90 deg in (x, z) -> points SW across the atrium

  const toPQ = ([x, z]) => [x * ax + z * az, x * bx + z * bz];
  const fromPQ = (p, q) => [p * ax + q * bx, p * az + q * bz];
  const PQ = P.map(toPQ);

  // Palette researched from ground-level photos of SJSU MLK Library (natural Silicon Valley daylight)
  const C = {
    precast: '#dedad0',      // warm pale limestone-grey precast panels
    precastAlt: '#d4cfc4',   // slightly shaded precast reveal / alternate panel
    precastDark: '#c5bfb3',  // recessed jambs / piers / base trim
    plinth: '#b8b2a7',       // granite civic plinth & corner entrance steps
    bronze: '#665d53',       // anodized architectural bronze spandrel bands & campus fascia
    bronzeDark: '#4d453d',   // deep bronze sunshade louver blades & soffits
    terracotta: '#8e4b3c',   // warm red-brown ground accent wall on campus SW base
    glassBright: '#5482a0',  // sunlit blue-silver atrium sail, stair tower & 4th-floor ribbon
    glassSky: '#6394b2',     // luminous campus skylight prism & roof atrium skylight
    glassCurtain: '#416c87', // 8-story campus atrium curtain wall glass
    glassLobby: '#335968',   // greenish-teal recessed 2-story corner lobby glass
    glassDeep: '#2b4354',    // dark recessed ribbon & punched window glazing
    mullion: '#d2d9df',      // bright silver-aluminum curtain wall mullions & sail truss
    coping: '#505559',       // crisp dark metal parapet coping & window frames
    roof: '#b1aea6',         // light architectural gravel/membrane roof deck
    penthouse: '#cbc8c0',    // light recessed mechanical penthouse enclosure
    pentLouver: '#8c9196',   // mechanical penthouse acoustic louver screen
    signBand: '#ece9e1',     // crisp subtle lettering frieze on campus bronze fascia
  };

  // Caret Plaza / south plaza fixtures (photos: Commons Mlkjl.jpg, "080 (2)", user photos 1 & 6)
  C.brick = '#a2523f';       // warm red-brown brick screen & planter walls left of the campus doors
  C.brickDark = '#7f3c31';   // darker brick square panel at the entrance end of the screen wall
  C.capstone = '#e4dfd4';    // pale cast-stone coping on brick walls
  C.prismGlass = '#86a9be';  // sky-reflecting glass of the hipped entrance prism & plaza pyramids
  C.benchStone = '#c9c4ba';  // pale granite plaza bench blocks
  C.benchTop = '#77706a';    // darker honed granite bench tops
  C.lampMetal = '#293a43';   // campus lamp posts (matches street_props.js)
  C.lampGold = '#e5a823';
  C.lampGlobe = '#fff2ca';
  C.bamboo = '#5d8a3f';      // clumping bamboo in the walled plaza bed

  const parts = [];
  const add = (geo, col, glow) => parts.push(paint(geo, col, glow ?? (col === C.glassLobby ? 0.48 : col === C.glassDeep ? 0.28 : 0)));

  // Extrude a 2D polygon in local (x, z) from yMin to yMax (guaranteed outward normals)
  function extrudePoly(pts, yMin, yMax, col) {
    if (pts.length < 3 || yMax <= yMin) return;
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], -pts[i][1]);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: yMax - yMin, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, yMin, 0);
    add(geo, col);
  }

  // Oriented box aligned to edge A->B:
  // u0..u1 along A->B (m), yMin..yMax vertical (m), d0..d1 along outward normal n=(dz/L, -dx/L) (m)
  function edgeBox(A, B, u0, u1, yMin, yMax, d0, d1, col) {
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz);
    if (L < 0.05 || u1 <= u0 || yMax <= yMin || d1 <= d0) return;
    const tx = dx / L, tz = dz / L;
    const nx = tz, nz = -tx; // outward normal for CW-in-(x,z) OSM outer ring
    const w = u1 - u0, h = yMax - yMin, d = d1 - d0;
    const um = (u0 + u1) * 0.5, ym = (yMin + yMax) * 0.5, dm = (d0 + d1) * 0.5;
    const mx = A[0] + tx * um + nx * dm;
    const mz = A[1] + tz * um + nz * dm;
    const g = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(tx, 0, tz),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-nx, 0, -nz)
    );
    g.applyMatrix4(mat);
    g.translate(mx, ym, mz);
    add(g, col);
  }

  // Axis-aligned box in rotated atrium (p, q) space
  function pqBox(p0, p1, q0, q1, yMin, yMax, col) {
    if (p1 <= p0 || q1 <= q0 || yMax <= yMin) return;
    const w = p1 - p0, h = yMax - yMin, d = q1 - q0;
    const pm = (p0 + p1) * 0.5, qm = (q0 + q1) * 0.5, ym = (yMin + yMax) * 0.5;
    const [mx, mz] = fromPQ(pm, qm);
    const g = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(ax, 0, az),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-bx, 0, -bz)
    );
    g.applyMatrix4(mat);
    g.translate(mx, ym, mz);
    add(g, col);
  }

  // Thin square beam between two local 3D points [x, y, z]
  function beam(A, B, w, col) {
    const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
    const len = d.length();
    if (len < 0.02) return;
    const g = new THREE.BoxGeometry(w, w, len);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()));
    g.translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
    add(g, col);
  }

  // Flat triangles [[a, b, c], ...] wound so each faces away from the interior point `inside`
  function addFacets(tris, inside, col) {
    const pos = [];
    for (const [a, b, c] of tris) {
      const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        .cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
      const out = n.x * (a[0] - inside[0]) + n.y * (a[1] - inside[1]) + n.z * (a[2] - inside[2]);
      pos.push(...a, ...(out >= 0 ? b : c), ...(out >= 0 ? c : b));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    add(g, col);
  }

  // Helper: dark metal parapet coping cap running along an edge A->B
  function addCoping(A, B, yTop, inset = 0.45, thick = 0.24, proud = 0.08) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    edgeBox(A, B, -proud, L + proud, yTop, yTop + thick, -inset, proud, C.coping);
  }

  // Helper: subtle architectural horizontal panel-joint reveals along a precast facade
  function addPanelJoints(A, B, u0, u1, ys) {
    for (const y of ys) edgeBox(A, B, u0, u1, y - 0.05, y + 0.05, 0.0, 0.04, C.precastDark);
  }

  // Helper: Birkerts stepped ribbon window + bronze spandrel band + optional projecting brise-soleil louvers
  // Matches the iconic MLK Library facade rhythm seen in photos (levels 2,3,5,6,7,8 + flush 4th floor)
  function addTowerFacade(A, B, opts = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const u0 = opts.u0 ?? 1.5;
    const u1 = opts.u1 ?? (L - 1.5);
    const span = u1 - u0;
    if (span < 3) return;
    const louvers = opts.louvers ?? false;
    const flush4 = opts.flush4 ?? true;
    const flush4U0 = opts.flush4U0 ?? u0;
    const flush4U1 = opts.flush4U1 ?? u1;
    const lowFloors = opts.lowFloors ?? [1, 2]; // 0-indexed: 1=Floor2, 2=Floor3
    const highFloors = opts.highFloors ?? [4, 5, 6, 7]; // Floors 5,6,7,8
    const floorY = [0.35, 5.1, 9.1, 13.1, 17.3, 21.3, 25.3, 29.3];
    const floorH = [4.75, 4.0, 4.0, 4.2, 4.0, 4.0, 4.0, 4.0];

    // Floor 4: iconic continuous flush blue-glass reading-room ribbon
    if (flush4) {
      const y4 = floorY[3], h4 = floorH[3];
      edgeBox(A, B, flush4U0, flush4U1, y4 + 0.45, y4 + h4 - 0.45, 0.0, 0.14, C.glassBright);
      edgeBox(A, B, flush4U0, flush4U1, y4 + 0.35, y4 + 0.47, 0.0, 0.18, C.coping);
      edgeBox(A, B, flush4U0, flush4U1, y4 + h4 - 0.47, y4 + h4 - 0.35, 0.0, 0.18, C.coping);
      const nMul = Math.max(2, Math.round((flush4U1 - flush4U0) / 3.8));
      for (let i = 0; i <= nMul; i++) {
        const u = flush4U0 + ((flush4U1 - flush4U0) * i) / nMul;
        edgeBox(A, B, u - 0.06, u + 0.06, y4 + 0.45, y4 + h4 - 0.45, 0.12, 0.19, C.mullion);
      }
    }

    // Stepped ribbon windows with anodized bronze spandrel bands & optional projecting brise-soleil louvers
    const allFloors = [...lowFloors, ...highFloors];
    for (const fl of allFloors) {
      const yb = floorY[fl], fh = floorH[fl];
      // Continuous bronze spandrel header band running cleanly across the facade
      edgeBox(A, B, 0.04, L - 0.04, yb + fh - 1.15, yb + fh - 0.55, 0.0, 0.09, C.bronze);
      // Main ribbon glass strip
      edgeBox(A, B, u0, u1, yb + 1.35, yb + fh - 1.15, 0.0, 0.10, C.glassDeep);
      // Signature stepped "drop-down" reading-nook glass accents (alternating per story)
      const nDrops = Math.max(2, Math.round(span / 9.0));
      for (let d = 0; d < nDrops; d++) {
        const phase = ((fl * 0.37 + d * 0.91) % 1);
        const du0 = u0 + (d + 0.18 + phase * 0.25) * (span / nDrops);
        const du1 = Math.min(u1 - 0.5, du0 + Math.min(2.6, span / (nDrops * 2.5)));
        if (du1 > du0 + 0.5) {
          edgeBox(A, B, du0, du1, yb + 0.55, yb + 1.40, 0.0, 0.10, C.glassBright);
        }
      }
      // Subtle vertical mullions in the ribbon
      const nRib = Math.max(2, Math.round(span / 5.4));
      for (let i = 1; i < nRib; i++) {
        const u = u0 + (span * i) / nRib;
        edgeBox(A, B, u - 0.05, u + 0.05, yb + 1.35, yb + fh - 1.15, 0.09, 0.14, C.coping);
      }

      // Projecting horizontal brise-soleil sunshade canopy (inset from corners so blades never poke past corners)
      if (louvers && (fl >= 4 || opts.louversLow)) {
        const yl = yb + fh - 0.95;
        const lu0 = Math.max(0.85, u0 - 0.1);
        const lu1 = Math.min(L - 0.85, u1 + 0.1);
        if (lu1 > lu0 + 1.0) {
          edgeBox(A, B, lu0, lu1, yl, yl + 0.13, 0.08, 1.05, C.bronzeDark);
          edgeBox(A, B, lu0, lu1, yl + 0.08, yl + 0.18, 0.90, 1.12, C.bronze);
          const nBrk = Math.max(2, Math.round((lu1 - lu0) / 6.5));
          for (let i = 0; i <= nBrk; i++) {
            const u = lu0 + ((lu1 - lu0) * i) / nBrk;
            edgeBox(A, B, u - 0.06, u + 0.06, yl - 0.20, yl + 0.14, 0.04, 1.08, C.bronze);
          }
        }
      }
    }
  }

  // Helper: 4-story street podium punched square/paired window bays (levels 3 & 4, matching ABA 4th & San Fernando photos)
  function addPodiumWindows(A, B, u0, u1, rowYs, rowH = 2.2) {
    const span = u1 - u0;
    const bayW = 5.4;
    const count = Math.max(1, Math.floor(span / bayW));
    const pad = (span - count * bayW) * 0.5;
    for (const y of rowYs) {
      // Horizontal precast joint course below each window row
      edgeBox(A, B, u0 - 0.6, u1 + 0.6, y - 0.42, y - 0.34, 0.0, 0.04, C.precastDark);
      for (let i = 0; i < count; i++) {
        const bx0 = u0 + pad + i * bayW + 0.35;
        // Wide paired window (2.5 m wide)
        edgeBox(A, B, bx0, bx0 + 2.5, y, y + rowH, 0.0, 0.10, C.glassDeep);
        edgeBox(A, B, bx0 - 0.06, bx0 + 2.56, y - 0.08, y + 0.06, 0.0, 0.16, C.precastDark);
        edgeBox(A, B, bx0 + 1.19, bx0 + 1.31, y, y + rowH, 0.08, 0.15, C.precast);
        edgeBox(A, B, bx0, bx0 + 2.5, y + rowH * 0.56, y + rowH * 0.64, 0.08, 0.14, C.coping);
        // Companion narrow vertical window (1.05 m wide)
        const nx0 = bx0 + 3.15;
        edgeBox(A, B, nx0, nx0 + 1.05, y, y + rowH, 0.0, 0.10, C.glassDeep);
        edgeBox(A, B, nx0 - 0.05, nx0 + 1.10, y - 0.08, y + 0.06, 0.0, 0.16, C.precastDark);
        edgeBox(A, B, nx0, nx0 + 1.05, y + rowH * 0.56, y + rowH * 0.64, 0.08, 0.14, C.coping);
      }
    }
  }

  // Helper: Curtain wall glazing + crisp horizontal & vertical aluminum mullions on any edge A->B
  function addCurtainWall(A, B, u0, u1, yMin, yMax, glassCol, outOff = 0.0, mulSpacing = 3.2, flSpacing = 4.0) {
    const span = u1 - u0;
    if (span < 0.5 || yMax <= yMin) return;
    edgeBox(A, B, u0, u1, yMin, yMax, outOff, outOff + 0.12, glassCol);
    for (let y = yMin; y <= yMax + 0.1; y += flSpacing) {
      edgeBox(A, B, u0, u1, Math.min(y, yMax - 0.08), Math.min(y + 0.12, yMax), outOff + 0.10, outOff + 0.20, C.mullion);
    }
    const nv = Math.max(2, Math.round(span / mulSpacing));
    for (let i = 0; i <= nv; i++) {
      const u = u0 + (span * i) / nv;
      edgeBox(A, B, u - 0.06, u + 0.06, yMin, yMax, outOff + 0.10, outOff + 0.19, C.mullion);
    }
  }

  // =========================================================================
  // 1. EXACT 19-VERTEX CIVIC PLINTH (sunk -0.8 m below building.base)
  // =========================================================================
  extrudePoly(P, -0.8, 0.35, C.plinth);

  // =========================================================================
  // 2. NE 8-STORY TOWER BAR (North/East Campus Wing + North Slab behind San Fernando)
  // =========================================================================
  const neBarPoly = [
    fromPQ(-39.5, -18.95), // NW-NE corner (meets glass stair tower at 2-3)
    P[5], P[6], P[7], P[8], P[9], P[10], // exact OSM NE + mid-notch + SE campus slice
    fromPQ(-39.5, PQ[10][1]), // NW-SW corner (meets central glass atrium)
  ];
  extrudePoly(neBarPoly, 0.35, H, C.precast);
  extrudePoly(neBarPoly.map(([x, z]) => [x * 0.992, z * 0.992]), H - 0.55, H - 0.45, C.roof);

  // Parapet coping on all outer NE Bar edges
  addCoping(P[5], P[6], H);
  addCoping(P[6], P[7], H);
  addCoping(P[7], P[8], H);
  addCoping(P[8], P[9], H);
  addCoping(P[9], P[10], H);
  addCoping(fromPQ(-39.5, -18.95), P[5], H);
  addCoping(fromPQ(-39.5, PQ[10][1]), fromPQ(-39.5, -18.95), H);

  // NE Bar — SE Campus Face (Edge 9->10, 23.4 m): SUNSHADE LOUVERS + stepped ribbons + flush 4th floor wrapping Vertex 9!
  addTowerFacade(P[9], P[10], {
    u0: 1.5, u1: 21.8, louvers: true, louversLow: true,
    flush4: true, flush4U0: 0.0, flush4U1: 21.6,
  });

  // NE Bar — NE Campus Lawn Face (Edge 8->9, 37.6 m): NO louvers; stepped blue ribbons on left 60%, paired service slits on right 35%
  addTowerFacade(P[8], P[9], {
    u0: 15.2, u1: 37.5, louvers: false,
    flush4: true, flush4U0: 15.0, flush4U1: 37.6,
  });
  // Ground-floor recessed campus storefront & dark-bronze band along 8->9 (eliminates blank lower wall at eye level!)
  edgeBox(P[8], P[9], 0.04, 37.56, 4.35, 4.95, 0.0, 0.12, C.bronze);
  edgeBox(P[8], P[9], 16.0, 35.0, 0.65, 4.35, 0.0, 0.09, C.glassDeep);
  for (const u of [20.5, 25.5, 30.5]) {
    edgeBox(P[8], P[9], u - 0.35, u + 0.35, 0.35, 4.4, 0.05, 0.22, C.precast);
  }
  // Subtle warm terracotta base plinth strip on the solid service end of 8->9
  edgeBox(P[8], P[9], 1.5, 14.5, 0.35, 3.8, 0.0, 0.10, C.precastAlt);
  // Paired small vertical service/stair slits on the solid right (NW) half of Edge 8->9 (photo1 & photo3)
  for (const yb of [6.8, 10.8, 14.8, 18.8, 22.8, 26.8, 30.8]) {
    edgeBox(P[8], P[9], 3.8, 4.45, yb, yb + 1.15, 0.0, 0.08, C.glassDeep);
    edgeBox(P[8], P[9], 4.85, 5.5, yb, yb + 1.15, 0.0, 0.08, C.glassDeep);
    edgeBox(P[8], P[9], 10.6, 11.2, yb + 0.1, yb + 0.95, 0.0, 0.08, C.glassDeep);
  }
  // Full-height recessed vertical stairwell glazing inside notch 5->6->7->8 (seen on far right of photo3)
  addCurtainWall(P[6], P[7], 1.0, 10.0, 1.0, H - 0.9, C.glassCurtain, 0.0, 2.8, 4.0);
  // Clean horizontal joint courses on upper NE wall behind 4->5
  const neNorthA = fromPQ(-39.5, -18.95);
  addPanelJoints(neNorthA, P[5], 0.2, 41.0, [21.3, 25.3, 29.3, 33.2]);
  addCurtainWall(neNorthA, P[5], 1.0, 6.2, 15.5, H - 0.8, C.glassBright, 0.0, 2.5, 4.0);

  // NE Bar — NW Blank Precast Wall facing 4th & San Fernando (left side of photo9_aba_4th.jpg!)
  // Clean precast panel joints on the blank left section (q = -18.95 to -4.2)
  const neNwRight = fromPQ(-39.5, PQ[10][1]);
  const neNwLeft = fromPQ(-39.5, -18.95);
  addPanelJoints(neNwRight, neNwLeft, 6.2, 20.5, [21.3, 25.3, 29.3, 33.2]);
  // Recessed dark vertical glass reveal strip cleanly to the LEFT (NE) of the diagonal glass sail!
  // Sail spans q = -1.2 to +10.2, so this dark slot spans q = -4.2 to -1.5 (u = 3.36..6.06 along neNwRight->neNwLeft) — ZERO overlap!
  addCurtainWall(neNwRight, neNwLeft, 3.4, 6.1, 18.2, H - 0.5, C.glassDeep, 0.0, 1.4, 4.0);

  // Projecting NW-NE Corner Glass Staircase Tower (exact OSM notch 1->2->3, left edge of upper tower in photo9!)
  const stairTowerPoly = [
    fromPQ(-46.2, -19.2),
    fromPQ(-39.4, -19.2),
    fromPQ(-39.4, -14.2),
    fromPQ(-46.2, -14.2),
  ];
  extrudePoly(stairTowerPoly, 15.5, H - 0.2, C.glassBright);
  const stNW_A = fromPQ(-46.2, -14.2), stNW_B = fromPQ(-46.2, -19.2);
  const stNE_A = fromPQ(-46.2, -19.2), stNE_B = fromPQ(-39.4, -19.2);
  addCurtainWall(stNW_A, stNW_B, 0.0, 5.0, 15.6, H - 0.2, C.glassBright, 0.04, 2.5, 3.4);
  addCurtainWall(stNE_A, stNE_B, 0.0, 6.8, 15.6, H - 0.2, C.glassBright, 0.04, 2.2, 3.4);
  extrudePoly([P[1], P[2], P[3], fromPQ(-46.2, -14.2)], 0.35, 16.5, C.precastAlt);
  addCoping(stNW_A, stNW_B, H - 0.2, 0.3, 0.22, 0.08);
  addCoping(stNE_A, stNE_B, H - 0.2, 0.3, 0.22, 0.08);

  // =========================================================================
  // 3. SW 8-STORY TOWER BAR (4th Street Rotated Tower + Campus South Wing)
  // =========================================================================
  const swNwInner = fromPQ(PQ[18][0], PQ[11][1]);
  const swBarPoly = [
    P[11], P[12], P[13], P[14], P[16], P[17], P[18], swNwInner,
  ];
  extrudePoly(swBarPoly, 0.35, H, C.precast);
  extrudePoly(swBarPoly.map(([x, z]) => [x * 0.992, z * 0.992]), H - 0.55, H - 0.45, C.roof);

  // Parapet coping on SW Bar
  addCoping(P[11], P[12], H);
  addCoping(P[12], P[13], H);
  addCoping(P[13], P[14], H);
  addCoping(P[14], P[16], H);
  addCoping(P[16], P[17], H);
  addCoping(P[17], P[18], H);
  addCoping(P[18], swNwInner, H);

  // SW Bar — Inner Campus V-Courtyard Wall (Edge 11->12, 15.9 m): FULL-HEIGHT 8-STORY GLASS CURTAIN WALL!
  addCurtainWall(P[11], P[12], 0.1, 14.9, 5.2, H - 0.8, C.glassCurtain, 0.0, 2.9, 4.0);
  edgeBox(P[11], P[12], 14.9, 15.9, 0.35, H, 0.0, 0.14, C.precast);

  // SW Bar — SE Campus Face (Edge 12->13, 23.1 m): SUNSHADE LOUVERS + stepped ribbons + flush 4th floor (inset from corners per photo2!)
  addTowerFacade(P[12], P[13], {
    u0: 1.6, u1: 21.4, louvers: true, louversLow: true,
    flush4: true, flush4U0: 1.8, flush4U1: 20.5,
  });

  // SW Bar — SW Outer Face along Paseo / 4th St (Edges 13->14, 16->17, and upper wall above 14->16)
  addTowerFacade(P[13], P[14], {
    u0: 1.4, u1: 19.4, louvers: true, louversLow: false,
    flush4: true, flush4U0: 1.2, flush4U1: 19.6,
  });
  addTowerFacade(P[16], P[17], {
    u0: 1.6, u1: 27.4, louvers: true, louversLow: false,
    flush4: true, flush4U0: 1.4, flush4U1: 28.9,
  });
  // Ground-floor recessed storefront & dark bronze band along 4th St side (16->17) & south side (13->14)
  edgeBox(P[16], P[17], 0.04, 28.86, 4.35, 4.95, 0.0, 0.12, C.bronze);
  edgeBox(P[16], P[17], 2.0, 26.8, 0.65, 4.35, 0.0, 0.09, C.glassDeep);
  for (const u of [7.0, 12.0, 17.0, 22.0]) {
    edgeBox(P[16], P[17], u - 0.35, u + 0.35, 0.35, 4.4, 0.05, 0.20, C.precast);
  }
  edgeBox(P[13], P[14], 0.04, 20.76, 4.35, 4.95, 0.0, 0.12, C.bronze);
  edgeBox(P[13], P[14], 2.2, 18.6, 0.65, 4.35, 0.0, 0.09, C.glassDeep);

  // Upper stories (Floors 5-8) above the SW 4-story podium between P[14] and P[16]
  addTowerFacade(P[14], P[16], {
    u0: 1.5, u1: 33.4, louvers: true, louversLow: false,
    flush4: true, lowFloors: [], highFloors: [4, 5, 6, 7],
  });

  // SW Bar — NW Face toward 4th & San Fernando (Edge 17->18 + continuation behind corner block, photo8 & photo9 right!)
  addTowerFacade(P[17], swNwInner, {
    u0: 1.5, u1: 19.3, louvers: true, louversLow: false,
    flush4: true, flush4U0: 0.0, flush4U1: 14.5,
  });
  // Ground-floor café storefront & projecting dark-bronze patio canopy along 17->18 (photo8_sj_mlk.jpg)
  edgeBox(P[17], P[18], 0.8, 13.6, 0.35, 4.4, 0.0, 0.08, C.glassDeep);
  edgeBox(P[17], P[18], -0.3, 14.0, 4.35, 5.05, 0.0, 2.35, C.bronze);
  edgeBox(P[17], P[18], -0.3, 14.0, 4.25, 4.37, 0.0, 2.30, C.bronzeDark);
  for (const u of [1.2, 5.2, 9.2, 13.2]) {
    edgeBox(P[17], P[18], u - 0.25, u + 0.25, 0.35, 4.35, 0.02, 0.28, C.precastDark);
  }

  // =========================================================================
  // 4. CENTRAL GLASS ATRIUM SPINE + ICONIC NW DIAGONAL GLASS SAIL + ROOF SKYLIGHT
  // =========================================================================
  // Central atrium core connecting NE Bar and SW Bar
  pqBox(-38.8, 37.2, PQ[10][1] - 0.2, PQ[11][1] + 0.2, 0.35, H - 0.8, C.precastAlt);
  pqBox(-38.4, 36.8, PQ[10][1], PQ[11][1], H - 0.85, H - 0.45, C.roof);
  // Glazed central atrium skylight strip running along the roof spine (reads clearly from above!)
  pqBox(-36.5, 36.2, PQ[10][1] + 0.8, PQ[11][1] - 0.8, H - 0.48, H + 0.45, C.glassSky);
  for (let p = -34; p <= 34; p += 6.8) {
    pqBox(p - 0.14, p + 0.14, PQ[10][1] + 0.75, PQ[11][1] - 0.75, H - 0.45, H + 0.52, C.mullion);
  }

  // SE Campus Recessed Glass Atrium Wall (Edge 10->11, 8.3 m wide)
  pqBox(36.8, 39.9, PQ[10][1] - 0.1, PQ[11][1] + 0.1, 0.35, 17.5, C.glassCurtain);
  addCurtainWall(P[10], P[11], 0.0, 8.3, 5.5, 17.5, C.glassCurtain, 0.04, 2.1, 3.8);
  pqBox(37.0, 39.9, PQ[10][1], PQ[11][1], 17.35, 17.65, C.mullion);
  const atrUpA = fromPQ(37.4, PQ[10][1]), atrUpB = fromPQ(37.4, PQ[11][1]);
  addCurtainWall(atrUpA, atrUpB, 0.0, 8.3, 17.6, H - 2.2, C.glassBright, 0.04, 2.1, 3.6);
  pqBox(37.2, 37.6, PQ[10][1], PQ[11][1], H - 2.3, H - 1.9, C.mullion);

  // ICONIC NW SLANTED DIAGONAL GLASS SAIL (4th & San Fernando landmark icon — photo7, photo8, photo9!)
  // Cleanly positioned at q = -1.3 to +10.2, standing proud at p = -40.2 (ZERO overlap with the dark slot at q = -4.2..-1.5!)
  {
    const qL = -1.3, qR = 10.2, pSail = -40.2, sailThick = 1.6;
    const yBase = 17.8, yPeakL = 42.6, yPeakR = 34.8;
    const sailShape = new THREE.Shape();
    sailShape.moveTo(qL, yBase);
    sailShape.lineTo(qR, yBase);
    sailShape.lineTo(qR, yPeakR);
    sailShape.lineTo(qL, yPeakL);
    sailShape.closePath();
    const sailGeo = new THREE.ExtrudeGeometry(sailShape, { depth: sailThick, bevelEnabled: false, curveSegments: 1 });
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(bx, 0, bz),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-ax, 0, -az)
    );
    sailGeo.applyMatrix4(basis);
    const [sx, sz] = fromPQ(pSail + sailThick, 0);
    sailGeo.translate(sx, 0, sz);
    add(sailGeo, C.glassBright);

    // Crisp horizontal white/silver aluminum mullion bars across the NW glass sail face (photo8 & photo9)
    const sailA = fromPQ(pSail, qR), sailB = fromPQ(pSail, qL); // A->B goes SW->NE so outward normal points NW
    const sailW = qR - qL;
    for (let y = yBase + 2.0; y < yPeakL - 0.5; y += 2.3) {
      const uStart = y <= yPeakR ? 0 : sailW * ((y - yPeakR) / (yPeakL - yPeakR));
      if (sailW - uStart > 0.6) {
        edgeBox(sailA, sailB, uStart, sailW, y - 0.07, y + 0.07, 0.0, 0.14, C.mullion);
      }
    }
    const nvSail = 4;
    for (let i = 0; i <= nvSail; i++) {
      const frac = i / nvSail;
      const u = frac * sailW;
      const yTopAtU = yPeakR + frac * (yPeakL - yPeakR);
      edgeBox(sailA, sailB, u - 0.07, u + 0.07, yBase, yTopAtU, 0.0, 0.15, C.mullion);
    }
    // Bright white/silver slanted roof-edge truss/sun-baffle along the diagonal top edge of the sail
    const diagLen = Math.hypot(sailW, yPeakL - yPeakR) + 0.8;
    const diagAng = Math.atan2(yPeakL - yPeakR, sailW);
    const truss = new THREE.BoxGeometry(diagLen, 0.72, 1.9);
    truss.rotateZ(diagAng);
    const trussMat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(-bx, 0, -bz),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(ax, 0, az)
    );
    truss.applyMatrix4(trussMat);
    const [tx, tz] = fromPQ(pSail + 0.8, (qL + qR) * 0.5);
    truss.translate(tx, (yPeakL + yPeakR) * 0.5 + 0.25, tz);
    add(truss, C.mullion);
  }

  // =========================================================================
  // 5. SE CAMPUS ENTRANCE: DARK BRONZE CANTILEVERED FASCIA + TRIANGULAR GLASS SKYLIGHT PRISM
  //    (The iconic campus-side entrance seen in photo2_2008.jpg & photo5_sjsulibrary.jpg!)
  // =========================================================================
  // Ground-floor dark storefront glazing & square precast corner pier under Vertex 9
  edgeBox(P[9], P[10], 3.2, 22.8, 0.35, 4.6, -0.1, 0.08, C.glassDeep);
  edgeBox(P[9], P[10], 0.0, 3.0, 0.35, 4.7, -2.2, 0.12, C.precast);
  edgeBox(P[10], P[11], 0.2, 8.1, 0.35, 4.55, -0.05, 0.12, C.glassLobby);
  edgeBox(P[11], P[12], 0.2, 14.5, 0.35, 4.6, -0.05, 0.12, C.glassDeep);
  // Brick screen wall left of the campus doors (Commons Mlkjl.jpg, "080 (2)", user photo 1): ~3 m red brick with a
  // pale cast-stone cap and a darker brick panel at the entrance end; cream precast shows above it up to the fascia.
  edgeBox(P[12], P[13], 0.6, 4.4, 0.35, 3.3, 0.0, 0.30, C.brickDark);
  edgeBox(P[12], P[13], 4.4, 15.8, 0.35, 3.3, 0.0, 0.24, C.brick);
  edgeBox(P[12], P[13], 0.5, 15.9, 3.3, 3.48, -0.02, 0.36, C.capstone);
  for (let u = 5.6; u < 15.5; u += 2.4) edgeBox(P[12], P[13], u - 0.09, u + 0.09, 2.55, 2.75, 0.2, 0.3, C.lampGlobe, 0.9); // wall sconces
  // (The bamboo stands in a walled bed out on the plaza, not against this wall: see section 10.)

  // Continuous dark-bronze cantilevered entrance fascia beam wrapping 9->10, bridging the V-courtyard, and wrapping 12->13
  edgeBox(P[9], P[10], -0.4, 24.2, 4.55, 5.75, -0.2, 2.2, C.bronze);
  edgeBox(P[9], P[10], -0.4, 24.2, 4.42, 4.56, -0.2, 2.15, C.bronzeDark);
  const entBridgeA = [P[10][0] + ax * 4.5, P[10][1] + az * 4.5];
  const entBridgeB = [P[12][0] - ax * 1.5, P[12][1] - az * 1.5];
  const entLen = Math.hypot(entBridgeB[0] - entBridgeA[0], entBridgeB[1] - entBridgeA[1]);
  edgeBox(entBridgeA, entBridgeB, -2.4, entLen + 1.4, 4.55, 5.75, -2.2, 1.4, C.bronze);
  edgeBox(entBridgeA, entBridgeB, -2.4, entLen + 1.4, 4.42, 4.56, -2.2, 1.35, C.bronzeDark);
  // Light lettering frieze. The real fascia carries the library name; block letters sit a few centimetres proud of the band.
  edgeBox(entBridgeA, entBridgeB, 1.2, entLen - 1.2, 5.02, 5.34, 1.38, 1.46, C.signBand);
  {
    const FONT = {
      A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
      B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
      E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
      G: ['01111', '10000', '10000', '10011', '10001', '10001', '01110'],
      I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
      K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
      L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
      N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
      R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
      Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
      ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
    };
    const text = 'KING LIBRARY';
    const u0 = 1.6, u1 = entLen - 1.6, y0 = 5.05, y1 = 5.31, d = 1.48;
    const cell = (u1 - u0) / (text.length * 6);
    const row = (y1 - y0) / 7;
    if (cell > 0.012) [...text].forEach((ch, i) => {
      const g = FONT[ch];
      if (!g) return;
      g.forEach((bits, r) => [...bits].forEach((bit, c) => {
        if (bit !== '1') return;
        const u = u0 + (i * 6 + c) * cell;
        edgeBox(entBridgeA, entBridgeB, u, u + cell * 0.82, y1 - (r + 1) * row, y1 - r * row + 0.004, d, d + 0.035, C.bronzeDark);
      }));
    });
  }
  // Recessed entrance doors + aluminum frames right under the campus bronze fascia bridge
  edgeBox(entBridgeA, entBridgeB, 1.5, entLen - 1.5, 0.35, 4.45, -1.8, -1.2, C.glassLobby);
  for (let i = 0; i <= 4; i++) {
    const u = 1.5 + ((entLen - 3.0) * i) / 4;
    edgeBox(entBridgeA, entBridgeB, u - 0.08, u + 0.08, 0.35, 4.45, -1.22, -1.10, C.mullion);
  }
  // Bronze canopy continuation along 12->13, on past the south corner and round onto 13->14 toward 4th St. 2020 LiDAR
  // has ~5 m building returns 2-3 m out from 12->13 and ~2 m out along 13->14; user photo 12 shows the fascia
  // running far to the left. The 13->14 run sits 2 cm higher so the overlapping corner never z-fights.
  edgeBox(P[12], P[13], -0.8, 25.2, 4.55, 5.75, -0.2, 2.8, C.bronze);
  edgeBox(P[12], P[13], -0.8, 25.2, 4.42, 4.56, -0.2, 2.75, C.bronzeDark);
  edgeBox(P[13], P[14], -0.6, 20.4, 4.57, 5.77, -0.2, 2.2, C.bronze);
  edgeBox(P[13], P[14], -0.6, 20.4, 4.44, 4.58, -0.2, 2.15, C.bronzeDark);

  // Hipped glass entrance prism on the vestibule roof, resting on the fascia in front of the atrium (user photo 1,
  // Commons Mlkjl.jpg & "080 (2)"): two sloped side facets + a sloped triangular front hip, bright aluminium frames.
  {
    const yb = 5.74, yr = 11.0;
    const pb = 40.12, pr = 43.3, pf = 46.7;
    const q0 = 1.5, q1 = 9.72, qm = (q0 + q1) * 0.5;
    const V = (p, q, y) => { const [x, z] = fromPQ(p, q); return [x, y, z]; };
    const B0 = V(pb, q0, yb), B1 = V(pf, q0, yb), B2 = V(pf, q1, yb), B3 = V(pb, q1, yb);
    const R0 = V(pb, qm, yr), R1 = V(pr, qm, yr);
    const inside = V((pb + pf) * 0.5 - 1.0, qm, yb + 0.5);
    addFacets([[B0, B1, R1], [B0, R1, R0], [B3, R0, R1], [B3, R1, B2], [B1, B2, R1], [B0, R0, B3]], inside, C.prismGlass);
    // Vestibule roof slab between the atrium wall and the fascia bridge (closes the gap under the prism)
    extrudePoly([fromPQ(40.0, 0.6), fromPQ(43.1, 0.6), fromPQ(54.4, 9.86), fromPQ(40.0, 9.86)], 5.42, 5.71, C.precastDark);
    // Frames: ridge, hips, eaves and rafters
    const fr = 0.16;
    beam(R0, R1, fr, C.mullion);
    beam(R1, B1, fr, C.mullion); beam(R1, B2, fr, C.mullion);
    beam(B0, B1, fr, C.mullion); beam(B1, B2, fr, C.mullion); beam(B2, B3, fr, C.mullion);
    for (const t of [0.25, 0.5, 0.75]) {
      const p = pb + (pr - pb) * t;
      beam(V(p, q0, yb), V(p, qm, yr), 0.1, C.mullion);
      beam(V(p, q1, yb), V(p, qm, yr), 0.1, C.mullion);
    }
    beam(V(pf, qm, yb), R1, 0.1, C.mullion);
  }

  // Lower-level stair well with glass balustrade at the left (SW) end of the doors (Commons Mlkjl.jpg)
  {
    // Under the fascia, in front of the SW-most doors (u near entLen); +d points out into the plaza
    const lx0 = entLen - 6.2, lx1 = entLen - 1.0, ld0 = -1.05, ld1 = 1.2;
    edgeBox(entBridgeA, entBridgeB, lx0, lx1, -0.25, 0.39, ld0, ld1, C.coping); // dark stair void read from the plaza
    // Dark steel guard rails with a mid rail and posts (no glass panes: they read as a solid box at this scale)
    for (const y of [0.75, 1.1]) {
      edgeBox(entBridgeA, entBridgeB, lx0 - 0.05, lx1 + 0.05, y, y + 0.06, ld1, ld1 + 0.06, C.coping);
      edgeBox(entBridgeA, entBridgeB, lx0 - 0.05, lx0 + 0.01, y, y + 0.06, ld0, ld1 + 0.06, C.coping);
    }
    for (let u = lx0; u <= lx1 + 0.01; u += (lx1 - lx0) / 4) {
      edgeBox(entBridgeA, entBridgeB, u - 0.04, u + 0.04, 0.35, 1.16, ld1, ld1 + 0.06, C.coping);
    }
    edgeBox(entBridgeA, entBridgeB, lx0 - 0.05, lx0 + 0.03, 0.35, 1.16, (ld0 + ld1) / 2, (ld0 + ld1) / 2 + 0.06, C.coping);
  }

  // =========================================================================
  // 6. NW 4-STORY CORNER PORTAL PODIUM AT 4TH & SAN FERNANDO (photo7, photo8, photo9!)
  // =========================================================================
  const H_NW = 18.2;
  const H_PORTAL = 9.4;

  const nwBackRight = P[18];
  const nwBackMid = fromPQ(-38.5, 0.0);
  const nwBackLeft = P[1];
  const nwUpperPoly = [P[0], nwBackLeft, fromPQ(-39.5, -14.2), nwBackMid, nwBackRight];

  // Upper 2 stories (Floors 3 & 4: y = 9.4 -> 18.2 m)
  extrudePoly(nwUpperPoly, H_PORTAL, H_NW, C.precast);
  extrudePoly(nwUpperPoly.map(([x, z]) => [x * 0.99, z * 0.99]), H_NW - 0.55, H_NW - 0.45, C.roof);
  addCoping(P[0], P[1], H_NW);
  addCoping(P[18], P[0], H_NW);

  // Punched square/paired windows on Floors 3 & 4 of BOTH street faces
  addPodiumWindows(P[0], P[1], 1.8, 22.8, [10.8, 14.4], 2.15);
  addPodiumWindows(P[18], P[0], 1.6, 20.5, [10.8, 14.4], 2.15);

  const sfDx = P[1][0] - P[0][0], sfDz = P[1][1] - P[0][1], sfL = Math.hypot(sfDx, sfDz);
  const sfx = sfDx / sfL, sfz = sfDz / sfL;
  const f4Dx = P[18][0] - P[0][0], f4Dz = P[18][1] - P[0][1], f4L = Math.hypot(f4Dx, f4Dz);
  const f4x = f4Dx / f4L, f4z = f4Dz / f4L;

  // Massive square corner column at Vertex 0 (2.9 m × 2.9 m)
  const pierS = 2.9;
  const cornerPierPoly = [
    P[0],
    [P[0][0] + sfx * pierS, P[0][1] + sfz * pierS],
    [P[0][0] + sfx * pierS + f4x * pierS, P[0][1] + sfz * pierS + f4z * pierS],
    [P[0][0] + f4x * pierS, P[0][1] + f4z * pierS],
  ];
  extrudePoly(cornerPierPoly, 0.35, H_PORTAL + 0.05, C.precast);
  edgeBox(P[0], P[1], 0.0, pierS, 4.6, 4.72, 0.0, 0.05, C.precastDark);
  edgeBox(P[18], P[0], f4L - pierS, f4L, 4.6, 4.72, 0.0, 0.05, C.precastDark);

  // Flanking end piers at P[1] and P[18]
  edgeBox(P[0], P[1], sfL - 3.6, sfL, 0.35, H_PORTAL + 0.05, -5.2, 0.0, C.precast);
  edgeBox(P[18], P[0], 0.0, 3.2, 0.35, H_PORTAL + 0.05, -5.2, 0.0, C.precast);

  // Deeply recessed 2-story greenish-teal glass lobby curtain wall (inset 4.8 m inside the open portal)
  const insetLobby = 4.8;
  const lobCorner = [P[0][0] + sfx * insetLobby + f4x * insetLobby, P[0][1] + sfz * insetLobby + f4z * insetLobby];
  const lobSF = [P[0][0] + sfx * (sfL - 2.8) + f4x * insetLobby, P[0][1] + sfz * (sfL - 2.8) + f4z * insetLobby];
  const lob4th = [P[0][0] + sfx * insetLobby + f4x * (f4L - 2.6), P[0][1] + sfz * insetLobby + f4z * (f4L - 2.6)];
  const lobPoly = [lobCorner, lobSF, fromPQ(-39.0, -14.0), nwBackMid, lob4th];
  extrudePoly(lobPoly, 0.35, H_PORTAL + 0.05, C.glassLobby);
  addCurtainWall(lobCorner, lobSF, 0.0, Math.hypot(lobSF[0] - lobCorner[0], lobSF[1] - lobCorner[1]), 0.6, H_PORTAL - 0.1, C.glassLobby, 0.05, 2.8, 3.2);
  addCurtainWall(lob4th, lobCorner, 0.0, Math.hypot(lobCorner[0] - lob4th[0], lobCorner[1] - lob4th[1]), 0.6, H_PORTAL - 0.1, C.glassLobby, 0.05, 2.8, 3.2);

  // Low steel-and-glass vestibule canopy & stepped civic granite stairs inside the corner portal
  edgeBox(lobCorner, lobSF, -0.3, Math.hypot(lobSF[0] - lobCorner[0], lobSF[1] - lobCorner[1]) + 0.2, 3.6, 4.15, 0.0, 2.2, C.mullion);
  edgeBox(lob4th, lobCorner, -0.2, Math.hypot(lobCorner[0] - lob4th[0], lobCorner[1] - lob4th[1]) + 0.3, 3.6, 4.15, 0.0, 2.2, C.mullion);
  extrudePoly(nwUpperPoly, H_PORTAL - 0.18, H_PORTAL + 0.02, C.precastDark);
  edgeBox(P[0], P[1], 1.5, sfL - 3.0, 0.35, 0.72, -1.8, 1.2, C.plinth);
  edgeBox(P[0], P[1], 2.2, sfL - 3.4, 0.72, 1.05, -2.5, 0.3, C.plinth);
  edgeBox(P[18], P[0], 2.8, f4L - 1.5, 0.35, 0.72, -1.8, 1.2, C.plinth);
  edgeBox(P[18], P[0], 3.2, f4L - 2.2, 0.72, 1.05, -2.5, 0.3, C.plinth);

  // =========================================================================
  // 7. SAN FERNANDO NE 4-STORY EXTENSION (Vertices 3 -> 4 -> 5 outer wedge, photo9 far left!)
  // =========================================================================
  const H_SF = 15.6;
  const sfPodPoly = [P[3], P[4], P[5], fromPQ(-39.5, -18.95)];
  extrudePoly(sfPodPoly, 0.35, H_SF, C.precast);
  extrudePoly(sfPodPoly.map(([x, z]) => [x * 0.992, z * 0.992]), H_SF - 0.5, H_SF - 0.4, C.roof);
  addCoping(P[3], P[4], H_SF);
  addCoping(P[4], P[5], H_SF);
  addCurtainWall(P[3], P[4], 1.5, 16.5, 0.6, 7.2, C.glassLobby, 0.0, 2.8, 3.3);
  addCurtainWall(P[4], P[5], 2.2, 18.0, 0.6, 7.2, C.glassLobby, 0.0, 3.0, 3.3);
  addPodiumWindows(P[3], P[4], 1.2, 17.8, [8.6, 12.0], 2.0);
  addPodiumWindows(P[4], P[5], 1.8, 38.0, [8.6, 12.0], 2.0);

  // =========================================================================
  // 8. 4TH STREET SW 4-STORY EXTENSION (Vertices 14 -> 15 -> 16 outer wedge, photo9 far right!)
  // =========================================================================
  const H_SW = 15.8;
  const swPodPoly = [P[14], P[15], P[16]];
  extrudePoly(swPodPoly, 0.35, H_SW, C.precast);
  extrudePoly(swPodPoly.map(([x, z]) => [x * 0.992, z * 0.992]), H_SW - 0.5, H_SW - 0.4, C.roof);
  addCoping(P[14], P[15], H_SW);
  addCoping(P[15], P[16], H_SW);
  addCurtainWall(P[15], P[16], 2.0, 28.5, 0.6, 7.2, C.glassLobby, 0.0, 3.2, 3.3);
  addPodiumWindows(P[15], P[16], 1.8, 29.6, [8.6, 12.1], 2.05);
  addCurtainWall(P[14], P[15], 1.6, 13.2, 0.6, 7.2, C.glassDeep, 0.0, 3.0, 3.3);
  addPodiumWindows(P[14], P[15], 1.4, 13.6, [8.6, 12.1], 2.05);

  // =========================================================================
  // 9. STEPPED ROOFTOP MECHANICAL PENTHOUSE (recessed cleanly atop tower roof with light roof deck)
  // =========================================================================
  // NE wing mechanical enclosure (keeps central atrium skylight spine completely open!)
  pqBox(-16.0, 24.0, -14.5, 0.2, H - 0.5, H + 2.8, C.penthouse);
  pqBox(-15.6, 23.6, -14.1, -0.2, H + 2.75, H + 2.90, C.roof);
  // Thin parapet coping rim around NE penthouse
  pqBox(-16.1, 24.1, -14.6, -14.2, H + 2.8, H + 3.0, C.coping);
  pqBox(-16.1, 24.1, -0.1, 0.3, H + 2.8, H + 3.0, C.coping);
  pqBox(-16.1, -15.7, -14.6, 0.3, H + 2.8, H + 3.0, C.coping);
  pqBox(23.7, 24.1, -14.6, 0.3, H + 2.8, H + 3.0, C.coping);
  // Upper stepped acoustic chiller screen on NE penthouse
  pqBox(-6.0, 14.0, -11.5, -2.5, H + 2.8, H + 4.7, C.pentLouver);
  pqBox(-5.8, 13.8, -11.3, -2.7, H + 4.65, H + 4.78, C.roof);

  // SW wing lower mechanical bulkhead (cleanly recessed from 4th St parapet)
  pqBox(-12.0, 20.0, 12.5, 25.0, H - 0.5, H + 2.3, C.penthouse);
  pqBox(-11.6, 19.6, 12.9, 24.6, H + 2.25, H + 2.40, C.roof);

  // =========================================================================
  // 10. PLAZA FIXTURES THAT BELONG TO KING
  // =========================================================================
  const gy = (lx, lz) => (heightAt ? heightAt(lx + cx, lz + cz) : y0) - y0; // local ground height
  const gyPQ = (p, q) => { const [lx, lz] = fromPQ(p, q); return gy(lx, lz); };

  // Caret Plaza (SE campus entrance): low granite bench blocks and black campus globe lamps (user photo 1, Mlkjl.jpg).
  for (const [p, q, len] of [[62.0, -1.5, 4.2], [59.6, 12.0, 3.4]]) {
    const g = gyPQ(p, q);
    pqBox(p - 0.65, p + 0.65, q - len / 2, q + len / 2, g - 0.3, g + 0.4, C.benchStone);
    pqBox(p - 0.72, p + 0.72, q - len / 2 - 0.07, q + len / 2 + 0.07, g + 0.4, g + 0.5, C.benchTop);
  }
  const lampAt = (lx, lz) => {
    const g = gy(lx, lz);
    const post = (y, top, bottom, h, col, glow = 0) =>
      add(new THREE.CylinderGeometry(top, bottom, h, 8).translate(lx, g + y, lz), col, glow);
    post(0.06, 0.2, 0.24, 0.32, C.lampMetal);
    post(0.47, 0.1, 0.17, 0.55, C.lampMetal);
    post(2.45, 0.055, 0.093, 3.5, C.lampMetal);
    post(0.77, 0.108, 0.108, 0.065, C.lampGold);
    post(4.18, 0.21, 0.09, 0.2, C.lampMetal);
    post(4.5, 0.29, 0.19, 0.45, C.lampGlobe, 1.2);
    post(4.78, 0.1, 0.35, 0.17, C.lampMetal);
  };
  for (const [p, q] of [[53.0, -12.0], [55.2, -5.0], [61.0, 6.0]]) lampAt(...fromPQ(p, q));

  // Bamboo grove in a low concrete-walled bed between the entrance and the Science Building passage (user photo 12:
  // long low light concrete wall, tall bamboo behind it, a black campus lamp in front; 2020 LiDAR: 4-7 m vegetation
  // about 5-12 m out from the 12->13 face, bare ground nearer the wall). Frame: u along 12->13 from P[12], d outward.
  // The walk between the bed and the library (d 0..4.6) stays open all the way to the SCI passage steps.
  const bed = { u0: 4.4, u1: 21.2, d0: 4.6, d1: 12.3 };
  const e12 = (() => {
    const dx = P[13][0] - P[12][0], dz = P[13][1] - P[12][1], L = Math.hypot(dx, dz);
    const tx = dx / L, tz = dz / L, nx = tz, nz = -tx;
    return (u, d) => [P[12][0] + tx * u + nx * d, P[12][1] + tz * u + nz * d];
  })();
  const gyE = (u, d) => gy(...e12(u, d));
  const BC = { wall: '#d8d3c8', wallCap: '#e6e2d9', soil: '#5a4c3c', b2: '#7a9c45', b3: '#4c7536', pave: '#d6d0c4' };
  // Pale concrete paving under the walk from the entrance to the passage (LiDAR bare ground there; the ground map has
  // lawn). 3 m tiles, each just above its own ground, so the slope never leaves a gap or buries the slab.
  for (let u = -1.0; u < 26.0 - 0.01; u += 3.0) {
    for (const [d0, d1] of [[0.0, bed.d0], [bed.d1, bed.d1 + 3.4]]) {
      const u1 = Math.min(u + 3.0, 26.0);
      let g = -Infinity;
      for (const [uu, dd] of [[u, d0], [u1, d0], [u1, d1], [u, d1], [(u + u1) / 2, (d0 + d1) / 2]]) g = Math.max(g, gyE(uu, dd));
      edgeBox(P[12], P[13], u, u1, g - 0.6, g + 0.06, d0, d1, BC.pave);
    }
  }
  {
    // Wall runs in ~4 m pieces, each on its own ground so slopes never show a gap
    const run = (ua, ub, da, db, hTop, col, cap) => {
      const n = Math.max(1, Math.round(Math.max(ub - ua, db - da) / 4));
      for (let i = 0; i < n; i++) {
        const a0 = ua + ((ub - ua) * i) / n, a1 = ua + ((ub - ua) * (i + 1)) / n;
        const b0 = da + ((db - da) * i) / n, b1 = da + ((db - da) * (i + 1)) / n;
        const g = Math.max(gyE(a0, b0), gyE(a1, b1)), gl = Math.min(gyE(a0, b0), gyE(a1, b1));
        const U0 = Math.min(a0, a1) - (ua === ub ? 0.18 : 0), U1 = Math.max(a0, a1) + (ua === ub ? 0.18 : 0);
        const D0 = Math.min(b0, b1) - (da === db ? 0.18 : 0), D1 = Math.max(b0, b1) + (da === db ? 0.18 : 0);
        edgeBox(P[12], P[13], U0, U1, gl - 0.35, g + hTop, D0, D1, col);
        if (cap) edgeBox(P[12], P[13], U0 - 0.04, U1 + 0.04, g + hTop, g + hTop + 0.08, D0 - 0.04, D1 + 0.04, cap);
      }
    };
    run(bed.u0, bed.u1, bed.d1, bed.d1, 0.9, BC.wall, BC.wallCap);  // long plaza-side wall (photo 12)
    run(bed.u0, bed.u0, bed.d0, bed.d1, 0.9, BC.wall, BC.wallCap);  // entrance end (photo 12, toward the doors)
    run(bed.u0, bed.u1, bed.d0, bed.d0, 0.45, BC.wall, BC.wallCap); // low curb on the walk side (inferred)
    run(bed.u1, bed.u1, bed.d0, bed.d1, 0.45, BC.wall, BC.wallCap); // low curb at the passage end (inferred)
    // Mulch inside the bed
    let gTop = -Infinity;
    for (const [u, d] of [[bed.u0, bed.d0], [bed.u1, bed.d0], [bed.u1, bed.d1], [bed.u0, bed.d1]]) gTop = Math.max(gTop, gyE(u, d));
    edgeBox(P[12], P[13], bed.u0 + 0.2, bed.u1 - 0.2, gTop - 0.6, gTop + 0.3, bed.d0 + 0.2, bed.d1 - 0.2, BC.soil);
    // Clumping bamboo: a few tan culms per clump, with a short leaf crown. LiDAR 2020 puts this grove at 4-7 m,
    // taller than the 5.75 m fascia (photo 12). Open 4-side culms keep the grove under the triangle budget.
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let u = bed.u0 + 0.9; u <= bed.u1 - 0.7; u += 2.15) {
      for (let d = bed.d0 + 0.9; d <= bed.d1 - 0.7; d += 2.05) {
        const [lx, lz] = e12(u + (rnd() - 0.5) * 0.4, d + (rnd() - 0.5) * 0.4), g = gy(lx, lz);
        const h = 5.2 + rnd() * 1.8;
        const leaf = [C.bamboo, BC.b2, BC.b3][Math.floor(rnd() * 3)];
        for (let k = 0; k < 3; k++) {
          const culm = new THREE.CylinderGeometry(0.03, 0.045, h * (0.82 + rnd() * 0.18), 4, 1, true);
          culm.translate(lx + (k - 1) * 0.12, g + 0.15 + h * 0.45, lz + ((k % 2) - 0.5) * 0.1);
          add(culm, '#c2b089');
        }
        add(new THREE.IcosahedronGeometry(1, 0).scale(0.42, 0.22, 0.42).translate(lx, g + 0.2 + h, lz), leaf);
      }
    }
  }
  lampAt(...e12(6.0, 14.0)); // black campus lamp in front of the bed's entrance end (photo 12)

  // South plaza toward 4th St: two small glass pyramid skylights over the lower level, set parallel to the 4th St
  // wing (user photo 6 Street View + illustrated campus map). Exact spots are inferred: no plan or survey seen.
  {
    const tdx = P[16][0] - P[15][0], tdz = P[16][1] - P[15][1], tl = Math.hypot(tdx, tdz);
    const tx = tdx / tl, tz = tdz / tl, nx = tz, nz = -tx; // along the 4th St wing / outward (WSW)
    const theta = Math.atan2(-tz, tx);
    // Pale concrete paving pad around both skylights (sunk so terrain slope never shows a gap)
    {
      const [u0, u1, d0, d1] = [-8.5, 12.0, 0.35, 12.2];
      const um = (u0 + u1) / 2, dm = (d0 + d1) / 2;
      const ox = P[15][0] + tx * um + nx * dm, oz = P[15][1] + tz * um + nz * dm;
      let gTop = -Infinity;
      for (const [uu, dd] of [[u0, d0], [u1, d0], [u1, d1], [u0, d1], [um, dm]]) {
        gTop = Math.max(gTop, gy(P[15][0] + tx * uu + nx * dd, P[15][1] + tz * uu + nz * dd));
      }
      add(new THREE.BoxGeometry(u1 - u0, 0.9, d1 - d0).rotateY(theta).translate(ox, gTop + 0.07 - 0.45, oz), C.capstone);
    }
    for (const [u, d, s, h] of [[-3.0, 6.2, 5.0, 3.0], [5.2, 6.4, 4.2, 2.6]]) {
      const ox = P[15][0] + tx * u + nx * d, oz = P[15][1] + tz * u + nz * d;
      const g = gy(ox, oz);
      const curb = new THREE.BoxGeometry(s + 0.7, 0.95, s + 0.7).rotateY(theta).translate(ox, g + 0.075, oz);
      add(curb, C.benchStone);
      const yb = g + 0.55, hs = s / 2;
      const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [ox + tx * hs * i + nx * hs * j, yb, oz + tz * hs * i + nz * hs * j]);
      const A = [ox, yb + h, oz];
      addFacets([[K[0], K[1], A], [K[1], K[2], A], [K[2], K[3], A], [K[3], K[0], A]], [ox, yb + 0.3, oz], C.prismGlass);
      for (let i = 0; i < 4; i++) {
        const k0 = K[i], k1 = K[(i + 1) % 4];
        beam(k0, A, 0.12, C.mullion);
        beam(k0, k1, 0.14, C.mullion);
        const m0 = k0.map((v, a) => (v + A[a]) / 2), m1 = k1.map((v, a) => (v + A[a]) / 2);
        beam(m0, m1, 0.07, C.mullion);
      }
    }
  }

  // Merge all colored parts into ONE draw call with crisp flat-shaded normals
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  // Player collision: the full footprint plus the walled bamboo bed (world metres; see index.js)
  const bedRing = [[bed.u0 - 0.2, bed.d0 - 0.2], [bed.u1 + 0.2, bed.d0 - 0.2], [bed.u1 + 0.2, bed.d1 + 0.2], [bed.u0 - 0.2, bed.d1 + 0.2]]
    .map(([u, d]) => { const [x, z] = e12(u, d); return [x + cx, z + cz]; });
  mesh.userData.collide = [building.rings[0], bedRing];
  return mesh;
}
