// landmarks/student_wellness.js: Student Wellness Center (SWC, OSM w411545037, opened 2015).
//
// Modeled directly from real ground-level photos of SJSU's Student Wellness Center along 7th St Paseo &
// Paseo de San Carlos (plus inferred West/North rear elevations matching the building's architectural system):
// - Mapped onto the exact 18-vertex OSM footprint in its native campus-grid (u=ENE, v=SSE) frame,
//   sunk -0.80 m below building.base and merged into ONE vertex-colored mesh (1 draw call, <= 18k triangles).
// - East 7th St Paseo elevation (north to south):
//     1. North Cream Slit-Window Wing: smooth warm off-white concrete upper facade with 5 rhythmic vertical
//        recessed slit window columns (angled slate-grey reveals) over a recessed dark ground-floor storefront
//        tucked beneath a continuous crimson-red horizontal canopy.
//     2. Tall Crimson-Red Framed 3-Story Glass Atrium Entrance Tower: rises ~1.75 m above the main roof
//        with bold crimson portal pier & overhanging crown box, full-height 3-story curtain-wall glass with
//        crisp silver mullions, and a deep projecting crimson entrance canopy over double glass entry doors.
//     3. Mid-East Horizontally Striped Stair Tower: cool silver-grey metal panel cladding articulated with
//        two dark charcoal-slate horizontal bands and modular seam grooves, projecting 3.55 m proud.
//     4. South-Central Recessed Glass Wing: 2nd & 3rd floor continuous curtain wall framed by crimson
//        spandrel bands and a cream upper parapet over a recessed glazed ground arcade on light-grey columns.
//     5. Iconic SE Cantilevered Red-and-Glass Corner Pavilion: deeply recessed 1st-floor glazed arcade with
//        square light-grey columns and white double entry doors; projecting 2nd-floor all-glass corner box
//        wrapped top/bottom/ends in bold crimson metal fascia; recessed 3rd-floor open terrace with glass
//        balustrade guardrail beneath a dramatic cantilevered crimson roof canopy and cream upper parapet.
// - South / SW Corner: tall horizontally striped silver-grey & dark-slate stair/core tower rising above
//   the main roof directly west of the cantilevered red wing, wrapping onto the West facade.
// - West & North rear facades (inferred): consistent warm cream concrete, NW striped corner tower, dark
//   ribbon & slit windows, crimson accent belt courses, flat TPO roof with parapets & screened HVAC units,
//   plus tight low concrete seat-wall planters with trimmed shrubs along the East & South plinth edges.

