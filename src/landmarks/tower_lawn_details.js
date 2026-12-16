// landmarks/tower_lawn_details.js: Two standalone SJSU campus landmarks near Tower Lawn & Uchida Hall.
//
// 1. towerLawnFountain: Flush circular concrete plaza deck, animated filled water basin & tiered
//    central water spray plume at Tower Lawn (-191.0, 60.2), ringed by 4 benches & NW trash bin.
// 2. uchidaBikeCage: Wrought-iron SJSU secure bike enclosure ("Bike Cage") at (-218.5, 121.0) on
//    the Paseo de San Antonio island between Washington Square Hall and Uchida Hall, with island
//    curb, lamps, Paseo bollards, 14 inverted-U hoops, and 3 stylized parked bicycles.
// 3. towerAxisPlaza: Square brick-and-cedar bench planters with central lamps, palm-base shrub/sago
//    beds, and park benches along the Tower Hall brick entry axis and Science Building forecourt.
//
// Each exported builder returns ONE merged non-indexed BufferGeometry Mesh (1 draw call, <= 6,000 tris).

const CAMPUS_THETA = -0.5437; // SJSU campus grid angle (radians; +u = ENE, +v = SSE)

// Shared mesh-merging helper: non-indexed, UVs stripped, fresh vertex normals.
function finalizeMesh(THREE, parts, mergeGeometries, material, cx, y0, cz, theta = 0) {
  const clean = parts.map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    if (ni.attributes.normal) ni.deleteAttribute('normal');
    return ni;
  });
  const geo = mergeGeometries(clean, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  if (theta) mesh.rotation.y = -theta;
  return mesh;
}

