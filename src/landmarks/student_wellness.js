// landmarks/student_wellness.js: Student Wellness Center (SWC, OSM w411545037, opened 2015).
//
// Architects: Ratcliff Architects; Builder: Blach Construction (LEED Gold equivalent, 3 stories).
// Sources verified directly (reference only — no images imported into build):
// - Local overhead illustrations:
//     data-images/main-campus/SWC/student-wellness-center.jpg
//     data-images/details/plants-and-ground/wellness-plaza-palms.jpg
// - Public ground-level architectural photos (no login):
//     Blach Construction portfolio (SJSUWellness-01-Masthead.jpg, SJSU-Student-Health-Center-Fin-04-xlg.jpg,
//       SJSU-Student-Health-Center-Fin-11-lg.jpg, SJSU-05-lg_No-Building-Header.jpg, SJSU-Student-Health-Center-Fin-27-sm.jpg)
//     RCM Fire Protection exterior photo (San-jose-state-university-student-health-2-960x549-1.jpg)
//     ConXtech steel-frame construction photos (RAY6179.jpg, RAY6180.jpg, RAY6190.jpg, SJSU-Ray.jpg)
// - Cached USGS 3DEP LiDAR (CA_SantaClaraCounty_2020) over w411545037:
//     Main roof deck ~13.8-14.1 m, perimeter parapet ~14.90 m, East red atrium penthouse ~16.35 m (5.5 m deep),
//     SE-South grey-striped stair tower ~17.35 m at u=+0.85..+7.75, v=+25.2..+30.62,
//     SE cantilevered 2nd-floor box ~9.2 m & 3rd-floor overhanging canopy ~13.0 m at u=+7.75..+13.70,
//     central open-top louvered rooftop mechanical screen well ~16.95 m at u=-7.0..+3.0, v=-22.5..+20.8,
//     and 1st-floor perimeter canopies at ~4.5-4.7 m on North, East-North, South-West, and West step-out.
// - Inferred details: exact ground-floor mullion rhythms on the West & North rear walls (matching the verified
//   slit-window, silver-fin, and crimson-canopy architectural system seen in the overheads and SW corner photo).

