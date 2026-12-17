// landmarks/spartan_rose_garden.js: Standalone SJSU landmark combining:
//
// 1. Spartan Rose Garden & Historic 1881 SJSU Normal School / Tower Bell Monument inside the exact
//    OSM polygon [[-158.0,-58.0],[-181.9,-44.5],[-191.9,-62.1],[-168.0,-75.6]] centered at
//    (-174.95, -60.05) and aligned to the SJSU campus grid angle (-0.515 rad):
//    - Continuous perimeter trimmed green boxwood hedge wall (#4a6e37 / #557a3f, h = 1.05 m,
//      thickness = 0.72 m) framing all 4 outer sides (u = ±11.6 m, v = ±7.8 m) with clean 3.0 m
//      open walking entrances on the SE, SW, and NE sides.
//    - Off-white square Peace Pole (0.15 x 0.15 x 2.35 m, #ecebe4) with subtle dark vertical
//      inscription bands and a tiny circular mulch ring standing on the lawn just outside the
//      south/SE hedge opening (u = 1.8, v = 9.6).
//    - Generous open light-concrete walking courtyard (u = -10.8..10.8, v = -7.0..7.0) with flush
//      entrance aprons, central stone accent rings, and scored concrete walkway inlay bands.
//    - Perimeter rose beds (~1.2 m deep) tucked neatly inside along the inner NW, NE, SW, and SE
//      hedge walls (stopping cleanly at the entrance gaps) planted with leafy rose bushes topped
//      with red (#c83442), rose-pink (#e37591), cream (#f2e2c4), and golden-yellow (#e8b83a) blooms.
//    - Historic 1881 SJSU Normal School / Tower Bell Monument at (0, 0): stepped brick-and-limestone
//      pedestal, twin dark-bronze/timber A-frame yoke, cast dark-bronze bell, clapper, plaque, and
//      warm night uplights (glow = 0.85).
//    - 2 mature spreading leafy shade trees inside the garden courtyard ((-5.5, -3.8) & (5.2, -3.2)),
//      4 classic dark-wood & wrought-iron park benches tucked in the 4 inner corners facing inward,
//      and 4 low warm-lit garden bollards.
//
// 2. Morris Dailey Auditorium (MDA) North Square Magnolia Tree Planter at (-183.3, -32.8) &
//    North Plaza Boxwood Hedge Bed at (-189.5, -40.5) (preserved intact).
//
// Merged into ONE non-indexed BufferGeometry Mesh (1 draw call, <= 10,000 tris, 0 NaNs).
// Collision covers the perimeter hedge segments (with clear 3 m openings at SE, SW, and NE),
// central Bell pedestal (2.4 x 2.4 m), and MDA magnolia planter (4.3 x 4.3 m).

const ROSE_CX = -174.95;
const ROSE_CZ = -60.05;
const GRID_T  = -0.515; // SJSU campus grid angle along [-191.9,-62.1] -> [-168.0,-75.6]

const MDA_PLANTER_XZ = [-183.3, -32.8];
const MDA_HEDGE_XZ   = [-189.5, -40.5];