// ===========================================================================
// 1. TOWER LAWN CIRCULAR FOUNTAIN WITH ANIMATED WATER (-191.0, 60.2)
// ===========================================================================
export function towerLawnFountain({ THREE, heightAt, palette, paint, mergeGeometries, material, waterMat }) {
  const CX = -191.0;
  const CZ = 60.2;
  const y0 = heightAt(CX, CZ);

  const C = {
    deck: '#ddd8cc',         // flush circular light-concrete surround deck
    deckBevel: '#cbc4b6',    // outer concrete skirt / subtle bevel edge
    joint: '#c0b9aa',        // radial concrete expansion joints
    lip: '#e5e0d4',          // low raised concrete basin lip
    basinFloor: '#557482',   // submerged dark-slate basin bottom
    water: '#4c8ca8',        // sunlit turquoise-blue fountain water
    spray: '#e4f3f9',        // aerated bright white-blue water jet plume
    foam: '#eef7fb',         // splash foam ring on water surface
    nozzleBronze: '#6f583e', // center bronze water-jet nozzle collar
    benchWood: '#a36038',    // warm campus bench wood slats
    benchWoodAlt: '#955631', // subtle slat depth variation
    benchMetal: '#2b363d',   // dark metal bench legs & looped end frames
    binBody: '#cfc5b4',      // square tan concrete trash receptacle
    binTrim: '#ded6c7',      // concrete collar bevel
    binBase: '#ada394',      // recessed concrete toe-kick
    binLid: '#272c31',       // dark recessed receptacle opening / liner
    uplight: '#ffdfa0',      // subtle night uplight dots under basin lip
  };

  const parts = [];
  const waterParts = [];
  const push = (geo, col, glow = 0) => {
    parts.push(paint(geo, col, glow));
  };
  const pushWater = (geo, col, foam = 0) => {
    waterParts.push(paint(geo, col, foam));
  };

  // Closed annular ring band on XZ plane (non-overlapping inner/outer walls + top cap)
  function ringBand(rIn, rOut, yBot, yTop, segs, col, glow = 0) {
    const pos = [];
    const quad = (p0, p1, p2, p3) => {
      pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    };
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const ib0 = [rIn * c0, yBot, rIn * s0], ib1 = [rIn * c1, yBot, rIn * s1];
      const it0 = [rIn * c0, yTop, rIn * s0], it1 = [rIn * c1, yTop, rIn * s1];
      const ob0 = [rOut * c0, yBot, rOut * s0], ob1 = [rOut * c1, yBot, rOut * s1];
      const ot0 = [rOut * c0, yTop, rOut * s0], ot1 = [rOut * c1, yTop, rOut * s1];
      quad(ob1, ob0, ot0, ot1); // outer side
      quad(ib0, ib1, it1, it0); // inner side
      quad(ot0, it0, it1, ot1); // top surface
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, glow);
  }

  // Solid disc cylinder from yBot to yTop
  const disc = (rTop, rBot, yBot, yTop, segs, col, glow = 0) => {
    push(
      new THREE.CylinderGeometry(rTop, rBot, yTop - yBot, segs, 1).translate(0, (yBot + yTop) / 2, 0),
      col,
      glow
    );
  };

  // Oriented box centered at (x, y, z) rotated around Y by rotY
  const obox = (x, y, z, w, h, d, rotY, col, glow = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    push(g, col, glow);
  };

  const SEGS = 32;

  // -------------------------------------------------------------------------
  // 1. OUTER FLUSH CIRCULAR CONCRETE SURROUND DECK (r = 6.4 m, sunk to -0.35 m)
  // -------------------------------------------------------------------------
  // Outer bevel skirt so lawn transitions cleanly into the concrete pad with zero floating
  ringBand(6.32, 6.48, -0.35, 0.068, SEGS, C.deckBevel);
  // Main flush concrete surround annulus (r = 4.85..6.38 m, y = -0.35..0.09 m)
  ringBand(4.85, 6.38, -0.35, 0.090, SEGS, C.deck);

  // 8 subtle radial expansion joint lines across the concrete deck (proud by 8 mm)
  for (let k = 0; k < 8; k++) {
    const ang = (k * Math.PI) / 4;
    const rMid = 5.61;
    obox(Math.cos(ang) * rMid, 0.094, Math.sin(ang) * rMid, 1.50, 0.008, 0.032, -ang, C.joint);
  }

  // -------------------------------------------------------------------------
  // 2. INNER WATER BASIN (r = 4.60 m) + ANIMATED CENTRAL WATER SPRAY PLUME
  // -------------------------------------------------------------------------
  // Raised concrete curb lip framing the filled water pool (r = 4.60..4.88 m, y = 0.09..0.22 m)
  ringBand(4.60, 4.88, -0.35, 0.220, SEGS, C.lip);
  // Submerged basin floor & central bronze jet hub
  disc(4.62, 4.62, -0.25, 0.055, SEGS, C.basinFloor);
  disc(0.42, 0.50, 0.05, 0.16, 14, C.nozzleBronze);
  // Subtle recessed warm night uplights on inner face of basin lip
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    obox(Math.cos(a) * 4.58, 0.175, Math.sin(a) * 4.58, 0.05, 0.032, 0.16, -a, C.uplight, 0.78);
  }

  // Subdivided concentric rippling water surface filling the basin (y = 0.145 m)
  {
    const rings = [0.0, 0.85, 1.85, 2.95, 3.90, 4.60];
    const wSeg = 28;
    const wPos = [];
    for (let r = 0; r < rings.length - 1; r++) {
      const r0 = rings[r], r1 = rings[r + 1];
      for (let i = 0; i < wSeg; i++) {
        const a0 = (i / wSeg) * Math.PI * 2, a1 = ((i + 1) / wSeg) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const p00 = [r0 * c0, 0.145, r0 * s0], p01 = [r0 * c1, 0.145, r0 * s1];
        const p10 = [r1 * c0, 0.145, r1 * s0], p11 = [r1 * c1, 0.145, r1 * s1];
        wPos.push(...p00, ...p11, ...p10);
        if (r0 > 0) wPos.push(...p00, ...p01, ...p11);
      }
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
    pushWater(wg, C.water, 0);
  }

  // Animated graceful tiered white water spray plume (tall slender central jet + staggered side sprays + splash foam)
  pushWater(new THREE.CylinderGeometry(0.04, 0.20, 2.35, 10, 5).translate(0, 0.14 + 1.175, 0), C.foam, 1);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const g = new THREE.CylinderGeometry(0.03, 0.13, 1.55, 7, 3);
    g.rotateZ(0.20);
    g.rotateY(-a);
    g.translate(Math.cos(a) * 0.28, 0.14 + 0.76, Math.sin(a) * 0.28);
    pushWater(g, C.spray, 1);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.22;
    const g = new THREE.CylinderGeometry(0.025, 0.10, 0.92, 6, 2);
    g.rotateZ(0.36);
    g.rotateY(-a);
    g.translate(Math.cos(a) * 0.52, 0.14 + 0.44, Math.sin(a) * 0.52);
    pushWater(g, C.spray, 1);
  }
  // Aerated white foam splash ring at base of central jet
  pushWater(new THREE.CylinderGeometry(0.95, 1.12, 0.04, 20, 1).translate(0, 0.16, 0), C.foam, 1);

  // -------------------------------------------------------------------------
  // 3. 4 CAMPUS BENCHES AT 90° INTERVALS ON OUTER CONCRETE RIM (r = 5.45 m)
  //    Backless slatted wood park benches with dark looped metal end frames
  //    matching Photo #12, oriented tangentially facing inward toward the basin.
  // -------------------------------------------------------------------------
  function buildBench(angle) {
    const r = 5.45;
    const bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;
    // Rotate local +x = radial outward, local +z = tangential along bench length
    const rotY = -angle;
    const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
    const place = (lx, ly, lz, w, h, d, col) => {
      const wx = bx + lx * cosR + lz * sinR;
      const wz = bz - lx * sinR + lz * cosR;
      obox(wx, ly, wz, w, h, d, rotY, col);
    };

    const yDeck = 0.09;
    const len = 1.92;
    const halfL = len / 2;

    // 4 horizontal wooden seat slats (warm cedar/redwood tone, facing inward)
    const slatXs = [-0.21, -0.07, 0.07, 0.21];
    for (let i = 0; i < slatXs.length; i++) {
      place(slatXs[i], yDeck + 0.43, 0, 0.095, 0.036, len, i % 2 === 0 ? C.benchWood : C.benchWoodAlt);
    }

    // 2 dark metal looped end-frames + 1 recessed center under-seat support bar
    for (const endZ of [-halfL + 0.14, halfL - 0.14]) {
      // Foot pads anchored cleanly onto deck
      place(0, yDeck + 0.018, endZ, 0.56, 0.036, 0.07, C.benchMetal);
      // Front & rear vertical legs
      place(-0.23, yDeck + 0.22, endZ, 0.052, 0.40, 0.055, C.benchMetal);
      place(0.23, yDeck + 0.22, endZ, 0.052, 0.40, 0.055, C.benchMetal);
      // Horizontal seat bearer cradle under slats
      place(0, yDeck + 0.395, endZ, 0.54, 0.042, 0.055, C.benchMetal);
      // Sleek looped dark-metal end armrest rails rising slightly above the seat ends (Photo #12)
      place(-0.23, yDeck + 0.49, endZ, 0.046, 0.14, 0.046, C.benchMetal);
      place(0.23, yDeck + 0.49, endZ, 0.046, 0.14, 0.046, C.benchMetal);
      place(0, yDeck + 0.555, endZ, 0.50, 0.042, 0.046, C.benchMetal);
    }
    // Under-seat longitudinal stretcher & center bracket
    place(0, yDeck + 0.355, 0, 0.06, 0.05, len - 0.32, C.benchMetal);
    place(0, yDeck + 0.395, 0, 0.48, 0.036, 0.045, C.benchMetal);
  }

  for (let k = 0; k < 4; k++) {
    buildBench((k * Math.PI) / 2);
  }

  // -------------------------------------------------------------------------
  // 4. SQUARE TAN CONCRETE TRASH RECEPTACLE ON NW EDGE (r = 5.5 m, Photo #12)
  //    In campus-rotated frame, angle = -2.26 rad places it at world NW between
  //    the WSW (-u) and NNW (-v) benches, matching Photo #12.
  // -------------------------------------------------------------------------
  {
    const binAngle = -2.18;
    const r = 5.50;
    const tx = Math.cos(binAngle) * r;
    const tz = Math.sin(binAngle) * r;
    const rotY = -binAngle;
    const yDeck = 0.09;

    // Recessed concrete toe-kick plinth
    obox(tx, yDeck + 0.035, tz, 0.64, 0.07, 0.64, rotY, C.binBase);
    // Main square tan concrete body (0.72 x 0.72 x 0.95 m total height)
    obox(tx, yDeck + 0.465, tz, 0.72, 0.79, 0.72, rotY, C.binBody);
    // Subtle beveled upper collar band
    obox(tx, yDeck + 0.890, tz, 0.74, 0.06, 0.74, rotY, C.binTrim);
    // Sloped/stepped concrete top rim surrounding recessed dark lid
    obox(tx, yDeck + 0.935, tz, 0.68, 0.035, 0.68, rotY, C.binBody);
    // Dark recessed trash opening / metal liner top
    obox(tx, yDeck + 0.948, tz, 0.44, 0.032, 0.44, rotY, C.binLid);
  }

  // Walkable flush plaza + animated water & fountain spray plume (2 draw calls total)
  const group = new THREE.Group();
  group.position.set(CX, y0, CZ);
  group.rotation.y = -CAMPUS_THETA;
  group.add(finalizeMesh(THREE, parts, mergeGeometries, material, 0, 0, 0, 0));
  group.add(finalizeMesh(THREE, waterParts, mergeGeometries, waterMat || material, 0, 0, 0, 0));
  return group;
}

