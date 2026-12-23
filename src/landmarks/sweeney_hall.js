// landmarks/sweeney_hall.js: William G. Sweeney Hall (SH, OSM r22496), housing the Connie L. Lurie College of
// Education and College of Health and Human Sciences, along Paseo de San Carlos opposite MacQuarrie Hall.
//
// Verified sources viewed & measured (Wave 11 refinement):
// - Overhead campus map (data-images/main-campus/SH/sweeney-hall.jpg): north & south PV solar arrays, NE rooftop
//   elevator/stair penthouse, 1-storey terracotta-red NW courtyard pavilion, 3-storey open south exterior balconies
//   framed by blank SW/SE end walls, 1-storey SW annex beside the play yard, west ribbon windows, and courtyard trees.
// - SJSU Lurie College of Education photo (sjsu.edu/education/pics/SJSU Lurie College of Education Sweeney Hall.jpg):
//   4-storey warm blush off-white painted concrete massing, muted sage-green roof fascia & colonnade trim, fine
//   aluminum-mullioned ribbon windows on floors 2-4, recessed north colonnade on round sage columns, wide entry steps,
//   and the signature vivid burnt-orange wall inside the north breezeway.
// - SJSU Concept3D official photos (map 2189, id 974241):
//   * Exterior NE corner (DSC_6653): stepped corner with 3-storey open stacked balconies, frosted sage guardrails,
//     4 horizontal sage sun-louvers per slab, recessed double glass doors, tall bamboo planter, solid cream walls on
//     north-east cheek & signed east face, dark-sage east ground window band, and tall cream rooftop penthouse behind.
//   * Interior courtyard (IMG_0636): open light-grey concrete plaza, 3-storey stacked open balconies with frosted
//     guardrails & horizontal sage sun-louvers along north/south wings, ribbon windows with sage eyebrow ledges on end
//     wings, tall multi-trunk deciduous courtyard trees (~12-15 m), wood benches, picnic tables, and blue recycling bin.
// - Calisphere SJSU Archives (19256/54a89cca2dfad9442b8a1b67e5620bca, 19256/91959ce4ba2a8717d4a4acaf1efd47da):
//   courtyard ribbon-window end walls and blank concrete end cheek adjoining stacked louvered balconies.
// - USGS 3DEP 2020 LiDAR (CA_SantaClaraCounty_2020 over r22496): 16.04 m main roof, 20.01 m NE penthouse at
//   u=13.6..24.0 v=-22.6..-15.9, no north/south mechanical boxes, 4.33 m NW courtyard pavilion, 4.2 m SW 1-storey
//   annex, 4-level south balconies at 3.9/7.8/11.7/15.5 m, and 12-16 m courtyard canopy trees.
//
// Walkability contract (userData.collide / floorAt / roofed):
// - The ground floor splits cleanly into two disjoint solid wing polygons (nwBlock and mainWrap) so BOTH the North
//   breezeway tunnel (aligned with Paseo de San Carlos path[164]) and the West breezeway tunnel (facing MacQuarrie Hall)
//   plus the entire open interior courtyard are 100% walkable with zero invisible walls.
// - One merged vertex-coloured mesh with the shared solidMaterial(true): 1 draw call.
export default function sweeneyHall({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const outerRing = building.rings[0];
  const innerRing = building.rings[1];
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;
  const H = Math.max(15.5, building.h || 16.2);

  const C = {
    wall: '#ebe4dc',        // warm blush off-white painted concrete
    wallShade: '#dfd6cc',   // slightly warmer cream for recessed corridor & colonnade walls
    sage: '#8ea396',        // signature muted sage-green fascia, columns, eyebrows, louvers
    sageDark: '#6f8478',    // deeper sage trim & column bases
    orange: '#d65125',      // iconic burnt-orange accent wall inside the north breezeway
    pavilion: '#b5463e',    // 1-storey terracotta-red NW courtyard pavilion (sweeney-hall.jpg)
    soffit: '#c9c4bc',      // breezeway & colonnade underside soffit
    slab: '#ded9d0',        // balcony deck edges & concrete coping
    plaza: '#d6d2c9',       // light-grey courtyard & breezeway concrete plaza
    paverLine: '#beb9af',   // subtle courtyard plaza joint bands
    step: '#cac5bc',        // concrete entry steps & aprons
    curb: '#c2bdb3',        // concrete planter walls
    glass: '#415362',       // tinted mid-century ribbon window glass
    glassLit: '#536a7a',    // slightly brighter glass panes
    glassDark: '#2f3d48',   // deep recessed lobby & corridor doors
    mullion: '#cfd4d3',     // slim aluminum mullions & handrails
    railPanel: '#bcc6bf',   // frosted pale-sage balcony guardrail panels
    railDark: '#2f3337',    // black steel entry handrails & picnic table frames
    roof: '#9d978f',        // flat warm taupe-grey roof membrane (sweeney-hall.jpg)
    solar: '#27314a',       // rooftop PV solar array panels (matching srac.js / sweeney-hall.jpg)
    solarRib: '#8c949e',    // slim aluminum PV array row/column dividers
    mech: '#c4c0b8',        // rooftop mechanical trim
    mulch: '#6b5542',       // planter bed soil/mulch
    lawn: '#629347',        // courtyard planter turf
    hedge: '#3e6935',       // dark green colonnade & courtyard shrubs
    shrub: '#578542',       // mid-green shrubs
    bamboo: '#487638',      // NE corner tall bamboo
    canopyWarm: '#8fb447',  // bright yellow-green deciduous courtyard tree (IMG_0636)
    canopyDeep: '#4a7a3a',  // rich green courtyard shade trees
    trunk: '#755d49',       // tree trunks & branches
    wood: '#9c6b43',        // wood bench slats & picnic tabletops
    binBlue: '#1f5ea8',     // SJSU blue courtyard recycling bin & umbrella
    lightPanel: '#f5ecd8',  // warm recessed breezeway & balcony soffit lights
    board: '#465460',       // ground-floor corridor bulletin boards
  };

  // Local frame aligned with the north Paseo de San Carlos facade O[7] -> O[8] (+u = ENE, +v = SSE/south).
  const refA = outerRing.length === 22 ? outerRing[7] : outerRing[0];
  const refB = outerRing.length === 22 ? outerRing[8] : outerRing[1];
  const T = Math.atan2(refB[1] - refA[1], refB[0] - refA[0]);
  const cT = Math.cos(T), sT = Math.sin(T);
  const toUV = ([x, z]) => { const dx = x - cx, dz = z - cz; return [dx * cT + dz * sT, -dx * sT + dz * cT]; };
  const toXZ = ([u, v]) => [cx + u * cT - v * sT, cz + u * sT + v * cT];

  const parts = [];
  const push = (g, col, glow = 0) => parts.push(paint(g.index ? g.toNonIndexed() : g, col, glow));
  const box = (u0, u1, ya, yb, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1), b0 = Math.min(ya, yb), b1 = Math.max(ya, yb);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 1e-3 || b1 - b0 < 1e-3 || c1 - c0 < 1e-3) return;
    push(new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2), col, glow);
  };
  const cyl = (u, ya, yb, v, r, col, segs = 8, rTop = r) => {
    if (yb - ya < 1e-3) return;
    push(new THREE.CylinderGeometry(rTop, r, yb - ya, segs, 1, true).translate(u, (ya + yb) / 2, v), col);
  };
  const makeShape = (pts, hole = null) => {
    const s = new THREE.Shape();
    pts.forEach(([u, v], i) => (i ? s.lineTo(u, -v) : s.moveTo(u, -v)));
    s.closePath();
    if (hole) {
      const h = new THREE.Path();
      hole.forEach(([u, v], i) => (i ? h.lineTo(u, -v) : h.moveTo(u, -v)));
      h.closePath();
      s.holes.push(h);
    }
    return s;
  };
  const prism = (pts, ya, yb, col, hole = null) => {
    const g = new THREE.ExtrudeGeometry(makeShape(pts, hole), { depth: yb - ya, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2).translate(0, ya, 0);
    push(g, col);
  };
  const flat = (pts, y, col, hole = null) => {
    push(new THREE.ShapeGeometry(makeShape(pts, hole)).rotateX(-Math.PI / 2).translate(0, y, 0), col);
  };
  const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const atU = (a, b, u) => lerp2(a, b, (u - a[0]) / (b[0] - a[0]));
  const atV = (a, b, v) => lerp2(a, b, (v - a[1]) / (b[1] - a[1]));
  const rectRing = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const octRing = (u, v, r) => Array.from({ length: 8 }, (_, k) => [u + r * Math.cos(k * Math.PI / 4), v + r * Math.sin(k * Math.PI / 4)]);

  const O = outerRing.map(toUV);
  const I = innerRing ? innerRing.map(toUV) : null;
  let walk = null;

  if (O.length !== 22 || !I || I.length !== 8) {
    prism(O, -0.6, H, C.wall, I);
    return finish();
  }

  // ---- Key vertical & horizontal dimensions ------------------------------------------------------------------------
  const FLOOR_Y = 0.24;     // uniform courtyard & breezeway concrete plaza deck (cleanly above terrain -0.17..+0.11)
  const TUNNEL_H = 4.50;    // clear breezeway & colonnade ceiling soffit height
  const FLOORS_Y = [4.50, 8.30, 12.10]; // 2nd, 3rd, 4th floor slab levels

  // North breezeway tunnel: pierces north wing aligned with Paseo de San Carlos path[164] (u = 2.5) and north_view ray.
  const NT_U0 = -1.2, NT_U1 = 6.2;       // 7.4 m wide opening
  // West breezeway tunnel: pierces west wing aligned with west_view ray (v = +0.2) straight toward MacQuarrie Hall.
  const WT_V0 = -3.2, WT_V1 = 3.6;       // 6.8 m wide opening
  // Recessed ground-floor north colonnade line along O[7] -> O[8] (v = -33.26).
  const vNorthOut = O[7][1];             // -33.26
  const vColWall = vNorthOut + 2.65;     // -30.61 (2.65 m deep shaded colonnade arcade)
  const uPierEnd = O[7][0] + 1.55;       // solid west end pier framing the north colonnade

  // Exact split points where both tunnels intersect the outer ring O and courtyard hole I.
  const NO0 = atU(O[7], O[8], NT_U0), NO1 = atU(O[7], O[8], NT_U1);
  const NI1 = atU(I[6], I[7], NT_U1), NI0 = atU(I[6], I[7], NT_U0);
  const WO1 = atV(O[4], O[5], WT_V1), WO0 = atV(O[4], O[5], WT_V0);
  const WI0 = atV(I[7], I[0], WT_V0), WI1 = atV(I[7], I[0], WT_V1);

  // Two strictly disjoint ground-floor solid polygons for 2D collision (outer minus inner minus both tunnels).
  const nwCollide = [WO0, O[5], O[6], O[7], NO0, NI0, I[7], WI0];
  const mainCollide = [
    NO1, O[8], O[9], O[10], O[11], O[12], O[13], O[14], O[15], O[16], O[17], O[18], O[19], O[20], O[21],
    O[0], O[1], O[2], O[3], O[4], WO1, WI1, I[0], I[1], I[2], I[3], I[4], I[5], I[6], NI1,
  ];

  // Ground-floor 3D massing polygons: same two wings, with the north colonnade wall recessed to vColWall
  // and the south balcony facade recessed 1.75 m inward to vSouthBack (sweeney-hall.jpg + 2020 LiDAR).
  const vSouthBack = 25.35;
  const swRoofA = [O[0][0], 13.60];
  const swRoofB = [O[4][0], 13.60];
  const O_roof = [O[0], swRoofA, swRoofB, ...O.slice(4)];
  const O_upper = [
    O[0], swRoofA, swRoofB, ...O.slice(4, 18),
    O[18], [O[18][0], vSouthBack], [O[21][0], vSouthBack], O[21],
  ];

  const nwMass3D = [
    WO0, O[5], O[6], O[7], [uPierEnd, vNorthOut], [uPierEnd, vColWall], [NT_U0, vColWall], NI0, I[7], WI0,
  ];
  const mainMass3D = [
    [NT_U1, vColWall], [O[8][0], vColWall], O[8], O[9], O[10], O[11], O[12], O[13], O[14], O[15], O[16], O[17],
    O[18], [O[18][0], vSouthBack], [O[21][0], vSouthBack], O[21],
    O[0], O[1], O[2], O[3], O[4], WO1, WI1, I[0], I[1], I[2], I[3], I[4], I[5], I[6], NI1,
  ];

  // ---- 1. Primary 3D Massing (Ground-floor split wings + continuous upper 3-storey hollow ring) --------------------
  prism(nwMass3D, -0.6, TUNNEL_H, C.wall);
  prism(mainMass3D, -0.6, TUNNEL_H, C.wall);
  prism(O_upper, TUNNEL_H, H - 0.18, C.wall, I); // floors 2-4 bridge over both tunnels, step back at SW annex & S balconies
  prism(O_roof, H - 0.34, H - 0.18, C.wall, I);  // roof slab overhangs the 4th-floor south open balconies

  // Roof membrane inset slightly inside raised perimeter parapet coping (16.12 m LiDAR parapet, 15.84 m membrane).
  const offsetRing = (pts, d) => {
    const n = pts.length, out = [];
    const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const sg = area > 0 ? 1 : -1;
    const line = i => {
      const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / L * sg, nv = (b[0] - a[0]) / L * sg;
      return [[a[0] + nx * d, a[1] + nv * d], [(b[0] - a[0]) / L, (b[1] - a[1]) / L]];
    };
    for (let i = 0; i < n; i++) {
      const [p1, d1] = line((i - 1 + n) % n), [p2, d2] = line(i), den = d1[0] * d2[1] - d1[1] * d2[0];
      if (Math.abs(den) < 1e-6) { out.push(p2); continue; }
      const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
      out.push([p1[0] + d1[0] * t, p1[1] + d1[1] * t]);
    }
    return out;
  };
  const O_roofIn = offsetRing(O_roof, 0.48);
  const I_roofOut = offsetRing(I, -0.48);
  prism(O_roof, H - 0.18, H + 0.12, C.wall, O_roofIn);
  prism(I_roofOut, H - 0.18, H + 0.12, C.wall, I);
  flat(O_roofIn, H - 0.15, C.roof, I_roofOut);

  // SW 1-storey annex roof membrane & sage parapet coping (u in [-35.39..-29.47], v in [7.45..21.50], 4.2-4.3 m LiDAR).
  box(-35.22, -29.50, TUNNEL_H - 0.02, TUNNEL_H + 0.03, 7.62, 13.62, C.roof);
  box(-35.22, -33.24, TUNNEL_H - 0.02, TUNNEL_H + 0.03, 13.55, 21.32, C.roof);
  box(-35.42, -29.44, TUNNEL_H - 0.08, TUNNEL_H + 0.18, 7.42, 7.68, C.sage);
  box(-35.42, -35.16, TUNNEL_H - 0.08, TUNNEL_H + 0.18, 7.42, 21.48, C.sage);
  box(-35.42, -33.22, TUNNEL_H - 0.08, TUNNEL_H + 0.18, 21.22, 21.48, C.sage);

  // Rooftop NE elevator/stair penthouse (2020 LiDAR: u=13.6..24.0, v=-22.6..-15.9, h=20.01 m; sweeney-hall.jpg & DSC_6653).
  {
    const pu0 = 14.2, pu1 = 23.6, pv0 = -22.5, pv1 = -16.2, ph = H + 3.90;
    box(pu0, pu1, H - 0.18, ph - 0.22, pv0, pv1, C.wall);
    // Raised cream parapet rim around recessed taupe-grey penthouse roof
    box(pu0, pu1, ph - 0.22, ph, pv0, pv0 + 0.34, C.wall);
    box(pu0, pu1, ph - 0.22, ph, pv1 - 0.34, pv1, C.wall);
    box(pu0, pu0 + 0.34, ph - 0.22, ph, pv0 + 0.34, pv1 - 0.34, C.wall);
    box(pu1 - 0.34, pu1, ph - 0.22, ph, pv0 + 0.34, pv1 - 0.34, C.wall);
    box(pu0 + 0.32, pu1 - 0.32, ph - 0.24, ph - 0.18, pv0 + 0.32, pv1 - 0.32, C.roof);
    // Subtle coping cap & vertical architectural reveal visible on DSC_6653
    box(pu0 - 0.04, pu1 + 0.04, ph - 0.04, ph + 0.05, pv0 - 0.04, pv1 + 0.04, C.slab);
    box(pu0 + 4.4, pu0 + 4.55, H + 0.1, ph - 0.1, pv0 - 0.05, pv0 + 0.02, C.wallShade);
    box(pu1 - 0.02, pu1 + 0.05, H + 0.1, ph - 0.1, pv0 + 2.8, pv0 + 2.95, C.wallShade);
  }

  // Rooftop PV solar panel arrays on North & South roofs (matching sweeney-hall.jpg; crisp separate rows, zero z-fighting).
  {
    const addSolarBlock = (u0, u1, v0, v1, cols, rows) => {
      const yBase = H - 0.14, yTop = H + 0.14, rowGap = 0.22;
      const rowH = (v1 - v0 - rowGap * (rows - 1)) / rows;
      for (let r = 0; r < rows; r++) {
        const va = v0 + r * (rowH + rowGap), vb = va + rowH;
        box(u0, u1, yBase, yTop, va, vb, C.solar);
        for (let c = 1; c < cols; c++) {
          const uc = u0 + (u1 - u0) * (c / cols);
          box(uc - 0.05, uc + 0.05, yTop + 0.005, yTop + 0.035, va + 0.03, vb - 0.03, C.solarRib);
        }
      }
    };
    // North wing PV solar arrays (west 2-row block + central 4-row stepped array west of NE penthouse)
    addSolarBlock(-24.8, -10.2, -31.3, -25.4, 5, 2);
    addSolarBlock(-8.6, 11.4, -31.3, -25.4, 7, 2);
    addSolarBlock(-4.8, 11.4, -24.4, -18.5, 6, 2);
    // South wing PV solar arrays (SW 4-row block, central 2-row + 1-row step, SE stepped 4-row block)
    addSolarBlock(-16.4, -3.6, 9.6, 22.8, 5, 4);
    addSolarBlock(-2.0, 10.4, 9.6, 16.0, 5, 2);
    addSolarBlock(1.4, 10.4, 16.6, 19.6, 3, 1);
    addSolarBlock(12.0, 23.4, 9.6, 16.0, 4, 2);
    addSolarBlock(15.2, 23.4, 16.6, 22.8, 3, 2);
  }

  // ---- 2. Edge-frame helper for crisp non-overlapping facade details -----------------------------------------------
  // x runs 0..L from a to b, y is height, z points outward from the building solid.
  const pip = (pts, u, v) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ui, vi] = pts[i], [uj, vj] = pts[j];
      if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) c = !c;
    }
    return c;
  };
  const edgeNormal = (a, b, isHole = false) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nu = -(b[1] - a[1]) / L, nv = (b[0] - a[0]) / L;
    const m = lerp2(a, b, 0.5);
    const inSolid = pip(O, m[0] + nu * 0.08, m[1] + nv * 0.08) && !pip(I, m[0] + nu * 0.08, m[1] + nv * 0.08);
    if (inSolid) { nu = -nu; nv = -nv; }
    return [nu, nv, L, (b[0] - a[0]) / L, (b[1] - a[1]) / L];
  };
  const makeWall = (a, b, isHole = false) => {
    const [nu, nv, L, du, dv] = edgeNormal(a, b, isHole);
    const ang = Math.atan2(-dv, du);
    const ebox = (x0, x1, y0w, y1w, z0w, z1w, col, glow = 0) => {
      const w = x1 - x0, h = y1w - y0w, d = z1w - z0w;
      if (w < 1e-3 || h < 1e-3 || d < 1e-3) return;
      const xm = (x0 + x1) / 2, ym = (y0w + y1w) / 2, zm = (z0w + z1w) / 2;
      // Rotate box so its local +X aligns with (du, dv) and local +Z aligns with (nu, nv).
      const g = new THREE.BoxGeometry(w, h, d);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i) + xm, ly = pos.getY(i) + ym, lz = pos.getZ(i) + zm;
        pos.setXYZ(i, a[0] + du * lx + nu * lz, ly, a[1] + dv * lx + nv * lz);
      }
      push(g, col, glow);
    };
    return { L, du, dv, nu, nv, ang, ebox };
  };

  // Continuous mid-century ribbon window strip along a wall edge from xs to xe.
  // Uses one continuous dark glass backing + varied lit glass clusters + crisp vertical aluminum mullions.
  const ribbonBand = (w, xs, xe, y0w, y1w, seed, addEyebrow = true, bay = 3.2) => {
    const span = xe - xs;
    if (span < 1.4) return;
    const n = Math.max(1, Math.round(span / bay));
    const bw = span / n;
    // Continuous sill, eyebrow/header, and dark glass ribbon backing
    w.ebox(xs, xe, y0w - 0.06, y0w + 0.02, 0.01, 0.10, C.mullion);
    if (addEyebrow) w.ebox(xs - 0.05, xe + 0.05, y1w + 0.01, y1w + 0.14, 0.01, 0.24, C.sage);
    else w.ebox(xs, xe, y1w, y1w + 0.06, 0.01, 0.09, C.mullion);
    w.ebox(xs, xe, y0w + 0.01, y1w, 0.015, 0.055, C.glass, 0.0);
    // Lit & subtly brighter glass clusters + slim vertical aluminum mullions
    for (let k = 0; k < n; k++) {
      const r = hash(seed, k, Math.round(y0w * 10));
      if (r < 0.54) {
        const bx0 = xs + k * bw + 0.05, bx1 = xs + (k + 1) * bw - 0.05;
        w.ebox(bx0, bx1, y0w + 0.02, y1w - 0.01, 0.025, 0.068, r < 0.30 ? C.glassLit : C.glass, 0.72 + r * 0.35);
      }
      if (k > 0) w.ebox(xs + k * bw - 0.035, xs + k * bw + 0.035, y0w, y1w + 0.01, 0.02, 0.095, C.mullion);
    }
    w.ebox(xs, xs + 0.06, y0w, y1w + 0.01, 0.02, 0.095, C.mullion);
    w.ebox(xe - 0.06, xe, y0w, y1w + 0.01, 0.02, 0.095, C.mullion);
  };

  // ---- 3. Exterior Facades (All 22 edges of O + 4-storey roofline fascia on O_roof) --------------------------------
  // Edge 7 is the iconic north Paseo de San Carlos facade; Edge 4 is the west facade with the West tunnel;
  // Edges 11-12 are the NE corner open balcony bay (DSC_6653); Edge 19 is the south 3-storey open balcony facade;
  // Blank solid end cheeks (0, 6, 9, 10, 13, 16, 17, 21) & 1-storey SW annex (1, 2, 3) skip upper windows.
  const SKIP_UPPER_WIN = new Set([0, 1, 2, 3, 6, 9, 10, 11, 12, 13, 16, 17, 19, 21]);
  const SKIP_GRD_WIN = new Set([0, 1, 3, 6, 7, 9, 10, 11, 12, 13, 16, 17, 19, 21]);

  // Crisp sage-green overhanging roof fascia around the entire 4-storey outer roof perimeter (proud 3 cm off walls).
  for (let i = 0; i < O_roof.length; i++) {
    const w = makeWall(O_roof[i], O_roof[(i + 1) % O_roof.length], false);
    w.ebox(-0.08, w.L + 0.08, H - 0.30, H + 0.14, 0.03, 0.21, C.sage);
  }

  for (let i = 0; i < O.length; i++) {
    const a = O[i], b = O[(i + 1) % O.length];
    const w = makeWall(a, b, false);
    // Subtle 2nd-floor slab horizontal shadow line on main wings
    if (i === 7) {
      w.ebox(-0.06, w.L + 0.06, TUNNEL_H - 0.14, TUNNEL_H + 0.16, 0.0, 0.16, C.sage);
    } else if (w.L > 3.5 && !SKIP_UPPER_WIN.has(i)) {
      w.ebox(0.0, w.L, -0.5, 0.55, 0.0, 0.06, C.curb);
    }

    if (w.L < 2.4) continue;

    // Upper 3 storeys: continuous ribbon windows on verified windowed faces (N=7, W=4, E=14)
    if (!SKIP_UPPER_WIN.has(i)) {
      const m0 = i === 7 ? 1.45 : Math.min(1.5, w.L * 0.14);
      const m1 = i === 7 ? 1.15 : Math.min(1.5, w.L * 0.14);
      const bay = i === 7 ? 2.0 : i === 4 ? 2.2 : 3.0;
      for (let f = 0; f < 3; f++) {
        const yb = FLOORS_Y[f];
        ribbonBand(w, m0, w.L - m1, yb + 1.10, yb + 2.55, i * 17 + f, i !== 7, bay);
      }
      // North facade framed vertical end piers (matching sjsu_lurie_sweeney_hall.jpg)
      if (i === 7) {
        w.ebox(-0.06, 1.35, TUNNEL_H, H + 0.14, 0.0, 0.24, C.wall);
        w.ebox(w.L - 1.05, w.L + 0.06, TUNNEL_H, H + 0.14, 0.0, 0.20, C.wall);
      }
    }

    // Ground floor exterior windows
    if (i === 4) {
      // West outer facade O[4] (v=7.48) -> O[5] (v=-26.57): split around the West tunnel v in [-3.2, +3.6]
      const xTun0 = O[4][1] - WT_V1; // distance from O[4] to south tunnel edge (~3.88 m)
      const xTun1 = O[4][1] - WT_V0; // distance from O[4] to north tunnel edge (~10.68 m)
      if (xTun0 > 2.2) ribbonBand(w, 0.9, xTun0 - 0.5, 1.25, 3.15, 401, true, 2.4);
      ribbonBand(w, xTun1 + 0.8, w.L - 1.2, 1.25, 3.15, 402, true, 2.4);
      w.ebox(xTun0 - 0.15, xTun1 + 0.15, TUNNEL_H - 0.18, TUNNEL_H + 0.18, 0.0, 0.20, C.sage);
    } else if (i === 14) {
      // East facade O[14] -> O[15]: dark-sage header trim band over ground ribbon windows (DSC_6653 far left)
      const m = Math.min(1.6, w.L * 0.08);
      ribbonBand(w, m, w.L - m, 1.15, 3.15, i * 31 + 9, false, 2.4);
      w.ebox(0.0, w.L, 3.24, 3.58, 0.03, 0.16, C.sageDark);
    } else if (!SKIP_GRD_WIN.has(i) && w.L >= 5.2) {
      const m = Math.min(1.8, w.L * 0.16);
      ribbonBand(w, m, w.L - m, 1.25, 3.15, i * 31 + 9, true, 2.6);
    }
  }

  // ---- 3b. South Facade 3-Storey Stacked Open Balconies (O[19]->O[20], sweeney-hall.jpg & 2020 LiDAR) --------------
  {
    const u0s = O[20][0], u1s = O[19][0], vOut = O[19][1]; // u in [-29.16, +23.21], v in [25.35, 27.10]
    // Ground-level concrete walkway apron under the recessed south arcade (zero gap to terrain)
    box(u0s - 0.04, u1s + 0.04, -0.55, 0.20, vSouthBack - 0.04, vOut + 0.04, C.plaza);
    // 3 stacked open exterior corridor balconies (floors 2, 3, 4) recessed cleanly inside the footprint
    for (let f = 0; f < 3; f++) {
      const yf = FLOORS_Y[f];
      box(u0s, u1s, yf - 0.10, yf + 0.14, vSouthBack, vOut, C.slab);
      box(u0s, u1s, yf - 0.12, yf + 0.15, vOut - 0.08, vOut + 0.04, C.sage);
      // Frosted pale-sage guardrail + top metal handrail
      box(u0s + 0.08, u1s - 0.08, yf + 0.16, yf + 1.04, vOut - 0.10, vOut - 0.02, C.railPanel);
      box(u0s, u1s, yf + 1.08, yf + 1.15, vOut - 0.10, vOut, C.mullion);
      // Horizontal sage aluminum sun-louver blades below each balcony slab
      for (const dy of [-0.34, -0.58]) {
        box(u0s, u1s, yf + dy, yf + dy + 0.07, vOut - 0.06, vOut + 0.04, C.sage);
      }
      // Recessed corridor windows & classroom doors on back wall (v = vSouthBack)
      const nBays = 11, bw = (u1s - u0s) / nBays;
      for (let k = 0; k < nBays; k++) {
        const bx = u0s + k * bw;
        const r = hash(920, f, k);
        const lit = r < 0.5 ? 0.65 + r * 0.25 : 0.15;
        box(bx + 0.6, bx + 1.6, yf + 0.14, yf + 2.35, vSouthBack, vSouthBack + 0.06, C.glassDark, lit * 0.65);
        box(bx + 1.9, bx + bw - 0.5, yf + 1.20, yf + 2.55, vSouthBack, vSouthBack + 0.06, C.glass, lit);
      }
    }
    // Roof edge horizontal sun-louvers above 4th-floor south balcony
    for (const dy of [-0.46, -0.72]) box(u0s, u1s, H + dy, H + dy + 0.07, vOut - 0.06, vOut + 0.04, C.sage);
    // Slim vertical balcony posts from floor 2 up to roof overhang
    const nPosts = 12;
    for (let k = 0; k <= nPosts; k++) {
      const pu = u0s + (u1s - u0s) * (k / nPosts);
      box(pu - 0.045, pu + 0.045, FLOORS_Y[0], H - 0.25, vOut - 0.08, vOut, C.mullion);
    }
    // Ground floor under the cantilevered south balcony: recessed windows & round sage support columns
    const sGrd = makeWall([u1s - 0.4, vSouthBack], [u0s + 0.4, vSouthBack], false);
    ribbonBand(sGrd, 0.8, sGrd.L - 0.8, 1.15, 3.25, 930, false, 3.0);
    for (let k = 1; k < 10; k++) {
      const pu = u0s + (u1s - u0s) * (k / 10);
      cyl(pu, 0.18, TUNNEL_H - 0.04, vOut - 0.42, 0.24, C.sage, 8);
    }
  }

  // ---- 4. North Paseo de San Carlos Recessed Colonnade & Planters (Photo #7 + sjsu_lurie_sweeney_hall.jpg) --------
  {
    const colWallW = makeWall([uPierEnd, vColWall], [NT_U0, vColWall], false);
    ribbonBand(colWallW, 0.6, colWallW.L - 0.6, 1.15, 3.55, 701, false);
    const colWallE = makeWall([NT_U1, vColWall], [O[8][0] - 0.3, vColWall], false);
    ribbonBand(colWallE, 0.8, colWallE.L - 0.6, 1.15, 3.55, 702, false);

    // Shaded colonnade ceiling soffit + warm recessed night downlights
    box(uPierEnd, O[8][0], TUNNEL_H - 0.05, TUNNEL_H - 0.01, vNorthOut + 0.04, vColWall + 0.02, C.soffit);
    for (const u of [-22.5, -16.5, -10.5, -4.5, 9.5, 14.5]) {
      box(u - 0.35, u + 0.35, TUNNEL_H - 0.07, TUNNEL_H - 0.04, vNorthOut + 1.1, vNorthOut + 1.8, C.lightPanel, 0.85);
    }
    // Colonnade deck slab under the arcade
    box(uPierEnd, NT_U0, -0.55, FLOOR_Y, vNorthOut + 0.02, vColWall + 0.05, C.plaza);
    box(NT_U1, O[8][0], -0.55, FLOOR_Y, vNorthOut + 0.02, vColWall + 0.05, C.plaza);

    // Round sage-green concrete columns along Paseo de San Carlos (v = vNorthOut + 0.52)
    const vCol = vNorthOut + 0.52;
    for (const u of [-21.2, -16.2, -11.2, -6.2, 11.4, 16.6]) {
      cyl(u, FLOOR_Y - 0.4, TUNNEL_H - 0.02, vCol, 0.28, C.sage, 10);
      cyl(u, FLOOR_Y - 0.02, FLOOR_Y + 0.14, vCol, 0.31, C.sageDark, 10);
    }

    // Low concrete planter walls & lush dark green hedges along the colonnade (broken cleanly for the North tunnel!)
    for (const [pu0, pu1] of [[-24.9, -1.65], [6.65, 17.5]]) {
      box(pu0, pu1, -0.45, 0.62, vNorthOut - 0.05, vNorthOut + 1.65, C.curb);
      box(pu0 + 0.14, pu1 - 0.14, 0.58, 0.68, vNorthOut + 0.08, vNorthOut + 1.52, C.mulch);
      // Continuous organic shrub clusters inside the planter
      for (let u = pu0 + 1.0; u < pu1 - 0.6; u += 2.2) {
        const r = 0.78 + hash(u, 11) * 0.26;
        const h = 0.75 + hash(u, 23) * 0.40;
        const col = hash(u, 37) < 0.65 ? C.hedge : C.shrub;
        push(new THREE.IcosahedronGeometry(r, 0).scale(1.25, h / r, 0.92).translate(u, 0.65 + h * 0.45, vNorthOut + 0.82), col);
      }
    }
  }

  // ---- 5. NE Corner Open Stacked Balcony Bay & Bamboo Planter (DSC_6653) -------------------------------------------
  {
    // Open balcony deck nestled in the stepped NE notch u in [26.0, 29.8], v in [-26.6, -20.0]
    const bu0 = 25.98, bu1 = 29.8, bv0 = -26.55, bv1 = -19.92;
    // Recessed ground-floor double glass lobby entrance doors inside the NE corner
    box(25.98, 26.12, FLOOR_Y, 3.25, -25.8, -21.0, C.glassDark, 0.75);
    for (const v of [-25.8, -24.2, -22.6, -21.0]) box(26.05, 26.18, FLOOR_Y, 3.25, v - 0.05, v + 0.05, C.mullion);
    box(26.05, 26.18, 2.35, 2.45, -25.8, -21.0, C.mullion);
    // 3 stacked open balcony slabs + frosted sage guardrails + signature horizontal sun-louvers + vertical posts
    for (const yf of FLOORS_Y) {
      box(bu0, bu1, yf - 0.12, yf + 0.14, bv0, bv1, C.slab);
      box(bu0, bu1 + 0.04, yf - 0.14, yf + 0.16, bv0 - 0.04, bv0 + 0.10, C.sage);
      box(bu1 - 0.06, bu1 + 0.04, yf - 0.14, yf + 0.16, bv0, bv1, C.sage);
      // Frosted guardrail panels on north & east exposed edges
      box(bu0 + 0.08, bu1 - 0.06, yf + 0.14, yf + 1.05, bv0 + 0.02, bv0 + 0.10, C.railPanel);
      box(bu1 - 0.10, bu1 - 0.02, yf + 0.14, yf + 1.05, bv0 + 0.08, bv1 - 0.08, C.railPanel);
      // Top metal handrails
      box(bu0, bu1, yf + 1.08, yf + 1.15, bv0, bv0 + 0.10, C.mullion);
      box(bu1 - 0.10, bu1, yf + 1.08, yf + 1.15, bv0, bv1, C.mullion);
      // 4 horizontal sage aluminum sun-louver blades below each slab edge (DSC_6653)
      for (const dy of [-0.30, -0.52, -0.74, -0.96]) {
        box(bu0 + 0.06, bu1 + 0.04, yf + dy, yf + dy + 0.07, bv0 - 0.04, bv0 + 0.06, C.sage);
        box(bu1 - 0.06, bu1 + 0.04, yf + dy, yf + dy + 0.07, bv0, bv1 - 0.04, C.sage);
      }
      // Subtle balcony ceiling downlight
      box(27.5, 28.2, yf - 0.15, yf - 0.12, -23.6, -22.9, C.lightPanel, 0.85);
    }
    // Roof overhang & 4 top louver blades over 4th-floor NE balcony (DSC_6653)
    box(bu0, bu1 + 0.04, H - 0.24, H + 0.08, bv0 - 0.04, bv1, C.sage);
    for (const dy of [-0.34, -0.56, -0.78, -1.00]) {
      box(bu0 + 0.06, bu1 + 0.04, H + dy, H + dy + 0.07, bv0 - 0.04, bv0 + 0.06, C.sage);
      box(bu1 - 0.06, bu1 + 0.04, H + dy, H + dy + 0.07, bv0, bv1 - 0.04, C.sage);
    }
    // Slim vertical balcony corner & mid-span posts
    for (const [pu, pv] of [[bu1 - 0.06, bv0 + 0.06], [bu1 - 0.06, (bv0 + bv1) / 2], [(bu0 + bu1) / 2, bv0 + 0.06]]) {
      box(pu - 0.06, pu + 0.06, FLOOR_Y, H - 0.15, pv - 0.06, pv + 0.06, C.mullion);
    }
    // Concrete planter & lush multi-tiered bamboo screen flanking the NE corner (DSC_6653)
    box(23.35, 25.8, -0.45, 0.58, -31.7, -26.75, C.curb);
    box(23.50, 25.65, 0.54, 0.62, -31.55, -26.9, C.mulch);
    for (let k = 0; k < 10; k++) {
      const u = 23.75 + (k % 3) * 0.82, v = -31.25 + k * 0.46;
      const bh = 5.4 + hash(k, 81) * 4.4;
      cyl(u, 0.55, 0.55 + bh, v, 0.06, C.bamboo, 5, 0.03);
      push(new THREE.IcosahedronGeometry(0.95, 0).scale(1.0, 1.45, 1.0).translate(u, 0.55 + bh * 0.62, v), k % 2 ? C.bamboo : C.shrub);
      push(new THREE.IcosahedronGeometry(0.78, 0).scale(1.0, 1.25, 1.0).translate(u + 0.15, 0.55 + bh * 0.88, v), C.bamboo);
    }
    // Low dark shrubs & concrete trash pedestal beside NE lobby entrance (DSC_6653)
    for (let k = 0; k < 3; k++) {
      push(new THREE.IcosahedronGeometry(0.65, 0).scale(1.2, 0.72, 1.0).translate(24.4 + k * 0.55, 0.92, -26.4), C.hedge);
    }
    box(27.0, 27.7, FLOOR_Y, FLOOR_Y + 0.88, -26.3, -25.6, C.curb);
  }

  // ---- 6. Walkable North Breezeway Tunnel (u in [-1.2, +6.2], v in [-33.26, -15.47]) -------------------------------
  const tunnelCols = [];
  {
    const vN = vNorthOut;                 // -33.26 (outer north mouth on Paseo de San Carlos)
    const vS = (NI0[1] + NI1[1]) / 2;     // -15.51 (inner courtyard mouth)
    // Continuous concrete floor slab & recessed soffit ceiling
    box(NT_U0 - 0.05, NT_U1 + 0.05, -0.55, FLOOR_Y, vN - 0.05, vS + 0.15, C.plaza);
    box(NT_U0 - 0.02, NT_U1 + 0.02, TUNNEL_H - 0.04, TUNNEL_H - 0.01, vN + 0.02, vS - 0.02, C.soffit);
    // Warm recessed night downlight panels along ceiling centerline
    for (const v of [-31.0, -26.4, -21.8, -17.4]) {
      box(1.85, 3.15, TUNNEL_H - 0.07, TUNNEL_H - 0.03, v - 0.45, v + 0.45, C.lightPanel, 0.95);
    }
    // Signature VIVID BURNT-ORANGE wall on the east side of the north breezeway (sjsu_lurie_sweeney_hall.jpg!)
    box(NT_U1 - 0.08, NT_U1, FLOOR_Y, TUNNEL_H - 0.04, vN + 1.0, vN + 11.4, C.orange);
    // East wall courtyard-side recessed glazed lobby window
    box(NT_U1 - 0.09, NT_U1, FLOOR_Y + 0.95, 3.45, -21.2, -16.6, C.glassDark, 0.78);
    box(NT_U1 - 0.11, NT_U1 - 0.01, FLOOR_Y + 0.90, FLOOR_Y + 1.02, -21.3, -16.5, C.mullion);
    box(NT_U1 - 0.11, NT_U1 - 0.01, 3.40, 3.52, -21.3, -16.5, C.mullion);

    // West wall: recessed Lurie College double glass lobby entrance doors + display window
    box(NT_U0, NT_U0 + 0.06, FLOOR_Y, TUNNEL_H - 0.04, vN + 2.6, vS - 0.2, C.wallShade);
    box(NT_U0, NT_U0 + 0.10, FLOOR_Y, 3.45, -30.2, -26.2, C.glassDark, 0.85);
    for (const v of [-30.2, -29.2, -28.2, -27.2, -26.2]) box(NT_U0 + 0.02, NT_U0 + 0.13, FLOOR_Y, 3.48, v - 0.04, v + 0.04, C.mullion);
    box(NT_U0 + 0.02, NT_U0 + 0.13, 2.38, 2.48, -30.2, -26.2, C.mullion);
    box(NT_U0 + 0.01, NT_U0 + 0.12, 3.46, 3.68, -30.35, -26.05, C.sageDark);
    // Second glazed interior classroom/advising window toward the courtyard
    box(NT_U0, NT_U0 + 0.10, FLOOR_Y + 0.95, 3.40, -23.0, -17.2, C.glassDark, 0.72);
    for (const v of [-23.0, -21.0, -19.0, -17.2]) box(NT_U0 + 0.02, NT_U0 + 0.12, FLOOR_Y + 0.95, 3.42, v - 0.04, v + 0.04, C.mullion);

    // Round sage-green columns flanking both tunnel walls (leaving 6.08 m clear width down the center!)
    const colU0 = NT_U0 + 0.36, colU1 = NT_U1 - 0.36;
    for (const v of [vN + 0.52, -27.2, -21.4, vS - 0.55]) {
      for (const u of [colU0, colU1]) {
        cyl(u, FLOOR_Y - 0.05, TUNNEL_H - 0.02, v, 0.27, C.sage, 10);
        cyl(u, FLOOR_Y - 0.02, FLOOR_Y + 0.12, v, 0.30, C.sageDark, 10);
        tunnelCols.push([u, v]);
      }
    }

    // 3 wide concrete entry steps stepping smoothly down to Paseo de San Carlos (v = -33.26..-34.46)
    const nSteps = 3, stepRun = 0.40, stepBot = -0.22;
    for (let k = 0; k < nSteps; k++) {
      const topY = FLOOR_Y - (k + 1) * (FLOOR_Y - stepBot) / (nSteps + 1);
      box(NT_U0 - 0.1, NT_U1 + 0.1, -0.55, topY, vN - (k + 1) * stepRun, vN - k * stepRun + 0.04, C.step);
    }
    // Side black steel handrails framing the steps (center stays wide open)
    for (const u of [NT_U0 + 0.08, NT_U1 - 0.08]) {
      box(u - 0.03, u + 0.03, -0.15, 0.95, vN - 1.15, vN - 1.09, C.railDark);
      box(u - 0.03, u + 0.03, FLOOR_Y, FLOOR_Y + 0.95, vN - 0.12, vN - 0.06, C.railDark);
      const railG = new THREE.BoxGeometry(0.05, 0.05, 1.18);
      railG.rotateX(-0.32).translate(u, 0.98, vN - 0.62);
      push(railG, C.railDark);
    }
  }

  // ---- 7. Walkable West Breezeway Tunnel (u in [-29.57, -20.03], v in [-3.2, +3.6]) --------------------------------
  {
    const uW = (WO0[0] + WO1[0]) / 2;   // -29.52 (outer west mouth facing MacQuarrie Hall)
    const uE = (WI0[0] + WI1[0]) / 2;   // -20.06 (inner courtyard mouth)
    // Continuous concrete floor slab + gentle west entry apron (u = -30.5..-29.52)
    box(uW - 0.06, uE + 0.15, -0.55, FLOOR_Y, WT_V0 - 0.05, WT_V1 + 0.05, C.plaza);
    box(uW - 0.95, uW + 0.04, -0.45, FLOOR_Y - 0.10, WT_V0 - 0.25, WT_V1 + 0.25, C.step);
    // Recessed soffit ceiling + 2 warm night ceiling light panels
    box(uW + 0.02, uE - 0.02, TUNNEL_H - 0.04, TUNNEL_H - 0.01, WT_V0 - 0.02, WT_V1 + 0.02, C.soffit);
    for (const u of [-27.2, -22.6]) {
      box(u - 0.55, u + 0.55, TUNNEL_H - 0.07, TUNNEL_H - 0.03, -0.35, 0.75, C.lightPanel, 0.95);
    }
    // North tunnel wall (v = WT_V0): warm burnt-orange accent bay + recessed glass doors
    box(uW + 0.15, uE - 0.15, FLOOR_Y, TUNNEL_H - 0.04, WT_V0, WT_V0 + 0.06, C.wallShade);
    box(-24.2, -20.6, FLOOR_Y, TUNNEL_H - 0.04, WT_V0 + 0.02, WT_V0 + 0.09, C.orange);
    box(-28.4, -25.0, FLOOR_Y, 3.35, WT_V0 + 0.02, WT_V0 + 0.10, C.glassDark, 0.80);
    for (const u of [-28.4, -26.7, -25.0]) box(u - 0.04, u + 0.04, FLOOR_Y, 3.38, WT_V0 + 0.04, WT_V0 + 0.13, C.mullion);
    box(-28.4, -25.0, 2.38, 2.48, WT_V0 + 0.04, WT_V0 + 0.13, C.mullion);
    // South tunnel wall (v = WT_V1): cream plaster + recessed double glass lobby doors
    box(uW + 0.15, uE - 0.15, FLOOR_Y, TUNNEL_H - 0.04, WT_V1 - 0.06, WT_V1, C.wallShade);
    box(-27.0, -23.0, FLOOR_Y, 3.35, WT_V1 - 0.10, WT_V1 - 0.02, C.glassDark, 0.80);
    for (const u of [-27.0, -25.0, -23.0]) box(u - 0.04, u + 0.04, FLOOR_Y, 3.38, WT_V1 - 0.13, WT_V1 - 0.04, C.mullion);
    box(-27.0, -23.0, 2.38, 2.48, WT_V1 - 0.13, WT_V1 - 0.04, C.mullion);
    box(-27.15, -22.85, 3.36, 3.58, WT_V1 - 0.12, WT_V1 - 0.02, C.sageDark);

    // Flanking round sage-green columns at both tunnel mouths (leaving 5.56 m completely clear down the center!)
    for (const u of [uW + 0.52, uE - 0.52]) {
      for (const v of [WT_V0 + 0.35, WT_V1 - 0.35]) {
        cyl(u, FLOOR_Y - 0.05, TUNNEL_H - 0.02, v, 0.26, C.sage, 10);
        cyl(u, FLOOR_Y - 0.02, FLOOR_Y + 0.12, v, 0.29, C.sageDark, 10);
        tunnelCols.push([u, v]);
      }
    }
  }

  // ---- 8. Interior Courtyard Facades: Stacked Open Balconies & Ribbon Windows (IMG_0636) ---------------------------
  // Helper: 3-storey cantilevered open corridor balconies along a long courtyard wall (North I[6]->I[7], South I[0]->I[1]).
  const addCourtyardBalconies = (a, b, skipU0 = null, skipU1 = null, seed = 100) => {
    const w = makeWall(a, b, true);
    const balD = 1.72; // 1.72 m projecting balcony depth
    // Roof edge sage coping
    w.ebox(-0.05, w.L + 0.05, H - 0.30, H + 0.05, 0.0, balD + 0.08, C.sage);
    for (const dy of [-0.36, -0.62]) w.ebox(0.0, w.L, H + dy, H + dy + 0.07, balD - 0.04, balD + 0.06, C.sage);

    // Stacked open balcony decks on floors 2, 3, 4
    for (let f = 0; f < 3; f++) {
      const yf = FLOORS_Y[f];
      // Floor deck slab + sage front edge
      w.ebox(0.0, w.L, yf - 0.10, yf + 0.14, 0.0, balD, C.slab);
      w.ebox(0.0, w.L, yf - 0.12, yf + 0.15, balD - 0.06, balD + 0.06, C.sage);
      // Frosted pale-sage guardrail panels + top handrail
      w.ebox(0.05, w.L - 0.05, yf + 0.16, yf + 1.04, balD - 0.08, balD - 0.01, C.railPanel);
      w.ebox(0.0, w.L, yf + 1.08, yf + 1.15, balD - 0.09, balD + 0.01, C.mullion);
      // Signature horizontal sage aluminum sun-louver blades below each slab edge (IMG_0636!)
      for (const dy of [-0.34, -0.58]) {
        w.ebox(0.0, w.L, yf + dy, yf + dy + 0.07, balD - 0.05, balD + 0.05, C.sage);
      }
      // Recessed classroom doors & corridor clerestory windows on the back wall
      const nBays = Math.max(4, Math.round(w.L / 4.4));
      const bw = w.L / nBays;
      for (let k = 0; k < nBays; k++) {
        const bx = k * bw;
        const r = hash(seed, f, k);
        const lit = r < 0.55 ? 0.65 + r * 0.3 : 0.15;
        w.ebox(bx + 0.55, bx + 1.55, yf + 0.14, yf + 2.35, 0.01, 0.06, C.glassDark, lit * 0.7);
        w.ebox(bx + 1.85, bx + bw - 0.45, yf + 1.25, yf + 2.55, 0.01, 0.06, C.glass, lit);
        // Subtle recessed corridor ceiling light every 2nd bay
        if (k % 2 === 0) w.ebox(bx + bw * 0.4, bx + bw * 0.6, yf - 0.13, yf - 0.10, balD * 0.4, balD * 0.65, C.lightPanel, 0.85);
      }
    }
    // Slim vertical balcony posts from floor 2 up to roof overhang
    const nPosts = Math.max(4, Math.round(w.L / 4.2));
    for (let k = 0; k <= nPosts; k++) {
      const x = k * (w.L / nPosts);
      w.ebox(x - 0.045, x + 0.045, FLOORS_Y[0], H - 0.15, balD - 0.06, balD + 0.02, C.mullion);
    }

    // Ground floor under the cantilevered 2nd-floor balcony: classroom doors, windows, bulletin boards
    const nGrd = Math.max(5, Math.round(w.L / 4.6));
    const gw = w.L / nGrd;
    for (let k = 0; k < nGrd; k++) {
      const cx0 = k * gw + 0.4, cx1 = (k + 1) * gw - 0.4;
      // Check if this bay overlaps the North tunnel mouth (u in [skipU0, skipU1])
      if (skipU0 !== null) {
        const uA = a[0] + w.du * cx0, uB = a[0] + w.du * cx1;
        if (Math.max(uA, uB) > skipU0 - 0.35 && Math.min(uA, uB) < skipU1 + 0.35) continue;
      }
      const r = hash(seed + 50, k);
      w.ebox(cx0, cx0 + 1.15, FLOOR_Y, 2.55, 0.01, 0.07, C.glassDark, r < 0.6 ? 0.65 : 0.15);
      w.ebox(cx0 + 1.45, cx1, FLOOR_Y + 0.95, 2.75, 0.01, 0.06, C.glass, r < 0.6 ? 0.72 : 0.15);
      if (k % 2 === 1) w.ebox(cx0 + 1.6, cx0 + 2.8, FLOOR_Y + 1.05, FLOOR_Y + 2.05, 0.05, 0.09, C.board);
    }
  };

  // South courtyard wall (I[0] -> I[1], 40 m) & North courtyard wall (I[6] -> I[7], 38 m, skipping North tunnel)
  addCourtyardBalconies(I[0], I[1], null, null, 810);
  addCourtyardBalconies(I[6], I[7], NT_U0, NT_U1, 820);

  // West courtyard wall (I[7] -> I[0], 21.9 m): ribbon windows + sage eyebrow ledges (right side of IMG_0636!), skipping West tunnel
  {
    const w = makeWall(I[7], I[0], true);
    w.ebox(-0.05, w.L + 0.05, H - 0.28, H + 0.05, 0.0, 0.18, C.sage);
    for (let f = 0; f < 3; f++) ribbonBand(w, 1.9, w.L - 1.9, FLOORS_Y[f] + 1.05, FLOORS_Y[f] + 2.55, 830 + f, true);
    // Ground floor storefront glass north & south of West tunnel mouth (v in [-3.2, +3.6])
    const xWT0 = WT_V0 - I[7][1]; // ~12.27 m from I[7]
    const xWT1 = WT_V1 - I[7][1]; // ~19.07 m from I[7]
    ribbonBand(w, 2.0, xWT0 - 0.7, FLOOR_Y + 0.45, 3.45, 835, true);
    w.ebox(xWT0 - 0.15, xWT1 + 0.15, TUNNEL_H - 0.16, TUNNEL_H + 0.16, 0.0, 0.20, C.sage);
    if (w.L - xWT1 > 2.2) ribbonBand(w, xWT1 + 0.5, w.L - 1.9, FLOOR_Y + 0.45, 3.45, 836, true);
  }

  // East courtyard wall (I[3] -> I[4], 24.4 m): ribbon windows + sage eyebrow ledges + ground-floor lounge glass & round sage column
  {
    const w = makeWall(I[3], I[4], true);
    w.ebox(-0.05, w.L + 0.05, H - 0.28, H + 0.05, 0.0, 0.18, C.sage);
    for (let f = 0; f < 3; f++) ribbonBand(w, 1.2, w.L - 1.2, FLOORS_Y[f] + 1.05, FLOORS_Y[f] + 2.55, 840 + f, true);
    ribbonBand(w, 1.5, w.L - 1.5, FLOOR_Y + 0.35, 3.45, 845, true);
    // Accent round sage column right at the east courtyard lounge bay (IMG_0636)
    cyl(22.25, FLOOR_Y, TUNNEL_H - 0.05, -4.5, 0.26, C.sage, 10);
  }

  // East courtyard corner stair/alcove railings (I[1..3] and I[4..6], matching corner notch in IMG_0636)
  for (const [uA, uB, vRail] of [[19.95, 22.88, 6.45], [17.88, 22.88, -15.58]]) {
    for (const yf of FLOORS_Y) {
      box(uA, uB, yf - 0.08, yf + 0.12, vRail - 0.12, vRail + 0.12, C.slab);
      box(uA + 0.08, uB - 0.08, yf + 0.35, yf + 0.42, vRail - 0.04, vRail + 0.04, C.mullion);
      box(uA + 0.08, uB - 0.08, yf + 0.72, yf + 0.79, vRail - 0.04, vRail + 0.04, C.mullion);
      box(uA + 0.08, uB - 0.08, yf + 1.05, yf + 1.12, vRail - 0.04, vRail + 0.04, C.mullion);
    }
  }

  // ---- 9. Open Central Courtyard Plaza, Trees, Planters, Benches & Picnic Tables (IMG_0636) ------------------------
  const courtyardObstacles = [];
  {
    // Continuous paved concrete courtyard plaza (expanded 0.25 m into walls so zero edge cracks)
    flat(offsetRing(I, -0.25), FLOOR_Y, C.plaza);
    box(-20.2, 23.0, -0.55, FLOOR_Y - 0.01, -15.6, 6.6, C.plaza); // solid backing so courtyard never shows terrain seams

    // Subtle darker concrete joint grid lines & walkway strips connecting North tunnel (u=2.5) and West tunnel (v=0.2)
    for (const u of [-14.0, -8.0, -2.0, 2.5, 6.2, 12.0, 17.5]) {
      box(u - 0.06, u + 0.06, FLOOR_Y, FLOOR_Y + 0.015, -15.4, 6.3, C.paverLine);
    }
    for (const v of [-12.0, -7.5, -3.2, 0.2, 3.6]) {
      box(-20.0, 22.6, FLOOR_Y, FLOOR_Y + 0.015, v - 0.06, v + 0.06, C.paverLine);
    }

    // Stylized multi-trunk deciduous courtyard tree helper (low poly, crisp silhouettes)
    const courtyardTree = (u, v, height, radius, crownCol, seed) => {
      const yBase = FLOOR_Y + 0.35;
      // Split multi-trunk base (like the signature tree in IMG_0636!)
      for (let b = 0; b < 3; b++) {
        const ang = seed + b * 2.1, tilt = 0.16 + (b % 2) * 0.08;
        const th = height * (0.48 + (b === 0 ? 0.12 : 0));
        const tg = new THREE.CylinderGeometry(0.11, 0.19, th, 6, 1, true);
        tg.rotateZ(Math.cos(ang) * tilt).rotateX(Math.sin(ang) * tilt);
        tg.translate(u + Math.cos(ang) * 0.28, yBase + th * 0.46, v + Math.sin(ang) * 0.28);
        push(tg, C.trunk);
      }
      // 4 layered faceted crown lobes (crisp stylized low-poly silhouette)
      const lobes = [
        [0, height * 0.78, 0, radius, 0.78],
        [radius * 0.55, height * 0.66, radius * 0.25, radius * 0.76, 0.72],
        [-radius * 0.50, height * 0.68, -radius * 0.32, radius * 0.78, 0.74],
        [radius * 0.12, height * 0.90, -radius * 0.22, radius * 0.68, 0.68],
      ];
      for (const [du, dy, dv, r, sy] of lobes) {
        push(new THREE.IcosahedronGeometry(r, 0).scale(1.0, sy, 1.0).translate(u + du, yBase + dy, v + dv), crownCol);
      }
    };

    const bench = (u, v, alongU = true) => {
      const w = alongU ? 1.9 : 0.58, d = alongU ? 0.58 : 1.9;
      box(u - w / 2, u + w / 2, FLOOR_Y + 0.40, FLOOR_Y + 0.48, v - d / 2, v + d / 2, C.wood);
      if (alongU) {
        box(u - w / 2, u + w / 2, FLOOR_Y + 0.48, FLOOR_Y + 0.86, v - d / 2, v - d / 2 + 0.07, C.wood);
        for (const du of [-w * 0.38, w * 0.38]) box(u + du - 0.05, u + du + 0.05, FLOOR_Y, FLOOR_Y + 0.42, v - d * 0.42, v + d * 0.42, C.railDark);
      } else {
        box(u - w / 2, u - w / 2 + 0.07, FLOOR_Y + 0.48, FLOOR_Y + 0.86, v - d / 2, v + d / 2, C.wood);
        for (const dv of [-d * 0.38, d * 0.38]) box(u - w * 0.42, u + w * 0.42, FLOOR_Y, FLOOR_Y + 0.42, v + dv - 0.05, v + dv + 0.05, C.railDark);
      }
    };

    const picnicTable = (u, v) => {
      // Tabletop + two attached benches + dark steel leg frames (IMG_0636)
      box(u - 0.95, u + 0.95, FLOOR_Y + 0.72, FLOOR_Y + 0.79, v - 0.42, v + 0.42, C.wood);
      for (const sv of [-0.74, 0.74]) box(u - 0.95, u + 0.95, FLOOR_Y + 0.42, FLOOR_Y + 0.48, v + sv - 0.15, v + sv + 0.15, C.wood);
      for (const su of [-0.62, 0.62]) {
        box(u + su - 0.04, u + su + 0.04, FLOOR_Y, FLOOR_Y + 0.72, v - 0.34, v - 0.26, C.railDark);
        box(u + su - 0.04, u + su + 0.04, FLOOR_Y, FLOOR_Y + 0.72, v + 0.26, v + 0.34, C.railDark);
        box(u + su - 0.04, u + su + 0.04, FLOOR_Y + 0.18, FLOOR_Y + 0.24, v - 0.80, v + 0.80, C.railDark);
      }
    };

    // Planter Island A (NW courtyard pocket — well clear of both North and West tunnel walking corridors!)
    const pA = [-16.8, -11.4, -12.0, -8.8];
    box(pA[0], pA[1], FLOOR_Y, FLOOR_Y + 0.36, pA[2], pA[3], C.curb);
    box(pA[0] + 0.18, pA[1] - 0.18, FLOOR_Y + 0.32, FLOOR_Y + 0.40, pA[2] + 0.18, pA[3] - 0.18, C.mulch);
    courtyardTree(-14.1, -10.4, 7.8, 2.35, C.canopyWarm, 0.6);
    for (const [su, sv, sr] of [[-15.8, -10.9, 0.75], [-15.0, -9.5, 0.68], [-12.6, -11.0, 0.72], [-12.3, -9.5, 0.65]]) {
      push(new THREE.IcosahedronGeometry(sr, 0).scale(1.1, 0.75, 1.0).translate(su, FLOOR_Y + 0.68, sv), C.hedge);
    }
    bench(-14.1, -8.35, true);
    courtyardObstacles.push(rectRing(pA[0], pA[1], pA[2], pA[3]));

    // Planter Island B (SE courtyard garden island — lush tall trees ~12-13 m per IMG_0636 & 2020 LiDAR, keeping lanes open!)
    const pB = [7.4, 15.8, -8.2, 0.8];
    box(pB[0], pB[1], FLOOR_Y, FLOOR_Y + 0.38, pB[2], pB[3], C.curb);
    box(pB[0] + 0.20, pB[1] - 0.20, FLOOR_Y + 0.34, FLOOR_Y + 0.42, pB[2] + 0.20, pB[3] - 0.20, C.lawn);
    box(pB[0] + 1.2, pB[1] - 1.2, FLOOR_Y + 0.37, FLOOR_Y + 0.44, pB[2] + 1.2, pB[3] - 1.2, C.mulch);
    courtyardTree(10.2, -5.4, 12.6, 3.35, C.canopyWarm, 1.4); // signature tall yellow-green tree (IMG_0636 & LiDAR 12-16 m)
    courtyardTree(13.6, -1.8, 11.4, 3.05, C.canopyDeep, 3.1); // tall rich-green shade tree (LiDAR 12-15 m)
    for (const [su, sv, sr, c] of [
      [8.6, -6.6, 0.78, C.hedge], [8.5, -3.5, 0.85, C.shrub], [9.4, -0.8, 0.76, C.hedge],
      [12.5, -6.4, 0.82, C.shrub], [14.5, -4.6, 0.78, C.hedge], [11.8, -0.5, 0.74, C.shrub],
    ]) {
      push(new THREE.IcosahedronGeometry(sr, 0).scale(1.15, 0.78, 1.05).translate(su, FLOOR_Y + 0.72, sv), c);
    }
    bench(6.95, -5.2, false);
    bench(6.95, -1.6, false);
    bench(11.6, -8.65, true);
    courtyardObstacles.push(rectRing(pB[0], pB[1], pB[2], pB[3]));

    // 1-storey NW Courtyard Terracotta-Red Pavilion (sweeney-hall.jpg & 2020 LiDAR 4.33 m; sits cleanly between
    // Planter A u=-11.4 and North tunnel u=-1.2 so all tunnels, walkways & SEATS remain 100% unobstructed).
    {
      const pvH = 4.35;
      // Main terracotta-red volume (u in [-7.6, -1.6], v in [-15.4, -7.9]) + concrete base plinth
      box(-7.6, -1.6, FLOOR_Y, pvH - 0.16, -15.4, -7.9, C.pavilion);
      box(-7.63, -1.57, FLOOR_Y, FLOOR_Y + 0.20, -15.4, -7.87, C.curb);
      // Recessed pale-cream NW entry wing (u in [-10.0, -7.6], v in [-15.4, -11.4])
      box(-10.0, -7.6, FLOOR_Y, pvH - 0.16, -15.4, -11.4, C.wall);
      // Continuous flat grey roof + crisp pale parapet coping across the L-shaped pavilion
      const pavRing = [[-10.0, -15.4], [-1.6, -15.4], [-1.6, -7.9], [-7.6, -7.9], [-7.6, -11.4], [-10.0, -11.4]];
      prism(pavRing, pvH - 0.16, pvH, C.slab);
      box(-7.35, -1.85, pvH - 0.02, pvH + 0.02, -15.15, -8.15, C.roof);
      box(-9.75, -7.30, pvH - 0.02, pvH + 0.02, -15.15, -11.65, C.roof);
      // Recessed double glass doorway facing south into the SW corner notch (sweeney-hall.jpg)
      box(-9.55, -8.05, FLOOR_Y, 2.55, -11.44, -11.34, C.glassDark, 0.55);
      for (const du of [-9.55, -8.80, -8.05]) box(du - 0.04, du + 0.04, FLOOR_Y, 2.58, -11.42, -11.30, C.mullion);
      // Pale framed side door on west face of the terracotta volume (seen in sweeney-hall.jpg)
      box(-7.64, -7.56, FLOOR_Y, 2.35, -10.55, -9.45, C.wall);
      box(-7.66, -7.58, FLOOR_Y + 0.04, 2.25, -10.42, -9.58, C.glassDark, 0.45);
      courtyardObstacles.push(pavRing);
    }

    // Patio umbrella table tucked north of Planter B (sweeney-hall.jpg, well clear of North tunnel u in [-1.2, 6.2])
    {
      const uu = 8.4, uv = -10.6;
      cyl(uu, FLOOR_Y, FLOOR_Y + 2.35, uv, 0.04, C.railDark, 6);
      cyl(uu, FLOOR_Y + 0.72, FLOOR_Y + 0.78, uv, 0.62, C.slab, 8);
      push(new THREE.ConeGeometry(1.18, 0.45, 8).translate(uu, FLOOR_Y + 2.35, uv), C.binBlue);
    }

    // East wall accent planter tucked cleanly against East courtyard facade (u in [19.8, 22.4])
    const pE = [19.8, 22.4, -3.2, 2.0];
    box(pE[0], pE[1], FLOOR_Y, FLOOR_Y + 0.36, pE[2], pE[3], C.curb);
    box(pE[0] + 0.16, pE[1] - 0.16, FLOOR_Y + 0.33, FLOOR_Y + 0.40, pE[2] + 0.16, pE[3] - 0.16, C.mulch);
    courtyardTree(21.0, -0.6, 6.2, 1.9, C.canopyDeep, 4.7);
    for (const sv of [-2.2, 1.0]) {
      push(new THREE.IcosahedronGeometry(0.72, 0).scale(1.0, 0.78, 1.1).translate(21.1, FLOOR_Y + 0.68, sv), C.hedge);
    }
    courtyardObstacles.push(rectRing(pE[0], pE[1], pE[2], pE[3]));

    // Picnic tables & blue SJSU recycling bin on the open plaza (matching IMG_0636, well clear of walking centerlines)
    picnicTable(3.2, -1.2);
    picnicTable(3.2, 2.2);
    picnicTable(-11.8, 2.6);
    // Blue SJSU recycling bin near the SE island bench (IMG_0636)
    box(5.85, 6.35, FLOOR_Y, FLOOR_Y + 1.05, -3.75, -3.25, C.binBlue);
    box(5.82, 6.38, FLOOR_Y + 1.05, FLOOR_Y + 1.15, -3.78, -3.22, C.railDark);
  }

  // ---- 10. Walkable Collision, Floor Height & Overhead Ceiling Volume ----------------------------------------------
  // Every ring in `collide` is strictly disjoint so even-odd inside() treats all of them as solid obstacles,
  // while BOTH tunnels (u in [-1.2, +6.2], v in [-3.2, +3.6]) and the entire courtyard plaza remain 100% open.
  const uWestOut = (WO0[0] + WO1[0]) / 2;
  const uWestIn = (WI0[0] + WI1[0]) / 2;
  const vNorthIn = (NI0[1] + NI1[1]) / 2;
  const stepBot = -0.22, stepRun = 0.40;

  walk = {
    collide: [
      nwCollide,
      mainCollide,
      ...tunnelCols.map(([u, v]) => octRing(u, v, 0.32)),
      ...courtyardObstacles,
    ].map(r => r.map(toXZ)),

    floorAt(x, z) {
      const [u, v] = toUV([x, z]);
      // Open interior courtyard plaza
      if (u >= -20.2 && u <= 23.0 && v >= -16.8 && v <= 7.6 && pip(I, u, v)) return y0 + FLOOR_Y;
      // North breezeway tunnel floor + 3 wide Paseo de San Carlos entry steps
      if (u >= NT_U0 - 0.1 && u <= NT_U1 + 0.1 && v >= vNorthOut - 1.25 && v <= vNorthIn + 0.25) {
        if (v >= vNorthOut) return y0 + FLOOR_Y;
        const stepIdx = Math.min(3, Math.floor((vNorthOut - v) / stepRun) + 1);
        return y0 + FLOOR_Y - stepIdx * (FLOOR_Y - stepBot) / 4;
      }
      // West breezeway tunnel floor + gentle west entry apron
      if (v >= WT_V0 - 0.15 && v <= WT_V1 + 0.15 && u >= uWestOut - 1.0 && u <= uWestIn + 0.25) {
        if (u >= uWestOut) return y0 + FLOOR_Y;
        return y0 + FLOOR_Y - 0.10;
      }
      return -Infinity;
    },

    roofed(x, y, z) {
      if (y < y0 + TUNNEL_H - 0.3 || y > y0 + H + 0.7) return false;
      const [u, v] = toUV([x, z]);
      // Upper 3 storeys over North breezeway tunnel
      if (u >= NT_U0 - 0.1 && u <= NT_U1 + 0.1 && v >= vNorthOut - 0.1 && v <= vNorthIn + 0.1) return true;
      // Upper 3 storeys over West breezeway tunnel
      if (v >= WT_V0 - 0.1 && v <= WT_V1 + 0.1 && u >= uWestOut - 0.1 && u <= uWestIn + 0.1) return true;
      // Cantilevered upper storeys over North colonnade
      if (u >= O[7][0] && u <= O[8][0] && v >= vNorthOut - 0.1 && v <= vColWall + 0.1) return true;
      // Cantilevered courtyard balconies along South & North courtyard walls
      if (u >= -20.1 && u <= 20.0 && v >= 4.65 && v <= 6.55) return true;
      if (u >= -20.1 && u <= 18.0 && v >= -15.6 && v <= -13.7) return true;
      return false;
    },
  };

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