export default function studentWellness({ THREE, building, paint, mergeGeometries, material }) {
  const y0 = building.base;
  const outerW = building.rings[0]; // array of [x, z] world metres

  // Derive exact campus-grid V axis (NNW -> SSE along 7th St Paseo, ~58.94 deg) from the building's long walls.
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
  const vRad = (sx || sz) ? Math.atan2(sz, sx) : 58.94 * Math.PI / 180;
  // Local basis in XZ:
  //   eV = (cos vRad, sin vRad)    = SSE (+v along 7th St Paseo toward Paseo de San Carlos)
  //   eU = (sin vRad, -cos vRad)   = ENE (+u facing 7th St Paseo & shared fountain plaza)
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

  // Architectural palette calibrated from real SWC daylight photos (Blach / RCM) and harmonized with look.js
  const C = {
    crimson: '#9c2c31',      // deep architectural SWC crimson-oxblood metal panels & canopy fascias
    crimsonDark: '#731d21',  // shaded crimson soffits & deep canopy returns
    crimsonTrim: '#b0393e',  // sunlit upper crimson coping edge
    cream: '#e5ddd0',        // warm sand-cream concrete upper facade panels
    creamShade: '#cfc6b6',   // architectural panel reveal joints & shadow returns
    coping: '#a7aeb5',       // crisp metallic roof parapet coping strip
    silver: '#bec5cc',       // cool silver-grey composite metal panels on stair towers & sunshade blades
    silverDark: '#9fa8b1',   // architectural metal panel seam grooves & tower coping
    slateBand: '#545e68',    // dark charcoal-slate horizontal accent panels on silver towers
    colGrey: '#c2c7cc',      // light-grey square structural columns in recessed ground arcade
    glass: '#456d84',        // crisp blue-teal architectural curtain-wall vision glass
    glassDark: '#273f4e',    // recessed ground-floor storefront glass & opaque backing
    glassRail: '#83adc4',    // sky-tinted glass balustrade panels on 3rd-floor terrace
    mullion: '#cfd6dc',      // silver-aluminum mullions, transoms & guardrail top rail
    mullionDark: '#47515a',  // dark window jamb reveals & interior slab shadows
    doorWhite: '#e8e6e0',    // crisp light-framed ground-level entry & exit doors
    signWhite: '#f2efe9',    // subtle white lettering bar ("STUDENT WELLNESS CENTER") on entrance canopy
    roof: '#b6b4ad',         // flat light TPO roof membrane
    mech: '#aeb4ba',         // louvered rooftop mechanical screen & enclosures
    mechDark: '#69727b',     // rooftop mechanical louver shadow bands & vents
    pvDark: '#26384d',       // rooftop photovoltaic solar array modules
    pvFrame: '#8f9aa5',      // aluminum mounting rails & module frame strips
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
    const uB0 = dir > 0 ? uFace - backingDepth : uFace + tG;
    const uB1 = dir > 0 ? uFace - tG : uFace + backingDepth;
    box(uB0, uB1, yA, yB, v0 + 0.04, v1 - 0.04, C.glassDark, 0);
    box(uG0, uG1, yA, yB, v0, v1, glassCol, glow);

    const uM0 = dir > 0 ? uFace - 0.02 : uFace - 0.07;
    const uM1 = dir > 0 ? uFace + 0.07 : uFace + 0.02;
    box(uM0, uM1, yA, yA + 0.09, v0, v1, mullionCol);
    box(uM0, uM1, yB - 0.09, yB, v0, v1, mullionCol);
    for (const ty of transoms) {
      if (ty > yA + 0.15 && ty < yB - 0.15) {
        box(uM0, uM1, ty - 0.045, ty + 0.045, v0, v1, mullionCol);
      }
    }
    const span = v1 - v0;
    const nBays = Math.max(1, Math.round(span / bay));
    for (let i = 0; i <= nBays; i++) {
      const v = v0 + (span * i) / nBays;
      box(uM0, uM1, yA, yB, v - 0.04, v + 0.04, mullionCol);
    }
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

  // Vertical recessed slit window with crisp projecting silver vertical sunshade blade fin
  // East (+u) wall: blade fin sits on the south (+v) jamb to block southern sun (rcm-swc-2.jpg, Fin-11-lg.jpg)
  function slitWindowE(uWall, vCenter, width, yA, yB, finProj = 0.56) {
    const hw = width / 2;
    box(uWall - 0.01, uWall + 0.08, yA - 0.05, yA + 0.05, vCenter - hw - 0.05, vCenter + hw + 0.05, C.mullion);
    box(uWall - 0.01, uWall + 0.08, yB - 0.05, yB + 0.05, vCenter - hw - 0.05, vCenter + hw + 0.05, C.mullionDark);
    box(uWall - 0.01, uWall + 0.09, yA - 0.05, yB + 0.05, vCenter - hw - 0.07, vCenter - hw, C.mullionDark);
    // Projecting architectural silver-grey vertical sunshade blade on south jamb (+v) (Fin-11-lg.jpg, rcm-swc-2.jpg)
    box(uWall - 0.01, uWall + finProj, yA - 0.06, yB + 0.18, vCenter + hw, vCenter + hw + 0.08, C.silver);
    box(uWall + finProj - 0.02, uWall + finProj + 0.02, yA - 0.06, yB + 0.18, vCenter + hw - 0.01, vCenter + hw + 0.09, C.silverDark);
    // Vision glass
    box(uWall - 0.01, uWall + 0.05, yA + 0.04, yB - 0.04, vCenter - hw, vCenter + hw, C.glass, 0.74);
    const yMid = yA + (yB - yA) * 0.34;
    box(uWall + 0.03, uWall + 0.08, yMid - 0.03, yMid + 0.03, vCenter - hw, vCenter + hw, C.mullion);
  }

  // West (-u) wall slit window with projecting silver sunshade blade on south (+v) jamb
  function slitWindowW(uWall, vCenter, width, yA, yB, finProj = 0.44) {
    const hw = width / 2;
    box(uWall - 0.08, uWall + 0.01, yA - 0.05, yA + 0.05, vCenter - hw - 0.05, vCenter + hw + 0.05, C.mullion);
    box(uWall - 0.08, uWall + 0.01, yB - 0.05, yB + 0.05, vCenter - hw - 0.05, vCenter + hw + 0.05, C.mullionDark);
    box(uWall - finProj, uWall + 0.01, yA - 0.06, yB + 0.14, vCenter + hw, vCenter + hw + 0.08, C.silver);
    box(uWall - 0.05, uWall + 0.01, yA + 0.04, yB - 0.04, vCenter - hw, vCenter + hw, C.glass, 0.64);
    const yMid = yA + (yB - yA) * 0.34;
    box(uWall - 0.08, uWall - 0.03, yMid - 0.03, yMid + 0.03, vCenter - hw, vCenter + hw, C.mullion);
  }

  // South (+v) wall slit window with tall vertical silver sunshade blade on west (-u) jamb (Fin-04-xlg.jpg left & overhead)
  function slitWindowS(vWall, uCenter, width, yA, yB, finProj = 0.50) {
    const hw = width / 2;
    box(uCenter - hw - 0.05, uCenter + hw + 0.05, yA - 0.05, yA + 0.05, vWall - 0.01, vWall + 0.08, C.mullion);
    box(uCenter - hw - 0.05, uCenter + hw + 0.05, yB - 0.05, yB + 0.05, vWall - 0.01, vWall + 0.08, C.mullionDark);
    box(uCenter - hw - 0.09, uCenter - hw, yA - 0.06, yB + 0.16, vWall - 0.01, vWall + finProj, C.silver);
    box(uCenter - hw, uCenter + hw, yA + 0.04, yB - 0.04, vWall - 0.01, vWall + 0.05, C.glass, 0.72);
    const yMid = yA + (yB - yA) * 0.34;
    box(uCenter - hw, uCenter + hw, yMid - 0.03, yMid + 0.03, vWall + 0.03, vWall + 0.08, C.mullion);
  }

  // North (-v) wall slit window
  function slitWindowN(vWall, uCenter, width, yA, yB, finProj = 0.40) {
    const hw = width / 2;
    box(uCenter - hw - 0.05, uCenter + hw + 0.05, yA - 0.05, yA + 0.05, vWall - 0.08, vWall + 0.01, C.mullion);
    box(uCenter - hw - 0.05, uCenter + hw + 0.05, yB - 0.05, yB + 0.05, vWall - 0.08, vWall + 0.01, C.mullionDark);
    box(uCenter - hw - 0.09, uCenter - hw, yA - 0.06, yB + 0.12, vWall - finProj, vWall + 0.01, C.silver);
    box(uCenter - hw, uCenter + hw, yA + 0.04, yB - 0.04, vWall - 0.05, vWall + 0.01, C.glass, 0.66);
    const yMid = yA + (yB - yA) * 0.34;
    box(uCenter - hw, uCenter + hw, yMid - 0.03, yMid + 0.03, vWall - 0.08, vWall - 0.03, C.mullion);
  }

  // Rooftop photovoltaic solar panel bank helper (matching student-wellness-center.jpg & wellness-plaza-palms.jpg)
  function solarBank(u0, u1, v0, v1, yDeck, rows, cols) {
    const gapU = 0.18, gapV = 0.22;
    const cellU = (u1 - u0 - gapU * (cols - 1)) / cols;
    const cellV = (v1 - v0 - gapV * (rows - 1)) / rows;
    if (cellU < 0.3 || cellV < 0.3) return;
    // Low aluminum mounting rails under each column
    for (let c = 0; c < cols; c++) {
      const cu0 = u0 + c * (cellU + gapU);
      box(cu0 + 0.15, cu0 + cellU - 0.15, yDeck, yDeck + 0.14, v0 + 0.1, v1 - 0.1, C.pvFrame);
    }
    // Crisp dark-navy photovoltaic panels (2x3 or 1xN module blocks)
    for (let r = 0; r < rows; r++) {
      const rv0 = v0 + r * (cellV + gapV);
      for (let c = 0; c < cols; c++) {
        const cu0 = u0 + c * (cellU + gapU);
        box(cu0, cu0 + cellU, yDeck + 0.14, yDeck + 0.24, rv0, rv0 + cellV, C.pvDark);
      }
    }
  }

  // ============================================================================
  // 1. EXACT 18-VERTEX FOUNDATION PLINTH (sunk -0.80 m below building.base)
  // ============================================================================
  prismUV(ringUV, -0.80, 0.08, C.concrete);

  // ============================================================================
  // 2. MAIN STRUCTURAL CORE & ROOF DECKS (LiDAR roof ~13.90 m, parapet 14.90 m)
  // ============================================================================
  const H_ROOF = 13.95;
  const H_PARAPET = 14.90;

  // North main wing core (v = -30.45 .. -10.48, u = -13.38 .. +15.22)
  box(-13.38, 14.32, 0.08, 4.05, -30.45, -10.48, C.cream);          // Floor 1 core (recessed 0.9 m on East)
  box(-13.38, 15.22, 4.05, H_ROOF, -30.45, -10.48, C.cream);        // Floors 2-3 cream upper wing
  // NE corner step [17]->[0]->[1]: u = 15.22..16.08, v = -30.35..-27.55
  // Ground floor clad in cool silver-grey panel beneath red canopy (visible on far right of Masthead & rcm-swc-2)
  box(15.22, 16.08, 0.08, 3.92, -30.35, -27.55, C.silver);
  box(15.22, 16.08, 3.92, H_PARAPET, -30.35, -27.55, C.cream);
  box(15.16, 16.14, H_PARAPET, H_PARAPET + 0.14, -30.42, -27.48, C.coping);

  // Central core behind Atrium & Mid-East Tower (v = -10.48 .. +1.96)
  // West step-out [14]->[15] happens at v = -0.92 (u steps out from -13.38 to -16.50 south of v = -0.92)
  box(-13.38, 14.95, 0.08, H_ROOF, -10.48, -0.92, C.cream);
  box(-16.50, 11.80, 0.08, H_ROOF, -0.92, 1.96, C.cream);

  // South-Central & SW wing core (v = +1.96 .. +27.28, u = -16.50 .. +10.82 at F1, .. +11.65 at F2-F3)
  // Note: SE-South stair tower occupies u = +0.85..+7.75, v = +25.20..+30.62, so keep core cleanly behind/beside it
  box(-16.50, 10.82, 0.08, 4.00, 1.96, 17.65, C.cream);
  box(-16.50, 11.60, 4.00, H_ROOF, 1.96, 17.65, C.cream);
  // SW cream wing (u = -16.50 .. +0.84, v = +17.65 .. +27.28; stops at u=0.84 so zero overlap with SE tower at u=0.85)
  box(-16.50, 0.84, 0.08, 4.00, 17.65, 26.65, C.cream);             // F1 slightly recessed behind south storefront
  box(-16.50, 0.84, 4.00, H_ROOF, 17.65, 27.28, C.cream);           // F2-F3 flush with south wall v = 27.28
  // Mid-South interior core between SE tower (v=25.20) and v=17.65 (u = +0.84 .. +11.60)
  box(0.84, 11.20, 0.08, 4.00, 17.65, 25.20, C.cream);
  box(0.84, 11.60, 4.00, H_ROOF, 17.65, 25.20, C.cream);
  // SE pavilion interior structural backing behind recessed ground arcade & 3rd-floor terrace (u = 7.76 .. 11.25)
  box(7.76, 11.25, 0.08, 4.00, 25.20, 27.45, C.cream);
  box(7.76, 11.55, 9.60, 13.70, 25.20, 27.50, C.cream);

  // Flat light TPO roof membrane across main wings
  box(-13.05, 14.90, H_ROOF - 0.02, H_ROOF + 0.08, -30.10, -0.90, C.roof);
  box(-16.15, 11.60, H_ROOF - 0.02, H_ROOF + 0.08, -0.90, 26.90, C.roof);

  // Perimeter cream concrete roof parapets (y = H_ROOF .. H_PARAPET) + metallic coping caps
  // North-East parapet (v = -27.55 .. -10.48)
  box(14.78, 15.22, H_ROOF, H_PARAPET, -27.55, -10.48, C.cream);
  box(14.74, 15.28, H_PARAPET, H_PARAPET + 0.13, -27.55, -10.48, C.coping);
  // North parapet across full width (u = -13.38 .. +15.22, v = -30.45) — NO NW grey tower!
  box(-13.38, 15.22, H_ROOF, H_PARAPET, -30.45, -30.00, C.cream);
  box(-13.44, 15.28, H_PARAPET, H_PARAPET + 0.13, -30.51, -29.96, C.coping);
  // West NW parapet (u = -13.38, v = -30.45 .. -0.92)
  box(-13.38, -12.94, H_ROOF, H_PARAPET, -30.00, -0.92, C.cream);
  box(-13.44, -12.90, H_PARAPET, H_PARAPET + 0.13, -30.48, -0.92, C.coping);
  // West step-out return parapet (v = -0.92, u = -16.50 .. -13.38)
  box(-16.50, -13.38, H_ROOF, H_PARAPET, -0.92, -0.48, C.cream);
  box(-16.56, -13.34, H_PARAPET, H_PARAPET + 0.13, -0.98, -0.44, C.coping);
  // West SW parapet (u = -16.50, v = -0.92 .. +27.28)
  box(-16.50, -16.06, H_ROOF, H_PARAPET, -0.48, 27.28, C.cream);
  box(-16.56, -16.02, H_PARAPET, H_PARAPET + 0.13, -0.95, 27.34, C.coping);
  // South-West parapet (v = +27.28, u = -16.06 .. +0.84)
  box(-16.06, 0.84, H_ROOF, H_PARAPET, 26.84, 27.28, C.cream);
  box(-16.56, 0.84, H_PARAPET, H_PARAPET + 0.13, 26.80, 27.34, C.coping);

  // ============================================================================
  // 3. ZONE A: TALL CRIMSON-RED FRAMED 3-STORY GLASS ATRIUM ENTRANCE TOWER
  //    Footprint [2]->[3]->[4]: v = -10.48 .. -2.55, u = +11.10 .. +16.65
  //    Verified by LiDAR (16.35 m, 5.5 m deep onto roof), Fin-11-lg & rcm-swc-2!
  // ============================================================================
  const H_ATRIUM = 16.40;

  // Recessed ground-floor main entrance vestibule facing shared fountain plaza (u = +15.15, y = 0.08 .. 3.92)
  // Light architectural panel flanking south side of automatic entry doors (Fin-11-lg & rcm-swc-2)
  box(15.05, 15.32, 0.08, 3.00, -5.35, -3.75, C.concrete);
  curtainWallU(15.15, 1, 0.08, 3.92, -10.35, -5.35, {
    bay: 1.65,
    glassCol: C.glassDark,
    glow: 0.72,
    transoms: [2.85],
    doubleDoor: [-8.35, -6.15, 2.85],
  });
  // Clerestory glazing above the south entry wall panel (y = 3.00 .. 3.92)
  curtainWallU(15.15, 1, 3.00, 3.92, -5.35, -3.75, {
    bay: 1.60,
    glassCol: C.glassDark,
    glow: 0.68,
    backingDepth: 0.20,
  });
  // Crimson interior transom header bar right above the double entry doors (Fin-11-lg & rcm-swc-2)
  box(15.14, 15.36, 2.84, 3.04, -10.35, -3.75, C.crimson);
  // Subtle white address marker ("283") centered over double doors
  box(15.35, 15.39, 2.88, 3.00, -7.45, -7.05, C.signWhite);
  // Vestibule soffit
  box(15.12, 16.45, 3.85, 3.96, -10.48, -3.75, C.crimsonDark);

  // Stepped projecting crimson-red entrance canopy (Fin-11-lg & rcm-swc-2):
  // Deeper & taller primary canopy spanning Atrium entrance + 1st North bay (v = -14.20 .. -3.55, u -> +17.65)
  box(14.95, 17.65, 3.85, 3.98, -14.20, -3.55, C.crimsonDark);
  box(14.95, 17.65, 3.98, 4.50, -14.20, -3.55, C.crimson);
  box(14.95, 17.70, 4.50, 4.56, -14.24, -3.52, C.crimsonTrim);
  // Crisp white lettering bar ("STUDENT WELLNESS CENTER") on East fascia of entrance canopy
  box(17.64, 17.71, 4.18, 4.34, -9.90, -4.40, C.signWhite);
  // Slightly stepped-back thinner crimson canopy continuing north past NE corner (v = -31.15 .. -14.20)
  box(14.32, 16.82, 3.88, 3.99, -31.15, -14.20, C.crimsonDark);
  box(14.32, 16.82, 3.99, 4.42, -31.15, -14.20, C.crimson);
  box(14.32, 16.86, 4.42, 4.48, -31.18, -14.20, C.crimsonTrim);

  // Full-height 3-story atrium curtain-wall glass (y = 4.56 .. 14.35, u = +15.88, v = -10.12 .. -3.75)
  curtainWallU(15.88, 1, 4.56, 14.35, -10.12, -3.75, {
    bay: 1.58,
    glassCol: C.glass,
    glow: 0.88,
    transoms: [6.90, 9.35, 11.85],
    backingDepth: 0.65,
  });
  // Dark interior floor-slab shadow edge behind atrium glass at Level 3
  box(15.30, 15.80, 9.15, 9.52, -10.05, -3.82, C.mullionDark);

  // Bold crimson-red Atrium Portal Frame + Full 5.5 m Deep Rooftop Penthouse Box (LiDAR & wellness-plaza-palms.jpg!)
  // South vertical crimson portal pier (y = 0.08 .. 14.35, stops cleanly at v = -2.56)
  box(15.48, 16.58, 0.08, 14.35, -3.75, -2.56, C.crimson);
  // North vertical crimson return cheek framing atrium glass
  box(15.22, 16.45, 4.50, 14.35, -10.52, -10.12, C.crimson);
  // Full-depth crimson rooftop penthouse box (u = +11.10 .. +16.68, v = -10.56 .. -2.55, y = H_ROOF .. H_ATRIUM)
  box(14.80, 16.68, 14.35, 14.52, -10.56, -2.55, C.crimsonDark); // soffit underside over atrium glass
  // Perimeter crimson parapet rim & recessed flat TPO roof cap on the red penthouse box (wellness-plaza-palms.jpg!)
  const aRim = 0.34;
  box(11.10, 16.68, H_ROOF, H_ATRIUM - 0.20, -10.56, -2.55, C.crimson); // 5.58 m deep red rooftop box
  box(11.10 + aRim, 16.68 - aRim, H_ATRIUM - 0.22, H_ATRIUM - 0.12, -10.56 + aRim, -2.55 - aRim, C.roof);
  box(11.10, 11.10 + aRim, H_ATRIUM - 0.20, H_ATRIUM + 0.14, -10.56, -2.55, C.crimson);
  box(16.68 - aRim, 16.68, H_ATRIUM - 0.20, H_ATRIUM + 0.14, -10.56, -2.55, C.crimson);
  box(11.10 + aRim, 16.68 - aRim, H_ATRIUM - 0.20, H_ATRIUM + 0.14, -10.56, -10.56 + aRim, C.crimson);
  box(11.10 + aRim, 16.68 - aRim, H_ATRIUM - 0.20, H_ATRIUM + 0.14, -2.55 - aRim, -2.55, C.crimson);
  // Thin dark coping strips along the 4 top edges of the red penthouse rim
  box(11.04, 11.10 + aRim + 0.04, H_ATRIUM + 0.14, H_ATRIUM + 0.22, -10.62, -2.49, C.crimsonDark);
  box(16.68 - aRim - 0.04, 16.74, H_ATRIUM + 0.14, H_ATRIUM + 0.22, -10.62, -2.49, C.crimsonDark);
  box(11.10 + aRim, 16.68 - aRim, H_ATRIUM + 0.14, H_ATRIUM + 0.22, -10.62, -10.56 + aRim + 0.04, C.crimsonDark);
  box(11.10 + aRim, 16.68 - aRim, H_ATRIUM + 0.14, H_ATRIUM + 0.22, -2.55 - aRim - 0.04, -2.49, C.crimsonDark);

  // ============================================================================
  // 4. ZONE B: NORTH-EAST CREAM SLIT-WINDOW WING (v = -27.55 .. -10.48, u = +15.22)
  //    Matches SJSUWellness-01-Masthead.jpg, Fin-11-lg.jpg, and rcm-swc-2.jpg:
  //    5 vertical slit-window columns (1 above corner bay + 4 across cream wall)
  //    with bold projecting silver-grey sunshade fins on the south (+v) jamb!
  // ============================================================================
  // Recessed ground-floor storefront beneath continuous crimson canopy (u = +14.38, y = 0.08 .. 3.88)
  curtainWallU(14.38, 1, 0.08, 3.88, -27.52, -10.52, {
    bay: 1.70,
    glassCol: C.glassDark,
    glow: 0.66,
    transoms: [2.85],
    backingDepth: 0.25,
  });
  // Light-grey square columns along North Wing ground arcade (u = +15.05)
  for (const cv of [-26.2, -21.6, -17.0, -12.4]) {
    box(14.80, 15.24, 0.08, 3.90, cv - 0.22, cv + 0.22, C.colGrey);
  }

  // Recessed 2nd-floor 3-pane glass corner bay directly north of the Atrium (v = -13.30 .. -10.65)
  curtainWallU(15.26, 1, 4.65, 8.85, -13.30, -10.65, {
    bay: 0.88,
    glassCol: C.glass,
    glow: 0.78,
    transoms: [5.55],
    backingDepth: 0.25,
  });
  // Column 1 (aligned right above the 2nd-floor corner bay on Floor 3)
  slitWindowE(15.22, -11.95, 1.05, 9.65, 13.55, 0.60);

  // Columns 2..5: 4 rhythmic vertical recessed slit-window columns across the North-East cream wall
  // (Floor 2 slits are slimmer than Floor 3 slits, matching rcm-swc-2.jpg & Fin-11-lg.jpg!)
  const northSlitVs = [-15.20, -18.60, -22.00, -25.45];
  for (const sv of northSlitVs) {
    slitWindowE(15.22, sv, 0.64, 4.75, 8.65, 0.56);   // Floor 2 narrow vertical slit + silver blade fin
    slitWindowE(15.22, sv, 1.08, 9.65, 13.55, 0.62);  // Floor 3 wider vertical slit + silver blade fin
  }

  // Subtle horizontal concrete panel joint score lines on cream wall
  box(15.20, 15.25, 9.10, 9.16, -27.55, -10.52, C.creamShade);
  box(15.20, 15.25, 13.90, 13.96, -27.55, -10.52, C.creamShade);

  // ============================================================================
  // 5. ZONE C: MID-EAST MODULAR SILVER & CHARCOAL STAIR TOWER
  //    Footprint [4]->[5]->[6]->[7]: v = -2.55 .. +1.96, u = +11.60 .. +15.48
  //    Matches Fin-11-lg.jpg & SJSU-05-lg: offset charcoal panels on north column
  //    of East face and mid-band on South return!
  // ============================================================================
  const H_MID_TOWER = 15.45;
  box(11.60, 15.48, 0.08, H_MID_TOWER, -2.55, 1.96, C.silver);
  box(11.54, 15.56, H_MID_TOWER, H_MID_TOWER + 0.15, -2.60, 2.02, C.silverDark);
  // East face (+u = 15.48): staggered charcoal accent panels on the North half (v = -2.55 .. -0.28)
  box(15.47, 15.535, 0.12, 4.45, -2.55, -0.28, C.slateBand);
  box(15.47, 15.535, 9.05, 11.25, -2.55, -0.28, C.slateBand);
  // South return face (+v = 1.96, u = 11.88 .. 15.48): charcoal horizontal band at mid-height
  box(11.88, 15.535, 9.05, 11.25, 1.95, 2.015, C.slateBand);
  box(11.88, 15.535, 0.12, 4.45, 1.95, 2.015, C.slateBand);
  // Crisp modular panel seam grooves on East & South faces
  for (let y = 2.25; y < H_MID_TOWER - 0.4; y += 2.25) {
    box(15.47, 15.52, y - 0.03, y + 0.03, -2.55, 1.96, C.silverDark);
    box(11.88, 15.48, y - 0.03, y + 0.03, 1.95, 2.00, C.silverDark);
  }
  box(15.47, 15.54, 0.12, H_MID_TOWER - 0.05, -0.32, -0.24, C.silverDark);
  box(13.65, 13.73, 0.12, H_MID_TOWER - 0.05, 1.95, 2.02, C.silverDark);

  // ============================================================================
  // 6. ZONE D: SOUTH-CENTRAL RECESSED GLASS WING (East facade, v = +1.96 .. +17.65)
  //    Footprint [7]->[8]: East face at u = +11.90 (SJSUWellness-01-Masthead.jpg)
  // ============================================================================
  // Ground-floor recessed glazed arcade (u = +10.88, y = 0.08 .. 3.92)
  curtainWallU(10.88, 1, 0.08, 3.92, 2.02, 17.60, {
    bay: 1.56,
    glassCol: C.glassDark,
    glow: 0.65,
    transoms: [2.90],
    backingDepth: 0.25,
  });
  // Crimson interior transom accent above ground storefront doors & dark soffit under 2F overhang
  box(10.87, 10.97, 2.86, 3.04, 2.02, 17.60, C.crimson);
  box(10.84, 11.95, 3.85, 4.00, 1.98, 17.64, C.crimsonDark);
  // Square light-grey columns supporting 2nd-floor edge along u = +11.68
  for (const cv of [3.5, 8.2, 12.9, 17.2]) {
    box(11.42, 11.92, 0.08, 3.92, cv - 0.25, cv + 0.25, C.colGrey);
  }

  // 2nd Floor curtain wall (u = +11.88, y = 4.56 .. 8.96) framed by crimson spandrel bands
  box(11.55, 12.06, 4.00, 4.56, 1.98, 17.64, C.crimson);
  curtainWallU(11.88, 1, 4.56, 8.96, 2.00, 17.62, {
    bay: 1.56,
    glassCol: C.glass,
    glow: 0.82,
    transoms: [5.48],
    backingDepth: 0.35,
  });
  box(11.55, 12.06, 8.96, 9.48, 1.98, 17.64, C.crimson);

  // 3rd Floor curtain wall (u = +11.88, y = 9.48 .. 13.52) + cream upper parapet
  curtainWallU(11.88, 1, 9.48, 13.52, 2.00, 17.62, {
    bay: 1.56,
    glassCol: C.glass,
    glow: 0.80,
    transoms: [10.40],
    backingDepth: 0.35,
  });
  box(11.55, 12.02, 13.52, 13.76, 1.98, 17.64, C.crimson);
  box(11.52, 11.98, 13.76, H_PARAPET, 1.98, 17.64, C.cream);
  box(11.48, 12.04, H_PARAPET, H_PARAPET + 0.13, 1.98, 17.64, C.coping);

  // ============================================================================
  // 7. ZONE E: SE CANTILEVERED RED-AND-GLASS CORNER PAVILION
  //    Verified by Fin-04-xlg.jpg, SJSU-05-lg, Masthead & LiDAR:
  //    u = +7.78 .. +13.70 (4 glass panes on South!), v = +17.65 .. +29.35 (8 glass panes on East!)
  //    Meets the tall SE-South grey stair tower cleanly at u = +7.75 (tower projects 1.27 m further south).
  // ============================================================================
  // 7a. Floor 1: Deeply recessed glazed ground arcade (u = +11.45, v = +27.55)
  box(7.76, 13.65, 0.02, 0.10, 17.65, 29.40, C.concrete);
  // Recessed South storefront (v = +27.55, u = +7.78 .. +11.45)
  curtainWallV(27.55, 1, 0.10, 4.00, 7.78, 11.45, {
    bay: 1.22,
    glassCol: C.glassDark,
    glow: 0.68,
    transoms: [2.95],
    backingDepth: 0.25,
    doubleDoor: [8.85, 10.60, 2.95],
  });
  box(7.78, 11.45, 2.90, 3.08, 27.54, 27.64, C.crimson); // crimson transom header bar (Fin-04-xlg!)
  // Recessed East storefront (u = +11.45, v = +17.65 .. +27.55) with white double entry doors
  curtainWallU(11.45, 1, 0.10, 4.00, 17.65, 27.55, {
    bay: 1.42,
    glassCol: C.glassDark,
    glow: 0.68,
    transoms: [2.95],
    backingDepth: 0.25,
    doubleDoor: [21.30, 23.35, 2.95],
  });
  box(11.44, 11.54, 2.90, 3.08, 17.65, 27.55, C.crimson);
  // Corner mullion post where recessed East & South storefronts meet
  box(11.35, 11.55, 0.10, 4.00, 27.45, 27.65, C.mullion);
  // Square light-grey structural columns tucked back near the recessed storefront (Fin-04-xlg & SJSU-05-lg!)
  // Kept clear of the East double entry doors (v = 21.30..23.35)
  const arcadeCols = [
    [11.95, 27.60], // SE corner structural column (2nd floor cantilevers 1.75 m past it on East & South!)
    [11.95, 19.40], // East mid-north column cleanly framing the double doors (matching SJSU-05-lg!)
  ];
  for (const [cu, cv] of arcadeCols) {
    box(cu - 0.27, cu + 0.27, 0.08, 4.04, cv - 0.27, cv + 0.27, C.colGrey);
  }

  // 7b. Floor 2: Cantilevered Crimson-Red Framed Glass Box (y = 4.00 .. 9.60)
  // Projects u = +7.78 .. +13.70, v = +17.65 .. +29.35 (starts 3 cm outside grey tower East face u = 7.75!)
  box(7.78, 13.70, 4.00, 4.18, 17.65, 29.35, C.crimsonDark); // deep crimson underside soffit
  box(7.78, 13.70, 4.18, 4.82, 17.65, 29.35, C.crimson);     // bold crimson bottom fascia
  // Interior opaque backing core inside 2nd-floor box (inset 0.45 m behind glass)
  box(7.80, 13.10, 4.82, 8.95, 18.20, 28.80, C.glassDark);
  box(7.78, 13.70, 8.95, 9.56, 17.65, 29.35, C.crimson);     // bold crimson top fascia
  box(7.78, 13.74, 9.56, 9.62, 17.63, 29.39, C.crimsonTrim); // top edge trim

  // Vertical crimson end-frame cheeks strictly between bottom & top horizontal fascias (zero coplanar overlap!)
  // West end cheek abutting the SE-South grey tower (u = 7.78 .. 8.32, v = 27.55 .. 29.35)
  box(7.78, 8.32, 4.82, 8.95, 27.55, 29.35, C.crimson);
  // North end cheek on East step-out (v = 17.65 .. 18.38, u = 11.88 .. 13.70)
  box(11.88, 13.70, 4.82, 8.95, 17.65, 18.38, C.crimson);

  // Wrapping All-Glass SE Corner Curtain Wall (8 panes East x 4 panes South; slim silver corner mullion!)
  curtainWallU(13.58, 1, 4.82, 8.95, 18.38, 29.24, {
    bay: 1.36, // 8 panes across 10.86 m
    glassCol: C.glass,
    glow: 0.88,
    transoms: [5.68, 8.45],
    backingDepth: 0.42,
  });
  curtainWallV(29.24, 1, 4.82, 8.95, 8.32, 13.58, {
    bay: 1.32, // 4 panes across 5.26 m
    glassCol: C.glass,
    glow: 0.88,
    transoms: [5.68, 8.45],
    backingDepth: 0.42,
  });
  // Crisp silver-aluminum SE corner mullion
  box(13.50, 13.66, 4.80, 8.97, 29.16, 29.32, C.mullion);

  // 7c. Floor 3: Recessed Open-Air Terrace + Glass Balustrade + Cantilevered Crimson Roof Canopy
  box(7.80, 13.58, 9.54, 9.66, 17.75, 29.26, C.concrete);
  // East glass balustrade (u = +13.58, v = +17.76 .. +29.26)
  box(13.54, 13.60, 9.66, 10.74, 17.76, 29.26, C.glassRail);
  box(13.52, 13.64, 10.72, 10.81, 17.74, 29.30, C.mullion);
  for (let rv = 17.80; rv <= 29.24; rv += 1.43) {
    box(13.52, 13.62, 9.64, 10.76, rv - 0.032, rv + 0.032, C.mullion);
  }
  // South glass balustrade (v = +29.26, u = +7.80 .. +13.58)
  box(7.80, 13.58, 9.66, 10.74, 29.22, 29.28, C.glassRail);
  box(7.78, 13.64, 10.72, 10.81, 29.20, 29.32, C.mullion);
  for (let ru = 8.10; ru <= 13.55; ru += 1.36) {
    box(ru - 0.032, ru + 0.032, 9.64, 10.76, 29.20, 29.30, C.mullion);
  }
  // Short North return balustrade (v = +17.76, u = +11.88 .. +13.56)
  box(11.88, 13.56, 9.66, 10.74, 17.74, 17.80, C.glassRail);
  box(11.86, 13.60, 10.72, 10.81, 17.72, 17.82, C.mullion);

  // Recessed 3rd-floor curtain walls (u = +11.78, v = +27.58)
  curtainWallU(11.78, 1, 9.64, 13.60, 17.65, 27.58, {
    bay: 1.42,
    glassCol: C.glass,
    glow: 0.80,
    transoms: [12.65],
    backingDepth: 0.30,
  });
  curtainWallV(27.58, 1, 9.64, 13.60, 7.78, 11.78, {
    bay: 1.33,
    glassCol: C.glass,
    glow: 0.80,
    transoms: [12.65],
    backingDepth: 0.30,
  });
  // Corner mullion & transition mullion at v = 17.65
  box(11.70, 11.86, 9.64, 13.60, 27.50, 27.66, C.mullion);
  box(11.74, 11.94, 9.62, 13.62, 17.60, 17.74, C.mullion);

  // Projecting Crimson-Red Overhanging Roof Canopy over 3rd-floor terrace (L-shaped so inner main roof deck stays TPO grey!)
  // East terrace overhang arm (u = 11.50 .. 13.68, v = 17.65 .. 29.32)
  box(11.50, 13.68, 13.60, 13.74, 17.65, 29.32, C.crimsonDark);
  box(11.50, 13.68, 13.74, 14.20, 17.65, 29.32, C.crimson);
  box(11.50, 13.72, 14.20, 14.28, 17.63, 29.36, C.crimsonTrim);
  // South terrace overhang arm (u = 7.78 .. 11.50, v = 27.38 .. 29.32)
  box(7.78, 11.50, 13.60, 13.74, 27.38, 29.32, C.crimsonDark);
  box(7.78, 11.50, 13.74, 14.20, 27.38, 29.32, C.crimson);
  box(7.78, 11.50, 14.20, 14.28, 27.38, 29.36, C.crimsonTrim);

  // Recessed warm cream upper roof parapet walls (thin 0.44 m perimeter walls so main roof deck continues flush inside!)
  box(7.78, 11.55, H_ROOF - 0.02, H_ROOF + 0.08, 17.65, 27.45, C.roof);
  box(11.50, 11.94, 14.20, H_PARAPET, 17.65, 27.82, C.cream);
  box(11.46, 12.00, H_PARAPET, H_PARAPET + 0.13, 17.65, 27.88, C.coping);
  box(7.78, 11.50, 14.20, H_PARAPET, 27.38, 27.82, C.cream);
  box(7.78, 11.50, H_PARAPET, H_PARAPET + 0.13, 27.34, 27.88, C.coping);

  // ============================================================================
  // 8. ZONE F: TALL SE-SOUTH HORIZONTALLY STRIPED SILVER-GREY STAIR TOWER
  //    Verified by LiDAR (h = 17.35 m at u = +0.85..+7.75, v = +25.20..+30.62),
  //    Fin-04-xlg.jpg, SJSU-05-lg, Masthead & wellness-plaza-palms.jpg!
  //    Projects 3.34 m south of SW cream wing and 1.27 m south of SE red cantilever.
  // ============================================================================
  const H_SE_TOWER = 17.35;
  const tu0 = 0.85, tu1 = 7.75, tv0 = 25.20, tv1 = 30.62;
  // Main silver-grey shaft + perimeter parapet rim with recessed TPO flat roof cap (wellness-plaza-palms.jpg)
  const tRim = 0.36;
  box(tu0, tu1, 0.08, H_SE_TOWER - 0.26, tv0, tv1, C.silver);
  box(tu0 + tRim, tu1 - tRim, H_SE_TOWER - 0.28, H_SE_TOWER - 0.18, tv0 + tRim, tv1 - tRim, C.roof);
  box(tu0, tu0 + tRim, H_SE_TOWER - 0.26, H_SE_TOWER, tv0, tv1, C.silver);
  box(tu1 - tRim, tu1, H_SE_TOWER - 0.26, H_SE_TOWER, tv0, tv1, C.silver);
  box(tu0 + tRim, tu1 - tRim, H_SE_TOWER - 0.26, H_SE_TOWER, tv0, tv0 + tRim, C.silver);
  box(tu0 + tRim, tu1 - tRim, H_SE_TOWER - 0.26, H_SE_TOWER, tv1 - tRim, tv1, C.silver);
  // Crisp coping strips along the 4 top parapet edges
  box(tu0 - 0.06, tu0 + tRim + 0.04, H_SE_TOWER, H_SE_TOWER + 0.14, tv0 - 0.06, tv1 + 0.06, C.silverDark);
  box(tu1 - tRim - 0.04, tu1 + 0.06, H_SE_TOWER, H_SE_TOWER + 0.14, tv0 - 0.06, tv1 + 0.06, C.silverDark);
  box(tu0 + tRim, tu1 - tRim, H_SE_TOWER, H_SE_TOWER + 0.14, tv0 - 0.06, tv0 + tRim + 0.04, C.silverDark);
  box(tu0 + tRim, tu1 - tRim, H_SE_TOWER, H_SE_TOWER + 0.14, tv1 - tRim - 0.04, tv1 + 0.06, C.silverDark);

  // Two signature dark charcoal-slate bands wrapping South, West (exposed v=27.28..30.62), & East (exposed!)
  // Band heights calibrated directly from crop-fin04-left.jpg & crop-05-left.jpg:
  //   Lower band: y = 3.45 .. 5.25  (just below/behind 2nd-floor red fascia)
  //   Upper band: y = 11.15 .. 13.00 (at 3rd-floor terrace/canopy level, leaving a tall silver crown above!)
  const pB = 0.055;
  for (const [by0, by1] of [[3.45, 5.25], [11.15, 13.00]]) {
    // South face (+v = tv1)
    box(tu0 - pB, tu1 + pB, by0, by1, tv1 - 0.01, tv1 + pB, C.slateBand);
    // West exposed face (-u = tu0, v = 27.28 .. tv1)
    box(tu0 - pB, tu0 + 0.01, by0, by1, 27.28, tv1 + pB, C.slateBand);
    // East face (+u = tu1): only where exposed south of red 2F box (v = 29.35..tv1) or above 2F/in terrace
    const evStart = by0 > 9.6 ? 27.55 : 29.35;
    box(tu1 - 0.01, tu1 + pB, by0, by1, evStart, tv1 + pB, C.slateBand);
  }
  // Modular panel seam lines on South, exposed West, and exposed East faces
  for (const sy of [1.80, 7.15, 9.15, 14.95, 16.20]) {
    box(tu0, tu1, sy - 0.03, sy + 0.03, tv1 - 0.01, tv1 + 0.04, C.silverDark);
    box(tu0 - 0.04, tu0 + 0.01, sy - 0.03, sy + 0.03, 27.28, tv1, C.silverDark);
    const evStart = sy > 14.3 ? tv0 : (sy > 9.6 ? 27.55 : 29.35);
    box(tu1 - 0.01, tu1 + 0.04, sy - 0.03, sy + 0.03, evStart, tv1, C.silverDark);
  }
  // Vertical panel seams on South & East faces
  box(4.60, 4.67, 0.12, H_SE_TOWER - 0.05, tv1 - 0.01, tv1 + 0.05, C.silverDark);
  box(tu1 - 0.01, tu1 + 0.05, 0.12, H_SE_TOWER - 0.05, 29.40, 29.47, C.silverDark);

  // Tall narrow silver-framed vertical stair-light glass slot on SOUTH face (crop-fin04-left.jpg & crop-overhead-se.jpg!)
  const slotU = 2.65;
  box(slotU - 0.34, slotU + 0.34, 1.50, 14.80, tv1 - 0.01, tv1 + 0.10, C.mullion);
  box(slotU - 0.22, slotU + 0.22, 1.62, 14.68, tv1 + 0.04, tv1 + 0.12, C.glass, 0.68);
  // Two horizontal silver spandrel bars dividing the tall vertical slot into 3 floor tiers (crop-fin04-left.jpg!)
  box(slotU - 0.34, slotU + 0.34, 4.10, 4.65, tv1 + 0.02, tv1 + 0.13, C.mullion);
  box(slotU - 0.34, slotU + 0.34, 9.10, 9.65, tv1 + 0.02, tv1 + 0.13, C.mullion);

  // Ground-level white double exit door on EAST face of SE tower (u = 7.75, v = 27.95..29.65),
  // tucked under the cantilevered red 2nd-floor soffit (crop-fin04-left.jpg & crop-05-left.jpg!)
  box(tu1 - 0.01, tu1 + 0.08, 0.08, 2.86, 27.95, 29.65, C.glassDark, 0.35);
  box(tu1 + 0.02, tu1 + 0.10, 0.08, 2.86, 27.92, 28.08, C.doorWhite);
  box(tu1 + 0.02, tu1 + 0.10, 0.08, 2.86, 29.52, 29.68, C.doorWhite);
  box(tu1 + 0.02, tu1 + 0.10, 0.08, 2.86, 28.75, 28.86, C.doorWhite);
  box(tu1 + 0.02, tu1 + 0.10, 2.74, 2.90, 27.92, 29.68, C.doorWhite);
  box(tu1 + 0.02, tu1 + 0.10, 0.08, 0.32, 27.95, 29.65, C.doorWhite);
  box(tu1 + 0.02, tu1 + 0.10, 1.05, 1.18, 28.08, 29.52, C.doorWhite);
  box(tu1 - 0.01, tu1 + 0.10, 2.90, 3.12, 27.85, 29.75, C.crimson); // matching crimson header strip above door

  // ============================================================================
  // 9. ZONE G: SOUTH-WEST CREAM WING (u = -16.50 .. +0.84, v = +27.28)
  //    Verified by Fin-04-xlg.jpg (far left), student-wellness-center.jpg,
  //    wellness-plaza-palms.jpg & LiDAR (flat 14.90 m parapet + 4.5 m red canopy)!
  // ============================================================================
  // Continuous projecting crimson horizontal canopy at Floor 1/2 (v = 27.28 .. 28.25, y = 3.88 .. 4.44)
  box(-16.55, 0.84, 3.88, 3.99, 26.65, 28.25, C.crimsonDark);
  box(-16.55, 0.84, 3.99, 4.42, 26.65, 28.25, C.crimson);
  box(-16.58, 0.84, 4.42, 4.48, 26.65, 28.29, C.crimsonTrim);
  // Recessed dark ground-floor storefront beneath the SW crimson canopy
  curtainWallV(26.70, 1, 0.08, 3.88, -15.40, 0.40, {
    bay: 1.75,
    glassCol: C.glassDark,
    glow: 0.56,
    transoms: [2.85],
    backingDepth: 0.20,
  });
  // 5 rhythmic vertical recessed slit-window columns with tall vertical silver sunshade fins (Fin-04-xlg & overhead)
  for (const su of [-14.2, -11.0, -7.8, -4.6, -1.4]) {
    slitWindowS(27.28, su, 0.86, 4.75, 8.65, 0.52);
    slitWindowS(27.28, su, 0.96, 9.65, 13.55, 0.54);
  }
  box(-16.50, 0.84, 9.10, 9.16, 27.26, 27.31, C.creamShade);

  // ============================================================================
  // 10. ZONE H: WEST & NORTH ELEVATIONS (Overhead illustrations + LiDAR verified)
  //     NO NW grey tower! Warm cream concrete with rhythmic vertical windows,
  //     silver vertical fins, slim crimson belt & projecting West/North canopies.
  // ============================================================================
  // 10a. West Facade — SW Cream Wing ([13]->[14], u = -16.50, v = -0.92 .. +27.28)
  // Slim continuous crimson horizontal belt/canopy edge above Floor 1
  box(-16.95, -16.48, 3.92, 4.40, -0.92, 27.30, C.crimson);
  box(-16.95, -16.48, 3.84, 3.92, -0.92, 27.30, C.crimsonDark);
  // Projecting crimson canopy at the West step-out entrance/exit (v = -0.92 .. +4.80, confirmed by overhead & LiDAR!)
  box(-17.95, -16.48, 3.86, 3.98, -0.92, 4.80, C.crimsonDark);
  box(-17.95, -16.48, 3.98, 4.44, -0.92, 4.80, C.crimson);
  box(-17.99, -16.48, 4.44, 4.50, -0.95, 4.84, C.crimsonTrim);
  // Ground-floor glazing along SW-West wall
  curtainWallU(-16.54, -1, 0.55, 3.76, 0.40, 25.80, {
    bay: 2.10,
    glassCol: C.glassDark,
    glow: 0.48,
    backingDepth: 0.16,
  });
  // Rhythmic vertical slit windows + vertical silver sunshades along Floors 2 & 3 (student-wellness-center.jpg)
  for (let sv = 1.6; sv <= 25.0; sv += 3.30) {
    slitWindowW(-16.50, sv, 0.92, 4.75, 8.65, 0.44);
    slitWindowW(-16.50, sv, 0.98, 9.65, 13.55, 0.44);
  }
  box(-16.55, -16.49, 9.10, 9.16, -0.92, 27.28, C.creamShade);

  // West Step-In Return ([14]->[15], v = -0.92, u = -16.50 .. -13.38)
  box(-16.56, -13.36, 3.92, 4.40, -1.08, -0.90, C.crimson);

  // 10b. West Facade — NW Cream Wing ([15]->[16], u = -13.38, v = -30.45 .. -0.92)
  box(-13.85, -13.36, 3.92, 4.40, -30.45, -0.92, C.crimson);
  box(-13.85, -13.36, 3.84, 3.92, -30.45, -0.92, C.crimsonDark);
  // Secondary projecting crimson canopy near NW end (visible in student-wellness-center.jpg)
  box(-14.65, -13.36, 3.86, 3.98, -25.80, -19.60, C.crimsonDark);
  box(-14.65, -13.36, 3.98, 4.44, -25.80, -19.60, C.crimson);
  curtainWallU(-13.42, -1, 0.55, 3.76, -29.00, -2.20, {
    bay: 2.20,
    glassCol: C.glassDark,
    glow: 0.46,
    backingDepth: 0.16,
  });
  for (let sv = -28.0; sv <= -3.2; sv += 3.50) {
    slitWindowW(-13.38, sv, 0.92, 4.75, 8.65, 0.44);
    slitWindowW(-13.38, sv, 0.98, 9.65, 13.55, 0.44);
  }
  box(-13.43, -13.37, 9.10, 9.16, -30.45, -0.92, C.creamShade);

  // 10c. North Facade ([16]->[17], v = -30.45, u = -13.38 .. +16.05)
  // Continuous projecting crimson canopy along full North facade (LiDAR h=4.6 m along v=-31..-29!)
  box(-13.44, 16.12, 3.86, 3.98, -31.55, -30.42, C.crimsonDark);
  box(-13.44, 16.12, 3.98, 4.46, -31.55, -30.42, C.crimson);
  box(-13.48, 16.16, 4.46, 4.52, -31.59, -30.42, C.crimsonTrim);
  curtainWallV(-30.48, -1, 0.55, 3.76, -12.00, 14.20, {
    bay: 2.15,
    glassCol: C.glassDark,
    glow: 0.50,
    backingDepth: 0.16,
  });
  for (const su of [-11.0, -7.4, -3.8, -0.2, 3.4, 7.0, 10.6, 14.0]) {
    slitWindowN(-30.45, su, 0.88, 4.75, 8.65, 0.40);
    slitWindowN(-30.45, su, 0.98, 9.65, 13.55, 0.40);
  }
  box(-13.38, 15.22, 9.10, 9.16, -30.50, -30.44, C.creamShade);

  // ============================================================================
  // 11. ROOFTOP MECHANICAL SCREEN WELL (LiDAR + ConXtech) & SOLAR PANEL ARRAYS
  //     (student-wellness-center.jpg & wellness-plaza-palms.jpg)
  // ============================================================================
  // 11a. Central Open-Top Louvered Mechanical Screen Well (u = -6.8 .. +2.8, v = -22.2 .. +20.4)
  //      LiDAR confirms perimeter screen walls at ~16.95 m (hidden from 7th St Paseo by 14.9 m parapet!)
  const mwU0 = -6.80, mwU1 = 2.80, mwV0 = -22.20, mwV1 = 20.40;
  const mwY0 = H_ROOF + 0.04, mwY1 = 16.90;
  const mwT = 0.28;
  // 4 perimeter screen walls (open center!)
  box(mwU0, mwU0 + mwT, mwY0, mwY1, mwV0, mwV1, C.mech);
  box(mwU1 - mwT, mwU1, mwY0, mwY1, mwV0, mwV1, C.mech);
  box(mwU0 + mwT, mwU1 - mwT, mwY0, mwY1, mwV0, mwV0 + mwT, C.mech);
  box(mwU0 + mwT, mwU1 - mwT, mwY0, mwY1, mwV1 - mwT, mwV1, C.mech);
  // Crisp coping rim around screen well top
  box(mwU0 - 0.06, mwU0 + mwT + 0.06, mwY1, mwY1 + 0.12, mwV0 - 0.06, mwV1 + 0.06, C.silverDark);
  box(mwU1 - mwT - 0.06, mwU1 + 0.06, mwY1, mwY1 + 0.12, mwV0 - 0.06, mwV1 + 0.06, C.silverDark);
  box(mwU0 + mwT, mwU1 - mwT, mwY1, mwY1 + 0.12, mwV0 - 0.06, mwV0 + mwT + 0.06, C.silverDark);
  box(mwU0 + mwT, mwU1 - mwT, mwY1, mwY1 + 0.12, mwV1 - mwT - 0.06, mwV1 + 0.06, C.silverDark);
  // Horizontal louver shadow bands along the outer faces of the screen walls
  for (const ly of [14.85, 15.85]) {
    box(mwU0 - 0.04, mwU0 + 0.01, ly - 0.12, ly + 0.12, mwV0, mwV1, C.mechDark);
    box(mwU1 - 0.01, mwU1 + 0.04, ly - 0.12, ly + 0.12, mwV0, mwV1, C.mechDark);
    box(mwU0, mwU1, ly - 0.12, ly + 0.12, mwV0 - 0.04, mwV0 + 0.01, C.mechDark);
    box(mwU0, mwU1, ly - 0.12, ly + 0.12, mwV1 - 0.01, mwV1 + 0.04, C.mechDark);
  }
  // Compact HVAC air-handling units tucked inside the open mechanical well
  box(-5.40, 1.40, mwY0, 16.05, -18.50, -9.20, C.mechDark);
  box(-5.20, 1.20, 16.05, 16.35, -18.20, -9.50, C.silver);
  box(-5.40, 1.40, mwY0, 15.95, 5.50, 16.20, C.mechDark);
  box(-5.20, 1.20, 15.95, 16.25, 5.80, 15.90, C.silver);
  box(-4.20, -0.40, mwY0, 15.60, -4.60, 1.40, C.mechDark);

  // 11b. Three Rooftop Photovoltaic Solar Panel Arrays (student-wellness-center.jpg & wellness-plaza-palms.jpg!)
  const yRoof = H_ROOF + 0.08;
  // NE array (north of East red atrium penthouse, east of mechanical screen)
  solarBank(6.40, 13.00, -27.20, -14.20, yRoof, 5, 2);
  // NW array (long strip along NW roof edge, west of mechanical screen)
  solarBank(-12.10, -8.10, -27.20, -4.40, yRoof, 9, 2);
  // SW array (larger stepped block along SW roof edge, west of mechanical screen)
  solarBank(-15.10, -8.30, 1.60, 11.40, yRoof, 4, 3);
  solarBank(-15.10, -7.80, 11.80, 24.40, yRoof, 5, 4);

  // ============================================================================
  // 12. LOW CONCRETE SEAT-WALL PLANTERS & TRIMMED SHRUBS (East 7th St Paseo)
  //     Kept tightly inside recessed bays so all walkways & doors stay clear.
  // ============================================================================
  function planterBed(u0, u1, v0, v1, wallH = 0.50, shrubH = 1.00) {
    box(u0, u1, -0.45, wallH, v0, v1, C.concrete);
    box(u0 - 0.04, u1 + 0.04, wallH - 0.07, wallH + 0.03, v0 - 0.04, v1 + 0.04, C.creamShade);
    const pad = 0.12;
    if (u1 - u0 > 0.35 && v1 - v0 > 0.35) {
      box(u0 + pad, u1 - pad, wallH - 0.04, shrubH - 0.14, v0 + pad, v1 - pad, C.shrub);
      box(u0 + pad + 0.06, u1 - pad - 0.06, shrubH - 0.14, shrubH, v0 + pad + 0.06, v1 - pad - 0.06, C.shrubLight);
    }
  }
  // Planter tucked neatly inside recessed South-Central East bay (u = 12.10..13.20, v = 2.60..16.95)
  planterBed(12.10, 13.20, 2.60, 16.95, 0.50, 1.02);
  // Planter along North-East wing (inside the u = 16.4 atrium projection line)
  planterBed(15.32, 16.25, -26.80, -14.40, 0.48, 0.94);

  // ============================================================================
  // 13. MERGE ALL PARTS INTO ONE SINGLE MESH (1 DRAW CALL, NON-INDEXED)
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
