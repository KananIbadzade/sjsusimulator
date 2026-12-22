// landmarks/joe_west_hall.js: Joe West Hall (JWH, OSM w25774755) + Joe West / Dining Commons Blue Skybridge (OSM w1020998411).
//
// Modeled directly from Photos 2, 6, 9, 10, and 12:
// - 12-story iconic mid-century brutalist cream-beige concrete tower (h = 34.3 m, exact 38-vertex OSM footprint).
// - Warm sandy cream-beige concrete walls (#e4d9c5) with signature deep 3D projecting rectangular concrete window hood
//   boxes (shroud frames projecting ~0.72 m outward with deeply recessed dark windows & varied warm night glow).
// - Recessed open-air center balcony stacks on the broad East & West facades with shaded warm-taupe backing wells,
//   horizontal floor slabs, and crisp balcony railings flanking a central vertical hood-box spine.
// - Signature rooftop open-air concrete pergola bridge beam with twin rectangular sky-cutouts spanning the East center
//   bay (Photos 2 & 6), plus central stepped cream mechanical penthouse.
// - Raised ground-floor concrete entry terrace on the East plaza frontage with wide central concrete entrance stairs,
//   crisp white metal perimeter guardrails, dark wrought-iron flanking fence, and recessed glazed lobby.
// - joeWestSkybridge (OSM w1020998411): elevated connector walkway linking Joe West Hall to Dining Commons with its
//   distinctive bright blue canopy roof (Photos 10 & 12), glazed side walls, and structural concrete columns.

const CAMPUS_T = -0.533;
const COS_T = Math.cos(CAMPUS_T);
const SIN_T = Math.sin(CAMPUS_T);
const Y_SINK = -0.70; // how far walls and piers reach below the pad

function uvToXZ(u, v) {
  return [u * COS_T - v * SIN_T, u * SIN_T + v * COS_T];
}

function xzToUV(x, z) {
  return [x * COS_T + z * SIN_T, -x * SIN_T + z * COS_T];
}

function prepareFootprint(building) {
  const raw = building.rings[0];
  const world = typeof raw[0] === 'number'
    ? Array.from({ length: raw.length / 2 }, (_, i) => [raw[i * 2], raw[i * 2 + 1]])
    : raw;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of world) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  const cx = building.box ? (building.box[0] + building.box[2]) * 0.5 : (x0 + x1) * 0.5;
  const cz = building.box ? (building.box[1] + building.box[3]) * 0.5 : (z0 + z1) * 0.5;
  const pts = world.map(([x, z]) => [x - cx, z - cz]);
  let signedArea = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    signedArea += ax * bz - bx * az;
  }
  if (signedArea < 0) pts.reverse();

  const n = pts.length;
  const convex = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], p = pts[i], c = pts[(i + 1) % n];
    convex[i] = (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]) > 0.005;
  }
  const edges = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [ax, az] = pts[i], [bx, bz] = pts[j];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const tx = dx / len, tz = dz / len;
    const nx = tz, nz = -tx;
    const [au, av] = xzToUV(ax, az);
    const [bu, bv] = xzToUV(bx, bz);
    const [nu, nv] = xzToUV(nx, nz);
    edges.push({
      index: i, ax, az, bx, bz, len, tx, tz, nx, nz,
      au, av, bu, bv, mu: (au + bu) * 0.5, mv: (av + bv) * 0.5, nu, nv,
      rotY: Math.atan2(-tz, tx),
      startConvex: convex[i],
      endConvex: convex[j],
    });
  }
  return { cx, cz, pts, edges };
}

