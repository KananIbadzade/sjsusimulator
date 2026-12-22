// landmarks/it_building.js: SJSU Information Technology / University Technology Services Building
// (OSM w25775903, labeled CC on the 3D campus map) and its SW mechanical enclosure (OSM w791962171).
//
// Reference sources verified:
// - Ground photo: data-images/main-campus/IT/ground-front.jpg
//   (Wikimedia Commons File:University_Technology_Services_(San_José_State_University)_-_DSC03910.JPG,
//   Daderot, CC0, 2012-02-02) — ENE facade facing Clark Hall: curved dark-navy awning ("University
//   Technology Services" / "UTS") rising above the CMU/stucco seam, 4-leaf glazed double entrance doors,
//   accessible concrete landing & ramp with single-bar black handrails (no north steps), windowless
//   smooth off-white upper stucco with vertical panel joints, finely coursed cool-grey lower CMU block,
//   and reddish-brown slatted chain-link fence & gate extending south from the SE corner.
// - Overhead views: data-images/main-campus/IT/information-technology.jpg, information-technology-earlier.jpg,
//   and data-images/details/plants-and-ground/tower-lawn-north.jpg — clean flat warm-grey membrane roof
//   (no rooftop HVAC boxes), windowless SSE & WSW walls with subtle vertical structural ribs, concrete-walled
//   WSW service yard with 3 teal/blue-grey cabinets & service door, solid pale-grey SW utility building
//   (w791962171), and ADA accessible route entering from the Clark Hall walkway into the ENE facade.
// - Cached USGS 3DEP 2020 LiDAR (CA_SantaClaraCounty_2020): main roof flat at 8.41–8.54 m (p50 = 8.49 m),
//   parapet rim at 8.70 m (p95 = 8.71 m), ENE awning protruding 1.6–2.7 m at v = -7.16..-4.71 (h = 2.99–4.53 m),
//   and WSW concrete service yard walls at u = -21..-16, v = -16.5..-6.8 (h = 1.6–2.4 m).
// - Inferred (no ground photo): NNW/NE jog walls kept plain windowless matching the rest of the Computer Center.

const SW_ENCLOSURE_RING = [
  [-193.5, -61.2],
  [-195.1, -63.6],
  [-188.2, -67.8],
  [-186.7, -65.3],
];

const DEFAULT_IT_RING = [
  [-197.3, -65.3],
  [-206.8, -80.8],
  [-193.7, -88.6],
  [-195.0, -93.1],
  [-179.3, -97.3],
  [-169.9, -81.8],
];

