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
// - The east end of the arm (from Street View photos supplied by the art director, Dec 2026: the campus entrance seen
//   from the Tower Lawn plaza, and the courtyard shared with WSQ): a ONE-storey white entrance block with a long
//   blue-framed ribbon window in front of the 3-storey arm; south of it a two-storey salmon-pink stucco block with a
//   thin orange-red fascia; between them a porch under the one-storey roof, held by square blue columns, a few steps
//   up from the lawn. In front of the ribbon window, a hedge planter with a two-slab dark sculpture on a concrete plinth.
// - The courtyard between that end and WSQ: a raised concrete walkway (low concrete side walls, steel pipe railings)
//   from WSQ's north door to the porch, with a ramp down to the east along WSQ (the OSM footway). The inner garden west
//   of the walkway (hedges, shrubs, white-flowering trees, lawn) is closed off by the walkway's railing wall.
// The passage, porch, walkway, ramp and steps are walkable: the builder hands index.js collision outlines (the
// footprint split at the passage plus columns, walkway walls and the sculpture planter), the floor and step heights,
// and the ceilings over the passage and the porch (userData.collide / floorAt / roofed).
// One merged vertex-coloured mesh with the shared material: 1 draw call.
export default function scienceBuilding({ THREE, building, heightAt, paint, mergeGeometries, material }) {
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
    pink: '#d99a83',      // salmon-pink stucco of the east-end block
    fascia: '#c25a34',    // thin orange-red fascia (pink block, porch canopy, one-storey block)
    porchBlue: '#2f57b3', // square blue porch columns
    ribbon: '#2c4f9c',    // blue frames of the ribbon windows and porch doors
    ribbonGlass: '#58738a',
    canopy: '#dcd9d2',
    deck: '#d3cec4',      // walkway concrete
    curb: '#c2bdb2',      // walkway side walls
    pipe: '#3a3e42',      // steel pipe railings
    hedge: '#3f6c34', shrub: '#5d8c41', bloom: '#fbf7f4', bark: '#8b5b45', rock: '#cdc7ba', paver: '#8d4a38',
    bronze: '#3b3834',    // the two sculpture slabs
    plinth: '#c9c4b9',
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
  const B1 = atU(P[6], P[7], uS), B2 = atU(P[6], P[7], uN), E1 = atU(P[14], P[15], uN), E2 = atU(P[14], P[15], uS);
  const PASS_Y = 5.0, FLOOR_Y = 1.28, BLUE_H = 12.2;
  // East end: the 3-storey arm stops at the line v = vArm; east of it a one-storey entrance block (the bump P17-P20)
  // and, south of that, the two-storey pink block. The porch sits in the footprint's notch in front of the pink block.
  const vArm = P[16][1];
  const J = [P[20][0], vArm], K = [P[25][0], vArm];
  const bump = [P[17], P[18], P[19], P[20], J];
  const pink = [J, P[20], P[21], P[22], P[23], P[24], P[25], K];
  const ONE_H = 4.7, PINK_H = 8.6;

  // Main outline without the blue block, with the passage split points inserted (tags name the edges). It stays the
  // collision outline; the 3-storey core is the same outline with the east end cut back to the arm (corner K).
  const main = [];
  for (let i = 0; i < 30; i++) {
    if (i >= 3 && i <= 5) continue;
    main.push({ p: P[i], tag: i });
    if (i === 6) { main.push({ p: B1, tag: 'passW' }); main.push({ p: B2, tag: '7w' }); }
    if (i === 14) { main.push({ p: E1, tag: 'passE' }); main.push({ p: E2, tag: '14s' }); }
  }
  const sliceOf = list => (from, to) => { const out = []; for (let k = from; ; k = (k + 1) % list.length) { out.push(list[k].p); if (k === to) break; } return out; };
  const idx = t => main.findIndex(o => o.tag === t);
  const slice = sliceOf(main);
  const northPiece = slice(idx('7w'), idx('passE'));                // B2 .. P14, E1
  const southPiece = slice(idx('14s'), idx('passW'));               // E2 .. P6, B1
  const EAST = new Set([17, 18, 19, 20, 21, 22, 23, 24]);
  const core = [];
  for (const o of main) { if (EAST.has(o.tag)) continue; core.push(o); if (o.tag === 16) core.push({ p: K, tag: 'K' }); }
  const mainPts = main.map(o => o.p), corePts = core.map(o => o.p);
  const southCore = sliceOf(core)(core.findIndex(o => o.tag === '14s'), core.findIndex(o => o.tag === 'passW'));
  const WSQ_TAGS = new Set([26, 27, 28, 29]);

  // ---- Massing ----------------------------------------------------------------------------------------------------
  prism(northPiece, -0.6, PASS_Y, C.wall);
  prism(southCore, -0.6, PASS_Y, C.wall);
  prism(corePts, PASS_Y, H, C.wall);
  prism(bump, -0.6, ONE_H, C.wall);
  prism(pink, -0.6, PINK_H, C.pink);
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
  flat(inset(corePts.filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.05; }), 0.4), H + 0.02, C.roof);
  flat(inset(bump, 0.3), ONE_H + 0.02, C.roof);
  flat(inset(pink, 0.3), PINK_H + 0.02, C.roof);

  // Rooftop mechanical boxes (plain grey) on the bar and on the arm's east end.
  const bu = (P[2][0] + P[14][0]) / 2, bv = (vWest + vEast) / 2;
  box(bu - 4, bu + 4, H, H + 2.1, bv - 3.2, bv + 2.2, C.mech);
  box(bu - 24, bu - 20, H, H + 1.4, bv - 2.5, bv + 1.5, C.mech);
  const au = (P[15][0] + P[25][0]) / 2, av = (P[16][1] + P[25][1]) / 2;
  box(au - 3, au + 3, H, H + 2.4, av - 4, av + 2, C.mech);

  // ---- Facades, edge by edge ---------------------------------------------------------------------------------------
  // Each feature is built in an edge frame: x along the wall (viewer's right), y up, z out of the wall.
  const outward = (a, b, poly = mainPts) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L;
    let nu = -dv, nv = du; const m = lerp2(a, b, 0.5);
    if (pip(poly, m[0] + nu * 0.05, m[1] + nv * 0.05) || pip(blue, m[0] + nu * 0.05, m[1] + nv * 0.05)) { nu = -nu; nv = -nv; }
    return [nu, nv];
  };
  const convexAt = (prev, cur, next, poly) => { // does the outline turn inward at `cur` (an outside corner)?
    const [nu, nv] = outward(prev, cur, poly), d2 = [next[0] - cur[0], next[1] - cur[1]];
    return (d2[0] * nu + d2[1] * nv) / Math.hypot(d2[0], d2[1]) < -0.2;
  };

  // A wall's own frame: x along the wall (viewer's right), y up, z out of the wall; eb = box, quad = plane, x(p) = the
  // x of a footprint point projected on the wall.
  function frame(a, b, poly) {
    const [nu, nv] = outward(a, b, poly);
    const X = [nv, -nu];                                   // up x n, in (u, v)
    const xb = (b[0] - a[0]) * X[0] + (b[1] - a[1]) * X[1];
    const m = new THREE.Matrix4().set(X[0], 0, nu, a[0], 0, 1, 0, 0, X[1], 0, nv, a[1], 0, 0, 0, 1);
    return {
      L: Math.hypot(b[0] - a[0], b[1] - a[1]), xmin: Math.min(0, xb), xmax: Math.max(0, xb),
      at: x => [a[0] + X[0] * x, a[1] + X[1] * x],
      x: p => (p[0] - a[0]) * X[0] + (p[1] - a[1]) * X[1],
      eb(xs, xe, ya, yb, z0e, z1e, col, glow = 0) {
        if (xe - xs < 1e-3) return;
        push(new THREE.BoxGeometry(xe - xs, yb - ya, z1e - z0e).translate((xs + xe) / 2, (ya + yb) / 2, (z0e + z1e) / 2).applyMatrix4(m), col, glow);
      },
      quad: (xc, yc, w, h, z, col, glow = 0) => push(new THREE.PlaneGeometry(w, h).translate(xc, yc, z).applyMatrix4(m), col, glow),
    };
  }

  function facade(a, b, opt) {
    const F = frame(a, b, opt.poly), { L, xmin, xmax, at, eb, quad } = F;
    if (L < 0.3) return;
    const ok = (x, yA, yB) => !opt.blocked?.(at(x), yA, yB);
    const top = opt.top;
    // band extension past outside corners (ext0 belongs to corner a, ext1 to corner b)
    const fwd = F.x(b) > 0, eMin = fwd ? opt.ext0 || 0 : opt.ext1 || 0, eMax = fwd ? opt.ext1 || 0 : opt.ext0 || 0;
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

  const n = core.length;
  for (let i = 0; i < n; i++) {
    const a = core[i], b = core[(i + 1) % n], tag = a.tag;
    if (WSQ_TAGS.has(tag)) { // shared with WSQ: only the roof fascia, above WSQ's eaves
      facade(a.p, b.p, { top: H, seed: 30 + i, poly: corePts, noBase: true, blocked: (p, yA) => yA < H - 0.4 });
      continue;
    }
    const prev = core[(i - 1 + n) % n].p, next = core[(i + 2) % n].p;
    const opt = {
      top: H, seed: i + 1, poly: corePts,
      ext0: convexAt(prev, a.p, b.p, corePts) ? 0.62 : 0, ext1: convexAt(a.p, b.p, next, corePts) ? 0.62 : 0,
      planters: tag === 2 || tag === 0,
    };
    if (tag === 2) opt.blocked = (p, yA) => behindBlue(p, yA);
    // The arm's east walls rise above the one-storey block (north of J) and the pink block (south of J).
    if (tag === 16 || tag === 'K') { opt.noBase = true; opt.blocked = ([u], yA) => yA < (u < J[0] - 0.05 ? ONE_H : PINK_H) + 0.25; }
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

  // ---- East end: one-storey entrance block, pink block, porch, sculpture, walkway to WSQ, locked garden ---------------
  const east = { collide: [], floorAt: () => -Infinity, roofed: () => false };
  {
    const gAt = (u, v) => (heightAt ? heightAt(...toXZ([u, v])) : y0 + 0.3) - y0; // local ground height
    // slab: a box whose top runs linearly from yt0 at v0 to yt1 at v1 (ramps and the walls along them)
    const slab = (u0, u1, v0, v1, yb, yt0, yt1, col) => {
      const g = new THREE.BoxGeometry(u1 - u0, 1, v1 - v0), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = p.getZ(k) / (v1 - v0) + 0.5;
        p.setXYZ(k, p.getX(k) + (u0 + u1) / 2, p.getY(k) > 0 ? yt0 + (yt1 - yt0) * t : yb, p.getZ(k) + (v0 + v1) / 2);
      }
      push(g, col);
    };
    const bar = (p0, p1, t, col) => { // a thin box from p0 to p1, points as [u, y, v]
      const d = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), len = d.length();
      if (len < 0.01) return;
      d.normalize();
      const up = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const r = new THREE.Vector3().crossVectors(up, d).normalize(), u2 = new THREE.Vector3().crossVectors(d, r);
      const m = new THREE.Matrix4().makeBasis(r, u2, d).setPosition((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2);
      push(new THREE.BoxGeometry(t, t, len).applyMatrix4(m), col);
    };
    // steel pipe railing from [u, v] a to b; ya / yb = the surface it stands on at each end
    const railing = (a, b, ya, yb, h = 0.95, gap = 2.2) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nP = Math.max(1, Math.ceil(L / gap));
      for (let k = 0; k <= nP; k++) {
        const t = k / nP, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, y = ya + (yb - ya) * t;
        box(u - 0.03, u + 0.03, y - 0.05, y + h, v - 0.03, v + 0.03, C.pipe);
      }
      bar([a[0], ya + h, a[1]], [b[0], yb + h, b[1]], 0.06, C.pipe);
    };
    const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const shrub = (u, v, r, col = C.shrub, sq = 0.75) => push(new THREE.IcosahedronGeometry(1, 0).scale(r, r * sq, r).translate(u, gAt(u, v) + r * sq * 0.7, v), col);
    const tree = (u, v, h, r) => { // a crape myrtle in bloom: green skirt, one white crown instead of separate blobs
      const g = gAt(u, v);
      push(new THREE.CylinderGeometry(0.08, 0.14, h * 0.7, 6).translate(u, g + h * 0.35, v), C.bark);
      push(new THREE.IcosahedronGeometry(1, 0).scale(r * 0.8, r * 0.32, r * 0.8).translate(u, g + h * 0.72, v), C.shrub);
      push(new THREE.IcosahedronGeometry(1, 1).scale(r, r * 0.48, r).translate(u, g + h + r * 0.05, v), C.bloom);
    };

    // Key lines (local u, v). The porch fills the notch P19-P20 in front of the pink block's east face.
    const uJ = P[19][0], vPink = P[20][1], vFront = P[19][1];   // porch north wall, back wall, front line of the ribbon block
    const uTip = P[21][0];                                       // the pink block's south-east tip
    const uWsq = 51.72;                                          // WSQ's north wall, read from its footprint (w25774768)
    const PU1 = 29.8, PV0 = vFront - 0.15;                       // porch south end and front edge
    const BV0 = -34.6, BV1 = vPink - 0.02;                       // walkway deck, east and west edges
    const RU0 = 43.0, RU1 = 46.2, RV1 = -48.5;                   // ramp along the OSM footway, down to the east
    const yD = Math.max(gAt(25, PV0 - 1), gAt(40, -33), gAt(50, -33)) + 0.52; // deck: about half a metre above grade
    const yR = gAt((RU0 + RU1) / 2, RV1);
    const gS = gAt(25.5, PV0 - 1.2), nS = Math.max(2, Math.round((yD - gS) / 0.15)), rS = (yD - gS) / nS, runS = 0.34;
    const SU0 = uJ + 0.35, SU1 = PU1 - 0.2;                       // porch steps across the front
    const WT = 0.45;                                             // walls rise this far above the walking surface

    // One-storey entrance block: white walls, long blue-framed ribbon windows, thin orange-red fascia.
    const ribbon = (F, x0r, x1r, ya, yb) => {
      const a = Math.min(x0r, x1r), b = Math.max(x0r, x1r), nm = Math.max(1, Math.round((b - a) / 1.3));
      F.quad((a + b) / 2, (ya + yb) / 2, b - a + 0.26, yb - ya + 0.26, 0.03, C.ribbon);
      F.quad((a + b) / 2, (ya + yb) / 2, b - a, yb - ya, 0.05, C.ribbonGlass, 0.5);
      for (let k = 1; k < nm; k++) F.quad(a + (b - a) * k / nm, (ya + yb) / 2, 0.1, yb - ya, 0.065, C.frame);
      F.quad((a + b) / 2, ya + (yb - ya) * 0.32, b - a, 0.08, 0.065, C.ribbon); // transom bar
    };
    const fascia = (F, y1, d = 0.07) => F.eb(F.xmin - d, F.xmax + d, y1 - 0.26, y1 + 0.04, 0, d, C.fascia);
    const gR = gAt(8, vFront - 1);
    {
      const F = frame(P[18], P[19], bump); // east face toward Tower Lawn
      ribbon(F, F.x(atU(P[18], P[19], -1.2)), F.x(atU(P[18], P[19], 17.8)), gR + 1.45, gR + 2.85);
      fascia(F, ONE_H);
    }
    {
      const F = frame(P[17], P[18], bump); // north end
      ribbon(F, F.xmin + 1.6, F.xmax - 1.6, gR + 1.45, gR + 2.85);
      fascia(F, ONE_H);
    }
    {
      const F = frame(P[16], P[17], bump); // west side of the block's north part (the rest stands against the arm)
      ribbon(F, F.xmin + 1.2, F.xmax - 1.5, gR + 1.45, gR + 2.85);
      fascia(F, ONE_H);
    }
    {
      const F = frame(P[19], P[20], bump); // porch north wall: glass double doors
      const xc = (F.xmin + F.xmax) / 2 + 0.3;
      F.quad(xc, yD + 1.35, 2.9, 2.7, 0.03, C.ribbon);
      F.quad(xc, yD + 1.3, 2.6, 2.5, 0.05, C.glass, 0.5);
      F.quad(xc, yD + 1.3, 0.08, 2.5, 0.065, C.ribbon);
      fascia(F, ONE_H);
    }
    // Pink block: plain stucco, a storefront in the porch, a few vents, orange-red fascia round the top.
    for (let i = 0; i < pink.length; i++) {
      const a = pink[i], b = pink[(i + 1) % pink.length];
      if (a === P[25] || a === K) continue;                      // against the 3-storey arm
      const F = frame(a, b, pink);
      fascia(F, PINK_H);
      if (a === P[20]) {                                         // east face behind the porch and the walkway
        const xs = F.x(atU(P[20], P[21], uJ + 0.9)), xe = F.x(atU(P[20], P[21], PU1 - 1.0));
        ribbon(F, xs, xe, yD + 0.05, yD + 2.75);
        F.quad(F.x(atU(P[20], P[21], 33.8)), yD + 0.9, 1.6, 0.9, 0.03, C.louver);
        F.quad(F.x(atU(P[20], P[21], 25.5)), PINK_H - 2.2, 2.2, 0.8, 0.03, C.louver);
      }
      if (a === P[23]) {                                         // south face to the garden
        F.quad(F.xmin + F.L * 0.3, 1.6, 1.8, 0.7, 0.03, C.louver);
        F.quad(F.xmin + F.L * 0.72, 5.4, 1.2, 1.2, 0.03, C.louver);
      }
    }

    // Porch: raised floor, canopy with fascia, three square blue columns, steps down to the lawn with handrails.
    box(uJ + 0.02, PU1, gS - 0.4, yD, PV0, vPink - 0.02, C.deck);
    box(uJ + 0.02, PU1 + 0.15, ONE_H - 0.42, ONE_H - 0.06, PV0 - 0.3, vPink - 0.02, C.canopy);
    box(uJ + 0.02, PU1 + 0.22, ONE_H - 0.46, ONE_H - 0.02, PV0 - 0.37, PV0 - 0.3, C.fascia);
    box(PU1 + 0.15, PU1 + 0.22, ONE_H - 0.46, ONE_H - 0.02, PV0 - 0.37, vPink - 0.02, C.fascia);
    const porchCols = [24.0, 26.7, 29.4].map(u => [u, vFront + 0.25]);
    for (const [u, v] of porchCols) box(u - 0.21, u + 0.21, yD - 0.02, ONE_H - 0.42, v - 0.21, v + 0.21, C.porchBlue);
    for (let k = 1; k < nS; k++) box(SU0, SU1, gS - 0.4, yD - k * rS, PV0 - k * runS, PV0 - (k - 1) * runS, C.concrete);
    const stepFoot = PV0 - (nS - 1) * runS;
    for (const u of [SU0 + 0.12, SU1 - 0.12]) railing([u, PV0 + 0.05], [u, stepFoot - 0.15], yD, gS, 0.9, 3);
    // Tight grey concrete entry landing pad directly at the porch steps (stays clear of the sculpture & hedges).
    box(SU0 - 1.4, SU1 + 1.4, gS - 0.55, gS + 0.04, stepFoot - 4.2, stepFoot + 0.2, C.concrete);

    // Raised walkway from WSQ's door to the porch, side walls with pipe railings, ramp east along WSQ.
    box(PU1, uWsq, gAt(40, -33) - 0.4, yD, BV0, BV1, C.deck);
    const gW = Math.min(gAt(44, -30), gAt(40, -30));
    box(uTip + 0.02, uWsq, gW - 0.4, yD + WT, BV1, BV1 + 0.3, C.curb);                 // west wall: closes the garden
    box(PU1, PU1 + 0.3, gS - 0.4, yD + WT, PV0, BV0, C.curb);                          // cheek at the porch corner
    box(PU1 + 0.3, RU0 - 0.3, gAt(36, -36) - 0.4, yD + WT, BV0 - 0.3, BV0, C.curb);    // east wall, north part
    box(RU1 + 0.3, uWsq, gAt(48, -36) - 0.4, yD + WT, BV0 - 0.3, BV0, C.curb);         // east wall, south part
    slab(RU0, RU1, RV1, BV0, Math.min(yR, yD) - 0.4, yR, yD, C.deck);                  // ramp
    slab(RU0 - 0.3, RU0, RV1, BV0, Math.min(yR, yD) - 0.4, yR + WT, yD + WT, C.curb);  // ramp side walls
    slab(RU1, RU1 + 0.3, RV1, BV0, Math.min(yR, yD) - 0.4, yR + WT, yD + WT, C.curb);
    railing([uTip + 0.2, BV1 + 0.15], [uWsq - 0.1, BV1 + 0.15], yD + WT, yD + WT);
    railing([PU1 + 0.15, BV0 - 0.15], [RU0 - 0.15, BV0 - 0.15], yD + WT, yD + WT);
    railing([RU1 + 0.15, BV0 - 0.15], [uWsq - 0.1, BV0 - 0.15], yD + WT, yD + WT);
    railing([RU0 - 0.15, BV0 - 0.15], [RU0 - 0.15, RV1 + 0.1], yD + WT, yR + WT);
    railing([RU1 + 0.15, BV0 - 0.15], [RU1 + 0.15, RV1 + 0.1], yD + WT, yR + WT);

    // The locked inner garden west of the walkway: hedges along the railing wall, shrubs, white-flowering trees.
    box(uTip + 0.6, uWsq - 0.6, gW - 0.1, gW + 0.85, BV1 + 0.35, BV1 + 1.3, C.hedge);
    box(37.6, 38.6, gAt(38, -20) - 0.1, gAt(38, -20) + 0.8, -26.5, -14.0, C.hedge);
    for (const [u, v, r] of [[48.5, -27.5, 1.1], [49.8, -21, 0.9], [50, -13, 1.2], [42, -27.8, 0.9], [44, -15, 0.8],
      [40.5, -9.5, 1.0], [31.5, -9.2, 1.1], [34, -3, 0.9], [49.5, -3.5, 1.2], [45.5, -1.5, 0.8]]) shrub(u, v, r);
    tree(44.5, -22.5, 2.3, 2.2);
    tree(46.0, -7.5, 2.2, 2.0);
    tree(36.0, -4.0, 2.1, 1.8);
    tree(40.2, -28.4, 2.2, 1.7);
    tree(48.0, -28.6, 2.4, 1.9);
    // Planting outside the walkway (east of it, along the ramp), as in the courtyard photos.
    for (const [u, v, r] of [[41.6, -37.2, 0.9], [41.3, -40.5, 1.1], [41.6, -44, 0.9], [39.5, -36.1, 0.8],
      [35.5, -36.2, 0.9], [32.5, -36.3, 0.8], [48.2, -37.5, 1.0], [48.8, -42.5, 0.9]]) shrub(u, v, r, C.hedge, 0.85);
    push(new THREE.DodecahedronGeometry(0.7).scale(1.3, 0.6, 1).translate(39.6, gAt(39.6, -42.6) + 0.2, -42.6), C.rock);
    tree(48.8, -45.5, 2.4, 2.0);

    // Two dark slabs in the hedge planter. Hommage à Archimède (Robert J. Knight, 1980) is the quad piece
    // across from Tower Hall, not this entrance pair. This one stays unnamed: no photo identified it.
    const su = 8.6, sv = vFront - 8.2, gP = gAt(su, sv);
    box(su - 1.9, su + 1.9, gP - 0.3, gP + 0.42, sv - 1.15, sv + 1.0, C.plinth);
    box(su - 1.1, su + 1.1, gP + 0.42, gP + 0.9, sv - 0.45, sv + 0.45, C.plinth);
    box(su - 0.95, su - 0.3, gP + 0.9, gP + 3.6, sv - 0.15, sv + 0.15, C.bronze);
    box(su + 0.2, su + 0.85, gP + 0.9, gP + 3.2, sv - 0.15, sv + 0.15, C.bronze);
    box(su - 4.4, su + 4.4, gP - 0.2, gP + 1.05, sv + 1.0, sv + 2.2, C.hedge);
    box(su - 4.4, su - 2.6, gP - 0.2, gP + 0.95, sv - 1.0, sv + 1.0, C.hedge);
    box(su + 2.6, su + 4.4, gP - 0.2, gP + 0.95, sv - 1.0, sv + 1.0, C.hedge);
    shrub(su - 3.0, sv + 2.4, 1.2, C.hedge, 0.8);

    // Walking: walls, columns and the planter block; floors on the porch, walkway, steps and ramp; porch ceiling.
    east.collide = [
      rect(uTip + 0.005, uWsq + 0.05, BV1, BV1 + 0.3),                                  // garden wall
      [[PU1, PV0], [PU1 + 0.3, PV0], [PU1 + 0.3, BV0 - 0.3], [RU0, BV0 - 0.3], [RU0, RV1], [RU0 - 0.3, RV1], [RU0 - 0.3, BV0], [PU1, BV0]],
      [[RU1, RV1], [RU1 + 0.3, RV1], [RU1 + 0.3, BV0 - 0.3], [uWsq + 0.05, BV0 - 0.3], [uWsq + 0.05, BV0], [RU1, BV0]],
      ...porchCols.map(([u, v]) => rect(u - 0.25, u + 0.25, v - 0.25, v + 0.25)),
      rect(su - 4.45, su + 4.45, sv - 1.2, sv + 2.25),                                  // sculpture planter
    ];
    east.floorAt = (u, v) => {
      if (u >= uJ && u <= PU1 && v >= PV0 && v <= vPink + 0.05) return yD;              // porch
      if (u > PU1 && u <= uWsq + 0.3 && v >= BV0 - 0.3 && v <= BV1 + 0.35) return yD;    // walkway deck
      if (u >= SU0 - 1.4 && u <= SU1 + 1.4 && v >= stepFoot - 4.2 && v < stepFoot) return gS + 0.04; // landing pad
      if (u >= SU0 && u <= SU1 && v < PV0 && v >= stepFoot) return yD - Math.ceil((PV0 - v) / runS) * rS;
      if (u >= RU0 - 0.3 && u <= RU1 + 0.3 && v < BV0 - 0.3 && v >= RV1) return yR + (yD - yR) * (v - RV1) / (BV0 - RV1);
      return -Infinity;
    };
    east.roofed = (u, v, y) => y > ONE_H - 0.55 && y < ONE_H + 0.3 && u > uJ && u < PU1 + 0.22 && v > PV0 - 0.37 && v < vPink;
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
    // Six columns in two straight lines that keep the middle of the passage open: blue at the 4th St face, dark at
    // mid-depth and at the top of the campus-side steps.
    const cols = [];
    const col = (u, v, c) => { cols.push([u, v]); push(new THREE.CylinderGeometry(0.27, 0.27, PASS_Y - FLOOR_Y, 12).translate(u, (PASS_Y + FLOOR_Y) / 2, v), c); };
    for (const f of [0.22, 0.78]) {
      col(uN + w * f, vW - 0.45, C.colBlue);
      col(uN + w * f, (vW + vE) / 2 + 1.0, C.colDark);
      col(uN + w * f, vE + 2.4, C.colDark);
    }
    // Wide steps up from the 4th St sidewalk.
    const sU0 = uN + 0.35, sU1 = uS - 0.35, N = 8, rise = FLOOR_Y / N, run = 0.38;
    for (let i = 1; i <= N; i++) box(sU0, sU1, -0.4, i * rise, vW - 0.2, vW + (N - i + 1) * run, C.concrete);
    const runOut = N * run;
    box(uN - 1.2, uS + 1.4, -0.55, 0.05, vW - 0.4, vW + runOut + 1.4, C.paver);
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
        [u + 0.32 * Math.cos(k * Math.PI / 4), v + 0.32 * Math.sin(k * Math.PI / 4)])), ...east.collide].map(r => r.map(toXZ)),
      floorAt(x, z) {
        const [u, v] = toUV([x, z]);
        const e = east.floorAt(u, v);
        if (e > -Infinity) return y0 + e;
        if (v > vW && u > uN - 1.2 && u < uS + 1.4 && (v > stepsOut || u < uN - 0.35 || u > uS) && v < stepsOut + 1.4) return y0 + 0.05; // brick base
        if (u < uN || u > uS || v > stepsOut || v < campusFoot) return -Infinity;
        if (v > vW) return u < sU0 || u > sU1 ? -Infinity : y0 + Math.min(N, N - Math.floor((v - vW) / run)) * rise;
        if (v >= vE + 2.0) return y0 + FLOOR_Y;
        return y0 + FLOOR_Y * (6 - Math.min(5, Math.floor((vE + 2.0 - v) / campusRun))) / 7;
      },
      roofed(x, y, z) {
        const [u, v] = toUV([x, z]);
        if (east.roofed(u, v, y - y0)) return true;
        if (y < y0 + PASS_Y - 0.2 || y > y0 + H + 0.7) return false;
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
