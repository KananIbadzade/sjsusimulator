// landmarks/west_garage.js: SJSU West Garage (OSM w25774765, 4th St & E San Salvador St).
// Five walkable decks, three inner ramps, a dip in the top deck that reaches deck 4, and three stair towers.
// Seen in photos: the north-west corner, from S 4th St at the Boccardo Gate (February 2012) and from the path beside the
//   gate (April 2019): stepped corner, spandrels with a slit and a thin beam below, open bays on the north side, ivy bank.
// Seen in the campus map drawing: the open south-west corner, the closed south wall with flat panels, the rail in the top deck.
// Measured (April 2020 LiDAR): top deck, dip, parapets, corner steps, tower tops, lamp posts, depth and height of the canopy.
// Inferred: how deck 4 joins the dip, and the bay widths. Decks 1 to 4 keep the levels of an earlier version (deck 4 is too high).
// From an earlier version, not checked again: kiosks, barrier arms, STOP signs, lettering, benches, stair cages, stair layout.
import { CAR_COLORS, mulberry32, pushOutAABB, buildParkedCars, addBlockText } from './garage_kit.js';

export default function westGarage({ THREE, building, paint, mergeGeometries, material }) {
  const ring = building.rings[0];
  const [bx0, bz0, bx1, bz1] = building.box;
  const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, y0 = building.base;

  // Derive exact local frame from long east edge ring[10] -> ring[11] (+V = SSE, +U = ENE across width).
  const pA = ring[10] || ring[0], pB = ring[11] || ring[1];
  const eL = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]) || 1;
  const vx = (pB[0] - pA[0]) / eL, vz = (pB[1] - pA[1]) / eL;
  const ux = vz, uz = -vx;
  const theta = Math.atan2(-uz, ux);

  const toUV = (x, z) => {
    const dx = x - cx, dz = z - cz;
    return [dx * ux + dz * uz, dx * vx + dz * vz];
  };
  const toXZ = (u, v) => [cx + u * ux + v * vx, cz + u * uz + v * vz];

  // Key structural extents in local (u, v) metres
  const U_MIN = -18.78, U_MAX = 18.57;
  const V_MIN = -78.20, V_MAX = 79.20;
  const STEP_A = -13.0, STEP_B = -9.0; // u of the steps at the open corners
  const SOUTH_CLOSED_U = -2.7;         // the south wall is closed from here to the south-east tower
  const WALL_T = 0.52;

  // 5 decks cleanly above max south terrain (+0.60 m local at v = +79)
  const Y_L1 = 0.76;
  const SLAB_T = 0.48;
  const Y_DECK = [0.76, 3.96, 7.16, 10.36, 12.84];
  const Y_TOWER_TOP = 15.70;
  const Y_FOOT = -1.25;

  // Open corners: north-west on decks 4 and 5, south-west on decks 4 and 5
  const vMinAt = (lvl, u) => {
    if (lvl < 3 || u >= STEP_B || (lvl === 3 && u >= STEP_A)) return V_MIN;
    if (lvl === 3) return -72.80;
    return u < STEP_A ? -67.90 : -72.40;
  };
  const vMaxAt = (lvl, u) => (lvl >= 3 && u < STEP_A ? 74.0 : V_MAX);

  // 3 internal ramps in center-east bay u in [0.35, 5.85]
  const RAMP_U0 = 0.35, RAMP_U1 = 5.85;
  const RAMPS = [
    { from: 0, to: 1, v0: -38.0, v1: -10.0 },
    { from: 1, to: 2, v0: 16.0, v1: 44.0 },
    { from: 2, to: 3, v0: -72.0, v1: -49.0 },
  ];
  // The east half of the top deck dips to deck 4: [v, y] along the slope. No headroom on deck 4 below it, so it is walled off there.
  const DIP = [[-42.4, Y_DECK[4]], [-5.5, 10.84], [-2.5, Y_DECK[3]], [2.5, Y_DECK[3]], [5.5, 10.84], [44.6, Y_DECK[4]]];
  const DIP_V0 = DIP[0][0], DIP_V1 = DIP[5][0];
  const inDip = v => v > DIP_V0 - 1.5 && v < DIP_V1 + 1.5;
  const SLOPES = RAMPS.map(r => ({ u1: RAMP_U1, v0: r.v0, v1: r.v1, y0: Y_DECK[r.from], y1: Y_DECK[r.to] }));
  for (const i of [0, 1, 3, 4]) SLOPES.push({ u1: U_MAX, v0: DIP[i][0], v1: DIP[i + 1][0], y0: DIP[i][1], y1: DIP[i + 1][1] });
  const dipY = (v) => {
    const i = Math.max(1, DIP.findIndex(p => p[0] >= v)), [a, ya] = DIP[i - 1], [b, yb] = DIP[i];
    return ya + ((v - a) / (b - a)) * (yb - ya);
  };
  // Openings in each deck: [u0, u1, v0, v1]
  const HOLES = [0, 1, 2, 3, 4].map(lvl => (lvl ? [[12.0, U_MAX, 73.0, V_MAX]] : []).concat(
    RAMPS.filter(r => r.to === lvl).map(r => [RAMP_U0, RAMP_U1, r.v0, r.v1]), lvl === 4 ? [[RAMP_U0, U_MAX, DIP_V0, DIP_V1]] : []));

  // Palette
  const C = {
    concrete: '#e4dfd5',
    concreteHi: '#ede9e0',
    concreteShade: '#c8c3b8',
    deck: '#b7b4ac',
    deckDark: '#9f9c94',
    mesh: '#3d444b',
    chainLink: '#8c949c',
    ivy: '#4f7838',
    ivyHi: '#628d45',
    rail: '#e6e8ea',
    railDark: '#2e343a',
    stripe: '#f0eee6',
    yellow: '#e2b636',
    red: '#c63d34',
    kioskBlue: '#1f5ea8',
    wood: '#9c6b43',
    binTan: '#bfb6a6',
    lightBar: '#f6eed8',
    sconce: '#ffd884',
    pole: '#394047',
  };

  const parts = [];
  const push = (geo, hex, glow = 0) => parts.push(paint(geo, hex, glow));
  const box = (u0, u1, ya, yb, v0, v1, hex, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(ya, yb), b1 = Math.max(ya, yb);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 0.005 || b1 - b0 < 0.005 || c1 - c0 < 0.005) return;
    push(new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2), hex, glow);
  };
  const flatQuad = (u0, u1, y, v0, v1, hex, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 0.005 || c1 - c0 < 0.005) return;
    const pos = new Float32Array([a0, y, c0, a0, y, c1, a1, y, c1, a0, y, c0, a1, y, c1, a1, y, c0]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.computeVertexNormals();
    push(g, hex, glow);
  };
  const quadU = (u, ya, yb, v0, v1, dir, hex, glow = 0) => {
    const a0 = Math.min(ya, yb), a1 = Math.max(ya, yb);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 0.004 || c1 - c0 < 0.004) return;
    const pos = dir > 0
      ? new Float32Array([u, a0, c1, u, a0, c0, u, a1, c0, u, a0, c1, u, a1, c0, u, a1, c1])
      : new Float32Array([u, a0, c0, u, a0, c1, u, a1, c1, u, a0, c0, u, a1, c1, u, a1, c0]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    push(g, hex, glow);
  };
  const rampGeo = (u0, u1, yA, yB, vA, vB, thick, hex, glow = 0) => {
    const len = Math.hypot(vB - vA, yB - yA);
    const ang = Math.atan2(yB - yA, vB - vA);
    const g = new THREE.BoxGeometry(u1 - u0, thick, len);
    g.rotateX(-ang);
    g.translate((u0 + u1) / 2, (yA + yB) / 2 - thick * 0.5, (vA + vB) / 2);
    push(g, hex, glow);
  };
  const rampAlongU = (uA, uB, yA, yB, v0, v1, thick, hex) => {
    const len = Math.hypot(uB - uA, yB - yA);
    const ang = Math.atan2(yB - yA, uB - uA);
    const g = new THREE.BoxGeometry(len, thick, v1 - v0);
    g.rotateZ(ang);
    g.translate((uA + uB) / 2, (yA + yB) / 2 - thick * 0.5, (v0 + v1) / 2);
    push(g, hex);
  };

  const hasDeckAt = (lvl, u, v) => {
    if (u < U_MIN - 0.05 || u > U_MAX + 0.05) return false;
    if (v < vMinAt(lvl, u) - 0.05 || v > vMaxAt(lvl, u) + 0.05) return false;
    return !HOLES[lvl].some(h => u > h[0] && u < h[1] && v > h[2] && v < h[3]);
  };

  const emitDeckSlab = (lvl) => {
    const yTop = Y_DECK[lvl], yBot = yTop - SLAB_T;
    const buildRegion = (uA, uB, vA, vB) => {
      if (uB - uA < 0.05 || vB - vA < 0.05) return;
      const h = HOLES[lvl].find(q => uA < q[1] && uB > q[0] && vA < q[3] && vB > q[2]);
      if (h) {
        const cu0 = Math.max(uA, h[0]), cu1 = Math.min(uB, h[1]);
        buildRegion(uA, h[0], vA, vB);
        buildRegion(h[1], uB, vA, vB);
        buildRegion(cu0, cu1, vA, h[2]);
        buildRegion(cu0, cu1, h[3], vB);
        return;
      }
      box(uA, uB, yBot, yTop, vA, vB, C.deck);
      if (lvl > 0) box(uA, uB, yBot - 0.02, yBot, vA, vB, C.concreteShade);
    };
    const e = 0.06; // the slab edge stays behind the face of the walls
    for (const [a, b] of [[U_MIN, STEP_A], [STEP_A, STEP_B], [STEP_B, U_MAX - 2 * e]]) buildRegion(a + e, b + e, vMinAt(lvl, a + 1) + e, vMaxAt(lvl, a + 1) - e);
  };

  // Colliders: fullHeight = true checks all elevations [Y_FOOT..Y_TOWER_TOP]; otherwise filtered by levelFromY
  const colliders = [];
  const addWall = (minL, maxL, u0, u1, v0, v1, hex = C.concrete, ya = null, yb = null, fullHeight = false) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (ya !== null && yb !== null) box(a0, a1, ya, yb, c0, c1, hex);
    colliders.push({ minL, maxL, u0: a0, u1: a1, v0: c0, v1: c1, fullHeight });
  };

  // =========================================================================
  // 1. DECK SLABS, SPANDRELS, PIERS & STEPPED CORNERS
  // =========================================================================
  // One spandrel with a light sill, and the thin beam and slit below it
  const rim = (lvl, u0, u1, v0, v1) => {
    const yD = Y_DECK[lvl], yb = yD - SLAB_T - 0.03;
    addWall(lvl, lvl, u0, u1, v0, v1, C.concrete, yb, yD + 1.15);
    box(u0 - 0.04, u1 + 0.04, yD + 1.05, yD + 1.23, v0 - 0.04, v1 + 0.04, C.concreteHi);
    box(u0 + 0.10, u1 - 0.10, yb - 0.46, yb - 0.30, v0 + 0.10, v1 - 0.10, C.concrete);
  };
  for (let lvl = 0; lvl < 5; lvl++) {
    const yD = Y_DECK[lvl], T = WALL_T;
    emitDeckSlab(lvl);
    const vA = vMinAt(lvl, U_MIN + 1), vB = vMinAt(lvl, STEP_A + 1), vS = vMaxAt(lvl, U_MIN + 1);
    const pierTop = (u, v) => (lvl < 4 && hasDeckAt(lvl + 1, u, v) ? Y_DECK[lvl + 1] - 0.10 : yD + 1.15);
    const eastEnd = 72.50;

    if (lvl === 0) {
      const wall = (u0, u1, v0, v1) => addWall(0, 0, u0, u1, v0, v1, C.concrete, Y_FOOT, yD + 1.25);
      const m0 = yD + 1.25, m1 = Y_DECK[1] - SLAB_T;
      wall(U_MIN, U_MIN + T, V_MIN, -6.50);
      wall(U_MIN, U_MIN + T, 14.94, V_MAX);
      wall(U_MAX - T, U_MAX, V_MIN, eastEnd);
      wall(U_MIN, SOUTH_CLOSED_U, V_MAX - T, V_MAX);
      wall(U_MIN, 8.98, V_MIN, V_MIN + T);
      wall(16.53, U_MAX, V_MIN, V_MIN + T);
      box(U_MIN + 0.14, U_MIN + 0.34, m0, m1, V_MIN + 1.5, -7.2, C.mesh);
      box(U_MIN + 0.14, U_MIN + 0.34, m0, m1, 15.6, V_MAX - 1.5, C.mesh);
      box(U_MAX - 0.34, U_MAX - 0.14, m0, m1, V_MIN + 1.5, eastEnd - 1.0, C.mesh);
      box(U_MIN + 1.0, SOUTH_CLOSED_U, m0, m1, V_MAX - 0.34, V_MAX - 0.14, C.mesh);
      box(U_MIN + 1.0, 8.9, m0, m1, V_MIN + 0.14, V_MIN + 0.34, C.mesh);
    } else {
      rim(lvl, U_MIN, U_MIN + T, vA, 9.85);
      rim(lvl, U_MIN, U_MIN + T, 14.94, vS);
      rim(lvl, U_MAX - T, U_MAX, V_MIN, eastEnd);
      // North side, with the returns of the stepped corner
      rim(lvl, U_MIN, vA > vB ? STEP_A + T : STEP_A, vA, vA + T);
      rim(lvl, STEP_A, vB > V_MIN ? STEP_B + T : STEP_B, vB, vB + T);
      rim(lvl, STEP_B, 8.98, V_MIN, V_MIN + T);
      rim(lvl, 16.53, U_MAX, V_MIN, V_MIN + T);
      if (vA > vB) rim(lvl, STEP_A, STEP_A + T, vB, vA + T);
      if (vB > V_MIN) rim(lvl, STEP_B, STEP_B + T, V_MIN, vB + T);
      // South side, with the open corner
      rim(lvl, U_MIN, STEP_A + T, vS - T, vS);
      if (vS < V_MAX) rim(lvl, STEP_A, STEP_A + T, vS - T, V_MAX);
      rim(lvl, STEP_A, SOUTH_CLOSED_U, V_MAX - T, V_MAX);
    }
    // West and east piers
    for (let v = -78.2; v <= V_MAX + 0.2; v += 7.8) {
      const vp = Math.min(vS - 0.35, v);
      if (vp < vA + 1.0 || (lvl === 0 && vp > -7.2 && vp < 15.5)) continue;
      box(U_MIN - 0.03, U_MIN + T + 0.05, yD, pierTop(U_MIN + 1.0, vp), vp - 0.32, vp + 0.32, C.concrete);
    }
    const eastTop = lvl < 4 ? Y_DECK[lvl + 1] - 0.10 : yD + 1.15;
    for (let v = -78.0; v <= eastEnd - 0.5; v += 7.8) box(U_MAX - T - 0.05, U_MAX + 0.03, yD, eastTop, v - 0.32, v + 0.32, C.concrete);
    box(U_MAX - T - 0.04, U_MAX + 0.04, yD, eastTop, 10.5, 16.5, C.concrete);
    // Wide corner piers at each step of the north side, then the plain piers
    for (const [u, w] of [[U_MIN, 1.4], [STEP_A, 1.4], [STEP_B, 1.4], [-0.6, 0.64], [7.9, 1.08]]) {
      const v = vMinAt(lvl, u + 0.5), top = pierTop(u + 0.7, v + 0.3);
      box(u - 0.03, u + w, yD, top, v - 0.03, v + T + 0.05, C.concrete);
      if (u === U_MIN || (u < 0 && v < vMinAt(lvl, u - 0.5))) box(u - 0.03, u + T + 0.05, yD, top, v - 0.03, v + 1.4, C.concrete);
    }
    for (const [u, w] of [[U_MIN + 0.7, 0.73], [STEP_A + 0.7, 0.73], [-3.05, 0.32]]) {
      const v = vMaxAt(lvl, u);
      box(u - w, u + w, yD, pierTop(u, v - 0.3), v - T - 0.05, v + 0.03, C.concrete);
    }
  }

  // Closed south wall with flat panels
  addWall(0, 4, SOUTH_CLOSED_U, 11.60, V_MAX - WALL_T, V_MAX, C.concrete, Y_FOOT, Y_DECK[4] + 1.15, true);
  box(SOUTH_CLOSED_U, 11.60, Y_DECK[4] + 1.05, Y_DECK[4] + 1.23, V_MAX - WALL_T - 0.04, V_MAX + 0.04, C.concreteHi);
  for (const u of [0.85, 4.4, 7.95]) box(u - 0.03, u + 0.03, Y_L1, Y_DECK[4] + 1.0, V_MAX, V_MAX + 0.015, C.concreteShade);
  for (const y of [Y_DECK[1], Y_DECK[2], Y_DECK[3]]) box(SOUTH_CLOSED_U + 0.3, 11.5, y - 0.03, y + 0.03, V_MAX, V_MAX + 0.02, C.concreteShade);

  // North ivy bank, benches and trash bins
  box(-17.5, 8.2, Y_FOOT, -0.15, V_MIN - 2.6, V_MIN, C.ivy);
  box(-17.5, 8.2, -0.15, 0.25, V_MIN - 1.8, V_MIN, C.ivyHi);
  box(-17.7, 8.4, Y_FOOT, -0.10, V_MIN - 2.75, V_MIN - 2.55, C.concreteShade);
  for (const bu of [-2.4, 2.2]) {
    box(bu - 0.95, bu + 0.95, -0.52, -0.42, V_MIN - 3.65, V_MIN - 3.05, C.wood);
    box(bu - 0.95, bu + 0.95, -0.42, -0.04, V_MIN - 3.12, V_MIN - 3.04, C.wood);
    box(bu - 0.85, bu - 0.75, -0.88, -0.50, V_MIN - 3.62, V_MIN - 3.08, C.railDark);
    box(bu + 0.75, bu + 0.85, -0.88, -0.50, V_MIN - 3.62, V_MIN - 3.08, C.railDark);
  }
  box(5.0, 5.75, -0.88, -0.05, V_MIN - 3.60, V_MIN - 2.95, C.binTan);

  // Sign on the deck 3 spandrel at the NW corner ("SAN JOSE STATE UNIVERSITY / WEST GARAGE")
  addBlockText('SAN JOSE STATE UNIVERSITY', {
    sCenter: -68.5, yCenter: Y_DECK[2] + 0.72, letterH: 0.28, maxW: 11.8,
    emitRect: (s0, s1, ya, yb) => quadU(U_MIN - 0.04, ya, yb, s0, s1, -1, C.railDark),
  });
  addBlockText('WEST GARAGE', {
    sCenter: -68.5, yCenter: Y_DECK[2] + 0.30, letterH: 0.34, maxW: 11.8,
    emitRect: (s0, s1, ya, yb) => quadU(U_MIN - 0.04, ya, yb, s0, s1, -1, C.railDark),
  });

  // =========================================================================
  // 2. 4TH ST IVY BANKS, 3-LANE ENTRANCE CANOPY, TICKET KIOSKS & BARRIER GATES
  // =========================================================================
  for (const [va, vb] of [[-75.5, -7.2], [15.6, 77.5]]) {
    box(U_MIN - 2.4, U_MIN, Y_FOOT, Y_L1 - 0.35, va, vb, C.ivy);
    box(U_MIN - 1.5, U_MIN, Y_L1 - 0.35, Y_L1 + 0.25, va, vb, C.ivyHi);
    colliders.push({ minL: 0, maxL: 0, u0: U_MIN - 2.4, u1: U_MIN, v0: va, v1: vb });
  }

  const entU0 = -21.05;
  box(entU0, U_MIN + 0.1, Y_L1 + 2.86, Y_L1 + 3.60, -6.50, 9.85, C.concrete);
  box(entU0 - 0.05, U_MIN + 0.1, Y_L1 + 3.54, Y_L1 + 3.66, -6.55, 9.90, C.concreteHi);
  addWall(0, 0, entU0, entU0 + 0.72, -6.50, -5.60, C.concrete, Y_FOOT, Y_L1 + 2.88);
  addWall(0, 0, entU0, entU0 + 0.72, 9.05, 9.85, C.concrete, Y_FOOT, Y_L1 + 2.88);

  // Two median islands dividing 3 vehicle bays (Entrance north, Middle, Exit south) + kiosks & barrier gate arms
  for (const [iv0, iv1, openArm] of [[-1.25, -0.25, true], [4.20, 5.20, false]]) {
    addWall(0, 0, -20.40, -15.40, iv0, iv1, C.concreteShade, Y_FOOT, Y_L1 + 0.22);
    box(-20.45, -15.40, Y_L1 + 0.05, Y_L1 + 0.24, iv0 - 0.04, iv0 + 0.04, C.red);
    box(-20.45, -15.40, Y_L1 + 0.05, Y_L1 + 0.24, iv1 - 0.04, iv1 + 0.04, C.red);
    box(-19.80, -19.20, Y_L1 + 0.22, Y_L1 + 2.88, iv0 + 0.12, iv1 - 0.12, C.concrete);
    // Blue-and-white automated ticket dispenser kiosk
    box(-18.80, -17.90, Y_L1 + 0.22, Y_L1 + 1.48, iv0 + 0.14, iv1 - 0.14, C.concreteHi);
    box(-18.75, -17.95, Y_L1 + 0.85, Y_L1 + 1.38, iv0 + 0.10, iv1 - 0.10, C.kioskBlue);
    // Gate arm motor housing & red/white striped barrier arm
    box(-17.20, -16.60, Y_L1 + 0.22, Y_L1 + 1.15, iv0 + 0.16, iv1 - 0.16, C.yellow);
    if (openArm) {
      // North Entrance arm raised open so player walks/rides straight inside!
      const arm = new THREE.BoxGeometry(0.10, 0.12, 3.20);
      arm.rotateX(0.70);
      arm.translate(-16.90, Y_L1 + 1.65, iv0 - 1.32);
      push(arm, C.red);
    } else {
      // Exit lane lowered striped horizontal barrier arm
      for (let s = 0; s < 6; s++) {
        const av0 = iv1 + 0.1 + s * 0.58, av1 = av0 + 0.56;
        box(-16.98, -16.82, Y_L1 + 0.92, Y_L1 + 1.04, av0, av1, s % 2 === 0 ? C.red : C.stripe);
      }
    }
    // Red octagonal STOP sign on post facing 4th St
    box(-20.02, -19.94, Y_L1 + 0.22, Y_L1 + 2.25, iv0 + 0.45, iv0 + 0.53, C.pole);
    box(-20.06, -19.92, Y_L1 + 1.88, Y_L1 + 2.48, iv0 + 0.20, iv0 + 0.78, C.red);
  }
  // Middle lane lowered barrier arm + white STOP pavement bars
  for (let s = 0; s < 6; s++) {
    const av0 = -0.15 + s * 0.70, av1 = av0 + 0.68;
    box(-16.98, -16.82, Y_L1 + 0.92, Y_L1 + 1.04, av0, av1, s % 2 === 0 ? C.red : C.stripe);
  }
  for (const bv of [-5.2, -1.45, 0.0, 4.0, 5.4, 8.7]) {
    box(-20.50, -20.20, Y_L1 - 0.1, Y_L1 + 0.95, bv - 0.12, bv + 0.12, C.yellow);
  }
  addBlockText('ENTRANCE', {
    sCenter: -3.1, yCenter: Y_L1 + 3.22, letterH: 0.40, maxW: 5.0,
    emitRect: (s0, s1, ya, yb) => quadU(entU0 - 0.04, ya, yb, s0, s1, -1, C.railDark),
  });
  addBlockText('CLEARANCE 6-6', {
    sCenter: 2.2, yCenter: Y_L1 + 3.20, letterH: 0.22, maxW: 3.8,
    emitRect: (s0, s1, ya, yb) => quadU(entU0 - 0.04, ya, yb, s0, s1, -1, C.railDark),
  });
  rampAlongU(-24.0, U_MIN + 0.05, -0.05, Y_L1, -6.2, 9.5, 0.35, C.deckDark);

  // =========================================================================
  // 3. INTERNAL RAMPS, COLUMNS & LIGHTING (5 LEVELS)
  // =========================================================================
  for (const r of RAMPS) {
    const yA = Y_DECK[r.from], yB = Y_DECK[r.to];
    rampGeo(RAMP_U0 + 0.04, RAMP_U1 - 0.04, yA, yB, r.v0, r.v1, 0.36, C.deckDark);
    rampGeo(RAMP_U0 + 0.04, RAMP_U0 + 0.24, yA + 0.18, yB + 0.18, r.v0, r.v1, 0.20, C.yellow);
    rampGeo(RAMP_U1 - 0.24, RAMP_U1 - 0.04, yA + 0.18, yB + 0.18, r.v0, r.v1, 0.20, C.yellow);
    const yTopL = Y_DECK[r.to];
    addWall(r.to, r.to, RAMP_U0 - 0.22, RAMP_U0 + 0.06, r.v0, r.v1, C.concrete, yTopL, yTopL + 1.05);
    addWall(r.to, r.to, RAMP_U1 - 0.06, RAMP_U1 + 0.22, r.v0, r.v1, C.concrete, yTopL, yTopL + 1.05);
    addWall(r.to, r.to, RAMP_U0 - 0.22, RAMP_U1 + 0.22, r.v0 - 0.24, r.v0 + 0.04, C.concrete, yTopL, yTopL + 1.05);
  }

  // Slopes of the top deck, the parapet along them, and the walls that close deck 4 below
  for (const q of SLOPES.slice(3)) rampGeo(RAMP_U0, U_MAX - 0.06, q.y0, q.y1, q.v0, q.v1, 0.36, C.deck);
  addWall(4, 4, 0.05, 0.35, DIP_V0, DIP_V1, C.concrete, Y_DECK[4] - SLAB_T - 0.03, Y_DECK[4] + 1.15);
  box(0.01, 0.39, Y_DECK[4] + 1.05, Y_DECK[4] + 1.23, DIP_V0 - 0.04, DIP_V1 + 0.04, C.concreteHi);
  for (const [a, b] of [[DIP_V0, DIP[2][0]], [DIP[3][0], DIP_V1]]) addWall(3, 3, 0.07, 0.33, a, b, C.concreteShade, Y_DECK[3], Y_DECK[4] - SLAB_T);
  for (const v of [DIP_V0, DIP_V1 - 0.3]) addWall(3, 3, 0.33, U_MAX - WALL_T, v, v + 0.3, C.concreteShade, Y_DECK[3], Y_DECK[4] - 0.40);

  const colVs = [-63.0, -47.0, -31.0, -15.0, 1.0, 17.0, 33.0, 49.0, 65.0];
  for (let lvl = 0; lvl < 4; lvl++) {
    const yD = Y_DECK[lvl], yCeil = Y_DECK[lvl + 1] - SLAB_T;
    const vNw = vMinAt(lvl, -12);
    for (const cv of colVs) {
      if (cv < vNw + 3.0) continue;
      if (!(lvl === 0 && cv > -6 && cv < 10)) addWall(lvl, lvl, -13.25, -12.75, cv - 0.25, cv + 0.25, C.concreteShade, yD, yCeil);
      if (!(lvl === 0 && cv > -6 && cv < 10)) addWall(lvl, lvl, -0.60, -0.10, cv - 0.25, cv + 0.25, C.concreteShade, yD, yCeil);
      if (lvl < 3 || !inDip(cv)) addWall(lvl, lvl, 12.65, 13.15, cv - 0.25, cv + 0.25, C.concreteShade, yD, yCeil);
    }
    for (let lv = vNw + 8; lv <= 68; lv += 11.5) {
      box(-9.8, -9.4, yCeil - 0.12, yCeil - 0.01, lv - 1.8, lv + 1.8, C.lightBar, 0.88);
      if (lvl < 3 || !inDip(lv)) box(9.2, 9.6, yCeil - 0.12, yCeil - 0.01, lv - 1.8, lv + 1.8, C.lightBar, 0.88);
    }
  }

  for (const pv of [-63.4, -44.6, -24.4, -5.0, 5.6, 25.6, 44.6, 62.6]) {
    const yR = Y_DECK[4];
    box(-0.45, -0.20, yR, yR + 0.55, pv - 0.25, pv + 0.25, C.concreteHi);
    box(-0.38, -0.27, yR + 0.55, yR + 10.30, pv - 0.06, pv + 0.06, C.pole);
    box(-1.35, 0.70, yR + 10.22, yR + 10.36, pv - 0.06, pv + 0.06, C.pole);
    box(-1.45, -0.95, yR + 10.08, yR + 10.22, pv - 0.16, pv + 0.16, C.lightBar, 0.92);
    box(0.30, 0.80, yR + 10.08, yR + 10.22, pv - 0.16, pv + 0.16, C.lightBar, 0.92);
  }

  // =========================================================================
  // 4. THREE WALKABLE EXTERIOR STAIR TOWERS (VERTICAL-PICKET RAILS & CHAIN-LINK CAGES)
  // =========================================================================
  const stairs = [];
  const landings = [];
  const addStairFlight = (axis, fixed0, fixed1, s0, s1, yA, yB, steps = 6) => {
    const ds = (s1 - s0) / steps, dy = (yB - yA) / steps;
    for (let i = 0; i < steps; i++) {
      const sa = s0 + i * ds, sb = sa + ds;
      const yt = yA + (i + 1) * dy;
      const yb = Math.max(yA - 0.15, yt - Math.abs(dy) - 0.14);
      if (axis === 'u') box(sa, sb, yb, yt, fixed0, fixed1, C.deck);
      else box(fixed0, fixed1, yb, yt, sa, sb, C.deck);
    }
    const minS = Math.min(s0, s1), maxS = Math.max(s0, s1);
    stairs.push({
      u0: axis === 'u' ? minS : fixed0,
      u1: axis === 'u' ? maxS : fixed1,
      v0: axis === 'u' ? fixed0 : minS,
      v1: axis === 'u' ? fixed1 : maxS,
      evalY: (u, v) => {
        const s = axis === 'u' ? u : v;
        const t = Math.max(0, Math.min(1, (s - s0) / (s1 - s0)));
        return yA + t * (yB - yA);
      },
    });
  };
  // Vertical-picket steel guardrail panel along U or V edge
  const addPicketRail = (axis, fixed, s0, s1, yBase, h = 1.05, step = 1.05) => {
    if (axis === 'u') {
      box(s0, s1, yBase + h - 0.06, yBase + h, fixed - 0.04, fixed + 0.04, C.rail);
      box(s0, s1, yBase + 0.08, yBase + 0.13, fixed - 0.03, fixed + 0.03, C.rail);
      for (let u = s0 + 0.1; u <= s1 - 0.05; u += step) box(u - 0.02, u + 0.02, yBase + 0.08, yBase + h, fixed - 0.02, fixed + 0.02, C.rail);
    } else {
      box(fixed - 0.04, fixed + 0.04, yBase + h - 0.06, yBase + h, s0, s1, C.rail);
      box(fixed - 0.03, fixed + 0.03, yBase + 0.08, yBase + 0.13, s0, s1, C.rail);
      for (let v = s0 + 0.1; v <= s1 - 0.05; v += step) box(fixed - 0.02, fixed + 0.02, yBase + 0.08, yBase + h, v - 0.02, v + 0.02, C.rail);
    }
  };
  // Chain-link security cage screen enclosing ground under-stair bay (dark mesh panel + steel frame)
  const addChainLinkCage = (axis, fixed, s0, s1, yBot, yTop) => {
    if (axis === 'u') {
      box(s0 + 0.04, s1 - 0.04, yBot + 0.04, yTop - 0.04, fixed - 0.015, fixed + 0.015, C.mesh);
      box(s0, s1, yTop - 0.06, yTop, fixed - 0.03, fixed + 0.03, C.chainLink);
      box(s0, s0 + 0.06, yBot, yTop, fixed - 0.04, fixed + 0.04, C.chainLink);
      box(s1 - 0.06, s1, yBot, yTop, fixed - 0.04, fixed + 0.04, C.chainLink);
      for (let u = s0 + 0.85; u < s1 - 0.3; u += 0.95) box(u - 0.02, u + 0.02, yBot, yTop, fixed - 0.02, fixed + 0.02, C.chainLink);
      box(s0, s1, (yBot + yTop) * 0.5 - 0.02, (yBot + yTop) * 0.5 + 0.02, fixed - 0.02, fixed + 0.02, C.chainLink);
    } else {
      box(fixed - 0.015, fixed + 0.015, yBot + 0.04, yTop - 0.04, s0 + 0.04, s1 - 0.04, C.mesh);
      box(fixed - 0.03, fixed + 0.03, yTop - 0.06, yTop, s0, s1, C.chainLink);
      box(fixed - 0.04, fixed + 0.04, yBot, yTop, s0, s0 + 0.06, C.chainLink);
      box(fixed - 0.04, fixed + 0.04, yBot, yTop, s1 - 0.06, s1, C.chainLink);
      for (let v = s0 + 0.85; v < s1 - 0.3; v += 0.95) box(fixed - 0.02, fixed + 0.02, yBot, yTop, v - 0.02, v + 0.02, C.chainLink);
      box(fixed - 0.02, fixed + 0.02, (yBot + yTop) * 0.5 - 0.02, (yBot + yTop) * 0.5 + 0.02, s0, s1, C.chainLink);
    }
  };

  // A. SE Corner Stair Tower & Wall Sign (u in [11.50, 18.57], v in [72.50, 79.20])
  {
    const tu0 = 11.50, tu1 = U_MAX, tv0 = 72.50, tv1 = V_MAX;
    addWall(0, 4, tu0, tu0 + 0.55, tv0, tv1, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    // Solid East shear wall (2 cm proud of slab edge to prevent z-fighting) + full-height colliders
    addWall(0, 4, tu1 - 0.52, tu1 + 0.02, tv0, tv1, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    // North wall with open doorway u in [12.05, 14.55] on Levels 1-5
    addWall(0, 4, tu0, 12.05, tv0, tv0 + 0.52, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    addWall(0, 4, 14.55, tu1, tv0, tv0 + 0.52, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    box(12.05, 14.55, Y_DECK[4] + 2.50, Y_TOWER_TOP, tv0, tv0 + 0.52, C.concrete);
    // Central flight-divider collider inside SE tower (stops 1.2 m clear of landings)
    colliders.push({ minL: 0, maxL: 4, u0: 14.72, u1: 15.08, v0: tv0 + 2.40, v1: tv1 - 1.75, fullHeight: true });

    // Raised right-reading wall lettering ("SAN JOSE STATE UNIVERSITY / WEST GARAGE") + red fire standpipe + yellow bollard
    addBlockText('SAN JOSE STATE UNIVERSITY', {
      sCenter: 75.85, yCenter: 9.20, letterH: 0.28, maxW: 5.9,
      emitRect: (s0, s1, ya, yb) => quadU(tu1 + 0.05, ya, yb, 2 * 75.85 - s1, 2 * 75.85 - s0, 1, C.railDark),
    });
    addBlockText('WEST GARAGE', {
      sCenter: 75.85, yCenter: 8.62, letterH: 0.40, maxW: 5.9,
      emitRect: (s0, s1, ya, yb) => quadU(tu1 + 0.05, ya, yb, 2 * 75.85 - s1, 2 * 75.85 - s0, 1, C.railDark),
    });
    box(tu1 + 0.02, tu1 + 0.14, Y_L1 - 0.1, Y_L1 + 0.9, 73.1, 73.5, C.red); // fire standpipe
    box(tu1 + 0.45, tu1 + 0.70, Y_L1 - 0.2, Y_L1 + 0.95, 78.6, 78.85, C.yellow); // corner bollard

    // Ground threshold + chain-link cage under East half (u in [14.9, 18.05]) leaving West entry [12.05, 14.8] open!
    landings.push({ u0: tu0 + 0.55, u1: tu1 - 0.52, v0: tv0 + 0.52, v1: tv1, y: Y_L1 });
    box(tu0 + 0.55, tu1 - 0.52, Y_FOOT, Y_L1, tv0 + 0.52, tv1, C.deck);
    box(12.05, 14.80, Y_FOOT, Y_L1 - 0.06, tv1, tv1 + 0.80, C.deck);
    stairs.push({ u0: 12.05, u1: 14.80, v0: tv1, v1: tv1 + 0.80, evalY: () => Y_L1 - 0.06 });
    addChainLinkCage('u', tv1 - 0.05, 14.95, tu1 - 0.52, Y_L1, Y_L1 + 2.65);
    colliders.push({ minL: 0, maxL: 0, u0: 14.95, u1: tu1 - 0.52, v0: tv1 - 0.25, v1: tv1 + 0.15 });
    box(12.4, 14.4, Y_L1 + 2.65, Y_L1 + 2.75, tv0 + 1.0, tv0 + 2.2, C.lightBar, 0.85);

    for (let lvl = 0; lvl < 4; lvl++) {
      const yA = Y_DECK[lvl], yB = Y_DECK[lvl + 1], yMid = (yA + yB) / 2;
      box(tu0 + 0.55, tu1 - 0.52, yB - 0.24, yB, tv0 + 0.52, tv0 + 2.35, C.deck);
      landings.push({ u0: tu0 + 0.55, u1: tu1 - 0.52, v0: tv0 + 0.52, v1: tv0 + 2.35, y: yB });
      box(tu0 + 0.55, tu1 - 0.52, yMid - 0.22, yMid, tv1 - 1.65, tv1, C.deck);
      landings.push({ u0: tu0 + 0.55, u1: tu1 - 0.52, v0: tv1 - 1.65, v1: tv1, y: yMid });
      addStairFlight('v', 12.10, 14.70, tv0 + 2.35, tv1 - 1.65, yA, yMid, 6);
      addStairFlight('v', 15.10, 17.85, tv1 - 1.65, tv0 + 2.35, yMid, yB, 6);
      addPicketRail('u', tv1 - 0.04, tu0 + 0.55, tu1 - 0.52, yMid, 1.05, 0.95);
      box(tu1 - 0.62, tu1 - 0.52, yMid + 1.35, yMid + 1.55, tv1 - 1.15, tv1 - 0.85, C.sconce, 0.85);
    }
    box(tu0, tu1 + 0.02, Y_TOWER_TOP - 0.55, Y_TOWER_TOP, tv0, tv1, C.concrete);
    colliders.push({ minL: 0, maxL: 4, u0: tu0 + 0.55, u1: tu1 - 0.52, v0: tv1 - 0.12, v1: tv1 + 0.18, skipL0: true, fullHeight: true });
  }

  // B. 4th St Central Stair Tower (u in [-21.95, -18.78], v in [9.85, 14.94])
  {
    const tu0 = -21.95, tu1 = U_MIN, tv0 = 9.85, tv1 = 14.94;
    addWall(0, 4, tu0, tu1 + 0.20, tv0, tv0 + 0.52, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    addWall(0, 4, tu0, tu1 + 0.97, tv1 - 0.52, tv1, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    addWall(0, 4, tu1 + 0.45, tu1 + 0.97, 12.60, tv1, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    box(tu1 - 0.48, tu1 + 0.15, Y_DECK[4] + 2.50, Y_TOWER_TOP, tv0, tv1, C.concrete);
    colliders.push({ minL: 0, maxL: 4, u0: tu0 + 1.05, u1: tu1 - 0.55, v0: tv0 + 2.38, v1: tv0 + 2.60, fullHeight: true });

    box(tu0, tu1 + 0.2, Y_FOOT, Y_L1, tv0 + 0.52, tv1 - 0.52, C.deck);
    landings.push({ u0: tu0, u1: tu1 + 0.2, v0: tv0 + 0.52, v1: tv1 - 0.52, y: Y_L1 });
    rampAlongU(tu0 - 1.5, tu0, -0.05, Y_L1, 10.37, 12.50, 0.25, C.deck);
    stairs.push({ u0: tu0 - 1.5, u1: tu0, v0: 10.37, v1: 12.50, evalY: u => -0.05 + ((u - (tu0 - 1.5)) / 1.5) * (Y_L1 + 0.05) });
    addChainLinkCage('v', tu0 + 0.05, tv0 + 2.52, tv1 - 0.52, Y_L1, Y_L1 + 2.65);
    colliders.push({ minL: 0, maxL: 0, u0: tu0 - 0.15, u1: tu0 + 0.25, v0: tv0 + 2.52, v1: tv1 - 0.52 });
    box(tu0 + 0.8, tu0 + 1.8, Y_L1 + 2.65, Y_L1 + 2.75, 10.6, 12.2, C.lightBar, 0.85);

    for (let lvl = 0; lvl < 4; lvl++) {
      const yA = Y_DECK[lvl], yB = Y_DECK[lvl + 1], yMid = (yA + yB) / 2;
      box(tu1 - 0.42, tu1 + 0.45, yB - 0.22, yB, tv0 + 0.52, tv1 - 0.52, C.deck);
      landings.push({ u0: tu1 - 0.42, u1: tu1 + 0.45, v0: tv0 + 0.52, v1: tv1 - 0.52, y: yB });
      box(tu0, tu0 + 1.00, yMid - 0.20, yMid, tv0 + 0.52, tv1 - 0.52, C.deck);
      landings.push({ u0: tu0, u1: tu0 + 1.00, v0: tv0 + 0.52, v1: tv1 - 0.52, y: yMid });
      addStairFlight('u', tv0 + 0.52, tv0 + 2.38, tu1 - 0.42, tu0 + 1.00, yA, yMid, 6);
      addStairFlight('u', tv0 + 2.60, tv1 - 0.52, tu0 + 1.00, tu1 - 0.42, yMid, yB, 6);
      addPicketRail('v', tu0 + 0.04, tv0 + 0.52, tv1 - 0.52, yMid, 1.05, 0.95);
      box(tu0 + 0.4, tu0 + 0.7, yMid + 1.35, yMid + 1.55, tv0 + 0.54, tv0 + 0.64, C.sconce, 0.85);
    }
    box(tu0, tu1 + 0.15, Y_TOWER_TOP - 0.55, Y_TOWER_TOP, tv0, tv1, C.concrete);
    colliders.push({ minL: 0, maxL: 4, u0: tu0 - 0.18, u1: tu0 + 0.12, v0: tv0 + 0.52, v1: tv1 - 0.52, skipL0: true, fullHeight: true });
  }

  // C. NE / North Stair Core & Raised Paseo Terrace (u in [8.98, 16.53], v in [-81.60, -77.84])
  //    Facing South: Left (+U, [13.50..15.38]) = lit entry hall + flat guardrails; Center ([13.08..13.50]) = divider fin;
  //    Right (-U, [10.13..13.08]) = open zig-zag stairs + ground chain-link cage!
  {
    const tu0 = 8.98, tu1 = 16.53, tv0 = -81.60, tv1 = V_MIN;
    addWall(0, 4, tu0, tu0 + 1.15, tv0, tv1 + 0.25, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    addWall(0, 4, tu1 - 1.15, tu1, tv0, tv1 + 0.25, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    // Center vertical concrete fin splitting entry bay (left/+U) and stair bay (right/-U) on North face
    addWall(0, 4, 13.08, 13.50, tv0, tv0 + 0.52, C.concrete, Y_FOOT, Y_TOWER_TOP, true);
    // Divider rail collider between stair flights (Flight 1 [10.15..11.55] and Flight 2 [11.65..13.06])
    colliders.push({ minL: 0, maxL: 4, u0: 11.48, u1: 11.72, v0: tv0 + 1.15, v1: tv1 - 1.15, fullHeight: true });
    // Divider collider separating stair shaft from lobby bay on upper levels
    colliders.push({ minL: 0, maxL: 4, u0: 13.08, u1: 13.48, v0: tv0 + 1.15, v1: tv1 - 1.15, fullHeight: true });

    // Raised NE ground terrace (u in [8.8, 25.2], v in [-84.2, -77.8]) + 5 wide entry steps + East ADA ramp (left on screen!)
    box(8.98, 25.2, Y_FOOT, Y_L1, tv0 - 2.6, tv1 + 0.25, C.deck);
    landings.push({ u0: 8.98, u1: 25.2, v0: tv0 - 2.6, v1: tv1 + 0.25, y: Y_L1 });
    box(tu0 + 1.15, tu1 - 1.15, Y_FOOT, Y_L1, tv0, tv1 + 0.25, C.deck);
    landings.push({ u0: tu0 + 1.15, u1: tu1 - 1.15, v0: tv0, v1: tv1 + 0.25, y: Y_L1 });
    // 5 wide front steps descending north (u in [11.2, 16.5], v: -84.2 -> -86.2) with 3 slim silver handrails
    addStairFlight('v', 11.20, 16.50, tv0 - 2.6, tv0 - 4.6, Y_L1, -0.88, 5);
    for (const hu of [11.25, 13.85, 16.45]) {
      box(hu - 0.03, hu + 0.03, Y_L1 + 0.80, Y_L1 + 0.87, tv0 - 4.6, tv0 - 2.55, C.rail);
      box(hu - 0.03, hu + 0.03, -0.88, Y_L1 + 0.84, tv0 - 4.55, tv0 - 4.49, C.rail);
      box(hu - 0.03, hu + 0.03, Y_L1, Y_L1 + 0.84, tv0 - 2.65, tv0 - 2.59, C.rail);
    }
    // East-side (left on screen) ADA ramp descending east (u = 16.5 -> 25.2) with silver picket rail
    rampAlongU(16.50, 25.20, Y_L1, -0.88, tv0 - 2.6, tv0 - 1.0, 0.30, C.deck);
    stairs.push({ u0: 16.50, u1: 25.20, v0: tv0 - 2.6, v1: tv0 - 1.0, evalY: u => Y_L1 - ((u - 16.50) / 8.70) * (Y_L1 + 0.88) });
    addPicketRail('u', tv0 - 2.58, 16.50, 25.20, -0.10, 1.05, 0.90);
    box(9.6, 10.35, Y_L1, Y_L1 + 0.82, tv0 - 2.5, tv0 - 1.85, C.binTan); // square concrete trash bin at stair base
    box(13.8, 15.1, Y_L1 + 2.65, Y_L1 + 2.75, tv0 + 0.8, tv0 + 2.4, C.lightBar, 0.88); // bright entry hall ceiling light

    // Chain-link cage sealing ground under-stair right bay (u in [10.13, 13.08], v = tv0)
    addChainLinkCage('u', tv0 + 0.05, tu0 + 1.15, 13.08, Y_L1, Y_L1 + 2.65);
    colliders.push({ minL: 0, maxL: 0, u0: tu0 + 1.15, u1: 13.08, v0: tv0 - 0.15, v1: tv0 + 0.25 });

    for (let lvl = 0; lvl < 4; lvl++) {
      const yA = Y_DECK[lvl], yB = Y_DECK[lvl + 1], yMid = (yA + yB) / 2;
      // Upper arrival landing at yB across full inner width (connects into Level lvl+1)
      box(tu0 + 1.15, tu1 - 1.15, yB - 0.22, yB, tv1 - 1.10, tv1 + 0.45, C.deck);
      landings.push({ u0: tu0 + 1.15, u1: tu1 - 1.15, v0: tv1 - 1.10, v1: tv1 + 0.45, y: yB });
      // Upper lobby landing view panel & picket rail on East (+U) half
      box(13.50, tu1 - 1.15, yB - 0.22, yB, tv0, tv1 - 1.10, C.deck);
      landings.push({ u0: 13.50, u1: tu1 - 1.15, v0: tv0, v1: tv1 - 1.10, y: yB });
      addPicketRail('u', tv0 + 0.04, 13.50, tu1 - 1.15, yB, 1.05, 0.95);
      // Mid-landing & zig-zag flights in West (-U) stair shaft [10.13..13.08]
      box(tu0 + 1.15, 13.08, yMid - 0.20, yMid, tv0, tv0 + 1.10, C.deck);
      landings.push({ u0: tu0 + 1.15, u1: 13.08, v0: tv0, v1: tv0 + 1.10, y: yMid });
      addStairFlight('v', tu0 + 1.18, 11.48, tv1 - 1.10, tv0 + 1.10, yA, yMid, 6);
      addStairFlight('v', 11.72, 13.05, tv0 + 1.10, tv1 - 1.10, yMid, yB, 6);
      addPicketRail('u', tv0 + 0.04, tu0 + 1.15, 13.08, yMid, 1.05, 0.95);
      box(tu0 + 1.16, tu0 + 1.26, yMid + 1.35, yMid + 1.55, tv0 + 0.35, tv0 + 0.65, C.sconce, 0.85);
    }
    box(tu0, tu1, Y_TOWER_TOP - 0.65, Y_TOWER_TOP, tv0, tv1 + 0.25, C.concrete);
    colliders.push({ minL: 0, maxL: 4, u0: tu0 + 1.15, u1: tu1 - 1.15, v0: tv0 - 0.18, v1: tv0 + 0.12, skipL0: true, fullHeight: true });
  }

  // =========================================================================
  // 5. PARKING STALLS, STRIPES & ~225 RANDOM PARKED CARS (ALL 5 LEVELS)
  // =========================================================================
  const rand = mulberry32(25774765);
  const spots = [];
  const carBoxes = [];

  const STALL_W = 2.75;
  const rows = [
    { name: 'W',  u0: -18.25, u1: -13.10, yaw: Math.PI * 0.5,  carU: -15.70 },
    { name: 'CW', u0:  -6.10, u1:  -0.95, yaw: -Math.PI * 0.5, carU:  -3.55 },
    { name: 'CE', u0:   0.35, u1:   5.85, yaw: Math.PI * 0.5,  carU:   3.05 },
    { name: 'E',  u0:  12.90, u1:  18.05, yaw: -Math.PI * 0.5, carU:  15.45 },
  ];

  for (let lvl = 0; lvl < 5; lvl++) {
    const yD = Y_DECK[lvl];
    const occProb = lvl <= 2 ? 0.84 : lvl === 3 ? 0.72 : 0.54;
    const rampOut = RAMPS.find(r => r.from === lvl);
    const rampIn = RAMPS.find(r => r.to === lvl);

    for (const row of rows) {
      const vStart = Math.max(-62.0, vMinAt(lvl, row.carU) + 6.5);
      const vEnd = 68.0;

      for (let v = vStart; v + STALL_W <= vEnd; v += STALL_W) {
        const vc = v + STALL_W * 0.5;
        if (lvl === 0 && row.name !== 'E' && vc > -7.5 && vc < 11.5) continue;
        if (row.name === 'CW' && vc > -7.5 && vc < 11.5) continue;
        if (row.name === 'CE') {
          if (vc > -7.5 && vc < 11.5) continue;
          if (rampOut && vc > rampOut.v0 - 5.5 && vc < rampOut.v1 + 2.0) continue;
          if (rampIn && vc > rampIn.v0 - 2.0 && vc < rampIn.v1 + 5.5) continue;
        }
        if (lvl === 3 && (row.name === 'E' || row.name === 'CE') && inDip(vc)) continue;
        if (lvl === 3 && row.name === 'CW' && vc > -50.5 && vc < -41) continue; // lane from the ramp to the west aisle
        if (row.name === 'E' && vc > 67.5) continue;
        if (row.name === 'W' && vc > 8.5 && vc < 16.5) continue;

        const slope = lvl === 4 && row.u0 > 0 && vc > DIP_V0 && vc < DIP_V1;
        const yS = slope ? dipY(vc) : yD;
        flatQuad(row.u0 + 0.15, row.u1 - 0.15, (slope ? dipY(v) : yD) + 0.02, v - 0.06, v + 0.06, C.stripe);

        if (rand() < occProb) {
          const backedIn = rand() < 0.28;
          const cu = row.carU + (rand() - 0.5) * 0.24;
          const cv = vc + (rand() - 0.5) * 0.20;
          const yaw = row.yaw + (backedIn ? Math.PI : 0) + (rand() - 0.5) * 0.07;
          const kind = rand() < 0.38 ? 'suv' : 'sedan';
          const colorHex = CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)];
          spots.push({ u: cu, v: cv, y: yS, yaw, kind, colorHex });
          carBoxes.push({ y: yS, u0: cu - 2.25, u1: cu + 2.25, v0: cv - 0.96, v1: cv + 0.96 });
        }
      }
    }

    if (rampOut) flatQuad(2.6, 3.6, yD + 0.02, rampOut.v0 - 3.6, rampOut.v0 - 1.2, C.yellow);
  }

  const geo = mergeGeometries(parts.map(g => {
    const n = g.index ? g.toNonIndexed() : g;
    if (n.attributes.uv) n.deleteAttribute('uv');
    if (n.attributes.normal) n.deleteAttribute('normal');
    return n;
  }));
  geo.computeVertexNormals();

  const group = new THREE.Group();
  group.position.set(cx, y0, cz);
  group.rotation.y = theta;
  group.add(new THREE.Mesh(geo, material));
  group.add(buildParkedCars({ THREE, material, spots, toWorld: (u, y, v, yaw) => [u, y, v, yaw] }));

  // =========================================================================
  // 6. MULTI-LEVEL WALKABLE PHYSICS (floorAt, ceilAt, roofed, resolveCollision)
  // =========================================================================
  const levelFromY = (yRel) => {
    let best = 0, bestD = Infinity;
    for (let i = 0; i < 5; i++) {
      const d = Math.abs(yRel - Y_DECK[i]);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  };

  const inWorldBounds = (x, z) => x >= bx0 - 14 && x <= bx1 + 14 && z >= bz0 - 14 && z <= bz1 + 14;

  const floorAt = (x, z, curY) => {
    if (!inWorldBounds(x, z)) return -Infinity;
    const [u, v] = toUV(x, z);
    if (u < -28.0 || u > 26.0 || v < -88.0 || v > 81.5) return -Infinity;

    const maxRel = curY === undefined ? Y_L1 + 0.90 : (curY - y0) + 0.90;
    let best = -Infinity;

    for (let lvl = 0; lvl < 5; lvl++) {
      if (Y_DECK[lvl] <= maxRel && hasDeckAt(lvl, u, v)) best = Math.max(best, Y_DECK[lvl]);
    }
    for (const q of SLOPES) {
      if (u >= RAMP_U0 && u <= q.u1 && v >= q.v0 && v <= q.v1) {
        const yR = q.y0 + ((v - q.v0) / (q.v1 - q.v0)) * (q.y1 - q.y0);
        if (yR <= maxRel) best = Math.max(best, yR);
      }
    }
    if (u >= -24.0 && u <= U_MIN + 0.2 && v >= -6.4 && v <= 9.6) {
      const t = Math.max(0, Math.min(1, (u + 24.0) / (U_MIN + 24.0)));
      const yE = -0.05 + t * (Y_L1 + 0.05);
      if (yE <= maxRel) best = Math.max(best, yE);
    }
    for (const st of stairs) {
      if (u >= st.u0 && u <= st.u1 && v >= st.v0 && v <= st.v1) {
        const ys = st.evalY(u, v);
        if (ys <= maxRel) best = Math.max(best, ys);
      }
    }
    for (const ld of landings) {
      if (u >= ld.u0 && u <= ld.u1 && v >= ld.v0 && v <= ld.v1 && ld.y <= maxRel) best = Math.max(best, ld.y);
    }
    return best === -Infinity ? -Infinity : y0 + best;
  };

  const ceilAt = (x, z, curY) => {
    if (!inWorldBounds(x, z)) return Infinity;
    const [u, v] = toUV(x, z);
    if (u < -24 || u > 20 || v < -82 || v > 80) return Infinity;
    const yRel = (curY ?? y0) - y0;
    let best = Infinity;
    for (let lvl = 1; lvl < 5; lvl++) {
      const yUnder = Y_DECK[lvl] - SLAB_T;
      if (yUnder > yRel + 0.45 && hasDeckAt(lvl, u, v)) best = Math.min(best, yUnder);
    }
    if (u >= entU0 && u <= U_MIN && v >= -6.5 && v <= 9.85 && Y_L1 + 2.86 > yRel + 0.45) {
      best = Math.min(best, Y_L1 + 2.86);
    }
    return best === Infinity ? Infinity : y0 + best;
  };

  const roofed = (x, y, z) => {
    if (!inWorldBounds(x, z)) return false;
    const [u, v] = toUV(x, z);
    const yRel = y - y0;
    if (yRel < -0.5 || yRel > Y_TOWER_TOP) return false;
    for (let lvl = 1; lvl < 5; lvl++) {
      // the slab only: from just under its soffit up to the deck surface, never the air a player stands in
      if (yRel >= Y_DECK[lvl] - SLAB_T - 0.15 && yRel < Y_DECK[lvl] && hasDeckAt(lvl, u, v)) return true;
    }
    if (u >= entU0 && u <= U_MIN && v >= -6.5 && v <= 9.85 && yRel >= Y_L1 + 2.80 && yRel <= Y_L1 + 3.65) return true;
    return false;
  };

  const resolveCollision = (pos, r) => {
    if (!inWorldBounds(pos.x, pos.z)) return;
    const [u, v] = toUV(pos.x, pos.z);
    if (u < -26 || u > 26 || v < -88 || v > 81) return;
    const yRel = pos.y - y0;
    if (yRel < -2.0 || yRel > Y_TOWER_TOP + 0.5) return;

    const pt = { u, v };
    const lvl = levelFromY(yRel);

    for (const c of colliders) {
      if (!c.fullHeight && (lvl < c.minL || lvl > c.maxL)) continue;
      if (c.skipL0 && yRel < Y_L1 + 0.45) continue;
      pushOutAABB(pt, r, c.u0, c.u1, c.v0, c.v1);
    }
    for (const car of carBoxes) {
      if (Math.abs(yRel - car.y) > 1.2) continue;
      pushOutAABB(pt, r, car.u0, car.u1, car.v0, car.v1);
    }

    if (pt.u !== u || pt.v !== v) {
      const [wx, wz] = toXZ(pt.u, pt.v);
      pos.x = wx;
      pos.z = wz;
    }
  };

  group.userData.collide = [];
  group.userData.floorAt = floorAt;
  group.userData.ceilAt = ceilAt;
  group.userData.roofed = roofed;
  group.userData.resolveCollision = resolveCollision;
  return group;
}