function roomHash(seed, floor, bay) {
  let h = (seed * 374761393 + floor * 668265263 + bay * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function createBuilder(THREE, paint, mergeGeometries, material) {
  const buckets = new Map();
  function bucket(hex, glow = 0) {
    const g = Math.round(glow * 100) / 100;
    const key = `${hex}|${g}`;
    let entry = buckets.get(key);
    if (!entry) { entry = { hex, glow: g, pos: [] }; buckets.set(key, entry); }
    return entry.pos;
  }
  const tri = (arr, a, b, c) => arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);

  function wallQuad(e, s0, s1, y0, y1, out, hex, glow = 0) {
    if (s1 - s0 <= 0.01 || y1 - y0 <= 0.01) return;
    const ox = e.nx * out, oz = e.nz * out;
    const p0 = [e.ax + e.tx * s0 + ox, y0, e.az + e.tz * s0 + oz];
    const p1 = [e.ax + e.tx * s1 + ox, y0, e.az + e.tz * s1 + oz];
    const p2 = [e.ax + e.tx * s1 + ox, y1, e.az + e.tz * s1 + oz];
    const p3 = [e.ax + e.tx * s0 + ox, y1, e.az + e.tz * s0 + oz];
    const arr = bucket(hex, glow);
    tri(arr, p0, p3, p2); tri(arr, p0, p2, p1);
  }

  function box(cx, cy, cz, w, h, d, rotY, hex, glow = 0, skipBottom = false) {
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
    const c = Math.cos(rotY), s = Math.sin(rotY);
    const p = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    const v000 = p(-hx, -hy, -hz), v100 = p(hx, -hy, -hz);
    const v110 = p(hx, hy, -hz),   v010 = p(-hx, hy, -hz);
    const v001 = p(-hx, -hy, hz),  v101 = p(hx, -hy, hz);
    const v111 = p(hx, hy, hz),    v011 = p(-hx, hy, hz);
    const arr = bucket(hex, glow);
    const quad = (a, b, q, r) => { tri(arr, a, b, q); tri(arr, a, q, r); };
    quad(v101, v100, v110, v111);
    quad(v000, v001, v011, v010);
    quad(v011, v111, v110, v010);
    if (!skipBottom) quad(v000, v100, v101, v001);
    quad(v001, v101, v111, v011);
    quad(v100, v000, v010, v110);
  }

  function edgeBox(e, s0, s1, y0, y1, out0, out1, hex, glow = 0, skipBottom = false) {
    const w = s1 - s0, h = y1 - y0, d = out1 - out0;
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const sm = (s0 + s1) * 0.5, om = (out0 + out1) * 0.5;
    box(e.ax + e.tx * sm + e.nx * om, (y0 + y1) * 0.5, e.az + e.tz * sm + e.nz * om, w, h, d, e.rotY, hex, glow, skipBottom);
  }

  function uvBox(u0, u1, y0, y1, v0, v1, hex, glow = 0, skipBottom = false) {
    const w = u1 - u0, h = y1 - y0, d = v1 - v0;
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const [cx, cz] = uvToXZ((u0 + u1) * 0.5, (v0 + v1) * 0.5);
    box(cx, (y0 + y1) * 0.5, cz, w, h, d, -CAMPUS_T, hex, glow, skipBottom);
  }

  function ringWalls(edges, y0, y1, hex, glow = 0) {
    for (const e of edges) wallQuad(e, 0, e.len, y0, y1, 0, hex, glow);
  }

  function ringCap(pts, y, hex, glow = 0) {
    const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    const arr = bucket(hex, glow);
    for (const [i0, i1, i2] of tris) {
      const a = pts[i0], b = pts[i1], c = pts[i2];
      const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if (ny >= 0) tri(arr, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]]);
      else tri(arr, [a[0], y, a[1]], [c[0], y, c[1]], [b[0], y, b[1]]);
    }
  }

  // Iconic Joe West Hall 3D projecting rectangular concrete window hood box (shroud frame + dark recessed window!)
  // Uses just 4 frame slabs (top, bottom, left, right) + recessed glass quad so shadows read sharply like Photo 6!
  function windowHood(e, sMid, y0, y1, w, depth, frameHex, shadeHex, glassHex, glow) {
    const t = 0.16;
    const s0 = sMid - w * 0.5, s1 = sMid + w * 0.5;
    // Recessed dark window glass + subtle center mullion
    wallQuad(e, s0 + t, s1 - t, y0 + t, y1 - t, 0.06, glassHex, glow);
    wallQuad(e, sMid - 0.04, sMid + 0.04, y0 + t, y1 - t, 0.09, shadeHex);
    // Projecting 3D concrete hood surround (top eyebrow, bottom sill, left & right cheek fins)
    edgeBox(e, s0, s1, y1 - t, y1, 0.0, depth, frameHex);
    edgeBox(e, s0, s1, y0, y0 + t, 0.0, depth * 0.85, frameHex);
    edgeBox(e, s0, s0 + t, y0 + t, y1 - t, 0.0, depth * 0.92, frameHex, 0, true);
    edgeBox(e, s1 - t, s1, y0 + t, y1 - t, 0.0, depth * 0.92, frameHex, 0, true);
  }

  function finish(cx, y0, cz) {
    const parts = [];
    for (const { hex, glow, pos } of buckets.values()) {
      if (pos.length === 0) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      paint(g, hex, glow);
      parts.push(g);
    }
    const geo = parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(cx, y0, cz);
    return mesh;
  }

  return { wallQuad, box, edgeBox, uvBox, ringWalls, ringCap, windowHood, finish };
}