export default function itBuilding({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const y0 = building.base;
  const H = building.h || 8.54;

  // Normalize outer footprint ring to array of [x, z] pairs
  const rawRing = building.rings?.[0];
  const outerW = rawRing
    ? (typeof rawRing[0] === 'number'
      ? Array.from({ length: rawRing.length / 2 }, (_, i) => [rawRing[i * 2], rawRing[i * 2 + 1]])
      : rawRing.map(p => [p[0], p[1]]))
    : DEFAULT_IT_RING;

  // Local frame anchored at midpoint of SE facade (p0=[-197.3,-65.3] -> p5=[-169.9,-81.8]):
  //   +u = ENE along SE facade (ENE entrance facade sits at u ≈ +15.97, facing Clark Hall)
  //   +v = SSE outward toward Spartan Rose Garden & w791962171
  const seA = outerW[0] || DEFAULT_IT_RING[0];
  const seB = outerW[outerW.length - 1] || DEFAULT_IT_RING[5];
  const ox = (seA[0] + seB[0]) / 2;
  const oz = (seA[1] + seB[1]) / 2;
  const T = Math.atan2(seB[1] - seA[1], seB[0] - seA[0]); // ~ -0.54203 rad
  const rotY = -T;
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  // With mesh.rotation.y = rotY:
  //   world_x = ox + u * cosR + v * sinR
  //   world_z = oz - u * sinR + v * cosR
  const toUV = ([wx, wz]) => {
    const dx = wx - ox;
    const dz = wz - oz;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };
  const toXZ = (u, v) => [ox + u * cosR + v * sinR, oz - u * sinR + v * cosR];

  // Local ground elevation relative to building.base so site features sit cleanly on terrain slope
  const gy = (u, v) => {
    if (!heightAt) return 0;
    const [wx, wz] = toXZ(u, v);
    const h = heightAt(wx, wz);
    return Number.isFinite(h) ? h - y0 : 0;
  };

  function signedArea2D(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a * 0.5;
  }

  let ringUV = outerW.map(toUV);
  if (signedArea2D(ringUV) < 0) ringUV = [...ringUV].reverse();
  let encUV = SW_ENCLOSURE_RING.map(toUV);
  if (signedArea2D(encUV) < 0) encUV = [...encUV].reverse();

  // Calibrated daylight palette from ground-front.jpg and overhead campus map
  const C = {
    cmu: '#c1c5c2',          // lower floor cool-grey CMU concrete block
    cmuMortar: '#adb2af',    // fine horizontal CMU mortar courses
    seam: '#9fa4a1',         // crisp CMU/stucco transition shadow seam
    stucco: '#e5e5de',       // upper floor smooth warm off-white stucco (windowless)
    joint: '#cfd0c9',        // subtle vertical upper-wall panel control joints
    pilaster: '#dadad3',     // subtle narrow structural pilasters on SSE & WSW walls
    parapetCap: '#c4c7c4',   // thin metallic roof flashing / coping
    roof: '#9c948d',         // clean flat warm-grey membrane roof
    doorGlass: '#2d3e4a',    // entrance glazed double doors
    doorFrame: '#dcdbd2',    // warm cream-white door surround, stiles & mid lock-rails
    alum: '#b8bec4',         // silver door pull handles & metal conduit
    awningBlue: '#163d7a',   // deep SJSU navy-blue curved bullnose entrance awning
    awningSide: '#102f5e',   // shaded closed awning end cheeks
    awningTrim: '#0e2952',   // awning lower valance & underside shadow
    concrete: '#d3cfc6',     // accessible entry landing, ADA ramp & walk apron
    concreteDark: '#b8b3a8', // concrete retaining curb sides & footings
    railBlack: '#1f2328',    // black tubular steel handrails & card reader
    louverFrame: '#6a7177',  // small wall mechanical louver frame
    louverSlat: '#3d444a',   // recessed louver blades
    fenceSlat: '#8a4433',    // reddish-brown slatted chain-link fence at SE corner
    fenceSlatAlt: '#793a2b', // alternating vertical privacy slat relief
    fencePost: '#9aa2aa',    // galvanized steel fence posts, rails & gate frame
    yardWall: '#d4d6d3',     // WSW concrete service yard perimeter wall
    yardCap: '#dfe1de',      // WSW service yard wall coping
    yardSlab: '#cbc8c0',     // WSW concrete service yard floor
    binTeal: '#6c97a1',      // 3 teal/blue-grey utility cabinets / bins in WSW yard
    binDark: '#4b6f78',      // cabinet lids & recesses
    serviceDoor: '#8d9499',  // flush grey steel service doors
    serviceFrame: '#686f75', // steel service door frames
    shedWall: '#d9dbd8',     // SW utility building (w791962171) solid pale-grey walls
    shedBand: '#c7cac7',     // subtle horizontal architectural reveal on SW utility building
    plaqueBlue: '#2c5b96',   // small ADA / building sign plaque by entrance
    downlight: '#ffe4a8',    // warm soffit downlight tucked beneath blue awning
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

  const cyl = (u, v, yA, yB, rTop, rBot, segs, col, glow = 0) => {
    const h = yB - yA;
    if (h < 0.004) return;
    push(new THREE.CylinderGeometry(rTop, rBot, h, segs).translate(u, (yA + yB) / 2, v), col, glow);
  };

  const UP = new THREE.Vector3(0, 1, 0);
  function tube(ax, ay, az, bx, by, bz, r, segs, col, glow = 0) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    const g = new THREE.CylinderGeometry(r, r, len, segs);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(dx, dy, dz).normalize()));
    g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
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

  const edgeOut = (a, b) => {
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1;
    return [dv / L, -du / L];
  };

  function offsetPoly(pts, d) {
    const n = pts.length;
    return pts.map((p, i) => {
      const n1 = edgeOut(pts[(i - 1 + n) % n], p);
      const n2 = edgeOut(p, pts[(i + 1) % n]);
      let mx = n1[0] + n2[0], mv = n1[1] + n2[1];
      const ml = Math.hypot(mx, mv) || 1;
      mx /= ml; mv /= ml;
      const k = d / Math.max(0.45, mx * n1[0] + mv * n1[1]);
      return [p[0] - mx * k, p[1] - mv * k];
    });
  }

  function ringWall(outer, inner, yA, yB, col, glow = 0) {
    const pos = [];
    const quad = (p0, p1, p2, p3) => { pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); };
    const n = outer.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const oa = outer[i], ob = outer[j];
      const ia = inner[i], ib = inner[j];
      quad([ob[0], yA, ob[1]], [oa[0], yA, oa[1]], [oa[0], yB, oa[1]], [ob[0], yB, ob[1]]);
      quad([ia[0], yA, ia[1]], [ib[0], yA, ib[1]], [ib[0], yB, ib[1]], [ia[0], yB, ia[1]]);
      quad([oa[0], yB, oa[1]], [ia[0], yB, ia[1]], [ib[0], yB, ib[1]], [ob[0], yB, ob[1]]);
      quad([oa[0], yA, oa[1]], [ob[0], yA, ob[1]], [ib[0], yA, ib[1]], [ia[0], yA, ia[1]]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, glow);
  }

  function edgeBox(a, b, s0, s1, yA, yB, d0, d1, col, glow = 0) {
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
    if (L < 0.01) return;
    const len = s1 - s0, h = yB - yA, thk = d1 - d0;
    if (len < 0.004 || h < 0.004 || thk < 0.004) return;
    const tu = du / L, tv = dv / L;
    const nu = tv, nv = -tu;
    const sm = (s0 + s1) / 2;
    const dm = (d0 + d1) / 2;
    const cx = a[0] + tu * sm + nu * dm;
    const cz = a[1] + tv * sm + nv * dm;
    const ang = Math.atan2(-tv, tu);
    const g = new THREE.BoxGeometry(len, h, thk);
    g.rotateY(ang);
    g.translate(cx, (yA + yB) / 2, cz);
    push(g, col, glow);
  }

  function louverVent(a, b, sMid, w, yBot, yTop) {
    const s0 = sMid - w / 2, s1 = sMid + w / 2;
    edgeBox(a, b, s0, s1, yBot, yTop, 0.0, 0.045, C.louverFrame);
    edgeBox(a, b, s0 + 0.05, s1 - 0.05, yBot + 0.05, yTop - 0.05, 0.025, 0.055, C.louverSlat);
    const nBlades = Math.max(3, Math.floor((yTop - yBot - 0.12) / 0.15));
    for (let i = 1; i < nBlades; i++) {
      const ly = yBot + 0.06 + ((yTop - yBot - 0.12) * i) / nBlades;
      edgeBox(a, b, s0 + 0.04, s1 - 0.04, ly - 0.015, ly + 0.015, 0.048, 0.068, C.louverFrame);
    }
  }

  // ============================================================================
  // 1. MAIN 2-STORY WINDOWLESS MASSING (EXACT 6-VERTEX OSM FOOTPRINT)
  //    Calibrated to baked h = 8.54 m & 2020 LiDAR (roof 8.41–8.54 m, parapet 8.70 m)
  // ============================================================================
  const Y_FOOT = -0.55;
  const Y_MID  = 4.25;         // 21 courses of 8" CMU block (ground-front.jpg)
  const Y_ROOF = H - 0.14;     // ~8.40 m recessed flat warm-grey membrane roof
  const Y_PAR  = H + 0.16;     // ~8.70 m crisp parapet top (LiDAR p95 = 8.71 m)

  // Lower floor: cool-grey CMU concrete block
  prismUV(ringUV, Y_FOOT, Y_MID, C.cmu);

  // Crisp flush shadow transition seam between CMU block and smooth upper stucco
  ringWall(offsetPoly(ringUV, -0.018), offsetPoly(ringUV, 0.04), Y_MID - 0.02, Y_MID + 0.02, C.seam);

  // Upper floor: smooth warm off-white windowless stucco
  prismUV(ringUV, Y_MID, Y_ROOF, C.stucco);

  // Recessed clean flat warm-grey membrane roof + parapet + thin metal roof flashing
  const roofInner = offsetPoly(ringUV, 0.34);
  prismUV(roofInner, Y_ROOF - 0.04, Y_ROOF + 0.05, C.roof);
  ringWall(ringUV, roofInner, Y_ROOF, Y_PAR, C.stucco);
  ringWall(offsetPoly(ringUV, -0.025), offsetPoly(ringUV, 0.36), Y_PAR, Y_PAR + 0.06, C.parapetCap);

  // ============================================================================
  // 2. FACADE ARTICULATION: FINELY COURSED LOWER CMU, WINDOWLESS UPPER STUCCO
  //    PANEL JOINTS, SUBTLE SSE/WSW PILASTERS & SSE LOUVER VENT
  // ============================================================================
  // ENE entrance spans v = -6.55..-2.65 along the East (ENE) edge (a≈[15.94,-18.13] -> b≈[15.99,0])
  const ENT_V_CENTER = -4.60;

  for (let i = 0; i < ringUV.length; i++) {
    const a = ringUV[i];
    const b = ringUV[(i + 1) % ringUV.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.5) continue;
    const [nu, nv] = edgeOut(a, b);
    const isSE   = nv > 0.85 && L > 25;
    const isEast = nu > 0.85 && L > 12;
    const isWest = nu < -0.85 && L > 12;

    // 2a. Refined horizontal CMU mortar courses on lower half (every ~0.27 m, matching ground-front.jpg)
    for (let my = 0.28; my <= 4.06; my += 0.27) {
      if (isEast) {
        // Leave clean opening around the ENE recessed entrance doorway (v = -6.55..-2.65)
        const tv = (b[1] - a[1]) / L;
        const sDoorA = Math.min(((-6.55) - a[1]) / tv, ((-2.65) - a[1]) / tv);
        const sDoorB = Math.max(((-6.55) - a[1]) / tv, ((-2.65) - a[1]) / tv);
        if (my > 2.85) {
          edgeBox(a, b, 0.08, L - 0.08, my, my + 0.022, 0.0, 0.014, C.cmuMortar);
        } else {
          if (sDoorA > 0.18) edgeBox(a, b, 0.08, sDoorA, my, my + 0.022, 0.0, 0.014, C.cmuMortar);
          if (L - sDoorB > 0.18) edgeBox(a, b, sDoorB, L - 0.08, my, my + 0.022, 0.0, 0.014, C.cmuMortar);
        }
      } else if (isWest) {
        // Leave clean gap around WSW service door inside yard (v = -13.65..-12.35)
        const tv = (b[1] - a[1]) / L;
        const sDoorA = Math.min(((-13.65) - a[1]) / tv, ((-12.35) - a[1]) / tv);
        const sDoorB = Math.max(((-13.65) - a[1]) / tv, ((-12.35) - a[1]) / tv);
        if (my > 2.35) {
          edgeBox(a, b, 0.08, L - 0.08, my, my + 0.022, 0.0, 0.014, C.cmuMortar);
        } else {
          if (sDoorA > 0.18) edgeBox(a, b, 0.08, sDoorA, my, my + 0.022, 0.0, 0.014, C.cmuMortar);
          if (L - sDoorB > 0.18) edgeBox(a, b, sDoorB, L - 0.08, my, my + 0.022, 0.0, 0.014, C.cmuMortar);
        }
      } else {
        edgeBox(a, b, 0.08, L - 0.08, my, my + 0.022, 0.0, 0.014, C.cmuMortar);
      }
    }

    // 2b. Subtle thin vertical control joints on smooth upper stucco (matching ground-front.jpg)
    if (isEast) {
      // ENE facade: wide unbroken stucco panel above the awning; vertical joints just north of awning
      const tv = (b[1] - a[1]) / L;
      for (const jv of [-8.2, -13.4]) {
        const sp = (jv - a[1]) / tv;
        if (sp > 0.5 && sp < L - 0.5) {
          edgeBox(a, b, sp - 0.02, sp + 0.02, Y_MID + 0.02, Y_PAR - 0.02, 0.0, 0.012, C.joint);
        }
      }
    } else {
      const nBays = Math.max(1, Math.round(L / 4.55));
      for (let k = 1; k < nBays; k++) {
        const sp = (L * k) / nBays;
        edgeBox(a, b, sp - 0.02, sp + 0.02, Y_MID + 0.02, Y_PAR - 0.02, 0.0, 0.012, C.joint);
      }
    }

    // 2c. Overhead-confirmed subtle vertical structural ribs & small louver vent on SSE & WSW facades
    if (isSE) {
      // Two narrow structural pilasters visible on SSE facade in information-technology.jpg
      for (const frac of [0.33, 0.67]) {
        const sp = L * frac;
        edgeBox(a, b, sp - 0.16, sp + 0.16, Y_FOOT + 0.50, Y_PAR - 0.05, 0.0, 0.09, C.pilaster);
      }
      // Small flush grey louver vent on SSE wall visible in information-technology.jpg
      louverVent(a, b, L * 0.24, 0.95, 4.95, 5.55);
      louverVent(a, b, L * 0.78, 0.95, 4.95, 5.55);
    } else if (isWest) {
      // Subtle structural pilaster near SW end of WSW wall visible in information-technology.jpg
      edgeBox(a, b, 3.1, 3.42, Y_FOOT + 0.50, Y_PAR - 0.05, 0.0, 0.09, C.pilaster);
    }
  }

  // ============================================================================
  // 3. ENE MAIN ENTRANCE FACING CLARK HALL (u ≈ +15.97, v = -7.20..-2.00)
  //    Matched directly to ground-front.jpg (DSC03910) & 2020 LiDAR:
  //    - Curved dark-navy awning overlapping above the 4.25 m CMU/stucco seam
  //    - Two pairs of cream-framed glass double doors (4 leaves, mid lock-rail, no transom)
  //    - Raised concrete entry landing (no north steps) + ADA ramp ascending from SE
  //    - Flush walk connector to Clark Hall walkway + single-bar black handrails
  // ============================================================================
  const uEastAt = v => 15.99 + (15.94 - 15.99) * (-v / 18.13);
  const gEnt = gy(17.5, ENT_V_CENTER);
  const yLand = gEnt + 0.42;

  const V_LAND_N = -6.95; // north end of landing (clean vertical drop to grass, no steps)
  const V_LAND_S = -2.05; // south end of flat landing / top of ADA ramp
  const V_RAMP_S = 2.60;  // foot of ADA ramp meeting flush walkway apron
  const U_LAND_E = 18.58; // outer east edge of concrete landing & ramp
  const gRampS = gy(17.5, V_RAMP_S);
  const yRampBot = gRampS + 0.03;

  {
    const uW = uEastAt(ENT_V_CENTER); // ~15.977

    // --- 3a. Two paired double glass entrance doors (4 glazed leaves, v = -6.36..-2.84) ---
    const dN = ENT_V_CENTER - 1.76; // -6.36
    const dS = ENT_V_CENTER + 1.76; // -2.84
    const yDoorTop = yLand + 2.26;  // ~2.68 m above base, tucked under awning valance

    // Outer cream-white aluminum/steel portal surround
    box(uW - 0.06, uW + 0.14, yLand - 0.02, yDoorTop + 0.08, dN - 0.10, dN + 0.04, C.doorFrame);
    box(uW - 0.06, uW + 0.14, yLand - 0.02, yDoorTop + 0.08, dS - 0.04, dS + 0.10, C.doorFrame);
    box(uW - 0.06, uW + 0.14, yDoorTop - 0.04, yDoorTop + 0.08, dN - 0.10, dS + 0.10, C.doorFrame);

    // Center mullion dividing the two double-door pairs
    box(uW - 0.02, uW + 0.12, yLand, yDoorTop, ENT_V_CENTER - 0.055, ENT_V_CENTER + 0.055, C.doorFrame);

    // 4 glazed leaves (each leaf: kickplate, lower pane, mid lock-rail, upper pane, outer stiles)
    const leafRanges = [
      [dN + 0.04, ENT_V_CENTER - 0.90],
      [ENT_V_CENTER - 0.88, ENT_V_CENTER - 0.055],
      [ENT_V_CENTER + 0.055, ENT_V_CENTER + 0.88],
      [ENT_V_CENTER + 0.90, dS - 0.04],
    ];
    const yKick = yLand + 0.28;
    const yMidA = yLand + 0.96;
    const yMidB = yLand + 1.12;

    for (const [lv0, lv1] of leafRanges) {
      // Lower & upper recessed dark reflective glass panes (warm interior glow at night)
      box(uW - 0.01, uW + 0.05, yKick, yMidA, lv0 + 0.08, lv1 - 0.08, C.doorGlass, 0.58);
      box(uW - 0.01, uW + 0.05, yMidB, yDoorTop - 0.10, lv0 + 0.08, lv1 - 0.08, C.doorGlass, 0.65);
      // Leaf perimeter stiles, kickplate, mid lock-rail & top rail
      box(uW, uW + 0.095, yLand, yKick, lv0, lv1, C.doorFrame);
      box(uW, uW + 0.095, yMidA, yMidB, lv0, lv1, C.doorFrame);
      box(uW, uW + 0.095, yDoorTop - 0.10, yDoorTop, lv0, lv1, C.doorFrame);
      box(uW, uW + 0.095, yLand, yDoorTop, lv0, lv0 + 0.085, C.doorFrame);
      box(uW, uW + 0.095, yLand, yDoorTop, lv1 - 0.085, lv1, C.doorFrame);
    }

    // Vertical silver pull handles on the meeting stiles of both door pairs
    for (const hv of [ENT_V_CENTER - 0.96, ENT_V_CENTER - 0.82, ENT_V_CENTER + 0.82, ENT_V_CENTER + 0.96]) {
      box(uW + 0.095, uW + 0.145, yMidA - 0.02, yMidB + 0.16, hv - 0.014, hv + 0.014, C.alum);
    }

    // Small dark intercom / card-reader box & ADA plaque right (north) of door frame (ground-front.jpg)
    box(uW, uW + 0.09, yLand + 1.02, yLand + 1.24, dN - 0.36, dN - 0.20, C.railBlack);
    box(uW, uW + 0.03, yLand + 1.32, yLand + 1.54, dN - 0.34, dN - 0.18, C.plaqueBlue);
    box(uW, uW + 0.03, yLand + 1.30, yLand + 1.56, dN - 0.62, dN - 0.42, C.concreteDark);

    // Thin vertical galvanized conduit pipe on CMU wall north of entrance (ground-front.jpg)
    cyl(uEastAt(-8.05) + 0.035, -8.05, gEnt - 0.10, 3.65, 0.018, 0.018, 6, C.alum);

    // Warm overhead soffit downlight & twin dark vertical awning bracket stubs above doors
    box(uW + 0.55, uW + 0.95, yDoorTop + 0.06, yDoorTop + 0.11, ENT_V_CENTER - 0.35, ENT_V_CENTER + 0.35, C.downlight, 0.85);
    for (const bv of [ENT_V_CENTER - 0.90, ENT_V_CENTER + 0.90]) {
      cyl(uW + 0.40, bv, yDoorTop + 0.06, yDoorTop + 0.38, 0.035, 0.035, 6, C.railBlack);
    }

    // --- 3b. Iconic curved dark-navy bullnose awning (v = -7.20..-2.00, y = 2.68..4.65 m) ---
    // Rises ~0.40 m above the 4.25 m CMU/stucco seam (matching ground-front.jpg & 2020 LiDAR)
    const vAw0 = -7.20;
    const vAw1 = -2.00;
    const awWidth = vAw1 - vAw0; // 5.20 m
    const awDepth = 2.05;        // projects u ≈ 15.98 -> 18.03 (LiDAR 17.56..18.72)
    const yAwBot = yDoorTop;     // ~2.68 m
    const yAwSkirt = yAwBot + 0.22;
    const yAwTop = 4.65;         // clears Y_MID = 4.25 by 0.40 m
    const awSegs = 12;

    const awShape = new THREE.Shape();
    awShape.moveTo(0, yAwBot);
    awShape.lineTo(awDepth, yAwBot);
    for (let k = 0; k <= awSegs; k++) {
      const ang = (k / awSegs) * (Math.PI / 2);
      const px = Math.cos(ang) * awDepth;
      const py = yAwSkirt + Math.sin(ang) * (yAwTop - yAwSkirt);
      awShape.lineTo(px, py);
    }
    awShape.closePath();

    const awGeo = new THREE.ExtrudeGeometry(awShape, { depth: awWidth, bevelEnabled: false, curveSegments: 1 });
    awGeo.translate(uW - 0.06, 0, vAw0);
    push(awGeo, C.awningBlue);

    // Shaded closed end cheeks & crisp dark bottom valance / underside frame
    for (const sideV of [vAw0 - 0.02, vAw1]) {
      const cg = new THREE.ExtrudeGeometry(awShape, { depth: 0.022, bevelEnabled: false, curveSegments: 1 });
      cg.translate(uW - 0.06, 0, sideV);
      push(cg, C.awningSide);
    }
    box(uW - 0.04, uW + awDepth - 0.04, yAwBot - 0.03, yAwBot + 0.03, vAw0 - 0.01, vAw1 + 0.01, C.awningTrim);

    // --- 3c. Raised concrete entry landing (no north steps) + ADA ramp + walk apron ---
    box(uW - 0.08, U_LAND_E - 0.10, gEnt - 0.45, yLand, V_LAND_N + 0.10, V_LAND_S, C.concrete);
    // Non-overlapping concrete retaining curb faces on east & north sides of landing
    box(U_LAND_E - 0.10, U_LAND_E + 0.04, gEnt - 0.45, yLand + 0.01, V_LAND_N - 0.04, V_LAND_S, C.concreteDark);
    box(uW - 0.08, U_LAND_E - 0.10, gEnt - 0.45, yLand + 0.01, V_LAND_N - 0.04, V_LAND_N + 0.10, C.concreteDark);

    // Sloped ADA ramp descending south from V_LAND_S (-2.05) to V_RAMP_S (+2.60)
    const rampW = (U_LAND_E - 0.10) - (uW - 0.08);
    const rampShape = new THREE.Shape();
    rampShape.moveTo(-V_RAMP_S, gRampS - 0.45);
    rampShape.lineTo(-V_LAND_S, gEnt - 0.45);
    rampShape.lineTo(-V_LAND_S, yLand);
    rampShape.lineTo(-V_RAMP_S, yRampBot);
    rampShape.closePath();
    const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: rampW, bevelEnabled: false, curveSegments: 1 });
    rampGeo.rotateY(Math.PI / 2);
    rampGeo.translate(uW - 0.08, 0, 0);
    push(rampGeo, C.concrete);

    // Outer east concrete retaining curb along sloped ramp (cleanly abutting landing curb at V_LAND_S)
    const curbShape = new THREE.Shape();
    curbShape.moveTo(-V_RAMP_S, gRampS - 0.45);
    curbShape.lineTo(-V_LAND_S, gEnt - 0.45);
    curbShape.lineTo(-V_LAND_S, yLand + 0.01);
    curbShape.lineTo(-V_RAMP_S, yRampBot + 0.01);
    curbShape.closePath();
    const curbGeo = new THREE.ExtrudeGeometry(curbShape, { depth: 0.14, bevelEnabled: false, curveSegments: 1 });
    curbGeo.rotateY(Math.PI / 2);
    curbGeo.translate(U_LAND_E - 0.10, 0, 0);
    push(curbGeo, C.concreteDark);

    // Flush concrete connecting walkway from bottom of ramp (u=18.62) to Clark Hall path (u=22.70)
    const gWalk = gy(20.6, 1.7);
    box(U_LAND_E + 0.04, 22.70, gWalk - 0.30, gWalk + 0.035, 0.55, V_RAMP_S + 0.15, C.concrete);

    // --- 3d. Single-bar black tubular steel handrails (no mid-rail, matching ground-front.jpg) ---
    const rH = 0.90;
    const uRailE = U_LAND_E - 0.09;
    const uRailW = uW + 0.16;

    // Outer east sloped rail along ramp + level rail along landing + 90-degree north return to wall
    tube(uRailE, yRampBot + rH, V_RAMP_S - 0.06, uRailE, yLand + rH, V_LAND_S, 0.025, 6, C.railBlack);
    tube(uRailE, yLand + rH, V_LAND_S, uRailE, yLand + rH, V_LAND_N + 0.08, 0.025, 6, C.railBlack);
    tube(uRailE, yLand + rH, V_LAND_N + 0.08, uEastAt(V_LAND_N) + 0.02, yLand + rH, V_LAND_N + 0.08, 0.025, 6, C.railBlack);

    // Vertical posts along ramp (4 intervals) and landing
    for (let k = 0; k <= 3; k++) {
      const t = k / 3;
      const pv = V_RAMP_S - 0.06 + (V_LAND_S - (V_RAMP_S - 0.06)) * t;
      const py = yRampBot + (yLand - yRampBot) * t;
      cyl(uRailE, pv, py, py + rH + 0.015, 0.022, 0.024, 6, C.railBlack);
    }
    for (const pv of [-3.65, -5.25, V_LAND_N + 0.08]) {
      cyl(uRailE, pv, yLand, yLand + rH + 0.015, 0.022, 0.024, 6, C.railBlack);
    }
    cyl((uRailE + uW) * 0.5, V_LAND_N + 0.08, yLand, yLand + rH + 0.015, 0.022, 0.024, 6, C.railBlack);

    // Inner (west/south) handrail along open section of ramp beside SE corner & slatted fence
    const vInEnd = -0.15;
    const tIn = (V_RAMP_S - vInEnd) / (V_RAMP_S - V_LAND_S);
    const yInEnd = yRampBot + (yLand - yRampBot) * tIn;
    tube(uRailW, yRampBot + rH, V_RAMP_S - 0.06, uRailW, yInEnd + rH, vInEnd, 0.024, 6, C.railBlack);
    tube(uRailW, yInEnd + rH, vInEnd, uEastAt(vInEnd) + 0.01, yInEnd + rH, vInEnd, 0.024, 6, C.railBlack);
    for (let k = 0; k <= 2; k++) {
      const t = k / 2;
      const pv = V_RAMP_S - 0.06 + (vInEnd - (V_RAMP_S - 0.06)) * t;
      const py = yRampBot + (yInEnd - yRampBot) * t;
      cyl(uRailW, pv, py, py + rH + 0.015, 0.022, 0.024, 6, C.railBlack);
    }
  }

  // ============================================================================
  // 4. SE REDDISH-BROWN SLATTED CHAIN-LINK FENCE & GATE (ground-front.jpg left)
  //    Extends south from SE corner (u = 15.95, v = 0.05..5.45), stopping cleanly
  //    before the Spartan Rose Garden north boxwood hedge (v ≈ 6.2).
  // ============================================================================
  function buildSlattedFenceRun(u0, v0, u1, v1, hFence = 2.15) {
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv);
    if (L < 0.25) return;
    const ang = Math.atan2(-dv, du);
    const gm = gy((u0 + u1) / 2, (v0 + v1) / 2);

    const panel = new THREE.BoxGeometry(L, hFence - 0.14, 0.045);
    panel.rotateY(ang);
    panel.translate((u0 + u1) / 2, gm + 0.08 + (hFence - 0.14) / 2, (v0 + v1) / 2);
    push(panel, C.fenceSlat);

    const nSlats = Math.max(2, Math.floor(L / 0.34));
    for (let k = 1; k < nSlats; k++) {
      const t = k / nSlats;
      const rib = new THREE.BoxGeometry(0.055, hFence - 0.18, 0.062);
      rib.rotateY(ang);
      rib.translate(u0 + du * t, gm + 0.08 + (hFence - 0.14) / 2, v0 + dv * t);
      push(rib, C.fenceSlatAlt);
    }

    for (const ry of [gm + 0.12, gm + hFence - 0.04]) {
      tube(u0, ry, v0, u1, ry, v1, 0.028, 6, C.fencePost);
    }

    const nPosts = Math.max(1, Math.round(L / 2.2));
    for (let k = 0; k <= nPosts; k++) {
      const t = k / nPosts;
      const px = u0 + du * t, pz = v0 + dv * t;
      const gp = gy(px, pz);
      cyl(px, pz, gp - 0.20, gp + hFence + 0.06, 0.042, 0.045, 7, C.fencePost);
    }
  }

  {
    const fU = 15.95;
    buildSlattedFenceRun(fU, 0.05, fU, 5.45, 2.15);
    // Framed gate leaf next to SE building corner (visible at far left of ground-front.jpg)
    const gGate = gy(fU, 1.2);
    tube(fU + 0.03, gGate + 0.15, 0.25, fU + 0.03, gGate + 2.08, 0.25, 0.025, 6, C.fencePost);
    tube(fU + 0.03, gGate + 0.15, 2.05, fU + 0.03, gGate + 2.08, 2.05, 0.025, 6, C.fencePost);
    tube(fU + 0.03, gGate + 1.12, 0.25, fU + 0.03, gGate + 1.12, 2.05, 0.020, 6, C.fencePost);
  }

  // ============================================================================
  // 5. WSW CONCRETE-WALLED SERVICE YARD (information-technology.jpg,
  //    tower-lawn-north.jpg, & 2020 LiDAR: u = -20.9..-16.1, v = -16.6..-6.8)
  //    Clears SW tree trunk at (-17.96, -5.27) and west walkway at u = -22.9.
  // ============================================================================
  const YARD_U0 = -20.90;
  const YARD_U1 = -16.02;
  const YARD_V0 = -16.60;
  const YARD_V1 = -6.80;
  {
    const gYard = gy(-18.5, -11.7);
    const hWall = 2.05;
    const tWall = 0.22;

    // Concrete service yard floor slab inset cleanly inside perimeter walls (zero coplanar z-fighting)
    box(YARD_U0 + tWall, YARD_U1, gYard - 0.35, gYard + 0.06, YARD_V0 + tWall, YARD_V1 - tWall, C.yardSlab);

    // Non-overlapping perimeter light-grey concrete screen walls (north, west, south) + crisp coping cap
    box(YARD_U0, YARD_U1 + 0.08, gYard - 0.35, gYard + hWall, YARD_V0, YARD_V0 + tWall, C.yardWall);
    box(YARD_U0, YARD_U0 + tWall, gYard - 0.35, gYard + hWall, YARD_V0 + tWall, YARD_V1 - tWall, C.yardWall);
    box(YARD_U0, YARD_U1 + 0.08, gYard - 0.35, gYard + hWall, YARD_V1 - tWall, YARD_V1, C.yardWall);

    box(YARD_U0 - 0.03, YARD_U1 + 0.08, gYard + hWall, gYard + hWall + 0.07, YARD_V0 - 0.03, YARD_V0 + tWall + 0.03, C.yardCap);
    box(YARD_U0 - 0.03, YARD_U0 + tWall + 0.03, gYard + hWall, gYard + hWall + 0.07, YARD_V0 + tWall + 0.03, YARD_V1 - tWall - 0.03, C.yardCap);
    box(YARD_U0 - 0.03, YARD_U1 + 0.08, gYard + hWall, gYard + hWall + 0.07, YARD_V1 - tWall - 0.03, YARD_V1 + 0.03, C.yardCap);

    // 3 teal/blue-grey utility bins / cabinets lined along NW end of yard (information-technology.jpg)
    for (let k = 0; k < 3; k++) {
      const bu0 = YARD_U0 + 0.38 + k * 1.28;
      const bu1 = bu0 + 1.06;
      const bv0 = YARD_V0 + 0.35;
      const bv1 = bv0 + 1.25;
      box(bu0, bu1, gYard + 0.06, gYard + 1.32, bv0, bv1, C.binTeal);
      box(bu0 - 0.03, bu1 + 0.03, gYard + 1.32, gYard + 1.44, bv0 - 0.03, bv1 + 0.03, C.binDark);
    }

    // Recessed grey steel service door on WSW building wall inside yard (information-technology.jpg)
    const uWSW = -16.10;
    box(uWSW - 0.07, uWSW + 0.04, gYard + 0.06, gYard + 2.26, -13.60, -12.40, C.serviceFrame);
    box(uWSW - 0.05, uWSW + 0.02, gYard + 0.10, gYard + 2.18, -13.52, -12.48, C.serviceDoor);
  }

  // ============================================================================
  // 6. SW SOLID PALE-GREY UTILITY BUILDING (OSM w791962171)
  //    Exact baked polygon [-193.5,-61.2]..[-186.7,-65.3], h = 3.30 m (below IT's
  //    4.25 m CMU line per information-technology.jpg; flat inset roof + SW door).
  // ============================================================================
  {
    let ecu = 0, ecv = 0;
    for (const [u, v] of encUV) { ecu += u; ecv += v; }
    ecu /= encUV.length; ecv /= encUV.length;
    const gEnc = gy(ecu, ecv);
    const H_ENC = 3.30;
    const yEncRoof = gEnc + H_ENC - 0.28;
    const yEncPar  = gEnc + H_ENC;

    // Solid pale-grey utility walls sunk cleanly below terrain (no outward overhang toward Rose Garden hedge)
    prismUV(encUV, gEnc - 0.45, yEncRoof, C.shedWall);

    // Inset flat warm-grey membrane roof + crisp parapet + thin metal cap
    const encInner = offsetPoly(encUV, 0.22);
    prismUV(encInner, yEncRoof - 0.04, yEncRoof + 0.04, C.roof);
    ringWall(encUV, encInner, yEncRoof, yEncPar, C.shedWall);
    ringWall(offsetPoly(encUV, -0.015), offsetPoly(encUV, 0.24), yEncPar, yEncPar + 0.05, C.parapetCap);

    // Subtle horizontal reveal bands + SW service door + east louver vent
    for (let i = 0; i < encUV.length; i++) {
      const a = encUV[i], b = encUV[(i + 1) % encUV.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.4) continue;
      const [nu, nv] = edgeOut(a, b);
      edgeBox(a, b, 0.06, L - 0.06, gEnc + 1.55, gEnc + 1.60, 0.0, 0.015, C.shedBand);
      edgeBox(a, b, 0.06, L - 0.06, yEncPar - 0.24, yEncPar - 0.20, 0.0, 0.015, C.shedBand);
      if (nu < -0.7) {
        // SW-facing utility door visible in information-technology.jpg
        const sMid = L * 0.5;
        edgeBox(a, b, sMid - 0.56, sMid + 0.56, gEnc + 0.02, gEnc + 2.18, 0.0, 0.04, C.serviceFrame);
        edgeBox(a, b, sMid - 0.48, sMid + 0.48, gEnc + 0.06, gEnc + 2.10, 0.02, 0.055, C.serviceDoor);
      } else if (nu > 0.7) {
        louverVent(a, b, L * 0.5, 1.05, gEnc + 1.75, gEnc + 2.65);
      }
    }
  }

  // ============================================================================
  // 7. MERGE INTO ONE SINGLE NON-INDEXED MESH (1 DRAW CALL) + COLLISION & RAMP FLOOR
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
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = rotY;

  const yardCollide = [
    toXZ(YARD_U0, YARD_V0),
    toXZ(YARD_U0, YARD_V1),
    toXZ(YARD_U1, YARD_V1),
    toXZ(YARD_U1, YARD_V0),
  ];
  const seFenceCollide = [
    toXZ(15.80, 0.02),
    toXZ(15.80, 5.48),
    toXZ(16.12, 5.48),
    toXZ(16.12, 0.02),
  ];
  mesh.userData.collide = [
    outerW.map(([x, z]) => [x, z]),
    SW_ENCLOSURE_RING.map(([x, z]) => [x, z]),
    yardCollide,
    seFenceCollide,
  ];

  // Walkable surface on ENE concrete ADA ramp and entry landing
  mesh.userData.floorAt = (wx, wz) => {
    const [u, v] = toUV([wx, wz]);
    if (u < 15.95 || u > U_LAND_E) return -Infinity;
    if (v >= V_LAND_N && v <= V_LAND_S) return y0 + yLand;
    if (v > V_LAND_S && v <= V_RAMP_S) {
      const t = (V_RAMP_S - v) / (V_RAMP_S - V_LAND_S);
      return y0 + yRampBot + (yLand - yRampBot) * t;
    }
    return -Infinity;
  };

  return mesh;
}