// ===========================================================================
// 2. UCHIDA BIKE ENCLOSURE ("BIKE CAGE") (-218.5, 121.0)
// ===========================================================================
export function uchidaBikeCage({ THREE, heightAt, palette, paint, mergeGeometries, material }) {
  const CX = -218.5;
  const CZ = 121.0;
  const THETA = CAMPUS_THETA; // -0.5437 rad (+u = ENE, +v = SSE, -v = NNW/Paseo)
  const COS = Math.cos(THETA);
  const SIN = Math.sin(THETA);
  const y0 = heightAt(CX, CZ);

  // Maps local (u, v) to world [x, z], matching mesh.rotation.y = -THETA
  const toWorld = (u, v) => [CX + u * COS - v * SIN, CZ + u * SIN + v * COS];

  const C = {
    pad: '#d9d4c9',         // light concrete interior slab
    padJoint: '#c5bfb2',    // subtle concrete panel joints
    curb: '#c8c2b6',        // crisp raised perimeter curb
    apron: '#d1ccc0',       // exterior concrete entry apron toward Paseo
    iron: '#262c32',        // tall black wrought-iron pickets & rails
    ironDark: '#1d2228',    // heavy corner/portal posts & lock plate
    ironPlate: '#30373f',   // gate latch shield plate & keypad housing
    rack: '#aeb5bc',        // galvanized silver tubular steel bike hoops
    rackBase: '#8e969e',    // hoop anchor rail & base flanges
    signWhite: '#eceae4',   // campus info sign backing panel
    signBlue: '#0055a2',    // Spartan Blue header accent (no official seal)
    signGold: '#e5a823',    // SJSU gold graphic block accent
    signText: '#848c94',    // abstract info lines on signage plaque
    ledGreen: '#54e08a',    // tiny card-reader access LED
    lightWarm: '#ffefc2',   // subtle portal night security light
    tire: '#22262b',        // bicycle tires & saddles
    bikeChrome: '#bfc6ce',  // wheel hubs, spokes & stems
    bikeBlue: '#33608c',    // parked bicycle #1 (muted blue)
    bikeRed: '#a8443a',     // parked bicycle #2 (muted red)
    bikeGrey: '#5b656e',    // parked bicycle #3 (muted slate-grey)
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    parts.push(paint(geo, col, glow));
  };

  // Axis-aligned box in local (u, y, v)
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(yA, yB), b1 = Math.max(yA, yB);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 1e-3 || b1 - b0 < 1e-3 || c1 - c0 < 1e-3) return;
    push(
      new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2),
      col,
      glow
    );
  };

  // Open-ended tube connecting 3D point (ax, ay, az) to (bx, by, bz)
  const UP = new THREE.Vector3(0, 1, 0);
  function tube(ax, ay, az, bx, by, bz, r, segs, col, glow = 0) {
    const a = new THREE.Vector3(ax, ay, az);
    const b = new THREE.Vector3(bx, by, bz);
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(r, r, len, segs, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
    g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    push(g, col, glow);
  }

  // Enclosure dimensions: 10.0 m (u: -5.0..5.0) x 5.8 m (v: -2.9..2.9) — fits cleanly on the island
  // between Paseo de San Antonio (north, by WSQ) and the curved YUH sidewalk (south).
  const HU = 5.00;
  const HV = 2.90;
  const FU = 4.89; // fence centerline u
  const FV = 2.79; // fence centerline v
  const GATE_HW = 0.76; // 1.52 m clear gate portal centered on north side (v = -FV)

  // -------------------------------------------------------------------------
  // 1. CONCRETE PAD, CONTROL JOINTS, RAISED PERIMETER CURB & GATE APRON
  // -------------------------------------------------------------------------
  // Main concrete slab sunk -0.40 m below ground so nothing ever floats
  box(-HU, HU, -0.40, 0.10, -HV, HV, C.pad);

  // Subtle concrete control joints on slab surface
  for (const ju of [-2.75, 0, 2.75]) {
    box(ju - 0.018, ju + 0.018, 0.098, 0.106, -HV + 0.24, HV - 0.24, C.padJoint);
  }
  box(-HU + 0.24, HU - 0.24, 0.098, 0.106, -0.018, 0.018, C.padJoint);

  // Raised perimeter curb (0.22 m wide, y = 0.10..0.24 m), cut cleanly at North gate opening
  box(-HU, HU, 0.10, 0.24, HV - 0.22, HV, C.curb);                  // South curb
  box(-HU, -GATE_HW, 0.10, 0.24, -HV, -HV + 0.22, C.curb);          // North-west curb
  box(GATE_HW, HU, 0.10, 0.24, -HV, -HV + 0.22, C.curb);            // North-east curb
  box(-HU, -HU + 0.22, 0.10, 0.24, -HV + 0.22, HV - 0.22, C.curb);  // West curb (cut clean at corners)
  box(HU - 0.22, HU, 0.10, 0.24, -HV + 0.22, HV - 0.22, C.curb);    // East curb (cut clean at corners)

  // Flush entry threshold & small exterior concrete apron connecting North gate to Paseo
  box(-GATE_HW, GATE_HW, 0.095, 0.112, -HV, -HV + 0.22, C.apron);
  box(-0.98, 0.98, -0.32, 0.095, -HV - 0.42, -HV, C.apron);

  // -------------------------------------------------------------------------
  // 2. TALL BLACK WROUGHT-IRON SECURITY FENCE (y = 0.24..2.45 m)
  // -------------------------------------------------------------------------
  const Y_BOT_RAIL = 0.36;
  const Y_MID_RAIL = 1.32;
  const Y_TOP_RAIL1 = 2.16;
  const Y_TOP_RAIL2 = 2.40;
  const Y_PICKET_TOP = 2.48;

  // Square fence post with crisp cap
  function fencePost(u, v, topY = 2.50, thick = 0.09) {
    const h = thick / 2;
    box(u - h, u + h, 0.22, topY, v - h, v + h, C.ironDark);
    box(u - h - 0.016, u + h + 0.016, topY, topY + 0.038, v - h - 0.016, v + h + 0.016, C.iron);
  }

  // Fence span along u (fixed v) with 4 horizontal rails & spaced vertical pickets
  function fenceSpanU(u0, u1, v) {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const len = a1 - a0;
    for (const ry of [Y_BOT_RAIL, Y_MID_RAIL, Y_TOP_RAIL1, Y_TOP_RAIL2]) {
      box(a0, a1, ry - 0.022, ry + 0.022, v - 0.022, v + 0.022, C.iron);
    }
    const count = Math.max(2, Math.round(len / 0.42));
    for (let i = 1; i < count; i++) {
      const pu = a0 + (i / count) * len;
      box(pu - 0.012, pu + 0.012, Y_BOT_RAIL - 0.02, Y_PICKET_TOP, v - 0.012, v + 0.012, C.iron);
    }
  }

  // Fence span along v (fixed u) with 4 horizontal rails & spaced vertical pickets
  function fenceSpanV(v0, v1, u) {
    const a0 = Math.min(v0, v1), a1 = Math.max(v0, v1);
    const len = a1 - a0;
    for (const ry of [Y_BOT_RAIL, Y_MID_RAIL, Y_TOP_RAIL1, Y_TOP_RAIL2]) {
      box(u - 0.022, u + 0.022, ry - 0.022, ry + 0.022, a0, a1, C.iron);
    }
    const count = Math.max(2, Math.round(len / 0.42));
    for (let i = 1; i < count; i++) {
      const pv = a0 + (i / count) * len;
      box(u - 0.012, u + 0.012, Y_BOT_RAIL - 0.02, Y_PICKET_TOP, pv - 0.012, pv + 0.012, C.iron);
    }
  }

  // 4 corner posts
  fencePost(-FU, -FV);
  fencePost(FU, -FV);
  fencePost(-FU, FV);
  fencePost(FU, FV);

  // North side (v = -FV, Paseo de San Antonio side) — split around gate portal [-GATE_HW, +GATE_HW]
  const northMidPosts = [-3.12, 3.12];
  for (const pu of northMidPosts) fencePost(pu, -FV);
  fenceSpanU(-FU, -3.12, -FV);
  fenceSpanU(-3.12, -GATE_HW, -FV);
  fenceSpanU(GATE_HW, 3.12, -FV);
  fenceSpanU(3.12, FU, -FV);

  // South side (v = +FV) — 4 intermediate posts (~2.16 m bays)
  const southPosts = [-FU, -3.23, -1.08, 1.08, 3.23, FU];
  for (let i = 1; i < southPosts.length - 1; i++) fencePost(southPosts[i], FV);
  for (let i = 0; i < southPosts.length - 1; i++) fenceSpanU(southPosts[i], southPosts[i + 1], FV);

  // West & East sides (u = ±FU) — 2 intermediate posts each (~2.20 m bays)
  const sidePosts = [-FV, -1.10, 1.10, FV];
  for (const sideU of [-FU, FU]) {
    for (let i = 1; i < sidePosts.length - 1; i++) fencePost(sideU, sidePosts[i]);
    for (let i = 0; i < sidePosts.length - 1; i++) fenceSpanV(sidePosts[i], sidePosts[i + 1], sideU);
  }

  // -------------------------------------------------------------------------
  // 3. FRAMED TALL ACCESS GATE PORTAL (y = 0.24..2.75 m) & CAMPUS SIGNAGE
  //    On the north / Paseo de San Antonio side (v = -FV), matching Photo #8.
  // -------------------------------------------------------------------------
  // Heavy portal jamb posts rising to y = 2.75 m
  fencePost(-GATE_HW, -FV, 2.75, 0.115);
  fencePost(GATE_HW, -FV, 2.75, 0.115);

  // Overhead portal lintel header beam + lower transom bar
  box(-GATE_HW - 0.08, GATE_HW + 0.08, 2.64, 2.75, -FV - 0.06, -FV + 0.06, C.ironDark);
  box(-GATE_HW, GATE_HW, 2.42, 2.48, -FV - 0.035, -FV + 0.035, C.iron);
  // Short decorative vertical pickets in the portal transom band
  for (const tu of [-0.46, -0.16, 0.16, 0.46]) {
    box(tu - 0.012, tu + 0.012, 2.48, 2.64, -FV - 0.012, -FV + 0.012, C.iron);
  }
  // Subtle warm security downlight tucked beneath portal header (glows at night)
  box(-0.18, 0.18, 2.605, 2.64, -FV - 0.03, -FV + 0.03, C.lightWarm, 0.85);

  // Gate leaf recessed slightly inward at v = -FV + 0.025
  const GV = -FV + 0.025;
  const gL = -GATE_HW + 0.09, gR = GATE_HW - 0.09;
  box(gL, gL + 0.045, 0.18, 2.38, GV - 0.022, GV + 0.022, C.ironDark);   // hinge stile
  box(gR - 0.045, gR, 0.18, 2.38, GV - 0.022, GV + 0.022, C.ironDark);   // latch stile
  box(gL, gR, 0.18, 0.23, GV - 0.022, GV + 0.022, C.ironDark);           // bottom gate rail
  box(gL, gR, 1.18, 1.23, GV - 0.022, GV + 0.022, C.ironDark);           // mid lock rail
  box(gL, gR, 2.14, 2.18, GV - 0.022, GV + 0.022, C.ironDark);           // upper inner rail
  box(gL, gR, 2.34, 2.39, GV - 0.022, GV + 0.022, C.ironDark);           // top gate rail
  for (const pu of [-0.40, -0.14, 0.12, 0.38]) {
    box(pu - 0.012, pu + 0.012, 0.22, 2.35, GV - 0.012, GV + 0.012, C.iron);
  }
  // Solid security latch shield plate & silver push-handle (prominent in Photo #8)
  box(0.28, gR - 0.01, 0.96, 1.46, GV - 0.030, GV + 0.030, C.ironPlate);
  box(0.35, 0.56, 1.14, 1.19, GV - 0.068, GV - 0.028, C.rack);           // outer latch handle
  box(-0.42, 0.42, 1.13, 1.19, GV + 0.025, GV + 0.065, C.rack);          // interior crash bar

  // Electronic card-reader / keypad pedestal on the right gate jamb (+GATE_HW)
  box(GATE_HW + 0.04, GATE_HW + 0.18, 1.16, 1.40, -FV - 0.11, -FV + 0.01, C.ironPlate);
  box(GATE_HW + 0.08, GATE_HW + 0.14, 1.33, 1.36, -FV - 0.122, -FV - 0.105, C.ledGreen, 0.90);

  // Campus info signage plaques mounted right beside the gate (no official seal/trademark!)
  // Right main info panel (white + Spartan Blue header + gold graphic block, Photo #8)
  const sV = -FV - 0.036;
  box(1.06, 2.04, 1.24, 2.02, sV - 0.015, sV + 0.022, C.ironDark);       // steel sign frame
  box(1.09, 2.01, 1.27, 1.99, sV - 0.028, sV - 0.008, C.signWhite);      // main white panel
  box(1.09, 2.01, 1.84, 1.99, sV - 0.036, sV - 0.022, C.signBlue);       // Spartan Blue top banner
  box(1.56, 1.97, 1.32, 1.80, sV - 0.036, sV - 0.022, C.signGold);       // warm gold accent graphic
  for (let row = 0; row < 4; row++) {
    const ry = 1.72 - row * 0.11;
    box(1.14, 1.50, ry - 0.018, ry + 0.018, sV - 0.036, sV - 0.022, C.signText);
  }
  // Smaller secondary blue-and-gold badge sign on the left of the gate
  box(-1.62, -1.04, 1.48, 1.82, sV - 0.015, sV + 0.022, C.ironDark);
  box(-1.59, -1.07, 1.51, 1.79, sV - 0.028, sV - 0.008, C.signBlue);
  box(-1.55, -1.11, 1.54, 1.64, sV - 0.036, sV - 0.022, C.signGold);

  // -------------------------------------------------------------------------
  // 4. INTERIOR TUBULAR SILVER BIKE RACKS: 2 ROWS x 8 INVERTED-U HOOPS (16 TOTAL)
  //    Wide central walkway aisle (v = -0.95..+0.95) aligns cleanly with North gate.
  // -------------------------------------------------------------------------
  function invertedUHoop(hu, hv) {
    const halfSpan = 0.36; // 0.72 m hoop depth along v
    const rTube = 0.024;
    const ySlab = 0.10;
    const ySpring = 0.56;  // arch peak at y = 0.56 + 0.36 = 0.92 m

    // 2 galvanized mounting foot flanges bolted to slab
    box(hu - 0.055, hu + 0.055, ySlab, ySlab + 0.018, hv - halfSpan - 0.055, hv - halfSpan + 0.055, C.rackBase);
    box(hu - 0.055, hu + 0.055, ySlab, ySlab + 0.018, hv + halfSpan - 0.055, hv + halfSpan + 0.055, C.rackBase);

    // 2 vertical tubular steel legs (6-sided open-ended cylinders)
    const legH = ySpring - ySlab;
    push(
      new THREE.CylinderGeometry(rTube, rTube, legH, 6, 1, true).translate(hu, ySlab + legH / 2, hv - halfSpan),
      C.rack
    );
    push(
      new THREE.CylinderGeometry(rTube, rTube, legH, 6, 1, true).translate(hu, ySlab + legH / 2, hv + halfSpan),
      C.rack
    );

    // Smooth inverted-U semicircular top arch (4x6 half-torus oriented in Y-V plane)
    const arch = new THREE.TorusGeometry(halfSpan, rTube, 4, 6, Math.PI);
    arch.rotateY(Math.PI / 2); // moves XY semicircle into ZY (V-Y) plane
    arch.translate(hu, ySpring, hv);
    push(arch, C.rack);
  }

  for (const rowV of [-1.45, 1.45]) {
    // Continuous galvanized steel anchor rails tying 7 hoops cleanly along the floor
    box(-3.80, 3.80, 0.10, 0.122, rowV - 0.39, rowV - 0.33, C.rackBase);
    box(-3.80, 3.80, 0.10, 0.122, rowV + 0.33, rowV + 0.39, C.rackBase);
    for (let i = 0; i < 7; i++) {
      const hu = -3.60 + i * 1.20;
      invertedUHoop(hu, rowV);
    }
  }

  // Low concrete island retaining curb along the south/SW curved sidewalk + 2 lamp posts + 3 Paseo bollards
  box(-HU - 1.15, HU + 0.6, -0.35, 0.28, HV + 0.55, HV + 0.85, C.curb);
  box(-HU - 1.15, -HU - 0.85, -0.35, 0.28, -0.4, HV + 0.85, C.curb);
  for (const [lu, lv] of [[-HU - 0.55, -0.6], [0.9, -HV - 0.55]]) {
    push(new THREE.CylinderGeometry(0.065, 0.11, 4.1, 7).translate(lu, 2.05, lv), C.ironDark);
    push(new THREE.CylinderGeometry(0.24, 0.12, 0.22, 8).translate(lu, 4.18, lv), C.iron);
    push(new THREE.IcosahedronGeometry(0.14, 0).translate(lu, 4.02, lv), C.lightWarm, 0.85);
  }
  for (const bv of [-4.4, -5.9, -7.4]) {
    push(new THREE.CylinderGeometry(0.075, 0.08, 0.90, 8).translate(-HU - 0.3, 0.45, bv), C.bikeChrome);
  }

  // -------------------------------------------------------------------------
  // 5. 3 STYLIZED PARKED BICYCLES (MUTED BLUE, RED, SLATE-GREY)
  // -------------------------------------------------------------------------
  function parkedBike(bu, bv, rotY, frameCol) {
    const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
    const ySlab = 0.10;
    const toLocal = (lx, ly, lz) => [
      bu + lx * cosR + lz * sinR,
      ySlab + ly,
      bv - lx * sinR + lz * cosR,
    ];
    const seg = (a, b, r, col) => {
      const p0 = toLocal(a[0], a[1], a[2]);
      const p1 = toLocal(b[0], b[1], b[2]);
      tube(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], r, 4, col);
    };

    const wr = 0.31; // wheel radius
    // Front & rear wheels (torus tire + silver hub + 2 crossed spoke bars)
    for (const wz of [-0.52, 0.52]) {
      const tire = new THREE.TorusGeometry(wr, 0.026, 4, 10);
      tire.rotateY(Math.PI / 2 + rotY);
      const [wx, wy, wzW] = toLocal(0, wr, wz);
      tire.translate(wx, wy, wzW);
      push(tire, C.tire);

      // Hub axle
      seg([-0.045, wr, wz], [0.045, wr, wz], 0.022, C.bikeChrome);
      // Crossed spokes so wheels read cleanly from afar
      seg([0, wr - wr + 0.02, wz], [0, wr + wr - 0.02, wz], 0.008, C.bikeChrome);
      seg([0, wr, wz - wr + 0.02], [0, wr, wz + wr - 0.02], 0.008, C.bikeChrome);
    }

    // Diamond bicycle frame (local +z = forward toward front wheel)
    const rearAxle = [0, wr, -0.52];
    const crank = [0, 0.28, -0.08];
    const seatPostTop = [0, 0.78, -0.22];
    const headBot = [0, 0.62, 0.36];
    const headTop = [0, 0.80, 0.31];
    const frontAxle = [0, wr, 0.52];

    seg(crank, seatPostTop, 0.018, frameCol);   // seat tube
    seg(crank, headBot, 0.020, frameCol);       // down tube
    seg([0, 0.74, -0.20], headTop, 0.017, frameCol); // top tube
    seg(rearAxle, crank, 0.013, frameCol);      // chainstays
    seg(rearAxle, [0, 0.72, -0.20], 0.013, frameCol); // seatstays
    seg(headBot, headTop, 0.020, frameCol);     // head tube
    seg(headBot, frontAxle, 0.015, frameCol);   // front fork

    // Seatpost & dark saddle
    seg(seatPostTop, [0, 0.88, -0.25], 0.013, C.bikeChrome);
    const [sx, sy, sz] = toLocal(0, 0.895, -0.26);
    const saddle = new THREE.BoxGeometry(0.11, 0.045, 0.24);
    saddle.rotateY(rotY);
    saddle.translate(sx, sy, sz);
    push(saddle, C.tire);

    // Stem & handlebars
    const stemTop = [0, 0.94, 0.29];
    seg(headTop, stemTop, 0.014, C.bikeChrome);
    seg([-0.26, 0.95, 0.25], [0.26, 0.95, 0.25], 0.014, C.ironDark);
  }

  // Park 3 bikes neatly alongside interior hoops with subtle natural angle variation
  parkedBike(-2.42, -1.32, 0.14, C.bikeBlue);
  parkedBike(1.32, -1.38, -0.10, C.bikeRed);
  parkedBike(-0.32, 1.35, Math.PI + 0.12, C.bikeGrey);

  const mesh = finalizeMesh(THREE, parts, mergeGeometries, material, CX, y0, CZ, THETA);

  // ONE world-coordinate rectangle collision ring around the bike cage perimeter (10.2 m x 6.0 m)
  mesh.userData.collide = [[
    toWorld(-5.1, -3.0),
    toWorld(5.1, -3.0),
    toWorld(5.1, 3.0),
    toWorld(-5.1, 3.0),
  ]];

  return mesh;
}