export default function studentWellness({ THREE, building, paint, mergeGeometries, material }) {
  const y0 = building.base;
  const outerW = building.rings[0]; // array of [x, z] world metres

  // Derive exact campus-grid V axis (NNW -> SSE along 7th St Paseo, ~58.975 deg) from the building's long walls.
  let sx = 0, sz = 0;
  for (let i = 0; i < outerW.length; i++) {
    const a = outerW[i], b = outerW[(i + 1) % outerW.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 8) continue;
    let ang = ((Math.atan2(dz, dx) * 180 / Math.PI) % 180 + 180) % 180;
    if (ang > 120) ang -= 90;
    if (ang > 40 && ang < 80) {
      const r = ang * Math.PI / 180;
      sx += L * Math.cos(r);
      sz += L * Math.sin(r);
    }
  }
  const vRad = (sx || sz) ? Math.atan2(sz, sx) : 58.975 * Math.PI / 180;
  // Local basis in XZ:
  //   eV = (cos vRad, sin vRad)    = SSE (+v along 7th St Paseo toward Paseo de San Carlos)
  //   eU = (sin vRad, -cos vRad)   = ENE (+u facing 7th St Paseo)
  // With mesh.rotation.y = rotY:
  //   world_x = ox + u * cos(rotY) + v * sin(rotY)
  //   world_z = oz - u * sin(rotY) + v * cos(rotY)
  // Setting rotY = atan2(eVx, eVz) = PI/2 - vRad satisfies cos(rotY) = sin(vRad) = eUx, -sin(rotY) = -cos(vRad) = eUz.
  const rotY = Math.PI / 2 - vRad;
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);

  // Project vertices into raw (u, v) and center origin at exact (u, v) bounding-box midpoint.
  const rawUV = outerW.map(([wx, wz]) => [wx * cosR - wz * sinR, wx * sinR + wz * cosR]);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const [u, v] of rawUV) {
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const uMid = (minU + maxU) / 2;
  const vMid = (minV + maxV) / 2;
  const ox = uMid * cosR + vMid * sinR;
  const oz = -uMid * sinR + vMid * cosR;
  const ringUV = rawUV.map(([u, v]) => [u - uMid, v - vMid]);

  // Architectural palette calibrated from real SWC daylight photographs and harmonized with look.js
  const C = {
    crimson: '#b63832',      // bold signature SWC crimson-red metal panels & canopy fascias
    crimsonDark: '#8c2723',  // deep crimson underside soffits & shaded fascia returns
    crimsonTrim: '#c74841',  // sunlit upper crimson coping edge
    cream: '#ece6d8',        // smooth warm off-white/cream concrete upper facade
    creamShade: '#dcd5c5',   // subtle darker cream for parapet coping & shadow returns
    silver: '#c6ccd2',       // cool silver-grey metal panels on striped stair/core towers
    silverDark: '#aeb6be',   // crisp architectural metal panel seam grooves & tower coping
    slateBand: '#525d68',    // dark charcoal-slate horizontal stripe bands on silver towers
    colGrey: '#bfc4c9',      // light-grey square structural columns in recessed ground arcade
    glass: '#3c6278',        // architectural blue-teal curtain-wall vision glass
    glassDark: '#273e4d',    // recessed ground-floor storefront glass & dark spandrel backing
    glassRail: '#7ba4bd',    // light sky-tinted glass balustrade panels on 3rd-floor terrace
    mullion: '#cfd6dc',      // crisp silver-aluminum mullions, transoms & guardrail top rail
    mullionDark: '#4a535c',  // dark charcoal window reveals & recessed door jambs
    doorWhite: '#e8e6e0',    // crisp white ground-level double entry doors
    signWhite: '#f2efe9',    // subtle white lettering bar on the crimson entrance canopy
    roof: '#b9b8b2',         // flat light TPO roof membrane
    mech: '#aeb4ba',         // screened rooftop HVAC mechanical enclosures
    mechDark: '#6d757d',     // rooftop mechanical louver strips & exhaust vents
    concrete: '#cdc7bc',     // plinth base, arcade floor, 3rd-floor terrace deck & planter curbs
    shrub: '#3f5e35',        // trimmed dark-green landscape hedges in low plinth planters
    shrubLight: '#4f7041',   // sunlit upper hedge trim
  };

  const parts = [];
  const push = (geo, col, glow = 0) => parts.push(paint(geo, col, glow));

  // Axis-aligned box in local (u, y, v) coordinates
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const w = u1 - u0, h = yB - yA, d = v1 - v0;
    if (w <= 0.004 || h <= 0.004 || d <= 0.004) return;
    push(new THREE.BoxGeometry(w, h, d).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  };

  // Vertical prism extruded from a 2D (u, v) polygon from yA to yB
  function prismUV(pts, yA, yB, col, glow = 0) {
    const shape = new THREE.Shape();
    pts.forEach(([u, v], i) => { if (i === 0) shape.moveTo(u, -v); else shape.lineTo(u, -v); });
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yA, 0);
    push(g, col, glow);
  }

  // Reusable curtain-wall glazing panel on an East/West face (fixed u, spanning v0..v1, yA..yB)
  // dir = +1 for East-facing (+u), -1 for West-facing (-u)
  function curtainWallU(uFace, dir, yA, yB, v0, v1, opts = {}) {
    const {
      bay = 1.55,
      glassCol = C.glass,
      glow = 0.80,
      mullionCol = C.mullion,
      transoms = [],
      backingDepth = 0.28,
      doubleDoor = null, // [vDoor0, vDoor1, yDoorTop]
    } = opts;
    const tG = 0.06;
    const uG0 = dir > 0 ? uFace - tG : uFace;
    const uG1 = dir > 0 ? uFace : uFace + tG;
    // Solid opaque backing just behind glass so interior never shows empty
    const uB0 = dir > 0 ? uFace - backingDepth : uFace + tG;
    const uB1 = dir > 0 ? uFace - tG : uFace + backingDepth;
    box(uB0, uB1, yA, yB, v0 + 0.04, v1 - 0.04, C.glassDark, 0);
    // Glass sheet
    box(uG0, uG1, yA, yB, v0, v1, glassCol, glow);

    const uM0 = dir > 0 ? uFace - 0.02 : uFace - 0.07;
    const uM1 = dir > 0 ? uFace + 0.07 : uFace + 0.02;
    // Top & bottom frames
    box(uM0, uM1, yA, yA + 0.09, v0, v1, mullionCol);
    box(uM0, uM1, yB - 0.09, yB, v0, v1, mullionCol);
    // Horizontal transoms
    for (const ty of transoms) {
      if (ty > yA + 0.15 && ty < yB - 0.15) {
        box(uM0, uM1, ty - 0.045, ty + 0.045, v0, v1, mullionCol);
      }
    }
    // Vertical mullions
    const span = v1 - v0;
    const nBays = Math.max(1, Math.round(span / bay));
    for (let i = 0; i <= nBays; i++) {
      const v = v0 + (span * i) / nBays;
      box(uM0, uM1, yA, yB, v - 0.04, v + 0.04, mullionCol);
    }
    // Optional white-framed double entry doors
    if (doubleDoor) {
      const [dv0, dv1, dyT] = doubleDoor;
      const dMid = (dv0 + dv1) / 2;
      const uD0 = dir > 0 ? uFace : uFace - 0.09;
      const uD1 = dir > 0 ? uFace + 0.09 : uFace;
      box(uD0, uD1, yA, dyT, dv0 - 0.06, dv0 + 0.08, C.doorWhite);
      box(uD0, uD1, yA, dyT, dv1 - 0.08, dv1 + 0.06, C.doorWhite);
      box(uD0, uD1, yA, dyT, dMid - 0.05, dMid + 0.05, C.doorWhite);
      box(uD0, uD1, dyT - 0.10, dyT + 0.04, dv0 - 0.06, dv1 + 0.06, C.doorWhite);
      box(uD0, uD1, yA + 0.04, yA + 0.24, dv0, dv1, C.doorWhite);
      box(uD0, uD1, yA + 0.96, yA + 1.06, dv0 + 0.08, dv1 - 0.08, C.doorWhite);
    }
  }

  // Reusable curtain-wall glazing panel on a South/North face (fixed v, spanning u0..u1, yA..yB)
  // dir = +1 for South-facing (+v), -1 for North-facing (-v)
  function curtainWallV(vFace, dir, yA, yB, u0, u1, opts = {}) {
    const {
      bay = 1.55,
      glassCol = C.glass,
      glow = 0.80,
      mullionCol = C.mullion,
      transoms = [],
      backingDepth = 0.28,
      doubleDoor = null, // [uDoor0, uDoor1, yDoorTop]
    } = opts;
    const tG = 0.06;
    const vG0 = dir > 0 ? vFace - tG : vFace;
    const vG1 = dir > 0 ? vFace : vFace + tG;
    const vB0 = dir > 0 ? vFace - backingDepth : vFace + tG;
    const vB1 = dir > 0 ? vFace - tG : vFace + backingDepth;
    box(u0 + 0.04, u1 - 0.04, yA, yB, vB0, vB1, C.glassDark, 0);
    box(u0, u1, yA, yB, vG0, vG1, glassCol, glow);

    const vM0 = dir > 0 ? vFace - 0.02 : vFace - 0.07;
    const vM1 = dir > 0 ? vFace + 0.07 : vFace + 0.02;
    box(u0, u1, yA, yA + 0.09, vM0, vM1, mullionCol);
    box(u0, u1, yB - 0.09, yB, vM0, vM1, mullionCol);
    for (const ty of transoms) {
      if (ty > yA + 0.15 && ty < yB - 0.15) {
        box(u0, u1, ty - 0.045, ty + 0.045, vM0, vM1, mullionCol);
      }
    }
    const span = u1 - u0;
    const nBays = Math.max(1, Math.round(span / bay));
    for (let i = 0; i <= nBays; i++) {
      const u = u0 + (span * i) / nBays;
      box(u - 0.04, u + 0.04, yA, yB, vM0, vM1, mullionCol);
    }
    if (doubleDoor) {
      const [du0, du1, dyT] = doubleDoor;
      const dMid = (du0 + du1) / 2;
      const vD0 = dir > 0 ? vFace : vFace - 0.09;
      const vD1 = dir > 0 ? vFace + 0.09 : vFace;
      box(du0 - 0.06, du0 + 0.08, yA, dyT, vD0, vD1, C.doorWhite);
      box(du1 - 0.08, du1 + 0.06, yA, dyT, vD0, vD1, C.doorWhite);
      box(dMid - 0.05, dMid + 0.05, yA, dyT, vD0, vD1, C.doorWhite);
      box(du0 - 0.06, du1 + 0.06, dyT - 0.10, dyT + 0.04, vD0, vD1, C.doorWhite);
      box(du0, du1, yA + 0.04, yA + 0.24, vD0, vD1, C.doorWhite);
      box(du0 + 0.08, du1 - 0.08, yA + 0.96, yA + 1.06, vD0, vD1, C.doorWhite);
    }
  }

  // Horizontally striped silver-grey & dark-slate metal panel tower helper.
  // Faces specified by flags { e, w, s, n } receive proud slate bands & panel seam grooves (4-6 cm proud).
  function stripedTower(u0, u1, yA, yB, v0, v1, faces = { e: true, w: false, s: true, n: false }, opts = {}) {
    const {
      band1 = [3.50, 5.35],
      band2 = [9.85, 11.80],
      seamStep = 1.85,
      vSeamsE = [],
      vSeamsW = [],
      uSeamsS = [],
      uSeamsN = [],
    } = opts;
    // Main silver-grey shaft
    box(u0, u1, yA, yB, v0, v1, C.silver);
    // Coping cap at top
    box(u0 - 0.08, u1 + 0.08, yB, yB + 0.16, v0 - 0.08, v1 + 0.08, C.silverDark);

    const pBand = 0.055; // proud offset for dark-slate horizontal bands
    const pSeam = 0.04;  // proud offset for crisp horizontal & vertical panel seams
    const bands = [band1, band2];

    for (const [by0, by1] of bands) {
      if (by1 <= yA || by0 >= yB) continue;
      const a = Math.max(yA + 0.1, by0), b = Math.min(yB - 0.1, by1);
      if (faces.e) box(u1 - 0.01, u1 + pBand, a, b, v0 - (faces.n ? pBand : 0), v1 + (faces.s ? pBand : 0), C.slateBand);
      if (faces.w) box(u0 - pBand, u0 + 0.01, a, b, v0 - (faces.n ? pBand : 0), v1 + (faces.s ? pBand : 0), C.slateBand);
      if (faces.s) box(u0 - (faces.w ? pBand : 0), u1 + (faces.e ? pBand : 0), a, b, v1 - 0.01, v1 + pBand, C.slateBand);
      if (faces.n) box(u0 - (faces.w ? pBand : 0), u1 + (faces.e ? pBand : 0), a, b, v0 - pBand, v0 + 0.01, C.slateBand);
    }

    // Modular horizontal panel seam ribs
    for (let y = yA + seamStep; y < yB - 0.4; y += seamStep) {
      const inBand = bands.some(([a, b]) => y > a - 0.12 && y < b + 0.12);
      if (inBand) continue;
      if (faces.e) box(u1 - 0.01, u1 + pSeam, y - 0.035, y + 0.035, v0, v1, C.silverDark);
      if (faces.w) box(u0 - pSeam, u0 + 0.01, y - 0.035, y + 0.035, v0, v1, C.silverDark);
      if (faces.s) box(u0, u1, y - 0.035, y + 0.035, v1 - 0.01, v1 + pSeam, C.silverDark);
      if (faces.n) box(u0, u1, y - 0.035, y + 0.035, v0 - pSeam, v0 + 0.01, C.silverDark);
    }

    // Subtle vertical panel seam grooves
    if (faces.e) for (const sv of vSeamsE) box(u1 - 0.01, u1 + pSeam + 0.02, yA + 0.1, yB - 0.05, sv - 0.035, sv + 0.035, C.silverDark);
    if (faces.w) for (const sv of vSeamsW) box(u0 - pSeam - 0.02, u0 + 0.01, yA + 0.1, yB - 0.05, sv - 0.035, sv + 0.035, C.silverDark);
    if (faces.s) for (const su of uSeamsS) box(su - 0.035, su + 0.035, yA + 0.1, yB - 0.05, v1 - 0.01, v1 + pSeam + 0.02, C.silverDark);
    if (faces.n) for (const su of uSeamsN) box(su - 0.035, su + 0.035, yA + 0.1, yB - 0.05, v0 - pSeam - 0.02, v0 + 0.01, C.silverDark);
  }

  // Vertical recessed slit window on East (+u) or North (-v) cream facade (Photo 1 right half)
  function slitWindowE(uWall, vCenter, width, yA, yB) {
    const hw = width / 2;
    // Recessed dark-slate surround frame & angled reveal fin (proud by 0.14 m on north jamb, matching Photo 1)
    box(uWall - 0.02, uWall + 0.10, yA - 0.06, yA + 0.06, vCenter - hw - 0.06, vCenter + hw + 0.06, C.mullion);
    box(uWall - 0.02, uWall + 0.10, yB - 0.06, yB + 0.06, vCenter - hw - 0.06, vCenter + hw + 0.06, C.mullionDark);
    // Proud architectural metal reveal fins on both jambs (asymmetric deep reveal on north side like Photo 1)
    box(uWall - 0.02, uWall + 0.18, yA - 0.06, yB + 0.06, vCenter - hw - 0.14, vCenter - hw, C.slateBand);
    box(uWall - 0.02, uWall + 0.10, yA - 0.06, yB + 0.06, vCenter + hw, vCenter + hw + 0.08, C.mullionDark);
    // Vision glass proud 4 cm of wall plane
    box(uWall - 0.01, uWall + 0.05, yA + 0.04, yB - 0.04, vCenter - hw, vCenter + hw, C.glass, 0.74);
    // Horizontal mid-transom bar
    const yMid = yA + (yB - yA) * 0.34;
    box(uWall + 0.03, uWall + 0.09, yMid - 0.035, yMid + 0.035, vCenter - hw, vCenter + hw, C.mullion);
  }

  function slitWindowN(vWall, uCenter, width, yA, yB) {
    const hw = width / 2;
    box(uCenter - hw - 0.06, uCenter + hw + 0.06, yA - 0.06, yA + 0.06, vWall - 0.10, vWall + 0.02, C.mullion);
    box(uCenter - hw - 0.06, uCenter + hw + 0.06, yB - 0.06, yB + 0.06, vWall - 0.10, vWall + 0.02, C.mullionDark);
    box(uCenter - hw - 0.14, uCenter - hw, yA - 0.06, yB + 0.06, vWall - 0.18, vWall + 0.02, C.slateBand);
    box(uCenter + hw, uCenter + hw + 0.08, yA - 0.06, yB + 0.06, vWall - 0.10, vWall + 0.02, C.mullionDark);
    box(uCenter - hw, uCenter + hw, yA + 0.04, yB - 0.04, vWall - 0.05, vWall + 0.01, C.glass, 0.68);
    const yMid = yA + (yB - yA) * 0.34;
    box(uCenter - hw, uCenter + hw, yMid - 0.035, yMid + 0.035, vWall - 0.09, vWall - 0.03, C.mullion);
  }

  // ============================================================================
  // 1. EXACT 18-VERTEX FOUNDATION PLINTH (sunk -0.80 m below building.base)
  // ============================================================================
  prismUV(ringUV, -0.80, 0.08, C.concrete);

  // ============================================================================
  // 2. MAIN STRUCTURAL CORE & ROOF DECKS (y = 0.08 .. 14.12 m)
  //    Cleanly inset behind all open/glazed facades & recessed ground arcades.
  // ============================================================================
  const H_ROOF = 14.12;
  const H_PARAPET = 14.90;

  // North main wing core (Floors 1-3 behind East recessed storefront & North/West walls)
  // West edge [15]->[16]: u = -13.38; North edge [16]->[17]: v = -30.45
  box(-13.38, 14.32, 0.08, 4.10, -30.45, -10.48, C.cream);          // Floor 1 solid core (recessed 0.9m on East)
  box(-13.38, 15.22, 4.10, H_ROOF, -30.45, -10.48, C.cream);        // Floors 2-3 cream upper wing
  // NE corner step [17]->[0] (u = 15.22..16.08, v = -30.40..-27.55)
  box(15.22, 16.08, 0.08, H_PARAPET, -30.40, -27.55, C.cream);
  box(15.16, 16.16, H_PARAPET, H_PARAPET + 0.14, -30.48, -27.47, C.creamShade);

  // Central core spanning behind Atrium & Mid-East Tower (v = -10.48 .. +1.96)
  // Note West step [14]->[15] happens at v = -0.92 (u steps out to -16.50 south of v = -0.92)
  box(-13.38, 14.95, 0.08, H_ROOF, -10.48, -0.92, C.cream);
  box(-16.50, 11.80, 0.08, H_ROOF, -0.92, 1.96, C.cream);

  // South-Central wing core (v = +1.96 .. +17.65, u = -16.50 .. +10.82 at Floor 1, .. +11.45 at Floors 2-3)
  box(-16.50, 10.82, 0.08, 4.00, 1.96, 17.65, C.cream);
  box(-16.50, 11.55, 4.00, H_ROOF, 1.96, 17.65, C.cream);

  // SE pavilion interior structural backing (behind deeply recessed ground arcade & 3rd-floor terrace)
  box(0.82, 11.08, 0.08, 4.00, 17.65, 27.90, C.cream);              // Floor 1 interior behind recessed arcade
  box(0.82, 11.18, 9.62, 13.70, 17.65, 28.00, C.cream);             // Floor 3 interior behind recessed terrace

  // Flat light TPO roof membrane across main wings (inset 0.35 m inside parapets)
  box(-13.05, 14.90, H_ROOF - 0.02, H_ROOF + 0.08, -30.10, -0.90, C.roof);
  box(-16.15, 11.55, H_ROOF - 0.02, H_ROOF + 0.08, -0.90, 17.65, C.roof);
  box(0.85, 11.30, H_ROOF - 0.02, H_ROOF + 0.08, 17.65, 28.10, C.roof);

  // Perimeter cream concrete roof parapets (y = H_ROOF .. H_PARAPET) + coping caps
  // North Wing East parapet (v = -27.55 .. -10.48)
  box(14.78, 15.22, H_ROOF, H_PARAPET, -27.55, -10.48, C.cream);
  box(14.74, 15.28, H_PARAPET, H_PARAPET + 0.12, -27.55, -10.48, C.creamShade);
  // North parapet (u = -5.80 .. +15.22, v = -30.45)
  box(-5.80, 15.22, H_ROOF, H_PARAPET, -30.45, -30.00, C.cream);
  box(-5.80, 15.28, H_PARAPET, H_PARAPET + 0.12, -30.51, -29.96, C.creamShade);
  // West NW parapet (u = -13.38, v = -23.0 .. -0.92)
  box(-13.38, -12.94, H_ROOF, H_PARAPET, -23.00, -0.92, C.cream);
  box(-13.44, -12.90, H_PARAPET, H_PARAPET + 0.12, -23.00, -0.92, C.creamShade);
  // West step-out return parapet (v = -0.92, u = -16.50 .. -13.38)
  box(-16.50, -13.38, H_ROOF, H_PARAPET, -0.92, -0.48, C.cream);
  box(-16.56, -13.34, H_PARAPET, H_PARAPET + 0.12, -0.98, -0.44, C.creamShade);
  // West SW parapet (u = -16.50, v = -0.92 .. +17.65)
  box(-16.50, -16.06, H_ROOF, H_PARAPET, -0.92, 17.65, C.cream);
  box(-16.56, -16.02, H_PARAPET, H_PARAPET + 0.12, -0.92, 17.65, C.creamShade);

  // ============================================================================
  // 3. ZONE A: TALL CRIMSON-RED FRAMED 3-STORY GLASS ATRIUM ENTRANCE TOWER
  //    Footprint notch [2]->[3]->[4]: v = -10.48 .. -2.55, u = +14.9 .. +16.55
  //    Rises to y = 16.65 m (+1.75 m taller than main roof, matching Photo 1!)
  // ============================================================================
  const H_ATRIUM = 16.65;

  // Recessed ground-floor entry vestibule (y = 0.08 .. 3.92, u = +15.15)
  curtainWallU(15.15, 1, 0.08, 3.92, -10.35, -3.75, {
    bay: 1.65,
    glassCol: C.glassDark,
    glow: 0.72,
    transoms: [2.85],
    doubleDoor: [-7.75, -5.55, 2.85],
  });
  // Recessed vestibule soffit & side return cheeks
  box(15.12, 16.45, 3.85, 3.96, -10.48, -3.75, C.crimsonDark);

  // Bold projecting crimson-red entrance canopy (y = 3.85 .. 4.46, sticking out 2.4 m to u = +17.55!)
  box(14.95, 17.55, 3.85, 3.98, -10.55, -3.55, C.crimsonDark); // dark crimson underside soffit
  box(14.95, 17.55, 3.98, 4.44, -10.55, -3.55, C.crimson);     // main crimson fascia slab
  box(14.95, 17.60, 4.44, 4.50, -10.58, -3.52, C.crimsonTrim); // crisp top drip edge
  // Subtle white lettering accent bar ("STUDENT WELLNESS CENTER", Photo 1) on East fascia
  box(17.54, 17.61, 4.14, 4.30, -9.80, -4.60, C.signWhite);
  // Continuous crimson canopy continuing north along the entire North Wing (v = -29.85 .. -10.55)
  box(14.32, 16.72, 3.88, 3.99, -29.85, -10.55, C.crimsonDark);
  box(14.32, 16.72, 3.99, 4.40, -29.85, -10.55, C.crimson);
  box(14.32, 16.76, 4.40, 4.46, -29.88, -10.55, C.crimsonTrim);

  // Full-height 3-story atrium curtain-wall glass (y = 4.46 .. 14.35, u = +15.88, v = -10.12 .. -3.75)
  curtainWallU(15.88, 1, 4.46, 14.35, -10.12, -3.75, {
    bay: 1.58,
    glassCol: C.glass,
    glow: 0.88,
    transoms: [6.90, 9.35, 11.85],
    backingDepth: 0.65,
  });
  // Dark interior floor-slab shadow edge visible behind atrium glass at Level 3
  box(15.30, 15.80, 9.15, 9.52, -10.05, -3.82, C.mullionDark);

  // Bold crimson-red Atrium Portal Frame (South vertical pier + tall overhanging crown box + North return)
  // South vertical crimson portal pier (full height y = 0.08 .. H_ATRIUM, stops flush at v = -2.56)
  box(15.48, 16.58, 0.08, 14.35, -3.75, -2.56, C.crimson);
  // North vertical crimson return cheek (cleanly framing atrium glass against North cream wing)
  box(15.22, 16.45, 4.44, 14.35, -10.52, -10.12, C.crimson);
  // Tall bold overhanging crimson crown header box (y = 14.35 .. H_ATRIUM, proud to u = +16.72!)
  box(14.20, 16.72, 14.35, 14.52, -10.56, -2.55, C.crimsonDark); // soffit underside over atrium glass
  box(14.20, 16.72, 14.52, H_ATRIUM, -10.56, -2.55, C.crimson);  // massive red crown volume
  box(14.16, 16.78, H_ATRIUM, H_ATRIUM + 0.14, -10.60, -2.51, C.crimsonTrim); // crown coping

  // ============================================================================
  // 4. ZONE B: NORTH CREAM SLIT-WINDOW WING (East facade, v = -27.55 .. -10.48)
  //    Matches Photo 1 (right half): smooth cream concrete + 5 vertical recessed
  //    slit-window columns + recessed 2nd-floor corner glass bay + ground storefront.
  // ============================================================================
  // Recessed ground-floor storefront beneath the continuous red canopy (u = +14.35, y = 0.08 .. 3.88)
  curtainWallU(14.38, 1, 0.08, 3.88, -27.52, -10.52, {
    bay: 1.70,
    glassCol: C.glassDark,
    glow: 0.66,
    transoms: [2.85],
    backingDepth: 0.25,
  });
  // Light-grey square columns along the North Wing ground arcade (u = +15.05)
  for (const cv of [-26.2, -21.6, -17.0, -12.4]) {
    box(14.80, 15.24, 0.08, 3.90, cv - 0.22, cv + 0.22, C.colGrey);
  }

  // Recessed 2nd-floor 3-pane glass corner bay directly north of the Atrium (v = -13.15 .. -10.72, Photo 1)
  curtainWallU(15.26, 1, 4.60, 8.85, -13.15, -10.72, {
    bay: 0.82,
    glassCol: C.glass,
    glow: 0.78,
    transoms: [5.55],
    backingDepth: 0.25,
  });
  // Aligned Floor 3 slit right above that corner bay
  slitWindowE(15.22, -11.75, 0.92, 9.70, 13.50);

  // 5 rhythmic vertical recessed slit window columns along the cream facade (Photo 1)
  const northSlitVs = [-14.45, -17.35, -20.25, -23.15, -26.05];
  for (const sv of northSlitVs) {
    slitWindowE(15.22, sv, 0.86, 4.70, 8.65);   // Floor 2 vertical slit
    slitWindowE(15.22, sv, 1.04, 9.65, 13.55);  // Floor 3 slightly wider vertical slit
  }

  // Subtle horizontal architectural control-joint score line at floor slab level on cream wall
  box(15.20, 15.26, 9.10, 9.18, -27.55, -10.52, C.creamShade);

  // ============================================================================
  // 5. ZONE C: MID-EAST HORIZONTALLY STRIPED SILVER & DARK-SLATE STAIR TOWER
  //    Footprint [4]->[5]->[6]->[7]: v = -2.55 .. +1.96, u = +11.40 .. +15.48
  //    Projects 3.55 m proud of South-Central glass wing (Photos 1 & 2 right!)
  // ============================================================================
  stripedTower(11.40, 15.48, 0.08, 15.35, -2.55, 1.96, { e: true, s: true, w: false, n: false }, {
    band1: [3.55, 5.45],
    band2: [9.85, 11.75],
    seamStep: 1.85,
    vSeamsE: [-0.30],
    uSeamsS: [13.45],
  });

  // ============================================================================
  // 6. ZONE D: SOUTH-CENTRAL RECESSED GLASS WING (East facade, v = +1.96 .. +17.65)
  //    Footprint [7]->[8]: East face at u = +11.92 (Photos 1 & 2 right-middle)
  // ============================================================================
  // Ground-floor recessed glazed arcade (u = +10.85, y = 0.08 .. 3.95)
  curtainWallU(10.88, 1, 0.08, 3.92, 2.02, 17.60, {
    bay: 1.56,
    glassCol: C.glassDark,
    glow: 0.65,
    transoms: [2.90],
    backingDepth: 0.25,
  });
  // Dark crimson soffit under 2nd floor overhang
  box(10.84, 11.95, 3.85, 4.00, 1.98, 17.64, C.crimsonDark);
  // Square light-grey columns supporting 2nd-floor edge along u = +11.68
  for (const cv of [3.5, 8.2, 12.9, 17.2]) {
    box(11.42, 11.92, 0.08, 3.92, cv - 0.25, cv + 0.25, C.colGrey);
  }

  // 2nd Floor curtain wall (u = +11.88, y = 4.55 .. 8.95) framed by crimson spandrel bands
  box(11.50, 12.06, 4.00, 4.56, 1.98, 17.64, C.crimson);      // lower crimson band
  curtainWallU(11.88, 1, 4.56, 8.96, 2.00, 17.62, {
    bay: 1.56,
    glassCol: C.glass,
    glow: 0.82,
    transoms: [5.48],
    backingDepth: 0.35,
  });
  box(11.50, 12.06, 8.96, 9.48, 1.98, 17.64, C.crimson);      // upper crimson band

  // 3rd Floor curtain wall (u = +11.88, y = 9.48 .. 13.56) + cream upper parapet (Photo 1 & 2)
  curtainWallU(11.88, 1, 9.48, 13.56, 2.00, 17.62, {
    bay: 1.56,
    glassCol: C.glass,
    glow: 0.80,
    transoms: [10.40],
    backingDepth: 0.35,
  });
  box(11.50, 12.02, 13.56, 13.80, 1.98, 17.64, C.crimson);    // slim crimson trim beneath cream parapet
  box(11.48, 11.98, 13.80, H_PARAPET, 1.98, 17.64, C.cream);  // cream parapet band
  box(11.44, 12.04, H_PARAPET, H_PARAPET + 0.12, 1.98, 17.64, C.creamShade);

  // ============================================================================
  // 7. ZONE E: ICONIC SE CANTILEVERED RED-AND-GLASS CORNER PAVILION
  //    Footprint [8]->[9]->[10]->[11]->[12]: u = +0.82 .. +13.68, v = +17.65 .. +30.50
  //    Matches Photo 2 (architectural close-up), Photo 1 (left), Photo 4 & Photo 5!
  // ============================================================================
  // 7a. Floor 1: Deeply recessed glazed ground arcade (set back ~2.3 m from East & South edges!)
  // Light concrete arcade floor slab
  box(0.82, 13.62, 0.02, 0.10, 17.65, 30.45, C.concrete);
  // Recessed South storefront (v = +28.15, u = +0.86 .. +11.35) with white double entry doors (Photo 2!)
  curtainWallV(28.15, 1, 0.10, 4.00, 0.86, 11.35, {
    bay: 1.48,
    glassCol: C.glassDark,
    glow: 0.68,
    transoms: [2.95],
    backingDepth: 0.28,
    doubleDoor: [5.40, 7.50, 2.95],
  });
  // Recessed East storefront (u = +11.35, v = +17.65 .. +28.15) with white double entry doors
  curtainWallU(11.35, 1, 0.10, 4.00, 17.65, 28.15, {
    bay: 1.50,
    glassCol: C.glassDark,
    glow: 0.68,
    transoms: [2.95],
    backingDepth: 0.28,
    doubleDoor: [22.10, 24.15, 2.95],
  });
  // Crisp silver corner post where recessed East & South ground storefronts meet
  box(11.24, 11.44, 0.10, 4.00, 28.04, 28.24, C.mullion);
  // Square light-grey structural columns under the cantilevered 2nd-floor soffit (Photo 2!)
  const arcadeCols = [
    [12.25, 29.10], // SE corner structural column
    [6.60, 29.10],  // South mid structural column
    [1.35, 29.10],  // West-South end column near SW tower
    [12.25, 23.40], // East mid structural column
    [12.25, 18.25], // North-East column
  ];
  for (const [cu, cv] of arcadeCols) {
    box(cu - 0.29, cu + 0.29, 0.08, 4.04, cv - 0.29, cv + 0.29, C.colGrey);
  }

  // 7b. Floor 2: Cantilevered Crimson-Red Framed Glass Box (y = 4.00 .. 9.62)
  // Projects full footprint u = +0.82 .. +13.68, v = +17.65 .. +30.50!
  // Deep crimson underside soffit over the recessed ground arcade
  box(0.82, 13.68, 4.00, 4.18, 17.65, 30.50, C.crimsonDark);
  // Bold crimson bottom fascia slab wrapping cleanly around East, South, and North step-back
  box(0.82, 13.68, 4.18, 4.82, 17.65, 30.50, C.crimson);
  // Interior opaque backing core inside the 2nd-floor glass box (set 0.48 m inside glass)
  box(0.82, 13.05, 4.82, 8.95, 18.20, 29.88, C.glassDark);
  // Bold crimson top fascia slab wrapping cleanly around East, South, and North step-back
  box(0.82, 13.68, 8.95, 9.58, 17.65, 30.50, C.crimson);
  box(0.82, 13.72, 9.58, 9.64, 17.63, 30.54, C.crimsonTrim); // crisp top edge trim

  // Clean West return walls closing the 0.87 m step between SW tower (v=27.28) and SE recessed arcade/terrace
  box(0.82, 1.05, 0.08, 4.00, 27.28, 28.20, C.colGrey);
  box(0.82, 1.05, 9.66, 13.66, 27.28, 28.30, C.cream);

  // Vertical crimson end-frame cheek pillars strictly between bottom & top horizontal fascias (zero coplanar overlap!)
  // West end cheek (u = +0.82 .. +1.56, returning cleanly from South face v = +30.50 back to SW tower v = +27.28!)
  box(0.82, 1.56, 4.82, 8.95, 27.28, 30.50, C.crimson);
  // North end cheek on East step-out (v = +17.65 .. +18.42, u = +11.88 .. +13.68)
  box(11.88, 13.68, 4.82, 8.95, 17.65, 18.42, C.crimson);

  // Wrapping All-Glass SE Corner Curtain Wall (NO heavy red corner post at SE corner — slim silver mullion!)
  // East cantilevered glass wall (u = +13.56, v = +18.42 .. +30.38)
  curtainWallU(13.56, 1, 4.82, 8.95, 18.42, 30.38, {
    bay: 1.49,
    glassCol: C.glass,
    glow: 0.88,
    transoms: [5.68, 8.45],
    backingDepth: 0.45,
  });
  // South cantilevered glass wall (v = +30.38, u = +1.56 .. +13.56)
  curtainWallV(30.38, 1, 4.82, 8.95, 1.56, 13.56, {
    bay: 1.50,
    glassCol: C.glass,
    glow: 0.88,
    transoms: [5.68, 8.45],
    backingDepth: 0.45,
  });
  // Crisp silver-aluminum SE corner mullion joining the two wrapping glass walls cleanly
  box(13.48, 13.64, 4.80, 8.97, 30.30, 30.46, C.mullion);

  // 7c. Floor 3: Recessed Open-Air Terrace + Glass Balustrade + Cantilevered Crimson Roof Canopy
  // Light concrete terrace deck on top of 2nd-floor box
  box(0.88, 13.56, 9.56, 9.68, 17.75, 30.40, C.concrete);

  // Translucent sky-tinted glass balustrade guardrail along the outer 2nd-floor perimeter (y = 9.68 .. 10.78)
  // East guardrail (u = +13.56, v = +17.76 .. +30.40)
  box(13.52, 13.58, 9.68, 10.76, 17.76, 30.40, C.glassRail);
  box(13.50, 13.62, 10.74, 10.83, 17.74, 30.44, C.mullion); // silver top handrail
  for (let rv = 17.80; rv <= 30.38; rv += 1.57) {
    box(13.50, 13.61, 9.66, 10.78, rv - 0.035, rv + 0.035, C.mullion);
  }
  // South guardrail (v = +30.38, u = +0.92 .. +13.56)
  box(0.92, 13.56, 9.68, 10.76, 30.34, 30.40, C.glassRail);
  box(0.88, 13.62, 10.74, 10.83, 30.32, 30.44, C.mullion);
  for (let ru = 0.96; ru <= 13.55; ru += 1.57) {
    box(ru - 0.035, ru + 0.035, 9.66, 10.78, 30.32, 30.43, C.mullion);
  }
  // Short West & North return guardrails closing the terrace perimeter cleanly
  box(0.90, 0.96, 9.68, 10.76, 27.32, 30.36, C.glassRail);
  box(0.88, 0.98, 10.74, 10.83, 27.30, 30.40, C.mullion);
  box(11.90, 13.54, 9.68, 10.76, 17.74, 17.80, C.glassRail);
  box(11.88, 13.58, 10.74, 10.83, 17.72, 17.82, C.mullion);

  // Recessed 3rd-floor curtain walls (set back ~2.2 m behind the terrace balustrade!)
  curtainWallU(11.45, 1, 9.66, 13.66, 17.65, 28.25, {
    bay: 1.51,
    glassCol: C.glass,
    glow: 0.80,
    transoms: [12.70],
    backingDepth: 0.30,
  });
  curtainWallV(28.25, 1, 9.66, 13.66, 0.86, 11.45, {
    bay: 1.51,
    glassCol: C.glass,
    glow: 0.80,
    transoms: [12.70],
    backingDepth: 0.30,
  });
  // Clean transition cheek connecting South-Central Floor 3 (u = 11.88) to SE Recessed Floor 3 (u = 11.45) at v = 17.65
  box(11.42, 11.92, 9.64, 13.68, 17.60, 17.76, C.mullion);
  // Crisp corner mullion at (u = 11.45, v = 28.25)
  box(11.38, 11.52, 9.66, 13.66, 28.18, 28.32, C.mullion);

  // Dramatic Projecting Crimson-Red Overhanging Roof Canopy over the 3rd-floor terrace (Photo 2, 4, 5!)
  box(0.82, 13.66, 13.66, 13.80, 17.65, 30.48, C.crimsonDark); // dark crimson canopy soffit
  box(0.82, 13.66, 13.80, 14.24, 17.65, 30.48, C.crimson);     // bold crimson fascia
  box(0.82, 13.70, 14.24, 14.32, 17.63, 30.52, C.crimsonTrim); // sunlit crimson top edge

  // Recessed warm cream upper roof parapet rising behind the cantilevered crimson canopy (Photo 2 & 4!)
  box(0.82, 11.68, 14.24, H_PARAPET, 17.65, 28.48, C.cream);
  box(0.82, 11.74, H_PARAPET, H_PARAPET + 0.12, 17.65, 28.54, C.creamShade);

  // ============================================================================
  // 8. ZONE F: SW HORIZONTALLY STRIPED SILVER-GREY & DARK-SLATE CORNER TOWER
  //    Footprint [12]->[13]: u = -16.51 .. +0.82, v = +17.65 .. +27.28
  //    Rises above the main roof (16.05 m) directly west of the cantilevered red wing (Photos 2, 3, 4!)
  // ============================================================================
  // Eastern stair/elevator tall core directly abutting the SE red pavilion (u = -8.40 .. +0.82, H = 16.05 m)
  stripedTower(-8.40, 0.82, 0.08, 16.05, 17.65, 27.28, { e: false, s: true, w: false, n: false }, {
    band1: [3.20, 5.20],
    band2: [9.85, 12.05],
    seamStep: 1.90,
    uSeamsS: [-5.30, -2.20],
  });
  // Western SW corner wing (u = -16.51 .. -8.40, H = 15.65 m, slight 0.4 m architectural step + vertical reveal)
  stripedTower(-16.51, -8.40, 0.08, 15.65, 17.65, 27.28, { e: false, s: true, w: true, n: false }, {
    band1: [3.20, 5.20],
    band2: [9.85, 12.05],
    seamStep: 1.90,
    uSeamsS: [-12.45],
    vSeamsW: [22.45],
  });
  // Vertical narrow recessed stair-light glazing slot at u = -8.40 on South face (matching subtle slot in Photo 2!)
  box(-8.66, -8.14, 1.20, 14.80, 27.26, 27.38, C.mullionDark);
  box(-8.56, -8.24, 1.40, 14.60, 27.32, 27.40, C.glass, 0.55);

  // Secondary ground-level recessed doorway & small crimson entry canopy on South-West corner (visible in Photo 3!)
  box(-14.60, -10.80, 3.60, 4.02, 27.26, 28.45, C.crimson);
  box(-14.60, -10.80, 3.52, 3.62, 27.26, 28.45, C.crimsonDark);
  curtainWallV(27.36, 1, 0.08, 3.52, -14.40, -11.00, {
    bay: 1.13,
    glassCol: C.glassDark,
    glow: 0.55,
    transoms: [2.75],
    backingDepth: 0.14,
  });

  // ============================================================================
  // 9. ZONE G: WEST & NORTH REAR ELEVATIONS + NW STRIPED CORNER TOWER (Inferred)
  //    Consistent with SWC's cream concrete, silver/slate towers, ribbon/slit glass & crimson accent bands.
  // ============================================================================
  // 9a. NW Corner Horizontally Striped Silver & Slate Stair Tower (u = -13.42 .. -5.80, v = -30.52 .. -23.00)
  stripedTower(-13.42, -5.80, 0.08, 15.35, -30.52, -23.00, { w: true, n: true, e: false, s: false }, {
    band1: [3.50, 5.35],
    band2: [9.85, 11.75],
    seamStep: 1.85,
    vSeamsW: [-26.75],
    uSeamsN: [-9.60],
  });

  // 9b. West Facade — SW Cream Wing ([13]->[14], u = -16.50, v = -0.92 .. +17.64)
  // Continuous crimson horizontal belt course above Floor 1 & Floor 2 accent band
  box(-16.64, -16.48, 3.95, 4.46, -0.92, 17.64, C.crimson);
  box(-16.62, -16.48, 8.95, 9.32, -0.92, 17.64, C.crimson);
  // Floor 1 dark storefront / service ribbon windows
  curtainWallU(-16.54, -1, 0.85, 3.72, 0.80, 16.20, {
    bay: 1.92,
    glassCol: C.glassDark,
    glow: 0.50,
    backingDepth: 0.16,
  });
  // Floor 2 & Floor 3 horizontal ribbon windows
  curtainWallU(-16.54, -1, 4.85, 8.55, 0.60, 16.60, {
    bay: 1.78,
    glassCol: C.glass,
    glow: 0.65,
    transoms: [5.65],
    backingDepth: 0.16,
  });
  curtainWallU(-16.54, -1, 9.75, 13.45, 0.60, 16.60, {
    bay: 1.78,
    glassCol: C.glass,
    glow: 0.65,
    transoms: [10.55],
    backingDepth: 0.16,
  });

  // West Step-In Return ([14]->[15], v = -0.92, u = -16.50 .. -13.38)
  // Bold vertical crimson accent strip & narrow stair glazing slot on the step-in return
  box(-15.55, -14.35, 0.08, H_PARAPET, -1.04, -0.90, C.crimson);
  box(-16.56, -13.36, 3.95, 4.46, -1.02, -0.90, C.crimson);

  // 9c. West Facade — NW Cream Wing ([15]->[16], u = -13.38, v = -23.00 .. -0.92)
  box(-13.52, -13.36, 3.95, 4.46, -23.00, -0.92, C.crimson);
  box(-13.50, -13.36, 8.95, 9.32, -23.00, -0.92, C.crimson);
  curtainWallU(-13.42, -1, 0.85, 3.72, -21.60, -2.40, {
    bay: 2.13,
    glassCol: C.glassDark,
    glow: 0.48,
    backingDepth: 0.16,
  });
  curtainWallU(-13.42, -1, 4.85, 8.55, -21.80, -2.20, {
    bay: 1.96,
    glassCol: C.glass,
    glow: 0.64,
    transoms: [5.65],
    backingDepth: 0.16,
  });
  curtainWallU(-13.42, -1, 9.75, 13.45, -21.80, -2.20, {
    bay: 1.96,
    glassCol: C.glass,
    glow: 0.64,
    transoms: [10.55],
    backingDepth: 0.16,
  });

  // 9d. North Facade ([16]->[17], v = -30.45, u = -5.80 .. +15.22)
  // Echoes the North-East cream wing: slim crimson drip canopy over ground glazing + vertical slit windows!
  box(-5.80, 15.25, 3.90, 4.38, -31.18, -30.42, C.crimson);
  box(-5.80, 15.25, 3.82, 3.92, -31.18, -30.42, C.crimsonDark);
  curtainWallV(-30.48, -1, 0.55, 3.76, -4.60, 13.80, {
    bay: 2.04,
    glassCol: C.glassDark,
    glow: 0.52,
    backingDepth: 0.16,
  });
  for (const su of [-3.4, -0.2, 3.0, 6.2, 9.4, 12.6]) {
    slitWindowN(-30.45, su, 0.90, 4.75, 8.65);
    slitWindowN(-30.45, su, 1.05, 9.70, 13.55);
  }

  // ============================================================================
  // 10. ROOFTOP SCREENED HVAC MECHANICAL UNITS & VENTS
  // ============================================================================
  function mechEnclosure(u0, u1, v0, v1, h) {
    const baseY = H_ROOF + 0.04;
    box(u0, u1, baseY, baseY + h, v0, v1, C.mech);
    box(u0 - 0.10, u1 + 0.10, baseY + h, baseY + h + 0.14, v0 - 0.10, v1 + 0.10, C.silverDark);
    // Horizontal louver shadow bands along all 4 sides
    for (const frac of [0.30, 0.64]) {
      const ly = baseY + h * frac;
      box(u0 - 0.04, u1 + 0.04, ly - 0.14, ly + 0.14, v0 - 0.04, v1 + 0.04, C.mechDark);
    }
  }
  mechEnclosure(-8.80, 7.60, -24.00, -12.60, 2.10);
  mechEnclosure(-11.20, 4.80, 3.20, 14.20, 1.95);
  // Small rooftop exhaust penthouses / chillers
  box(-4.20, -1.60, H_ROOF + 0.04, H_ROOF + 1.35, -7.80, -4.40, C.mech);
  box(-4.00, -1.80, H_ROOF + 1.35, H_ROOF + 1.65, -7.60, -4.60, C.mechDark);
  box(1.20, 3.60, H_ROOF + 0.04, H_ROOF + 1.25, -7.40, -4.80, C.mech);

  // ============================================================================
  // 11. TIGHT LOW CONCRETE SEAT-WALL PLANTERS & TRIMMED SHRUBS (East & South)
  //     Matches Photos 1, 2 & 5 while staying strictly flush with footprint edges
  //     so walkways along 7th St Paseo & Paseo de San Carlos stay completely clear.
  // ============================================================================
  function planterBed(u0, u1, v0, v1, wallH = 0.50, shrubH = 1.02) {
    // Low concrete planter seat-wall curb sunk -0.45 m below base
    box(u0, u1, -0.45, wallH, v0, v1, C.concrete);
    box(u0 - 0.04, u1 + 0.04, wallH - 0.07, wallH + 0.03, v0 - 0.04, v1 + 0.04, C.creamShade);
    // Trimmed dark-green hedge mass inside the curb
    const pad = 0.12;
    if (u1 - u0 > 0.35 && v1 - v0 > 0.35) {
      box(u0 + pad, u1 - pad, wallH - 0.04, shrubH - 0.14, v0 + pad, v1 - pad, C.shrub);
      box(u0 + pad + 0.06, u1 - pad - 0.06, shrubH - 0.14, shrubH, v0 + pad + 0.06, v1 - pad - 0.06, C.shrubLight);
    }
  }
  // Planter tucked neatly inside the recessed South-Central East bay (u = 12.10..13.20, v = 2.60..17.00, Photo 1)
  planterBed(12.10, 13.20, 2.60, 16.95, 0.52, 1.08);
  // Planter along North Wing East edge (inside the u = 16.4 atrium projection line, Photo 1)
  planterBed(15.32, 16.25, -26.80, -13.30, 0.48, 0.96);
  // Low planting beds tucked directly UNDER the SE 2nd-floor cantilever (inside the footprint, Photo 2!)
  planterBed(2.05, 5.10, 29.45, 30.35, 0.40, 0.82);
  planterBed(7.80, 11.40, 29.45, 30.35, 0.40, 0.82);
  planterBed(12.75, 13.55, 18.90, 21.80, 0.40, 0.82);
  planterBed(12.75, 13.55, 24.60, 28.40, 0.40, 0.82);

  // ============================================================================
  // 12. MERGE ALL PARTS INTO ONE SINGLE MESH (1 DRAW CALL, NON-INDEXED)
  // ============================================================================
  const cleaned = parts.map(g => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    return ng;
  });
  const geo = mergeGeometries(cleaned, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = rotY;
  return mesh;
}
