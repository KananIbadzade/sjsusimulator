// landmarks/business_tower.js: Business Tower (BT, OSM w25774833) — Lucas College & Graduate School of Business, SJSU.
// Built 1969-1971 at S 10th St & E San Antonio St (connected on its SSE side to Boccardo Business Center).
//
// Sources verified for this model:
// - Local overhead illustrations: data-images/main-campus/BT/business-tower.jpg and business-tower-from-bbc.jpg
//   (shows wrap-around Level-2 podium deck & white parapet, slimmer 9-story fin tower shaft, centered rectangular
//   rooftop penthouse with recessed roof cap, low open SSE walkway bridge to BBC, and wide west/SW exterior stairs).
// - Real daylight exterior photo: https://www.sjsu.edu/cob/pics/COB%20Hero%20Image_April2026_1355%20x%20500.png
//   (bottom-left panel confirms 2-2-2-2 paired twin-slot bays on long faces, 2-1-2 bay rhythm on short faces, warm
//   limestone-cream concrete piers/panels, crisp bright-white fins & top parapet band, and deep dark recessed glazing).
// - USGS 3DEP LiDAR (CA_SantaClaraCounty_2020, cached):
//   * Lower sunken court ground = 0.00 m (building.base); upper west campus walk = +2.05 m (~+1.85 m on 3 m DTM).
//   * Wrap-around Level-2 podium deck = +4.24 m (parapet top = +5.22 m), matching the 31.66 m x 23.02 m OSM ring.
//   * SSE open walkway bridge to BBC = +4.25 m deck, +5.25 m side parapets (no 2-story enclosed upper box).
//   * Slimmer upper tower shaft = 28.20 m x 19.60 m (U in [-13.75, +14.45], V in [-9.45, +10.15]), inset ~1.7 m inside
//     the podium on all four sides; open concourse colonnade from +4.24 m to +8.55 m; 8 upper office stories above.
//   * Main roof deck = +38.55 m (~building.h = 38.64 m); main parapet = +39.9 m; centered rectangular penthouse
//     U in [-5.55, +5.45] (11.0 m) x V in [-3.15, +4.05] (7.2 m), roof = +42.56 m (+4.0 m above main roof deck).
//   * West exterior stair (V in [-2.8, +3.6]): climbs from west walk (~+1.85 m at U=-25.4) to mid-landing (+3.20 m,
//     U in [-20.8, -18.2]) and up to the Level-2 concourse deck (+4.24 m at U=-15.83).
// - Note: data-images/details/accessibility/business-tower-stairs.jpg shows the Student Union East Plaza stairs beside
//   the Service Building (w411543435) and Campus ATM Center (w411542756), ~65 m west of BT — NOT stairs on BT itself.
// - Inferred without a ground-level close-up: lower sunken-court lobby door layout beneath the podium deck and exact
//   concourse lobby mullion spacing.
export default function businessTower({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const y0 = building.base;
  const H = building.h || 38.64;

  // Exact 8-vertex OSM outer ring in local coordinates around (cx, cz).
  // Vertices 2, 3, 4, 5 define the 31.66 m x 23.02 m Level-2 podium footprint;
  // vertices 6, 7, 0, 1 define the 5.0 m x 7.9 m SSE open walkway bridge to Boccardo Business Center.
  const ring = building.rings[0].map(([x, z]) => [x - cx, z - cz]);

  // Orthogonal tower axes from the OSM main rectangle (v2, v3, v4, v5)
  const rcx = (ring[2][0] + ring[3][0] + ring[4][0] + ring[5][0]) * 0.25;
  const rcz = (ring[2][1] + ring[3][1] + ring[4][1] + ring[5][1]) * 0.25;
  const uDx = ring[4][0] - ring[3][0], uDz = ring[4][1] - ring[3][1];
  const W = Math.hypot(uDx, uDz); // ~31.66 m (long axis ENE)
  const ux = uDx / W, uz = uDz / W;
  const vx = -uz, vz = ux;        // perpendicular SSE (+V points toward Boccardo Business Center)
  const D = Math.hypot(ring[5][0] - ring[4][0], ring[5][1] - ring[4][1]); // ~23.02 m (short axis SSE)
  const halfU = W * 0.5;
  const halfV = D * 0.5;
  const theta = Math.atan2(-uz, ux); // rotates local +X -> U, local +Z -> V

  const toUV = ([x, z]) => {
    const rx = x - rcx, rz = z - rcz;
    return [rx * ux + rz * uz, rx * vx + rz * vz];
  };
  const uvToWorldXZ = (u, v) => [cx + rcx + u * ux + v * vx, cz + rcz + u * uz + v * vz];
  const uvRing = ring.map(toUV);

  // SSE bridge extents directly from OSM vertices 6, 7, 0, 1
  const brU0 = Math.min(uvRing[0][0], uvRing[1][0]);
  const brU1 = Math.max(uvRing[6][0], uvRing[7][0]);
  const brV0 = halfV - 0.15;
  const brV1 = Math.max(uvRing[0][1], uvRing[7][1]) + 0.25; // meet BBC north wall cleanly

  // Upper 9-story tower shaft extents measured from USGS 3DEP LiDAR (28.20 m x 19.60 m, inset ~1.7 m inside podium)
  const uOff = 0.35;
  const vOff = 0.35;
  const sW = 28.20;
  const sD = 19.60;
  const halfSU = sW * 0.5;
  const halfSV = sD * 0.5;
  const sU0 = uOff - halfSU, sU1 = uOff + halfSU; // [-13.75, +14.45]
  const sV0 = vOff - halfSV, sV1 = vOff + halfSV; // [ -9.45, +10.15]

  // Palette matched to SJSU COB daylight hero photo, overhead illustrations, and adjacent BBC complex
  const C = {
    concrete: '#e4ddd0',       // warm limestone-cream precast concrete piers & solid wall panels
    concreteLit: '#f5f2ea',    // crisp bright off-white vertical fins, sunshades, podium & crown parapet
    concreteShade: '#d2cab9',  // recessed slot reveals & precast panel joint seams
    concreteDark: '#bfb6a6',   // parapet caps, stair risers & base trim
    podiumBand: '#9c5641',     // warm red-brown underside fascia echoing adjacent BBC Level-2 band
    baseWall: '#2e4544',       // dark slate-teal recessed lobby & lower-court wall
    baseDark: '#2c343a',       // deep charcoal colonnade soffit & entry canopy frames
    mullion: '#cfd5da',        // anodized silver-aluminum storefront mullions & stair handrails
    glass: '#2c3438',          // deep dark bronze-charcoal recessed tower office glazing (glows at Night)
    glassLobby: '#2a414c',     // recessed lobby glazing (glows warmly at Night)
    louverDark: '#21272b',     // top attic clerestory shadow slot & penthouse vents
    roofDeck: '#9e978e',       // flat brown-grey gravel/TPO roof membrane (matches business-tower.jpg)
    penthouse: '#e2ded6',      // pale concrete centered rectangular rooftop mechanical penthouse
    paving: palette.paving || '#cfc8bc',
    steps: palette.steps || '#d4cdc1',
    plinth: palette.base || '#c7beb0',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => parts.push(paint(geo, col, glow));

  // Oriented box in podium (u, y, v) space: u in [uA, uB], y in [yA, yB], v in [vA, vB]
  function uvBox(uA, uB, yA, yB, vA, vB, col, glow = 0) {
    const wu = uB - uA, hy = yB - yA, dv = vB - vA;
    if (wu <= 0.005 || hy <= 0.005 || dv <= 0.005) return;
    const um = (uA + uB) * 0.5, ym = (yA + yB) * 0.5, vm = (vA + vB) * 0.5;
    const gx = rcx + um * ux + vm * vx;
    const gz = rcz + um * uz + vm * vz;
    const geo = new THREE.BoxGeometry(wu, hy, dv);
    geo.rotateY(theta);
    geo.translate(gx, ym, gz);
    push(geo, col, glow);
  }

  // Extrude a 2D polygon in local XZ coordinates
  function extrudePoly(pts, yA, yB, col) {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], -pts[i][1]);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, yA, 0);
    push(geo, col, 0);
  }

  // Sloped/extruded profile in (u, y) extruded across v in [vA, vB]
  function uvProfileU(ptsUY, vA, vB, col) {
    const dv = vB - vA;
    if (dv <= 0.005) return;
    const shape = new THREE.Shape(ptsUY.map(([u, y]) => new THREE.Vector2(u, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: dv, bevelEnabled: false, curveSegments: 1 });
    // ExtrudeGeometry extrudes along +Z from 0..dv, X=u, Y=y; shift Z to [vA, vB], then rotateY(theta) & translate(rcx, 0, rcz)
    geo.translate(0, 0, vA);
    geo.rotateY(theta);
    geo.translate(rcx, 0, rcz);
    push(geo, col, 0);
  }

  // --- Vertical Elevation Schedule (USGS LiDAR-verified against lower court y = 0) ---
  const yPlinthBot = -1.20;
  const yGround = 0.06;
  const yPodiumBot = 3.70;             // underside of Level-2 podium deck slab
  const yPodium = 4.24;                // LiDAR Level-2 wrap-around podium & SSE bridge deck
  const yPodiumParapet = 5.20;         // LiDAR Level-2 white perimeter parapet (+0.96 m)
  const yArcadeTop = 8.55;             // LiDAR Level-2 concourse colonnade soffit
  const yTransferTop = 9.18;           // bold white transfer spandrel fascia below upper tower fins
  const upperFloors = 8;               // 8 upper office stories (Levels 2..9 window bands)
  const yRoofDeck = H - 0.10;          // ~38.54 m (LiDAR main roof deck = 38.55 m)
  const yParapet = H + 1.25;           // ~39.89 m (LiDAR parapet = 39.92 m)
  const yClerestoryTop = yParapet - 1.92; // ~37.97 m (crisp 1.92 m bright-white top crown fascia)
  const yUpperTop = yClerestoryTop - 1.05; // ~36.92 m (top of 8th window story, 1.05 m clerestory slot)
  const floorH = (yUpperTop - yTransferTop) / upperFloors; // ~3.47 m per office story

  // West exterior stair corridor (WSW face, aligned with OSM approach walk & LiDAR returns)
  const stV0 = -2.85, stV1 = 3.65;     // 6.5 m clear stair width
  const stUWest = -25.4;               // foot at west campus walk
  const stUMid0 = -20.8, stUMid1 = -18.2; // intermediate landing at +3.20 m
  const stUEast = -halfU;              // meets Level-2 podium deck at -15.83
  const yMid = 3.20;                   // LiDAR mid-landing height (+3.18..3.27 m)
  // Sample live terrain height at the foot of the west stair so it joins the campus walk cleanly
  let yFoot = 1.85;
  if (typeof heightAt === 'function') {
    const samples = [stV0 + 0.5, (stV0 + stV1) * 0.5, stV1 - 0.5].map(v => {
      const [wx, wz] = uvToWorldXZ(stUWest, v);
      return heightAt(wx, wz) - y0;
    });
    yFoot = Math.max(0.2, Math.min(2.6, Math.min(...samples) - 0.04));
  }

  // =========================================================================
  // 1. SUNKEN LOWER-COURT BASE (y = 0 .. yPodium) & LEVEL-2 PODIUM DECK
  // =========================================================================
  extrudePoly(ring, yPlinthBot, yGround, C.plinth);

  // Recessed lower-court enclosure beneath the Level-2 podium deck
  const bU0 = sU0 + 0.85, bU1 = sU1 - 0.85;
  const bV0 = sV0 + 0.85, bV1 = sV1 - 0.85;
  uvBox(bU0, bU1, yGround, yPodiumBot + 0.08, bV0, bV1, C.baseWall);
  // Subtle dark lower-court soffit & perimeter support columns under the podium overhang
  uvBox(-halfU + 0.35, halfU - 0.35, yPodiumBot - 0.08, yPodiumBot + 0.04, -halfV + 0.35, halfV - 0.35, C.baseDark);
  for (const cu of [-halfU + 0.55, -halfU * 0.36, halfU * 0.36, halfU - 0.55]) {
    for (const cv of [-halfV + 0.55, halfV - 0.55]) {
      uvBox(cu - 0.34, cu + 0.34, yPlinthBot, yPodiumBot + 0.05, cv - 0.34, cv + 0.34, C.concrete);
    }
  }
  for (const cu of [-halfU + 0.55, halfU - 0.55]) {
    uvBox(cu - 0.34, cu + 0.34, yPlinthBot, yPodiumBot + 0.05, -0.34, 0.34, C.concrete);
  }
  // Recessed dark lower-court glazed bays on SSE & ENE court faces
  uvBox(bU0 + 1.8, bU1 - 1.8, yGround + 0.30, yPodiumBot - 0.35, bV1, bV1 + 0.08, C.glassLobby, 0.65);
  uvBox(bU1, bU1 + 0.08, yGround + 0.30, yPodiumBot - 0.35, bV0 + 1.8, bV1 - 1.8, C.glassLobby, 0.65);

  // Level-2 wrap-around podium deck slab (full 31.66 m x 23.02 m OSM rectangle)
  uvBox(-halfU - 0.12, halfU + 0.12, yPodiumBot, yPodiumBot + 0.24, -halfV - 0.12, halfV + 0.12, C.podiumBand);
  uvBox(-halfU - 0.06, halfU + 0.06, yPodiumBot + 0.24, yPodium, -halfV - 0.06, halfV + 0.06, C.concreteLit);
  uvBox(-halfU + 0.28, halfU - 0.28, yPodium - 0.04, yPodium + 0.04, -halfV + 0.28, halfV - 0.28, C.paving);

  // Crisp bright-white Level-2 perimeter parapet walls around the podium (with openings for WSW stair & SSE bridge)
  const podP = 0.34;
  // NNW edge (-halfV) full length
  uvBox(-halfU - 0.04, halfU + 0.04, yPodium, yPodiumParapet, -halfV - 0.04, -halfV + podP, C.concreteLit);
  uvBox(-halfU - 0.06, halfU + 0.06, yPodiumParapet - 0.07, yPodiumParapet + 0.03, -halfV - 0.06, -halfV + podP + 0.02, C.concreteDark);
  // ENE edge (+halfU) full length
  uvBox(halfU - podP, halfU + 0.04, yPodium, yPodiumParapet, -halfV + podP, halfV - podP, C.concreteLit);
  uvBox(halfU - podP - 0.02, halfU + 0.06, yPodiumParapet - 0.07, yPodiumParapet + 0.03, -halfV + podP, halfV - podP, C.concreteDark);
  // SSE edge (+halfV) split around SSE bridge opening [brU0 + 0.32, brU1 - 0.32]
  uvBox(-halfU - 0.04, brU0 + 0.32, yPodium, yPodiumParapet, halfV - podP, halfV + 0.04, C.concreteLit);
  uvBox(-halfU - 0.06, brU0 + 0.34, yPodiumParapet - 0.07, yPodiumParapet + 0.03, halfV - podP - 0.02, halfV + 0.06, C.concreteDark);
  uvBox(brU1 - 0.32, halfU + 0.04, yPodium, yPodiumParapet, halfV - podP, halfV + 0.04, C.concreteLit);
  uvBox(brU1 - 0.34, halfU + 0.06, yPodiumParapet - 0.07, yPodiumParapet + 0.03, halfV - podP - 0.02, halfV + 0.06, C.concreteDark);
  // WSW edge (-halfU) split around west stair opening [stV0, stV1]
  uvBox(-halfU - 0.04, -halfU + podP, yPodium, yPodiumParapet, -halfV + podP, stV0 + 0.02, C.concreteLit);
  uvBox(-halfU - 0.06, -halfU + podP + 0.02, yPodiumParapet - 0.07, yPodiumParapet + 0.03, -halfV + podP, stV0 + 0.02, C.concreteDark);
  uvBox(-halfU - 0.04, -halfU + podP, yPodium, yPodiumParapet, stV1 - 0.02, halfV - podP, C.concreteLit);
  uvBox(-halfU - 0.06, -halfU + podP + 0.02, yPodiumParapet - 0.07, yPodiumParapet + 0.03, stV1 - 0.02, halfV - podP, C.concreteDark);

  // =========================================================================
  // 2. LEVEL-2 CONCOURSE COLONNADE & RECESSED LOBBY (yPodium .. yArcadeTop)
  // =========================================================================
  const lU0 = sU0 + 2.05, lU1 = sU1 - 2.05;
  const lV0 = sV0 + 1.85, lV1 = sV1 - 1.85;
  const yDoorTransom = yPodium + 2.52;
  const yCanopyBot = yPodium + 2.82;
  const yCanopyTop = yPodium + 3.04;

  // Inner dark slate-teal concourse lobby core
  uvBox(lU0, lU1, yPodium, yArcadeTop + 0.05, lV0, lV1, C.baseWall);
  // Shaded colonnade soffit beneath overhanging upper tower shaft
  uvBox(sU0 + 0.22, sU1 - 0.22, yArcadeTop - 0.08, yArcadeTop + 0.04, sV0 + 0.22, sV1 - 0.22, C.baseDark);

  // Storefront lobby glazing + silver mullions on long sides (NNW & SSE)
  for (const sgn of [-1, 1]) {
    const faceV = sgn < 0 ? lV0 : lV1;
    const gA = sgn < 0 ? faceV - 0.09 : faceV + 0.01;
    const gB = sgn < 0 ? faceV - 0.01 : faceV + 0.09;
    const mA = sgn < 0 ? faceV - 0.15 : faceV + 0.01;
    const mB = sgn < 0 ? faceV - 0.01 : faceV + 0.15;
    const spanU0 = lU0 + 0.9, spanU1 = lU1 - 0.9;
    uvBox(spanU0, spanU1, yPodium + 0.20, yArcadeTop - 0.30, gA, gB, C.glassLobby, 1);
    uvBox(spanU0 - 0.10, spanU1 + 0.10, yArcadeTop - 0.30, yArcadeTop - 0.12, mA, mB, C.baseDark);
    uvBox(spanU0 - 0.10, spanU1 + 0.10, yPodium, yPodium + 0.20, mA, mB, C.concreteDark);
    const bays = 8;
    for (let k = 0; k <= bays; k++) {
      const um = spanU0 + ((spanU1 - spanU0) * k) / bays;
      const thick = (k === 3 || k === 5) ? 0.09 : 0.05;
      uvBox(um - thick, um + thick, yPodium + 0.18, yArcadeTop - 0.12, mA, mB, C.mullion);
    }
    uvBox(spanU0, spanU1, yDoorTransom, yDoorTransom + 0.12, mA, mB, C.mullion);
    if (sgn < 0) {
      // Keep canopy clear of the center colonnade column (column inner face sits 0.75 m in front of lobby glass)
      const cA = faceV - 0.68, cB = faceV - 0.02;
      uvBox(uOff - 2.9, uOff + 2.9, yCanopyBot, yCanopyTop, cA, cB, C.baseDark);
      uvBox(uOff - 2.94, uOff + 2.94, yCanopyTop - 0.04, yCanopyTop + 0.04, cA - 0.04, cB, C.mullion);
    }
  }
  // Storefront lobby glazing + silver mullions on short sides (WSW & ENE)
  for (const sgn of [-1, 1]) {
    const faceU = sgn < 0 ? lU0 : lU1;
    const gA = sgn < 0 ? faceU - 0.09 : faceU + 0.01;
    const gB = sgn < 0 ? faceU - 0.01 : faceU + 0.09;
    const mA = sgn < 0 ? faceU - 0.15 : faceU + 0.01;
    const mB = sgn < 0 ? faceU - 0.01 : faceU + 0.15;
    const spanV0 = lV0 + 0.85, spanV1 = lV1 - 0.85;
    uvBox(gA, gB, yPodium + 0.20, yArcadeTop - 0.30, spanV0, spanV1, C.glassLobby, 1);
    uvBox(mA, mB, yArcadeTop - 0.30, yArcadeTop - 0.12, spanV0 - 0.10, spanV1 + 0.10, C.baseDark);
    uvBox(mA, mB, yPodium, yPodium + 0.20, spanV0 - 0.10, spanV1 + 0.10, C.concreteDark);
    const bays = 6;
    for (let k = 0; k <= bays; k++) {
      const vm = spanV0 + ((spanV1 - spanV0) * k) / bays;
      const thick = (k === 2 || k === 4) ? 0.09 : 0.05;
      uvBox(mA, mB, yPodium + 0.18, yArcadeTop - 0.12, vm - thick, vm + thick, C.mullion);
    }
    uvBox(mA, mB, yDoorTransom, yDoorTransom + 0.12, spanV0, spanV1, C.mullion);
    const cA = sgn < 0 ? faceU - 1.30 : faceU + 0.02;
    const cB = sgn < 0 ? faceU - 0.02 : faceU + 1.30;
    uvBox(cA, cB, yCanopyBot, yCanopyTop, vOff - 2.6, vOff + 2.6, C.baseDark);
    uvBox(sgn < 0 ? cA - 0.04 : cA, sgn < 0 ? cB : cB + 0.04, yCanopyTop - 0.04, yCanopyTop + 0.04, vOff - 2.64, vOff + 2.64, C.mullion);
  }

  // Bold white transfer spandrel fascia wrapping the slimmer upper tower shaft (yArcadeTop .. yTransferTop)
  uvBox(sU0 - 0.08, sU1 + 0.08, yArcadeTop, yTransferTop, sV0 - 0.08, sV1 + 0.08, C.concreteLit);
  uvBox(sU0 - 0.10, sU1 + 0.10, yArcadeTop, yArcadeTop + 0.10, sV0 - 0.10, sV1 + 0.10, C.concreteShade);

  // =========================================================================
  // 3. UPPER 8-STORY TOWER CORE, BRIGHT-WHITE PARAPET CROWN & ROOF DECK
  // =========================================================================
  const coreInset = 0.44;
  uvBox(sU0 + coreInset, sU1 - coreInset, yTransferTop, yRoofDeck, sV0 + coreInset, sV1 - coreInset, C.concreteShade);

  // Crisp bright-white top parapet fascia band (yClerestoryTop .. yParapet)
  const pThick = 0.62;
  const pOut = 0.05;
  uvBox(sU0 - pOut, sU1 + pOut, yClerestoryTop, yParapet, sV0 - pOut, sV0 + pThick, C.concreteLit);
  uvBox(sU0 - pOut, sU1 + pOut, yClerestoryTop, yParapet, sV1 - pThick, sV1 + pOut, C.concreteLit);
  uvBox(sU0 - pOut, sU0 + pThick, yClerestoryTop, yParapet, sV0 + pThick, sV1 - pThick, C.concreteLit);
  uvBox(sU1 - pThick, sU1 + pOut, yClerestoryTop, yParapet, sV0 + pThick, sV1 - pThick, C.concreteLit);
  uvBox(sU0 - pOut - 0.01, sU1 + pOut + 0.01, yClerestoryTop - 0.05, yClerestoryTop + 0.05, sV0 - pOut - 0.01, sV1 + pOut + 0.01, C.concreteShade);
  // Inner parapet coping trim (inset from bright outer fascia)
  uvBox(sU0 + 0.08, sU1 - 0.08, yParapet - 0.07, yParapet + 0.04, sV0 + 0.08, sV0 + pThick + 0.05, C.concreteDark);
  uvBox(sU0 + 0.08, sU1 - 0.08, yParapet - 0.07, yParapet + 0.04, sV1 - pThick - 0.05, sV1 - 0.08, C.concreteDark);
  uvBox(sU0 + 0.08, sU0 + pThick + 0.05, yParapet - 0.07, yParapet + 0.04, sV0 + pThick + 0.05, sV1 - pThick - 0.05, C.concreteDark);
  uvBox(sU1 - pThick - 0.05, sU1 - 0.08, yParapet - 0.07, yParapet + 0.04, sV0 + pThick + 0.05, sV1 - pThick - 0.05, C.concreteDark);

  // Recessed flat brown-grey roof membrane inside the parapet walls
  uvBox(sU0 + pThick, sU1 - pThick, yRoofDeck - 0.12, yRoofDeck + 0.04, sV0 + pThick, sV1 - pThick, C.roofDeck);

  // =========================================================================
  // 4. FOUR SOLID CORNER PIERS (Concourse deck to white crown fascia)
  // =========================================================================
  const cornerU = 2.55;
  const cornerV = 2.55;
  const cornerDepth = 1.25;

  for (const su of [-1, 1]) {
    for (const sv of [-1, 1]) {
      const uA = su < 0 ? sU0 : sU1 - cornerU;
      const uB = su < 0 ? sU0 + cornerU : sU1;
      const vThinA = sv < 0 ? sV0 : sV1 - coreInset;
      const vThinB = sv < 0 ? sV0 + coreInset : sV1;
      uvBox(uA, uB, yTransferTop, yClerestoryTop, vThinA, vThinB, C.concrete);

      const uThinA = su < 0 ? sU0 : sU1 - coreInset;
      const uThinB = su < 0 ? sU0 + coreInset : sU1;
      const vA = sv < 0 ? sV0 + coreInset : sV1 - cornerV;
      const vB = sv < 0 ? sV0 + cornerV : sV1 - coreInset;
      uvBox(uThinA, uThinB, yTransferTop, yClerestoryTop, vA, vB, C.concrete);

      // Concourse L-shaped corner colonnade piers standing on the Level-2 podium deck
      const gcUA = su < 0 ? sU0 : sU1 - cornerU * 0.78;
      const gcUB = su < 0 ? sU0 + cornerU * 0.78 : sU1;
      const gcVA = sv < 0 ? sV0 : sV1 - cornerDepth;
      const gcVB = sv < 0 ? sV0 + cornerDepth : sV1;
      uvBox(gcUA, gcUB, yPodium, yArcadeTop, gcVA, gcVB, C.concrete);
      uvBox(gcUA - 0.05, gcUB + 0.05, yPodium, yPodium + 0.36, gcVA - 0.05, gcVB + 0.05, C.concreteDark);

      const gcU2A = su < 0 ? sU0 : sU1 - cornerDepth;
      const gcU2B = su < 0 ? sU0 + cornerDepth : sU1;
      const gcV2A = sv < 0 ? sV0 + cornerDepth : sV1 - cornerV * 0.78;
      const gcV2B = sv < 0 ? sV0 + cornerV * 0.78 : sV1 - cornerDepth;
      uvBox(gcU2A, gcU2B, yPodium, yArcadeTop, gcV2A, gcV2B, C.concrete);
      uvBox(gcU2A - 0.05, gcU2B + 0.05, yPodium, yPodium + 0.36, gcV2A - 0.05, gcV2B + 0.05, C.concreteDark);
    }
  }

  // =========================================================================
  // 5. SCULPTURAL VERTICAL FIN & DEEP WINDOW SLOT FACADES (ALL 4 SIDES)
  // =========================================================================
  // Confirmed by SJSU COB daylight hero photo & business-tower.jpg:
  //   - Long faces (NNW & SSE, 28.20 m): 4 paired twin-slot bays (2-2-2-2)
  //   - Short faces (WSW & ENE, 19.60 m): symmetric 2-1-2 bay rhythm
  //   - Center fin of each paired bay rises up into the crisp bright-white crown fascia
  const finOuterW = 0.40;
  const finCenterW = 0.72;
  const slotW = 1.18;
  const finProj = 0.78;
  const centerFinProj = 0.84;
  const centerFinRise = 0.88;

  function windowGlow(faceIdx, slotIdx, fl) {
    const h = Math.sin((faceIdx + 1) * 19.3 + (slotIdx + 1) * 7.1 + (fl + 1) * 13.7) * 43758.5453;
    const f = h - Math.floor(h);
    if (f > 0.28) return 1;
    if (f > 0.14) return 0.78;
    return 0.35;
  }

  function faceBox(axis, sgn, s0, s1, yA, yB, outA, outB, col, glow = 0) {
    if (axis === 'V') {
      const vA = sgn > 0 ? sV1 + outA : sV0 - outB;
      const vB = sgn > 0 ? sV1 + outB : sV0 - outA;
      uvBox(s0, s1, yA, yB, vA, vB, col, glow);
    } else {
      const uA = sgn > 0 ? sU1 + outA : sU0 - outB;
      const uB = sgn > 0 ? sU1 + outB : sU0 - outA;
      uvBox(uA, uB, yA, yB, s0, s1, col, glow);
    }
  }

  function buildWindowSlot(axis, sgn, faceIdx, slotIdx, sCenter) {
    const s0 = sCenter - slotW * 0.5;
    const s1 = sCenter + slotW * 0.5;
    const glassOutA = -coreInset + 0.01;
    const glassOutB = -coreInset + 0.09;
    const ledgeOutB = finProj - 0.13;

    for (let fl = 0; fl < upperFloors; fl++) {
      const yFloorBot = yTransferTop + fl * floorH;
      const yFloorTop = yFloorBot + floorH;
      const ledgeH = 0.17;
      faceBox(axis, sgn, s0 + 0.02, s1 - 0.02, yFloorBot + ledgeH * 0.6, yFloorTop - ledgeH * 0.5, glassOutA, glassOutB, C.glass, windowGlow(faceIdx, slotIdx, fl));
      faceBox(axis, sgn, s0 - 0.01, s1 + 0.01, yFloorTop - ledgeH * 0.5, yFloorTop + ledgeH * 0.5, -coreInset + 0.05, ledgeOutB, C.concreteLit);
    }

    faceBox(axis, sgn, s0 - 0.01, s1 + 0.01, yTransferTop, yTransferTop + 0.17, -coreInset + 0.05, ledgeOutB - 0.04, C.concreteLit);
    faceBox(axis, sgn, s0 + 0.02, s1 - 0.02, yUpperTop + 0.09, yClerestoryTop - 0.04, glassOutA, glassOutB, C.louverDark, 0);
    faceBox(axis, sgn, s0 - 0.01, s1 + 0.01, yClerestoryTop - 0.17, yClerestoryTop + 0.02, -coreInset + 0.05, finProj - 0.04, C.concreteLit);
  }

  function buildPairedBay(axis, sgn, faceIdx, bayIdx, sStart) {
    let s = sStart;
    faceBox(axis, sgn, s, s + finOuterW, yTransferTop, yClerestoryTop, -coreInset + 0.01, finProj, C.concreteLit);
    s += finOuterW;
    buildWindowSlot(axis, sgn, faceIdx, bayIdx * 2, s + slotW * 0.5);
    s += slotW;
    faceBox(axis, sgn, s, s + finCenterW, yTransferTop, yClerestoryTop + centerFinRise, -coreInset + 0.01, centerFinProj, C.concreteLit);
    s += finCenterW;
    buildWindowSlot(axis, sgn, faceIdx, bayIdx * 2 + 1, s + slotW * 0.5);
    s += slotW;
    faceBox(axis, sgn, s, s + finOuterW, yTransferTop, yClerestoryTop, -coreInset + 0.01, finProj, C.concreteLit);
  }

  function buildSingleBay(axis, sgn, faceIdx, slotIdx, sStart) {
    let s = sStart;
    faceBox(axis, sgn, s, s + finOuterW, yTransferTop, yClerestoryTop, -coreInset + 0.01, finProj, C.concreteLit);
    s += finOuterW;
    buildWindowSlot(axis, sgn, faceIdx, slotIdx, s + slotW * 0.5);
    s += slotW;
    faceBox(axis, sgn, s, s + finOuterW, yTransferTop, yClerestoryTop, -coreInset + 0.01, finProj, C.concreteLit);
  }

  function addPanelSeams(axis, sgn, s0, s1) {
    for (let fl = 1; fl < upperFloors; fl++) {
      const ySeam = yTransferTop + fl * floorH;
      faceBox(axis, sgn, s0 + 0.02, s1 - 0.02, ySeam - 0.03, ySeam + 0.03, -0.01, 0.025, C.concreteShade);
    }
  }

  // --- LONG FACES (NNW & SSE, sW = 28.20 m): 4 paired bays (2-2-2-2) ---
  const pairedW = finOuterW + slotW + finCenterW + slotW + finOuterW; // 3.88 m
  const longWallW = (sW - 2 * cornerU - 4 * pairedW) / 3;             // 2.527 m

  for (const [fIdx, sgn] of [[0, -1], [1, 1]]) {
    addPanelSeams('V', sgn, sU0, sU0 + cornerU);
    addPanelSeams('V', sgn, sU1 - cornerU, sU1);
    let s = sU0 + cornerU;
    for (let b = 0; b < 4; b++) {
      buildPairedBay('V', sgn, fIdx, b, s);
      s += pairedW;
      if (b < 3) {
        faceBox('V', sgn, s, s + longWallW, yTransferTop, yClerestoryTop, -coreInset + 0.01, 0.0, C.concrete);
        addPanelSeams('V', sgn, s, s + longWallW);
        const colMid = s + longWallW * 0.5;
        faceBox('V', sgn, colMid - 0.48, colMid + 0.48, yPodium, yArcadeTop, -1.10, 0.0, C.concrete);
        faceBox('V', sgn, colMid - 0.54, colMid + 0.54, yPodium, yPodium + 0.36, -1.16, 0.05, C.concreteDark);
        s += longWallW;
      }
    }
  }

  // --- SHORT FACES (WSW & ENE, sD = 19.60 m): symmetric 2-1-2 bay rhythm ---
  const singleW = finOuterW + slotW + finOuterW;                       // 1.98 m
  const shortWallW = (sD - 2 * cornerV - 2 * pairedW - singleW) * 0.5; // 2.38 m

  for (const [fIdx, sgn] of [[2, -1], [3, 1]]) {
    addPanelSeams('U', sgn, sV0, sV0 + cornerV);
    addPanelSeams('U', sgn, sV1 - cornerV, sV1);
    let s = sV0 + cornerV;
    buildPairedBay('U', sgn, fIdx, 0, s);
    s += pairedW;
    faceBox('U', sgn, s, s + shortWallW, yTransferTop, yClerestoryTop, -coreInset + 0.01, 0.0, C.concrete);
    addPanelSeams('U', sgn, s, s + shortWallW);
    faceBox('U', sgn, s + shortWallW * 0.5 - 0.48, s + shortWallW * 0.5 + 0.48, yPodium, yArcadeTop, -1.10, 0.0, C.concrete);
    faceBox('U', sgn, s + shortWallW * 0.5 - 0.54, s + shortWallW * 0.5 + 0.54, yPodium, yPodium + 0.36, -1.16, 0.05, C.concreteDark);
    s += shortWallW;
    buildSingleBay('U', sgn, fIdx, 2, s);
    s += singleW;
    faceBox('U', sgn, s, s + shortWallW, yTransferTop, yClerestoryTop, -coreInset + 0.01, 0.0, C.concrete);
    addPanelSeams('U', sgn, s, s + shortWallW);
    faceBox('U', sgn, s + shortWallW * 0.5 - 0.48, s + shortWallW * 0.5 + 0.48, yPodium, yArcadeTop, -1.10, 0.0, C.concrete);
    faceBox('U', sgn, s + shortWallW * 0.5 - 0.54, s + shortWallW * 0.5 + 0.54, yPodium, yPodium + 0.36, -1.16, 0.05, C.concreteDark);
    s += shortWallW;
    buildPairedBay('U', sgn, fIdx, 2, s);
  }

  // =========================================================================
  // 6. SSE OPEN LEVEL-2 WALKWAY BRIDGE TO BOCCARDO BUSINESS CENTER (v6-v7-v0-v1)
  // =========================================================================
  // LiDAR confirms an open pedestrian bridge at y = 4.24 m deck / 5.20 m side parapets (aligning with BBC's Level-2 deck).
  for (const cu of [brU0 + 0.42, brU1 - 0.42]) {
    for (const cv of [brV0 + 1.4, brV1 - 0.85]) {
      uvBox(cu - 0.26, cu + 0.26, yPlinthBot, yPodiumBot + 0.05, cv - 0.26, cv + 0.26, C.concrete);
      uvBox(cu - 0.32, cu + 0.32, yGround, yGround + 0.34, cv - 0.32, cv + 0.32, C.concreteDark);
    }
  }
  // Bridge slab + red-brown underside band + paving surface
  uvBox(brU0 - 0.04, brU1 + 0.04, yPodiumBot, yPodiumBot + 0.24, brV0, brV1, C.podiumBand);
  uvBox(brU0, brU1, yPodiumBot + 0.24, yPodium, brV0, brV1, C.concreteLit);
  uvBox(brU0 + 0.30, brU1 - 0.30, yPodium - 0.03, yPodium + 0.04, brV0, brV1, C.paving);
  // Crisp bright-white bridge side parapet walls + cap trim
  uvBox(brU0, brU0 + 0.32, yPodium, yPodiumParapet, brV0 + 0.05, brV1, C.concreteLit);
  uvBox(brU1 - 0.32, brU1, yPodium, yPodiumParapet, brV0 + 0.05, brV1, C.concreteLit);
  uvBox(brU0 - 0.02, brU0 + 0.34, yPodiumParapet - 0.07, yPodiumParapet + 0.03, brV0 + 0.04, brV1, C.concreteDark);
  uvBox(brU1 - 0.34, brU1 + 0.02, yPodiumParapet - 0.07, yPodiumParapet + 0.03, brV0 + 0.04, brV1, C.concreteDark);

  // =========================================================================
  // 7. DOCUMENTED WEST EXTERIOR STAIR & MID-TERRACE (WSW face -> West Walk)
  // =========================================================================
  // LiDAR + business-tower.jpg: wide 2-flight concrete stair with mid-landing (+3.20 m), white side parapet walls,
  // and slim metal handrails rising from the west campus walk (yFoot) to the Level-2 concourse deck (+4.24 m).
  const wallT = 0.36;
  const parH = 0.94;
  // Solid concrete foundation/stringer mass sunk below grade so no underside gap ever shows on the slope
  uvProfileU([
    [stUWest, yPlinthBot],
    [stUEast + 0.15, yPlinthBot],
    [stUEast + 0.15, yPodium - 0.06],
    [stUMid1, yMid - 0.06],
    [stUMid0, yMid - 0.06],
    [stUWest, yFoot - 0.06],
  ], stV0, stV1, C.concrete);

  // Mid-landing paved deck at yMid = 3.20 m
  uvBox(stUMid0, stUMid1, yMid - 0.06, yMid + 0.02, stV0 + 0.02, stV1 - 0.02, C.paving);

  // Lower flight treads: stUWest (yFoot) -> stUMid0 (yMid)
  const nLow = 9;
  for (let i = 0; i < nLow; i++) {
    const t0 = i / nLow, t1 = (i + 1) / nLow;
    const uA = stUWest + (stUMid0 - stUWest) * t0;
    const uB = stUWest + (stUMid0 - stUWest) * t1;
    const yT = yFoot + (yMid - yFoot) * t1;
    uvBox(uA, uB + 0.02, yT - 0.24, yT, stV0 + 0.02, stV1 - 0.02, C.steps);
  }
  // Upper flight treads: stUMid1 (yMid) -> stUEast (yPodium)
  const nHi = 6;
  for (let i = 0; i < nHi; i++) {
    const t0 = i / nHi, t1 = (i + 1) / nHi;
    const uA = stUMid1 + (stUEast - stUMid1) * t0;
    const uB = stUMid1 + (stUEast - stUMid1) * t1;
    const yT = yMid + (yPodium - yMid) * t1;
    uvBox(uA, uB + 0.02, yT - 0.24, yT, stV0 + 0.02, stV1 - 0.02, C.steps);
  }

  // Crisp bright-white side parapet cheek walls on NW (stV0) and SE (stV1) sides + coping caps
  const wallProf = [
    [stUWest - 0.12, yPlinthBot],
    [stUEast + 0.08, yPlinthBot],
    [stUEast + 0.08, yPodium + parH],
    [stUMid1, yMid + parH],
    [stUMid0, yMid + parH],
    [stUWest - 0.12, yFoot + parH],
  ];
  const capProf = [
    [stUWest - 0.15, yFoot + parH - 0.04],
    [stUMid0, yMid + parH - 0.04],
    [stUMid1, yMid + parH - 0.04],
    [stUEast + 0.10, yPodium + parH - 0.04],
    [stUEast + 0.10, yPodium + parH + 0.05],
    [stUMid1, yMid + parH + 0.05],
    [stUMid0, yMid + parH + 0.05],
    [stUWest - 0.15, yFoot + parH + 0.05],
  ];
  uvProfileU(wallProf, stV0 - wallT, stV0 + 0.02, C.concreteLit);
  uvProfileU(wallProf, stV1 - 0.02, stV1 + wallT, C.concreteLit);
  uvProfileU(capProf, stV0 - wallT - 0.02, stV0 + 0.04, C.concreteDark);
  uvProfileU(capProf, stV1 - 0.04, stV1 + wallT + 0.02, C.concreteDark);

  // 3 slim metal handrails (two outer + one center divider, matching business-tower.jpg)
  const railH = 0.88;
  const railProf = [
    [stUWest + 0.10, yFoot + railH - 0.03],
    [stUMid0, yMid + railH - 0.03],
    [stUMid1, yMid + railH - 0.03],
    [stUEast - 0.05, yPodium + railH - 0.03],
    [stUEast - 0.05, yPodium + railH + 0.03],
    [stUMid1, yMid + railH + 0.03],
    [stUMid0, yMid + railH + 0.03],
    [stUWest + 0.10, yFoot + railH + 0.03],
  ];
  for (const rv of [stV0 + 0.25, (stV0 + stV1) * 0.5, stV1 - 0.25]) {
    uvProfileU(railProf, rv - 0.03, rv + 0.03, C.mullion);
    for (const [pu, py] of [[stUWest + 0.25, yFoot], [stUMid0, yMid], [stUMid1, yMid], [stUEast - 0.15, yPodium]]) {
      uvBox(pu - 0.03, pu + 0.03, py, py + railH, rv - 0.03, rv + 0.03, C.mullion);
    }
  }

  // =========================================================================
  // 8. CENTERED RECTANGULAR ROOFTOP PENTHOUSE BLOCK (LiDAR + business-tower.jpg)
  // =========================================================================
  // LiDAR measured U in [-5.55, +5.45] (11.0 m), V in [-3.15, +4.05] (7.2 m), roof = yRoofDeck + 4.00 m (~42.54 m).
  const pU0 = -5.55, pU1 = 5.45;
  const pV0 = -3.15, pV1 = 4.05;
  const yPentDeck = yRoofDeck + 3.68;
  const yPentTop = yRoofDeck + 4.02;
  const ppT = 0.36;

  // Main penthouse enclosure walls up to recessed penthouse roof deck
  uvBox(pU0, pU1, yRoofDeck - 0.05, yPentDeck, pV0, pV1, C.penthouse);
  // Crisp thin perimeter parapet rim framing a recessed brown-grey penthouse roof membrane (matches business-tower.jpg)
  uvBox(pU0, pU1, yPentDeck, yPentTop, pV0, pV0 + ppT, C.penthouse);
  uvBox(pU0, pU1, yPentDeck, yPentTop, pV1 - ppT, pV1, C.penthouse);
  uvBox(pU0, pU0 + ppT, yPentDeck, yPentTop, pV0 + ppT, pV1 - ppT, C.penthouse);
  uvBox(pU1 - ppT, pU1, yPentDeck, yPentTop, pV0 + ppT, pV1 - ppT, C.penthouse);
  uvBox(pU0 - 0.04, pU1 + 0.04, yPentTop - 0.07, yPentTop + 0.03, pV0 - 0.04, pV0 + ppT + 0.02, C.concreteDark);
  uvBox(pU0 - 0.04, pU1 + 0.04, yPentTop - 0.07, yPentTop + 0.03, pV1 - ppT - 0.02, pV1 + 0.04, C.concreteDark);
  uvBox(pU0 - 0.04, pU0 + ppT + 0.02, yPentTop - 0.07, yPentTop + 0.03, pV0 + ppT + 0.02, pV1 - ppT - 0.02, C.concreteDark);
  uvBox(pU1 - ppT - 0.02, pU1 + 0.04, yPentTop - 0.07, yPentTop + 0.03, pV0 + ppT + 0.02, pV1 - ppT - 0.02, C.concreteDark);
  uvBox(pU0 + ppT, pU1 - ppT, yPentDeck - 0.04, yPentDeck + 0.04, pV0 + ppT, pV1 - ppT, C.roofDeck);

  // Small rooftop service door on SSE penthouse face & small vent on WSW face (visible in business-tower.jpg)
  uvBox(pU0 + 1.05, pU0 + 2.10, yRoofDeck + 0.04, yRoofDeck + 2.20, pV1, pV1 + 0.06, C.concreteShade);
  uvBox(pU0 - 0.05, pU0, yRoofDeck + 1.35, yRoofDeck + 1.90, pV1 - 1.45, pV1 - 0.90, '#626970');

  // =========================================================================
  // 9. MERGE ALL PARTS INTO ONE DRAW CALL WITH FLAT FACE NORMALS
  // =========================================================================
  const geo = mergeGeometries(parts.map(g => {
    const nonIdx = g.index ? g.toNonIndexed() : g;
    if (nonIdx.attributes.uv) nonIdx.deleteAttribute('uv');
    if (nonIdx.attributes.normal) nonIdx.deleteAttribute('normal');
    return nonIdx;
  }));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);

  // Walkable floor surface on the exterior west stair & mid-landing (outside the OSM footprint)
  mesh.userData.floorAt = (wx, wz, wy) => {
    const rx = wx - (cx + rcx), rz = wz - (cz + rcz);
    const u = rx * ux + rz * uz;
    const v = rx * vx + rz * vz;
    if (u < stUWest - 0.1 || u > stUEast + 0.05 || v < stV0 || v > stV1) return -Infinity;
    let fy;
    if (u <= stUMid0) {
      const t = Math.max(0, Math.min(1, (u - stUWest) / (stUMid0 - stUWest)));
      fy = yFoot + (yMid - yFoot) * t;
    } else if (u <= stUMid1) {
      fy = yMid;
    } else {
      const t = Math.max(0, Math.min(1, (u - stUMid1) / (stUEast - stUMid1)));
      fy = yMid + (yPodium - yMid) * t;
    }
    const worldY = y0 + fy;
    // Only lift a player who is already near or above the stair surface (prevents lower-court teleporting)
    if (wy !== undefined && wy < worldY - 0.95) return -Infinity;
    return worldY;
  };

  return mesh;
}
