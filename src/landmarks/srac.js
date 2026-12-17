// landmarks/srac.js: Spartan Recreation and Aquatic Center (SRAC) + Connected Aquatics Complex
// OSM w1078136775 (main building), plus w1078136776 (North Aquatics Pavilion) & w1078136777 (South Aquatics Pavilion).
// Built from real ground-level photos & SJSU campus map:
// - NW main entrance: sculpted white-grey folded cantilevered portal + leaning pier, Ocean Caliza sandstone
//   vestibule, horizontally-fritted 2nd-floor curtain wall, SW corner open-air terrace with glass balustrade
// - SW corner & South promenade facade: continuous ground-floor fritted glass ribbon, mid-grey 2nd-floor metal
//   cladding with bevel-framed corner window box, projecting silver-framed 2nd-floor glass volume & sloped canopy
// - Daylight light silver-grey corrugated high-bay gym clerestory with canted east wall
// - Unified, connected outdoor aquatic deck linking the west 6-lane lap pool + curved leisure pool directly to
//   the big 50-meter east Olympic competition pool (with lane lines, starting blocks & blue/gold pennant flags)
// - Authentic tall white concrete + angled wood/corten privacy louver walls along South & East (CV2) sides,
//   S 8th St white diagonal-slat security gates, emergency phone tower, bollards, benches, hedges & lamps.
export default function buildSRAC({ THREE, building, heightAt, paint, mergeGeometries, material }) {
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
  const toWorld = (u, v) => [ox + u * cosR + v * sinR, oz - u * sinR + v * cosR];
  const gY = (u, v) => {
    const [wx, wz] = toWorld(u, v);
    return (heightAt ? heightAt(wx, wz) : y0) - y0;
  };
  const fpUV = outer.map(toUV);

  // One continuous deck outline (campus-grid u, v) shared by the deck mesh, its terrain sampling and floorAt.
  const unifiedDeckPoly = [
    [-17.4, 25.5], [-16.3, 20.1], [-14.4, 18.8], [-1.7, 16.5],
    [41.5, 16.7], [41.5, 13.6], [60.0, 13.6], [60.0, -3.3],
    [57.9, -3.3], [57.9, -26.6], [94.4, -26.6], [94.4, 34.8],
    [56.3, 34.8], [56.3, 42.3], [-17.4, 42.3],
  ];
  const inDeck = (u, v) => {
    let c = false;
    for (let i = 0, j = unifiedDeckPoly.length - 1; i < unifiedDeckPoly.length; j = i++) {
      const [ui, vi] = unifiedDeckPoly[i], [uj, vj] = unifiedDeckPoly[j];
      if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) c = !c;
    }
    return c;
  };
  // Sample terrain every 2 m across the whole deck outline so the flat deck clears its highest ground point.
  let maxDeckG = 0;
  for (let du = -17.4; du <= 94.4; du += 2) {
    for (let dv = -26.6; dv <= 42.3; dv += 2) if (inDeck(du, dv)) maxDeckG = Math.max(maxDeckG, gY(du, dv));
  }
  const deckY = maxDeckG + 0.14; // flat aquatics deck surface above building.base (sunk to -1.1 m below)

  // Palette researched from all real daytime SRAC & Aquatics photos, tuned for SJSU's natural daylight shader.
  const C = {
    sandstone: '#d9c39e',      // Porcelanosa Ocean Caliza warm limestone cladding
    sandDark: '#c4ab82',       // shadow reveals / base course
    portal: '#ebe8e1',         // folded white-warm-grey entrance canopy & leaning pier
    portalSoffit: '#dad6cc',   // cantilevered portal underside
    precast: '#e7e4dc',        // aquatics courtyard walls, pavilions & perimeter concrete wall
    wallCream: '#e2ddd2',      // south/north aquatics pavilion warm off-white stucco
    metalLight: '#c0c6cc',     // sweeping silver-grey upper metal cladding
    metalMid: '#969da6',       // 2nd-floor SW corner metal panels & standing-seam trim
    metalDark: '#505a65',      // dark charcoal-slate pool wing & pavilion upper fascia
    pixelDark: '#353e49',      // dark charcoal geometric pixel-mosaic accent tiles
    gymClad: '#b9bfc6',        // real daylight light silver-grey corrugated high-bay gym volume
    gymRib: '#8e969f',         // corrugated horizontal reveal ribs / subtle lettering tone
    gymVent: '#5f6873',        // recessed dark mechanical louver grilles on gym clerestory
    cortenWood: '#8f5d3e',     // angled brown wood/corten privacy louver panels atop pool walls
    cortenDark: '#6b432b',     // shadow slats on privacy screens
    spartanBlue: '#0055a2',    // SJSU Spartan Blue umbrellas, emergency phone, pool pennants & accents
    spartanBlueDark: '#16568a',// entrance vestibule soffit accent
    goldAccent: '#e5a823',     // Spartan Gold pool pennant flags & lane accents
    glass: '#3d6e82',          // blue-teal architectural curtain wall glass
    glassGreen: '#56858a',     // pale sea-green ground-floor fritted ribbon glass (SW & South)
    glassStore: '#375a6d',     // rich ground-floor storefront & entrance glazing
    glassRail: '#a8ccd9',      // airy pale-sky 2nd-floor balcony glass balustrade
    frit: '#b2ccd4',           // horizontal ceramic frit sun-shade stripes across glass
    mullion: '#3c4955',        // dark anodized aluminum mullions
    aluFrame: '#c4cbd1',       // brushed-silver door, storefront & bench frames
    roofDeck: '#9aa0a6',       // flat roof membrane
    roofGym: '#b2b9c1',        // cool architectural standing-seam high-bay roof
    roofDark: '#737b84',       // recessed mechanical roof / louver interior
    plinth: '#c0b9ae',         // concrete base plinth sunk below terrain
    poolDeck: '#d8d4cb',       // outdoor aquatic concrete sundeck
    coping: '#edeae3',         // pool coping border, white gates & deck loungers
    waterRec: '#35b4dd',       // bright turquoise recreation leisure pool
    waterLap: '#2491c9',       // deeper cerulean lap & competition pool
    poolTile: '#1c6ca8',       // blue waterline tile edge
    signDark: '#2b3540',       // dark architectural signage bar
    pole: '#3a424b',           // lamp posts, fence posts & hardware
    hedge: '#477638',          // trimmed campus boxwood hedges
    shrub: '#5d8a45',          // ornamental planting bed foliage
    grassTuft: '#a89f6b',      // California ornamental grasses along CV2 walk
    turf: '#588a41',           // west poolside sunbathing lawn
    backflowBlue: '#276cb5',   // blue water backflow pipe at S 8th St
    redCurb: '#b8423a',        // red curb / safety accent
  };

  const parts = [];
  const push = (g, col) => parts.push(paint(g, col, col === C.glassStore ? 0.45 : col === C.glass ? 0.18 : 0));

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
  function curtainWall(u0, v0, u1, v1, yb, yt, opts = {}) {
    const {
      bay = 3.2, frits = 5, glassCol = C.glass, mullionCol = C.mullion,
      fritCol = C.frit, outSign = 1, depth = 0.24, hasTopTrim = true, pushBars = false,
    } = opts;
    const dx = u1 - u0, dz = v1 - v0, L = Math.hypot(dx, dz);
    if (L < 0.3) return;
    const ang = -Math.atan2(dz, dx);
    const cx = (u0 + u1) / 2, cz = (v0 + v1) / 2, h = yt - yb;
    const place = (w, hh, d, lx, ly, lz, col) => {
      const g = new THREE.BoxGeometry(w, hh, d).translate(lx, ly, lz);
      g.rotateY(ang);
      g.translate(cx, 0, cz);
      push(g, col);
    };
    place(L, h, depth, 0, (yb + yt) / 2, outSign * (0.02 - depth * 0.5), glassCol);
    if (hasTopTrim) place(L + 0.04, 0.16, 0.14, 0, yt - 0.08, outSign * 0.07, mullionCol);
    place(L + 0.04, 0.14, 0.14, 0, yb + 0.07, outSign * 0.07, mullionCol);
    const n = Math.max(1, Math.round(L / bay));
    for (let i = 0; i <= n; i++) {
      const lx = -L / 2 + (i / n) * L;
      place(0.11, h, 0.14, lx, (yb + yt) / 2, outSign * 0.08, mullionCol);
    }
    if (pushBars) {
      place(L - 0.12, 0.09, 0.09, 0, yb + 1.05, outSign * 0.10, mullionCol);
      place(L - 0.12, 0.11, 0.10, 0, yb + 2.25, outSign * 0.09, mullionCol);
    }
    for (let k = 1; k <= frits; k++) {
      const ly = yb + (k / (frits + 1)) * h;
      place(L - 0.06, 0.065, 0.07, 0, ly, outSign * 0.055, fritCol);
    }
  }

  // Overhead swimming-pool pennant flag line stretched between two slender silver poles (Image 2!).
  function addPennantLine(u0, v0, u1, v1, baseH, lineH, flagCount) {
    const dx = u1 - u0, dz = v1 - v0, L = Math.hypot(dx, dz);
    const ang = -Math.atan2(dz, dx);
    for (const [pu, pv] of [[u0, v0], [u1, v1]]) {
      push(new THREE.CylinderGeometry(0.045, 0.055, lineH + 0.4, 6).translate(pu, baseH + (lineH + 0.4) / 2, pv), C.aluFrame);
    }
    // Thin cord line
    const wire = new THREE.BoxGeometry(L, 0.04, 0.04).translate(0, baseH + lineH, 0);
    wire.rotateY(ang); wire.translate((u0 + u1) / 2, 0, (v0 + v1) / 2);
    push(wire, C.aluFrame);
    // Alternating Spartan Blue & Spartan Gold triangular-feel rectangular pennants
    for (let i = 1; i < flagCount; i++) {
      const t = i / flagCount;
      const fx = u0 + dx * t, fz = v0 + dz * t;
      const fg = new THREE.BoxGeometry(0.32, 0.36, 0.04).translate(0, baseH + lineH - 0.2, 0);
      fg.rotateY(ang); fg.translate(fx, 0, fz);
      push(fg, i % 2 ? C.spartanBlue : C.goldAccent);
    }
  }

  // Modern light-grey curved-leg campus bench (CV2 walkway & NE corner, Images 6 & 7).
  function addModernBench(u, v, rot) {
    const gy = gY(u, v);
    const benchParts = [
      [new THREE.BoxGeometry(1.9, 0.08, 0.48).translate(0, 0.46, 0.02), C.aluFrame],
      [new THREE.BoxGeometry(1.9, 0.38, 0.07).rotateX(-0.18).translate(0, 0.72, -0.22), C.aluFrame],
      [new THREE.BoxGeometry(0.08, 0.48, 0.50).translate(-0.78, 0.24, 0), C.pole],
      [new THREE.BoxGeometry(0.08, 0.48, 0.50).translate(0.78, 0.24, 0), C.pole],
    ];
    for (const [g, col] of benchParts) {
      g.rotateY(rot); g.translate(u, gy, v);
      push(g, col);
    }
  }

  // Modern dark single-arm rectangular LED pedestrian lamp post (South promenade, CV2 walk, NE corner).
  function addModernLamp(u, v, armRot) {
    const gy = gY(u, v);
    const lampParts = [
      [new THREE.CylinderGeometry(0.14, 0.17, 0.22, 6).translate(0, 0.11, 0), C.plinth],
      [new THREE.BoxGeometry(0.13, 4.4, 0.13).translate(0, 2.3, 0), C.pole],
      [new THREE.BoxGeometry(0.16, 0.12, 0.95).translate(0, 4.46, 0.42), C.pole],
      [new THREE.BoxGeometry(0.14, 0.05, 0.55).translate(0, 4.38, 0.58), C.portal],
    ];
    for (const [g, col] of lampParts) {
      g.rotateY(armRot); g.translate(u, gy, v);
      push(g, col);
    }
  }

  // Deterministic pseudo-random helper for dark geometric pixel-mosaic facade tiles.
  const h01 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // ============================================================================
  // 1. EXACT FOOTPRINT PLINTH & SOLID BACKING CORE (sunk -1.0 m into slope)
  // ============================================================================
  prismUV(fpUV, -1.0, 0.28, C.plinth);

  span(-40.2, 57.3, -39.5, 15.6, 0.25, 9.6, C.precast);
  span(41.2, 59.4, -3.1, 13.0, 0.25, 9.8, C.precast);
  const elbowCore = [
    [-1.7, 15.1], [-14.0, 17.7], [-15.8, 19.2], [-17.5, 24.8], [-17.5, 12.0], [-1.7, 12.0],
  ];
  prismUV(elbowCore, 0.25, 9.5, C.precast);
  span(-52.0, -17.9, -23.6, 42.3, 0.25, 4.85, C.sandstone);
  span(-52.9, -40.0, -11.5, 42.3, 0.25, 4.85, C.sandstone);
  span(-52.9, -17.9, -11.5, 42.3, 4.85, 10.6, C.metalLight);

  // ============================================================================
  // 2. NORTH FACADE (PASEO DE SAN CARLOS, v = -40.1, u = -42.7 .. +57.9)
  // ============================================================================
  span(-42.7, -36.5, -40.15, -39.4, 0.25, 4.8, C.sandstone);
  span(-42.7, 57.9, -40.15, -39.4, 4.2, 4.85, C.sandstone);
  span(-42.7, 57.9, -40.15, -39.4, 0.25, 0.72, C.sandDark);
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

  // Sweeping silver-grey upper metal panel skin along Paseo (diagonal drop at east end)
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
  for (let i = 0; i < 64; i++) {
    const t = h01(i * 3 + 1), s = h01(i * 3 + 2), w = 0.45 + h01(i * 3 + 3) * 0.95;
    const pu = 30.0 + t * 24.0;
    const py = 5.4 + (s * 0.65 + (1 - t) * 0.35) * 4.2;
    span(pu, pu + w, -40.32, -40.25, py, py + 0.25, C.pixelDark);
  }

  // Tall light-grey clerestory/gym monitor peeking above NW corner behind folded portal (Image 8)
  span(-42.5, -24.0, -39.6, -24.0, 11.2, 13.7, C.metalLight);
  span(-42.6, -23.9, -39.7, -23.9, 13.65, 13.92, C.portal);

  // ============================================================================
  // 3. MAIN ENTRANCE PLAZA & ICONIC FOLDED PORTAL (u = -42.7, v = -40.1..-23.5)
  // ============================================================================
  // Flush ground-matched entrance threshold (main plaza concrete is painted cleanly onto terrain in ground.js)
  const entG = gY(-45.0, -33.0);
  span(-43.5, -39.6, -40.1, -26.8, -0.8, Math.max(entG + 0.04, 0.14), C.poolDeck);

  // Recessed entrance vestibule with crisp silver-framed doors & push-bars
  span(-40.1, -39.7, -39.4, -29.6, 0.15, 4.1, C.glassStore);
  curtainWall(-40.28, -38.7, -40.28, -30.3, 0.18, 3.45, {
    bay: 2.1, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.16, pushBars: true,
  });
  span(-43.2, -40.1, -39.6, -38.7, 0.15, 3.68, C.mullion);
  span(-43.2, -40.1, -30.3, -29.4, 0.15, 3.68, C.mullion);
  span(-43.2, -40.1, -39.6, -29.4, 3.56, 3.76, C.spartanBlueDark);

  // Warm Ocean Caliza sandstone vestibule surround
  span(-43.35, -42.5, -40.15, -38.7, 0.15, 4.85, C.sandstone);
  span(-43.35, -42.5, -30.3, -28.8, 0.15, 4.85, C.sandstone);
  span(-43.4, -42.5, -40.15, -28.8, 3.68, 4.88, C.sandstone);
  span(-43.4, -42.6, -40.18, -39.5, 0.15, 4.88, C.sandstone);
  span(-43.48, -43.38, -39.3, -34.2, 4.16, 4.52, C.signDark);

  // Narrow vertical sidelight glass slot between sandstone vestibule and leaning portal pier
  curtainWall(-42.55, -28.8, -42.55, -26.8, 0.2, 4.85, {
    bay: 1.9, frits: 0, glassCol: C.glass, mullionCol: C.aluFrame, outSign: 1, depth: 0.18,
  });

  // 2nd Floor Main Entrance Curtain Wall
  curtainWall(-42.65, -40.0, -42.65, -26.8, 4.85, 9.95, {
    bay: 2.6, frits: 5, glassCol: C.glass, outSign: 1, depth: 0.22,
  });

  // SCULPTED FOLDED WHITE-GREY ENTRANCE PORTAL — sleek 0.95 m slab, bold 5.3 m cantilever
  profileU([
    [-40.6, 10.42],
    [-27.5, 10.05],
    [-27.5, 0.14],
    [-23.65, 0.14],
    [-26.45, 11.00],
    [-40.6, 11.38],
  ], -48.0, -41.6, C.portal);
  profileU([
    [-40.35, 10.35], [-27.65, 9.98], [-27.65, 10.10], [-40.35, 10.47],
  ], -47.7, -42.4, C.portalSoffit);
  span(-48.12, -47.98, -26.9, -24.1, 2.38, 3.06, C.signDark);

  // ============================================================================
  // 4. SOUTH-WEST WING (7TH ST & SOUTH PROMENADE, IMAGES 8, 9, 10)
  // ============================================================================
  // 4a. NW Corner Projecting Sandstone Volume + 2nd-Floor Open-Air Terrace
  span(-52.25, -41.8, -23.6, -11.4, 0.15, 4.88, C.sandstone);
  span(-52.32, -41.8, -23.68, -11.4, 4.72, 4.94, C.sandDark);
  curtainWall(-50.2, -23.62, -45.6, -23.62, 0.75, 4.05, {
    bay: 2.3, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.18,
  });
  curtainWall(-52.27, -21.8, -52.27, -16.4, 0.25, 3.95, {
    bay: 1.8, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.18, pushBars: true,
  });

  // 2nd Floor Open-Air Balcony Terrace with airy glass balustrade & patio tables
  span(-52.1, -42.0, -23.5, -18.5, 4.86, 5.02, C.poolDeck);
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
  for (const tu of [-49.8, -47.2, -44.6]) {
    span(tu - 0.55, tu + 0.55, -22.4, -21.3, 5.72, 5.82, C.coping);
    span(tu - 0.07, tu + 0.07, -21.92, -21.78, 5.02, 5.72, C.pole);
  }

  // Setback 2nd-floor corner glass studio box behind terrace
  span(-51.3, -35.0, -19.1, -11.2, 4.88, 9.5, C.precast);
  curtainWall(-51.7, -19.4, -36.0, -19.4, 5.0, 9.65, {
    bay: 3.1, frits: 4, glassCol: C.glass, outSign: -1, depth: 0.22,
  });
  curtainWall(-51.75, -19.4, -51.75, -11.2, 5.0, 9.65, {
    bay: 2.75, frits: 4, glassCol: C.glass, outSign: 1, depth: 0.22,
  });
  span(-51.95, -35.0, -19.7, -11.0, 9.62, 10.02, C.portal);

  // 4b. Main 7th Street West Facade (u = -53.5..-52.8, v = -11.5..+42.8, Images 8 & 9!)
  span(-53.45, -52.85, -11.5, 42.8, 0.22, 4.85, C.sandstone);
  // Ground-floor continuous pale sea-green fritted ribbon glass wrapping the SW corner (v = 33.5..42.8, Image 9!)
  curtainWall(-53.48, 33.5, -53.48, 42.8, 0.95, 3.85, {
    bay: 2.6, frits: 6, glassCol: C.glassGreen, mullionCol: C.aluFrame, fritCol: C.coping, outSign: 1, depth: 0.18,
  });
  // Mid-7th-St ground-floor recessed studio glass
  curtainWall(-53.47, -6.0, -53.47, 29.0, 0.95, 3.85, {
    bay: 4.2, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.18,
  });
  for (const pv of [-10.5, 4.5, 19.5, 31.2]) {
    span(-53.52, -52.85, pv - 0.8, pv + 0.8, 0.22, 4.88, C.sandstone);
  }
  // Upper sweeping metal cladding along 7th St (transitions to sleek mid-grey metal panels at SW corner, Image 9!)
  profileU([
    [-11.5, 9.7], [-5.0, 4.85], [32.0, 4.85],
    [32.0, 10.88], [-11.5, 10.88],
  ], -53.55, -52.82, C.metalLight);
  span(-53.56, -52.82, 32.0, 42.88, 4.85, 10.95, C.metalMid); // sleek darker grey SW corner metal panels (Image 9)
  span(-53.62, -52.78, -11.6, 42.92, 10.86, 11.14, C.portal);
  for (let i = 0; i < 72; i++) {
    const t = h01(i * 5 + 11), s = h01(i * 5 + 12), w = 0.45 + h01(i * 5 + 13) * 1.05;
    const pv = -5.5 + t * 28.0;
    const bandCenter = 8.8 - t * 2.1;
    const py = bandCenter + (s - 0.5) * 2.8;
    span(-53.63, -53.54, pv, pv + w, py, py + 0.26, C.pixelDark);
  }

  // 4c. SW CORNER & SOUTH PROMENADE FACADE (v = +42.8, u = -53.5..-17.5, Images 9 & 10!)
  // Ground floor: warm sandstone + long continuous pale sea-green horizontally-fritted glass ribbon!
  span(-53.5, -17.5, 42.15, 42.85, 0.22, 4.88, C.sandstone);
  curtainWall(-53.45, 42.88, -22.5, 42.88, 0.95, 3.85, {
    bay: 3.1, frits: 6, glassCol: C.glassGreen, mullionCol: C.aluFrame, fritCol: C.coping, outSign: 1, depth: 0.18,
  });
  // 2nd Floor SW Corner: mid-grey metal cladding with the iconic PROJECTING BEVEL-FRAMED CORNER WINDOW BOX!
  span(-53.55, -42.5, 42.15, 42.92, 4.88, 10.95, C.metalMid);
  // Projecting corner window hood/frame wrapping SW corner (u = -53.6..-46.5, v = 35.8..42.9, y = 6.2..9.6)
  span(-54.25, -46.2, 35.5, 43.55, 9.55, 9.95, C.portal);    // overhanging top brow
  span(-54.25, -46.2, 35.5, 43.55, 5.95, 6.28, C.portal);    // projecting sill ledge
  span(-46.6, -46.2, 42.6, 43.55, 6.25, 9.60, C.portal);     // right jamb cheek
  span(-54.25, -53.4, 35.5, 35.9, 6.25, 9.60, C.portal);     // north jamb cheek
  curtainWall(-53.95, 35.9, -53.95, 43.1, 6.28, 9.56, {
    bay: 3.5, frits: 0, glassCol: C.glass, mullionCol: C.mullion, outSign: 1, depth: 0.22,
  });
  curtainWall(-53.95, 43.15, -46.6, 43.15, 6.28, 9.56, {
    bay: 3.5, frits: 0, glassCol: C.glass, mullionCol: C.mullion, outSign: 1, depth: 0.22,
  });

  // 2nd Floor South Facade: BOLD PROJECTING SILVER-FRAMED GLASS BOX + SLOPED CANOPY WING (Images 9 & 10!)
  span(-42.5, -17.5, 42.15, 42.92, 4.88, 10.88, C.metalLight);
  // Projecting silver-grey rectangular frame sticking +1.6 m south (u = -42.2..-17.5, v = 42.8..44.45)
  span(-42.4, -17.3, 42.7, 44.55, 9.68, 10.22, C.portal);    // bold cantilevered top frame
  span(-42.4, -17.3, 42.7, 44.55, 4.88, 5.38, C.portal);     // bold cantilevered bottom soffit
  span(-42.4, -41.7, 42.7, 44.55, 5.35, 9.72, C.portal);     // west frame cheek
  curtainWall(-41.7, 44.15, -17.7, 44.15, 5.38, 9.68, {
    bay: 3.0, frits: 2, glassCol: C.glass, mullionCol: C.aluFrame, outSign: 1, depth: 0.22,
  });
  // Horizontal sandstone/silver canopy eyebrow extending east past the south facade & folding diagonally down to pool wall!
  profileV([
    [-17.6, 4.88], [-11.5, 4.88], [-9.2, 0.22], [-10.4, 0.22], [-12.5, 4.25], [-17.6, 4.25],
  ], 42.15, 43.8, C.portal);
  span(-53.6, -17.4, 42.1, 42.98, 10.86, 11.14, C.portal);

  // 4d. East Pool-Facing Facade of SW Wing (u = -17.5, v = +25.4..+42.8, Image 2!)
  span(-18.1, -17.45, 25.4, 42.8, 0.22, 4.8, C.precast);
  // Ground-floor dark glass storefront looking onto the lap pool (visible on far left of Image 2!)
  curtainWall(-17.43, 26.5, -17.43, 40.5, 0.4, 4.4, {
    bay: 3.5, frits: 0, glassCol: C.glassStore, mullionCol: C.mullion, outSign: -1, depth: 0.2,
  });
  curtainWall(-17.43, 25.6, -17.43, 41.4, 4.82, 9.5, {
    bay: 3.0, frits: 3, glassCol: C.glass, outSign: -1, depth: 0.22,
  });
  span(-18.1, -17.1, 25.4, 42.85, 9.5, 10.85, C.metalLight);
  span(-18.1, -16.75, 25.2, 42.9, 9.48, 10.02, C.portal);

  // ============================================================================
  // 5. SOUTH POOL-FACING COURTYARD FACADE & CURVED ELBOW (Image 2!)
  // ============================================================================
  span(-1.8, 41.5, 15.8, 16.5, 0.22, 4.78, C.precast);
  curtainWall(20.0, 16.54, 27.2, 16.54, 0.45, 3.25, {
    bay: 1.8, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.18, pushBars: true,
  });
  curtainWall(1.0, 16.54, 18.0, 16.54, 3.2, 4.2, {
    bay: 3.4, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.16,
  });
  // East step & bump-out ground floor (facing the connected Big Olympic Pool deck!)
  span(41.3, 60.05, 13.1, 13.8, 0.22, 4.78, C.precast);
  span(59.5, 60.1, -3.3, 13.8, 0.22, 4.78, C.precast);
  span(57.3, 58.0, -40.1, -3.1, 0.22, 4.78, C.precast);
  curtainWall(58.04, -24.0, 58.04, -5.0, 0.5, 3.7, {
    bay: 3.8, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.18,
  });
  // Projecting corner glass lookout window on the SE bump-out overlooking both pools (Image 4!)
  curtainWall(60.14, 6.0, 60.14, 13.2, 5.4, 9.3, {
    bay: 2.4, frits: 2, glassCol: C.glass, outSign: -1, depth: 0.2,
  });

  // Sweeping 2nd-floor CURVED GLASS OVERLOOK wrapping inner elbow (9->8->7->6) and straight to u=+16
  const elbowSegs = [
    [-17.45, 25.5, -16.4, 20.1],
    [-16.4, 20.1, -14.4, 18.8],
    [-14.4, 18.8, -1.7, 16.45],
    [-1.7, 16.45, 16.2, 16.45],
  ];
  for (const [ua, va, ub, vb] of elbowSegs) {
    const dx = ub - ua, dz = vb - va, L = Math.hypot(dx, dz);
    const ang = -Math.atan2(dz, dx);
    const gw = new THREE.BoxGeometry(L + 0.25, 4.56, 0.55).translate(0, 2.5, -0.24);
    gw.rotateY(ang); gw.translate((ua + ub) / 2, 0, (va + vb) / 2);
    push(gw, C.precast);
    curtainWall(ua, va, ub, vb, 4.8, 9.48, {
      bay: 2.8, frits: 4, glassCol: C.glass, outSign: 1, depth: 0.22,
    });
    const ev = new THREE.BoxGeometry(L + 0.4, 0.56, 1.5).translate(0, 9.76, 0.5);
    ev.rotateY(ang); ev.translate((ua + ub) / 2, 0, (va + vb) / 2);
    push(ev, C.portal);
  }

  // BOLD DIAGONAL CHARCOAL-SLATE METAL FASCIA cutting across south pool wall (Images 2 & 4!)
  profileV([
    [4.5, 9.65], [16.5, 4.78], [41.55, 4.78], [41.55, 10.35], [4.5, 10.35],
  ], 16.2, 16.92, C.metalDark);
  for (let ru = 17.5; ru <= 40.5; ru += 2.3) {
    span(ru - 0.06, ru + 0.06, 16.90, 17.00, 4.82, 10.3, C.mullion);
  }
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
  // 6. ROOF MEMBRANES & REAL DAYLIGHT SILVER-GREY HIGH-BAY GYM CLERESTORY (Images 2 & 4!)
  // ============================================================================
  span(-42.5, 57.6, -39.6, 16.1, 9.5, 10.15, C.roofDeck);
  span(41.2, 59.8, -3.1, 13.4, 9.5, 10.05, C.roofDeck);
  span(-52.8, -17.9, -11.5, 42.3, 10.1, 10.55, C.roofDeck);

  // Daylight light silver-grey corrugated high-bay gym clerestory (canted east wall, Images 2 & 4!)
  profileV([
    [-24.0, 10.1],
    [45.5, 10.1],
    [39.5, 16.0],
    [-24.0, 15.6],
  ], -30.5, 7.5, C.gymClad);
  profileV([
    [-24.15, 15.58], [39.62, 15.98], [39.62, 16.24], [-24.15, 15.84],
  ], -30.65, 7.65, C.roofGym);
  for (let su = -20.0; su <= 35.0; su += 5.5) {
    const sy = 15.85 + ((su + 24.0) / 63.5) * 0.4;
    span(su - 0.14, su + 0.14, -29.8, 6.8, sy - 0.02, sy + 0.16, C.metalMid);
  }
  // Subtle horizontal corrugated rib lines + muted architectural signage/vent bands
  for (const ry of [11.6, 12.6, 13.6, 14.6]) {
    span(-23.8, 39.2, 7.48, 7.56, ry, ry + 0.10, C.gymRib);
    span(-23.8, 39.2, -30.56, -30.48, ry, ry + 0.10, C.gymRib);
  }
  span(23.0, 35.5, 7.46, 7.62, 13.3, 14.5, C.gymVent);
  span(-10.0, 16.0, 7.48, 7.58, 12.6, 14.2, C.gymRib); // subtle darker grey architectural text band
  span(-16.0, 26.0, -30.62, -30.46, 13.5, 14.7, C.gymVent);

  // Sleek low-profile louvered rooftop mechanical screens
  span(-45.5, -25.5, 8.0, 26.0, 10.55, 11.82, C.metalMid);
  span(-45.0, -26.0, 8.5, 25.5, 11.74, 11.88, C.roofDark);
  for (const ly of [10.95, 11.35]) {
    span(-45.6, -25.4, 7.94, 26.06, ly, ly + 0.10, C.roofDark);
  }
  span(44.5, 55.2, -27.5, -10.5, 10.15, 11.55, C.metalMid);
  span(45.0, 54.7, -27.0, -11.0, 11.48, 11.62, C.roofDark);

  // ============================================================================
  // 7. UNIFIED, CONNECTED OUTDOOR AQUATIC COMPLEX (Images 1, 2, 3, 4, 5, 6, 7)
  // Connects the small courtyard pools seamlessly east into the big 50m Olympic pool!
  // ============================================================================
  // 7a. ONE Continuous Raised Concrete Aquatics Deck (sunk -1.1 m so zero floating on slope!)
  prismUV(unifiedDeckPoly, -1.1, deckY, C.poolDeck);

  // 7b. West Poolside Sunbathing Turf Lawn (bottom-left of Image 2!)
  span(-16.8, -8.2, 26.0, 41.5, deckY, deckY + 0.06, C.turf);
  span(-17.0, -8.0, 25.8, 26.05, deckY, deckY + 0.12, C.coping);
  span(-8.2, -7.95, 25.8, 41.6, deckY, deckY + 0.12, C.coping);

  // 7c. CONNECTED SMALL POOLS (6-Lane Recreation Lap Pool + Connecting Water Channel + Curved Leisure Pool, Images 1 & 2!)
  // Rectangular 6-lane recreation lap pool (west: u in [-6.2, +17.5], v in [23.8, 38.6])
  span(-6.9, 18.2, 23.1, 39.3, deckY, deckY + 0.08, C.coping);
  span(-6.2, 17.5, 23.8, 38.6, deckY, deckY + 0.11, C.poolTile);
  span(-5.8, 17.1, 24.2, 38.2, deckY, deckY + 0.14, C.waterLap);
  // 5 lane lines + starting blocks on west lap pool
  for (let l = 1; l <= 5; l++) {
    const lv = 24.2 + (l / 6) * (38.2 - 24.2);
    span(-5.6, 16.9, lv - 0.08, lv + 0.08, deckY + 0.14, deckY + 0.20, l % 2 ? C.coping : C.spartanBlue);
  }
  for (let b = 0; b < 6; b++) {
    const bv = 25.2 + b * 2.25;
    span(-6.8, -6.15, bv - 0.30, bv + 0.30, deckY + 0.08, deckY + 0.56, C.coping);
  }
  // Overhead blue & gold pennant flag strings spanning the west lap pool (Image 2!)
  addPennantLine(-1.2, 22.8, -1.2, 39.6, deckY, 2.4, 18);
  addPennantLine(12.8, 22.8, 12.8, 39.6, deckY, 2.4, 18);

  // Curved organic leisure pool (east: u in [21.5, 49.5], v in [23.5, 38.8]) CONNECTED to the lap pool!
  const recPts = [];
  const recSegs = 28;
  const recCu = 35.5, recCv = 31.2;
  for (let i = 0; i < recSegs; i++) {
    const a = (i / recSegs) * Math.PI * 2;
    const rx = 14.0, rz = 7.3;
    const pinch = 1.0 - 0.28 * Math.exp(-Math.pow(Math.cos(a) - 0.15, 2) * 7.5) * (Math.sin(a) < 0 ? 1 : 0.55);
    const u = recCu + Math.cos(a) * rx;
    const v = recCv + Math.sin(a) * rz * pinch + 1.2 * Math.sin(a * 2);
    recPts.push([u, v]);
  }
  const scalePoly = (pts, cu, cv, sx, sz) => pts.map(([u, v]) => [cu + (u - cu) * sx, cv + (v - cv) * sz]);
  prismUV(scalePoly(recPts, recCu, recCv, 1.045, 1.08), deckY, deckY + 0.08, C.coping);
  prismUV(recPts, deckY, deckY + 0.11, C.poolTile);
  prismUV(scalePoly(recPts, recCu, recCv, 0.96, 0.93), deckY, deckY + 0.14, C.waterRec);
  // Water channel connecting the north-east corner of the lap pool directly into the leisure pool (Images 1 & 2!)
  span(16.6, 25.0, 23.2, 29.4, deckY, deckY + 0.08, C.coping);
  span(16.8, 24.8, 23.8, 28.8, deckY, deckY + 0.11, C.poolTile);
  span(16.8, 24.8, 24.2, 28.4, deckY, deckY + 0.145, C.waterRec);
  // Shallow entry steps on east curve of leisure pool
  for (let s = 0; s < 3; s++) {
    span(45.0 + s * 0.9, 45.8 + s * 0.9, 29.2 + s * 0.4, 33.8 - s * 0.4, deckY + 0.12, deckY + 0.16 + s * 0.015, C.coping);
  }

  // 7d. BIG 50-METER OLYMPIC COMPETITION POOL (East side: u in [65.0, 88.8], v in [-20.8, +29.2], Images 1, 2, 3!)
  span(64.2, 89.6, -21.6, 30.0, deckY, deckY + 0.08, C.coping);
  span(65.0, 88.8, -20.8, 29.2, deckY, deckY + 0.11, C.poolTile);
  span(65.4, 88.4, -20.4, 28.8, deckY, deckY + 0.14, C.waterLap);
  // 8 crisp longitudinal swimming lane lines (running north-south along v = -20..+28.4!)
  for (let l = 1; l <= 8; l++) {
    const lu = 65.4 + (l / 9) * (88.4 - 65.4);
    span(lu - 0.09, lu + 0.09, -20.2, 28.6, deckY + 0.14, deckY + 0.21, l % 2 ? C.coping : C.spartanBlue);
    // Gold 5-meter warning segments near both ends of each lane
    span(lu - 0.10, lu + 0.10, -20.2, -15.5, deckY + 0.14, deckY + 0.22, C.goldAccent);
    span(lu - 0.10, lu + 0.10, 24.0, 28.6, deckY + 0.14, deckY + 0.22, C.goldAccent);
  }
  // Competition starting blocks along both North (v = -21.4) and South (v = +29.8) ends
  for (let b = 0; b < 9; b++) {
    const bu = 66.7 + b * 2.55;
    span(bu - 0.34, bu + 0.34, -21.5, -20.85, deckY + 0.08, deckY + 0.68, C.coping);
    span(bu - 0.34, bu + 0.34, 29.25, 29.9, deckY + 0.08, deckY + 0.68, C.coping);
  }
  // Overhead competition backstroke pennant flag strings (North & South ends of the 50m pool!)
  addPennantLine(64.4, -15.2, 89.4, -15.2, deckY, 2.5, 24);
  addPennantLine(64.4, 23.8, 89.4, 23.8, deckY, 2.5, 24);
  // Rolled blue lane-line storage reels & lifeguard chairs along the east competition pool deck
  for (const rv of [-12.0, -4.0, 6.0, 14.0]) {
    push(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 8).rotateX(Math.PI / 2).translate(91.8, deckY + 0.52, rv), C.spartanBlue);
    span(91.3, 92.3, rv - 1.05, rv + 1.05, deckY, deckY + 0.14, C.aluFrame);
  }
  for (const [lu, lv] of [[62.4, -4.0], [62.4, 14.0], [91.4, 22.0]]) {
    span(lu - 0.45, lu + 0.45, lv - 0.45, lv + 0.45, deckY + 0.05, deckY + 1.55, C.aluFrame);
    span(lu - 0.42, lu + 0.42, lv - 0.42, lv + 0.42, deckY + 1.55, deckY + 1.85, C.coping);
  }

  // 7e. Poolside Umbrellas, Loungers & Courtyard Lights (Images 2 & 4)
  const umbrellaCoords = [
    [-3.5, 40.3], [4.5, 40.3], [12.5, 40.3],
    [19.8, 34.5], [19.8, 30.8], [51.5, 34.0], [52.5, 25.0],
    [61.8, 22.0], [61.8, 28.0], [91.2, 1.0],
  ];
  for (const [uu, uv] of umbrellaCoords) {
    push(new THREE.CylinderGeometry(0.05, 0.06, 2.35, 6).translate(uu, deckY + 1.18, uv), C.pole);
    push(new THREE.ConeGeometry(1.55, 0.55, 8).translate(uu, deckY + 2.32, uv), C.spartanBlue);
  }
  const loungerCoords = [
    [-4.5, 21.2, 0], [-2.2, 21.2, 0], [0.1, 21.2, 0], [2.4, 21.2, 0],
    [4.7, 21.2, 0], [7.0, 21.2, 0], [9.3, 21.2, 0], [11.6, 21.2, 0],
    [52.2, 29.0, Math.PI / 2], [52.2, 26.6, Math.PI / 2], [52.2, 21.0, Math.PI / 2], [52.2, 18.6, Math.PI / 2],
  ];
  for (const [lu, lv, lrot] of loungerCoords) {
    const seat = new THREE.BoxGeometry(0.75, 0.16, 1.85).translate(0, deckY + 0.34, 0);
    const back = new THREE.BoxGeometry(0.75, 0.55, 0.14).rotateX(-0.55).translate(0, deckY + 0.61, -0.78);
    for (const part of [seat, back]) {
      part.rotateY(lrot); part.translate(lu, 0, lv);
      push(part, C.coping);
    }
  }
  // Tall pool courtyard light poles (matching Images 2 & 4)
  for (const [pu, pv] of [[18.5, 19.6], [29.0, 19.6], [40.0, 19.6], [53.0, 17.5], [61.5, -10.0], [61.5, 8.0], [92.5, -14.0], [92.5, 16.0]]) {
    span(pu - 0.08, pu + 0.08, pv - 0.08, pv + 0.08, deckY, deckY + 4.8, C.pole);
    span(pu - 0.28, pu + 0.28, pv - 0.16, pv + 0.16, deckY + 4.8, deckY + 5.04, C.portal);
  }

  // ============================================================================
  // 8. NORTH & SOUTH AQUATICS SUPPORT PAVILIONS (w1078136776 & w1078136777!)
  // ============================================================================
  // 8a. NORTH AQUATICS PAVILION (w1078136776: u in [57.9, 94.5], v in [-40.1, -26.4], Image 7!)
  const nPavTop = deckY + 4.95;
  span(61.8, 94.5, -39.9, -26.4, -1.0, deckY + 3.05, C.wallCream);   // cream lower stucco
  span(57.9, 62.1, -40.1, -37.9, -1.0, deckY + 4.85, C.wallCream);   // west connector wing
  // Continuous recessed dark-framed horizontal clerestory ribbon window (North & East, Image 7!)
  curtainWall(62.2, -39.92, 94.45, -39.92, deckY + 3.02, deckY + 3.68, {
    bay: 2.8, frits: 0, glassCol: C.glassStore, mullionCol: C.mullion, outSign: -1, depth: 0.22,
  });
  curtainWall(94.52, -39.85, 94.52, -26.45, deckY + 3.02, deckY + 3.68, {
    bay: 2.6, frits: 0, glassCol: C.glassStore, mullionCol: C.mullion, outSign: -1, depth: 0.22,
  });
  // Dark charcoal horizontal-paneled upper fascia & crisp silver coping (Image 7!)
  span(61.7, 94.62, -40.05, -26.3, deckY + 3.68, nPavTop, C.metalDark);
  span(61.65, 94.68, -40.12, -26.25, nPavTop - 0.14, nPavTop + 0.12, C.metalMid);
  span(62.1, 94.2, -39.6, -26.7, nPavTop - 0.18, nPavTop - 0.04, C.roofDeck);
  // Subtle diagonal Spartan Blue architectural stripe on the pool-facing south wall (v = -26.4)
  profileV([
    [62.2, deckY], [71.5, deckY], [74.5, deckY + 3.68], [62.2, deckY + 3.68],
  ], -26.38, -26.28, C.spartanBlue);
  curtainWall(76.0, -26.34, 91.0, -26.34, deckY + 0.1, deckY + 2.7, {
    bay: 3.0, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.16,
  });

  // 8b. SOUTH AQUATICS PAVILION (w1078136777: u in [56.3, 94.2], v in [34.5, 42.8], Images 4 & 6!)
  const sPavTop = deckY + 4.75;
  span(56.3, 94.2, 34.5, 42.8, -1.0, deckY + 3.25, C.wallCream);      // warm cream lower stucco
  span(56.22, 94.3, 34.42, 42.9, deckY + 3.25, deckY + 4.10, C.metalDark); // bold dark charcoal horizontal fascia (Images 4 & 6!)
  span(56.25, 94.26, 34.45, 42.86, deckY + 4.10, sPavTop, C.wallCream);    // cream upper parapet
  span(56.18, 94.34, 34.38, 42.94, sPavTop - 0.12, sPavTop + 0.12, C.portal);
  span(56.7, 93.8, 34.9, 42.4, sPavTop - 0.16, sPavTop - 0.04, C.roofDeck);
  // Pool-facing aquatics office windows & doors on north face (v = 34.5, Image 2!)
  curtainWall(60.0, 34.46, 90.0, 34.46, deckY + 0.4, deckY + 2.8, {
    bay: 3.8, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.18,
  });

  // ============================================================================
  // 9. TALL CONCRETE + WOOD/CORTEN PRIVACY WALLS & S 8TH ST GATES (Images 4, 5, 6!)
  // ============================================================================
  // 9a. SOUTH AQUATICS PERIMETER WALL (v = 42.3, u in [-17.4, +42.0]) — solid cream wall + angled brown louver cutouts!
  const wallH = deckY + 2.95;
  span(-17.4, 42.0, 41.95, 42.55, -0.8, deckY + 1.55, C.precast); // solid lower half
  // Alternating solid white pilasters & recessed angled brown wood/corten louver bays (Images 4 & 5!)
  for (let bu = -17.0; bu < 41.0; bu += 7.4) {
    const bu1 = Math.min(41.8, bu + 6.2);
    // White concrete pilaster between louver bays
    span(bu - 0.65, bu + 0.55, 41.90, 42.60, -0.8, wallH + 0.08, C.precast);
    // Recessed brown wood/corten angled louver screen bay
    if (bu1 - bu > 1.2) {
      span(bu + 0.55, bu1, 42.05, 42.45, deckY + 1.55, wallH, C.cortenWood);
      for (let lu = bu + 1.0; lu < bu1 - 0.2; lu += 0.65) {
        span(lu, lu + 0.12, 42.44, 42.54, deckY + 1.58, wallH - 0.05, C.cortenDark);
      }
      // White sloped concrete diagonal cheek flanking the cutout (distinctive trapezoidal slant in Image 4!)
      profileV([
        [bu + 0.45, deckY + 1.55], [bu + 1.55, deckY + 1.55], [bu + 0.45, wallH],
      ], 41.94, 42.56, C.precast);
    }
  }
  span(41.2, 42.2, 41.90, 42.62, -0.8, wallH + 0.08, C.precast);

  // 9b. S 8TH STREET WHITE DIAGONAL-SLAT SECURITY GATES, BOLLARDS, FLAGPOLE & BLUE PHONE (Images 4 & 5!)
  // Two wide white slatted metal gates (u = 42.2..56.3, v = 42.25)
  span(42.2, 56.3, 42.10, 42.42, deckY + 0.05, wallH, C.coping);
  for (const gu of [42.25, 45.7, 49.2, 52.8, 56.2]) {
    span(gu - 0.08, gu + 0.08, 42.05, 42.50, deckY, wallH + 0.06, C.portal);
  }
  // Subtle diagonal louver shadow bars across the white gate leaves
  for (let su = 42.8; su <= 55.6; su += 0.9) {
    span(su, su + 0.14, 42.40, 42.48, deckY + 0.2, wallH - 0.15, C.metalMid);
  }
  // Blue SJSU Emergency Phone Tower (u = 41.3, v = 43.2), tall white flagpole (u = 37.6) & blue backflow pipe (u = 39.6)
  const gGate = gY(41.3, 43.2);
  span(41.12, 41.48, 43.05, 43.40, gGate - 0.2, gGate + 2.85, C.spartanBlue);
  span(41.18, 41.42, 43.12, 43.34, gGate + 2.85, gGate + 3.15, C.portal); // blue beacon cap
  push(new THREE.CylinderGeometry(0.10, 0.16, 11.5, 8).translate(37.6, gGate + 5.75, 43.3), C.coping); // white flagpole
  span(39.0, 40.3, 43.05, 43.32, gGate + 0.55, gGate + 0.85, C.backflowBlue); // blue fire backflow assembly
  span(39.1, 39.32, 43.08, 43.30, gGate - 0.1, gGate + 0.85, C.backflowBlue);
  span(40.0, 40.22, 43.08, 43.30, gGate - 0.1, gGate + 0.85, C.backflowBlue);
  // Stainless steel bollards across the S 8th St promenade threshold (Image 4!)
  for (const bu of [40.5, 44.5, 48.5, 52.5]) {
    const by = gY(bu, 49.4);
    push(new THREE.CylinderGeometry(0.09, 0.10, 0.95, 8).translate(bu, by + 0.45, 49.4), C.aluFrame);
  }

  // 9c. EAST AQUATICS PERIMETER WALL BETWEEN BIG POOL & CAMPUS VILLAGE 2 (u = 94.3, v in [-26.4, +34.5], Image 6!)
  span(93.95, 94.60, -26.4, 34.5, -1.0, deckY + 1.65, C.precast); // tall solid cream concrete wall
  // Angled brown wood/corten privacy louver screens topping the entire CV2-facing wall (Images 2 & 6!)
  for (let bv = -25.8; bv < 33.8; bv += 7.5) {
    const bv1 = Math.min(34.2, bv + 6.3);
    span(93.90, 94.66, bv - 0.55, bv + 0.55, -1.0, wallH + 0.10, C.precast);
    if (bv1 - bv > 1.2) {
      span(94.08, 94.50, bv + 0.55, bv1, deckY + 1.65, wallH + 0.05, C.cortenWood);
      for (let lv = bv + 1.0; lv < bv1 - 0.2; lv += 0.65) {
        span(94.48, 94.58, lv, lv + 0.12, deckY + 1.68, wallH, C.cortenDark);
      }
    }
  }
  span(93.90, 94.66, 33.7, 34.6, -1.0, wallH + 0.10, C.precast);

  // ============================================================================
  // 10. STREETSCAPE DETAILS: HEDGES, BENCHES, LAMPS & TRASH BINS (Images 5–10)
  // ============================================================================
  // 10a. South Promenade (between SRAC & Washburn Hall, Images 5, 9, 10!)
  // Low trimmed green boxwood hedge along SRAC south facade & south aquatics wall
  for (let hu = -52.5; hu <= 36.0; hu += 6.0) {
    const hy = gY(hu + 2.5, 43.3);
    span(hu, Math.min(36.8, hu + 5.4), 42.95, 43.75, hy - 0.25, hy + 0.58, C.hedge);
  }
  // Low hedge along Washburn lawn edge on south side of promenade (v = 50.8)
  for (let hu = -48.0; hu <= 38.0; hu += 7.0) {
    const hy = gY(hu + 3.0, 50.9);
    span(hu, Math.min(40.0, hu + 6.2), 50.45, 51.35, hy - 0.25, hy + 0.68, C.hedge);
  }
  // Two square sandstone/concrete trash bins flanking the SW 7th St entry (Images 9 & 10!)
  for (const [tu, tv] of [[-48.2, 44.8], [-44.6, 48.2]]) {
    const ty = gY(tu, tv);
    span(tu - 0.44, tu + 0.44, tv - 0.44, tv + 0.44, ty - 0.2, ty + 0.92, C.sandstone);
    span(tu - 0.34, tu + 0.34, tv - 0.34, tv + 0.34, ty + 0.90, ty + 0.96, C.pole);
  }
  // Modern dark single-arm LED pedestrian lamp posts along south promenade curb (Images 5, 9, 10!)
  for (const lu of [-36.0, -18.0, 0.0, 18.0, 35.0]) {
    addModernLamp(lu, 49.4, Math.PI); // arm facing north over the promenade
  }

  // 10b. CV2 <-> Big Pool Walkway (u in [95.0, 106.5], v in [-44, +43], Images 6 & 7!)
  // Modern light-grey curved-leg park benches lined cleanly on the west edge of the walk facing CV2 (Image 6!)
  for (const bv of [-24.0, -8.0, 8.0, 22.0]) {
    addModernBench(97.9, bv, Math.PI / 2); // facing +u (east toward CV2 walkway)
  }
  // Bench near NE corner across from w1078136776 (Image 7!)
  addModernBench(104.2, -42.5, Math.PI);
  // Modern dark pedestrian lamps along CV2 walkway (east & west edges, Images 6 & 7!)
  for (const lv of [-36.0, -16.0, 2.0, 20.0, 36.0]) {
    addModernLamp(104.2, lv, -Math.PI / 2); // arm facing west over walkway
  }
  // Organic low-poly green shrubs & California ornamental grass mounds along BOTH sides of the CV2 walkway (Image 6!)
  for (let sv = -32.0; sv <= 36.0; sv += 3.8) {
    const gyW = gY(96.3, sv);
    const colW = Math.round(sv) % 2 === 0 ? C.shrub : C.grassTuft;
    const radW = 0.72 + (Math.abs(Math.sin(sv * 1.7)) * 0.26);
    push(new THREE.IcosahedronGeometry(radW, 0).scale(1.25, 0.68, 1.35).translate(96.2, gyW + 0.34, sv), colW);
    if (sv > -32 && sv < 32) {
      const gyE = gY(105.4, sv);
      const colE = Math.round(sv) % 3 === 0 ? C.grassTuft : C.hedge;
      push(new THREE.IcosahedronGeometry(0.76, 0).scale(1.15, 0.72, 1.30).translate(105.4, gyE + 0.36, sv), colE);
    }
  }

  // 10c. NE Corner Landscaping in front of North Aquatics Pavilion (w1078136776, Image 7!)
  for (let nu = 63.0; nu <= 92.0; nu += 5.5) {
    const ny = gY(nu + 2.0, -40.8);
    span(nu, Math.min(93.5, nu + 4.8), -41.4, -40.2, ny - 0.25, ny + 0.72, C.hedge);
  }
  // Low hedge framing the north mulch island + dark lamp post + modern trash bin (Image 7!)
  for (let nu = 64.0; nu <= 90.0; nu += 6.5) {
    const ny = gY(nu + 2.5, -45.5);
    span(nu, Math.min(91.5, nu + 5.6), -46.2, -44.8, ny - 0.25, ny + 0.55, C.shrub);
  }
  addModernLamp(82.0, -44.2, 0);
  const trY = gY(66.5, -46.4);
  span(66.15, 66.85, -46.75, -46.05, trY - 0.2, trY + 0.95, C.pole);
  span(66.22, 66.78, -46.68, -46.12, trY + 0.92, trY + 1.02, C.aluFrame);

  // Merge all colored parts into ONE draw call sharing solidMaterial(true).
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = rotY;

  // Collision outlines: keep SRAC's real building footprint + add the South & East 3m aquatics perimeter walls
  // (non-overlapping rings so players walk freely on the CV2 walkway & south promenade without passing through walls).
  const rectRing = (u0, u1, v0, v1) => [
    toWorld(u0, v0), toWorld(u0, v1), toWorld(u1, v1), toWorld(u1, v0),
  ];
  mesh.userData.collide = [
    outer,
    rectRing(-17.3, 56.2, 41.95, 42.55),  // South aquatics perimeter wall & S 8th St gates
    rectRing(93.95, 94.60, -26.3, 34.4),  // East Big Pool perimeter wall along CV2 walkway
  ];
  // Walkable floor elevation across the unified aquatics deck (if player flies/lands inside the pool complex).
  const deckWorldY = y0 + deckY;
  mesh.userData.floorAt = (wx, wz) => {
    const [u, v] = toUV([wx, wz]);
    return inDeck(u, v) ? deckWorldY : -Infinity;
  };
  return mesh;
}
