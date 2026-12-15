// landmarks/srac.js: Spartan Recreation and Aquatic Center (SRAC) — OSM w1078136775.
// Built from real ground-level photos (Gensler / Kevin Korczyk / Porcelanosa / SJSU Athletics):
// - Sculpted white-grey folded entrance portal (cantilevered canopy + leaning diagonal pier) at NW corner
// - Warm Ocean Caliza sandstone ground floor + horizontal-fritted blue-teal 2nd-floor glass curtain wall
// - Sweeping silver-grey upper metal cladding with dark geometric pixel-mosaic bands along Paseo & 7th St
// - Recessed 2nd-floor open-air terrace/balcony with airy glass balustrade on the SW wing corner
// - Iconic Spartan Blue high-bay gym clerestory volume with canted east wall rising above the roof
// - Inner L-courtyard with curved glass overlook, diagonal slate-metal fascia, and outdoor aquatic pools
//   (curved recreation leisure pool, rectangular lap pool with lane lines, landscaped planter, umbrellas & fence).
export default function buildSRAC({ THREE, building, paint, mergeGeometries, material }) {
  const outer = building.rings[0];
  const [x0, z0, x1, z1] = building.box;
  const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2, y0 = building.base;

  // Derive local campus-grid frame directly from the footprint's longest north edge (edge 15->0, ~100.6 m).
  let bestLen = 0, udx = 1, udz = 0;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L > bestLen) { bestLen = L; udx = dx / L; udz = dz / L; }
  }
  const rotY = -Math.atan2(udz, udx); // Three.js rotateY sends +X -> (udx, 0, udz), +Z -> (-udz, 0, udx)
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  const toUV = ([wx, wz]) => {
    const rx = wx - ox, rz = wz - oz;
    return [rx * cosR - rz * sinR, rx * sinR + rz * cosR];
  };
  const fpUV = outer.map(toUV);

  // Palette researched from real SRAC daylight & dusk photos, tuned for SJSU's natural daylight shader.
  const C = {
    sandstone: '#d9c39e',      // Porcelanosa Ocean Caliza warm limestone cladding
    sandDark: '#c4ab82',       // shadow reveals / base course
    portal: '#ebe8e1',         // folded white-warm-grey entrance canopy & leaning pier
    portalSoffit: '#dad6cc',   // cantilevered portal underside
    precast: '#e6e3db',        // pool-facing crisp off-white precast ground wall
    metalLight: '#bfc5cb',     // sweeping silver-grey upper metal cladding
    metalMid: '#a1a9b2',       // secondary metal fascia / roof standing seams
    metalDark: '#505c69',      // vertical-ribbed charcoal-slate pool wing fascia
    pixelDark: '#353e49',      // dark charcoal geometric pixel-mosaic accent tiles
    spartanBlue: '#2276b8',    // iconic high-bay gym clerestory volume
    spartanBlueDark: '#16568a',// gym clerestory vents / shadow reveals
    umbrellaBlue: '#0055a2',   // SJSU Spartan Blue poolside umbrellas
    goldAccent: '#e5a823',     // subtle Spartan Gold pool lane accent
    glass: '#3d6e82',          // blue-teal architectural curtain wall glass
    glassStore: '#375a6d',     // rich ground-floor storefront & entrance glazing
    glassRail: '#a8ccd9',      // airy pale-sky 2nd-floor balcony glass balustrade
    frit: '#a5c0cb',           // horizontal ceramic frit sun-shade stripes across glass
    mullion: '#3c4955',        // dark anodized aluminum mullions
    aluFrame: '#c0c7ce',       // brushed-silver door & storefront frames
    roofDeck: '#9aa0a6',       // flat roof membrane
    roofGym: '#b2b9c1',        // cool architectural standing-seam high-bay roof
    roofDark: '#737b84',       // recessed mechanical roof / louver interior
    plinth: '#c0b9ae',         // concrete base plinth sunk below terrain
    poolDeck: '#d8d4cb',       // outdoor aquatic concrete sundeck
    coping: '#edeae3',         // pool coping border & white loungers
    waterRec: '#35b4dd',       // bright turquoise recreation leisure pool
    waterLap: '#2491c9',       // deeper cerulean lap pool
    poolTile: '#1c6ca8',       // blue waterline tile edge
    signDark: '#2b3540',       // dark architectural signage bar
    pole: '#3f4852',           // light poles & fence posts
  };

  const parts = [];
  const push = (g, col) => parts.push(paint(g, col, col === C.glassStore ? 0.5 : col === C.glass ? 0.18 : 0));

  // Axis-aligned box in local (u, v, y) using exact min/max bounds to avoid coplanar overlap.
  const span = (u0, u1, v0, v1, y0b, y1b, col) => {
    const du = u1 - u0, dv = v1 - v0, dy = y1b - y0b;
    if (du <= 0.001 || dv <= 0.001 || dy <= 0.001) return;
    push(new THREE.BoxGeometry(du, dy, dv).translate((u0 + u1) / 2, (y0b + y1b) / 2, (v0 + v1) / 2), col);
  };

  // Extrude a 2D polygon in (u, v) vertically from y0b to y1b.
  function prismUV(pts, y0b, y1b, col) {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], -pts[i][1]);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: y1b - y0b, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0b, 0);
    push(g, col);
  }

  // Extrude a 2D profile in (v, y) along u from u0 to u1.
  function profileU(vyPts, u0, u1, col) {
    // Shape (X=-v, Y=y) extruded along +Z -> rotateY(+PI/2) maps (X, Y, Z) -> (Z, Y, -X) = (+u, +y, +v).
    const s = new THREE.Shape();
    s.moveTo(-vyPts[0][0], vyPts[0][1]);
    for (let i = 1; i < vyPts.length; i++) s.lineTo(-vyPts[i][0], vyPts[i][1]);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: u1 - u0, bevelEnabled: false, curveSegments: 1 });
    g.rotateY(Math.PI / 2);
    g.translate(u0, 0, 0);
    push(g, col);
  }

  // Extrude a 2D profile in (u, y) along v from v0 to v1.
  function profileV(uyPts, v0, v1, col) {
    const shape = new THREE.Shape();
    shape.moveTo(uyPts[0][0], uyPts[0][1]);
    for (let i = 1; i < uyPts.length; i++) shape.lineTo(uyPts[i][0], uyPts[i][1]);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: v1 - v0, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, v0);
    push(g, col);
  }

  // Place a rotated glass curtain-wall assembly along any 2D segment (u0, v0) -> (u1, v1).
  // Glass outer face sits at z = +outSign * 0.02 (cleanly proud of backing wall at z = 0).
  function curtainWall(u0, v0, u1, v1, yb, yt, opts = {}) {
    const {
      bay = 3.2, frits = 5, glassCol = C.glass, mullionCol = C.mullion,
      fritCol = C.frit, outSign = 1, depth = 0.24, hasTopTrim = true, pushBars = false,
    } = opts;
    const dx = u1 - u0, dz = v1 - v0, L = Math.hypot(dx, dz);
    if (L < 0.3) return;
    const ang = -Math.atan2(dz, dx); // +X along segment, +Z = (-dz/L, 0, dx/L)
    const cx = (u0 + u1) / 2, cz = (v0 + v1) / 2, h = yt - yb;
    const place = (w, hh, d, lx, ly, lz, col) => {
      const g = new THREE.BoxGeometry(w, hh, d).translate(lx, ly, lz);
      g.rotateY(ang);
      g.translate(cx, 0, cz);
      push(g, col);
    };
    // Glass pane centered slightly behind outer face, outer face proud by +0.02 so it never clips backing wall
    place(L, h, depth, 0, (yb + yt) / 2, outSign * (0.02 - depth * 0.5), glassCol);
    // Top and bottom transoms proud of glass
    if (hasTopTrim) place(L + 0.04, 0.16, 0.14, 0, yt - 0.08, outSign * 0.07, mullionCol);
    place(L + 0.04, 0.14, 0.14, 0, yb + 0.07, outSign * 0.07, mullionCol);
    // Vertical mullions
    const n = Math.max(1, Math.round(L / bay));
    for (let i = 0; i <= n; i++) {
      const lx = -L / 2 + (i / n) * L;
      place(0.11, h, 0.14, lx, (yb + yt) / 2, outSign * 0.08, mullionCol);
    }
    // Optional silver door push-bars at mid-height
    if (pushBars) {
      place(L - 0.12, 0.09, 0.09, 0, yb + 1.05, outSign * 0.10, mullionCol);
      place(L - 0.12, 0.11, 0.10, 0, yb + 2.25, outSign * 0.09, mullionCol);
    }
    // Horizontal ceramic frit / sun-shade louver bars
    for (let k = 1; k <= frits; k++) {
      const ly = yb + (k / (frits + 1)) * h;
      place(L - 0.06, 0.065, 0.07, 0, ly, outSign * 0.055, fritCol);
    }
  }

  // Deterministic pseudo-random helper for dark geometric pixel-mosaic facade tiles.
  const h01 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // ============================================================================
  // 1. EXACT FOOTPRINT PLINTH & SOLID BACKING CORE (sunk -0.8 m into slope)
  // ============================================================================
  prismUV(fpUV, -0.8, 0.28, C.plinth);

  // Solid backing core inset cleanly behind exterior walls so zero z-fighting or gaps occur
  span(-40.2, 57.3, -39.5, 15.6, 0.25, 9.6, C.precast);
  span(41.2, 59.4, -3.1, 13.0, 0.25, 9.8, C.precast);
  // Inner curved elbow solid fill inset ~0.7 m behind curved glass so glass never clips white core
  const elbowCore = [
    [-1.7, 15.1], [-14.0, 17.7], [-15.8, 19.2], [-17.5, 24.8], [-17.5, 12.0], [-1.7, 12.0],
  ];
  prismUV(elbowCore, 0.25, 9.5, C.precast);
  // SW Wing core along 7th St: ground floor meets leaning portal base cleanly; 2nd floor sets back for terrace
  span(-52.0, -17.9, -23.6, 42.3, 0.25, 4.85, C.sandstone);
  span(-52.9, -40.0, -11.5, 42.3, 0.25, 4.85, C.sandstone);
  span(-52.9, -17.9, -11.5, 42.3, 4.85, 10.6, C.metalLight);

  // ============================================================================
  // 2. NORTH FACADE (PASEO DE SAN CARLOS, v = -40.1, u = -42.7 .. +57.9)
  // ============================================================================
  span(-42.7, -36.5, -40.15, -39.4, 0.25, 4.8, C.sandstone);
  span(-42.7, 57.9, -40.15, -39.4, 4.2, 4.85, C.sandstone);
  span(-42.7, 57.9, -40.15, -39.4, 0.25, 0.72, C.sandDark);
  // Long ground-floor fitness window bay along Paseo with crisp silver frames
  curtainWall(-36.5, -39.92, 24.0, -39.92, 0.72, 4.2, {
    bay: 3.6, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.24,
  });
  for (const pu of [-24.5, -10.5, 4.0, 18.0]) {
    span(pu - 0.55, pu + 0.55, -40.18, -39.5, 0.25, 4.85, C.sandstone);
  }
  span(24.0, 57.9, -40.15, -39.4, 0.25, 4.85, C.sandstone);
  curtainWall(28.0, -40.17, 53.0, -40.17, 2.9, 4.1, {
    bay: 4.2, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.16,
  });

  // 2nd Floor North Curtain Wall (u = -42.7 .. +32.0, y = 4.85 .. 9.85): sweeping fritted glass
  curtainWall(-42.7, -39.95, 32.0, -39.95, 4.85, 9.85, {
    bay: 3.2, frits: 6, glassCol: C.glass, outSign: -1, depth: 0.24,
  });

  // Sweeping silver-grey upper metal panel skin along Paseo (diagonal drop at east end u = +23.5..+32.5)
  profileV([
    [-42.85, 9.82], [23.5, 9.82], [32.5, 4.8], [58.0, 4.8],
    [58.0, 11.1], [-42.85, 11.85],
  ], -40.26, -39.42, C.metalLight);
  profileV([
    [-42.95, 11.82], [58.05, 11.08], [58.05, 11.28], [-42.95, 12.04],
  ], -40.34, -39.35, C.portal);
  for (const dy of [0.55, 1.15]) {
    profileV([
      [-42.8, 9.85 + dy], [57.9, 9.85 + dy - 0.45], [57.9, 9.91 + dy - 0.45], [-42.8, 9.91 + dy],
    ], -40.3, -40.24, C.metalMid);
  }
  // Fine staggered dark charcoal pixel-mosaic cluster on east Paseo metal wall
  for (let i = 0; i < 64; i++) {
    const t = h01(i * 3 + 1), s = h01(i * 3 + 2), w = 0.45 + h01(i * 3 + 3) * 0.95;
    const pu = 30.0 + t * 24.0;
    const py = 5.4 + (s * 0.65 + (1 - t) * 0.35) * 4.2;
    span(pu, pu + w, -40.32, -40.25, py, py + 0.25, C.pixelDark);
  }

  // Tall light-grey clerestory/gym monitor peeking above NW corner behind folded portal (srac-exterior-08.jpg)
  span(-42.5, -24.0, -39.6, -24.0, 11.2, 13.7, C.metalLight);
  span(-42.6, -23.9, -39.7, -23.9, 13.65, 13.92, C.portal);

  // ============================================================================
  // 3. MAIN ENTRANCE PLAZA & ICONIC FOLDED PORTAL (u = -42.7, v = -40.1..-23.5)
  // ============================================================================
  span(-52.4, -42.5, -40.2, -23.5, -0.5, 0.18, C.poolDeck);

  // Recessed entrance vestibule (recessed inward to u = -40.0) with crisp silver-framed glass doors
  span(-40.1, -39.7, -39.4, -29.6, 0.2, 4.1, C.glassStore);
  curtainWall(-40.28, -38.7, -40.28, -30.3, 0.22, 3.45, {
    bay: 2.1, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.16, pushBars: true,
  });
  // Dark vestibule side cheeks + cool blue-lit ceiling accent (matches srac-porcelanosa-1.jpg)
  span(-43.2, -40.1, -39.6, -38.7, 0.2, 3.68, C.mullion);
  span(-43.2, -40.1, -30.3, -29.4, 0.2, 3.68, C.mullion);
  span(-43.2, -40.1, -39.6, -29.4, 3.56, 3.76, C.spartanBlueDark);

  // Warm Ocean Caliza sandstone vestibule surround
  span(-43.35, -42.5, -40.15, -38.7, 0.22, 4.85, C.sandstone);
  span(-43.35, -42.5, -30.3, -28.8, 0.22, 4.85, C.sandstone);
  span(-43.4, -42.5, -40.15, -28.8, 3.68, 4.88, C.sandstone);
  span(-43.4, -42.6, -40.18, -39.5, 0.22, 4.88, C.sandstone);
  // Subtle sandstone tile joint grooves & architectural signage bar above doors
  span(-43.48, -43.38, -39.3, -34.2, 4.16, 4.52, C.signDark);

  // Narrow vertical sidelight glass slot between sandstone vestibule and leaning portal pier
  curtainWall(-42.55, -28.8, -42.55, -26.8, 0.25, 4.85, {
    bay: 1.9, frits: 0, glassCol: C.glass, mullionCol: C.aluFrame, outSign: 1, depth: 0.18,
  });

  // 2nd Floor Main Entrance Curtain Wall (u = -42.65, v = -40.0..-26.8, y = 4.85..9.95)
  curtainWall(-42.65, -40.0, -42.65, -26.8, 4.85, 9.95, {
    bay: 2.6, frits: 5, glassCol: C.glass, outSign: 1, depth: 0.22,
  });

  // SCULPTED FOLDED WHITE-GREY ENTRANCE PORTAL — sleeker 0.95 m slab, bold 5.3 m cantilever!
  profileU([
    [-40.6, 10.42],   // north outer soffit tip (subtle upward lift)
    [-27.5, 10.05],   // inner elbow under cantilevered hood
    [-27.5, 0.20],    // inner vertical edge of slanted pier at ground
    [-23.65, 0.20],   // outer flared base of slanted pier (meets SW wing cleanly!)
    [-26.45, 11.00],  // outer upper fold corner
    [-40.6, 11.38],   // north upper parapet tip
  ], -48.0, -41.6, C.portal);
  // Recessed warm-white slatted soffit under the cantilevered hood
  profileU([
    [-40.35, 10.35], [-27.65, 9.98], [-27.65, 10.10], [-40.35, 10.47],
  ], -47.7, -42.4, C.portalSoffit);
  // Bold dark architectural signage plaque clearly visible on the leaning white pier face
  span(-48.12, -47.98, -26.9, -24.1, 2.38, 3.06, C.signDark);

  // ============================================================================
  // 4. SOUTH-WEST WING ALONG 7TH STREET (u = -53.5..-17.5, v = -23.6..+42.8)
  // ============================================================================
  // 4a. NW Corner Projecting Sandstone Volume + 2nd-Floor Open-Air Terrace (v = -23.6..-11.5)
  span(-52.25, -41.8, -23.6, -11.4, 0.22, 4.88, C.sandstone);
  span(-52.32, -41.8, -23.68, -11.4, 4.72, 4.94, C.sandDark); // stone coping rim at terrace edge
  // Large square brushed-silver-framed ground window facing NW entrance plaza (v = -23.6)
  curtainWall(-50.2, -23.62, -45.6, -23.62, 0.75, 4.05, {
    bay: 2.3, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.18,
  });
  // Storefront glass facing 7th Street on ground-floor corner (u = -52.25)
  curtainWall(-52.27, -21.8, -52.27, -16.4, 0.3, 3.95, {
    bay: 1.8, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.18, pushBars: true,
  });

  // 2nd Floor Open-Air Balcony Terrace (y = 4.88..9.6) with AIRY glass balustrade!
  span(-52.1, -42.0, -23.5, -18.5, 4.86, 5.02, C.poolDeck);
  // Airy glass railing along NW edge (v = -23.5) and West edge (u = -52.1): slim posts + floating handrail + pale glass
  span(-52.15, -42.6, -23.54, -23.48, 5.14, 5.96, C.glassRail);
  span(-52.2, -42.55, -23.58, -23.44, 6.02, 6.10, C.aluFrame);
  for (let ru = -52.0; ru <= -42.8; ru += 1.85) {
    span(ru - 0.04, ru + 0.04, -23.57, -23.45, 5.02, 6.04, C.aluFrame);
  }
  span(-52.14, -52.08, -23.54, -19.2, 5.14, 5.96, C.glassRail);
  span(-52.18, -52.04, -23.58, -19.2, 6.02, 6.10, C.aluFrame);
  for (let rv = -22.2; rv <= -19.5; rv += 1.6) {
    span(-52.17, -52.05, rv - 0.04, rv + 0.04, 5.02, 6.04, C.aluFrame);
  }
  // 3 white patio cafe tables visible behind the glass railing
  for (const tu of [-49.8, -47.2, -44.6]) {
    span(tu - 0.55, tu + 0.55, -22.4, -21.3, 5.72, 5.82, C.coping);
    span(tu - 0.07, tu + 0.07, -21.92, -21.78, 5.02, 5.72, C.pole);
  }

  // Setback 2nd-floor corner glass fitness studio box behind terrace (u = -51.7..-35.0, v = -19.5..-11.2)
  span(-51.3, -35.0, -19.1, -11.2, 4.88, 9.5, C.precast);
  curtainWall(-51.7, -19.4, -36.0, -19.4, 5.0, 9.65, {
    bay: 3.1, frits: 4, glassCol: C.glass, outSign: -1, depth: 0.22,
  });
  curtainWall(-51.75, -19.4, -51.75, -11.2, 5.0, 9.65, {
    bay: 2.75, frits: 4, glassCol: C.glass, outSign: 1, depth: 0.22,
  });
  span(-51.95, -35.0, -19.7, -11.0, 9.62, 10.02, C.portal);

  // 4b. Main 7th Street West Facade (u = -53.5..-52.2, v = -11.5..+42.8)
  span(-53.45, -52.85, -11.5, 42.8, 0.22, 4.85, C.sandstone);
  curtainWall(-53.47, -6.0, -53.47, 36.0, 0.9, 3.85, {
    bay: 4.2, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.18,
  });
  for (const pv of [-10.5, 4.5, 19.5, 34.5, 41.5]) {
    span(-53.52, -52.85, pv - 0.8, pv + 0.8, 0.22, 4.88, C.sandstone);
  }
  // Clean sweeping upper silver-grey metal cladding along 7th St (graceful diagonal rise from v = -11.5)
  profileU([
    [-11.5, 9.7], [-5.0, 4.85], [42.85, 4.85],
    [42.85, 10.88], [-11.5, 10.88],
  ], -53.55, -52.82, C.metalLight);
  span(-53.62, -52.78, -11.6, 42.9, 10.84, 11.10, C.portal);
  // Crisp diagonal-swept dark charcoal pixel-mosaic band along 7th Street (matches far right of srac-exterior-08.jpg!)
  for (let i = 0; i < 72; i++) {
    const t = h01(i * 5 + 11), s = h01(i * 5 + 12), w = 0.45 + h01(i * 5 + 13) * 1.05;
    const pv = -5.5 + t * 28.0;
    const bandCenter = 8.8 - t * 2.1; // graceful diagonal drift matching photo
    const py = bandCenter + (s - 0.5) * 2.8;
    span(-53.63, -53.54, pv, pv + w, py, py + 0.26, C.pixelDark);
  }

  // 4c. South End Facade (v = +42.8, u = -53.5..-17.5, facing San Salvador St / Washburn Hall)
  span(-53.5, -17.8, 42.2, 42.85, 0.22, 4.85, C.sandstone);
  span(-53.5, -17.8, 42.2, 42.9, 4.85, 10.88, C.metalLight);
  span(-53.6, -17.7, 42.15, 42.96, 10.84, 11.10, C.portal);
  curtainWall(-48.0, 42.92, -23.0, 42.92, 5.4, 8.2, {
    bay: 3.6, frits: 3, glassCol: C.glass, outSign: 1, depth: 0.18,
  });

  // 4d. East Pool-Facing Facade of SW Wing (u = -17.5, v = +25.4..+42.8)
  span(-18.1, -17.45, 25.4, 42.8, 0.22, 4.8, C.precast);
  curtainWall(-17.43, 25.6, -17.43, 41.4, 4.82, 9.5, {
    bay: 3.0, frits: 2, glassCol: C.glass, outSign: -1, depth: 0.22,
  });
  span(-18.1, -17.1, 25.4, 42.85, 9.5, 10.85, C.metalLight);
  span(-18.1, -16.75, 25.2, 42.9, 9.48, 10.02, C.portal); // overhanging eave aligned to curved elbow eave

  // ============================================================================
  // 5. SOUTH POOL-FACING COURTYARD FACADE & CURVED ELBOW (srac-lappool-19.png!)
  // ============================================================================
  span(-1.8, 41.5, 15.8, 16.5, 0.22, 4.78, C.precast);
  // Aquatics locker doors & horizontal clerestory strip placed cleanly proud of v = 16.50
  curtainWall(20.0, 16.54, 27.2, 16.54, 0.28, 3.15, {
    bay: 1.8, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.18, pushBars: true,
  });
  curtainWall(1.0, 16.54, 18.0, 16.54, 3.15, 4.18, {
    bay: 3.4, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.16,
  });
  // East step & bump-out ground floor
  span(41.3, 60.05, 13.1, 13.8, 0.22, 4.78, C.precast);
  span(59.5, 60.1, -3.3, 13.8, 0.22, 4.78, C.precast);
  span(57.3, 58.0, -40.1, -3.1, 0.22, 4.78, C.precast);
  curtainWall(58.02, -32.0, 58.02, -8.0, 0.3, 3.6, {
    bay: 4.0, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.18,
  });

  // Sweeping 2nd-floor CURVED GLASS OVERLOOK wrapping inner elbow (9->8->7->6) and straight to u=+16!
  const elbowSegs = [
    [-17.45, 25.5, -16.4, 20.1],
    [-16.4, 20.1, -14.4, 18.8],
    [-14.4, 18.8, -1.7, 16.45],
    [-1.7, 16.45, 16.2, 16.45],
  ];
  for (const [ua, va, ub, vb] of elbowSegs) {
    const dx = ub - ua, dz = vb - va, L = Math.hypot(dx, dz);
    const ang = -Math.atan2(dz, dx);
    // White ground-floor curved wall below (kept cleanly at y = 0.22..4.78)
    const gw = new THREE.BoxGeometry(L + 0.25, 4.56, 0.55).translate(0, 2.5, -0.24);
    gw.rotateY(ang); gw.translate((ua + ub) / 2, 0, (va + vb) / 2);
    push(gw, C.precast);
    // 2nd-floor panoramic glass overlook cleanly proud of inset elbowCore!
    curtainWall(ua, va, ub, vb, 4.8, 9.48, {
      bay: 2.8, frits: 3, glassCol: C.glass, outSign: 1, depth: 0.22,
    });
    // Continuous silver-white overhanging eave canopy (y = 9.48..10.04, aligned seamlessly with east fascia!)
    const ev = new THREE.BoxGeometry(L + 0.4, 0.56, 1.5).translate(0, 9.76, 0.5);
    ev.rotateY(ang); ev.translate((ua + ub) / 2, 0, (va + vb) / 2);
    push(ev, C.portal);
  }

  // BOLD DIAGONAL CHARCOAL-SLATE METAL FASCIA cutting across south pool wall (srac-lappool-19.png!)
  profileV([
    [4.5, 9.65], [16.5, 4.78], [41.55, 4.78], [41.55, 10.35], [4.5, 10.35],
  ], 16.2, 16.92, C.metalDark);
  for (let ru = 17.5; ru <= 40.5; ru += 2.3) {
    span(ru - 0.06, ru + 0.06, 16.90, 17.00, 4.82, 10.3, C.mullion);
  }
  // Seamless overhanging silver eave cornice matching the curved glass eave height (y = 9.48..10.04)
  span(4.0, 41.85, 16.2, 17.75, 9.48, 10.04, C.portal);

  // Dark charcoal-slate upper metal cladding around SE bump-out & East aquatics face
  span(41.3, 60.15, 13.3, 13.95, 4.78, 10.35, C.metalDark);
  span(59.55, 60.2, -3.3, 13.95, 4.78, 10.35, C.metalDark);
  span(57.35, 58.05, -40.1, -3.1, 4.78, 10.85, C.metalDark);
  for (let rv = -37.0; rv <= -5.0; rv += 3.0) {
    span(58.04, 58.14, rv - 0.06, rv + 0.06, 4.82, 10.8, C.mullion);
  }
  span(41.2, 60.35, 13.2, 14.25, 10.28, 10.6, C.portal);
  span(59.4, 60.35, -3.4, 14.25, 10.28, 10.6, C.portal);
  span(57.3, 58.2, -40.2, -3.0, 10.78, 11.1, C.portal);

  // ============================================================================
  // 6. ROOF MEMBRANES & ICONIC SPARTAN BLUE HIGH-BAY GYM CLERESTORY
  // ============================================================================
  span(-42.5, 57.6, -39.6, 16.1, 9.5, 10.15, C.roofDeck);
  span(41.2, 59.8, -3.1, 13.4, 9.5, 10.05, C.roofDeck);
  span(-52.8, -17.9, -11.5, 42.3, 10.1, 10.55, C.roofDeck);

  // ICONIC SPARTAN BLUE HIGH-BAY GYM VOLUME (canted east wall, sleek cool-grey standing-seam roof!)
  profileV([
    [-24.0, 10.1],
    [45.5, 10.1],
    [39.5, 16.0],
    [-24.0, 15.6],
  ], -30.5, 7.5, C.spartanBlue);
  // Sleek cool-grey architectural roof cap + crisp silver perimeter coping (no flat beige slab!)
  profileV([
    [-24.15, 15.58], [39.62, 15.98], [39.62, 16.24], [-24.15, 15.84],
  ], -30.65, 7.65, C.roofGym);
  // Standing-seam roof ridges + skylight monitors along the high-bay gym roof
  for (let su = -20.0; su <= 35.0; su += 5.5) {
    const sy = 15.85 + ((su + 24.0) / 63.5) * 0.4;
    span(su - 0.14, su + 0.14, -29.8, 6.8, sy - 0.02, sy + 0.16, C.metalMid);
  }
  for (const ry of [12.0, 13.6, 14.9]) {
    span(-23.8, 39.2, 7.48, 7.58, ry, ry + 0.14, C.spartanBlueDark);
    span(-23.8, 39.2, -30.58, -30.48, ry, ry + 0.14, C.spartanBlueDark);
  }
  span(18.0, 31.0, 7.46, 7.62, 13.4, 14.7, C.spartanBlueDark);
  span(-12.0, 12.0, 7.46, 7.62, 13.6, 14.6, C.spartanBlueDark);
  span(-16.0, 26.0, -30.62, -30.46, 13.5, 14.7, C.spartanBlueDark);

  // Sleek low-profile louvered rooftop mechanical screens on SW wing & east roof
  span(-45.5, -25.5, 8.0, 26.0, 10.55, 11.82, C.metalMid);
  span(-45.0, -26.0, 8.5, 25.5, 11.74, 11.88, C.roofDark);
  for (const ly of [10.95, 11.35]) {
    span(-45.6, -25.4, 7.94, 26.06, ly, ly + 0.10, C.roofDark);
  }
  span(44.5, 55.2, -27.5, -10.5, 10.15, 11.55, C.metalMid);
  span(45.0, 54.7, -27.0, -11.0, 11.48, 11.62, C.roofDark);

  // ============================================================================
  // 7. OUTDOOR AQUATIC COURTYARD (CONCAVE L-POCKET: u in [-17.4, +55.2], v in [17, 42])
  // Respects the existing landscaped tree planter at u in [-15.2, -7.4], v in [21.5, 35.8]!
  // ============================================================================
  const deckPoly = [
    [-17.4, 25.5], [-16.3, 20.1], [-14.4, 18.8], [-1.7, 16.5],
    [41.5, 16.7], [41.5, 13.7], [55.2, 13.7], [55.2, 42.0], [-17.4, 42.0],
  ];
  prismUV(deckPoly, -0.8, 0.24, C.poolDeck);

  // Architectural concrete planter curb framing the landscaped west courtyard tree patch (so no tree sits in water!)
  span(-15.0, -7.6, 21.6, 22.1, 0.24, 0.62, C.coping);
  span(-15.0, -7.6, 35.2, 35.7, 0.24, 0.62, C.coping);
  span(-15.0, -14.5, 21.6, 35.7, 0.24, 0.62, C.coping);
  span(-8.1, -7.6, 21.6, 35.7, 0.24, 0.62, C.coping);
  span(-14.5, -8.1, 22.1, 35.2, 0.24, 0.44, '#5a8844'); // lush planter turf bed inside curb

  // 7a. Organic Kidney-Curved Recreation / Leisure Pool (u in [+20.5, +49.0], v in [+22.5, +39.0])
  const recPts = [];
  const recSegs = 28;
  const recCu = 34.8, recCv = 30.8;
  for (let i = 0; i < recSegs; i++) {
    const a = (i / recSegs) * Math.PI * 2;
    const rx = 13.8, rz = 7.4;
    const pinch = 1.0 - 0.24 * Math.exp(-Math.pow(Math.cos(a) - 0.15, 2) * 8.0) * (Math.sin(a) < 0 ? 1 : 0.45);
    const u = recCu + Math.cos(a) * rx;
    const v = recCv + Math.sin(a) * rz * pinch + 1.1 * Math.sin(a * 2);
    recPts.push([u, v]);
  }
  const scalePoly = (pts, cu, cv, sx, sz) => pts.map(([u, v]) => [cu + (u - cu) * sx, cv + (v - cv) * sz]);
  prismUV(scalePoly(recPts, recCu, recCv, 1.045, 1.08), 0.24, 0.32, C.coping);
  prismUV(recPts, 0.24, 0.35, C.poolTile);
  prismUV(scalePoly(recPts, recCu, recCv, 0.96, 0.93), 0.24, 0.37, C.waterRec);
  for (let s = 0; s < 3; s++) {
    span(44.2 + s * 0.9, 45.0 + s * 0.9, 28.8 + s * 0.4, 33.4 - s * 0.4, 0.35, 0.39 + s * 0.015, C.coping);
  }

  // 7b. Rectangular Lap Pool (u in [-6.0, +17.5], v in [+24.2, +38.5], completely clear of the tree planter!)
  span(-6.7, 18.2, 23.5, 39.2, 0.24, 0.32, C.coping);
  span(-6.0, 17.5, 24.2, 38.5, 0.24, 0.35, C.poolTile);
  span(-5.6, 17.1, 24.6, 38.1, 0.24, 0.37, C.waterLap);
  for (let l = 1; l <= 5; l++) {
    const lv = 24.6 + (l / 6) * (38.1 - 24.6);
    span(-5.4, 16.9, lv - 0.08, lv + 0.08, 0.37, 0.43, l % 2 ? C.coping : C.goldAccent);
  }
  for (let b = 0; b < 6; b++) {
    const bv = 25.5 + b * 2.25;
    span(-6.6, -5.95, bv - 0.32, bv + 0.32, 0.32, 0.78, C.coping);
  }

  // 7c. Spartan Blue Poolside Umbrellas & White Loungers (matching srac-lappool-19.png!)
  const umbrellaCoords = [
    [-4.0, 40.3], [3.0, 40.3], [10.0, 40.3], [16.5, 40.3],
    [19.4, 33.5], [19.4, 27.5], [50.2, 36.8], [51.8, 29.5],
  ];
  for (const [uu, uv] of umbrellaCoords) {
    push(new THREE.CylinderGeometry(0.05, 0.06, 2.35, 6).translate(uu, 1.4, uv), C.pole);
    push(new THREE.ConeGeometry(1.55, 0.55, 8).translate(uu, 2.55, uv), C.umbrellaBlue);
  }
  const loungerCoords = [
    [-5.0, 21.4, 0], [-2.6, 21.4, 0], [-0.2, 21.4, 0], [2.2, 21.4, 0],
    [4.6, 21.4, 0], [7.0, 21.4, 0], [9.4, 21.4, 0], [11.8, 21.4, 0],
    [50.8, 34.5, Math.PI / 2], [50.8, 32.1, Math.PI / 2], [50.8, 25.5, Math.PI / 2], [50.8, 23.1, Math.PI / 2],
  ];
  for (const [lu, lv, lrot] of loungerCoords) {
    const seat = new THREE.BoxGeometry(0.75, 0.16, 1.85).translate(0, 0.45, 0);
    const back = new THREE.BoxGeometry(0.75, 0.55, 0.14).rotateX(-0.55).translate(0, 0.72, -0.78);
    for (const part of [seat, back]) {
      part.rotateY(lrot);
      part.translate(lu, 0, lv);
      push(part, C.coping);
    }
  }

  // Modern dark courtyard light poles
  for (const [pu, pv] of [[18.5, 19.6], [29.0, 19.6], [40.0, 19.6], [51.2, 18.8], [24.0, 40.6], [44.0, 40.6]]) {
    span(pu - 0.08, pu + 0.08, pv - 0.08, pv + 0.08, 0.24, 4.35, C.pole);
    span(pu - 0.28, pu + 0.28, pv - 0.16, pv + 0.16, 4.35, 4.58, C.portal);
  }

  // Low South & East Aquatics Perimeter Enclosure Wall + Open Fence
  span(-17.4, 55.2, 41.65, 42.05, 0.24, 1.22, C.precast);
  span(-17.4, 55.2, 41.78, 41.92, 2.22, 2.34, C.pole);
  for (let fu = -16.0; fu <= 54.5; fu += 3.2) {
    span(fu - 0.06, fu + 0.06, 41.78, 41.92, 1.22, 2.28, C.pole);
  }
  span(54.85, 55.25, 13.7, 42.05, 0.24, 1.22, C.precast);
  span(54.98, 55.12, 13.7, 42.05, 2.22, 2.34, C.pole);
  for (let fv = 15.0; fv <= 41.0; fv += 3.2) {
    span(54.98, 55.12, fv - 0.06, fv + 0.06, 1.22, 2.28, C.pole);
  }

  // Merge all colored parts into ONE draw call sharing solidMaterial().
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = rotY;
  return mesh;
}