export default function joeWestHall({ THREE, building, paint, mergeGeometries, material }) {
  const { cx, cz, pts, edges } = prepareFootprint(building);
  // The hall stands in a sunken yard, but its entry terrace and storeys are level with the walk on the quad side. They hang
  // from the roof at fixed heights, and only the base reaches down to the yard.
  const H = 34.3, yBase = building.top - H;
  const Y_FOOT = Y_SINK + building.base - yBase;
  const b = createBuilder(THREE, paint, mergeGeometries, material);

  const C = {
    concrete: '#e4d9c5',      // warm sandy cream-beige concrete (Photos 2, 6, 9, 10)
    concreteLit: '#efe6d6',   // crisp sunlit hood boxes & rooftop bridge beam
    concreteShade: '#cbbba3', // subtle floor seams & shaded lower concrete
    balconyWell: '#ae9d88',   // deep warm-taupe recessed open-air balcony wells (Photo 6!)
    balconySlab: '#dfd3be',   // balcony floor decks
    railingWhite: '#ebe7de',  // crisp white ground terrace guardrails (Photo 6!)
    railingDark: '#363b40',   // dark wrought-iron fence & balcony handrails
    glass: '#293540',         // deeply recessed dark windows inside concrete hoods
    lobbyGlass: '#324d60',    // ground-floor entry lobby glass
    stairs: '#c9c2b5',        // wide central concrete entry stairs (Photo 6!)
    roof: '#ccc4b5',          // flat concrete roof deck
    pentWall: '#ddd2be',      // central rooftop mechanical penthouse
    louver: '#464d54',        // mechanical louver bands
  };

  const yPodium = 4.2;        // ground entry floor height
  const yRoof = H - 0.30;
  const upperFloors = 10;     // 10 upper dorm stories above ground/mezzanine = 12 stories total
  const floorH = (H - 1.15 - yPodium) / upperFloors;

  // 1. Exact 38-vertex footprint shell (sunk -0.70 m below building.base)
  b.ringWalls(edges, Y_FOOT, yPodium, C.concreteShade);
  b.ringWalls(edges, yPodium, H, C.concrete);
  b.ringCap(pts, yRoof, C.roof);

  // Parapet coping cap along perimeter
  for (const e of edges) {
    if (e.len < 0.7) continue;
    const s0 = e.startConvex ? -0.10 : 0.28;
    const s1 = e.endConvex ? e.len + 0.10 : e.len - 0.28;
    if (s1 - s0 > 0.15) b.edgeBox(e, s0, s1, yRoof, H + 0.22, -0.28, 0.10, C.concreteLit);
  }

  // 2. Facade detailing tailored to Photo 6 (broad East face e#13), Photo 10 (West face e#31), and stepped corner towers
  for (let ei = 0; ei < edges.length; ei++) {
    const e = edges[ei];
    if (e.len < 3.6) continue;

    const isEastBroad = e.nu > 0.8 && e.len > 25.0; // e#13: Main broad East face (Photo 6!)
    const isWestBroad = e.nu < -0.8 && e.len > 18.0; // e#31: Broad West face facing Dining Commons (Photo 10!)
    const isBroadCenter = isEastBroad || isWestBroad;

    if (isBroadCenter) {
      // Broad East & West faces feature TWO recessed open-air balcony stacks flanking a central hood-box column,
      // plus outer pairs of iconic 3D projecting concrete window hood columns (exact match to Photo 6!)
      const L = e.len;
      const mid = L * 0.5;
      const recW = isEastBroad ? 4.6 : 3.8;
      const recOff = isEastBroad ? 4.4 : 3.7;
      const recA0 = mid - recOff - recW * 0.5, recA1 = mid - recOff + recW * 0.5;
      const recB0 = mid + recOff - recW * 0.5, recB1 = mid + recOff + recW * 0.5;

      // Ground lobby storefront + deep concrete overhang beam
      b.wallQuad(e, 1.5, L - 1.5, 0.4, yPodium - 0.45, 0.06, C.lobbyGlass, 0.65);
      b.edgeBox(e, 0.0, L, yPodium - 0.45, yPodium + 0.15, 0.0, 0.85, C.concreteLit);

      // Recessed open-air balcony stacks (warm shaded taupe wells + concrete balcony floor slabs + railings)
      for (const [r0, r1] of [[recA0, recA1], [recB0, recB1]]) {
        b.wallQuad(e, r0, r1, yPodium + 0.15, H - 0.65, 0.035, C.balconyWell);
        for (let fl = 0; fl < upperFloors; fl++) {
          const fy = yPodium + fl * floorH;
          b.edgeBox(e, r0, r1, fy, fy + 0.24, 0.0, 0.36, C.balconySlab);
          b.edgeBox(e, r0 + 0.08, r1 - 0.08, fy + 0.92, fy + 1.00, 0.26, 0.34, C.railingDark);
        }
      }

      // Vertical columns of iconic 3D projecting concrete window hood boxes!
      // On East broad (33.7 m): 2 outer columns left, 1 center spine column, 2 outer columns right = 5 columns!
      const hoodCols = isEastBroad
        ? [2.6, 6.2, mid, L - 6.2, L - 2.6]
        : [2.4, mid, L - 2.4];

      for (let ci = 0; ci < hoodCols.length; ci++) {
        const sm = hoodCols[ci];
        const hoodW = isEastBroad && ci === 2 ? 2.15 : 2.25;
        for (let fl = 0; fl < upperFloors; fl++) {
          const fy0 = yPodium + fl * floorH;
          const hv = roomHash(606 + ei * 17, fl, ci);
          const glow = hv > 0.64 ? 0.54 : hv > 0.38 ? 0.36 : 0.0;
          b.windowHood(e, sm, fy0 + 0.42, fy0 + floorH - 0.48, hoodW, 0.72, C.concreteLit, C.concreteShade, C.glass, glow);
        }
      }

      // SIGNATURE ROOFTOP OPEN-AIR CONCRETE PERGOLA BRIDGE BEAM WITH TWIN SKY-CUTOUTS (Photo 6!)
      if (isEastBroad) {
        const yBeamBot = H - 0.55, yBeamTop = H + 0.65;
        // Outer fascia beam spanning across the recessed bay
        b.edgeBox(e, 0.0, L, yBeamBot, yBeamTop, 1.45, 2.35, C.concreteLit);
        // Solid roof bridge over left, center, and right piers — leaving TWO rectangular sky-cutouts over recA & recB!
        b.edgeBox(e, 0.0, recA0 + 0.2, yBeamBot, yBeamTop, -0.30, 1.50, C.concreteLit);
        b.edgeBox(e, recA1 - 0.2, recB0 + 0.2, yBeamBot, yBeamTop, -0.30, 1.50, C.concreteLit);
        b.edgeBox(e, recB1 - 0.2, L, yBeamBot, yBeamTop, -0.30, 1.50, C.concreteLit);
        // Bold outer end vertical concrete fin walls rising to meet the pergola beam (Photo 6!)
        b.edgeBox(e, 0.0, 0.85, Y_FOOT, yBeamTop, 0.0, 2.25, C.concrete, 0, true);
        b.edgeBox(e, L - 0.85, L, Y_FOOT, yBeamTop, 0.0, 2.25, C.concrete, 0, true);
      }
      continue;
    }

    // All other stepped corner tower faces & end faces (4.1 .. 10.0 m): vertical columns of 3D projecting concrete hood boxes!
    if (e.len < 4.15) continue;
    const mStart = e.startConvex ? 0.55 : 0.90;
    const mEnd = e.endConvex ? 0.55 : 0.90;
    const span = e.len - mStart - mEnd;
    if (span < 2.2) continue;

    const nCols = Math.max(1, Math.min(2, Math.floor(span / 3.1)));
    const colW = span / nCols;
    for (let ci = 0; ci < nCols; ci++) {
      const sm = mStart + (ci + 0.5) * colW;
      const hoodW = Math.min(2.15, colW * 0.72);
      for (let fl = 0; fl < upperFloors; fl++) {
        const fy0 = yPodium + fl * floorH;
        const hv = roomHash(612 + ei * 19, fl, ci);
        const glow = hv > 0.65 ? 0.52 : hv > 0.40 ? 0.34 : 0.0;
        b.windowHood(e, sm, fy0 + 0.42, fy0 + floorH - 0.48, hoodW, 0.68, C.concreteLit, C.concreteShade, C.glass, glow);
      }
    }
  }

  // 3. Raised East Entry Terrace, Wide Central Entrance Stairs & White Metal Guardrails (Photo 6!)
  // East broad face sits along u ≈ +10.1, v ∈ [-15.9, +17.8]
  {
    const tu0 = 10.1, tu1 = 15.6, tv0 = -16.2, tv1 = 18.2;
    const yTerr = 1.35;
    // Raised entry terrace concrete deck
    b.uvBox(tu0, tu1, Y_FOOT, yTerr, tv0, tv1, C.concreteShade, 0, true);
    b.uvBox(tu0, tu1 + 0.12, yTerr - 0.14, yTerr + 0.04, tv0 - 0.12, tv1 + 0.12, C.concreteLit);
    // Wide central concrete entry stairs descending east toward the lawn (v in [-4.0, +4.0])
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const frac = k / steps;
      const su1 = tu1 + 0.35 + (k + 1) * 0.46;
      const sy = yTerr * (1 - (k + 0.5) / steps);
      b.uvBox(tu1, su1, Y_FOOT, sy, -3.9, 3.9, C.stairs, 0, true);
    }
    // Crisp white metal perimeter guardrails along terrace edge flanking the central stairs (Photo 6!)
    for (const [rv0, rv1] of [[tv0, -4.1], [4.1, tv1]]) {
      b.uvBox(tu1 - 0.10, tu1 + 0.04, yTerr + 0.92, yTerr + 1.02, rv0, rv1, C.railingWhite);
      b.uvBox(tu1 - 0.08, tu1 + 0.02, yTerr + 0.48, yTerr + 0.55, rv0, rv1, C.railingWhite);
      const nPosts = Math.max(3, Math.round((rv1 - rv0) / 2.2));
      for (let p = 0; p <= nPosts; p++) {
        const pv = rv0 + (rv1 - rv0) * (p / nPosts);
        b.uvBox(tu1 - 0.10, tu1 + 0.04, yTerr, yTerr + 1.0, pv - 0.04, pv + 0.04, C.railingWhite, 0, true);
      }
    }
    // Dark wrought-iron fence extending south from the terrace corner (Photo 6 right!)
    b.uvBox(tu1 - 0.06, tu1 + 0.06, 0.0, 1.35, 18.2, 29.5, C.railingDark, 0, true);
  }

  // 4. Stepped Central Cream Mechanical Penthouse & Wing Stair Overruns (Photos 9 & 10!)
  b.uvBox(-7.2, 6.8, yRoof, H + 3.4, -12.5, 13.5, C.pentWall, 0, true);
  b.uvBox(-7.4, 7.0, H + 3.25, H + 3.55, -12.7, 13.7, C.concreteLit);
  b.uvBox(-6.0, 5.6, H + 1.2, H + 2.4, -12.56, -12.46, C.louver, 0, true);
  b.uvBox(-6.0, 5.6, H + 1.2, H + 2.4, 13.46, 13.56, C.louver, 0, true);
  // North & South wing elevator/stair overruns
  b.uvBox(-5.5, 5.5, yRoof, H + 2.1, -24.0, -17.5, C.pentWall, 0, true);
  b.uvBox(-5.5, 5.5, yRoof, H + 2.1, 18.0, 24.5, C.pentWall, 0, true);

  return b.finish(cx, yBase, cz);
}

