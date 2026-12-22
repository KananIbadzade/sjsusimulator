// landmarks/macquarrie_hall.js: MacQuarrie Hall (MH), SJSU (OSM w25774678), a five-story hall from the 1960s.
// Seen: Wikimedia photos from the lawn at the north-west (February 2012, January 2011, and 2006 for the shapes only);
//   Mapillary, 8 August 2014: from the paseo at the north-east, looking south-west, and from the south-east on the path, looking west;
//   the campus overhead illustration (roof, south wall).
// Measured (LiDAR, April 2020, world y): roof 21.2, middle block and tower 25.1 with an open well between them, sun-hoods 8.35, 12.3,
//   16.25 and 20.2 at the wall, west canopy 5.25 down to 4.2, east canopy 5.35 to 5.1, both canopy sizes, four stair slots, screen top 4.05.
// Inferred: window and panel heights, the depth of the ground-floor recesses, the west ground-floor bays that trees hide, all colors.
// From an earlier version, not checked again: the ground-floor glazing pattern and the stair windows.
export default function macquarrieHall({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const y0 = building.base;

  // Derive exact building orientation from the longest edge of building.rings[0]
  const ring = building.rings[0];
  let bestLen = 0, lx = 0.5136, lz = 0.8580;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (len > bestLen) {
      bestLen = len;
      // Orient +L toward SSE (+z) so local +X = ENE, local +Z = SSE (right-handed Y rotation)
      const s = dz >= 0 ? 1 : -1;
      lx = (dx / len) * s;
      lz = (dz / len) * s;
    }
  }
  const wx = lz, wz = -lx; // +X (ENE)
  const rotY = Math.atan2(lx, lz);

  // Project OSM vertices into local (x = ENE, z = SSE) coordinates to lock exact dimensions
  const localRing = ring.map(([px, pz]) => {
    const dx = px - cx, dz = pz - cz;
    return [dx * wx + dz * wz, dx * lx + dz * lz];
  });
  let minZ = Infinity, maxZ = -Infinity;
  for (const [, z] of localRing) {
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  // Exact structural layout in local metres (x = WSW(-) to ENE(+), z = NNW(-) to SSE(+))
  const wingZ0 = -25.35;          // NNW start of 7-bay glazed wing
  const wingZ1 = 25.45;           // SSE end of 7-bay glazed wing (50.80 m total)
  const wingLen = wingZ1 - wingZ0;
  const bays = 7;
  const bayW = wingLen / bays;    // ~7.257 m (24 ft California State College module)

  const halfW = 14.20;            // outer structural pilaster & end shear-wall plane
  const glassX = 13.62;           // recessed curtain-wall glass plane
  const hoodOut = 15.36;          // outer cantilevered tip of brise-soleil sun-hoods (matches OSM ±15.4 m)
  const colWallX = 11.45;         // deeply recessed ground-floor colonnade wall

  const nnwEndZ = -27.05;         // NNW shear wall outer face
  const nnwCoreZ = Math.min(-28.30, minZ); // NNW projecting elevator core outer face
  const sseEndZ = Math.max(27.00, maxZ);   // SSE shear wall outer face

  // Vertical elevation metrics (standing on y = 0 -> building.base)
  const plinthTop = 0.16;
  const fl1Top = 3.60;            // underside of the upper floors
  const flH = 4.00;               // floor to floor
  const lvl = f => 3.30 + f * flH; // level of upper floor f; its hood hangs at lvl(f + 1)
  const roofY = 20.20;            // main roof, flush with the end walls
  const slotTop = 19.25;          // cover of the stair slots, one step below the roof
  const blockTop = 24.12;         // north tower and middle block

  // Color palette calibrated directly from real 2012 & 2006 MacQuarrie Hall daylight photos
  const C = {
    concrete: '#e9e1d6',          // warm creamy off-white architectural concrete shear walls & fascia
    concreteShade: '#d5cdc0',     // architectural concrete panel score reveals
    pilaster: '#c08a6c',          // signature warm terracotta-tan painted vertical pilasters (mh_2012.jpg)
    stucco: '#d9b9a4',            // pink-beige closed bays at the ground floor
    bluePanel: '#8c96a3',         // grey-blue closed bay at the north-east (2014)
    colWall: '#8f9288',           // grey wall behind the canopies
    colSoffit: '#6c655d',         // deep shaded underside soffit of Level 2 above colonnade
    spandrel: '#6a7883',          // cool slate blue-grey curtain-wall spandrel panels (mh_2012.jpg)
    glass: '#293c49',             // deep dark architectural vision glass (emissive glow=1 at night)
    glassDim: '#1e2c36',          // dark stairwell & secondary doorway glass
    mullion: '#bcc4c8',           // crisp anodized silver-aluminum window mullions & sills
    canopyGreen: '#2f4a42',       // small dark green canopy on the south side
    underWall: '#6f5f56',         // shaded recess under the east ends
    hoodTop: '#7f8d85',           // airy sage-celadon cantilevered brise-soleil hood top (mh_2012.jpg)
    hoodFace: '#66746c',          // sage-celadon front louvered valance skirt
    hoodEdge: '#6fa08f',          // bright anodized aluminum front drip lip
    hoodSoffit: '#394a44',        // shaded underside of overhanging sun-hoods
    breezeBg: '#25211f',          // shadow behind the block screen
    breezeBlock: '#4b423e',       // dark grey screen block (2012; it was red in 2006)
    breezeFrame: '#3d3634',       // screen frame
    canopyCol: '#c84b31',         // bold terracotta-orange slender entrance canopy columns (mh_2012.jpg)
    canopyRoof: '#c3c6be',        // bright pale off-white projecting entrance canopy fascia
    canopyEdge: '#e6e5df',        // white gutter edge and door frames
    canopySoffit: '#45484a',      // dark shadowed canopy underside
    stairVoid: '#2e2925',         // deep dark recessed stairwell back wall
    stairWall: '#61584f',         // shaded side cheek walls inside the narrow open stairwell canyon
    stairSlab: '#a9a194',         // shadowed exposed concrete stairwell landings inside slot
    rail: '#3b3734',              // dark steel stairwell guardrails & raised nameplate letters
    hedge: '#466a38',             // low clipped campus boxwood hedge along WSW lawn edge (mh_2012.jpg)
    roofDeck: '#9f9d97',          // gravel/membrane flat roof surface
    mechUnit: '#b5b8b7',          // rooftop chiller/air-handler housings
    plinth: palette.base || '#c2bbb0',
  };

  const parts = [];
  const addBox = (xA, xB, yA, yB, zA, zB, col, glow = 0) => {
    const w = Math.abs(xB - xA), h = Math.abs(yB - yA), d = Math.abs(zB - zA);
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return;
    const g = new THREE.BoxGeometry(w, h, d).translate((xA + xB) / 2, (yA + yB) / 2, (zA + zB) / 2);
    parts.push(paint(g, col, glow));
  };
  // Sloped plate: top at yIn over xIn and at yOut over xOut, thickness t
  const addSlope = (xIn, xOut, yIn, yOut, t, zA, zB, col) => {
    const g = new THREE.BoxGeometry(Math.abs(xOut - xIn), t, zB - zA).translate((xIn + xOut) / 2, 0, (zA + zB) / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - t / 2 + yIn + (yOut - yIn) * (p.getX(i) - xIn) / (xOut - xIn));
    parts.push(paint(g, col));
  };

  // =========================================================================
  // 1. PLINTH (sunk 0.8 m below building.base to anchor cleanly on any slope)
  // =========================================================================
  addBox(-halfW - 0.35, halfW + 0.35, -0.80, plinthTop, nnwEndZ - 0.25, sseEndZ + 0.25, C.plinth);
  addBox(-7.45, 3.25, -0.80, plinthTop, nnwCoreZ - 0.20, nnwEndZ, C.plinth);

  // =========================================================================
  // 2. MAIN STRUCTURAL CORE (CARVED CLEANLY FOR OPEN RECESSED STAIRWELL SLOTS)
  // =========================================================================
  // Split upper structural core into 3 X-strips so the stairwell slot (-9.95 to -7.22) is genuinely recessed!
  const slotX0 = -9.90;
  const slotX1 = -7.24;
  addBox(-glassX + 0.05, slotX0, fl1Top, roofY - 0.05, wingZ0, wingZ1, C.concrete);
  addBox(slotX0, slotX1, fl1Top, roofY - 0.05, -24.15, 24.25, C.concrete);
  // The second north slot (3.02 to 5.30) is as deep, beside the tower
  const slot2 = [3.02, 5.30];
  addBox(slotX1, slot2[0], fl1Top, roofY - 0.05, wingZ0, wingZ1, C.concrete);
  addBox(slot2[0], slot2[1], fl1Top, roofY - 0.05, -22.60, wingZ1, C.concrete);
  addBox(slot2[1], glassX - 0.05, fl1Top, roofY - 0.05, wingZ0, wingZ1, C.concrete);

  // Roof gravel membrane deck
  addBox(-halfW + 0.35, halfW - 0.35, roofY - 0.10, roofY, wingZ0 + 3, wingZ1 - 1.3, C.roofDeck);
  for (const [a, b] of [[-halfW + 0.35, slotX0], [slotX1, slot2[0]], [slot2[1], halfW - 0.35]]) addBox(a, b, roofY - 0.10, roofY - 0.01, wingZ0 - 0.4, wingZ1 + 0.4, C.roofDeck);

  // Ground floor recessed enclosure (ambient-occluded shaded wall behind colonnade)
  addBox(-colWallX, slotX0, plinthTop, fl1Top, wingZ0, wingZ1, C.colWall);
  addBox(slotX0, slotX1, plinthTop, fl1Top, -24.15, 24.25, C.colWall);
  addBox(slotX1, slot2[0], plinthTop, fl1Top, wingZ0, wingZ1, C.colWall);
  addBox(slot2[0], slot2[1], plinthTop, fl1Top, -22.60, wingZ1, C.colWall);
  addBox(slot2[1], colWallX, plinthTop, fl1Top, wingZ0, wingZ1, C.colWall);

  // Overhanging Level 2 shaded ceiling soffit above both ground-floor colonnades
  for (const s of [-1, 1]) {
    addBox(s * colWallX, s * (halfW - 0.70), fl1Top - 0.30, fl1Top + 0.08, wingZ0, wingZ1, C.colSoffit);
  }

  // Ground floor storefront bays, entrances & NW solid stucco bay
  for (const s of [-1, 1]) {
    const xFace = s * colWallX;
    const xOut = s * (colWallX + 0.06);
    const xMull = s * (colWallX + 0.11);
    for (let b = 0; b < bays; b++) {
      const bz0 = wingZ0 + b * bayW;
      const bz1 = bz0 + bayW;
      // The north bay is closed on both sides: pink-beige on the west (2006, 2012), grey-blue on the east (2014)
      if (b === 0) {
        addBox(xFace, s * (halfW - 0.45), plinthTop, fl1Top, bz0 + 0.25, bz1 - 0.30, s < 0 ? C.stucco : C.bluePanel);
        continue;
      }
      // Dark aluminum storefront glazing with warm night glow
      addBox(xFace, xOut, plinthTop + 0.15, fl1Top - 0.56, bz0 + 0.45, bz1 - 0.45, C.glass, 1);
      // Perimeter aluminum transom & sill
      addBox(xFace, xMull, fl1Top - 0.62, fl1Top - 0.48, bz0 + 0.40, bz1 - 0.40, C.mullion);
      addBox(xFace, xMull, plinthTop, plinthTop + 0.20, bz0 + 0.40, bz1 - 0.40, C.mullion);
      // 3 vertical storefront mullions per ground bay
      for (let m = 0; m <= 3; m++) {
        const mz = bz0 + 0.45 + (m / 3) * (bayW - 0.90);
        addBox(xFace, xMull, plinthTop + 0.15, fl1Top - 0.52, mz - 0.05, mz + 0.05, C.mullion);
      }
      // White double doors: west 2012, east 2014
      if (b === (s < 0 ? 3 : 2)) {
        const mid = (bz0 + bz1) / 2;
        addBox(xFace, s * (colWallX + 0.14), plinthTop, plinthTop + 2.45, mid - 1.5, mid + 1.5, C.canopyEdge);
        for (const q of [-0.7, 0.7]) addBox(xFace, s * (colWallX + 0.17), plinthTop + 0.1, plinthTop + 2.2, mid + q - 0.58, mid + q + 0.58, C.glassDim, 0.6);
      }
    }
  }

  // =========================================================================
  // 3. PROJECTING 1-STORY ENTRANCE CANOPIES + LOW CLIPPED CAMPUS HEDGES
  // =========================================================================
  // Both roofs are sloped metal. Square red posts on the pier lines go through them. The hedge stands in front of the west one (2012).
  const posts = [];
  const pierZ = i => wingZ0 + i * bayW;
  for (const [s, zA, zB, xOut, yIn, yOut, xPost, i0, yPost] of [[-1, -10.45, 19.35, 20.45, 4.73, 3.22, 19.45, 2, 4.62], [1, -18.60, 11.55, 19.25, 4.55, 4.12, 18.60, 1, 5.25]]) {
    addSlope(s * colWallX, s * xOut, yIn, yOut, 0.10, zA, zB, C.canopyRoof);
    addSlope(s * colWallX, s * (xOut - 0.1), yIn - 0.11, yOut - 0.11, 0.08, zA + 0.05, zB - 0.05, C.canopySoffit);
    addBox(s * (xOut - 0.02), s * (xOut + 0.10), yOut - 0.26, yOut + 0.04, zA - 0.04, zB + 0.04, C.canopyEdge);
    for (let i = i0; i < i0 + 5; i++) {
      addBox(s * (xPost - 0.17), s * (xPost + 0.17), -0.30, yPost, pierZ(i) - 0.17, pierZ(i) + 0.17, C.canopyCol);
      posts.push([s * xPost, pierZ(i)]);
    }
  }
  addBox(-21.75, -21.00, -0.30, 1.10, -9.8, 9.0, C.hedge);
  addBox(-21.75, -21.00, -0.30, 1.05, 12.6, 19.0, C.hedge);

  // =========================================================================
  // 4. LONG GLAZED FACADES (WSW & ENE): PILASTERS, WINDOWS, MULLIONS & SUN-HOODS
  // =========================================================================
  const pilW = 0.60;
  for (const s of [-1, 1]) {
    // 8 full-height vertical structural pilasters (terracotta-tan upper + sunlit ground piers)
    for (let i = 0; i <= bays; i++) {
      const pz = wingZ0 + i * bayW;
      const pHalf = pilW / 2;
      const zpA = i === 0 ? pz : i === bays ? pz - 0.42 : pz - pHalf;
      const zpB = i === 0 ? pz + 0.42 : i === bays ? pz : pz + pHalf;

      // Terracotta pilaster from the ground to just above the roof edge
      addBox(s * (halfW - 0.72), s * (halfW + 0.08), plinthTop, roofY + 0.14, zpA, zpB, C.pilaster);
    }

    // White fascia between the top hoods and the roof edge
    addBox(s * (halfW - 0.75), s * (halfW - 0.10), lvl(4) - 0.05, roofY + 0.05, wingZ0, wingZ1, C.concrete);

    // 7 structural bays × 4 upper floors (Levels 2, 3, 4, 5)
    for (let b = 0; b < bays; b++) {
      const bz0 = wingZ0 + b * bayW + (b === 0 ? 0.42 : pilW / 2);
      const bz1 = wingZ0 + (b + 1) * bayW - (b === bays - 1 ? 0.42 : pilW / 2);
      const clearW = bz1 - bz0;

      // Vertical mullions: two over the full height, three more in the window bands only
      for (let m = 1; m <= 5; m++) {
        const mz = bz0 + (m / 6) * clearW;
        if (m % 2 === 0) addBox(s * glassX, s * (glassX + 0.10), 4.90, lvl(4), mz - 0.035, mz + 0.035, C.mullion);
        else for (let f = 0; f < 4; f++) addBox(s * glassX, s * (glassX + 0.08), lvl(f) + 2.3, lvl(f + 1), mz - 0.035, mz + 0.035, C.mullion);
      }

      for (let f = 0; f < 4; f++) {
        const fy0 = f ? lvl(f) : 4.90; // the lowest band starts above a concrete sill
        const spandrelTop = lvl(f) + 2.30;
        const hy = lvl(f + 1);
        if (!f) addBox(s * (glassX - 0.05), s * (halfW - 0.20), fl1Top - 0.32, fy0, bz0, bz1, C.concrete);

        // Grey-blue panel, with two thin joints, below the window band
        addBox(s * (glassX - 0.04), s * (glassX + 0.04), fy0, spandrelTop, bz0, bz1, C.spandrel);
        if (f) for (const j of [0.8, 1.55]) addBox(s * glassX, s * (glassX + 0.06), fy0 + j - 0.02, fy0 + j + 0.02, bz0, bz1, C.mullion);
        addBox(s * glassX, s * (glassX + 0.12), spandrelTop, spandrelTop + 0.09, bz0, bz1, C.mullion);
        // Dark vision glass band (glow = 1 at night!)
        addBox(s * (glassX - 0.06), s * (glassX + 0.02), spandrelTop + 0.09, hy, bz0, bz1, C.glass, 1);

        // Sun-hood: a sloped screen with a tall screen skirt, a green edge and thin green brackets (2012)
        addSlope(s * (glassX + 0.02), s * hoodOut, hy + 0.10, hy - 0.25, 0.06, bz0 - 0.25, bz1 + 0.25, C.hoodTop);
        addBox(s * (hoodOut - 0.06), s * hoodOut, hy - 1.25, hy - 0.26, bz0 - 0.25, bz1 + 0.25, C.hoodFace);
        addBox(s * (hoodOut - 0.08), s * (hoodOut + 0.05), hy - 0.33, hy - 0.22, bz0 - 0.27, bz1 + 0.27, C.hoodEdge);
        for (let k = 0; k <= 4; k++) {
          const hz = bz0 - 0.2 + (k / 4) * (clearW + 0.4);
          addBox(s * (hoodOut - 0.08), s * (hoodOut + 0.04), hy - 1.27, hy - 0.30, hz - 0.03, hz + 0.03, C.hoodEdge);
          addSlope(s * (glassX + 0.02), s * (hoodOut - 0.08), hy + 0.03, hy - 0.32, 0.10, hz - 0.03, hz + 0.03, C.hoodSoffit);
        }
      }
    }
  }

  // =========================================================================
  // 5. END SHEAR WALLS, DEEP RECESSED OPEN STAIRWELLS & BREEZE-BLOCK SCREENS
  // =========================================================================
  // Helper: Mid-century decorative breeze-block screen enclosure (ground floor of end stair piers)
  function addBreezeScreen(xA, xB, zA, zB, faceDirZ, wrapSideX) {
    const yA = plinthTop;
    const yB = 3.05;
    const zOuter = faceDirZ < 0 ? Math.min(zA, zB) : Math.max(zA, zB);
    // Deep recessed dark shadow backing
    addBox(xA, xB, yA, yB, zA, zB, C.breezeBg);
    // Steel top/bottom/side perimeter frame around breeze-block screen
    const zF0 = faceDirZ < 0 ? zOuter - 0.06 : zOuter - 0.02;
    const zF1 = faceDirZ < 0 ? zOuter + 0.02 : zOuter + 0.06;
    addBox(xA - 0.06, xB + 0.06, yB - 0.14, yB + 0.06, zF0, zF1, C.breezeFrame);
    addBox(xA - 0.06, xB + 0.06, yA, yA + 0.14, zF0, zF1, C.breezeFrame);
    addBox(xA - 0.06, xA + 0.12, yA, yB, zF0, zF1, C.breezeFrame);
    addBox(xB - 0.12, xB + 0.06, yA, yB, zF0, zF1, C.breezeFrame);
    // Crisp terracotta-brown perforated concrete lattice ribs (mh_2006.jpg & mh_2012.jpg)
    const spanX = Math.abs(xB - xA);
    const cols = Math.max(5, Math.round(spanX / 0.36));
    const rows = 8;
    for (let r = 1; r < rows; r++) {
      const ry = yA + (r / rows) * (yB - yA);
      addBox(xA + 0.08, xB - 0.08, ry - 0.06, ry + 0.06, zF0, zF1, C.breezeBlock);
    }
    for (let c = 1; c < cols; c++) {
      const cx0 = Math.min(xA, xB) + (c / cols) * spanX;
      addBox(cx0 - 0.06, cx0 + 0.06, yA + 0.08, yB - 0.08, zF0, zF1, C.breezeBlock);
    }
    // Optional open metal-grille wrap onto adjacent flank (matches mh_2006.jpg NW corner return)
    if (wrapSideX !== 0) {
      const sx = wrapSideX < 0 ? Math.min(xA, xB) : Math.max(xA, xB);
      const zW0 = faceDirZ < 0 ? zOuter : zOuter - 1.25;
      const zW1 = faceDirZ < 0 ? zOuter + 1.25 : zOuter;
      addBox(sx - 0.06, sx + 0.06, yA, yB, zW0, zW1, C.breezeBg);
      addBox(sx - 0.09, sx + 0.09, yB - 0.14, yB + 0.06, zW0, zW1, C.breezeFrame);
      for (let q = zW0 + 0.05; q < zW1; q += 0.2) addBox(sx - 0.09, sx + 0.09, yA, yB - 0.1, q - 0.03, q + 0.03, C.breezeBlock);
    }
  }

  // Helper: Deeply recessed open exterior stairwell slot showing exposed concrete floor slabs & shaded walls
  function addOpenStairwell(xA, xB, zBack, zFront, endSign) {
    // Deep recessed dark stairwell backing wall (offset proud of zBack core face to prevent z-fighting)
    const zFace = endSign < 0 ? zBack - 0.14 : zBack + 0.14;
    const zWallA = endSign < 0 ? zFace : zBack + 0.02;
    const zWallB = endSign < 0 ? zBack - 0.02 : zFace;
    addBox(xA + 0.02, xB - 0.02, plinthTop, slotTop - 0.45, zWallA, zWallB, C.stairVoid);

    // Ambient-occluded shaded inner cheek linings along both sides of the deep vertical slot (offset proud of xA/xB)
    const zSlotA = Math.min(zFace, zFront);
    const zSlotB = Math.max(zFace, zFront);
    addBox(xA + 0.02, xA + 0.11, plinthTop, slotTop - 0.45, zSlotA, zSlotB, C.stairWall);
    addBox(xB - 0.11, xB - 0.02, plinthTop, slotTop - 0.45, zSlotA, zSlotB, C.stairWall);

    // Recessed stairwell landing windows on deep back wall (warm subtle night glow!)
    for (let f = 1; f <= 4; f++) {
      const ly = lvl(f - 1) + 0.95;
      const zwA = endSign < 0 ? zFace - 0.07 : zFace + 0.02;
      const zwB = endSign < 0 ? zFace - 0.02 : zFace + 0.07;
      addBox(xA + 0.50, xB - 0.50, ly, ly + 1.55, zwA, zwB, C.glassDim, 0.55);
    }

    // Exposed horizontal concrete stairwell landing slabs at Levels 2, 3, 4, 5
    const zSlabOuter = endSign < 0 ? zFront + 0.24 : zFront - 0.24;
    for (let f = 0; f < 4; f++) {
      const sy = lvl(f);
      addBox(xA + 0.12, xB - 0.12, sy - 0.22, sy + 0.08, zFace, zSlabOuter, C.stairSlab);
      // Dark underside shadow soffit under each exposed landing
      addBox(xA + 0.13, xB - 0.13, sy - 0.28, sy - 0.22, zFace, zSlabOuter, C.stairVoid);
    }

    // Top concrete roof overhang bridging the stairwell slot
    addBox(xA + 0.02, xB - 0.02, slotTop - 0.55, slotTop, zFace, zFront, C.concrete);
    addBox(xA + 0.02, xB - 0.02, slotTop - 0.62, slotTop - 0.55, zFace, zFront, C.stairWall);

    // Open recessed ground-floor stairwell alcove with framed glazed entry door
    const zgA = endSign < 0 ? zFace - 0.10 : zFace + 0.02;
    const zgB = endSign < 0 ? zFace - 0.02 : zFace + 0.10;
    addBox(xA + 0.35, xB - 0.35, plinthTop + 0.08, 2.75, zgA, zgB, C.glass, 0.75);
    addBox(xA + 0.30, xB - 0.30, 2.72, 2.86, zgA, zgB, C.mullion);
    // Solid sill wall below the lowest opening
    const zpA = endSign < 0 ? zFront + 0.10 : zFront - 0.30;
    const zpB = endSign < 0 ? zFront + 0.30 : zFront - 0.10;
    addBox(xA, xB, fl1Top - 0.55, 4.30, zpA, zpB, C.concrete);
  }

  // Helper: Architectural vertical & horizontal concrete panel reveal lines on solid end shear walls
  function addConcreteScore(xA, xB, yA, yB, zOuter, endSign, cols) {
    const z0s = endSign < 0 ? zOuter - 0.035 : zOuter;
    const z1s = endSign < 0 ? zOuter : zOuter + 0.035;
    for (let c = 1; c < cols; c++) {
      const sx = xA + (c / cols) * (xB - xA);
      addBox(sx - 0.035, sx + 0.035, yA, yB, z0s, z1s, C.concreteShade);
    }
    for (let f = 0; f <= 4; f++) {
      const sy = lvl(f);
      if (sy < yB - 0.3) addBox(xA + 0.1, xB - 0.1, sy - 0.035, sy + 0.035, z0s, z1s, C.concreteShade);
    }
  }

  // Helper: concrete block with a flat roof and a thin raised rim
  function addBlock(xA, xB, yA, yB, zA, zB, rim = 0) {
    addBox(xA, xB, yA, yB - 0.05, zA, zB, C.concrete);
    addBox(xA + 0.25, xB - 0.25, yB - 0.10, yB, zA + 0.25, zB - 0.25, C.roofDeck);
    if (!rim) return;
    for (const x of [xA, xB - 0.2]) addBox(x, x + 0.2, yB - 0.06, yB + rim, zA, zB, C.concrete);
    for (const z of [zA, zB - 0.2]) addBox(xA + 0.2, xB - 0.2, yB - 0.06, yB + rim, z, z + 0.2, C.concrete);
  }

  // --- NORTH END (2012 from the north-west, 2014 from the north-east) ---
  addBlock(-halfW, slotX0, plinthTop, roofY, nnwEndZ, wingZ0);
  addConcreteScore(-halfW, slotX0, 3.8, roofY, nnwEndZ, -1, 5);
  // Block screen in front of the corner and the slot, with a grille on its west side and a flat lid
  addBreezeScreen(-halfW - 0.10, slotX1 - 0.07, nnwCoreZ + 0.05, nnwCoreZ + 0.30, -1, -1);
  addBox(-halfW - 0.18, slotX1, 3.04, 3.18, nnwCoreZ + 0.02, nnwEndZ, C.breezeFrame);
  // Raised letters
  [...'MAC QUARRIE HALL'].forEach((ch, i) => { if (ch !== ' ') addBox(-13.35 + i * 0.19, -13.22 + i * 0.19, 4.30, 4.56, nnwEndZ - 0.07, nnwEndZ, C.rail); });
  addOpenStairwell(slotX0, slotX1, -24.15, nnwEndZ, -1);
  addOpenStairwell(slot2[0], slot2[1], -22.60, -26.95, -1);
  // Tower, down to the ground, as high as the middle block
  addBlock(slotX1, slot2[0], plinthTop, blockTop, nnwCoreZ, -19.10, 0.12);
  addConcreteScore(slotX1, slot2[0], plinthTop + 0.5, blockTop - 0.3, nnwCoreZ, -1, 7);
  // North-east end wall: it hangs over a dark recess
  addBlock(slot2[1], halfW, fl1Top, roofY, -26.95, wingZ0);
  addConcreteScore(slot2[1], halfW, fl1Top, roofY - 0.2, -26.95, -1, 7);
  addBox(slot2[1], halfW - 0.45, plinthTop, fl1Top, wingZ0 - 0.25, wingZ0, C.underWall);

  // --- SOUTH END (2014 from the south-east, overhead) ---
  const sx = [3.26, 5.70]; // shallow second slot
  addBlock(-halfW, slotX0, plinthTop, roofY, wingZ1, sseEndZ);
  addConcreteScore(-halfW, slotX0, plinthTop + 0.5, roofY, sseEndZ, 1, 5);
  addOpenStairwell(slotX0, slotX1, 24.25, sseEndZ, 1);
  addBlock(slotX1, sx[0], plinthTop, roofY, wingZ1, sseEndZ);
  addConcreteScore(slotX1, sx[0], plinthTop + 0.5, roofY - 0.2, sseEndZ, 1, 7);
  addBox(sx[0], sx[1], plinthTop, slotTop, wingZ1, 25.90, C.concreteShade);
  for (let f = 0; f < 4; f++) {
    addBox(sx[0], sx[1], lvl(f) - 0.15, lvl(f) + 0.15, 25.90, sseEndZ - 0.12, C.concrete);
    addBox(sx[0] + 0.12, sx[1] - 0.12, lvl(f) + 1.05, lvl(f) + 2.60, 25.90, 25.95, C.glassDim, 0.55);
  }
  addBox(sx[0], sx[1], slotTop - 0.3, slotTop, 25.90, sseEndZ - 0.06, C.concrete);
  addBlock(sx[1], halfW, fl1Top, roofY, wingZ1, sseEndZ);
  addConcreteScore(sx[1], halfW, fl1Top, roofY - 0.2, sseEndZ, 1, 7);
  addBox(sx[1], halfW - 0.45, plinthTop, fl1Top, wingZ1, wingZ1 + 0.25, C.underWall);
  // Dark green canopy over a steel cage at the second slot
  const cage = [1.75, 6.35, sseEndZ, 29.55];
  addBox(cage[0] - 0.1, cage[1] + 0.1, 3.08, 3.24, sseEndZ, cage[3] + 0.1, C.canopyGreen);
  for (const y of [0.05, 1.5, 2.95]) addBox(cage[0], cage[1], y, y + 0.08, cage[3] - 0.08, cage[3], C.rail);
  for (let i = 0; i <= 16; i++) addBox(cage[0] + i * 0.2825, cage[0] + 0.08 + i * 0.2825, -0.30, 3.10, cage[3] - 0.07, cage[3] - 0.01, C.rail);
  for (const x of [cage[0], cage[1] - 0.06]) for (let i = 0; i < 9; i++) addBox(x, x + 0.06, -0.30, 3.10, sseEndZ + 0.05 + i * 0.28, sseEndZ + 0.13 + i * 0.28, C.rail);

  // =========================================================================
  // 6. MIDDLE BLOCK ON THE ROOF, WITH THE OPEN WELL BEHIND THE TOWER
  // =========================================================================
  for (const x of [slotX1, slot2[0] - 0.25]) addBox(x, x + 0.25, roofY - 0.1, blockTop + 0.12, -19.10, -11.00, C.concrete);
  addBlock(slotX1, slot2[0], roofY - 0.1, blockTop, -11.00, 20.55, 0.12);
  // Pale louver panels in the west wall (2012), small vents on the roof (LiDAR)
  for (const z of [-7.0, 4.0, 15.5]) for (let i = 0; i < 6; i++) addBox(slotX1 - 0.05, slotX1, 21.6 + i * 0.25, 21.72 + i * 0.25, z, z + 2.6, C.concreteShade);
  for (const z of [-20.0, -2.5, 5.2, 17.5]) addBox(-2.1, -1.3, blockTop - 0.05, blockTop + 0.9, z - 0.4, z + 0.4, C.mechUnit);

  // Merge all non-indexed parts into ONE geometry & ONE draw call
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = rotY;
  // The canopy posts and the south cage stop the player, like the outline does
  const quad = (xA, xB, zA, zB) => [[xA, zA], [xB, zA], [xB, zB], [xA, zB]].map(([x, z]) => [cx + x * wx + z * lx, cz + x * wz + z * lz]);
  mesh.userData.collide = [ring, quad(...cage), ...posts.map(([x, z]) => quad(x - 0.17, x + 0.17, z - 0.17, z + 0.17))];
  return mesh;
}
