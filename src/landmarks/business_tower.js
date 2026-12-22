// landmarks/business_tower.js: Business Tower (BT, OSM w25774833) — Lucas College & Graduate School of Business, SJSU.
// Built 1969-1971 at S 10th St & E San Antonio St (connected on its SSE side to Boccardo Business Center).
//
// Modeled directly from real exterior photographs (Concept3D SJSU campus photo SJSU6223_4-10_256,
// SJSU Lucas College of Business tower & hero photos, and USGS NAIP aerial imagery) onto the exact 8-vertex OSM ring:
// - Main 9-story rectangular precast-concrete tower (31.66 m x 23.02 m) aligned to vertices 2-3-4-5, with a separate
//   low 2-story enclosed walkway bridge on the SSE projection (vertices 6-7-0-1) linking into Boccardo Business Center.
// - Signature sculptural vertical precast fin facades in warm limestone-cream concrete & crisp bright-white fins/crown:
//     * Long faces (NNW & SSE, 31.66 m): 4 paired twin-slot window bays (2-2-2-2 = 8 deep vertical slots) framed by
//       solid precast corner piers and flat inter-bay concrete panels, with each pair's wider center fin rising up
//       into the crisp white top parapet fascia.
//     * Short faces (WSW & ENE, 23.02 m): symmetric 2-1-2 bay rhythm (5 deep vertical slots — two outer paired bays
//       with raised center fins flanking a centered single vertical slot).
// - Deeply recessed dark bronze-charcoal office windows (glowing warmly at Night) divided floor-by-floor by sleek
//   projecting off-white sunshade ledges beneath a short top clerestory shadow slot and bright white parapet fascia.
// - Shaded double-height ground-floor perimeter colonnade with column plinth bases, silver-aluminum storefront mullions,
//   and recessed glazed lobby entries (inferred from adjacent BBC complex ground-level photos), plus low L-shaped
//   rooftop mechanical screen and slim roof whip antennas seen in NAIP and exterior photos.
export default function businessTower({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const y0 = building.base;
  const H = building.h || 36.7;

  // Exact 8-vertex OSM outer ring in local coordinates around (cx, cz).
  // Vertices 2, 3, 4, 5 define the main 31.66 m x 23.02 m rectangular tower;
  // vertices 6, 7, 0, 1 define the 5.0 m x 7.9 m SSE connector bridge to Boccardo Business Center.
  const ring = building.rings[0].map(([x, z]) => [x - cx, z - cz]);

  // Derive exact orthogonal tower axes from the OSM main rectangle (v2, v3, v4, v5)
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

  // Project any local XZ point into tower (u, v) coordinates
  const toUV = ([x, z]) => {
    const rx = x - rcx, rz = z - rcz;
    return [rx * ux + rz * uz, rx * vx + rz * vz];
  };
  const uvRing = ring.map(toUV);

  // SSE bridge extents directly from OSM vertices 6, 7, 0, 1
  const brU0 = Math.min(uvRing[0][0], uvRing[1][0]);
  const brU1 = Math.max(uvRing[6][0], uvRing[7][0]);
  const brV0 = halfV - 0.15;
  const brV1 = Math.max(uvRing[0][1], uvRing[7][1]);

  // Palette researched from real daylight photos of SJSU Business Tower (sjsu_cob_bt_tower.jpg & c3d_bt_main.jpg):
  // Warm limestone-cream precast concrete body contrasting cleanly with crisp bright-white fins & parapet fascia,
  // deep recessed bronze-charcoal glazing, and dark slate-teal + silver-mullion ground lobby.
  const C = {
    concrete: '#e4ddd0',       // main warm cream-sand precast concrete piers & solid wall panels
    concreteLit: '#f5f2ea',    // crisp bright off-white projecting vertical fins, sunshade ledges & top parapet fascia
    concreteShade: '#d2cab9',  // recessed slot reveals & subtle horizontal precast panel joint lines
    concreteDark: '#bfb6a6',   // plinth edge, inner roof parapet cap & column base trims
    baseWall: '#2e4544',       // dark slate-teal ground-floor lobby wall (echoing adjacent BBC complex base)
    baseDark: '#2c343a',       // deep charcoal colonnade soffit & entry canopy frames
    mullion: '#cfd5da',        // crisp anodized silver-aluminum ground-floor storefront mullions & door frames
    glass: '#2c3438',          // deep dark bronze-charcoal recessed tower office glazing (glows warmly at Night)
    glassLobby: '#2a414c',     // recessed ground-floor storefront lobby glazing
    louverDark: '#21272b',     // top attic clerestory shadow slot & mechanical louver slats
    roofDeck: '#bcb8b0',       // light gravel/TPO recessed flat roof membrane
    penthouse: '#d9d4ca',      // low recessed rooftop mechanical penthouse enclosure
    metal: '#858d94',          // rooftop HVAC equipment & slim communication whip antennas
    paving: palette.paving || '#cfc8bc',
    plinth: palette.base || '#c7beb0',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => parts.push(paint(geo, col, glow));

  // Oriented box in tower (u, y, v) space: u in [uA, uB], y in [yA, yB], v in [vA, vB]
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

  // Vertical cylinder in tower (u, v) space
  function uvCyl(u, v, yA, yB, rTop, rBot, segs, col) {
    const h = yB - yA;
    if (h <= 0.005) return;
    const gx = rcx + u * ux + v * vx;
    const gz = rcz + u * uz + v * vz;
    const geo = new THREE.CylinderGeometry(rTop, rBot, h, segs, 1);
    geo.translate(gx, (yA + yB) * 0.5, gz);
    push(geo, col, 0);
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

  // --- Vertical Story Elevation Schedule (9 stories + top clerestory slot + crisp white parapet fascia = H) ---
  // Drawn for H = 36.7. Extra height (the pad is the lower court) goes into the ground-floor arcade, never the storeys.
  const lift = H - 36.7;
  const yPlinthBot = -0.8;
  const yGround = 0.08;
  const yArcadeTop = 4.30 + lift;    // recessed double-height ground-floor arcade soffit
  const yTransferTop = 5.02 + lift;  // bold Level-2 transfer spandrel beam
  const upperFloors = 8;               // Levels 2..9 (8 upper office floors above double-height ground floor)
  const yUpperTop = 33.42 + lift;    // top of Level 9 office windows
  const floorH = (yUpperTop - yTransferTop) / upperFloors; // ~3.55 m per office story
  const yClerestoryTop = 34.72 + lift; // short recessed top clerestory / attic louver slot
  const yParapet = H;                  // top of crisp bright-white precast parapet fascia (~36.7 m)
  const yRoofDeck = H - 1.15;          // recessed flat roof deck inside parapet

  // =========================================================================
  // 1. SUNK CONCRETE PLINTH & PERIMETER APRON (Exact 8-vertex OSM footprint)
  // =========================================================================
  extrudePoly(ring, yPlinthBot, yGround, C.plinth);
  uvBox(-halfU - 0.65, halfU + 0.65, yPlinthBot, 0.04, -halfV - 0.65, halfV + 0.65, C.paving);

  // =========================================================================
  // 2. GROUND FLOOR (LEVEL 1): RECESSED LOBBY & STRUCTURAL COLONNADE
  // =========================================================================
  const lobbyInsetU = 2.45;
  const lobbyInsetV = 2.25;
  const lU = halfU - lobbyInsetU;
  const lV = halfV - lobbyInsetV;

  // Inner dark slate-teal lobby enclosure (y = 0.08..yArcadeTop)
  uvBox(-lU, lU, yGround, yArcadeTop + 0.05, -lV, lV, C.baseWall);

  // Deep shaded colonnade soffit beneath the overhanging tower mass
  uvBox(-halfU + 0.25, halfU - 0.25, yArcadeTop - 0.08, yArcadeTop + 0.04, -halfV + 0.25, halfV - 0.25, C.baseDark);

  // Ground-floor recessed storefront lobby glazing + crisp silver-aluminum mullions & entry portals on all 4 sides
  // Long sides (NNW -V & SSE +V)
  for (const sgn of [-1, 1]) {
    const gA = sgn < 0 ? -lV - 0.09 : lV + 0.01;
    const gB = sgn < 0 ? -lV - 0.01 : lV + 0.09;
    const mA = sgn < 0 ? -lV - 0.16 : lV + 0.01;
    const mB = sgn < 0 ? -lV - 0.01 : lV + 0.16;
    const spanU = lU - 1.1;
    // Recessed storefront glass (glows warmly at Night!)
    uvBox(-spanU, spanU, yGround + 0.22, yArcadeTop - 0.34, gA, gB, C.glassLobby, 1);
    // Crisp top header & bottom knee-wall kickplate
    uvBox(-spanU - 0.12, spanU + 0.12, yArcadeTop - 0.34, yArcadeTop - 0.14, mA, mB, C.baseDark);
    uvBox(-spanU - 0.12, spanU + 0.12, yGround, yGround + 0.22, mA, mB, C.concreteDark);
    const bays = 10;
    for (let k = 0; k <= bays; k++) {
      const um = -spanU + (2 * spanU * k) / bays;
      const isDoorPost = (k === 4 || k === 6);
      const thick = isDoorPost ? 0.10 : 0.055;
      uvBox(um - thick, um + thick, yGround + 0.20, yArcadeTop - 0.14, mA, mB, C.mullion);
    }
    // Horizontal silver transom bar across all storefront bays at door-head height (2.55 m)
    uvBox(-spanU, spanU, 2.50, 2.63, mA, mB, C.mullion);
    // Subtle dark awning/canopy hood projecting above the central lobby double doors (NNW campus walk)
    if (sgn < 0) {
      const cA = -lV - 1.35, cB = -lV - 0.02;
      uvBox(-3.2, 3.2, 2.75, 2.98, cA, cB, C.baseDark);
      uvBox(-3.24, 3.24, 2.94, 3.02, cA - 0.04, cB, C.mullion);
    }
  }
  // Short sides (WSW Business Courtyard -U & ENE 10th Street +U)
  for (const sgn of [-1, 1]) {
    const gA = sgn < 0 ? -lU - 0.09 : lU + 0.01;
    const gB = sgn < 0 ? -lU - 0.01 : lU + 0.09;
    const mA = sgn < 0 ? -lU - 0.16 : lU + 0.01;
    const mB = sgn < 0 ? -lU - 0.01 : lU + 0.16;
    const spanV = lV - 1.0;
    uvBox(gA, gB, yGround + 0.22, yArcadeTop - 0.34, -spanV, spanV, C.glassLobby, 1);
    uvBox(mA, mB, yArcadeTop - 0.34, yArcadeTop - 0.14, -spanV - 0.12, spanV + 0.12, C.baseDark);
    uvBox(mA, mB, yGround, yGround + 0.22, -spanV - 0.12, spanV + 0.12, C.concreteDark);
    const bays = 6;
    for (let k = 0; k <= bays; k++) {
      const vm = -spanV + (2 * spanV * k) / bays;
      const isDoorPost = (k === 2 || k === 4);
      const thick = isDoorPost ? 0.10 : 0.055;
      uvBox(mA, mB, yGround + 0.20, yArcadeTop - 0.14, vm - thick, vm + thick, C.mullion);
    }
    uvBox(mA, mB, 2.50, 2.63, -spanV, spanV, C.mullion);
    // Entry vestibule canopy framing main WSW courtyard & ENE 10th St portals
    const cA = sgn < 0 ? -lU - 1.45 : lU + 0.02;
    const cB = sgn < 0 ? -lU - 0.02 : lU + 1.45;
    uvBox(cA, cB, 2.75, 2.98, -2.9, 2.9, C.baseDark);
    uvBox(sgn < 0 ? cA - 0.04 : cA, sgn < 0 ? cB : cB + 0.04, 2.94, 3.02, -2.94, 2.94, C.mullion);
  }

  // Bold Level-2 concrete transfer spandrel fascia wrapping all 4 edges (y = yArcadeTop..yTransferTop)
  uvBox(-halfU - 0.08, halfU + 0.08, yArcadeTop, yTransferTop, -halfV - 0.08, halfV + 0.08, C.concreteLit);
  uvBox(-halfU - 0.10, halfU + 0.10, yArcadeTop, yArcadeTop + 0.11, -halfV - 0.10, halfV + 0.10, C.concreteShade);

  // =========================================================================
  // 3. MAIN 9-STORY TOWER CORE & BRIGHT-WHITE PARAPET FASCIA CROWN
  // =========================================================================
  // Recessed inner structural core sits 0.45 m inside the wall plane on all 4 faces for deep 3D window slots
  const coreInset = 0.45;
  uvBox(-halfU + coreInset, halfU - coreInset, yTransferTop, yRoofDeck, -halfV + coreInset, halfV - coreInset, C.concreteShade);

  // Crisp bright-white top parapet fascia band (y = yClerestoryTop..yParapet)
  // Stands +0.05 m proud of the warm-cream precast wall below so the crisp white crown reads clearly (sjsu_cob_bt_tower.jpg!)
  const pThick = 0.68;
  const pOut = 0.05;
  uvBox(-halfU - pOut, halfU + pOut, yClerestoryTop, yParapet, -halfV - pOut, -halfV + pThick, C.concreteLit);
  uvBox(-halfU - pOut, halfU + pOut, yClerestoryTop, yParapet, halfV - pThick, halfV + pOut, C.concreteLit);
  uvBox(-halfU - pOut, -halfU + pThick, yClerestoryTop, yParapet, -halfV + pThick, halfV - pThick, C.concreteLit);
  uvBox(halfU - pThick, halfU + pOut, yClerestoryTop, yParapet, -halfV + pThick, halfV - pThick, C.concreteLit);
  // Subtle recessed underside drip shadow line along bottom of bright-white parapet fascia
  uvBox(-halfU - pOut - 0.01, halfU + pOut + 0.01, yClerestoryTop - 0.05, yClerestoryTop + 0.05, -halfV - pOut - 0.01, halfV + pOut + 0.01, C.concreteShade);
  // Inner roof parapet cap trim (kept inside the bright outer face so the roofline edge stays bright white!)
  uvBox(-halfU + 0.10, halfU - 0.10, yParapet - 0.08, yParapet + 0.04, -halfV + 0.10, -halfV + pThick + 0.06, C.concreteDark);
  uvBox(-halfU + 0.10, halfU - 0.10, yParapet - 0.08, yParapet + 0.04, halfV - pThick - 0.06, halfV - 0.10, C.concreteDark);
  uvBox(-halfU + 0.10, -halfU + pThick + 0.06, yParapet - 0.08, yParapet + 0.04, -halfV + pThick + 0.06, halfV - pThick - 0.06, C.concreteDark);
  uvBox(halfU - pThick - 0.06, halfU - 0.10, yParapet - 0.08, yParapet + 0.04, -halfV + pThick + 0.06, halfV - pThick - 0.06, C.concreteDark);

  // Recessed flat roof membrane inside the parapet walls
  uvBox(-halfU + pThick, halfU - pThick, yRoofDeck - 0.10, yRoofDeck + 0.04, -halfV + pThick, halfV - pThick, C.roofDeck);

  // =========================================================================
  // 4. FOUR SOLID CORNER PIERS (Full-height ground to white top fascia)
  // =========================================================================
  const cornerU = 3.11;  // width along long (U) face
  const cornerV = 3.255; // width along short (V) face
  const cornerDepth = 1.45;

  for (const su of [-1, 1]) {
    for (const sv of [-1, 1]) {
      // Upper solid corner wrap (yTransferTop..yClerestoryTop) with non-overlapping miter cut
      const uA = su < 0 ? -halfU : halfU - cornerU;
      const uB = su < 0 ? -halfU + cornerU : halfU;
      const vThinA = sv < 0 ? -halfV : halfV - coreInset;
      const vThinB = sv < 0 ? -halfV + coreInset : halfV;
      uvBox(uA, uB, yTransferTop, yClerestoryTop, vThinA, vThinB, C.concrete);

      const uThinA = su < 0 ? -halfU : halfU - coreInset;
      const uThinB = su < 0 ? -halfU + coreInset : halfU;
      const vA = sv < 0 ? -halfV + coreInset : halfV - cornerV;
      const vB = sv < 0 ? -halfV + cornerV : halfV - coreInset;
      uvBox(uThinA, uThinB, yTransferTop, yClerestoryTop, vA, vB, C.concrete);

      // Sturdy ground-floor L-shaped corner colonnade pier + grounded concrete base pedestal
      const gcUA = su < 0 ? -halfU : halfU - cornerU * 0.80;
      const gcUB = su < 0 ? -halfU + cornerU * 0.80 : halfU;
      const gcVA = sv < 0 ? -halfV : halfV - cornerDepth;
      const gcVB = sv < 0 ? -halfV + cornerDepth : halfV;
      uvBox(gcUA, gcUB, yGround, yArcadeTop, gcVA, gcVB, C.concrete);
      uvBox(gcUA - 0.06, gcUB + 0.06, yGround, yGround + 0.42, gcVA - 0.06, gcVB + 0.06, C.concreteDark);

      const gcU2A = su < 0 ? -halfU : halfU - cornerDepth;
      const gcU2B = su < 0 ? -halfU + cornerDepth : halfU;
      const gcV2A = sv < 0 ? -halfV + cornerDepth : halfV - cornerV * 0.80;
      const gcV2B = sv < 0 ? -halfV + cornerV * 0.80 : halfV - cornerDepth;
      uvBox(gcU2A, gcU2B, yGround, yArcadeTop, gcV2A, gcV2B, C.concrete);
      uvBox(gcU2A - 0.06, gcU2B + 0.06, yGround, yGround + 0.42, gcV2A - 0.06, gcV2B + 0.06, C.concreteDark);
    }
  }

  // =========================================================================
  // 5. SCULPTURAL VERTICAL FIN & DEEP WINDOW SLOT FACADES (ALL 4 SIDES)
  // =========================================================================
  // Refined to match c3d_bt_main.jpg & sjsu_cob_bt_tower.jpg:
  //   - Sleeker, deeper projecting vertical fins (0.44 m outer fins, 0.78 m raised center fin, 0.86 m deep projection!)
  //   - Crisp thin horizontal concrete sunshade ledges (0.18 m thick) projecting nearly flush to the fin tips!
  //   - Raised center fin extends 0.92 m up into the bright-white parapet fascia band!
  const finOuterW = 0.44;
  const finCenterW = 0.78;
  const slotW = 1.26;
  const finProj = 0.84;        // dramatic deep sculptural fin projection matching c3d_bt_main.jpg!
  const centerFinProj = 0.90;  // paired center fin projects slightly prouder & keys high into white fascia
  const centerFinRise = 0.92;

  function windowGlow(faceIdx, slotIdx, fl) {
    const h = Math.sin((faceIdx + 1) * 19.3 + (slotIdx + 1) * 7.1 + (fl + 1) * 13.7) * 43758.5453;
    const f = h - Math.floor(h);
    // Warmly illuminated 9-story tower at Night: ~85% bright (1.0 / 0.78), ~15% muted (0.35) for realistic office life
    if (f > 0.28) return 1;
    if (f > 0.14) return 0.78;
    return 0.35;
  }

  function faceBox(axis, sgn, s0, s1, yA, yB, outA, outB, col, glow = 0) {
    if (axis === 'V') {
      const vA = sgn > 0 ? halfV + outA : -halfV - outB;
      const vB = sgn > 0 ? halfV + outB : -halfV - outA;
      uvBox(s0, s1, yA, yB, vA, vB, col, glow);
    } else {
      const uA = sgn > 0 ? halfU + outA : -halfU - outB;
      const uB = sgn > 0 ? halfU + outB : -halfU - outA;
      uvBox(uA, uB, yA, yB, s0, s1, col, glow);
    }
  }

  // Build one deeply recessed vertical window slot spanning Levels 2..9 + top clerestory
  function buildWindowSlot(axis, sgn, faceIdx, slotIdx, sCenter) {
    const s0 = sCenter - slotW * 0.5;
    const s1 = sCenter + slotW * 0.5;
    const glassOutA = -coreInset + 0.01;
    const glassOutB = -coreInset + 0.09; // recessed ~1.20 m behind the outer fin tips!
    const ledgeOutB = finProj - 0.14;    // sleek sunshade shelf projects nearly flush to fin tips (c3d_bt_main.jpg!)

    // 8 upper office stories (Levels 2..9)
    for (let fl = 0; fl < upperFloors; fl++) {
      const yFloorBot = yTransferTop + fl * floorH;
      const yFloorTop = yFloorBot + floorH;
      const ledgeH = 0.18;
      // Deep dark bronze-charcoal exterior office glazing (glows warmly at Night!)
      faceBox(axis, sgn, s0 + 0.02, s1 - 0.02, yFloorBot + ledgeH * 0.6, yFloorTop - ledgeH * 0.5, glassOutA, glassOutB, C.glass, windowGlow(faceIdx, slotIdx, fl));
      // Sleek crisp off-white horizontal concrete sunshade ledge dividing every story
      faceBox(axis, sgn, s0 - 0.01, s1 + 0.01, yFloorTop - ledgeH * 0.5, yFloorTop + ledgeH * 0.5, -coreInset + 0.05, ledgeOutB, C.concreteLit);
    }

    // Bottom sill shelf right above Level-2 transfer fascia
    faceBox(axis, sgn, s0 - 0.01, s1 + 0.01, yTransferTop, yTransferTop + 0.18, -coreInset + 0.05, ledgeOutB - 0.04, C.concreteLit);

    // Top short recessed clerestory / attic louver slot directly beneath the white parapet fascia
    faceBox(axis, sgn, s0 + 0.02, s1 - 0.02, yUpperTop + 0.09, yClerestoryTop - 0.04, glassOutA, glassOutB, C.louverDark, 0);
    // Crisp top lintel header spanning flush with the outer fins under the white parapet band
    faceBox(axis, sgn, s0 - 0.01, s1 + 0.01, yClerestoryTop - 0.18, yClerestoryTop + 0.02, -coreInset + 0.05, finProj - 0.04, C.concreteLit);
  }

  // Build one paired twin-slot bay: [outer fin | slot | taller center fin | slot | outer fin]
  function buildPairedBay(axis, sgn, faceIdx, bayIdx, sStart) {
    let s = sStart;
    faceBox(axis, sgn, s, s + finOuterW, yTransferTop, yClerestoryTop, -coreInset + 0.01, finProj, C.concreteLit);
    s += finOuterW;
    buildWindowSlot(axis, sgn, faceIdx, bayIdx * 2, s + slotW * 0.5);
    s += slotW;
    // Bold raised center fin (projects slightly prouder and keys halfway up into the crisp white parapet band!)
    faceBox(axis, sgn, s, s + finCenterW, yTransferTop, yClerestoryTop + centerFinRise, -coreInset + 0.01, centerFinProj, C.concreteLit);
    s += finCenterW;
    buildWindowSlot(axis, sgn, faceIdx, bayIdx * 2 + 1, s + slotW * 0.5);
    s += slotW;
    faceBox(axis, sgn, s, s + finOuterW, yTransferTop, yClerestoryTop, -coreInset + 0.01, finProj, C.concreteLit);
  }

  // Build one single-slot bay (center of short faces): [outer fin | slot | outer fin]
  function buildSingleBay(axis, sgn, faceIdx, slotIdx, sStart) {
    let s = sStart;
    faceBox(axis, sgn, s, s + finOuterW, yTransferTop, yClerestoryTop, -coreInset + 0.01, finProj, C.concreteLit);
    s += finOuterW;
    buildWindowSlot(axis, sgn, faceIdx, slotIdx, s + slotW * 0.5);
    s += slotW;
    faceBox(axis, sgn, s, s + finOuterW, yTransferTop, yClerestoryTop, -coreInset + 0.01, finProj, C.concreteLit);
  }

  // Subtle horizontal cast-concrete score reveals across solid corner & inter-bay wall panels (every floor, c3d_bt_main.jpg!)
  function addPanelSeams(axis, sgn, s0, s1) {
    for (let fl = 1; fl < upperFloors; fl++) {
      const ySeam = yTransferTop + fl * floorH;
      faceBox(axis, sgn, s0 + 0.02, s1 - 0.02, ySeam - 0.03, ySeam + 0.03, -0.01, 0.025, C.concreteShade);
    }
  }

  // --- LONG FACES (NNW v = -halfV & SSE v = +halfV, W = 31.66 m): 4 paired bays (2-2-2-2) ---
  const pairedW = finOuterW + slotW + finCenterW + slotW + finOuterW; // 4.18 m
  const longWallW = (W - 2 * cornerU - 4 * pairedW) / 3;              // ~2.91 m solid inter-bay precast pier

  for (const [fIdx, sgn] of [[0, -1], [1, 1]]) {
    addPanelSeams('V', sgn, -halfU, -halfU + cornerU);
    addPanelSeams('V', sgn, halfU - cornerU, halfU);
    let s = -halfU + cornerU;
    for (let b = 0; b < 4; b++) {
      buildPairedBay('V', sgn, fIdx, b, s);
      s += pairedW;
      if (b < 3) {
        faceBox('V', sgn, s, s + longWallW, yTransferTop, yClerestoryTop, -coreInset + 0.01, 0.0, C.concrete);
        addPanelSeams('V', sgn, s, s + longWallW);
        // Ground structural colonnade pier + base pedestal
        const colMid = s + longWallW * 0.5;
        faceBox('V', sgn, colMid - 0.54, colMid + 0.54, yGround, yArcadeTop, -1.25, 0.0, C.concrete);
        faceBox('V', sgn, colMid - 0.60, colMid + 0.60, yGround, yGround + 0.42, -1.31, 0.06, C.concreteDark);
        s += longWallW;
      }
    }
  }

  // --- SHORT FACES (WSW u = -halfU & ENE u = +halfU, D = 23.02 m): symmetric 2-1-2 bay rhythm ---
  const singleW = finOuterW + slotW + finOuterW;                       // 2.14 m
  const shortWallW = (D - 2 * cornerV - 2 * pairedW - singleW) * 0.5;  // ~3.01 m solid inter-bay precast pier

  for (const [fIdx, sgn] of [[2, -1], [3, 1]]) {
    addPanelSeams('U', sgn, -halfV, -halfV + cornerV);
    addPanelSeams('U', sgn, halfV - cornerV, halfV);
    let s = -halfV + cornerV;
    buildPairedBay('U', sgn, fIdx, 0, s);
    s += pairedW;
    faceBox('U', sgn, s, s + shortWallW, yTransferTop, yClerestoryTop, -coreInset + 0.01, 0.0, C.concrete);
    addPanelSeams('U', sgn, s, s + shortWallW);
    faceBox('U', sgn, s + shortWallW * 0.5 - 0.54, s + shortWallW * 0.5 + 0.54, yGround, yArcadeTop, -1.25, 0.0, C.concrete);
    faceBox('U', sgn, s + shortWallW * 0.5 - 0.60, s + shortWallW * 0.5 + 0.60, yGround, yGround + 0.42, -1.31, 0.06, C.concreteDark);
    s += shortWallW;
    buildSingleBay('U', sgn, fIdx, 2, s);
    s += singleW;
    faceBox('U', sgn, s, s + shortWallW, yTransferTop, yClerestoryTop, -coreInset + 0.01, 0.0, C.concrete);
    addPanelSeams('U', sgn, s, s + shortWallW);
    faceBox('U', sgn, s + shortWallW * 0.5 - 0.54, s + shortWallW * 0.5 + 0.54, yGround, yArcadeTop, -1.25, 0.0, C.concrete);
    faceBox('U', sgn, s + shortWallW * 0.5 - 0.60, s + shortWallW * 0.5 + 0.60, yGround, yGround + 0.42, -1.31, 0.06, C.concreteDark);
    s += shortWallW;
    buildPairedBay('U', sgn, fIdx, 2, s);
  }

  // =========================================================================
  // 6. SSE ELEVATED WALKWAY BRIDGE TO BOCCARDO BUSINESS CENTER (v6-v7-v0-v1)
  // =========================================================================
  const yBrBot = yArcadeTop - 0.08;
  const yBrL2Top = yTransferTop + floorH;
  const yBrL3Top = yTransferTop + 2 * floorH;
  const yBrParapet = yBrL3Top + 0.74;

  // 4 concrete bridge support columns with grounded plinth bases framing the shaded courtyard breezeway
  for (const cu of [brU0 + 0.44, brU1 - 0.44]) {
    for (const cv of [brV0 + 1.5, brV1 - 0.55]) {
      uvBox(cu - 0.28, cu + 0.28, yGround, yBrBot + 0.05, cv - 0.28, cv + 0.28, C.concrete);
      uvBox(cu - 0.34, cu + 0.34, yGround, yGround + 0.36, cv - 0.34, cv + 0.34, C.concreteDark);
    }
  }

  // Bridge recessed dark-glazed interior corridor (Levels 2 & 3, glows warmly at Night!)
  uvBox(brU0 + 0.22, brU1 - 0.22, yBrBot + 0.65, yBrL3Top - 0.15, brV0, brV1, C.glass, 0.9);

  // Horizontal precast concrete spandrel bands & soffit on the bridge
  uvBox(brU0, brU1, yBrBot, yTransferTop + 0.12, brV0, brV1, C.concreteLit);
  uvBox(brU0, brU1, yBrL2Top - 0.36, yBrL2Top + 0.38, brV0, brV1, C.concreteLit);
  uvBox(brU0, brU1, yBrL3Top - 0.22, yBrParapet, brV0, brV1, C.concreteLit);
  uvBox(brU0 + 0.18, brU1 - 0.18, yBrBot - 0.04, yBrBot + 0.02, brV0 + 0.15, brV1 - 0.15, C.baseDark);
  uvBox(brU0 + 0.06, brU1 - 0.06, yBrParapet - 0.08, yBrParapet + 0.04, brV0, brV1 + 0.02, C.concreteDark);
  uvBox(brU0 + 0.35, brU1 - 0.35, yBrParapet - 0.35, yBrParapet - 0.18, brV0 + 0.2, brV1 - 0.2, C.roofDeck);

  // Slim vertical precast concrete mullions along both sides of the elevated bridge
  for (let k = 0; k <= 4; k++) {
    const mv = brV0 + 0.35 + ((brV1 - brV0 - 0.70) * k) / 4;
    uvBox(brU0 - 0.04, brU0 + 0.28, yTransferTop + 0.10, yBrL3Top - 0.20, mv - 0.11, mv + 0.11, C.concreteLit);
    uvBox(brU1 - 0.28, brU1 + 0.04, yTransferTop + 0.10, yBrL3Top - 0.20, mv - 0.11, mv + 0.11, C.concreteLit);
  }

  // =========================================================================
  // 7. ROOFTOP MECHANICAL PENTHOUSE, L-SCREEN & WHIP ANTENNAS (NAIP & photos)
  // =========================================================================
  const yPentTop = yParapet + 0.75;
  uvBox(-7.8, 5.4, yRoofDeck, yPentTop, -5.8, -1.6, C.penthouse);
  uvBox(-7.8, -3.4, yRoofDeck, yPentTop, -1.6, 4.6, C.penthouse);
  uvBox(-7.9, 5.5, yPentTop - 0.12, yPentTop + 0.04, -5.9, -1.5, C.concreteDark);
  uvBox(-7.9, -3.3, yPentTop - 0.12, yPentTop + 0.04, -1.5, 4.7, C.concreteDark);

  for (const yl of [yRoofDeck + 0.65, yRoofDeck + 1.15]) {
    uvBox(-7.2, 4.8, yl, yl + 0.22, -5.86, -5.78, C.louverDark);
    uvBox(-3.0, 4.8, yl, yl + 0.22, -1.62, -1.54, C.louverDark);
    uvBox(-7.86, -7.78, yl, yl + 0.22, -5.2, 4.0, C.louverDark);
    uvBox(-3.42, -3.34, yl, yl + 0.22, -1.2, 4.0, C.louverDark);
  }

  uvBox(-1.4, 3.8, yRoofDeck, yRoofDeck + 1.35, 0.2, 4.0, C.metal);
  uvBox(5.8, 9.2, yRoofDeck, yRoofDeck + 1.15, -4.6, -1.8, C.metal);

  // 3 slim tapered rooftop whip antennas clearly seen above the parapet in sjsu_cob_bt_tower.jpg & c3d_bt_main.jpg
  uvCyl(-4.2, -3.5, yPentTop, yPentTop + 3.6, 0.045, 0.08, 5, C.metal);
  uvCyl(1.4, -3.8, yPentTop, yPentTop + 3.0, 0.04, 0.07, 5, C.metal);
  uvCyl(4.6, 2.2, yRoofDeck, yParapet + 3.4, 0.04, 0.07, 5, C.metal);

  // =========================================================================
  // 8. MERGE ALL PARTS INTO ONE DRAW CALL WITH FLAT FACE NORMALS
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
  return mesh;
}