// ===========================================================================
// 3. TOWER HALL ENTRY AXIS & SCIENCE FORECOURT FURNISHINGS
//    Square brick-and-wood seating planters with central lamps, ornamental
//    palm-base sago/shrub beds, and park benches along Tower Lawn walkway.
// ===========================================================================
export function towerAxisPlaza({ THREE, heightAt, paint, mergeGeometries, material }) {
  const C = {
    brick: '#8f4d3b',
    brickCap: '#a5604b',
    wood: '#9e5d36',
    woodAlt: '#8e512e',
    metal: '#283138',
    soil: '#6d5642',
    shrub: '#436f32',
    shrubLight: '#5a8940',
    palmFrond: '#4f7f38',
    lampGlow: '#ffebb8',
  };
  const parts = [];
  const push = (g, col, glow = 0) => parts.push(paint(g, col, glow));
  const obox = (x, y, z, w, h, d, rotY, col, glow = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    push(g, col, glow);
  };

  // Square brick-base & slatted-cedar seating planter (2.6 x 2.6 m) with central dark lamp post
  const planters = [
    [-241.5, 54.0], // Science Building shaded concrete court
    [-238.5, 22.8], // Tower Hall brick axis north/left flank
    [-229.5, 35.5], // Tower Hall brick axis south/right flank (facing Tower Lawn)
  ];
  const collide = [];
  const rot = -CAMPUS_THETA;
  const cR = Math.cos(CAMPUS_THETA), sR = Math.sin(CAMPUS_THETA);
  for (const [px, pz] of planters) {
    const y = heightAt(px, pz);
    obox(px, y + 0.14, pz, 2.55, 0.56, 2.55, rot, C.brick);
    obox(px, y + 0.45, pz, 2.70, 0.08, 2.70, rot, C.wood);
    obox(px, y + 0.495, pz, 1.48, 0.04, 1.48, rot, C.soil);
    // Central dark square lamp post rising from planter center
    obox(px, y + 2.25, pz, 0.11, 3.65, 0.11, rot, C.metal);
    obox(px, y + 4.10, pz, 0.46, 0.09, 0.46, rot, C.metal);
    obox(px, y + 3.96, pz, 0.24, 0.22, 0.24, rot, C.lampGlow, 0.85);
    const hs = 1.36;
    collide.push([
      [px - hs * cR + hs * sR, pz - hs * sR - hs * cR],
      [px + hs * cR + hs * sR, pz + hs * sR - hs * cR],
      [px + hs * cR - hs * sR, pz + hs * sR + hs * cR],
      [px - hs * cR - hs * sR, pz - hs * sR + hs * cR],
    ]);
  }

  // Lush ornamental fan/sago palms & green shrub clusters framing the two towering Tower Hall Axis palms
  for (const [bx, bz] of [[-231.7, 18.8], [-221.7, 28.8]]) {
    const y = heightAt(bx, bz);
    push(new THREE.CylinderGeometry(2.6, 2.8, 0.16, 12).translate(bx, y + 0.02, bz), C.soil);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.25 + 0.4;
      const sx = bx + Math.cos(a) * 1.45, sz = bz + Math.sin(a) * 1.45;
      const r = 0.72 + (k % 2) * 0.22;
      push(new THREE.IcosahedronGeometry(r, 0).scale(1.1, 0.78, 1.1).translate(sx, y + r * 0.65, sz),
        k % 2 ? C.shrubLight : C.shrub);
    }
    // Compact ornamental sago/fan palm tufts around the tall trunk base
    for (const [ox, oz, h] of [[1.3, 0.9, 1.9], [-1.2, -1.1, 2.3]]) {
      const tx = bx + ox, tz = bz + oz, ty = heightAt(tx, tz);
      push(new THREE.CylinderGeometry(0.12, 0.18, h * 0.75, 6).translate(tx, ty + h * 0.37, tz), C.soil);
      for (let f = 0; f < 7; f++) {
        const fa = (f / 7) * Math.PI * 2;
        const g = new THREE.BoxGeometry(0.28, 0.06, 1.25);
        g.rotateX(0.32);
        g.translate(0, 0, 0.62);
        g.rotateY(fa);
        g.translate(tx, ty + h * 0.78, tz);
        push(g, C.palmFrond);
      }
    }
  }

  // 4 dark-wood & metal campus park benches tucked cleanly off the walkways along Tower Lawn edges
  const benches = [
    [-226.5, 41.5, -CAMPUS_THETA + Math.PI / 2],
    [-221.5, 49.5, -CAMPUS_THETA + Math.PI / 2],
    [-225.2, 33.8, -CAMPUS_THETA + Math.PI / 2],
    [-236.2, 17.5, -CAMPUS_THETA - Math.PI / 2],
  ];
  for (const [bx, bz, brot] of benches) {
    const y = heightAt(bx, bz);
    const cb = Math.cos(brot), sb = Math.sin(brot);
    const pt = (lx, ly, lz, w, h, d, col) => obox(bx + lx * cb + lz * sb, y + ly, bz - lx * sb + lz * cb, w, h, d, brot, col);
    pt(0, 0.44, 0, 0.46, 0.06, 1.85, C.wood);
    pt(0.20, 0.72, 0, 0.06, 0.36, 1.85, C.woodAlt);
    for (const ez of [-0.75, 0.75]) {
      pt(0, 0.22, ez, 0.50, 0.44, 0.06, C.metal);
      pt(0.20, 0.62, ez, 0.06, 0.45, 0.06, C.metal);
    }
  }

  const mesh = finalizeMesh(THREE, parts, mergeGeometries, material, 0, 0, 0, 0);
  mesh.userData.collide = collide;
  return mesh;
}
