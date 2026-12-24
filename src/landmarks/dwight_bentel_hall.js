// landmarks/dwight_bentel_hall.js: Dwight Bentel Hall (DBH, OSM w25774647).
//
// From data-images/main-campus/DBH/. The overhead shows which wings carry tile and which are flat, the arch walkway
// (steps and ramp), the terrace and two chimneys. Ground photos: ground-arch.jpg (arch, imposts, low walls),
// ground-02.jpg (diamond base band), ground-03.jpg and ground-facade.jpg (east front), ground-01.jpg (west end).
// Sizes come only from the baked footprint and h (10.6 m); photos give proportions. One merged mesh, 1 draw call.

import { walkKit } from './walk_kit.js';

export default function dwightBentelHall({ THREE, building, palette, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;
  const ring = building.rings[0];

  // Local frame from the longest footprint edge (the 70.7 m north wall): +u runs ENE along it, +v points SSE (front).
  let bestL = 0, theta = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > bestL) { bestL = L; theta = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  const cosT = Math.cos(theta), sinT = Math.sin(theta);
  const P = ring.map(([wx, wz]) => {
    const dx = wx - cx, dz = wz - cz;
    return [dx * cosT + dz * sinT, -dx * sinT + dz * cosT];
  });
  const U = i => P[i][0], V = i => P[i][1];

  // Colours: SJSU palette first. The base band, diamonds and arch brick follow ground-02.jpg / ground-arch.jpg.
  const C = {
    wall: '#cdbda1',             // rough grey-tan stucco (ground-01.jpg, ground-03.jpg)
    tile: palette.roofPitched,   // Spanish tile
    course: '#a04e31',           // shadow line between tile rows (ground-03.jpg)
    cap: '#cf7f5e',              // paler hip and ridge caps (ground-01.jpg, ground-03.jpg)
    roof: palette.roof,          // flat roofs
    brick: palette.wallBrick,    // base band, arch, caps
    trim: palette.trim,          // stone imposts, pier caps, sills
    base: palette.base,          // plinth
    glass: palette.glass,
    paving: palette.paving,
    steps: palette.steps,
    frame: '#3e3a30',            // dark window frames and muntins (ground-arch.jpg, ground-facade.jpg)
    soffit: '#4e4a40',           // shaded eave soffit and fascia (ground-03.jpg)
    cream: '#e6dcc4',            // diamond fields in the base band (ground-02.jpg)
    olive: '#8f8558',            // centre tiles of the diamonds (ground-02.jpg)
    panel: '#c2b397',            // spandrel panels between the floors (ground-03.jpg)
    door: '#3a2c22',             // dark wood doors / vestibule
    well: '#9f9c95',             // sunken light well on the west flat roof (overhead)
  };

  const parts = [];
  const push = (g, col, glow = 0) => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    parts.push(paint(ng, col, glow));
  };
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    if (u1 - u0 <= 0.004 || yB - yA <= 0.004 || v1 - v0 <= 0.004) return;
    push(new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  };
  // Vertical prism from a (u, v) polygon.
  const prism = (pts, yA, yB, col) => {
    const shape = new THREE.Shape();
    pts.forEach(([u, v], i) => (i ? shape.lineTo(u, -v) : shape.moveTo(u, -v)));
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2).translate(0, yA, 0);
    push(g, col);
  };
  const inside = (u, v) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ui, vi] = P[i], [uj, vj] = P[j];
      if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) c = !c;
    }
    return c;
  };

  // ==========================================================================================================
  // Heights (h = 10.6 m): two storeys, eave 8.4 m, tile ridges ~10.6 m, flat roofs 10.0 m
  // on the west range and 10.55 m on the NE block.
  // ==========================================================================================================
  const EAVE = 8.4, FLAT = 10.0, FLAT_NE = 10.55, PITCH = 0.4, OV = 0.8;

  // 1. Walls: the exact footprint, sunk below the pad, up to the eave.
  prism(P, -0.8, EAVE, C.wall);

  // 2. Edge frame: every footprint edge with its outward normal, so trims sit a few centimetres proud.
  const edges = P.map((a, i) => {
    const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    let n = [t[1], -t[0]];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (inside(m[0] + n[0] * 0.05, m[1] + n[1] * 0.05)) n = [-n[0], -n[1]];
    return { a, b, L, t, n, i };
  });
  edges.forEach((e, i) => {
    const nx = edges[(i + 1) % edges.length];
    const bis = [e.b[0] + (e.n[0] + nx.n[0]) * 0.05, e.b[1] + (e.n[1] + nx.n[1]) * 0.05];
    e.convexEnd = !inside(bis[0], bis[1]);
  });
  // Orient a geometry built in (x = along edge, y = up, z = outward) onto an edge at distance s and offset d.
  const place = (g, e, s, d) => {
    g.applyMatrix4(new THREE.Matrix4().makeBasis(
      new THREE.Vector3(e.t[0], 0, e.t[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(e.n[0], 0, e.n[1])));
    // makeBasis with (t, up, n) can be a reflection when n = up x t; that only mirrors symmetric parts.
    g.translate(e.a[0] + e.t[0] * s + e.n[0] * d, 0, e.a[1] + e.t[1] * s + e.n[1] * d);
    return g;
  };
  const fixWinding = g => {
    // A reflected basis flips triangle winding; swap two vertices per triangle to restore outward faces.
    const ng = g.index ? g.toNonIndexed() : g, p = ng.attributes.position;
    for (let k = 0; k < p.count; k += 3) {
      for (let c = 0; c < 3; c++) { const tmp = p.array[(k + 1) * 3 + c]; p.array[(k + 1) * 3 + c] = p.array[(k + 2) * 3 + c]; p.array[(k + 2) * 3 + c] = tmp; }
    }
    return ng;
  };
  const isReflect = e => (e.t[0] * e.n[1] - e.t[1] * e.n[0]) < 0; // det of [t, up, n] in (u, y, v)
  const put = (g, e, s, d, col, glow = 0) => {
    place(g, e, s, d);
    push(isReflect(e) ? fixWinding(g) : g, col, glow);
  };
  // Box on an edge: along s0..s1, height yA..yB, outward d0..d1.
  const ebox = (e, s0, s1, yA, yB, d0, d1, col, glow = 0) => {
    if (s1 - s0 <= 0.004 || yB - yA <= 0.004) return;
    const g = new THREE.BoxGeometry(s1 - s0, yB - yA, d1 - d0).translate((s0 + s1) / 2, (yA + yB) / 2, (d0 + d1) / 2);
    put(g, e, 0, 0, col, glow);
  };
  // Flat panel on an edge facing outward, centred at s, y, d.
  const epanel = (e, s, y, w, h, d, col, glow = 0, diamond = false) => {
    const g = new THREE.PlaneGeometry(w, h);
    if (diamond) g.rotateZ(Math.PI / 4);
    g.translate(s, y, d);
    put(g, e, 0, 0, col, glow);
  };

  // 3. Base band (ground-arch.jpg, ground-02.jpg): brick courses with a diamond tile frieze under a stucco ledge.
  const BAND = 1.25, BD = 0.08, LEDGE = 0.14;
  edges.forEach((e, i) => {
    if (i === 7) return; // the five-bay wall behind the terrace is plain (ground-03.jpg)
    const endB = e.convexEnd ? BD : -BD, endL = e.convexEnd ? LEDGE : -LEDGE;
    ebox(e, 0, e.L + endB, -0.3, BAND, 0, BD, C.brick);
    ebox(e, 0, e.L + endL, BAND, BAND + 0.2, 0, LEDGE, C.wall);
    if (i === 6 || i === 8) return; // short returns, half hidden by the terrace floor
    const n = Math.floor((e.L - 0.7) / 0.8);
    for (let k = 0; k < n; k++) {
      const s = (e.L - (n - 1) * 0.8) / 2 + k * 0.8;
      epanel(e, s, 0.62, 0.38, 0.38, BD + 0.025, C.cream, 0, true);
      epanel(e, s, 0.62, 0.14, 0.14, BD + 0.045, C.olive, 0, true);
    }
  });

  // 4. Windows: painted multi-pane windows with a dark frame, glass, muntins and a stucco sill.
  const window_ = (e, s, ySill, yHead, w) => {
    const h = yHead - ySill, yc = (ySill + yHead) / 2;
    epanel(e, s, yc, w + 0.16, h + 0.16, 0.03, C.frame);
    epanel(e, s, yc, w - 0.1, h - 0.1, 0.045, C.glass, 0.6);
    epanel(e, s, yc, 0.06, h - 0.1, 0.06, C.frame);
    for (const f of [0.36, 0.68]) epanel(e, s, ySill + h * f, w - 0.1, 0.06, 0.06, C.frame);
    if (w > 1.5) for (const f of [-0.25, 0.25]) epanel(e, s + w * f, yc, 0.04, h - 0.1, 0.06, C.frame);
    ebox(e, s - w / 2 - 0.12, s + w / 2 + 0.12, ySill - 0.12, ySill, 0, 0.14, C.trim);
  };
  const even = (L, spacing, margin) => {
    const n = Math.max(0, Math.floor((L - 2 * margin) / spacing) + 1);
    return Array.from({ length: n }, (_, k) => (L - (n - 1) * spacing) / 2 + k * spacing);
  };
  const LOW = [1.7, 3.9], UP = [5.0, 7.3];
  const twoFloors = (e, list, w = 1.3) => list.forEach(s => { window_(e, s, ...LOW, w); window_(e, s, ...UP, w); });
  const E = i => edges[i];

  // Back (north) wall and east end: two floors at a steady rhythm (no ground photo of these sides: inferred).
  twoFloors(E(3), even(E(3).L, 3.4, 1.6));
  twoFloors(E(4), even(E(4).L, 3.4, 1.6));
  twoFloors(E(1), even(E(1).L, 3.4, 1.4));
  twoFloors(E(2), [E(2).L / 2]);
  // Edge 0 is the blank stucco west end with a second diamond frieze under the eave (ground-01.jpg).
  for (let s = 1.1; s < E(0).L - 0.8; s += 0.8) {
    epanel(E(0), s, 7.65, 0.42, 0.42, 0.03, C.brick, 0, true);
    epanel(E(0), s, 7.65, 0.24, 0.24, 0.05, C.cream, 0, true);
  }
  // West bump front: a close group of windows and an arched side door by the west corner (ground-01.jpg).
  twoFloors(E(24), [1.5, 2.9, 4.3, 5.7], 1.0);
  {
    const s = E(24).L - 1.6, r = 0.75, ys = 2.3, sh = new THREE.Shape();
    sh.moveTo(s - r, 0.05); sh.lineTo(s + r, 0.05); sh.lineTo(s + r, ys);
    for (let k = 1; k <= 8; k++) sh.lineTo(s + r * Math.cos(k * Math.PI / 8), ys + r * Math.sin(k * Math.PI / 8));
    sh.closePath();
    put(new THREE.ShapeGeometry(sh, 1).translate(0, 0, LEDGE + 0.03), E(24), 0, 0, C.door, 0.3);
  }
  window_(E(23), E(23).L / 2, ...UP, 1.0);
  // Gabled cross-wing front: two columns, two floors, a small gable window (overhead).
  twoFloors(E(22), [E(22).L * 0.3, E(22).L * 0.7]);
  window_(E(22), E(22).L / 2, 8.75, 9.55, 0.55);
  // Recessed west front: tall multi-pane windows (ground-arch.jpg, left of the arch).
  even(E(20).L, 3.4, 1.8).forEach(s => window_(E(20), s, 1.6, 6.6, 1.9));
  // Projecting arch bay: the arch (below) plus a small upper window either side (ground-arch.jpg).
  const ARCH_U = -6.4, archS = U(18) - ARCH_U;           // edge 18 runs west (-u) from u = U(18)
  window_(E(18), 1.0, 5.6, 7.0, 0.7);
  window_(E(18), E(18).L - 1.1, 5.6, 7.0, 0.7);
  // Entry court (notch) walls: windows on both sides (overhead).
  twoFloors(E(10), even(E(10).L, 3.2, 1.8));
  twoFloors(E(16), even(E(16).L, 3.2, 1.6));
  twoFloors(E(13), [E(13).L / 2], 1.0);
  // East front, ground-03.jpg / ground-facade.jpg.
  // East pavilion: one window column toward its east corner, thin brick strips outlining the face.
  twoFloors(E(5), [E(5).L * 0.3], 1.2);
  twoFloors(E(9), [E(9).L * 0.3, E(9).L * 0.7], 1.2);
  for (const e of [E(5), E(9)]) {
    for (const s of [0.3, e.L - 0.3]) epanel(e, s, 4.75, 0.12, 6.4, 0.025, C.brick);
    epanel(e, e.L / 2, 1.6, e.L - 0.48, 0.12, 0.025, C.brick);
  }
  // Middle five-bay front over the terrace: piers, two floors of tall windows, spandrel panels, a door by the pavilion.
  {
    const e = E(7), L = e.L; // runs west from the east pavilion
    const bays = [1.0, 3.4, 5.8, 8.2, 10.5].map(sw => L - sw);
    bays.forEach(s => {
      window_(e, s, 1.9, 4.2, 1.2);
      window_(e, s, 5.4, 7.5, 1.2);
      epanel(e, s, 4.85, 1.2, 0.6, 0.03, C.panel);
    });
    [-0.05, 2.2, 4.6, 7.0, 9.4, 11.7].forEach(sw => ebox(e, L - sw - 0.45, L - sw - 0.05, 0.9, EAVE - 0.1, 0, 0.16, C.wall));
    ebox(e, 0.4, 1.4, 0.6, 2.9, 0, 0.16, C.door);
  }

  // 5. Brick arch entry (ground-arch.jpg + overhead): a projecting brick portal with brick reveals and stone imposts.
  const walk = walkKit();
  const LAND = 0.6;                         // landing / threshold height above the pad
  {
    const e = E(18), r = 1.3, R = 2.4, ys = LAND + 2.2, D = 0.55, N = 10;
    const sh = new THREE.Shape();
    sh.moveTo(-R, LAND); sh.lineTo(-r, LAND); sh.lineTo(-r, ys);
    for (let k = 1; k <= N; k++) { const a = Math.PI - k * Math.PI / N; sh.lineTo(r * Math.cos(a), ys + r * Math.sin(a)); }
    sh.lineTo(r, LAND); sh.lineTo(R, LAND); sh.lineTo(R, ys);
    for (let k = 1; k <= N; k++) { const a = k * Math.PI / N; sh.lineTo(R * Math.cos(a), ys + R * Math.sin(a)); }
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: D + 0.05, bevelEnabled: false, curveSegments: 1 });
    g.translate(archS, 0, -0.05);
    put(g, e, 0, 0, C.brick);
    // Door and dark vestibule behind the opening.
    epanel(e, archS, (LAND + ys + r) / 2, 2 * r, ys + r - LAND, 0.16, C.door, 0.3);
    // Stone imposts at the spring line.
    for (const sg of [-1, 1]) ebox(e, archS + sg * (r + 0.58) - 0.64, archS + sg * (r + 0.58) + 0.64, ys - 0.42, ys, 0.2, D + 0.1, C.trim);
    // Brick piers carrying the arch down to the ground below the landing.
    ebox(e, archS - R, archS + R, -0.3, LAND - 0.02, 0, D, C.brick);
    for (const sg of [-1, 1]) walk.wall(ARCH_U + sg * r, ARCH_U + sg * R, V(18), V(18) + D, -0.3, ys);
  }
  // Walkway from the arch to the front path (overhead): steps on the west lane, ramp on the east lane,
  // low stucco walls with brick caps, brick piers with stone caps at the front ends.
  {
    const vF = V(18), vEnd = vF + 7.0, uW = ARCH_U - 2.8, uE = ARCH_U + 2.8, uMid = ARCH_U - 0.1;
    box(uW + 0.02, uE - 0.02, -0.5, LAND, vF - 0.1, vF + 1.6, C.paving);                 // landing at the arch
    walk.box(uW, uE, vF - 0.1, vF + 1.6, -0.5, LAND);
    // Both lanes come out just above the lawn, which lies higher than the pad at the arch.
    const nS = 4, END = 0.23, fall = LAND - END;
    // West lane: four broad garden steps.
    for (let k = 0; k < nS; k++) {
      const vA = vF + 1.6 + k * (vEnd - vF - 1.6) / nS, vB2 = vF + 1.6 + (k + 1) * (vEnd - vF - 1.6) / nS;
      box(uW + 0.3, uMid - 0.1, -0.5, LAND - (k + 1) * fall / (nS + 1), vA, vB2, C.steps);
      walk.box(uW + 0.3, uMid - 0.1, vA, vB2, -0.5, LAND - (k + 1) * fall / (nS + 1));
    }
    // East lane: a straight ramp down to the path.
    const len = vEnd - vF - 1.6, ang = Math.atan2(fall, len), thick = 0.3;
    const rg = new THREE.BoxGeometry(uE - 0.3 - uMid - 0.1, thick, Math.hypot(len, fall));
    rg.rotateX(ang).translate((uMid + 0.1 + uE - 0.3) / 2, (LAND + END) / 2 - thick / 2 * Math.cos(ang), vF + 1.6 + len / 2);
    push(rg, C.paving);
    box(uMid + 0.1, uE - 0.3, -0.5, 0.02, vF + 1.6, vEnd, C.paving);
    walk.ramp(uMid + 0.1, uE - 0.3, vF + 1.6, vEnd, LAND, END, 'v');
    // Low walls and caps.
    for (const [ua, ub] of [[uW, uW + 0.3], [uMid - 0.1, uMid + 0.1], [uE - 0.3, uE]]) {
      box(ua, ub, -0.3, LAND + 0.75, vF - 0.05, vEnd - 0.35, C.wall);
      walk.wall(ua, ub, vF - 0.05, vEnd - 0.35, -0.5, LAND + 0.85);
      box(ua - 0.04, ub + 0.04, LAND + 0.75, LAND + 0.85, vF - 0.05, vEnd - 0.35, C.brick);
    }
    for (const uc of [uW + 0.15, uE - 0.15]) {
      box(uc - 0.3, uc + 0.3, -0.3, LAND + 1.0, vEnd - 0.6, vEnd, C.brick);
      walk.wall(uc - 0.3, uc + 0.3, vEnd - 0.6, vEnd, -0.5, LAND + 1.16);
      box(uc - 0.36, uc + 0.36, LAND + 1.0, LAND + 1.16, vEnd - 0.66, vEnd + 0.06, C.trim);
    }
  }

  // 6. East terrace with steps (ground-03.jpg): raised paving in front of the five bays, low capped walls.
  {
    const uA = U(8), uB = U(7), vA = V(7), vB = Math.max(V(6), V(9)) + 0.5, T = 0.6, sA = 17.6, sB = 21.2;
    box(uA + 0.02, uB - 0.02, -0.5, T, vA - 0.1, vB, C.paving);
    walk.box(uA, uB, vA - 0.1, vB, -0.5, T);
    for (const [ua, ub] of [[uA + 0.02, sA], [sB, uB - 0.02]]) {
      box(ua, ub, T, T + 0.85, vB - 0.3, vB, C.wall);
      walk.wall(ua, ub, vB - 0.3, vB, -0.5, T + 0.95);
      box(ua - 0.03, ub + 0.03, T + 0.85, T + 0.95, vB - 0.33, vB + 0.03, C.brick);
    }
    for (let k = 0; k < 3; k++) box(sA, sB, -0.5, T - (k + 1) * T / 4, vB + 0.4 * k, vB + 0.4 * (k + 1), C.steps);
    walk.ramp(sA, sB, vB, vB + 1.2, T * 0.75, 0, 'v', { rise: T / 4 });
  }

  // 7. Roofs. A frustum over a rectangle: tile slopes (with eave overhang) or plain stucco walls per side,
  //    flat grey top. Each roof sits a few millimetres apart in height so overlapping soffits never z-fight.
  let roofIdx = 0;
  // Thin bar between two (u, y, v) points, centred on the line.
  const strip = (a, b, w, h, col) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    if (L < 0.2) return;
    const g = new THREE.BoxGeometry(w, h, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(B, A, new THREE.Vector3(0, 1, 0)).setPosition(A.add(B).multiplyScalar(0.5)));
    push(g, col);
  };
  const roof = (u0, u1, v0, v1, sides, topY, hip = false, shed = false) => {
    const k = roofIdx++ * 0.012, yb = EAVE + 0.15 + k;
    const ov = s => (sides[s] === 's' ? OV : 0);
    const bu0 = u0 - ov('w'), bu1 = u1 + ov('e'), bv0 = v0 - ov('n'), bv1 = v1 + ov('s');
    const nu = (sides.w === 's') + (sides.e === 's'), nv = (sides.n === 's') + (sides.s === 's');
    let run = hip || shed ? Infinity : (topY - yb) / PITCH;
    if (nu) run = Math.min(run, (bu1 - bu0) / nu);
    if (nv) run = Math.min(run, (bv1 - bv0) / nv);
    const yt = yb + run * PITCH;
    const tu0 = bu0 + (sides.w === 's' ? run : 0), tu1 = bu1 - (sides.e === 's' ? run : 0);
    const tv0 = bv0 + (sides.n === 's' ? run : 0), tv1 = bv1 - (sides.s === 's' ? run : 0);
    // Fascia / soffit slab under the slopes.
    box(bu0, bu1, EAVE - 0.1 + k, yb, bv0, bv1, C.soffit);
    const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const top = p.getY(i) > 0, x = p.getX(i) > 0, z = p.getZ(i) > 0;
      p.setXYZ(i, top ? (x ? tu1 : tu0) : (x ? bu1 : bu0), top ? yt : yb, top ? (z ? tv1 : tv0) : (z ? bv1 : bv0));
    }
    const ng = g.toNonIndexed();
    ng.deleteAttribute('uv');
    paint(ng, C.tile, 0);
    // Faces in BoxGeometry order: +x(e) -x(w) +y(top) -y(bottom) +z(s) -z(n), 6 vertices each once non-indexed.
    const col = ng.attributes.color, setFace = (f, hex) => {
      const c = new THREE.Color(hex);
      for (let v = f * 6; v < f * 6 + 6; v++) col.setXYZ(v, c.r, c.g, c.b);
    };
    ['e', 'w', null, null, 's', 'n'].forEach((s, f) => { if (s && sides[s] !== 's') setFace(f, C.wall); });
    setFace(2, C.roof); setFace(3, C.soffit);
    parts.push(ng);
    // Tile courses: thin shadow lines running down each slope, cut off at the hips; paler caps along hips and ridge.
    const slope = (a0, a1, hipA, hipB, at) => { // at(c, d): point at c along the eave, d metres in from it
      for (let c = a0 + 0.6; c < a1 - 0.3; c += 1.2) {
        const d = Math.min(run, hipA ? c - a0 : Infinity, hipB ? a1 - c : Infinity);
        if (d > 0.5) strip(at(c, 0.05), at(c, d - 0.05), 0.1, 0.03, C.course);
      }
    };
    const S = q => sides[q] === 's', up = d => yb + d * PITCH;
    if (S('s')) slope(bu0, bu1, S('w'), S('e'), (c, d) => [c, up(d), bv1 - d]);
    if (S('n')) slope(bu0, bu1, S('w'), S('e'), (c, d) => [c, up(d), bv0 + d]);
    if (S('e')) slope(bv0, bv1, S('n'), S('s'), (c, d) => [bu1 - d, up(d), c]);
    if (S('w')) slope(bv0, bv1, S('n'), S('s'), (c, d) => [bu0 + d, up(d), c]);
    for (const [q, w, a, b] of [['w', 'n', [bu0, bv0], [tu0, tv0]], ['w', 's', [bu0, bv1], [tu0, tv1]],
      ['e', 'n', [bu1, bv0], [tu1, tv0]], ['e', 's', [bu1, bv1], [tu1, tv1]]]) {
      if (S(q) && S(w)) strip([a[0], yb, a[1]], [b[0], yt, b[1]], 0.26, 0.1, C.cap);
    }
    if (hip) strip([(tu0 + tu1) / 2, yt, tv0], [(tu0 + tu1) / 2, yt, tv1], 0.28, 0.1, C.cap);
    return { yt, tu0, tu1, tv0, tv1 };
  };
  const vBack = V(3), uEast = U(5);
  const uGable = (U(23) + U(22)) / 2, uRidge = (U(10) + U(9)) / 2, uPav = (U(6) + uEast) / 2, vRidge = 11.55;
  // West end bump: hipped tile skirt on three sides around a flat top (overhead, ground-01.jpg). It runs on under the
  // gable, so the gable slope dies into it as a valley.
  roof(U(1), uGable, V(1), V(24), { w: 's', n: 's', s: 's', e: 'w' }, FLAT + 0.01);
  // West range behind the gable wing: back skirt (thin sliver in the overhead).
  roof(U(2), U(22), vBack, -1.5, { w: 's', n: 's', s: 'w', e: 'w' }, FLAT - 0.01);
  // Main west range: deep tile skirt on the front, thin on the back, flat in the middle.
  const west = roof(U(22), U(16), vBack, V(20), { w: 'w', n: 's', s: 's', e: 'w' }, FLAT);
  box(uGable, U(22), EAVE, FLAT - 0.02, -1.5, west.tv1, C.roof);
  // Projecting arch bay: its own front skirt, hipped at the entry court (overhead).
  roof(U(19), U(17), V(17) - 1.0, V(18), { w: 's', n: 'w', s: 's', e: 's' }, FLAT + 0.02);
  // Behind the entry court: flat with a back skirt.
  roof(U(16), U(11), vBack, V(11), { w: 'w', n: 's', s: 'w', e: 'w' }, FLAT - 0.03);
  // East part: an L of tile wings whose ridges are the edge of the flat NE block (overhead, ground-03.jpg).
  roof(U(11), U(8), vBack, V(9), { w: 's', n: 's', s: 's', e: 's' }, 0, true);              // west arm
  roof(uRidge, uPav, vRidge, V(7), { w: 'w', n: 'w', s: 's', e: 'w' }, 0, false, true);     // front arm over the terrace
  roof(U(6), uEast, 3.0, V(5), { w: 's', n: 's', s: 's', e: 's' }, 0, true);                // east pavilion
  roof(uRidge, uEast, vBack, vRidge, { w: 'w', n: 's', s: 'w', e: 's' }, FLAT_NE);          // flat NE block
  // Sunken light well on the west flat roof (overhead): a darker patch on the flat top.
  box(-24.5, -11.5, west.yt, west.yt + 0.03, Math.max(west.tv0 + 0.4, -1.5), Math.min(west.tv1 - 0.4, 6.5), C.well);

  // Gabled cross-wing facing the front (overhead): stucco gable in the wall plane, tile planks with overhang.
  {
    const ua = U(23), ub = U(22), vf = V(22), vb = -1.5, rid = 10.6, half = (ub - ua) / 2, um = (ua + ub) / 2;
    const tri = [[ua, 0], [ub, 0], [um, rid - EAVE - 0.15]];
    const sh = new THREE.Shape(); tri.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
    const tg = new THREE.ExtrudeGeometry(sh, { depth: vf - vb, bevelEnabled: false, curveSegments: 1 });
    tg.translate(0, EAVE, vb);
    push(tg, C.wall);
    const ovS = 0.6, thick = 0.22, w = half + ovS, ang = Math.atan2(rid - EAVE, half);
    for (const sg of [-1, 1]) {
      const pg = new THREE.BoxGeometry(Math.hypot(w, w * Math.tan(ang)), thick, vf - vb + 0.5);
      pg.rotateZ(-sg * ang);
      const mu = um + sg * w / 2, my = rid - (w / 2) * Math.tan(ang) + thick / 2 + 0.02;
      pg.translate(mu, my, (vb + vf + 0.5) / 2);
      push(pg, C.tile);
    }
  }

  // Stair tower at the back of the entry court (overhead): a short stucco block over the eave.
  box(U(15), U(12), EAVE, 9.6, V(11) - 0.04, V(13), C.wall);
  box(U(15) - 0.08, U(12) + 0.08, 9.6, 9.75, V(11) - 0.04, V(13) + 0.08, C.trim);
  // Chimneys (overhead; ground-arch.jpg shows one above the arch bay).
  for (const [cu, cv] of [[-2.9, 10.0], [-3.2, -0.8]]) {
    box(cu - 0.55, cu + 0.55, 8.0, 11.4, cv - 0.4, cv + 0.4, C.wall);
    box(cu - 0.65, cu + 0.65, 11.4, 11.55, cv - 0.5, cv + 0.5, C.trim);
  }

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -theta;
  walk.install(mesh);
  return mesh;
}
