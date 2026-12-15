// landmarks/science_building.js: Science Building (SCI, OSM w467837309), opened 1957, on S 4th St between the
// King Library (north) and Washington Square Hall (south).
//
// Built from ground-level Street View photos of the S 4th St side (supplied by the art director, Mar 2026) and two
// illustrated SJSU campus maps (plan and massing only):
// - A long, flat-roofed, white mid-century bar along 4th St with an east arm at its south end (an L), plus a short
//   wing at the arm's east end. The bar's south tip wraps round the north-west block of WSQ; walls shared with WSQ
//   get no facade detail.
// - A grey semi-basement base with vents, three rows of plain punched windows, and a thin orange-brown sunshade
//   ("eyebrow") over every window row, running round the building, plus an orange fascia at the roof edge.
// - The deep blue wall on 4th St (the 2.5 m-proud block in the footprint) with "SAN JOSE STATE UNIVERSITY" in plain
//   white capitals (simple block lettering, not a logo).
// - At the north end, next to KING, a covered pedestrian passage straight through the ground storey: wide concrete
//   steps up from the 4th St sidewalk between red-brick cheek walls, blue round columns at the street face, darker
//   columns inside, and a few steps down again on the campus side (the campus side is inferred: no photo seen).
// - The block just south of the arm's east end (by the WSQ courtyard) is modelled two storeys lower (inferred from the
//   illustrated maps).
// The passage is walkable: the builder hands index.js a collision outline split at the passage, the floor and step
// heights, and the ceiling over it (userData.collide / floorAt / roofed).
// One merged vertex-coloured mesh with the shared material: 1 draw call.
export default function scienceBuilding({ THREE, building, paint, mergeGeometries, material }) {
  const ring = building.rings[0];
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;
  const H = Math.max(13.5, building.h || 14.3);

  const C = {
    wall: '#ece9e1',      // white-cream painted concrete
    base: '#d3d1ca',      // light grey semi-basement base
    band: '#b26e42',      // orange-brown sunshade eyebrows and roof fascia
    glass: '#39434d',
    frame: '#f4f2ec',
    louver: '#c9c7c0',    // small horizontal vent slots between window rows
    vent: '#6b6f72',
    planter: '#e7e5de',
    blue: '#3355ad',      // deep blue lettered wall
    letter: '#f6f6f2',
    brick: '#a3584a',
    brickCap: '#b9715f',
    concrete: '#cbc6bb',
    floor: '#bdb7ab',
    colBlue: '#3a5cb5',
    colDark: '#2a3348',
    soffit: '#5a5d61',
    door: '#3b3f44',
    brownFrame: '#7c5236',
    rail: '#2b2e32',
    roof: '#a9a8a2',
    mech: '#bebdb7',
  };

  // Local frame: u along the 55.8 m east face of the bar (points south-south-east), v across it (+v = west, 4th St).
  let T = 1.03, best = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > best) { best = L; T = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  const cT = Math.cos(T), sT = Math.sin(T);
  const toUV = ([x, z]) => { const dx = x - cx, dz = z - cz; return [dx * cT + dz * sT, -dx * sT + dz * cT]; };
  const toXZ = ([u, v]) => [cx + u * cT - v * sT, cz + u * sT + v * cT];
  let walk = null; // collision outline and walkable surfaces for the passage (set below when the footprint matches)

  const parts = [];
  const push = (g, col, glow = 0) => parts.push(paint(g.index ? g.toNonIndexed() : g, col, glow));
  const box = (u0, u1, ya, yb, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1), b0 = Math.min(ya, yb), b1 = Math.max(ya, yb);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 1e-3 || b1 - b0 < 1e-3 || c1 - c0 < 1e-3) return;
    push(new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2), col, glow);
  };
  const prism = (pts, ya, yb, col) => {
    const s = new THREE.Shape();
    pts.forEach(([u, v], i) => (i ? s.lineTo(u, -v) : s.moveTo(u, -v)));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: yb - ya, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2).translate(0, ya, 0);
    push(g, col);
  };
  const flat = (pts, y, col) => {
    const s = new THREE.Shape();
    pts.forEach(([u, v], i) => (i ? s.lineTo(u, -v) : s.moveTo(u, -v)));
    s.closePath();
    push(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0), col);
  };
  const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const atU = (a, b, u) => lerp2(a, b, (u - a[0]) / (b[0] - a[0])); // point on segment a-b with the given u

  const P = ring.map(toUV);
  if (P.length !== 30) { // unexpected data: plain white block so the landmark never disappears
    prism(P, -0.6, H, C.wall);
    return finish();
  }

  // ---- Key lines, all read from the footprint --------------------------------------------------------------------
  const vWest = P[6][1], vEast = (P[14][1] + P[15][1]) / 2;       // 4th St face and campus face of the bar
  const uN = Math.max(P[7][0], P[14][0]) + 1.1;                     // passage north wall
  const uS = P[6][0] - 2.2;                                         // passage south wall (white pier, then blue wall)
  const blue = [P[3], P[4], P[5], P[6]];                            // 2.5 m-proud block on 4th St
  const uBlue0 = Math.min(P[5][0], P[4][0]), uBlue1 = Math.max(P[5][0], P[4][0]);
  const uCut = P[25][0];                                            // the low block east of the arm's south face
  const A = atU(P[20], P[21], uCut);
  const B1 = atU(P[6], P[7], uS), B2 = atU(P[6], P[7], uN), E1 = atU(P[14], P[15], uN), E2 = atU(P[14], P[15], uS);
  const PASS_Y = 5.0, FLOOR_Y = 1.28, LOW_H = 9.1, BLUE_H = 12.2;

  // Main outline without the blue block, with the passage and low-block split points inserted (tags name the edges).
  const main = [];
  for (let i = 0; i < 30; i++) {
    if (i >= 3 && i <= 5) continue;
    main.push({ p: P[i], tag: i });
    if (i === 6) { main.push({ p: B1, tag: 'passW' }); main.push({ p: B2, tag: '7w' }); }
    if (i === 14) { main.push({ p: E1, tag: 'passE' }); main.push({ p: E2, tag: '14s' }); }
    if (i === 20) main.push({ p: A, tag: '20a' });
  }
  const idx = t => main.findIndex(o => o.tag === t);
  const slice = (from, to) => { const out = []; for (let k = from; ; k = (k + 1) % main.length) { out.push(main[k].p); if (k === to) break; } return out; };
  const northPiece = slice(idx('7w'), idx('passE'));                // B2 .. P14, E1
  const southPiece = slice(idx('14s'), idx('passW'));               // E2 .. P6, B1
  const lowPiece = [A, P[21], P[22], P[23], P[24], P[25]];
  const highRing = main.filter(o => ![21, 22, 23, 24].includes(o.tag)).map(o => o.p);
  const mainPts = main.map(o => o.p);
  const LOW_TAGS = new Set(['20a', 21, 22, 23, 24]);
  const WSQ_TAGS = new Set([26, 27, 28, 29]);
  const inLow = (u, v) => u > uCut - 0.05 && v < P[25][1] + 0.05;

  // ---- Massing ----------------------------------------------------------------------------------------------------
  prism(northPiece, -0.6, PASS_Y, C.wall);
  prism(southPiece, -0.6, PASS_Y, C.wall);
  prism(mainPts, PASS_Y, LOW_H, C.wall);
  prism(highRing, LOW_H, H, C.wall);
  prism(blue, -0.6, BLUE_H, C.blue);
  box(Math.min(P[3][0], P[6][0]) + 0.02, Math.max(P[3][0], P[6][0]) - 0.02, BLUE_H, BLUE_H + 0.12,
    Math.min(P[4][1], P[5][1]) - 2.6, Math.max(P[4][1], P[5][1]) + 0.04, C.wall); // coping on the blue block

  // Roofs: grey membrane inset from the outline so the white parapet coping reads round the edge.
  const pip = (pts, u, v) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ui, vi] = pts[i], [uj, vj] = pts[j]; if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) c = !c; } return c; };
  const inset = (pts, d) => {
    const n = pts.length, out = [];
    const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const sg = area > 0 ? 1 : -1;
    const line = i => { const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / L * sg, nz = (b[0] - a[0]) / L * sg; return [[a[0] + nx * d, a[1] + nz * d], [(b[0] - a[0]) / L, (b[1] - a[1]) / L]]; };
    for (let i = 0; i < n; i++) {
      const [p1, d1] = line((i - 1 + n) % n), [p2, d2] = line(i), den = d1[0] * d2[1] - d1[1] * d2[0];
      if (Math.abs(den) < 1e-6) { out.push(p2); continue; }
      const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
      out.push([p1[0] + d1[0] * t, p1[1] + d1[1] * t]);
    }
    return out;
  };
  flat(inset(highRing.filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.05; }), 0.4), H + 0.02, C.roof);
  flat(inset(lowPiece, 0.35), LOW_H + 0.02, C.roof);

  // Rooftop mechanical boxes (plain grey) on the bar and on the arm's east end.
  const bu = (P[2][0] + P[14][0]) / 2, bv = (vWest + vEast) / 2;
  box(bu - 4, bu + 4, H, H + 2.1, bv - 3.2, bv + 2.2, C.mech);
  box(bu - 24, bu - 20, H, H + 1.4, bv - 2.5, bv + 1.5, C.mech);
  const au = (P[15][0] + P[25][0]) / 2, av = (P[16][1] + P[25][1]) / 2;
  box(au - 3, au + 3, H, H + 2.4, av - 4, av + 2, C.mech);

  // ---- Facades, edge by edge ---------------------------------------------------------------------------------------
  // Each feature is built in an edge frame: x along the wall (viewer's right), y up, z out of the wall.
  const n = mainPts.length;
  const outward = (a, b, poly = mainPts) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L;
    let nu = -dv, nv = du; const m = lerp2(a, b, 0.5);
    if (pip(poly, m[0] + nu * 0.05, m[1] + nv * 0.05) || pip(blue, m[0] + nu * 0.05, m[1] + nv * 0.05)) { nu = -nu; nv = -nv; }
    return [nu, nv];
  };
  const convexAt = (prev, cur, next) => { // does the outline turn inward at `cur` (an outside corner)?
    const [nu, nv] = outward(prev, cur), d2 = [next[0] - cur[0], next[1] - cur[1]];
    return (d2[0] * nu + d2[1] * nv) / Math.hypot(d2[0], d2[1]) < -0.2;
  };

  function facade(a, b, opt) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.3) return;
    const [nu, nv] = outward(a, b, opt.poly);
    const X = [nv, -nu];                                   // up x n, in (u, v)
    const xa = 0, xb = (b[0] - a[0]) * X[0] + (b[1] - a[1]) * X[1];
    const xmin = Math.min(xa, xb), xmax = Math.max(xa, xb);
    const m = new THREE.Matrix4().set(X[0], 0, nu, a[0], 0, 1, 0, 0, X[1], 0, nv, a[1], 0, 0, 0, 1);
    const at = x => [a[0] + X[0] * x, a[1] + X[1] * x];
    const ok = (x, yA, yB) => !opt.blocked?.(at(x), yA, yB);
    const eb = (xs, xe, ya, yb, z0e, z1e, col, glow = 0) => { // box in edge frame
      if (xe - xs < 1e-3) return;
      const g = new THREE.BoxGeometry(xe - xs, yb - ya, z1e - z0e).translate((xs + xe) / 2, (ya + yb) / 2, (z0e + z1e) / 2).applyMatrix4(m);
      push(g, col, glow);
    };
    const quad = (xc, yc, w, h, z, col, glow = 0) => push(new THREE.PlaneGeometry(w, h).translate(xc, yc, z).applyMatrix4(m), col, glow);
    const top = opt.top;
    // band extension past outside corners (ext0 belongs to corner a, ext1 to corner b)
    const eMin = xb > 0 ? opt.ext0 || 0 : opt.ext1 || 0, eMax = xb > 0 ? opt.ext1 || 0 : opt.ext0 || 0;
    const bandRun = (y, t, d, col) => { // continuous band, split round blocked stretches
      const s = xmin - (d > 0.3 ? eMin : 0), e = xmax + (d > 0.3 ? eMax : 0), step = 0.25;
      let run = null;
      for (let x = s; x <= e + 1e-6; x += step) {
        const free = ok(Math.min(Math.max(x, xmin), xmax), y, y + t);
        if (free && run === null) run = x;
        if ((!free || x + step > e + 1e-6) && run !== null) { eb(run, free ? e : x, y, y + t, 0, d, col); run = null; }
      }
    };
    // base course, vents and planters
    if (!opt.noBase) {
      bandRun(-0.5, 2.8, 0.04, C.base);
      const nv2 = Math.floor(L / 3.2);
      for (let k = 0; k < nv2; k++) {
        const x = xmin + (k + 0.5) * (L / nv2);
        if (!ok(x, 0, 2.3)) continue;
        if (hash(opt.seed, k, 9) < 0.55) quad(x, 0.75, 0.95, 0.45, 0.05, C.vent);
        if (opt.planters && k % 2 === 0) eb(x - 0.8, x + 0.8, -0.1, 0.45, 0.06, 0.5, C.planter);
      }
    }
    // window rows, eyebrows and spandrel vents
    const rows = [[2.7, 4.45, 4.6], [6.5, 8.25, 8.4], [10.3, 12.05, 12.2]];
    const nb = Math.floor((L - 0.6) / 2.9);
    rows.forEach(([wy0, wy1, by], r) => {
      if (wy1 > top - 0.4) return;
      const custom = opt.special?.(r, quad, xmin, xmax);
      for (let k = 0; k < nb && !custom; k++) {
        const x = xmin + (k + 0.5) * (L / nb), t = hash(opt.seed, k), t2 = hash(opt.seed, k, r + 1);
        if (!ok(x, wy0, wy1)) continue;
        const win = (xc, w) => { quad(xc, (wy0 + wy1) / 2, w + 0.16, wy1 - wy0 + 0.16, 0.03, C.frame); quad(xc, (wy0 + wy1) / 2, w, wy1 - wy0, 0.05, C.glass, 0.5); };
        if (t < 0.7 && t2 > 0.05) { win(x - 0.58, 0.98); win(x + 0.58, 0.98); }
        else if (t < 0.92 && t2 > 0.05) win(x, 1.3);
        else quad(x, wy0 + 0.6, 1.15, 0.32, 0.04, C.louver);
        if (r < 2 && hash(opt.seed, k, r + 7) < 0.3 && ok(x, wy1 + 0.4, wy1 + 1.6)) quad(x + 0.3, wy1 + 1.15, 1.1, 0.28, 0.04, C.louver);
      }
      if ((opt.bandRows || [0, 1, 2]).includes(r) && by < top - 0.5) bandRun(by, 0.13, 0.55, C.band);
    });
    // roof fascia
    bandRun(top - 0.32, 0.32, 0.06, C.band);
  }

  // Blocked stretches: behind the blue block (below its top) and across the passage openings (below the soffit).
  const behindBlue = ([u], yA) => u > uBlue0 - 0.05 && u < uBlue1 + 0.05 && yA < BLUE_H - 0.1;
  const lowBlocked = ([u, v], yA, yB) => inLow(u, v) && yB > LOW_H - 0.35;

  for (let i = 0; i < n; i++) {
    const a = main[i], b = main[(i + 1) % n], tag = a.tag;
    if (WSQ_TAGS.has(tag)) { // shared with WSQ: only the roof fascia, above WSQ's eaves
      facade(a.p, b.p, { top: H, seed: 30 + i, noBase: true, blocked: (p, yA) => yA < H - 0.4 });
      continue;
    }
    const prev = main[(i - 1 + n) % n].p, next = main[(i + 2) % n].p;
    const low = LOW_TAGS.has(tag);
    const opt = {
      top: low ? LOW_H : H, seed: i + 1,
      ext0: convexAt(prev, a.p, b.p) ? 0.62 : 0, ext1: convexAt(a.p, b.p, next) ? 0.62 : 0,
      planters: tag === 2 || tag === 0,
      blocked: (p, yA, yB) => lowBlocked(p, yA, yB) && !low,
    };
    if (tag === 2) opt.blocked = (p, yA) => behindBlue(p, yA);
    if (tag === 'passE') { opt.noBase = true; opt.blocked = (p, yA) => yA < PASS_Y; }
    if (tag === 6 || tag === '7w') opt.bandRows = [2];  // the passage block: only the top eyebrow
    if (typeof tag === 'number' && tag >= 7 && tag <= 13) opt.bandRows = []; // plain north end by KING
    if (tag === 'passW') {
      opt.noBase = true; opt.blocked = (p, yA) => yA < PASS_Y; opt.bandRows = [2];
      // Above the passage: three brown-framed windows on the 2nd floor, two small windows on the 3rd.
      opt.special = (r, quad, xmin, xmax) => {
        const w = xmax - xmin;
        if (r === 1) for (const f of [0.22, 0.5, 0.78]) { quad(xmin + w * f, 7.2, 1.55, 1.7, 0.03, C.brownFrame); quad(xmin + w * f, 7.2, 1.25, 1.4, 0.05, C.glass, 0.5); }
        if (r === 2) { for (const f of [0.3, 0.45]) quad(xmin + w * f, 10.4, 0.6, 0.55, 0.05, C.glass, 0.5); quad(xmin + w * 0.7, 9.6, 1.0, 0.28, 0.04, C.louver); }
        return true;
      };
    }
    facade(a.p, b.p, opt);
  }
  // The arm's upper wall above the low block's roof (an edge of the high outline only).
  facade(A, P[25], { top: H, seed: 77, noBase: true, poly: highRing, blocked: (p, yA) => yA < LOW_H + 0.3 });
  // Side faces of the blue block (no windows): just the roof fascia above the block is handled by edge 2.

  // ---- Blue wall lettering: SAN JOSE / STATE / UNIVERSITY in a plain 3x5 block font ------------------------------
  {
    const a = P[5], b = P[4]; // outer face of the blue block, north -> south
    const FONT = {
      S: ['111', '100', '111', '001', '111'], A: ['010', '101', '111', '101', '101'], N: ['1001', '1101', '1011', '1001', '1001'],
      J: ['001', '001', '001', '101', '111'], O: ['111', '101', '101', '101', '111'], E: ['111', '100', '111', '100', '111'],
      T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], I: ['1', '1', '1', '1', '1'],
      V: ['101', '101', '101', '101', '010'], R: ['110', '101', '110', '101', '101'], Y: ['101', '101', '010', '010', '010'],
    };
    const [nu, nv] = outward(a, b), X = [nv, -nu];
    const m = new THREE.Matrix4().set(X[0], 0, nu, a[0], 0, 1, 0, 0, X[1], 0, nv, a[1], 0, 0, 0, 1);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = ((b[0] - a[0]) * X[0] + (b[1] - a[1]) * X[1]) > 0 ? 1 : -1;
    const px = 0.15, pw = 0.12, x0l = L * 0.46;
    [['SAN JOSE', 6.45], ['STATE', 5.2], ['UNIVERSITY', 3.95]].forEach(([text, ytop]) => {
      let x = x0l;
      for (const ch of text) {
        if (ch === ' ') { x += pw * 3; continue; }
        const g = FONT[ch];
        g.forEach((row, ry) => {
          let s = -1;
          for (let c = 0; c <= row.length; c++) {
            if (row[c] === '1' && s < 0) s = c;
            if (row[c] !== '1' && s >= 0) {
              const xa = (x + s * pw) * dir, xb = (x + c * pw) * dir, y = ytop - ry * px;
              push(new THREE.BoxGeometry(Math.abs(xb - xa), px, 0.05).translate((xa + xb) / 2, y - px / 2, 0.035).applyMatrix4(m), C.letter);
              s = -1;
            }
          }
        });
        x += (g[0].length + 1.4) * pw;
      }
    });
  }

  // ---- The pedestrian passage through the north end ----------------------------------------------------------------
  {
    const vW = Math.max(B1[1], B2[1]), vE = Math.min(E1[1], E2[1]);
    const w = uS - uN;
    box(uN, uS, PASS_Y - 0.03, PASS_Y - 0.01, vE - 0.02, vW + 0.02, C.soffit);   // ceiling
    box(uN, uS, -0.6, FLOOR_Y, vE + 2.0, vW, C.floor);                        // raised floor
    for (let k = 0; k < 6; k++) box(uN, uS, -0.6, FLOOR_Y * (6 - k) / 7, vE + 2.0 - (k + 1) * 0.34, vE + 2.0 - k * 0.34, C.concrete); // steps down, campus side
    // Inside walls: brick wainscot and doors on both sides.
    for (const [uw, s] of [[uN, 1], [uS, -1]]) {
      box(uw, uw + s * 0.05, FLOOR_Y, FLOOR_Y + 1.0, vE + 2.0, vW - 0.3, C.brick);
      for (const f of [0.3, 0.62]) { const v = vE + (vW - vE) * f; box(uw, uw + s * 0.07, FLOOR_Y, FLOOR_Y + 2.3, v - 0.9, v + 0.9, C.door, 0.4); }
    }
    // Columns: blue at the 4th St face, dark inside and at the campus face.
    const cols = [];
    const col = (u, v, c) => { cols.push([u, v]); push(new THREE.CylinderGeometry(0.27, 0.27, PASS_Y - FLOOR_Y, 12).translate(u, (PASS_Y + FLOOR_Y) / 2, v), c); };
    for (const f of [0.22, 0.78]) col(uN + w * f, vW - 0.45, C.colBlue);
    for (const f of [0.15, 0.5, 0.85]) col(uN + w * f, vW - 4.5, C.colDark);
    for (const f of [0.3, 0.7]) col(uN + w * f, (vW + vE) / 2 - 1.5, C.colDark);
    for (const f of [0.22, 0.78]) col(uN + w * f, vE + 2.4, C.colDark);
    // Wide steps up from the 4th St sidewalk.
    const sU0 = uN + 0.35, sU1 = uS - 0.35, N = 8, rise = FLOOR_Y / N, run = 0.38;
    for (let i = 1; i <= N; i++) box(sU0, sU1, -0.4, i * rise, vW - 0.2, vW + (N - i + 1) * run, C.concrete);
    const runOut = N * run;
    for (const f of [0.18, 0.5, 0.82]) { // handrails: posts and a sloped rail
      const u = sU0 + (sU1 - sU0) * f;
      for (const t of [0.15, 0.95]) { const v = vW + runOut * (1 - t), y = FLOOR_Y * t; box(u - 0.03, u + 0.03, y, y + 0.95, v - 0.03, v + 0.03, C.rail); }
      const g = new THREE.BoxGeometry(0.05, 0.05, Math.hypot(runOut * 0.8, FLOOR_Y * 0.8));
      g.rotateX(Math.atan2(FLOOR_Y * 0.8, runOut * 0.8)).translate(u, FLOOR_Y * 0.55 + 0.93, vW + runOut * 0.45);
      push(g, C.rail);
    }
    // Red-brick cheek walls and planters framing the stairs.
    box(uN - 0.35, sU0, -0.4, FLOOR_Y + 1.0, vW - 0.1, vW + 1.6, C.brick);
    box(uN - 0.35, sU0, -0.4, FLOOR_Y + 0.2, vW + 1.6, vW + runOut + 0.25, C.brick);
    box(uN - 0.4, sU0 + 0.05, FLOOR_Y + 1.0, FLOOR_Y + 1.08, vW - 0.1, vW + 1.65, C.brickCap);
    box(uN - 4.2, uN - 0.35, -0.4, 1.9, vW + 0.2, vW + 1.4, C.brick);           // tall brick planter wall, north
    box(uN - 4.25, uN - 0.3, 1.9, 1.98, vW + 0.15, vW + 1.45, C.brickCap);
    box(sU1, uS + 1.7, -0.4, 1.05, vW - 0.1, vW + 1.5, C.brick);                // low brick planter, south
    box(sU1 - 0.05, uS + 1.75, 1.05, 1.12, vW - 0.12, vW + 1.55, C.brickCap);

    // Walkable passage: collide with the two pieces on either side of it (the blue block goes back on the south
    // piece) and with each column, stand on the steps and the raised floor, and keep the camera under the passage ceiling.
    const south = southPiece.slice();
    south.splice(south.indexOf(P[6]), 0, P[3], P[4], P[5]);
    const stepsOut = vW + N * run, campusRun = 0.34, campusFoot = vE + 2.0 - 6 * campusRun;
    walk = {
      collide: [northPiece, south, ...cols.map(([u, v]) => Array.from({ length: 8 }, (_, k) =>
        [u + 0.32 * Math.cos(k * Math.PI / 4), v + 0.32 * Math.sin(k * Math.PI / 4)]))].map(r => r.map(toXZ)),
      floorAt(x, z) {
        const [u, v] = toUV([x, z]);
        if (u < uN || u > uS || v > stepsOut || v < campusFoot) return -Infinity;
        if (v > vW) return u < sU0 || u > sU1 ? -Infinity : y0 + Math.min(N, N - Math.floor((v - vW) / run)) * rise;
        if (v >= vE + 2.0) return y0 + FLOOR_Y;
        return y0 + FLOOR_Y * (6 - Math.min(5, Math.floor((vE + 2.0 - v) / campusRun))) / 7;
      },
      roofed(x, y, z) {
        if (y < y0 + PASS_Y - 0.2 || y > y0 + H + 0.7) return false;
        const [u, v] = toUV([x, z]);
        return u > uN && u < uS && v > vE && v < vW;
      },
    };
  }

  return finish();

  function finish() {
    const geo = mergeGeometries(parts.map(g => { if (g.attributes.uv) g.deleteAttribute('uv'); return g; }));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.rotation.y = -T;
    mesh.position.set(cx, y0, cz);
    if (walk) Object.assign(mesh.userData, walk);
    return mesh;
  }
}