export default function spartanRoseGarden({ THREE, heightAt, palette, paint, mergeGeometries, material }) {
  const y0 = heightAt ? heightAt(ROSE_CX, ROSE_CZ) : 0;

  // With mesh.rotation.y = rotY = -GRID_T (+0.515 rad):
  //   world_x = ROSE_CX + u * cosR + v * sinR
  //   world_z = ROSE_CZ - u * sinR + v * cosR
  // Local +u runs ENE (NE side); local -u runs WSW (SW side);
  // Local +v runs SSE (SE side toward MDA / Tower Hall); local -v runs NNW (NW side).
  const rotY = -GRID_T;
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  const toXZ = (u, v) => [ROSE_CX + u * cosR + v * sinR, ROSE_CZ - u * sinR + v * cosR];
  const toUV = (wx, wz) => {
    const dx = wx - ROSE_CX;
    const dz = wz - ROSE_CZ;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };

  // Local ground elevation relative to y0 so elements sit cleanly on real terrain slope
  const gy = (u, v) => {
    if (!heightAt) return 0;
    const [wx, wz] = toXZ(u, v);
    const h = heightAt(wx, wz);
    return Number.isFinite(h) ? h - y0 : 0;
  };

  // Level courtyard terrace height slightly proud of the highest terrain corner (~+0.07 m at SW)
  // so grass never bleeds through the open concrete plaza, with sunk skirts on all outer edges.
  const yPlaza = 0.095;

  const C = {
    // Open courtyard plaza & walkways
    plaza: '#dbd5c9',
    plazaTrim: '#c5beb0',
    walk: '#e0dad0',
    walkCurb: '#c7c0b3',
    // Perimeter trimmed boxwood hedge wall
    hedgeBody: '#4a6e37',
    hedgeTop: '#557a3f',
    // White Peace Pole
    peaceWhite: '#ecebe4',
    peaceCap: '#dfded6',
    peaceInk: '#3d4247',
    // 1881 Historic Bell Monument
    brick: '#9c4f3c',
    brickDark: '#854030',
    limestone: '#dcd5c7',
    limestoneCap: '#e6e0d4',
    yokeDark: '#382c24',
    ironDark: '#26292e',
    bellBronze: '#5a4a3a',
    bellPatina: '#7a6449',
    plaqueBronze: '#68543f',
    plaqueRim: '#ba9563',
    uplight: '#ffe2a6',
    // Perimeter rose beds & blooms
    mulch: '#5a4636',
    roseLeaf: '#487836',
    roseLeafDark: '#3b662c',
    roseRed: '#c83442',
    rosePink: '#e37591',
    roseCream: '#f2e2c4',
    roseGold: '#e8b83a',
    // Courtyard shade trees
    treeBark: '#634f3f',
    treeBarkDark: '#504033',
    treeLeafDeep: '#365f29',
    treeLeafMid: '#457334',
    treeLeafBright: '#588941',
    // Classic dark-wood & wrought-iron park benches + garden bollards
    benchWood: '#6b3f24',
    benchWoodAlt: '#5c351e',
    benchIron: '#23272c',
    bollardBody: '#2b3036',
    bollardGlow: '#ffe5a8',
    // MDA Square Magnolia Planter, Southern Magnolia Tree & North Plaza Hedge
    boxwood: '#3c6b2f',
    boxwoodTop: '#4b7c3c',
    planterWall: '#d8d3c8',
    planterCap: '#e4dfd4',
    planterFoot: '#c4beb2',
    planterMulch: '#5c493a',
    magBark: '#6e5b4b',
    magBarkDark: '#5b4a3c',
    magLeafDeep: '#345c2a',
    magLeafMid: '#3f6b32',
    magLeafBright: '#4a7739',
    magBlossom: '#f5f0e2',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const ng = geo.index ? geo.toNonIndexed() : geo;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    parts.push(paint(ng, col, glow));
  };

  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(yA, yB), b1 = Math.max(yA, yB);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 0.004 || b1 - b0 < 0.004 || c1 - c0 < 0.004) return;
    push(
      new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2),
      col,
      glow
    );
  };

  const obox = (u, y, v, w, h, d, ry, col, glow = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(u, y, v);
    push(g, col, glow);
  };

  const cyl = (u, v, yA, yB, rTop, rBot, segs, col, glow = 0) => {
    const h = yB - yA;
    if (h < 0.004) return;
    push(new THREE.CylinderGeometry(rTop, rBot, h, segs).translate(u, (yA + yB) / 2, v), col, glow);
  };

  const UP = new THREE.Vector3(0, 1, 0);
  function limb(uA, yA, vA, uB, yB, vB, rBot, rTop, segs, col, glow = 0) {
    const dx = uB - uA, dy = yB - yA, dz = vB - vA;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    const g = new THREE.CylinderGeometry(rTop, rBot, len, segs);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(dx, dy, dz).normalize()));
    g.translate((uA + uB) / 2, (yA + yB) / 2, (vA + vB) / 2);
    push(g, col, glow);
  }

  function ringBandAt(cu, cv, rIn, rOut, yBot, yTop, segs, col, glow = 0) {
    const pos = [];
    const quad = (p0, p1, p2, p3) => { pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); };
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const ib0 = [cu + rIn * c0, yBot, cv + rIn * s0], ib1 = [cu + rIn * c1, yBot, cv + rIn * s1];
      const it0 = [cu + rIn * c0, yTop, cv + rIn * s0], it1 = [cu + rIn * c1, yTop, cv + rIn * s1];
      const ob0 = [cu + rOut * c0, yBot, cv + rOut * s0], ob1 = [cu + rOut * c1, yBot, cv + rOut * s1];
      const ot0 = [cu + rOut * c0, yTop, cv + rOut * s0], ot1 = [cu + rOut * c1, yTop, cv + rOut * s1];
      quad(ob1, ob0, ot0, ot1);
      quad(ib0, ib1, it1, it0);
      quad(ot0, it0, it1, ot1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, glow);
  }

  // Garden perimeter layout constants (centered at (0, 0), exact fit inside OSM polygon ±13.7 x ±10.1)
  const HEDGE_U = 11.60;
  const HEDGE_V = 7.80;
  const HEDGE_HT = 0.36; // half thickness -> 0.72 m thick hedge wall
  const U_OUT = HEDGE_U + HEDGE_HT; // 11.96
  const U_IN  = HEDGE_U - HEDGE_HT; // 11.24
  const V_OUT = HEDGE_V + HEDGE_HT; // 8.16
  const V_IN  = HEDGE_V - HEDGE_HT; // 7.44
  const GAP_H = 1.50;               // 3.0 m wide clear walking entrances on SE, SW, and NE sides

  const BED_D = 1.20;               // ~1.2 m deep perimeter rose mulch beds inside the hedge wall
  const U_BED = U_IN - BED_D;       // 10.04
  const V_BED = V_IN - BED_D;       // 6.24
  const CURB_W = 0.10;

  // ============================================================================
  // 1. OPEN SHADED PAVED COURTYARD PLAZA (u = -10.8..10.8, v = -7.0..7.0)
  //    & 3 OPEN WALKING ENTRANCE APRONS (SE, SW, NE)
  // ============================================================================
  // Generous light-concrete walking plaza inside the hedge wall, sunk -0.35 m below grade
  box(-10.80, 10.80, -0.35, yPlaza, -7.00, 7.00, C.plaza);

  // Subtle decorative stone inlay rings around the central 1881 Bell Monument
  ringBandAt(0, 0, 2.55, 2.86, yPlaza - 0.02, yPlaza + 0.014, 24, C.plazaTrim);
  ringBandAt(0, 0, 1.62, 1.84, yPlaza - 0.02, yPlaza + 0.014, 20, C.plazaTrim);

  // Subtle architectural scored concrete bands leading from central ring to the 3 open entrances
  box(-0.07, 0.07, yPlaza - 0.01, yPlaza + 0.010, 2.86, 6.98, C.plazaTrim);
  box(-10.78, -2.86, yPlaza - 0.01, yPlaza + 0.010, -0.07, 0.07, C.plazaTrim);
  box(2.86, 10.78, yPlaza - 0.01, yPlaza + 0.010, -0.07, 0.07, C.plazaTrim);

  // Flush concrete entrance aprons extending cleanly through the 3.0 m hedge openings
  // SE entrance apron (+v)
  box(-GAP_H, GAP_H, -0.35, yPlaza, 7.00, 9.25, C.walk);
  box(-GAP_H - 0.12, -GAP_H, -0.35, yPlaza + 0.014, V_OUT, 9.25, C.walkCurb);
  box(GAP_H, GAP_H + 0.12, -0.35, yPlaza + 0.014, V_OUT, 9.25, C.walkCurb);
  // SW entrance apron (-u)
  box(-12.90, -10.80, -0.35, yPlaza, -GAP_H, GAP_H, C.walk);
  box(-12.90, -U_OUT, -0.35, yPlaza + 0.014, -GAP_H - 0.12, -GAP_H, C.walkCurb);
  box(-12.90, -U_OUT, -0.35, yPlaza + 0.014, GAP_H, GAP_H + 0.12, C.walkCurb);
  // NE entrance apron (+u)
  box(10.80, 12.90, -0.35, yPlaza, -GAP_H, GAP_H, C.walk);
  box(U_OUT, 12.90, -0.35, yPlaza + 0.014, -GAP_H - 0.12, -GAP_H, C.walkCurb);
  box(U_OUT, 12.90, -0.35, yPlaza + 0.014, GAP_H, GAP_H + 0.12, C.walkCurb);

  // ============================================================================
  // 2. HISTORIC 1881 SJSU NORMAL SCHOOL / TOWER BELL MONUMENT AT (0, 0)
  //    Stepped brick & limestone pedestal (2.2 x 2.2 m, h = 0.85 m), twin
  //    dark-bronze/timber A-frame yoke (h = 2.5 m), cast dark-bronze bell,
  //    clapper, commemorative plaque, and warm night uplights (glow = 0.85).
  // ============================================================================
  {
    const yP = yPlaza; // plaza top
    // Stepped limestone base plinth (sunk below plaza)
    box(-1.18, 1.18, -0.35, yP + 0.16, -1.18, 1.18, C.limestone);
    // Heritage brick pedestal body (2.06 x 2.06 m)
    box(-1.03, 1.03, yP + 0.16, yP + 0.68, -1.03, 1.03, C.brick);
    // Subtle recessed brick course accents around pedestal
    box(-1.05, 1.05, yP + 0.32, yP + 0.37, -1.05, 1.05, C.brickDark);
    box(-1.05, 1.05, yP + 0.52, yP + 0.57, -1.05, 1.05, C.brickDark);
    // Dressed overhanging limestone pedestal cap (2.22 x 2.22 m, h = 0.80 m above plaza)
    const yCapTop = yP + 0.80;
    box(-1.11, 1.11, yP + 0.68, yCapTop, -1.11, 1.11, C.limestoneCap);
    // Upper mounting plinth block for the A-frame yoke
    box(-0.92, 0.92, yCapTop, yCapTop + 0.08, -0.62, 0.62, C.limestone);

    // Sturdy twin dark-bronze/timber A-frame yoke supports (rising h = 2.5 m above pedestal)
    const yYokeBase = yCapTop + 0.06;
    const yBeam     = yCapTop + 2.48;
    const yokeU     = 0.76;

    for (const sgn of [-1, 1]) {
      const xu = sgn * yokeU;
      // Cast-iron anchor shoes on pedestal top
      box(xu - 0.13, xu + 0.13, yYokeBase - 0.02, yYokeBase + 0.12, -0.54, -0.34, C.ironDark);
      box(xu - 0.13, xu + 0.13, yYokeBase - 0.02, yYokeBase + 0.12,  0.34,  0.54, C.ironDark);
      // Splayed front & back A-frame legs converging cleanly at top crossbeam
      limb(xu, yYokeBase + 0.06, -0.44, xu, yBeam, -0.05, 0.075, 0.062, 7, C.yokeDark);
      limb(xu, yYokeBase + 0.06,  0.44, xu, yBeam,  0.05, 0.075, 0.062, 7, C.yokeDark);
      // Horizontal mid-height A-frame tie brace & upper collar bracket
      box(xu - 0.055, xu + 0.055, yYokeBase + 0.92, yYokeBase + 1.04, -0.30, 0.30, C.ironDark);
      box(xu - 0.09, xu + 0.09, yBeam - 0.14, yBeam + 0.12, -0.14, 0.14, C.ironDark);
    }

    // Heavy horizontal top beam spanning the twin A-frames + decorative overhanging ends
    box(-yokeU - 0.24, yokeU + 0.24, yBeam - 0.09, yBeam + 0.11, -0.12, 0.12, C.yokeDark);
    box(-yokeU - 0.28, yokeU + 0.28, yBeam + 0.11, yBeam + 0.18, -0.15, 0.15, C.ironDark);

    // Cast-iron pivot axle & headstock cradle holding the historic 1881 bell
    const yPivot = yBeam - 0.26;
    limb(-yokeU, yPivot, 0, yokeU, yPivot, 0, 0.042, 0.042, 8, C.ironDark);
    box(-0.34, 0.34, yPivot - 0.09, yPivot + 0.12, -0.10, 0.10, C.ironDark);
    // Traditional cast-iron ringing wheel arc on east end of bell axle
    const wheel = new THREE.TorusGeometry(0.32, 0.024, 5, 14);
    wheel.rotateY(Math.PI / 2);
    wheel.translate(0.46, yPivot, 0);
    push(wheel, C.ironDark);

    // Sculpted cast dark-bronze historic 1881 bell (#5a4a3a) using smooth LatheGeometry profile
    const yBellLip = yP + 1.67;
    const bellProfile = [
      new THREE.Vector2(0.01, 0.98), // inner crown
      new THREE.Vector2(0.24, 0.55), // inner bell cavity
      new THREE.Vector2(0.43, 0.06), // inner lip bevel
      new THREE.Vector2(0.49, 0.00), // lip bottom edge
      new THREE.Vector2(0.53, 0.03), // outer lip
      new THREE.Vector2(0.48, 0.14), // sound bow flare
      new THREE.Vector2(0.36, 0.36), // lower waist flare
      new THREE.Vector2(0.29, 0.64), // mid concave waist
      new THREE.Vector2(0.26, 0.90), // upper waist
      new THREE.Vector2(0.24, 1.06), // shoulder
      new THREE.Vector2(0.16, 1.18), // crown cap
      new THREE.Vector2(0.01, 1.20), // crown top
    ];
    const bellGeo = new THREE.LatheGeometry(bellProfile, 18);
    bellGeo.translate(0, yBellLip, 0);
    push(bellGeo, C.bellBronze);

    // Subtle warm patina rim band & upper inscription collar on bell exterior (#7a6449)
    const bowBand = new THREE.TorusGeometry(0.485, 0.024, 6, 18);
    bowBand.rotateX(Math.PI / 2);
    bowBand.translate(0, yBellLip + 0.14, 0);
    push(bowBand, C.bellPatina);
    const crownBand = new THREE.TorusGeometry(0.255, 0.018, 5, 16);
    crownBand.rotateX(Math.PI / 2);
    crownBand.translate(0, yBellLip + 0.95, 0);
    push(crownBand, C.bellPatina);

    // Cast-bronze clapper stem & strike ball suspended inside the bell mouth
    cyl(0, 0, yBellLip - 0.10, yBellLip + 0.72, 0.022, 0.028, 6, C.ironDark);
    push(new THREE.IcosahedronGeometry(0.088, 1).translate(0, yBellLip - 0.06, 0), C.bellPatina);

    // Commemorative bronze plaque mounted on sloped limestone tablet on the south (+v) face
    const pZ = 1.05;
    const plaque = new THREE.BoxGeometry(0.76, 0.44, 0.05);
    plaque.rotateX(-0.32);
    plaque.translate(0, yP + 0.46, pZ + 0.04);
    push(plaque, C.plaqueBronze);
    const pRim = new THREE.BoxGeometry(0.82, 0.50, 0.03);
    pRim.rotateX(-0.32);
    pRim.translate(0, yP + 0.46, pZ + 0.02);
    push(pRim, C.plaqueRim);

    // Subtle warm night uplights (glow = 0.85) tucked on the pedestal corners aiming up at the bell
    for (const [lu, lv] of [[-0.86, 0.86], [0.86, 0.86], [-0.86, -0.86], [0.86, -0.86]]) {
      cyl(lu, lv, yCapTop, yCapTop + 0.07, 0.08, 0.095, 7, C.ironDark);
      cyl(lu, lv, yCapTop + 0.07, yCapTop + 0.095, 0.065, 0.065, 7, C.uplight, 0.85);
    }
  }

  // ============================================================================
  // 3. CONTINUOUS PERIMETER TRIMMED GREEN BOXWOOD HEDGE WALL (h = 1.05 m, t = 0.72 m)
  //    & WHITE PEACE POLE OUTSIDE SOUTH/SE HEDGE OPENING (u = 1.8, v = 9.6)
  // ============================================================================
  {
    const yHBodyTop = yPlaza + 0.96;
    const yHCapTop  = yPlaza + 1.05; // crisp 1.05 m height above courtyard plaza
    const capInset  = 0.05;

    // Helper for clean non-overlapping hedge wall runs (body #4a6e37 + trimmed crown #557a3f)
    // capU0/U1/V0/V1 allow flush corner miters with zero overlapping faces
    const hedgeRun = (u0, u1, v0, v1, cu0, cu1, cv0, cv1) => {
      box(u0, u1, -0.32, yHBodyTop, v0, v1, C.hedgeBody);
      box(cu0, cu1, yHBodyTop, yHCapTop, cv0, cv1, C.hedgeTop);
    };

    // NW continuous closed hedge wall (full corner-to-corner span)
    hedgeRun(-U_OUT, U_OUT, -V_OUT, -V_IN,
      -U_OUT + capInset, U_OUT - capInset, -V_OUT + capInset, -V_IN - capInset);

    // SE hedge wall (3.0 m open walking entrance at u = -1.50..+1.50)
    hedgeRun(-U_OUT, -GAP_H, V_IN, V_OUT,
      -U_OUT + capInset, -GAP_H - capInset, V_IN + capInset, V_OUT - capInset);
    hedgeRun(GAP_H, U_OUT, V_IN, V_OUT,
      GAP_H + capInset, U_OUT - capInset, V_IN + capInset, V_OUT - capInset);

    // SW hedge wall (3.0 m open walking entrance at v = -1.50..+1.50, butts cleanly to NW & SE)
    hedgeRun(-U_OUT, -U_IN, -V_IN, -GAP_H,
      -U_OUT + capInset, -U_IN - capInset, -V_IN - capInset, -GAP_H - capInset);
    hedgeRun(-U_OUT, -U_IN, GAP_H, V_IN,
      -U_OUT + capInset, -U_IN - capInset, GAP_H + capInset, V_IN + capInset);

    // NE hedge wall (3.0 m open walking entrance at v = -1.50..+1.50, butts cleanly to NW & SE)
    hedgeRun(U_IN, U_OUT, -V_IN, -GAP_H,
      U_IN + capInset, U_OUT - capInset, -V_IN - capInset, -GAP_H - capInset);
    hedgeRun(U_IN, U_OUT, GAP_H, V_IN,
      U_IN + capInset, U_OUT - capInset, GAP_H + capInset, V_IN + capInset);

    // --- White Peace Pole standing on the grassy lawn outside the south/SE hedge opening ---
    const pu = 1.80, pv = 9.60;
    const gPP = gy(pu, pv);
    // Tiny circular mulch ring & low border collar at base
    cyl(pu, pv, gPP - 0.14, gPP + 0.042, 0.41, 0.42, 12, C.mulch);
    ringBandAt(pu, pv, 0.39, 0.46, gPP - 0.14, gPP + 0.056, 12, C.plazaTrim);
    // Off-white painted square post (0.15 x 0.15 x 2.35 m, #ecebe4)
    const ph = 0.075;
    box(pu - ph, pu + ph, gPP - 0.20, gPP + 2.35, pv - ph, pv + ph, C.peaceWhite);
    // Subtle stepped pyramidal cap on top of Peace Pole
    box(pu - 0.086, pu + 0.086, gPP + 2.35, gPP + 2.395, pv - 0.086, pv + 0.086, C.peaceCap);
    box(pu - 0.052, pu + 0.052, gPP + 2.395, gPP + 2.425, pv - 0.052, pv + 0.052, C.peaceWhite);
    // Subtle dark vertical inscription bands on all 4 vertical faces (proud by 6 mm)
    const bw = 0.018; // half-width of vertical text strip (3.6 cm wide)
    const bd = 0.006; // proud relief depth
    for (const [y0b, y1b] of [[gPP + 0.68, gPP + 1.32], [gPP + 1.44, gPP + 2.12]]) {
      box(pu - bw, pu + bw, y0b, y1b, pv + ph, pv + ph + bd, C.peaceInk); // south/SE face
      box(pu - bw, pu + bw, y0b, y1b, pv - ph - bd, pv - ph, C.peaceInk); // north/NW face
      box(pu + ph, pu + ph + bd, y0b, y1b, pv - bw, pv + bw, C.peaceInk); // east/NE face
      box(pu - ph - bd, pu - ph, y0b, y1b, pv - bw, pv + bw, C.peaceInk); // west/SW face
    }
  }

  // ============================================================================
  // 4. PERIMETER ROSE BEDS INSIDE THE HEDGE WALL (~1.2 m DEEP) + ROSE BUSHES
  //    Tucked neatly along the inner NW, NE, SW, and SE hedge walls, stopping
  //    cleanly at the 3.0 m entrance gaps.
  // ============================================================================
  const bloomCols = [C.roseRed, C.rosePink, C.roseCream, C.roseGold];

  // Lush leafy rose bush (#487836 / #3b662c) topped with vibrant clustered rose blooms
  function roseBush(u, v, seed, scale = 1.0) {
    const yMulch = yPlaza + 0.085;
    const r = 0.46 * scale;
    const bush = new THREE.IcosahedronGeometry(r, 0).scale(1.16, 0.90, 1.12);
    bush.rotateY(seed * 1.9);
    bush.translate(u, yMulch + r * 0.76, v);
    push(bush, seed % 2 === 0 ? C.roseLeaf : C.roseLeafDark);

    const primary = bloomCols[seed % bloomCols.length];
    const accent  = bloomCols[(seed + 1) % bloomCols.length];
    // 3 bold clustered rose bloom puffs proud atop the bush foliage
    for (let k = 0; k < 3; k++) {
      const ang = seed * 1.4 + (k / 3) * Math.PI * 2;
      const rad = k === 0 ? 0.06 : 0.30 * scale;
      const by  = yMulch + (k === 0 ? r * 1.50 : r * 1.18);
      const fl  = new THREE.IcosahedronGeometry(0.18 * scale, 0);
      fl.rotateY(ang);
      fl.translate(u + Math.cos(ang) * rad, by, v + Math.sin(ang) * rad);
      push(fl, k === 2 ? accent : primary);
    }
  }

  {
    const yMulchTop = yPlaza + 0.085;
    const yCurbTop  = yPlaza + 0.115;

    // 7 non-overlapping perimeter mulch beds tucked tightly against the inner hedge walls
    // NW continuous mulch bed (owns NW & NE corner squares)
    box(-U_IN, U_IN, -0.22, yMulchTop, -V_IN, -V_BED, C.mulch);
    // SE-West & SE-East mulch beds (own SW & SE corner squares, stop cleanly at ±GAP_H)
    box(-U_IN, -GAP_H, -0.22, yMulchTop, V_BED, V_IN, C.mulch);
    box(GAP_H, U_IN, -0.22, yMulchTop, V_BED, V_IN, C.mulch);
    // SW-North & SW-South mulch beds (butt cleanly between NW/SE corner squares and SW gap)
    box(-U_IN, -U_BED, -0.22, yMulchTop, -V_BED, -GAP_H, C.mulch);
    box(-U_IN, -U_BED, -0.22, yMulchTop, GAP_H, V_BED, C.mulch);
    // NE-North & NE-South mulch beds
    box(U_BED, U_IN, -0.22, yMulchTop, -V_BED, -GAP_H, C.mulch);
    box(U_BED, U_IN, -0.22, yMulchTop, GAP_H, V_BED, C.mulch);

    // Clean low concrete garden edging curbs separating mulch beds from the open plaza & entrances
    // Inner NW curb (continuous between SW and NE inner curbs)
    box(-U_BED + CURB_W, U_BED - CURB_W, yPlaza - 0.02, yCurbTop, -V_BED, -V_BED + CURB_W, C.walkCurb);
    // Inner SE curbs + entrance return curbs at u = ±GAP_H
    box(-U_BED + CURB_W, -GAP_H, yPlaza - 0.02, yCurbTop, V_BED - CURB_W, V_BED, C.walkCurb);
    box(GAP_H, U_BED - CURB_W, yPlaza - 0.02, yCurbTop, V_BED - CURB_W, V_BED, C.walkCurb);
    box(-GAP_H - CURB_W, -GAP_H, yPlaza - 0.02, yCurbTop, V_BED, V_IN, C.walkCurb);
    box(GAP_H, GAP_H + CURB_W, yPlaza - 0.02, yCurbTop, V_BED, V_IN, C.walkCurb);
    // Inner SW curbs + entrance return curbs at v = ±GAP_H
    box(-U_BED, -U_BED + CURB_W, yPlaza - 0.02, yCurbTop, -V_BED, -GAP_H, C.walkCurb);
    box(-U_BED, -U_BED + CURB_W, yPlaza - 0.02, yCurbTop, GAP_H, V_BED, C.walkCurb);
    box(-U_IN, -U_BED, yPlaza - 0.02, yCurbTop, -GAP_H - CURB_W, -GAP_H, C.walkCurb);
    box(-U_IN, -U_BED, yPlaza - 0.02, yCurbTop, GAP_H, GAP_H + CURB_W, C.walkCurb);
    // Inner NE curbs + entrance return curbs at v = ±GAP_H
    box(U_BED - CURB_W, U_BED, yPlaza - 0.02, yCurbTop, -V_BED, -GAP_H, C.walkCurb);
    box(U_BED - CURB_W, U_BED, yPlaza - 0.02, yCurbTop, GAP_H, V_BED, C.walkCurb);
    box(U_BED, U_IN, yPlaza - 0.02, yCurbTop, -GAP_H - CURB_W, -GAP_H, C.walkCurb);
    box(U_BED, U_IN, yPlaza - 0.02, yCurbTop, GAP_H, GAP_H + CURB_W, C.walkCurb);

    // 27 vibrant leafy rose bushes planted neatly along all inner perimeter beds
    const bushSpecs = [
      // NW inner bed (11 bushes)
      [-10.30, -6.82, 0.96], [-8.25, -6.82, 1.04], [-6.20, -6.82, 0.98], [-4.15, -6.82, 1.02],
      [ -2.10, -6.82, 0.96], [ 0.00, -6.82, 1.05], [ 2.10, -6.82, 0.98], [ 4.15, -6.82, 1.03],
      [  6.20, -6.82, 0.97], [ 8.25, -6.82, 1.04], [10.30, -6.82, 0.96],
      // SE-West inner bed (4 bushes)
      [-10.20,  6.82, 0.96], [-7.75,  6.82, 1.03], [-5.25,  6.82, 0.98], [-2.75,  6.82, 1.02],
      // SE-East inner bed (4 bushes)
      [  2.75,  6.82, 1.00], [ 5.25,  6.82, 0.97], [ 7.75,  6.82, 1.04], [10.20,  6.82, 0.96],
      // SW inner beds (4 bushes)
      [-10.62, -4.90, 0.98], [-10.62, -2.75, 1.02], [-10.62,  2.75, 0.98], [-10.62,  4.90, 1.02],
      // NE inner beds (4 bushes)
      [ 10.62, -4.90, 1.00], [ 10.62, -2.75, 0.96], [ 10.62,  2.75, 1.03], [ 10.62,  4.90, 0.98],
    ];
    bushSpecs.forEach(([bu, bv, sc], idx) => {
      roseBush(bu, bv, idx, sc);
    });
  }

  // ============================================================================
  // 5. TWO MATURE SPREADING LEAFY SHADE TREES INSIDE THE GARDEN COURTYARD
  //    Placed at (-5.5, -3.8) and (5.2, -3.2) with sturdy trunks, high walk-under
  //    branching clearance, and wide rich green canopies creating a cozy shaded garden.
  // ============================================================================
  function buildCourtyardShadeTree(tu, tv, scale, rotSeed) {
    const yBase = yPlaza;
    const cs = Math.cos(rotSeed), sn = Math.sin(rotSeed);
    const rx = (du, dv) => tu + (du * cs - dv * sn) * scale;
    const rz = (du, dv) => tv + (du * sn + dv * cs) * scale;

    // Grounded circular mulch tree well & low stone edging collar in the courtyard plaza
    cyl(tu, tv, yBase - 0.08, yBase + 0.05, 0.90, 0.92, 12, C.mulch);
    ringBandAt(tu, tv, 0.88, 1.00, yBase - 0.05, yBase + 0.085, 12, C.walkCurb);

    // Sturdy flared lower trunk & upper main trunk (clean head clearance > 2.4 m)
    cyl(tu, tv, yBase, yBase + 0.75 * scale, 0.27 * scale, 0.36 * scale, 8, C.treeBarkDark);
    cyl(tu, tv, yBase + 0.70 * scale, yBase + 2.35 * scale, 0.21 * scale, 0.28 * scale, 8, C.treeBark);

    // 5 wide-spreading primary limbs + 5 outward secondary forks
    const limbs = [
      [ 1.95, 4.35,  1.25, 0.14, 0.07],
      [-1.85, 4.45,  1.35, 0.14, 0.07],
      [-1.65, 4.30, -1.75, 0.13, 0.07],
      [ 1.75, 4.50, -1.55, 0.13, 0.07],
      [ 0.10, 5.05,  0.15, 0.14, 0.08],
    ];
    for (const [du, dy, dv, r0, r1] of limbs) {
      const x1 = rx(du, dv), z1 = rz(du, dv), y1 = yBase + dy * scale;
      limb(tu, yBase + 2.05 * scale, tv, x1, y1, z1, r0 * scale, r1 * scale, 6, C.treeBark);
      const xm = rx(du * 0.62, dv * 0.62), zm = rz(du * 0.62, dv * 0.62);
      const ym = yBase + (2.05 + (dy - 2.05) * 0.62) * scale;
      const x2 = rx(du * 1.42, dv * 1.36), z2 = rz(du * 1.42, dv * 1.36), y2 = yBase + (dy + 0.68) * scale;
      limb(xm, ym, zm, x2, y2, z2, r1 * 0.85 * scale, r1 * 0.42 * scale, 5, C.treeBarkDark);
    }

    // Broad layered lush green spreading shade canopy (y ~ 3.4..7.0 m, spread r ~ 3.8..4.1 m)
    const canopy = [
      // Deep shaded lower broad core
      [ 0.00, 4.40,  0.00, 2.45, 1.20, 2.35, 1, C.treeLeafDeep],
      [ 2.10, 4.15,  1.20, 1.75, 1.00, 1.65, 0, C.treeLeafDeep],
      [-2.05, 4.25,  1.25, 1.75, 1.00, 1.70, 0, C.treeLeafDeep],
      [-1.80, 4.20, -1.80, 1.70, 0.98, 1.65, 0, C.treeLeafDeep],
      [ 1.90, 4.30, -1.55, 1.72, 1.00, 1.62, 0, C.treeLeafDeep],
      // Mid lush spreading leafy lobes
      [ 2.55, 4.80, -0.10, 1.60, 1.02, 1.55, 1, C.treeLeafMid],
      [-2.45, 4.85, -0.20, 1.62, 1.02, 1.55, 1, C.treeLeafMid],
      [ 0.15, 4.85,  2.40, 1.60, 1.00, 1.50, 0, C.treeLeafMid],
      [-0.20, 4.80, -2.35, 1.58, 1.00, 1.50, 0, C.treeLeafMid],
      // Sunlit rounded upper crown dome
      [ 0.10, 5.75,  0.05, 2.25, 1.18, 2.15, 1, C.treeLeafBright],
      [ 1.20, 6.05,  0.75, 1.35, 0.85, 1.30, 0, C.treeLeafBright],
      [-1.15, 6.10, -0.70, 1.35, 0.85, 1.28, 0, C.treeLeafBright],
    ];
    canopy.forEach(([du, dy, dv, sx, sy, sz, det, col], idx) => {
      const g = new THREE.IcosahedronGeometry(1, det);
      g.scale(sx * scale, sy * scale, sz * scale);
      g.rotateY(rotSeed + idx * 1.12);
      g.rotateX(idx * 0.35);
      g.translate(rx(du, dv), yBase + dy * scale, rz(du, dv));
      push(g, col);
    });
  }

  buildCourtyardShadeTree(-5.50, -3.80, 1.00, 0.35);
  buildCourtyardShadeTree( 5.20, -3.20, 0.94, 2.10);

  // ============================================================================
  // 6. 4 CLASSIC DARK-WOOD & WROUGHT-IRON PARK BENCHES & 4 LOW GARDEN BOLLARDS
  //    Benches tucked neatly in the 4 inner courtyard corners facing inward
  //    toward the open plaza & 1881 Bell Monument.
  // ============================================================================
  function buildCornerBench(bx, bz, angle) {
    // local +x = radial outward (backrest at +x, facing inward along -x); local +z = along bench
    const bRot = -angle;
    const cb = Math.cos(bRot), sb = Math.sin(bRot);
    const place = (lx, ly, lz, w, h, d, col) => {
      const pu = bx + lx * cb + lz * sb;
      const pv = bz - lx * sb + lz * cb;
      obox(pu, ly, pv, w, h, d, bRot, col);
    };

    const yDeck = yPlaza;
    const len = 1.80;
    // Classic dark-wood seat slats (3 slats)
    for (const [sx, idx] of [[-0.17, 0], [0.0, 1], [0.17, 2]]) {
      place(sx, yDeck + 0.43, 0, 0.115, 0.036, len, idx % 2 === 0 ? C.benchWood : C.benchWoodAlt);
    }
    // Classic dark-wood backrest slats facing inward (-x)
    place(0.24, yDeck + 0.65, 0, 0.04, 0.115, len, C.benchWood);
    place(0.26, yDeck + 0.79, 0, 0.04, 0.115, len, C.benchWoodAlt);
    // Wrought-iron end leg frames, armrests, and backrest supports
    for (const ez of [-0.74, 0.74]) {
      place( 0.00, yDeck + 0.02, ez, 0.52, 0.04, 0.06, C.benchIron);
      place(-0.21, yDeck + 0.22, ez, 0.05, 0.40, 0.05, C.benchIron);
      place( 0.21, yDeck + 0.22, ez, 0.05, 0.40, 0.05, C.benchIron);
      place( 0.02, yDeck + 0.39, ez, 0.52, 0.04, 0.05, C.benchIron);
      place( 0.23, yDeck + 0.62, ez, 0.05, 0.48, 0.05, C.benchIron);
      place( 0.03, yDeck + 0.59, ez, 0.44, 0.04, 0.045, C.benchIron); // wrought-iron armrest bar
    }
  }

  buildCornerBench(-8.50, -4.80, -3 * Math.PI / 4); // NW corner facing SE
  buildCornerBench( 8.50, -4.80,     -Math.PI / 4); // NE corner facing SW
  buildCornerBench(-8.50,  4.80,  3 * Math.PI / 4); // SW corner facing NE
  buildCornerBench( 8.50,  4.80,      Math.PI / 4); // SE corner facing NW

  // 4 low warm-lit garden bollard lamps framing the open courtyard entrances
  const bollardCoords = [
    [-1.90,  5.68],
    [ 1.90,  5.68],
    [-9.48, -1.90],
    [ 9.48, -1.90],
  ];
  for (const [bu, bv] of bollardCoords) {
    cyl(bu, bv, yPlaza - 0.10, yPlaza + 0.72, 0.075, 0.085, 8, C.bollardBody);
    cyl(bu, bv, yPlaza + 0.72, yPlaza + 0.86, 0.068, 0.068, 8, C.bollardGlow, 0.95);
    cyl(bu, bv, yPlaza + 0.86, yPlaza + 0.92, 0.088, 0.092, 8, C.bollardBody);
  }

  // ============================================================================
  // 7. MORRIS DAILEY AUDITORIUM (MDA) NORTH SQUARE MAGNOLIA TREE PLANTER
  //    Exact world coords (-183.3, -32.8), 4.2 x 4.2 m raised concrete seat
  //    planter (h = 0.52 m) + mature spreading Southern Magnolia tree (h ~ 7.2 m)
  // ============================================================================
  const [mu, mv] = toUV(MDA_PLANTER_XZ[0], MDA_PLANTER_XZ[1]);
  {
    const gM = gy(mu, mv);
    const halfW = 2.10;   // 4.20 x 4.20 m square planter
    const wallT = 0.38;
    const hPlanter = 0.52;
    const yWallTop = gM + hPlanter - 0.08;
    const yCapTop  = gM + hPlanter;

    // Sunk perimeter foundation footing so planter never floats on plaza grade
    box(mu - halfW - 0.04, mu + halfW + 0.04, gM - 0.35, gM + 0.04, mv - halfW - 0.04, mv + halfW + 0.04, C.planterFoot);

    // 4 raised light-concrete planter walls (#d8d3c8)
    box(mu - halfW, mu + halfW, gM - 0.20, yWallTop, mv - halfW, mv - halfW + wallT, C.planterWall);
    box(mu - halfW, mu + halfW, gM - 0.20, yWallTop, mv + halfW - wallT, mv + halfW, C.planterWall);
    box(mu - halfW, mu - halfW + wallT, gM - 0.20, yWallTop, mv - halfW + wallT, mv + halfW - wallT, C.planterWall);
    box(mu + halfW - wallT, mu + halfW, gM - 0.20, yWallTop, mv - halfW + wallT, mv + halfW - wallT, C.planterWall);

    // Beveled overhanging concrete seat cap (#e4dfd4) around all 4 sides
    const capOvr = 0.05;
    const capW = wallT + 0.08;
    const cOut = halfW + capOvr;
    const cIn  = cOut - capW;
    box(mu - cOut, mu + cOut, yWallTop, yCapTop, mv - cOut, mv - cIn, C.planterCap);
    box(mu - cOut, mu + cOut, yWallTop, yCapTop, mv + cIn, mv + cOut, C.planterCap);
    box(mu - cOut, mu - cIn, yWallTop, yCapTop, mv - cIn, mv + cIn, C.planterCap);
    box(mu + cIn, mu + cOut, yWallTop, yCapTop, mv - cIn, mv + cIn, C.planterCap);

    // Rich dark mulch fill inside planter box (#5c493a)
    box(mu - halfW + wallT, mu + halfW - wallT, gM + 0.02, gM + 0.39, mv - halfW + wallT, mv + halfW - wallT, C.planterMulch);

    // --- Mature spreading Southern Magnolia tree (h ~ 7.2 m above planter base) ---
    const yBase = gM + 0.34;
    // Sturdy greyish-brown lower trunk with subtle root flare
    cyl(mu, mv, yBase - 0.10, yBase + 0.65, 0.30, 0.42, 9, C.magBarkDark);
    cyl(mu, mv, yBase + 0.60, yBase + 2.25, 0.24, 0.31, 9, C.magBark);

    // 5 primary spreading limbs forking outward from y = 1.95..2.25 m
    const primaryLimbs = [
      [ 1.85, 4.35,  1.25, 0.16, 0.08],
      [-1.75, 4.50,  1.35, 0.16, 0.08],
      [-1.55, 4.40, -1.65, 0.15, 0.08],
      [ 1.65, 4.55, -1.45, 0.15, 0.08],
      [ 0.15, 5.15,  0.10, 0.17, 0.09],
    ];
    for (const [du, dy, dv, r0, r1] of primaryLimbs) {
      limb(mu, yBase + 1.95, mv, mu + du, yBase + dy, mv + dv, r0, r1, 7, C.magBark);
      // Secondary outward sub-branches spreading into the broad evergreen crown
      limb(mu + du * 0.65, yBase + 1.95 + (dy - 1.95) * 0.65, mv + dv * 0.65,
        mu + du * 1.32, yBase + dy + 0.72, mv + dv * 1.26, r1 * 0.9, r1 * 0.45, 5, C.magBarkDark);
    }

    // Layered rich dark-green Southern Magnolia evergreen canopy (y = 3.2..7.5 m, spread r ~ 3.4 m)
    const canopyClusters = [
      // Deep shaded lower core lobes
      [ 0.00, 4.45,  0.00, 2.25, 1.35, 2.20, 1, C.magLeafDeep],
      [ 1.75, 4.20,  1.20, 1.55, 1.05, 1.50, 1, C.magLeafDeep],
      [-1.70, 4.30,  1.25, 1.60, 1.05, 1.55, 1, C.magLeafDeep],
      [-1.50, 4.25, -1.55, 1.55, 1.00, 1.50, 1, C.magLeafDeep],
      [ 1.60, 4.35, -1.35, 1.55, 1.05, 1.48, 1, C.magLeafDeep],
      // Mid spreading glossy dark-green lobes
      [ 2.35, 4.75,  0.15, 1.35, 0.95, 1.35, 0, C.magLeafMid],
      [-2.30, 4.85, -0.10, 1.38, 0.95, 1.32, 0, C.magLeafMid],
      [ 0.20, 4.80,  2.25, 1.38, 0.95, 1.32, 0, C.magLeafMid],
      [-0.25, 4.75, -2.25, 1.35, 0.95, 1.30, 0, C.magLeafMid],
      [ 1.45, 5.50,  1.15, 1.42, 1.05, 1.38, 1, C.magLeafMid],
      [-1.35, 5.60,  1.10, 1.45, 1.05, 1.38, 1, C.magLeafMid],
      [-1.25, 5.55, -1.25, 1.40, 1.02, 1.35, 1, C.magLeafMid],
      [ 1.30, 5.60, -1.15, 1.40, 1.02, 1.35, 1, C.magLeafMid],
      // Upper sunlit rounded magnolia dome
      [ 0.00, 6.25,  0.00, 1.85, 1.25, 1.80, 1, C.magLeafBright],
      [ 0.95, 6.45,  0.55, 1.15, 0.85, 1.12, 0, C.magLeafBright],
      [-0.90, 6.50, -0.55, 1.15, 0.85, 1.10, 0, C.magLeafBright],
      [ 0.10, 7.05, -0.10, 1.10, 0.72, 1.05, 0, C.magLeafBright],
    ];
    canopyClusters.forEach(([du, dy, dv, rx, ry, rz, det, col], idx) => {
      const g = new THREE.IcosahedronGeometry(1, det);
      g.scale(rx, ry, rz);
      g.rotateY(idx * 1.15);
      g.rotateX(idx * 0.42);
      g.translate(mu + du, yBase + dy, mv + dv);
      push(g, col);
    });

    // Subtle creamy white Southern Magnolia blossoms (#f5f0e2) nestled across the outer/upper crown
    const blossoms = [
      [ 2.65, 4.85,  0.95], [ 1.95, 5.75,  1.65], [-2.55, 4.95,  0.85],
      [-1.80, 5.85,  1.65], [ 0.55, 5.15,  2.85], [-0.75, 5.25,  2.75],
      [ 2.45, 5.05, -1.15], [ 1.65, 5.95, -1.65], [-2.25, 5.05, -1.45],
      [-1.45, 5.95, -1.75], [ 0.25, 5.15, -2.75], [ 1.15, 6.85,  0.75],
      [-1.05, 6.95, -0.65], [ 0.35, 7.35,  0.25],
    ];
    blossoms.forEach(([du, dy, dv], idx) => {
      const bl = new THREE.IcosahedronGeometry(0.18, 0).scale(1.15, 0.82, 1.15);
      bl.rotateY(idx * 0.9);
      bl.translate(mu + du, yBase + dy, mv + dv);
      push(bl, C.magBlossom);
    });
  }

  // ============================================================================
  // 8. LOW TRIMMED GREEN BOXWOOD HEDGE BED (~10 m) AT NORTH EDGE OF MDA PLAZA
  //    Exact world coords (-189.5, -40.5), aligned to campus grid (-0.515 rad)
  // ============================================================================
  const [hu, hv] = toUV(MDA_HEDGE_XZ[0], MDA_HEDGE_XZ[1]);
  {
    const gH = gy(hu, hv);
    const halfLen = 5.05; // ~10.1 m long along +u
    const halfDep = 0.72; // 1.44 m deep along +v
    // Low light-concrete planter curb & dark mulch bed
    box(hu - halfLen, hu + halfLen, gH - 0.28, gH + 0.14, hv - halfDep, hv + halfDep, C.walkCurb);
    box(hu - halfLen + 0.14, hu + halfLen - 0.14, gH + 0.06, gH + 0.16, hv - halfDep + 0.14, hv + halfDep - 0.14, C.mulch);
    // Crisp trimmed green boxwood hedge running the length of the bed (h = 0.68 m)
    box(hu - halfLen + 0.24, hu + halfLen - 0.24, gH + 0.10, gH + 0.66, hv - 0.46, hv + 0.46, C.boxwood);
    box(hu - halfLen + 0.30, hu + halfLen - 0.30, gH + 0.66, gH + 0.73, hv - 0.40, hv + 0.40, C.boxwoodTop);
  }

  // ============================================================================
  // 9. MERGE INTO ONE NON-INDEXED MESH (1 DRAW CALL) + TIGHT COLLISION POLYGONS
  // ============================================================================
  const clean = parts.map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    if (ni.attributes.normal) ni.deleteAttribute('normal');
    return ni;
  });
  const geo = mergeGeometries(clean, false);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ROSE_CX, y0, ROSE_CZ);
  mesh.rotation.y = rotY;

  // Tight, strictly disjoint world-coordinate collision polygons for:
  //   1. All 7 perimeter boxwood hedge segments (clear 3.0 m openings at SE, SW, and NE!)
  //   2. Central 1881 Bell Monument pedestal (2.4 x 2.4 m)
  //   3. MDA north square magnolia planter (4.3 x 4.3 m)
  // Disjoint corner inset (0.02 m) prevents even-odd parity inversion in geom.inside().
  const rectBox = (u0, u1, v0, v1) => [
    toXZ(u0, v0),
    toXZ(u1, v0),
    toXZ(u1, v1),
    toXZ(u0, v1),
  ];

  const eps = 0.02;
  mesh.userData.collide = [
    // Perimeter hedge wall segments (7 disjoint boxes, 3.0 m entrances at SE, SW, NE)
    rectBox(-U_OUT,  U_OUT, -V_OUT, -V_IN),          // NW continuous hedge
    rectBox(-U_OUT, -GAP_H,  V_IN,   V_OUT),         // SE-West hedge
    rectBox( GAP_H,  U_OUT,  V_IN,   V_OUT),         // SE-East hedge
    rectBox(-U_OUT, -U_IN,  -V_IN + eps, -GAP_H),    // SW-North hedge
    rectBox(-U_OUT, -U_IN,   GAP_H, V_IN - eps),     // SW-South hedge
    rectBox( U_IN,   U_OUT, -V_IN + eps, -GAP_H),    // NE-North hedge
    rectBox( U_IN,   U_OUT,  GAP_H, V_IN - eps),     // NE-South hedge
    // Central 1881 Bell pedestal (2.4 x 2.4 m)
    rectBox(-1.20, 1.20, -1.20, 1.20),
    // MDA north square magnolia planter (4.3 x 4.3 m)
    rectBox(mu - 2.15, mu + 2.15, mv - 2.15, mv + 2.15),
  ];

  return mesh;
}
