// landmarks/spartan_rose_garden.js: Standalone SJSU landmark combining:
//
// 1. Spartan Rose Garden & Historic 1881 SJSU Normal School / Tower Bell Monument inside the exact
//    OSM polygon [[-158.0,-58.0],[-181.9,-44.5],[-191.9,-62.1],[-168.0,-75.6]] centered at
//    (-174.95, -60.05) and aligned to the SJSU campus grid angle (-0.515 rad):
//    - Central flush circular stone plaza pad (r = 4.2 m) + radial cross concrete walkways to all 4 sides.
//    - Stepped brick-and-limestone pedestal (2.2 x 2.2 m, h = 0.85 m), twin dark-bronze/timber A-frame
//      yoke supports (h = 2.5 m) with top beam, sculpted cast dark-bronze 1881 bell (#5a4a3a with warm
//      patina rim #7a6449 and clapper), commemorative bronze plaque, and subtle warm night uplights.
//    - Four symmetrical formal rose garden beds framing the 4 quadrants: trimmed boxwood hedges
//      (#3c6b2f, h = 0.55 m), rich dark mulch (#5a4636), and lush leafy rose bushes (#487836) topped
//      with red (#c83442), rose-pink (#e37591), soft cream (#f2e2c4), and golden yellow (#e8b83a) blooms.
//    - 4 campus wood-and-metal benches along the central plaza perimeter + 4 warm-lit bollard lamps.
//
// 2. Morris Dailey Auditorium (MDA) North Square Magnolia Tree Planter at (-183.3, -32.8) &
//    North Plaza Boxwood Hedge Bed at (-189.5, -40.5):
//    - 4.2 x 4.2 m square raised light-concrete seat planter (h = 0.52 m, walls #d8d3c8, beveled
//      seat cap #e4dfd4, dark mulch #5c493a) aligned to -0.515 rad.
//    - Mature spreading Southern Magnolia tree (h ~ 7.2 m): multi-forked greyish-brown trunk &
//      limbs (#6e5b4b), layered rich dark-green foliage clusters (#345c2a/#3f6b32/#4a7739), and
//      creamy white magnolia blossoms (#f5f0e2).
//    - Low trimmed green boxwood hedge bed (~10 m long) bordering the north edge of the MDA plaza.
//
// Merged into ONE non-indexed BufferGeometry Mesh (1 draw call, <= 9,000 tris, 0 NaNs).
// Collision covers ONLY the central Bell pedestal (2.4 x 2.4 m) and MDA magnolia planter (4.3 x 4.3 m).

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
  // Local +u runs ENE along [-191.9,-62.1] -> [-168.0,-75.6]; local +v runs SSE toward MDA / Tower Hall.
  const rotY = -GRID_T;
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  const toXZ = (u, v) => [ROSE_CX + u * cosR + v * sinR, ROSE_CZ - u * sinR + v * cosR];
  const toUV = (wx, wz) => {
    const dx = wx - ROSE_CX;
    const dz = wz - ROSE_CZ;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };

  // Local ground elevation relative to y0 so every element sits cleanly on real terrain slope
  const gy = (u, v) => {
    if (!heightAt) return 0;
    const [wx, wz] = toXZ(u, v);
    const h = heightAt(wx, wz);
    return Number.isFinite(h) ? h - y0 : 0;
  };

  const C = {
    // Plaza & walkways
    plaza: '#dbd5c9',
    plazaTrim: '#c5beb0',
    walk: '#e0dad0',
    walkCurb: '#c7c0b3',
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
    // Rose beds & hedges
    boxwood: '#3c6b2f',
    boxwoodTop: '#4b7c3c',
    mulch: '#5a4636',
    roseLeaf: '#487836',
    roseLeafDark: '#3b662c',
    roseRed: '#c83442',
    rosePink: '#e37591',
    roseCream: '#f2e2c4',
    roseGold: '#e8b83a',
    // Campus benches & garden bollards
    benchWood: '#9e5d36',
    benchWoodAlt: '#8e512e',
    benchMetal: '#272f36',
    bollardBody: '#2b3036',
    bollardGlow: '#ffe5a8',
    // MDA Square Magnolia Planter & Southern Magnolia Tree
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

  function prismUV(pts, yA, yB, col, glow = 0) {
    const h = yB - yA;
    if (h < 0.004) return;
    const shape = new THREE.Shape();
    pts.forEach(([u, v], i) => { if (i === 0) shape.moveTo(u, -v); else shape.lineTo(u, -v); });
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yA, 0);
    push(g, col, glow);
  }

  function ringBand(rIn, rOut, yBot, yTop, segs, col, glow = 0) {
    const pos = [];
    const quad = (p0, p1, p2, p3) => { pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); };
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const ib0 = [rIn * c0, yBot, rIn * s0], ib1 = [rIn * c1, yBot, rIn * s1];
      const it0 = [rIn * c0, yTop, rIn * s0], it1 = [rIn * c1, yTop, rIn * s1];
      const ob0 = [rOut * c0, yBot, rOut * s0], ob1 = [rOut * c1, yBot, rOut * s1];
      const ot0 = [rOut * c0, yTop, rOut * s0], ot1 = [rOut * c1, yTop, rOut * s1];
      quad(ob1, ob0, ot0, ot1);
      quad(ib0, ib1, it1, it0);
      quad(ot0, it0, it1, ot1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, glow);
  }

  // ============================================================================
  // 1. CENTRAL CIRCULAR STONE PLAZA PAD (r = 4.2 m) & RADIAL CROSS WALKWAYS
  // ============================================================================
  // Flush central circular stone plaza pad sunk -0.35 m below grade
  cyl(0, 0, -0.35, 0.055, 4.18, 4.24, 28, C.plaza);
  ringBand(3.92, 4.26, -0.32, 0.068, 28, C.plazaTrim);
  ringBand(1.78, 1.98, 0.04, 0.066, 24, C.plazaTrim);

  // Radial cross concrete walkways extending toward all 4 sides of the garden (width = 2.4 m)
  const walkHW = 1.20;
  // East (+u) & West (-u) arms
  for (const sgn of [-1, 1]) {
    const uA = sgn * 4.05, uB = sgn * 13.35;
    const gW = gy(sgn * 8.5, 0);
    box(uA, uB, gW - 0.30, gW + 0.048, -walkHW, walkHW, C.walk);
    box(uA, uB, gW - 0.30, gW + 0.062, -walkHW - 0.14, -walkHW, C.walkCurb);
    box(uA, uB, gW - 0.30, gW + 0.062, walkHW, walkHW + 0.14, C.walkCurb);
  }
  // North (-v) & South (+v) arms
  for (const sgn of [-1, 1]) {
    const vA = sgn * 4.05, vB = sgn * 9.85;
    const gW = gy(0, sgn * 7.0);
    box(-walkHW, walkHW, gW - 0.30, gW + 0.048, vA, vB, C.walk);
    box(-walkHW - 0.14, -walkHW, gW - 0.30, gW + 0.062, vA, vB, C.walkCurb);
    box(walkHW, walkHW + 0.14, gW - 0.30, gW + 0.062, vA, vB, C.walkCurb);
  }

  // ============================================================================
  // 2. HISTORIC 1881 SJSU NORMAL SCHOOL / TOWER BELL MONUMENT AT (0, 0)
  //    Stepped brick & limestone pedestal (2.2 x 2.2 m, h = 0.85 m), twin
  //    dark-bronze/timber A-frame yoke (h = 2.5 m), cast dark-bronze bell,
  //    clapper, commemorative plaque, and warm night uplights (glow = 0.85).
  // ============================================================================
  {
    const yP = 0.05; // plaza top
    // Stepped limestone base plinth (sunk below plaza)
    box(-1.18, 1.18, -0.35, yP + 0.16, -1.18, 1.18, C.limestone);
    // Heritage brick pedestal body (2.06 x 2.06 m, y = 0.21..0.72 m)
    box(-1.03, 1.03, yP + 0.16, yP + 0.68, -1.03, 1.03, C.brick);
    // Subtle recessed brick course accents around pedestal
    box(-1.05, 1.05, yP + 0.32, yP + 0.37, -1.05, 1.05, C.brickDark);
    box(-1.05, 1.05, yP + 0.52, yP + 0.57, -1.05, 1.05, C.brickDark);
    // Dressed overhanging limestone pedestal cap (2.22 x 2.22 m, top at h = 0.85 m)
    const yCapTop = 0.85;
    box(-1.11, 1.11, yP + 0.68, yCapTop, -1.11, 1.11, C.limestoneCap);
    // Upper mounting plinth block for the A-frame yoke
    box(-0.92, 0.92, yCapTop, yCapTop + 0.08, -0.62, 0.62, C.limestone);

    // Sturdy twin dark-bronze/timber A-frame yoke supports (rising h = 2.5 m -> y = 3.38 m)
    const yYokeBase = yCapTop + 0.06;
    const yBeam     = yCapTop + 2.48; // 3.33 m (frame height ~2.5 m above pedestal)
    const yokeU     = 0.76;           // left/right A-frame spacing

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
    // Hanging cleanly from y = 2.92 down to lip at y = 1.72 m (height = 1.20 m, mouth diameter = 1.04 m)
    const yBellLip = 1.72;
    // Ordered bottom-to-top along the exterior so LatheGeometry normals point radially outward (+r)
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
  // 3. FOUR SYMMETRICAL FORMAL ROSE GARDEN BEDS (4 QUADRANTS AROUND CROSS WALKS)
  //    Each quadrant clipped cleanly clear of the r = 4.2 m central circular plaza
  //    (chamfer outside r ~ 4.9 m), framed by neat trimmed green boxwood hedges
  //    (#3c6b2f, h = 0.55 m), dark mulch (#5a4636), and blooming rose bushes.
  // ============================================================================
  const bloomCols = [C.roseRed, C.rosePink, C.roseCream, C.roseGold];

  // Oriented boxwood hedge segment from (u0, v0) to (u1, v1)
  function hedgeSegment(u0, v0, u1, v1, width = 0.44, height = 0.55) {
    const du = u1 - u0, dv = v1 - v0, len = Math.hypot(du, dv);
    if (len < 0.05) return;
    const ang = Math.atan2(-dv, du);
    const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
    const g = gy(mu, mv);
    const body = new THREE.BoxGeometry(len + width * 0.35, height + 0.14, width);
    body.rotateY(ang);
    body.translate(mu, g + (height - 0.14) / 2, mv);
    push(body, C.boxwood);
    const cap = new THREE.BoxGeometry(len + width * 0.25, 0.07, width - 0.06);
    cap.rotateY(ang);
    cap.translate(mu, g + height + 0.025, mv);
    push(cap, C.boxwoodTop);
  }

  // Lush leafy rose bush (#487836) topped with clustered vibrant rose blooms
  function roseBush(u, v, seed, scale = 1.0) {
    const g = gy(u, v);
    const r = 0.52 * scale;
    const bush = new THREE.IcosahedronGeometry(r, 0).scale(1.18, 0.86, 1.15);
    bush.rotateY(seed * 1.9);
    bush.translate(u, g + r * 0.72, v);
    push(bush, seed % 2 === 0 ? C.roseLeaf : C.roseLeafDark);

    const primary = bloomCols[seed % bloomCols.length];
    const accent  = bloomCols[(seed + 1) % bloomCols.length];
    // 4 clustered rose bloom puffs proud atop the bush foliage
    for (let k = 0; k < 4; k++) {
      const ang = seed * 1.3 + (k / 4) * Math.PI * 2;
      const rad = k === 0 ? 0.06 : 0.36 * scale;
      const by  = g + (k === 0 ? r * 1.48 : r * 1.16);
      const fl  = new THREE.IcosahedronGeometry(0.175 * scale, 0);
      fl.rotateY(ang);
      fl.translate(u + Math.cos(ang) * rad, by, v + Math.sin(ang) * rad);
      push(fl, k === 3 ? accent : primary);
    }
  }

  // Quadrant layout constants (exact fit inside Rose Garden u: ±13.7, v: ±10.1)
  const U_IN = 1.85, U_OUT = 11.95;
  const V_IN = 1.85, V_OUT = 8.45;
  const U_CH = 4.95, V_CH  = 4.95; // inner chamfer points (4.95, 1.85) & (1.85, 4.95) clear of r = 4.2 plaza!

  let bushIdx = 0;
  for (const su of [-1, 1]) {
    for (const sv of [-1, 1]) {
      const gQ = gy(su * 6.8, sv * 5.2);

      // 5-vertex chamfered pentagon bed polygon (CCW in u,v)
      const qPts = [
        [su * U_CH, sv * V_IN],
        [su * U_OUT, sv * V_IN],
        [su * U_OUT, sv * V_OUT],
        [su * U_IN, sv * V_OUT],
        [su * U_IN, sv * V_CH],
      ];
      // Ensure CCW winding for prismUV
      let area2 = 0;
      for (let i = 0; i < qPts.length; i++) {
        const a = qPts[i], b = qPts[(i + 1) % qPts.length];
        area2 += a[0] * b[1] - b[0] * a[1];
      }
      const bedRing = area2 >= 0 ? qPts : [...qPts].reverse();

      // Dark mulch bed inside boxwood border
      prismUV(bedRing, gQ - 0.18, gQ + 0.08, C.mulch);

      // Neat trimmed green boxwood low hedge framing all 5 edges of the bed (h = 0.55 m)
      for (let i = 0; i < qPts.length; i++) {
        const a = qPts[i], b = qPts[(i + 1) % qPts.length];
        hedgeSegment(a[0], a[1], b[0], b[1], 0.44, 0.55);
      }

      // 8 lush rose bushes arranged neatly in 2 formal rows inside each quadrant (32 total)
      const bushPositions = [
        [5.6, 3.3, 0.96],
        [7.7, 3.3, 1.04],
        [9.9, 3.3, 0.98],
        [3.3, 6.2, 0.98],
        [5.4, 6.3, 1.05],
        [7.5, 6.3, 0.96],
        [9.7, 6.3, 1.04],
        [10.8, 4.8, 0.92],
      ];
      for (const [bu, bv, sc] of bushPositions) {
        roseBush(su * bu, sv * bv, bushIdx++, sc);
      }
    }
  }

  // ============================================================================
  // 4. 4 CAMPUS WOOD-AND-METAL BENCHES ON CENTRAL PLAZA & 4 BOLLARD LAMPS
  // ============================================================================
  // 4 benches tucked cleanly along the outer edge of the r = 4.2 m circular plaza
  // at the 4 diagonal 45° bays facing inward toward the 1881 Bell Monument.
  function buildPlazaBench(angle) {
    const r = 3.55;
    const bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;
    const bRot = -angle; // local +x = radial outward, local +z = tangential along bench
    const cb = Math.cos(bRot), sb = Math.sin(bRot);
    const place = (lx, ly, lz, w, h, d, col) => {
      const pu = bx + lx * cb + lz * sb;
      const pv = bz - lx * sb + lz * cb;
      obox(pu, ly, pv, w, h, d, bRot, col);
    };

    const yDeck = 0.055;
    const len = 1.76;
    // Seat wooden slats (3 slats)
    for (const [sx, idx] of [[-0.16, 0], [0.0, 1], [0.16, 2]]) {
      place(sx, yDeck + 0.43, 0, 0.11, 0.036, len, idx % 2 === 0 ? C.benchWood : C.benchWoodAlt);
    }
    // Backrest wooden slats facing inward (-x)
    place(0.24, yDeck + 0.65, 0, 0.04, 0.11, len, C.benchWood);
    place(0.26, yDeck + 0.79, 0, 0.04, 0.11, len, C.benchWoodAlt);
    // Dark metal end leg frames & backrest supports
    for (const ez of [-0.72, 0.72]) {
      place(0.0, yDeck + 0.02, ez, 0.50, 0.04, 0.06, C.benchMetal);
      place(-0.20, yDeck + 0.22, ez, 0.05, 0.40, 0.05, C.benchMetal);
      place(0.20, yDeck + 0.22, ez, 0.05, 0.40, 0.05, C.benchMetal);
      place(0.02, yDeck + 0.39, ez, 0.50, 0.04, 0.05, C.benchMetal);
      place(0.23, yDeck + 0.62, ez, 0.05, 0.48, 0.05, C.benchMetal);
    }
  }

  for (let k = 0; k < 4; k++) {
    buildPlazaBench(Math.PI / 4 + (k * Math.PI) / 2);
  }

  // 4 low warm-lit garden bollard lamps at the cross-walk corners (pinwheel symmetry)
  const bollardCoords = [
    [ 1.56,  4.18],
    [-1.56, -4.18],
    [ 4.18, -1.56],
    [-4.18,  1.56],
  ];
  for (const [bu, bv] of bollardCoords) {
    const g = gy(bu, bv);
    cyl(bu, bv, g - 0.18, g + 0.72, 0.075, 0.085, 8, C.bollardBody);
    cyl(bu, bv, g + 0.72, g + 0.86, 0.068, 0.068, 8, C.bollardGlow, 0.95);
    cyl(bu, bv, g + 0.86, g + 0.92, 0.088, 0.092, 8, C.bollardBody);
  }

  // ============================================================================
  // 5. MORRIS DAILEY AUDITORIUM (MDA) NORTH SQUARE MAGNOLIA TREE PLANTER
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
  // 6. LOW TRIMMED GREEN BOXWOOD HEDGE BED (~10 m) AT NORTH EDGE OF MDA PLAZA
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
  // 7. MERGE INTO ONE NON-INDEXED MESH (1 DRAW CALL) + TIGHT COLLISION POLYGONS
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

  // Tight world-coordinate collision boxes ONLY for:
  //   1. Central 1881 Bell Monument pedestal (2.4 x 2.4 m)
  //   2. MDA north square magnolia planter (4.3 x 4.3 m)
  // Leaving all Rose Garden walkways, circular plaza, and MDA concrete plaza completely walkable!
  const rectCollide = (cu, cv, halfU, halfV) => [
    toXZ(cu - halfU, cv - halfV),
    toXZ(cu + halfU, cv - halfV),
    toXZ(cu + halfU, cv + halfV),
    toXZ(cu - halfU, cv + halfV),
  ];

  mesh.userData.collide = [
    rectCollide(0, 0, 1.20, 1.20),
    rectCollide(mu, mv, 2.15, 2.15),
  ];

  return mesh;
}
