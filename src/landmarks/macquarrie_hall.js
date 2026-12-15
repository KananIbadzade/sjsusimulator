// landmarks/macquarrie_hall.js: MacQuarrie Hall (MH) — SJSU (OSM w25774678, 5-story mid-century modernist academic hall).
// Modeled directly from real exterior photographs (Wikimedia Commons 2012 & 2006, Calisphere State of California rendering):
// - Aligned to the exact 22-vertex OSM outer ring via its principal SSE-NNW long axis (50.82 m glazed wings, 28.4 m structural width).
// - Five stories: deeply shadowed ground-floor colonnade on square piers + 4 upper glazed curtain-wall floors across 7 bays per long side.
// - Signature mid-century architecture: warm terracotta-tan vertical pilasters dividing 4 tiers of cantilevered sage-celadon
//   brise-soleil sun-hoods/eyebrows, cool slate-grey spandrel bands, dark vision glass (glowing warmly at night), and crisp aluminum mullions.
// - Monumental creamy off-white concrete end shear walls with deeply recessed open exterior stairwell slots exposing floor landings,
//   terracotta-espresso mid-century breeze-block ground screens, projecting WSW terracotta-column entrance canopy with low clipped hedges,
//   and tall stepped central elevator/mechanical core + setback rooftop penthouse.
export default function macquarrieHall({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const y0 = building.base;
  const H = Math.max(building.h || 21.4, 20.5);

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
  const fl1Top = 4.20;            // ground floor height
  const flH = 3.55;               // upper 4 floors (Levels 2, 3, 4, 5)
  const upperTop = fl1Top + 4 * flH; // 18.40 m (top of Level 5 windows)
  const roofDeckY = 18.75;
  const parapetY = 19.45;         // main 5-story wing parapet top
  const endWallTop = 19.65;       // bookend concrete shear walls sit 20 cm proud of wing parapet
  const coreTopY = Math.max(H + 1.0, 22.4); // tall NNW/central elevator core (matching mh_2012.jpg)
  const pentTopY = Math.max(H, 21.4);       // setback rooftop mechanical penthouse spine

  // Color palette calibrated directly from real 2012 & 2006 MacQuarrie Hall daylight photos
  const C = {
    concrete: '#e6dfd3',          // warm creamy off-white architectural concrete shear walls & fascia
    concreteShade: '#d5cdc0',     // architectural concrete panel score reveals
    concreteCoping: '#f2ede4',    // crisp light concrete parapet cap
    pilaster: '#c99370',          // signature warm terracotta-tan painted vertical pilasters (mh_2012.jpg)
    groundPier: '#ded5c7',        // sunlit square ground-floor colonnade piers & NW stucco infill
    colWall: '#8e867b',           // ambient-occluded shaded recessed ground colonnade wall
    colSoffit: '#6c655d',         // deep shaded underside soffit of Level 2 above colonnade
    spandrel: '#64737d',          // cool slate blue-grey curtain-wall spandrel panels (mh_2012.jpg)
    glass: '#293c49',             // deep dark architectural vision glass (emissive glow=1 at night)
    glassDim: '#1e2c36',          // dark stairwell & secondary doorway glass
    mullion: '#bcc4c8',           // crisp anodized silver-aluminum window mullions & sills
    hoodTop: '#8aa499',           // airy sage-celadon cantilevered brise-soleil hood top (mh_2012.jpg)
    hoodFace: '#769187',          // sage-celadon front louvered valance skirt
    hoodEdge: '#a2bab0',          // bright anodized aluminum front drip lip
    hoodRib: '#4d625b',           // horizontal louver shadow stripe along valance
    hoodSoffit: '#394a44',        // shaded underside of overhanging sun-hoods
    breezeBg: '#251b18',          // deep dark espresso shadow behind mid-century breeze-block screen
    breezeBlock: '#754638',       // terracotta-brown perforated concrete lattice ribs (mh_2006 & mh_2012)
    breezeFrame: '#894b3b',       // reddish-umber steel perimeter frame around breeze-block enclosure
    canopyCol: '#c84b31',         // bold terracotta-orange slender entrance canopy columns (mh_2012.jpg)
    canopyRoof: '#eae7df',        // bright pale off-white projecting entrance canopy fascia
    canopySoffit: '#45484a',      // dark shadowed canopy underside
    stairVoid: '#2e2925',         // deep dark recessed stairwell back wall
    stairWall: '#61584f',         // shaded side cheek walls inside the narrow open stairwell canyon
    stairSlab: '#a9a194',         // shadowed exposed concrete stairwell landings inside slot
    rail: '#3b3734',              // dark steel stairwell guardrails & raised nameplate letters
    hedge: '#466a38',             // low clipped campus boxwood hedge along WSW lawn edge (mh_2012.jpg)
    roofDeck: '#9f9d97',          // gravel/membrane flat roof surface
    louverDark: '#4d5357',        // rooftop mechanical penthouse intake louvers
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
  const addCyl = (cx0, cz0, r, yA, yB, seg, col, glow = 0) => {
    const h = yB - yA;
    if (h < 1e-4) return;
    const g = new THREE.CylinderGeometry(r, r, h, seg).translate(cx0, (yA + yB) / 2, cz0);
    parts.push(paint(g, col, glow));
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
  addBox(-glassX + 0.05, slotX0, fl1Top, roofDeckY, wingZ0, wingZ1, C.concrete);
  addBox(slotX0, slotX1, fl1Top, roofDeckY, -24.15, 24.25, C.concrete);
  addBox(slotX1, glassX - 0.05, fl1Top, roofDeckY, wingZ0, wingZ1, C.concrete);

  // Roof gravel membrane deck
  addBox(-halfW + 0.35, halfW - 0.35, roofDeckY - 0.12, roofDeckY + 0.04, wingZ0 + 0.1, wingZ1 - 0.1, C.roofDeck);

  // Ground floor recessed enclosure (ambient-occluded shaded wall behind colonnade)
  addBox(-colWallX, slotX0, plinthTop, fl1Top, wingZ0, wingZ1, C.colWall);
  addBox(slotX0, slotX1, plinthTop, fl1Top, -24.15, 24.25, C.colWall);
  addBox(slotX1, colWallX, plinthTop, fl1Top, wingZ0, wingZ1, C.colWall);

  // Overhanging Level 2 shaded ceiling soffit above both ground-floor colonnades
  for (const s of [-1, 1]) {
    addBox(s * colWallX, s * (halfW - 0.04), fl1Top - 0.34, fl1Top + 0.08, wingZ0, wingZ1, C.colSoffit);
  }

  // Ground floor storefront bays, entrances & NW solid stucco bay
  for (const s of [-1, 1]) {
    const xFace = s * colWallX;
    const xOut = s * (colWallX + 0.06);
    const xMull = s * (colWallX + 0.11);
    for (let b = 0; b < bays; b++) {
      const bz0 = wingZ0 + b * bayW;
      const bz1 = bz0 + bayW;
      // On WSW (s = -1), bay 0 (NW corner) is warm tan stucco wall per mh_2006.jpg
      if (s === -1 && b === 0) {
        addBox(xFace, s * (halfW - 0.85), plinthTop, fl1Top - 0.34, bz0 + 0.25, bz1 - 0.30, C.groundPier);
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
      // Double entrance door transom header in canopy bays
      if ((s === -1 && b >= 4 && b <= 6) || (s === 1 && b >= 2 && b <= 4)) {
        const mid = (bz0 + bz1) / 2;
        addBox(xFace, s * (colWallX + 0.13), plinthTop + 2.35, plinthTop + 2.48, mid - 1.25, mid + 1.25, C.rail);
      }
    }
  }

  // =========================================================================
  // 3. PROJECTING 1-STORY ENTRANCE CANOPIES + LOW CLIPPED CAMPUS HEDGES
  // =========================================================================
  // WSW hero entrance canopy (mh_2012.jpg bottom right: bays 4.2..6.9, pale fascia, terracotta-orange columns)
  {
    const cz0 = wingZ0 + 4.20 * bayW;
    const cz1 = wingZ1 - 0.35;
    const cxIn = -colWallX;
    const cxOut = -16.10;
    addBox(cxOut, cxIn, 3.58, 3.96, cz0, cz1, C.canopyRoof);
    addBox(cxOut + 0.12, cxIn, 3.46, 3.59, cz0 + 0.12, cz1 - 0.12, C.canopySoffit);
    addBox(cxOut - 0.05, cxOut + 0.06, 3.90, 3.99, cz0 - 0.05, cz1 + 0.05, C.mullion);
    const nCols = 5;
    for (let i = 0; i < nCols; i++) {
      const zc = cz0 + 0.8 + (i / (nCols - 1)) * (cz1 - cz0 - 1.6);
      addCyl(cxOut + 0.42, zc, 0.17, plinthTop, 3.58, 8, C.canopyCol);
      addBox(cxOut + 0.22, cxOut + 0.62, plinthTop, plinthTop + 0.16, zc - 0.20, zc + 0.20, C.rail);
    }
    // Clipped boxwood hedges flanking the WSW lawn edge (visible in mh_2012.jpg!)
    addBox(-15.55, -14.55, plinthTop, 1.05, wingZ0 + 2.3 * bayW, cz0 - 0.45, C.hedge);
    addBox(-15.55, -14.55, plinthTop, 0.95, wingZ0 + 0.5 * bayW, wingZ0 + 1.9 * bayW, C.hedge);
  }

  // ENE (7th Street Plaza) symmetrical entrance canopy (bays 2.2..4.8)
  {
    const cz0 = wingZ0 + 2.2 * bayW;
    const cz1 = wingZ0 + 4.8 * bayW;
    const cxIn = colWallX;
    const cxOut = 15.36;
    addBox(cxIn, cxOut, 3.58, 3.96, cz0, cz1, C.canopyRoof);
    addBox(cxIn, cxOut - 0.12, 3.46, 3.59, cz0 + 0.12, cz1 - 0.12, C.canopySoffit);
    addBox(cxOut - 0.06, cxOut + 0.05, 3.90, 3.99, cz0 - 0.05, cz1 + 0.05, C.mullion);
    const nCols = 4;
    for (let i = 0; i < nCols; i++) {
      const zc = cz0 + 0.9 + (i / (nCols - 1)) * (cz1 - cz0 - 1.8);
      addCyl(cxOut - 0.40, zc, 0.17, plinthTop, 3.58, 8, C.canopyCol);
    }
  }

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

      // Ground-floor square structural pier (warm concrete)
      addBox(s * (halfW - 0.72), s * (halfW - 0.02), plinthTop, fl1Top, zpA, zpB, C.groundPier);
      // Upper 4-story terracotta-tan painted pilaster extending cleanly to top parapet fascia
      addBox(s * (glassX - 0.05), s * (halfW + 0.08), fl1Top, parapetY - 0.06, zpA, zpB, C.pilaster);
    }

    // Upper concrete fascia / parapet band running continuously above Floor 5 sun-hoods
    addBox(s * (halfW - 0.45), s * (halfW + 0.04), upperTop, parapetY, wingZ0, wingZ1, C.concrete);
    // Crisp parapet coping lip
    addBox(s * (halfW - 0.50), s * (halfW + 0.10), parapetY, parapetY + 0.14, wingZ0, wingZ1, C.concreteCoping);

    // 7 structural bays × 4 upper floors (Levels 2, 3, 4, 5)
    for (let b = 0; b < bays; b++) {
      const bz0 = wingZ0 + b * bayW + (b === 0 ? 0.42 : pilW / 2);
      const bz1 = wingZ0 + (b + 1) * bayW - (b === bays - 1 ? 0.42 : pilW / 2);
      const clearW = bz1 - bz0;

      // 5 full-height vertical silver-aluminum window mullions (dividing each bay into 6 panes)
      for (let m = 1; m <= 5; m++) {
        const mz = bz0 + (m / 6) * clearW;
        addBox(s * glassX, s * (glassX + 0.10), fl1Top, upperTop, mz - 0.035, mz + 0.035, C.mullion);
      }

      for (let f = 0; f < 4; f++) {
        const fy0 = fl1Top + f * flH;
        const spandrelTop = fy0 + 1.32;
        const winTop = fy0 + flH - 0.06;

        // Opaque cool slate-grey spandrel panel (glow = 0 so night bands stay crisp!)
        addBox(s * (glassX - 0.04), s * (glassX + 0.04), fy0 + 0.04, spandrelTop, bz0, bz1, C.spandrel);
        // Horizontal aluminum sill bar
        addBox(s * glassX, s * (glassX + 0.12), spandrelTop, spandrelTop + 0.09, bz0, bz1, C.mullion);
        // Dark vision glass band (glow = 1 at night!)
        addBox(s * (glassX - 0.06), s * (glassX + 0.02), spandrelTop + 0.09, winTop, bz0, bz1, C.glass, 1);
        // Subtle horizontal aluminum transom rail across upper glass
        addBox(s * glassX, s * (glassX + 0.09), fy0 + 2.52, fy0 + 2.59, bz0, bz1, C.mullion);

        // Cantilevered sage-celadon brise-soleil sun-hood / eyebrow at top of each floor (mh_2012.jpg)
        const hyTop = fy0 + flH;
        const hz0 = bz0 + 0.06;
        const hz1 = bz1 - 0.06;
        // Horizontal overhanging top louver deck
        addBox(s * (glassX + 0.06), s * hoodOut, hyTop - 0.11, hyTop, hz0, hz1, C.hoodTop);
        // Dark shaded soffit underside of hood
        addBox(s * (glassX + 0.12), s * (hoodOut - 0.08), hyTop - 0.17, hyTop - 0.11, hz0 + 0.04, hz1 - 0.04, C.hoodSoffit);
        // Slim sage-celadon louvered front valance skirt (0.40 m drop matches mh_2012.jpg)
        addBox(s * (hoodOut - 0.09), s * (hoodOut + 0.02), hyTop - 0.41, hyTop - 0.01, hz0, hz1, C.hoodFace);
        // Crisp light aluminum front top drip-edge trim
        addBox(s * (hoodOut - 0.02), s * (hoodOut + 0.05), hyTop - 0.07, hyTop + 0.02, hz0, hz1, C.hoodEdge);
        // Recessed horizontal louver shadow stripe along front valance
        addBox(s * (hoodOut + 0.01), s * (hoodOut + 0.05), hyTop - 0.27, hyTop - 0.18, hz0 + 0.06, hz1 - 0.06, C.hoodRib);
        // Pair of slim side outrigger support brackets connecting hood back to pilasters
        addBox(s * (glassX + 0.06), s * (hoodOut - 0.06), hyTop - 0.34, hyTop - 0.10, hz0, hz0 + 0.08, C.hoodSoffit);
        addBox(s * (glassX + 0.06), s * (hoodOut - 0.06), hyTop - 0.34, hyTop - 0.10, hz1 - 0.08, hz1, C.hoodSoffit);
      }
    }
  }

  // =========================================================================
  // 5. END SHEAR WALLS, DEEP RECESSED OPEN STAIRWELLS & BREEZE-BLOCK SCREENS
  // =========================================================================
  // Helper: Mid-century decorative breeze-block screen enclosure (ground floor of end stair piers)
  function addBreezeScreen(xA, xB, zA, zB, faceDirZ, wrapSideX = 0) {
    const yA = plinthTop;
    const yB = 3.62;
    const zOuter = faceDirZ < 0 ? Math.min(zA, zB) : Math.max(zA, zB);
    const zInner = faceDirZ < 0 ? zOuter + 0.26 : zOuter - 0.26;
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
    const cols = Math.max(5, Math.round(spanX / 0.56));
    const rows = 5;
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
      for (let r = 1; r < rows; r++) {
        const ry = yA + (r / rows) * (yB - yA);
        addBox(sx - 0.09, sx + 0.09, ry - 0.05, ry + 0.05, zW0, zW1, C.breezeBlock);
      }
    } else {
      addBox(Math.min(xA, xB) - 0.04, Math.min(xA, xB) + 0.04, yA, yB, zInner, zOuter, C.breezeFrame);
      addBox(Math.max(xA, xB) - 0.04, Math.max(xA, xB) + 0.04, yA, yB, zInner, zOuter, C.breezeFrame);
    }
  }

  // Helper: Deeply recessed open exterior stairwell slot showing exposed concrete floor slabs & shaded walls
  function addOpenStairwell(xA, xB, zBack, zFront, endSign) {
    // Deep recessed dark stairwell backing wall (offset proud of zBack core face to prevent z-fighting)
    const zFace = endSign < 0 ? zBack - 0.14 : zBack + 0.14;
    const zWallA = endSign < 0 ? zFace : zBack + 0.02;
    const zWallB = endSign < 0 ? zBack - 0.02 : zFace;
    addBox(xA + 0.02, xB - 0.02, plinthTop, endWallTop - 0.45, zWallA, zWallB, C.stairVoid);

    // Ambient-occluded shaded inner cheek linings along both sides of the deep vertical slot (offset proud of xA/xB)
    const zSlotA = Math.min(zFace, zFront);
    const zSlotB = Math.max(zFace, zFront);
    addBox(xA + 0.02, xA + 0.11, plinthTop, endWallTop - 0.45, zSlotA, zSlotB, C.stairWall);
    addBox(xB - 0.11, xB - 0.02, plinthTop, endWallTop - 0.45, zSlotA, zSlotB, C.stairWall);

    // Recessed stairwell landing windows on deep back wall (warm subtle night glow!)
    for (let f = 1; f <= 4; f++) {
      const ly = fl1Top + (f - 1) * flH + 0.85;
      const zwA = endSign < 0 ? zFace - 0.07 : zFace + 0.02;
      const zwB = endSign < 0 ? zFace - 0.02 : zFace + 0.07;
      addBox(xA + 0.50, xB - 0.50, ly, ly + 1.55, zwA, zwB, C.glassDim, 0.55);
    }

    // Exposed horizontal concrete stairwell landing slabs at Levels 2, 3, 4, 5
    const zSlabOuter = endSign < 0 ? zFront + 0.24 : zFront - 0.24;
    for (let f = 0; f < 4; f++) {
      const sy = fl1Top + f * flH;
      addBox(xA + 0.12, xB - 0.12, sy - 0.22, sy + 0.08, zFace, zSlabOuter, C.stairSlab);
      // Dark underside shadow soffit under each exposed landing
      addBox(xA + 0.13, xB - 0.13, sy - 0.28, sy - 0.22, zFace, zSlabOuter, C.stairVoid);
      // Dark metal safety handrails along open slot edge
      const zrA = endSign < 0 ? zSlabOuter : zSlabOuter - 0.07;
      const zrB = endSign < 0 ? zSlabOuter + 0.07 : zSlabOuter;
      addBox(xA + 0.14, xB - 0.14, sy + 0.96, sy + 1.04, zrA, zrB, C.rail);
      addBox(xA + 0.14, xB - 0.14, sy + 0.48, sy + 0.54, zrA, zrB, C.rail);
    }

    // Top concrete roof overhang bridging the stairwell slot
    addBox(xA + 0.02, xB - 0.02, endWallTop - 0.55, endWallTop, zFace, zFront, C.concrete);
    addBox(xA + 0.02, xB - 0.02, endWallTop - 0.62, endWallTop - 0.55, zFace, zFront, C.stairWall);

    // Open recessed ground-floor stairwell alcove with framed glazed entry door
    const zgA = endSign < 0 ? zFace - 0.10 : zFace + 0.02;
    const zgB = endSign < 0 ? zFace - 0.02 : zFace + 0.10;
    addBox(xA + 0.35, xB - 0.35, plinthTop + 0.08, 2.75, zgA, zgB, C.glass, 0.75);
    addBox(xA + 0.30, xB - 0.30, 2.72, 2.86, zgA, zgB, C.mullion);
    // Slim open stairwell portal lintel at ground ceiling
    const zpA = endSign < 0 ? zFront + 0.10 : zFront - 0.22;
    const zpB = endSign < 0 ? zFront + 0.22 : zFront - 0.10;
    addBox(xA + 0.02, xB - 0.02, 3.55, 3.72, zpA, zpB, C.breezeFrame);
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
      const sy = fl1Top + f * flH;
      if (sy < yB - 0.3) addBox(xA + 0.1, xB - 0.1, sy - 0.035, sy + 0.035, z0s, z1s, C.concreteShade);
    }
  }

  // --- NNW END FACADE (Hero side in mh_2012.jpg & mh_2006.jpg, z < -25.35) ---
  // 1) NW narrow concrete stair pier (x: -14.20 to -9.90, z: -27.05 to -25.35)
  addBox(-halfW, slotX0, plinthTop, endWallTop, nnwEndZ, wingZ0, C.concrete);
  addBox(-halfW - 0.05, slotX0 + 0.05, endWallTop, endWallTop + 0.14, nnwEndZ - 0.05, wingZ0 + 0.05, C.concreteCoping);
  addConcreteScore(-halfW, slotX0, 3.8, endWallTop, nnwEndZ, -1, 3);
  // Decorative ground-floor breeze-block enclosure wrapping NW corner (mh_2006.jpg & mh_2012.jpg)
  addBreezeScreen(-halfW - 0.08, slotX0 + 0.06, nnwEndZ - 0.14, nnwEndZ + 0.25, -1, -1);
  // Raised metal building nameplate bar ("MAC QUARRIE HALL" silhouette at y ~ 4.05 m)
  addBox(-13.25, -10.55, 3.98, 4.22, nnwEndZ - 0.08, nnwEndZ, C.rail);

  // 2) NW deeply recessed open exterior stairwell slot (x: -9.90 to -7.24, recessed 2.9 m to z = -24.15!)
  addOpenStairwell(slotX0, slotX1, -24.15, nnwEndZ, -1);

  // 3) NNW tall projecting central elevator/mechanical core (clean monolithic scored concrete, matching mh_2012.jpg!)
  addBox(slotX1, 3.02, plinthTop, coreTopY, nnwCoreZ, wingZ0, C.concrete);
  addBox(slotX1 - 0.06, 3.08, coreTopY, coreTopY + 0.18, nnwCoreZ - 0.06, wingZ0 + 0.06, C.concreteCoping);
  addConcreteScore(slotX1, 3.02, plinthTop + 0.5, coreTopY - 0.3, nnwCoreZ, -1, 5);

  // 4) NE solid concrete end shear wall (x: +3.02 to +14.20, z: -26.95 to -25.35)
  addBox(3.02, halfW, plinthTop, endWallTop, -26.95, wingZ0, C.concrete);
  addBox(3.00, halfW + 0.05, endWallTop, endWallTop + 0.14, -27.00, wingZ0 + 0.05, C.concreteCoping);
  addConcreteScore(3.02, halfW, plinthTop + 0.5, endWallTop - 0.2, -26.95, -1, 5);
  addBreezeScreen(9.85, halfW + 0.08, -27.08, -26.70, -1);

  // --- SSE END FACADE (Facing Duncan Hall, matching OSM v0..v8 & mh_calisphere.jpg, z > +25.45) ---
  // 1) SW narrow concrete stair pier (x: -14.20 to -9.90, z: +25.45 to +27.00)
  addBox(-halfW, slotX0, plinthTop, endWallTop, wingZ1, sseEndZ, C.concrete);
  addBox(-halfW - 0.05, slotX0 + 0.05, endWallTop, endWallTop + 0.14, wingZ1 - 0.05, sseEndZ + 0.05, C.concreteCoping);
  addConcreteScore(-halfW, slotX0, 3.8, endWallTop, sseEndZ, 1, 3);
  addBreezeScreen(-halfW - 0.08, slotX0 + 0.06, sseEndZ - 0.25, sseEndZ + 0.14, 1, -1);

  // 2) SW deeply recessed open exterior stairwell slot (exact OSM notch v4..v5: recessed 2.75 m to z = +24.25!)
  addOpenStairwell(slotX0, slotX1, 24.25, sseEndZ, 1);

  // 3) SSE central core block (x: -7.24 to +2.70, z: +25.45 to +27.04, rises to pentTopY + 0.45)
  const sseCoreTop = pentTopY + 0.45;
  addBox(slotX1, 2.70, plinthTop, sseCoreTop, wingZ1, sseEndZ + 0.04, C.concrete);
  addBox(slotX1 - 0.06, 2.76, sseCoreTop, sseCoreTop + 0.16, wingZ1 - 0.05, sseEndZ + 0.10, C.concreteCoping);
  addConcreteScore(slotX1, 2.70, plinthTop + 0.5, sseCoreTop - 0.3, sseEndZ + 0.04, 1, 5);

  // 4) SE solid concrete end shear wall (x: +2.70 to +14.20, z: +25.45 to +27.02)
  addBox(2.70, halfW, plinthTop, endWallTop, wingZ1, sseEndZ, C.concrete);
  addBox(2.68, halfW + 0.05, endWallTop, endWallTop + 0.14, wingZ1 - 0.05, sseEndZ + 0.05, C.concreteCoping);
  addConcreteScore(2.70, halfW, plinthTop + 0.5, endWallTop - 0.2, sseEndZ, 1, 5);
  addBreezeScreen(9.85, halfW + 0.08, sseEndZ - 0.25, sseEndZ + 0.14, 1);

  // =========================================================================
  // 6. ROOFTOP MECHANICAL PENTHOUSE SPINE & HVAC UNITS (seen in mh_2012.jpg)
  // =========================================================================
  // Tall NNW headhouse extension back onto roof
  addBox(slotX1, 3.02, roofDeckY - 0.1, coreTopY, wingZ0, -16.5, C.concrete);
  addBox(slotX1 - 0.06, 3.08, coreTopY, coreTopY + 0.16, wingZ0, -16.44, C.concreteCoping);
  // Central setback longitudinal rooftop mechanical penthouse
  addBox(-6.40, 4.80, roofDeckY - 0.1, pentTopY, -16.5, wingZ1, C.concrete);
  addBox(-6.48, 4.88, pentTopY, pentTopY + 0.14, -16.5, wingZ1, C.concreteCoping);
  // Dark mechanical intake louver bands along both sides of the rooftop penthouse
  for (let i = 0; i < 4; i++) {
    const lz0 = -13.5 + i * 9.2;
    const lz1 = lz0 + 6.4;
    addBox(-6.48, -6.36, roofDeckY + 0.75, pentTopY - 0.55, lz0, lz1, C.louverDark);
    addBox(4.76, 4.88, roofDeckY + 0.75, pentTopY - 0.55, lz0, lz1, C.louverDark);
  }
  // Low rooftop HVAC chiller / exhaust boxes tucked beside penthouse
  addBox(6.8, 10.6, roofDeckY, roofDeckY + 1.15, -10.0, -4.5, C.mechUnit);
  addBox(6.8, 10.6, roofDeckY, roofDeckY + 1.15, 5.5, 11.0, C.mechUnit);
  addBox(-10.8, -7.8, roofDeckY, roofDeckY + 0.95, 2.0, 8.5, C.mechUnit);

  // Merge all non-indexed parts into ONE geometry & ONE draw call
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = rotY;
  return mesh;
}