// Elevated enclosed pedestrian skybridge connecting Joe West Hall to Dining Commons (OSM w1020998411)
// with its signature bright blue canopy roof clearly visible in Photos 10 & 12!
export function joeWestSkybridge({ THREE, building, paint, mergeGeometries, material }) {
  const { cx, cz } = prepareFootprint(building);
  // A bridge does not follow the ground: deck, glass and canopy hang from the roof level, only the piers reach the pad.
  const H = 5.5, yBase = building.top - H;
  const Y_FOOT = Y_SINK + building.base - yBase;
  const b = createBuilder(THREE, paint, mergeGeometries, material);

  const C = {
    concrete: '#dcd4c4',
    canopyBlue: '#2777b8',    // bright blue canopy roof seen in Photo 10 (bottom right) & Photo 12!
    canopyTrim: '#1c5a8f',
    glass: '#345266',
    mullion: '#333b43',
  };

  // Structural piers & elevated concrete walkway deck
  b.uvBox(-6.6, 6.6, 2.2, 2.75, -3.5, 3.5, C.concrete);
  for (const pu of [-4.8, 0.0, 4.8]) {
    b.uvBox(pu - 0.35, pu + 0.35, Y_FOOT, 2.25, -3.1, -2.5, C.concrete, 0, true);
    b.uvBox(pu - 0.35, pu + 0.35, Y_FOOT, 2.25, 2.5, 3.1, C.concrete, 0, true);
  }
  // Glazed enclosed skybridge sides
  b.uvBox(-6.4, 6.4, 2.75, H - 0.45, -3.25, 3.25, C.glass, 0.58);
  for (let u = -6.0; u <= 6.0; u += 2.0) {
    b.uvBox(u - 0.07, u + 0.07, 2.75, H - 0.45, -3.32, 3.32, C.mullion);
  }
  // Signature bright blue canopy roof + fascia trim
  b.uvBox(-6.9, 6.9, H - 0.45, H + 0.25, -3.85, 3.85, C.canopyBlue);
  b.uvBox(-6.95, 6.95, H - 0.50, H - 0.34, -3.90, 3.90, C.canopyTrim);

  return b.finish(cx, yBase, cz);
}
