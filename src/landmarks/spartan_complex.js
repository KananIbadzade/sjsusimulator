// landmarks/spartan_complex.js: Spartan Complex (OSM r7974256) — covering BOTH Spartan Complex Central (SPXC)
// and historic Spartan Complex East (SPXE, 1930s Spanish Colonial Revival), including the walkable ground-level
// SPXC pedestrian breezeway tunnel along Paseo de San Carlos (OSM path[4037]).
//
// Built from 13 ground-level reference photos (user-supplied Street View & campus photography):
// 1. SPXC Walkable Tunnel Bridge (SW wing): wide open ground-level breezeway supported by slim round concrete
//    columns, paved deck, soffit beams & recessed lights, bridged overhead by a cream 2nd-storey volume with a
//    5-bay panoramic glass curtain wall facing Paseo de San Carlos and a 4-panel concrete wall + glazed ground
//    vestibule facing north toward Spartan Memorial.
// 2. SPXC Long 2-Storey Modern Paseo Wing: continuous tinted ribbon glazing on both floors, signature emerald /
//    sage-teal fluted metal spandrel band between storeys, deep dark-bronze vertical structural fins on the 2nd
//    floor, crisp off-white overhanging roof fascia, and stepped concrete planters along Paseo de San Carlos.
// 3. SPXC Renovated "SPARTAN COMPLEX" Main Entrance Pavilion: sweeping curved cantilevered silver-white canopy
//    over a slanted 2-storey mullioned glass atrium with a warm golden-ochre interior backing wall, tall cut
//    terracotta-rose sandstone feature pylon with horizontal stone joints & plain white geometric block letters
//    ("SPARTAN COMPLEX"), recessed 4-leaf aluminum entry doors, low front terracotta-sandstone seat wall, full-
//    height 2-storey glass corner stair tower with interior stair & landing, and blue emergency phone pillar.
// 4. SPXC Tall North Main Gym Hall: 13 m cream architectural concrete volume divided into grand bays by crisp
//    taupe vertical structural pilasters, low overhanging flat entry canopy with decorative brown mid-century
//    breeze-block screen walls, high metal intake louver on the west flank, and foundation hedge strip.
// 5. Backside Utility Connector & White Louvered Mechanical Yard: low cream-stucco utility projection with dark
//    service doors, recessed metal intake louvers, recessed service alley, and crisp white horizontally louvered
//    mechanical enclosure fence along the north walkway toward Faculty Offices.
// 6. SPXE Historic Spanish Colonial Revival Wing (preserving open inner courtyard hole ring[1]): low cream-stucco
//    perimeter wings topped with pitched Spanish terracotta barrel-tile roofs, tall central pitched terracotta
//    gym gable hall with circular oculus medallion, iconic north twin-arch gabled entrance portico with oculus,
//    curved brick-edged concrete steps & ADA ramp with steel pipe handrails, projecting NW gable bay with 3 tall
//    dark-brown-framed windows, SE Paseo gable bay next to Student Wellness Center with 4 tall dark-brown-framed
//    windows & side entry door, and low south Paseo wing with dark-trimmed horizontal windows & mixed shrubs.
//
// Walkability contract (userData.collide / floorAt / roofed):
// - Ground-floor collision splits cleanly into strictly disjoint west & east solid polygons leaving the entire
//   12 m wide SPXC breezeway tunnel (u in [-85.2, -73.2], centered on OSM path[4037] at u = -79.5) 100% walkable
//   with >= 4.5 m clear corridor between the two column rows.
// - One merged vertex-coloured mesh sharing solidMaterial(true): 1 draw call.
import { walkKit } from './walk_kit.js';

export default function spartanComplex({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const outerRing = building.rings[0];
  const innerRing = building.rings[1] || null;
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;
  const H_FALLBACK = Math.max(10.5, building.h || 10.7);

  const C = {
    // SPXC modern & mid-century palette
    cream: '#eae4d7',          // SPXC bridge & north gym painted concrete
    creamShade: '#ddd6c7',     // recessed bridge panels & secondary stucco
    taupe: '#c5bcac',          // north gym pilasters, bridge panel frame trim, connector cornice
    gymGrey: '#cfcbc2',        // smooth warm grey-cream east gym box behind entrance pavilion
    emerald: '#3d715c',        // signature continuous Paseo emerald/sage-teal metal spandrel
    emeraldDark: '#2e5948',    // vertical seam ribs on emerald spandrel
    bronzeFin: '#6c5541',      // dark bronze-brown 2nd-floor structural fins along Paseo
    canopySilver: '#e4e7ea',   // sweeping curved cantilevered entrance canopy fascia
    canopyTop: '#b7bcc2',      // top skin of curved canopy
    canopySoffit: '#d8d5ce',   // bright underside of curved canopy
    sandstone: '#b56959',      // tall terracotta-rose cut sandstone feature pylon & entrance wall
    sandstoneJoint: '#934e40', // horizontal stone-panel joint courses
    sandstoneBuff: '#cfa07f',  // lighter buff-sandstone rusticated base course
    seatWall: '#b76c5b',       // low front terracotta-sandstone seat wall
    atriumOchre: '#e2c764',    // warm glowing golden-ochre interior atrium wall
    mullion: '#cfd4d7',        // anodized silver aluminum mullions & door frames
    mullionDark: '#555b60',    // dark bronze/charcoal secondary frames
    glass: '#3c505e',          // tinted curtain-wall glass
    glassLight: '#5c7482',     // brighter upper/daylit glazing
    glassDark: '#27343e',      // deep recessed entry glass & top stair-tower transom
    blinds: '#cfd3cc',         // pale vertical blinds behind bridge & Paseo ribbon windows
    letter: '#f5f2eb',         // SPARTAN COMPLEX plain geometric capitals
    phoneBlue: '#1d4fb0',      // campus emergency phone pillar
    phoneBeacon: '#4b8aff',    // glowing blue emergency beacon

    // Tunnel, utility & roofs
    pave: '#cfc9be',           // paved tunnel deck & plaza apron
    paveJoint: '#bab3a7',      // concrete paving joints
    soffit: '#c9c3b8',         // tunnel ceiling soffit & structural beams
    col: '#b6afa2',            // tunnel round concrete columns
    colBase: '#5c5852',        // dark wainscot base strip inside tunnel
    louverWhite: '#f0eee7',    // white horizontally louvered mechanical enclosure fence
    louverDark: '#565a5d',     // dark metal mechanical intake louvers
    breeze: '#8d745f',         // mid-century decorative brown breeze-block entry screen
    doorDark: '#4a423b',       // utility & service doors
    roofFlat: '#a7a59e',       // flat grey roof membrane
    mech: '#c1beb6',           // rooftop HVAC & mechanical boxes
    lightWarm: '#f6eac8',      // recessed warm tunnel & atrium lights
    binBlue: '#1f5aa3',        // utility alley recycling bin

    // SPXE 1930s Spanish Colonial Revival palette
    stucco: '#e7dfd0',         // warm historic cream stucco
    porticoStucco: '#cfc4b3',  // deeper warm taupe-cream stucco on north twin-arch gable portico
    archTrim: '#f1ece1',       // crisp cream semicircular arch & oculus moldings
    tile: '#b85b3a',           // Spanish terracotta barrel-tile pitched roofs
    tileRib: '#944328',        // darker terracotta barrel-tile texture ribs & ridge caps
    brownTrim: '#654d3e',      // bold dark-brown SPXE window surrounds, cornices & eave fascia
    oliveFrame: '#555d52',     // dark olive-bronze north wing casement frames
    woodDoor: '#5e4636',       // historic recessed twin wood doors
    brick: '#9e4f3b',          // brick riser fronts on north curved steps
    concrete: '#d2cdc2',       // concrete steps, ADA ramp, curbs, planters
    railSilver: '#b9bec2',     // silver steel pipe handrails & bike rack hoops

    // Landscaping
    hedge: '#3d6833',          // dark green foundation hedges
    shrub: '#56823e',          // mid-green shrubs
    russet: '#8c5238',         // reddish-bronze Paseo shrubs
    mulch: '#6a523e',          // planting bed mulch
    benchWood: '#9b6b42',      // campus wood bench slats
  };

  // Local campus-grid frame aligned with the long SPXC Paseo facade O[33] -> O[32] (+u = ENE along Paseo, +v = SSE).
  const refA = outerRing.length === 41 ? outerRing[33] : outerRing[0];
  const refB = outerRing.length === 41 ? outerRing[32] : outerRing[1];
  const T = Math.atan2(refB[1] - refA[1], refB[0] - refA[0]);
  const cT = Math.cos(T), sT = Math.sin(T);
  const toUV = ([x, z]) => { const dx = x - cx, dz = z - cz; return [dx * cT + dz * sT, -dx * sT + dz * cT]; };
  const toXZ = ([u, v]) => [cx + u * cT - v * sT, cz + u * sT + v * cT];

  const parts = [];
  const push = (g, col, glow = 0) => parts.push(paint(g.index ? g.toNonIndexed() : g, col, glow));
  const box = (u0, u1, ya, yb, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(ya, yb), b1 = Math.max(ya, yb);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 1e-3 || b1 - b0 < 1e-3 || c1 - c0 < 1e-3) return;
    push(new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2), col, glow);
  };
  const cyl = (u, ya, yb, v, r, col, segs = 8, rTop = r, glow = 0) => {
    if (yb - ya < 1e-3) return;
    push(new THREE.CylinderGeometry(rTop, r, yb - ya, segs, 1, false).translate(u, (ya + yb) / 2, v), col, glow);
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
  // Extruded triangular prism along u (ridge along u, gables facing u0 and u1) or along v (ridge along v, gables facing v0 and v1).
  const gableAlongU = (u0, u1, v0, v1, yEave, yRidge, colWall, colRoof, overhang = 0.45, ribStep = 2.4) => {
    const vm = (v0 + v1) / 2, hw = (v1 - v0) / 2;
    // Wall gable triangle extruded from u0 to u1 (in Y-Z plane, extruded along +X)
    const wallShape = new THREE.Shape();
    wallShape.moveTo(v0, yEave);
    wallShape.lineTo(v1, yEave);
    wallShape.lineTo(vm, yRidge);
    wallShape.closePath();
    const wg = new THREE.ExtrudeGeometry(wallShape, { depth: u1 - u0, bevelEnabled: false });
    // ExtrudeGeometry builds in XY with depth along +Z -> map (x->v, y->y, z->u)
    const wpos = wg.attributes.position;
    for (let i = 0; i < wpos.count; i++) {
      const lx = wpos.getX(i), ly = wpos.getY(i), lz = wpos.getZ(i);
      wpos.setXYZ(i, u0 + lz, ly, lx);
    }
    // Flip winding if inverted by axis swap (det of [[0,0,1],[0,1,0],[1,0,0]] = -1)
    const wgNI = wg.index ? wg.toNonIndexed() : wg;
    flipWinding(wgNI);
    push(wgNI, colWall);

    // Pitched terracotta roof slabs (north & south slopes) with crisp overhang
    const dy = yRidge - yEave;
    const slopeLen = Math.hypot(hw + overhang, dy * (1 + overhang / hw));
    const slopeAng = Math.atan2(dy, hw);
    const slabT = 0.24;
    const ru0 = u0 - overhang, ru1 = u1 + overhang, rLen = ru1 - ru0;
    const eaveDrop = (dy / hw) * overhang;
    for (const side of [-1, 1]) {
      const g = new THREE.BoxGeometry(rLen, slabT, slopeLen);
      g.rotateX(side * slopeAng);
      const vc = vm + side * (hw + overhang) / 2;
      const yc = (yRidge + (yEave - eaveDrop)) / 2 + slabT * 0.42;
      g.translate((ru0 + ru1) / 2, yc, vc);
      push(g, colRoof);
    }
    // Ridge cap beam
    box(ru0 - 0.04, ru1 + 0.04, yRidge + 0.02, yRidge + 0.28, vm - 0.22, vm + 0.22, C.tileRib);
    // Barrel-tile texture ribs running down both slopes
    if (ribStep > 0) {
      const nRibs = Math.max(2, Math.floor(rLen / ribStep));
      for (let i = 0; i <= nRibs; i++) {
        const ru = ru0 + 0.18 + (i / nRibs) * (rLen - 0.36);
        for (const side of [-1, 1]) {
          const g = new THREE.BoxGeometry(0.11, 0.09, slopeLen - 0.08);
          g.rotateX(side * slopeAng);
          const vc = vm + side * (hw + overhang) / 2;
          const yc = (yRidge + (yEave - eaveDrop)) / 2 + slabT * 0.86;
          g.translate(ru, yc, vc);
          push(g, C.tileRib);
        }
      }
    }
  };

  const gableAlongV = (u0, u1, v0, v1, yEave, yRidge, colWall, colRoof, overhang = 0.42, ribStep = 2.4) => {
    const um = (u0 + u1) / 2, hw = (u1 - u0) / 2;
    const wallShape = new THREE.Shape();
    wallShape.moveTo(u0, yEave);
    wallShape.lineTo(u1, yEave);
    wallShape.lineTo(um, yRidge);
    wallShape.closePath();
    const wg = new THREE.ExtrudeGeometry(wallShape, { depth: v1 - v0, bevelEnabled: false });
    wg.translate(0, 0, v0);
    push(wg, colWall);

    const dy = yRidge - yEave;
    const slopeLen = Math.hypot(hw + overhang, dy * (1 + overhang / hw));
    const slopeAng = Math.atan2(dy, hw);
    const slabT = 0.22;
    const rv0 = v0 - overhang, rv1 = v1 + overhang, rLen = rv1 - rv0;
    const eaveDrop = (dy / hw) * overhang;
    for (const side of [-1, 1]) {
      const g = new THREE.BoxGeometry(slopeLen, slabT, rLen);
      g.rotateZ(-side * slopeAng);
      const uc = um + side * (hw + overhang) / 2;
      const yc = (yRidge + (yEave - eaveDrop)) / 2 + slabT * 0.42;
      g.translate(uc, yc, (rv0 + rv1) / 2);
      push(g, colRoof);
    }
    box(um - 0.20, um + 0.20, yRidge + 0.02, yRidge + 0.26, rv0 - 0.04, rv1 + 0.04, C.tileRib);
    if (ribStep > 0) {
      const nRibs = Math.max(2, Math.floor(rLen / ribStep));
      for (let i = 0; i <= nRibs; i++) {
        const rv = rv0 + 0.16 + (i / nRibs) * (rLen - 0.32);
        for (const side of [-1, 1]) {
          const g = new THREE.BoxGeometry(slopeLen - 0.08, 0.08, 0.11);
          g.rotateZ(-side * slopeAng);
          const uc = um + side * (hw + overhang) / 2;
          const yc = (yRidge + (yEave - eaveDrop)) / 2 + slabT * 0.86;
          g.translate(uc, yc, rv);
          push(g, C.tileRib);
        }
      }
    }
  };

  function flipWinding(g) {
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i += 3) {
      const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
      pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
      pos.setXYZ(i + 2, x1, y1, z1);
    }
  }

  // Circular oculus medallion facing -v (north) or +v (south)
  const oculusOnV = (u, y, v, r, dir = -1) => {
    const gOut = new THREE.CylinderGeometry(r, r, 0.14, 14).rotateX(Math.PI / 2).translate(u, y, v + dir * 0.06);
    push(gOut, C.archTrim);
    const gIn = new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.10, 12).rotateX(Math.PI / 2).translate(u, y, v + dir * 0.10);
    push(gIn, C.louverDark);
    // Cross lattice mullions inside the oculus
    box(u - r * 0.70, u + r * 0.70, y - 0.05, y + 0.05, v + dir * 0.15, v + dir * 0.18, C.archTrim);
    box(u - 0.05, u + 0.05, y - r * 0.70, y + r * 0.70, v + dir * 0.15, v + dir * 0.18, C.archTrim);
  };

  // Simple 3D geometric block capitals along +u on a +v-facing wall (no logos/seals, like science_building.js)
  const LETTERS = {
    A: [[0,0,0,4],[2,0,2,4],[0,4,2,4],[0,2,2,2]],
    C: [[0,0,0,4],[0,4,2,4],[0,0,2,0]],
    E: [[0,0,0,4],[0,4,2,4],[0,2,1.6,2],[0,0,2,0]],
    L: [[0,0,0,4],[0,0,2,0]],
    M: [[0,0,0,4],[2,0,2,4],[0,4,1,2.2],[2,4,1,2.2]],
    N: [[0,0,0,4],[2,0,2,4],[0,4,2,0]],
    O: [[0,0,0,4],[2,0,2,4],[0,4,2,4],[0,0,2,0]],
    P: [[0,0,0,4],[0,4,2,4],[2,2,2,4],[0,2,2,2]],
    R: [[0,0,0,4],[0,4,2,4],[2,2,2,4],[0,2,2,2],[0.8,2,2,0]],
    S: [[0,4,2,4],[0,2,0,4],[0,2,2,2],[2,0,2,2],[0,0,2,0]],
    T: [[0,4,2,4],[1,0,1,4]],
    X: [[0,0,2,4],[0,4,2,0]],
  };
  const textOnV = (str, uCenter, yBase, vFace, h, col, glow = 0.25) => {
    const chW = h * 0.54, gap = h * 0.24, spW = h * 0.45, thick = h * 0.14;
    let totalW = 0;
    for (let i = 0; i < str.length; i++) totalW += (str[i] === ' ' ? spW : chW) + (i < str.length - 1 ? gap : 0);
    let cur = uCenter - totalW / 2;
    for (const ch of str) {
      if (ch === ' ') { cur += spW + gap; continue; }
      const segs = LETTERS[ch];
      if (segs) {
        for (const [x0s, y0s, x1s, y1s] of segs) {
          const ax = cur + (x0s / 2) * chW, ay = yBase + (y0s / 4) * h;
          const bx = cur + (x1s / 2) * chW, by = yBase + (y1s / 4) * h;
          const len = Math.hypot(bx - ax, by - ay);
          if (len < 1e-4) continue;
          const ang = Math.atan2(by - ay, bx - ax);
          const g = new THREE.BoxGeometry(len + thick * 0.7, thick, 0.06);
          g.rotateZ(ang).translate((ax + bx) / 2, (ay + by) / 2, vFace + 0.04);
          push(g, col, glow);
        }
      }
      cur += chW + gap;
    }
  };

  const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const atU = (a, b, u) => lerp2(a, b, (u - a[0]) / (b[0] - a[0]));
  const rectRing = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const octRing = (u, v, r) => Array.from({ length: 8 }, (_, k) => [u + r * Math.cos(k * Math.PI / 4), v + r * Math.sin(k * Math.PI / 4)]);

  const O = outerRing.map(toUV);
  const I = innerRing ? innerRing.map(toUV) : null;
  let walk = null;

  if (O.length !== 41) {
    prism(O, -0.8, H_FALLBACK, C.cream, I);
    return finish();
  }

  // ---- Key Elevations & Tunnel Coordinates (verified against OSM r7974256 & path[4037]) --------------------------
  const Y_SINK = -0.85;       // sink all foundations cleanly below lowest NE terrain (-0.45 m)
  const porch = walkKit();
  const FLOOR_Y = 0.14;       // SPXC tunnel paved floor (cleanly above terrain +0.04..+0.06 m)
  const TUNNEL_H = 4.30;      // clear SPXC breezeway ceiling soffit
  const BRIDGE_H = 10.60;     // SPXC tunnel bridge roof parapet
  const PASEO_H = 9.60;       // SPXC long 2-storey emerald-spandrel Paseo wing
  const GYM_H = 13.00;        // SPXC tall main north gym hall
  const EAST_GYM_H = 12.10;   // SPXC east gym box behind SPARTAN COMPLEX entrance pavilion
  const UTIL_H = 5.80;        // backside utility connector & louvered mechanical wing
  const SPXE_EAVE = 4.45;     // SPXE historic low Spanish Colonial perimeter wings
  const SPXE_GYM_EAVE = 8.40; // SPXE tall central gymnasium hall eave
  const SPXE_GYM_RIDGE = 12.50;

  // SPXC walkable tunnel opening aligned directly on path[4037] (u = -79.52, v from -6.54 to +23.02):
  const TUN_U0 = -85.2;       // west tunnel wall (leaves solid west pier u in [-90.5, -85.2])
  const TUN_U1 = -73.2;       // east tunnel wall (12.0 m wide open breezeway!)
  const TN0 = atU(O[0], O[1], TUN_U0);
  const TN1 = atU(O[0], O[1], TUN_U1);
  const TS1 = atU(O[34], O[35], TUN_U1);
  const TS0 = atU(O[34], O[35], TUN_U0);

  // Strictly disjoint ground-floor collision polygons (footprint minus SPXC tunnel + west red-brick side passage)
  const SIDE_V0 = 4.4, SIDE_V1 = 8.0, SIDE_H = 3.85;
  const westNorthCollide = [[-85.2, SIDE_V0], [-90.48, SIDE_V0], O[39], O[40], O[0], TN0];
  const westSouthCollide = [TS0, O[35], O[36], O[37], [-90.46, SIDE_V1], [-85.2, SIDE_V1]];
  const eastCollide = [TN1, ...O.slice(1, 35), TS1];

  // =================================================================================================================
  // 1. SPXC WALKABLE TUNNEL BRIDGE WING (u in [-90.5, -60.9], v in [-6.54, +23.02]) — Photos #1, #2, #12 + Alley #1/#3/#4
  // =================================================================================================================
  // Ground-floor west red-brick piers framing the walkable side passage into the SPXC tunnel (Photos #1, #3, #4)
  const C_BRICK = '#a7553c';
  prism(westNorthCollide, Y_SINK, TUNNEL_H, C_BRICK);
  prism(westSouthCollide, Y_SINK, TUNNEL_H, C_BRICK);
  // Concrete lintel & recessed side-passage vestibule over v in [4.4, 8.0] (Photo #3)
  box(-90.50, -85.15, SIDE_H, TUNNEL_H, SIDE_V0 - 0.04, SIDE_V1 + 0.04, C.taupe);
  box(-90.48, -85.18, Y_SINK, FLOOR_Y, SIDE_V0 - 0.05, SIDE_V1 + 0.05, C.pave);
  box(-91.15, -90.42, Y_SINK, FLOOR_Y * 0.55, SIDE_V0 + 0.05, SIDE_V1 - 0.05, C.pave); // step into alley
  box(-90.42, -85.20, SIDE_H - 0.08, SIDE_H + 0.02, SIDE_V0, SIDE_V1, C.soffit);
  cyl(-88.2, SIDE_H - 0.32, SIDE_H - 0.10, (SIDE_V0 + SIDE_V1) / 2, 0.24, C.lightWarm, 8, 0.85); // pendant light
  box(-89.6, -86.2, FLOOR_Y, 3.25, SIDE_V0 - 0.02, SIDE_V0 + 0.10, C.breeze); // interior breeze-block side screen
  box(-88.8, -87.4, FLOOR_Y, 2.35, SIDE_V0 + 0.04, SIDE_V0 + 0.14, C.doorDark); // interior side door
  // Decorative mid-century breeze-block screen on NW corner facing Spartan Memorial (Photo #4)
  for (let by = FLOOR_Y; by < 3.6; by += 0.45) {
    box(-87.62, -85.20, by, by + 0.08, -6.58, -6.48, C.breeze);
  }
  for (let bu = -87.5; bu <= -85.3; bu += 0.44) {
    box(bu - 0.04, bu + 0.04, FLOOR_Y, 3.65, -6.58, -6.48, C.breeze);
  }
  // Dark-brown architectural accent band on west tunnel corner facing Paseo (Photo #1)
  box(-87.48, -85.18, Y_SINK, TUNNEL_H, 22.90, 23.08, C.brownTrim);
  // Ground-floor east bridge pier (u = -73.2 .. -60.87, v = -6.54 .. +23.02)
  const eastBridgeGround = [TN1, O[1], O[2], O[3], [-60.87, 21.40], O[33], O[34], TS1];
  prism(eastBridgeGround, Y_SINK, TUNNEL_H, C.cream);

  // Continuous 2nd-storey bridge volume spanning overhead across the entire west arm (y = 4.30 .. 10.60 m)
  const bridgeUpper = [
    O[35], O[36], O[37], O[38], O[39], O[40], O[0], O[1], O[2], O[3], [-60.87, 21.40], O[33], O[34],
  ];
  prism(bridgeUpper, TUNNEL_H, BRIDGE_H, C.cream);
  // Bridge flat roof membrane inset cleanly inside parapet coping
  box(-86.9, -64.3, BRIDGE_H - 0.02, BRIDGE_H + 0.04, -5.95, 22.45, C.roofFlat);
  box(-89.9, -86.8, BRIDGE_H - 0.02, BRIDGE_H + 0.04, -1.2, 9.5, C.roofFlat);
  box(-80.0, -72.0, BRIDGE_H, BRIDGE_H + 1.35, 3.0, 10.5, C.mech); // rooftop mechanical unit

  // South Paseo Bridge Facade (v = +23.02, Photo #1): 5-bay panoramic glass curtain wall
  {
    const vF = 23.04;
    const u0b = -86.6, u1b = -64.6;
    // Recessed dark lower & pale-blind upper glazing across all 5 bays
    box(u0b, u1b, 4.95, 6.75, vF - 0.14, vF + 0.03, C.glassDark, 0.35);
    box(u0b, u1b, 6.75, 8.75, vF - 0.14, vF + 0.03, C.blinds, 0.25);
    // Horizontal aluminum transom & sill/head beams
    box(u0b - 0.15, u1b + 0.15, 4.85, 5.02, vF - 0.04, vF + 0.14, C.mullion);
    box(u0b - 0.15, u1b + 0.15, 6.68, 6.82, vF - 0.04, vF + 0.14, C.mullion);
    box(u0b - 0.15, u1b + 0.15, 8.68, 8.85, vF - 0.04, vF + 0.14, C.mullion);
    // 5 crisp bay vertical mullions (6 uprights)
    for (let i = 0; i <= 5; i++) {
      const um = u0b + (i / 5) * (u1b - u0b);
      box(um - 0.11, um + 0.11, 4.90, 8.82, vF - 0.04, vF + 0.16, C.mullion);
    }
    // Crisp white upper parapet fascia + lower bridge soffit fascia
    box(-87.48, -63.75, 8.85, BRIDGE_H + 0.05, vF - 0.04, vF + 0.12, C.cream);
    box(-87.48, -63.75, TUNNEL_H, 4.88, vF - 0.04, vF + 0.10, C.cream);
    // Ground-floor dark recessed stair/entry niche on right side of tunnel (Photo #1)
    box(-72.8, -65.2, FLOOR_Y, 3.65, 22.90, 23.08, C.creamShade);
    box(-68.6, -66.8, FLOOR_Y, 2.55, 22.96, 23.10, C.doorDark);
  }

  // North Bridge Facade (v = -6.54, Photo #12): 4 recessed architectural concrete panels + ground glazed vestibule
  {
    const vN = -6.54;
    // Taupe-cream frame bands top, bottom & vertical dividers
    box(-87.68, -69.56, TUNNEL_H, 4.88, vN - 0.12, vN + 0.04, C.taupe);
    box(-87.68, -69.56, BRIDGE_H - 0.55, BRIDGE_H + 0.04, vN - 0.12, vN + 0.04, C.taupe);
    for (let i = 0; i <= 4; i++) {
      const um = -87.4 + (i / 4) * (17.5);
      box(um - 0.16, um + 0.16, TUNNEL_H, BRIDGE_H, vN - 0.12, vN + 0.04, C.taupe);
      if (i < 4) {
        const umNext = -87.4 + ((i + 1) / 4) * 17.5;
        box(um + 0.18, umNext - 0.18, 4.92, BRIDGE_H - 0.58, vN - 0.06, vN + 0.02, C.creamShade);
      }
    }
    // Ground-floor glazed vestibule window wall east of the north tunnel mouth (Photo #12)
    box(-73.0, -69.8, FLOOR_Y, 3.85, vN - 0.08, vN + 0.04, C.glassLight, 0.45);
    box(-73.1, -69.7, 3.72, 3.92, vN - 0.14, vN + 0.04, C.mullion);
    box(-73.1, -69.7, 2.55, 2.68, vN - 0.12, vN + 0.04, C.mullion);
    for (const um of [-73.05, -71.95, -70.85, -69.75]) {
      box(um - 0.06, um + 0.06, FLOOR_Y, 3.88, vN - 0.12, vN + 0.04, C.mullion);
    }
  }

  // West Bridge Facade facing Uchida Hall (u = -87.5 .. -90.5): clean upper ribbon windows + stair bump windows
  {
    box(-87.58, -87.42, 5.2, 8.2, 11.2, 21.6, C.glass, 0.30);
    for (const vm of [11.2, 14.6, 18.0, 21.6]) box(-87.64, -87.42, 5.15, 8.25, vm - 0.08, vm + 0.08, C.mullion);
    box(-90.58, -90.44, 5.2, 8.2, -0.8, 9.2, C.glass, 0.30);
    for (const vm of [-0.8, 2.5, 5.8, 9.2]) box(-90.62, -90.44, 5.15, 8.25, vm - 0.08, vm + 0.08, C.mullion);
  }

  // SPXC Walkable Breezeway Tunnel Interior (u in [-85.2, -73.2], v in [-6.54, +23.02]) — Photos #1 & #12
  const tunnelCols = [];
  {
    // Continuous paved concrete tunnel deck + gentle north & south entry aprons
    box(TUN_U0 - 0.25, TUN_U1 + 0.25, Y_SINK, FLOOR_Y, -7.6, 24.2, C.pave);
    for (let vj = -6.0; vj <= 23.0; vj += 3.6) {
      box(TUN_U0 + 0.05, TUN_U1 - 0.05, FLOOR_Y - 0.01, FLOOR_Y + 0.015, vj - 0.05, vj + 0.05, C.paveJoint);
    }
    // Ceiling soffit slab & structural transverse concrete beams
    box(TUN_U0 - 0.05, TUN_U1 + 0.05, TUNNEL_H - 0.14, TUNNEL_H + 0.02, -6.54, 23.02, C.soffit);
    const colVs = [-5.4, 1.4, 8.2, 15.0, 21.8];
    for (const vc of colVs) {
      box(TUN_U0, TUN_U1, TUNNEL_H - 0.42, TUNNEL_H - 0.12, vc - 0.28, vc + 0.28, C.soffit);
      // Slim round concrete columns flanking the open central passage (leaving 9.0 m clear center!)
      for (const uc of [-84.1, -74.5]) {
        cyl(uc, FLOOR_Y, TUNNEL_H - 0.14, vc, 0.25, C.col, 8);
        cyl(uc, FLOOR_Y, FLOOR_Y + 0.18, vc, 0.29, C.colBase, 8);
        tunnelCols.push([uc, vc]);
      }
    }
    // Warm recessed ceiling light panels along tunnel centerline (glow at night)
    for (const vl of [-2.0, 4.8, 11.6, 18.4]) {
      box(-81.2, -77.6, TUNNEL_H - 0.17, TUNNEL_H - 0.12, vl - 0.55, vl + 0.55, C.lightWarm, 0.85);
    }
    // Interior tunnel walls: dark wainscot base (split at the west side passage v in [4.4, 8.0]) & bike-rack rail
    box(TUN_U0 - 0.02, TUN_U0 + 0.08, FLOOR_Y, FLOOR_Y + 1.15, -6.2, SIDE_V0 - 0.05, C.colBase);
    box(TUN_U0 - 0.02, TUN_U0 + 0.08, FLOOR_Y, FLOOR_Y + 1.15, SIDE_V1 + 0.05, 22.6, C.colBase);
    box(TUN_U0 + 0.35, TUN_U0 + 0.44, FLOOR_Y + 0.62, FLOOR_Y + 0.70, -4.5, 3.8, C.railSilver);
    for (let vr = -4.0; vr <= 3.6; vr += 1.5) {
      box(TUN_U0 + 0.35, TUN_U0 + 0.44, FLOOR_Y, FLOOR_Y + 0.68, vr - 0.04, vr + 0.04, C.railSilver);
    }
    // Recessed glazed interior corridor doors along east tunnel wall
    for (const vd of [-1.5, 11.5]) {
      box(TUN_U1 - 0.08, TUN_U1 + 0.04, FLOOR_Y, 3.15, vd - 2.2, vd + 2.2, C.glassDark, 0.35);
      box(TUN_U1 - 0.11, TUN_U1 + 0.04, 3.05, 3.22, vd - 2.3, vd + 2.3, C.mullion);
      box(TUN_U1 - 0.11, TUN_U1 + 0.04, FLOOR_Y, 3.18, vd - 0.05, vd + 0.05, C.mullion);
    }
  }

  // =================================================================================================================
  // 2. SPXC TALL MAIN NORTH GYM HALL & EAST GYM BLOCK (u in [-61.0, +22.35]) — Photos #5, #10, #12, #13
  // =================================================================================================================
  // Main tall SPXC gym core (u = -61.0 .. -11.96, v = -27.82 .. +11.4, height = 13.0 m)
  const northGymPoly = [
    [-60.87, 11.4], O[3], O[4], O[5], O[6], O[7], O[8], O[9], [-11.96, 11.4],
  ];
  prism(northGymPoly, Y_SINK, GYM_H, C.cream);
  box(-60.4, -12.5, GYM_H - 0.02, GYM_H + 0.04, -27.2, 10.8, C.roofFlat);
  // Rooftop mechanical units on main gym
  box(-52.0, -40.0, GYM_H, GYM_H + 1.85, -18.0, -8.5, C.mech);
  box(-28.0, -18.0, GYM_H, GYM_H + 1.60, -14.0, -5.0, C.mech);

  // North Gym Facade (O[4]->O[9], v = -27.78, Photo #13): crisp vertical taupe pilasters + breeze-block entry porch
  {
    const vN = -27.80;
    // Top horizontal taupe cornice band
    box(-61.08, -11.88, GYM_H - 0.65, GYM_H + 0.05, vN - 0.22, vN + 0.08, C.taupe);
    // 7 tall vertical structural pilasters creating grand recessed bays (Photo #13)
    const pilUs = [-60.75, -53.2, -45.5, -37.8, -30.0, -21.0, -12.25];
    for (const pu of pilUs) {
      box(pu - 0.42, pu + 0.42, Y_SINK, GYM_H, vN - 0.30, vN + 0.06, C.taupe);
    }
    // Decorative low mid-century breeze-block entry screen porch on east-center north gym (Photo #13 left!)
    box(-39.6, -24.2, 3.45, 3.82, vN - 2.35, vN + 0.05, C.cream); // overhanging flat porch canopy
    box(-39.65, -24.15, 3.72, 3.88, vN - 2.40, vN - 2.24, C.taupe);
    box(-35.2, -28.6, Y_SINK, 3.45, vN - 0.15, vN + 0.06, C.doorDark); // recessed double entry doors
    // Perforated-look brown breeze-block decorative screen walls flanking the entry
    for (const [su0, su1] of [[-39.2, -35.4], [-28.4, -24.6]]) {
      box(su0, su1, Y_SINK, 3.45, vN - 2.10, vN - 1.82, C.breeze);
      // Grid relief bars on breeze-block face
      for (let by = 0.5; by <= 3.1; by += 0.65) {
        box(su0 - 0.02, su1 + 0.02, by - 0.06, by + 0.06, vN - 2.15, vN - 2.08, C.taupe);
      }
      for (let bu = su0 + 0.5; bu < su1 - 0.2; bu += 0.85) {
        box(bu - 0.06, bu + 0.06, 0.0, 3.45, vN - 2.15, vN - 2.08, C.taupe);
      }
    }
    // Continuous dark-green foundation hedge strip along the tall windowless west bays (Photo #13)
    box(-60.4, -40.2, Y_SINK, 1.25, vN - 1.55, vN - 0.15, C.hedge);
    box(-23.6, -12.6, Y_SINK, 1.15, vN - 1.45, vN - 0.15, C.hedge);
  }

  // West Gym Flank facing North Tunnel Lawn (O[3]->O[4], u = -60.95, v = -27.8 .. -5.2, Photo #12)
  {
    box(-61.12, -60.86, GYM_H - 0.65, GYM_H + 0.05, -27.85, -5.12, C.taupe);
    // High horizontal dark-metal intake louver grille visible just east of the north tunnel mouth (Photo #12)
    box(-61.16, -60.88, 6.20, 8.05, -13.4, -7.8, C.louverDark);
    for (let ly = 6.38; ly <= 7.92; ly += 0.28) {
      box(-61.20, -61.08, ly - 0.04, ly + 0.04, -13.35, -7.85, C.mullion);
    }
  }

  // SPXC East Gym Mass (u = -11.96 .. +22.35, v = -16.55 .. +21.75, smooth warm grey-cream, Photos #3 & #5)
  box(-12.0, 22.35, Y_SINK, EAST_GYM_H, -16.55, 21.78, C.gymGrey);
  box(-11.4, 21.75, EAST_GYM_H - 0.02, EAST_GYM_H + 0.04, -15.9, 21.15, C.roofFlat);
  box(-4.0, 12.0, EAST_GYM_H, EAST_GYM_H + 1.55, -7.0, 4.0, C.mech);
  // Crisp vertical corner pilasters & top coping on east gym flank facing Paseo (Photo #5 right side)
  box(2.70, 22.38, EAST_GYM_H - 0.52, EAST_GYM_H + 0.06, 21.65, 21.92, C.cream);
  for (const pu of [3.2, 12.5, 21.8]) {
    box(pu - 0.42, pu + 0.42, Y_SINK, EAST_GYM_H, 21.68, 21.94, C.cream);
  }
  // Low concrete planter & lush green/russet shrub border along Paseo between stair tower & SPXE (Photos #5 & #7)
  box(4.2, 22.0, Y_SINK, 0.35, 21.85, 23.4, C.mulch);
  for (let su = 5.2; su <= 21.2; su += 2.2) {
    const r = 0.65 + ((Math.abs(Math.sin(su * 1.7)) * 0.35));
    push(new THREE.IcosahedronGeometry(r, 0).scale(1.25, 0.72, 1.0).translate(su, 0.65, 22.65),
      Math.sin(su * 2.9) > 0.25 ? C.russet : C.hedge);
  }

  // Smooth cream transition bay connecting SPXC East Gym to SPXE West end (u = +22.35 .. +29.40, v = -16.55 .. +20.66)
  box(22.30, 29.45, Y_SINK, 7.40, -16.55, 20.66, C.stucco);
  box(22.80, 28.95, 7.38, 7.44, -16.0, 20.1, C.roofFlat);

  // =================================================================================================================
  // 3. SPXC LONG 2-STOREY MODERN PASEO WING (u in [-63.78, -14.89], v in [+11.0, +21.40]) — Photos #2, #4, #5
  // =================================================================================================================
  box(-63.78, -14.88, Y_SINK, PASEO_H, 11.0, 21.40, C.cream);
  box(-63.2, -15.4, PASEO_H - 0.02, PASEO_H + 0.04, 11.4, 20.9, C.roofFlat);
  {
    const u0w = -63.4, u1w = -15.1, vF = 21.40;
    // Ground-floor dark plinth base
    box(u0w - 0.35, u1w + 0.2, Y_SINK, 0.55, vF - 0.04, vF + 0.10, C.colBase);
    // Ground-floor continuous ribbon window with pale interior blinds & subtle night glow
    box(u0w, u1w, 0.55, 3.55, vF - 0.08, vF + 0.05, C.glass, 0.42);
    box(u0w + 0.2, u1w - 0.2, 0.75, 3.35, vF - 0.14, vF + 0.01, C.blinds, 0.20);
    // SIGNATURE CONTINUOUS EMERALD / SAGE-TEAL METAL SPANDREL BAND (y = 3.55 .. 5.25 m) — Photos #2, #4, #5!
    box(u0w - 0.35, u1w + 0.2, 3.55, 5.25, vF - 0.04, vF + 0.16, C.emerald);
    box(u0w - 0.35, u1w + 0.2, 3.52, 3.64, vF - 0.04, vF + 0.20, C.mullion);
    box(u0w - 0.35, u1w + 0.2, 5.18, 5.30, vF - 0.04, vF + 0.20, C.mullion);
    // Fluted vertical panel seam ribs along emerald spandrel
    for (let us = u0w; us <= u1w; us += 2.2) {
      box(us - 0.04, us + 0.04, 3.60, 5.20, vF + 0.14, vF + 0.20, C.emeraldDark);
    }
    // 2nd-floor continuous ribbon glass (y = 5.25 .. 8.35 m)
    box(u0w, u1w, 5.25, 8.35, vF - 0.08, vF + 0.05, C.glassLight, 0.48);
    // Slim silver vertical mullions across both floors (every 2.2 m)
    for (let um = u0w; um <= u1w; um += 2.2) {
      box(um - 0.045, um + 0.045, 0.55, 3.55, vF + 0.02, vF + 0.12, C.mullion);
      box(um - 0.045, um + 0.045, 5.25, 8.35, vF + 0.02, vF + 0.12, C.mullion);
    }
    // Deep dark-bronze structural vertical fins on 2nd floor (spaced every 4.4 m, Photos #2 & #5!)
    for (let uf = u0w + 2.2; uf <= u1w - 1.5; uf += 4.4) {
      box(uf - 0.14, uf + 0.14, 5.25, 8.40, vF + 0.02, vF + 0.34, C.bronzeFin);
    }
    // Crisp overhanging white-silver roof parapet fascia
    box(u0w - 0.40, u1w + 0.25, 8.35, PASEO_H + 0.04, vF - 0.04, vF + 0.28, C.canopySilver);
    // Low stepped concrete planter beds & lush Paseo shrubs along front of wing (Photos #2 & #4)
    box(-62.5, -16.8, Y_SINK, 0.42, vF + 0.25, vF + 1.75, C.concrete);
    box(-62.3, -17.0, 0.38, 0.48, vF + 0.42, vF + 1.58, C.mulch);
    for (let us = -61.2; us <= -18.0; us += 2.6) {
      const colS = Math.sin(us * 1.9) > 0.35 ? C.russet : (Math.cos(us * 1.3) > 0 ? C.shrub : C.hedge);
      push(new THREE.IcosahedronGeometry(0.62, 0).scale(1.35, 0.72, 0.95).translate(us, 0.78, vF + 1.0), colS);
    }
  }

  // =================================================================================================================
  // 4. SPXC RENOVATED "SPARTAN COMPLEX" MAIN ENTRANCE PAVILION (O[27..32]) — Photos #3, #4, #5
  // =================================================================================================================
  {
    // A. Recessed glowing golden-ochre interior atrium core behind slanted glass lobby (u = -14.8 .. -5.6)
    // Top stays strictly below the curved canopy soffit (min soffit ~9.25 m at u = -4.85) so zero geometry pokes through!
    const canopyArchY = t => 11.45 - 1.90 * Math.pow(t, 1.65);
    const canopyAtU = u => canopyArchY(Math.max(0, Math.min(1, (u - (-16.85)) / 12.0)));
    box(-14.7, -5.6, Y_SINK, 9.20, 21.40, 26.25, C.atriumOchre, 0.62);
    // 2nd-floor interior atrium mezzanine slab edge visible through glass (Photo #4)
    box(-14.6, -5.7, 4.30, 4.65, 26.15, 27.30, C.cream);

    // B. Ground-floor terracotta-rose sandstone entrance wall & recessed 4-leaf aluminum double doors (u = -12.6 .. -5.6)
    box(-12.65, -10.85, Y_SINK, 4.35, 26.20, 27.52, C.sandstone);
    box(-6.45, -5.65, Y_SINK, 4.35, 26.20, 27.52, C.sandstone);
    box(-12.65, -5.65, 3.45, 4.35, 26.20, 27.52, C.sandstone); // lintel over entrance doors
    // Horizontal stone joint lines on ground sandstone surround
    for (const jy of [1.15, 2.25, 3.38]) {
      box(-12.68, -10.83, jy - 0.03, jy + 0.03, 27.50, 27.56, C.sandstoneJoint);
      box(-6.47, -5.63, jy - 0.03, jy + 0.03, 27.50, 27.56, C.sandstoneJoint);
    }
    // Recessed 4-leaf clear aluminum-framed entrance doors + warm glowing vestibule interior (Photos #3 & #4)
    box(-10.85, -6.45, 0.0, 3.45, 26.55, 26.72, C.glassLight, 0.68);
    box(-10.88, -6.42, 3.28, 3.48, 26.55, 27.46, C.mullion); // wide aluminum door header
    box(-10.88, -6.42, 2.48, 2.60, 26.64, 26.86, C.mullion); // transom bar
    for (const du of [-10.82, -9.75, -8.65, -7.55, -6.48]) {
      box(du - 0.055, du + 0.055, 0.0, 3.45, 26.64, 26.88, C.mullion);
    }
    // Horizontal silver push bars on the 4 door leaves
    box(-10.75, -6.55, 1.05, 1.13, 26.80, 26.90, C.canopySilver);
    // Ground-floor left glazed lobby bay (u = -14.8 .. -12.65, Photo #4)
    box(-14.75, -12.65, 0.0, 4.35, 27.22, 27.36, C.glassLight, 0.55);
    box(-14.82, -12.62, 2.55, 2.67, 27.26, 27.44, C.mullion);
    for (const du of [-14.78, -13.70, -12.65]) box(du - 0.06, du + 0.06, 0.0, 4.35, 27.26, 27.44, C.mullion);

    // C. Slanted 2-Storey Glass Atrium Curtain Wall (u = -14.8 .. -5.6, hugging underside of curved canopy!) — Photos #3 & #4
    box(-14.85, -5.65, 4.35, 4.52, 27.32, 27.55, C.mullion);
    box(-14.95, -5.65, 6.40, 6.54, 27.34, 27.56, C.mullion);
    box(-15.05, -5.65, 8.35, 8.49, 27.36, 27.58, C.mullion);
    // Curved dark-tinted upper transom band segmented to tuck cleanly underneath the curved canopy soffit (Photo #4)
    for (let i = 0; i < 6; i++) {
      const ua = -15.05 + (i / 6) * 9.35, ub = -15.05 + ((i + 1) / 6) * 9.35;
      const yTop = Math.min(canopyAtU(ua), canopyAtU(ub)) - 0.28;
      box(ua, ub + 0.02, 8.44, yTop, 27.28, 27.44, C.glassDark, 0.25);
      // Enclose upper side of ochre core cleanly under the arched canopy
      box(ua, ub + 0.02, 9.10, yTop, 21.40, 26.25, C.cream);
    }
    // Angled west glazed edge leaning outward from -14.5 at y=0 to -15.3 at canopy soffit (~11.0 m)
    {
      const gLean = new THREE.BoxGeometry(0.16, 10.95, 0.22);
      gLean.rotateZ(0.082).translate(-14.88, 5.45, 27.44);
      push(gLean, C.mullion);
      // West glazed return face connecting slanted edge back to Paseo wing
      box(-14.92, -14.76, 4.35, 10.75, 21.42, 27.40, C.glassLight, 0.45);
      for (const mv of [23.4, 25.4, 27.35]) box(-14.98, -14.74, 4.35, 10.80, mv - 0.06, mv + 0.06, C.mullion);
    }
    for (const mu of [-12.65, -10.35, -8.05, -5.78]) {
      box(mu - 0.065, mu + 0.065, 4.35, canopyAtU(mu) - 0.24, 27.34, 27.56, C.mullion);
    }

    // D. SWEEPING CURVED CANTILEVERED SILVER-WHITE CANOPY (8 arched segments, Photos #3, #4, #5!)
    // Curves dramatically upward from east (u = -4.85, y = 9.55) to a high cantilevered wing-tip on west (u = -16.85, y = 11.45)
    {
      const segs = 8;
      const uStart = -16.85, uEnd = -4.85;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs;
        const ua = uStart + t0 * (uEnd - uStart), ub = uStart + t1 * (uEnd - uStart);
        const ya = canopyArchY(t0), yb = canopyArchY(t1);
        const segLen = Math.hypot(ub - ua, yb - ya) + 0.06;
        const ang = Math.atan2(yb - ya, ub - ua);
        const um = (ua + ub) / 2, ym = (ya + yb) / 2;
        // Main curved canopy slab (deep cantilever from v = 21.6 out to v = 29.05!)
        const slab = new THREE.BoxGeometry(segLen, 0.56, 7.45);
        slab.rotateZ(ang).translate(um, ym, 25.32);
        push(slab, C.canopySoffit);
        // Crisp bright metallic silver-white front fascia lip
        const fascia = new THREE.BoxGeometry(segLen, 0.64, 0.22);
        fascia.rotateZ(ang).translate(um, ym + 0.02, 29.02);
        push(fascia, C.canopySilver);
        // Dark metallic roof cap along top edge
        const cap = new THREE.BoxGeometry(segLen, 0.10, 7.50);
        cap.rotateZ(ang).translate(um, ym + 0.32, 25.32);
        push(cap, C.canopyTop);
        // Warm recessed canopy soffit downlights on alternate segments
        if (i % 2 === 1) {
          box(um - 0.32, um + 0.32, ym - 0.32, ym - 0.26, 27.85, 28.45, C.lightWarm, 0.85);
        }
      }
    }

    // E. TALL TERRACOTTA-ROSE SANDSTONE FEATURE PYLON (u = -5.75 .. -1.85, v = 24.8 .. 27.82, rising to 13.45 m!)
    box(-5.75, -1.85, Y_SINK, 13.45, 24.80, 27.82, C.sandstone);
    // Crisp vertical top coping & stepped silhouette (slightly taller on east edge matching Photo #3!)
    box(-5.80, -1.80, 13.38, 13.56, 24.75, 27.88, C.sandstoneJoint);
    // Rusticated buff-sandstone accent band near base (y = 1.15 .. 1.65 m, Photo #4)
    box(-5.78, -1.82, 1.15, 1.65, 27.78, 27.88, C.sandstoneBuff);
    // Horizontal cut-sandstone panel joint courses up the entire tall pylon
    for (const jy of [2.45, 3.65, 4.95, 6.25, 8.20, 9.65, 11.10, 12.40]) {
      box(-5.78, -1.82, jy - 0.035, jy + 0.035, 27.80, 27.87, C.sandstoneJoint);
    }
    // Warm architectural uplight glow strips at pylon base (Photo #3 dusk!)
    box(-5.2, -4.3, 0.10, 0.45, 27.82, 27.90, C.lightWarm, 0.82);
    box(-3.6, -2.7, 0.10, 0.45, 27.82, 27.90, C.lightWarm, 0.82);
    // "SPARTAN COMPLEX" plain white geometric block capitals centered on the pylon face (Photo #3 & #5!)
    textOnV('SPARTAN COMPLEX', -3.80, 7.02, 27.83, 0.34, C.letter, 0.32);

    // F. 2-STOREY CORNER GLASS STAIR TOWER (O[27..30], u = -2.20 .. +2.78, v = 21.75 .. 26.32, height = 10.65 m)
    {
      // Recessed warm glowing interior stairwell core (sandstone + ochre stair backing)
      box(-1.95, 1.85, Y_SINK, 10.45, 21.75, 25.15, C.sandstone, 0.45);
      // Visible interior steel stair landing (y = 4.9 m), diagonal stair run & horizontal safety handrail (Photo #3!)
      box(-1.6, 2.55, 4.75, 5.05, 24.45, 26.12, C.mullionDark);
      box(-1.6, 2.55, 5.75, 5.83, 25.95, 26.05, C.mullion); // handrail visible through glass
      box(2.48, 2.58, 5.75, 5.83, 22.40, 26.05, C.mullion);
      const stairRun = new THREE.BoxGeometry(3.4, 0.22, 1.15);
      stairRun.rotateZ(0.56).translate(0.55, 3.60, 25.45);
      push(stairRun, C.mullionDark);
      // Warm glowing interior stairwell ceiling light
      box(-0.5, 1.6, 9.20, 9.32, 23.8, 25.4, C.lightWarm, 0.88);
      // Translucent-style outer mullioned glass curtain wall framing South (v = 26.32) & East (u = 2.78) faces
      box(-2.20, 2.82, 8.95, 10.65, 21.75, 26.36, C.glassDark, 0.25); // deep blue-dark glass top transom box (Photo #3)
      box(-2.22, 2.84, 10.52, 10.72, 21.72, 26.40, C.mullion);
      // Horizontal curtain-wall transoms wrapping South + East faces
      for (const ty of [0.18, 2.95, 5.55, 8.95]) {
        box(-2.20, 2.84, ty - 0.06, ty + 0.06, 26.24, 26.40, C.mullion);
        box(2.70, 2.86, ty - 0.06, ty + 0.06, 21.75, 26.40, C.mullion);
      }
      // Vertical corner & bay mullions on South + East faces
      for (const mu of [-1.85, 0.45, 2.78]) {
        box(mu - 0.08, mu + 0.08, 0.0, 10.65, 26.24, 26.42, C.mullion);
      }
      for (const mv of [21.85, 24.05, 26.32]) {
        box(2.70, 2.86, 0.0, 10.65, mv - 0.08, mv + 0.08, C.mullion);
      }
      // Iconic Blue Campus Emergency Phone Pillar at SE corner of stair tower (Photos #3, #4, #5!)
      box(2.85, 3.22, Y_SINK, 2.55, 26.65, 27.02, C.phoneBlue);
      box(2.86, 3.21, 2.55, 2.82, 26.66, 27.01, C.phoneBeacon, 0.95);
    }

    // G. SIGNATURE LOW TERRACOTTA-SANDSTONE SEAT WALL across front plaza (Photos #3, #4, #5)
    box(-16.0, -2.55, Y_SINK, 0.72, 28.55, 29.32, C.seatWall);
    box(-16.45, -16.0, Y_SINK, 0.74, 28.52, 29.35, C.concrete); // west concrete end cap
    box(-2.55, -2.05, Y_SINK, 0.74, 28.52, 29.35, C.concrete);  // east concrete end cap
  }

  // =================================================================================================================
  // 5. BACKSIDE UTILITY CONNECTOR & WHITE LOUVERED MECHANICAL YARD (O[10..15]) — Photos #10 & #11
  // =================================================================================================================
  {
    // Low north connector wing (O[10]->O[11], u = -11.96 .. +15.40, v = -22.84 .. -16.5)
    box(-11.96, 15.40, Y_SINK, UTIL_H, -22.84, -16.45, C.cream);
    box(-11.5, 15.0, UTIL_H - 0.02, UTIL_H + 0.04, -22.4, -16.8, C.roofFlat);
    box(-12.02, 15.45, UTIL_H - 0.36, UTIL_H + 0.05, -22.92, -22.74, C.taupe);
    // Clerestory windows along north connector wall behind mechanical fence (Photo #10 & #11)
    box(-8.0, 13.5, 2.95, 4.45, -22.90, -22.78, C.glass, 0.25);
    for (let um = -8.0; um <= 13.5; um += 2.7) box(um - 0.08, um + 0.08, 2.90, 4.50, -22.94, -22.78, C.taupe);

    // Projecting 1-storey cream-stucco utility block (O[11..14], u = +15.35 .. +24.80, v = -27.67 .. -16.5, Photo #10)
    box(15.35, 24.80, Y_SINK, UTIL_H, -27.67, -16.50, C.cream);
    box(15.8, 24.3, UTIL_H - 0.02, UTIL_H + 0.04, -27.2, -16.9, C.roofFlat);
    // Crisp taupe-brown trim framing the north utility facade (Photo #10)
    box(15.28, 24.86, UTIL_H - 0.38, UTIL_H + 0.05, -27.76, -27.58, C.taupe);
    for (const pu of [15.48, 20.10, 24.66]) box(pu - 0.16, pu + 0.16, Y_SINK, UTIL_H, -27.78, -27.58, C.taupe);
    // Dark-brown double utility doors + overhead horizontal metal intake louver grille (Photo #10)
    box(20.95, 23.35, Y_SINK, 2.75, -27.74, -27.60, C.doorDark);
    box(20.95, 23.35, 3.05, 4.15, -27.76, -27.60, C.louverDark);
    // Second wide metal intake louver on west bay of utility block (Photo #11)
    box(16.65, 19.05, 2.45, 3.95, -27.76, -27.60, C.louverDark);
    for (let ly = 2.62; ly <= 3.85; ly += 0.25) {
      box(16.68, 19.02, ly - 0.03, ly + 0.03, -27.80, -27.72, C.mullion);
    }
    // Recessed service alley loading ramp & blue campus recycling dumpster (O[14..15], Photo #10)
    box(25.1, 28.8, Y_SINK, 0.45, -21.5, -16.6, C.concrete);
    box(26.1, 27.8, 0.45, 1.85, -20.8, -19.2, C.binBlue);

    // WHITE HORIZONTALLY LOUVERED MECHANICAL ENCLOSURE FENCE (u = -2.2 .. +18.2, v = -27.6 .. -22.9, Photos #10 & #11!)
    const fU0 = -2.2, fU1 = 18.2, fV0 = -27.6, fV1 = -22.9, fH = 2.35;
    // Concrete curb underneath fence
    box(fU0, fU1, Y_SINK, 0.16, fV0 - 0.12, fV0 + 0.12, C.concrete);
    box(fU0 - 0.12, fU0 + 0.12, Y_SINK, 0.16, fV0, fV1, C.concrete);
    box(fU1 - 0.12, fU1 + 0.12, Y_SINK, 0.16, fV0, fV1, C.concrete);
    // Fence posts along north front (v = fV0) + 6 crisp horizontal white louver slats!
    for (let pu = fU0; pu <= fU1 + 0.1; pu += 2.55) {
      box(pu - 0.09, pu + 0.09, 0.10, fH, fV0 - 0.09, fV0 + 0.09, C.louverWhite);
    }
    for (let sy = 0.36; sy <= fH - 0.15; sy += 0.33) {
      box(fU0, fU1, sy - 0.09, sy + 0.09, fV0 - 0.06, fV0 + 0.06, C.louverWhite);
      box(fU0 - 0.06, fU0 + 0.06, sy - 0.09, sy + 0.09, fV0, fV1, C.louverWhite);
      box(fU1 - 0.06, fU1 + 0.06, sy - 0.09, sy + 0.09, fV0, -27.55, C.louverWhite); // returns to utility corner
    }
    // Mechanical yard posts on west return (u = fU0) & equipment units tucked inside yard
    for (const pv of [-25.25, fV1]) box(fU0 - 0.09, fU0 + 0.09, 0.10, fH, pv - 0.09, pv + 0.09, C.louverWhite);
    box(1.5, 13.5, Y_SINK, 1.95, -26.4, -23.6, C.mech);
  }

  // =================================================================================================================
  // 6. SPXE HISTORIC 1930s SPANISH COLONIAL REVIVAL WING (u in [+29.2, +81.0], open hole I) — Photos #6, #7, #8, #9, #10
  // =================================================================================================================
  // A. 1-Storey Cream-Stucco Base Perimeter covering exact SPXE footprint with OPEN inner courtyard hole I[0..3]!
  const spxeBaseOuter = [
    O[15], O[16], O[17], O[18], O[19], O[20], O[21], O[22], O[23],
  ];
  prism(spxeBaseOuter, Y_SINK, SPXE_EAVE, C.stucco, I);
  // Open courtyard paved floor inside I[0..3] (u in [59.2, 77.8], v in [-18.77, -11.03])
  if (I && I.length === 4) {
    flat(I, 0.02, C.concrete);
    // Low courtyard garden strip inside the open light-well
    box(63.0, 74.0, 0.02, 0.25, -16.8, -13.0, C.hedge);
  }

  // B. Pitched Spanish Terracotta Barrel-Tile Roofs on SPXE Perimeter Wings:
  // 1) North 1-Storey Entrance Wing Roof (u = 43.0 .. 81.0, v = -26.9 .. -18.6, Photo #8 & #9)
  gableAlongU(43.0, 81.0, -26.85, -18.55, SPXE_EAVE - 0.10, 6.85, C.stucco, C.tile, 0.48, 2.2);
  // 1b) West-of-courtyard low connector roof (u = 43.0 .. 59.3, v = -18.8 .. -10.9, leaving courtyard hole I 100% open!)
  gableAlongU(43.0, 59.3, -18.8, -10.9, SPXE_EAVE - 0.10, 6.75, C.stucco, C.tile, 0.40, 2.5);
  // 2) East narrow corridor wing roof framing the open courtyard (u = 77.7 .. 81.0, v = -18.8 .. -8.1)
  gableAlongV(77.7, 81.0, -18.8, -8.1, SPXE_EAVE - 0.10, 5.85, C.stucco, C.tile, 0.38, 2.5);
  // 3) NW Projecting Gable Wing (O[16..17], u = 29.16 .. 43.15, v = -30.17 .. -11.0, Photos #9 & #10!)
  box(29.16, 43.15, SPXE_EAVE - 0.05, 4.78, -30.15, -11.0, C.stucco);
  gableAlongV(29.16, 43.15, -30.15, -11.0, 4.75, 7.85, C.stucco, C.tile, 0.42, 2.4);
  // 4) Tall Central SPXE Main Gymnasium Gable Hall (u = 32.0 .. 75.8, v = -11.0 .. +13.0, Photo #8 background!)
  box(32.0, 75.8, SPXE_EAVE - 0.1, SPXE_GYM_EAVE, -11.0, 13.0, C.stucco);
  gableAlongU(32.0, 75.8, -11.0, 13.0, SPXE_GYM_EAVE - 0.10, SPXE_GYM_RIDGE, C.stucco, C.tile, 0.52, 2.8);
  // Iconic North Cross-Gable Pediment with Circular Oculus Medallion rising behind the north wing (Photo #8!)
  gableAlongV(50.5, 65.5, -11.05, 1.5, SPXE_GYM_EAVE - 0.10, SPXE_GYM_RIDGE - 0.05, C.stucco, C.tile, 0.42, 2.6);
  oculusOnV(58.0, 10.35, -11.06, 1.05, -1);
  // 5) SE Projecting Gable Bay facing Paseo next to Student Wellness Center (u = 63.2 .. 78.48, v = +12.5 .. +21.93, Photo #6!)
  box(63.2, 78.48, SPXE_EAVE - 0.05, 5.15, 12.5, 21.93, C.stucco);
  gableAlongV(63.2, 78.48, 12.5, 21.93, 5.12, 8.25, C.stucco, C.tile, 0.42, 2.3);
  // 6) South Low SPXE Paseo Wing Roof (u = 29.4 .. 63.4, v = +12.5 .. +21.93, Photo #7!)
  gableAlongU(29.4, 63.4, 12.6, 21.93, SPXE_EAVE - 0.10, 6.75, C.stucco, C.tile, 0.45, 2.4);

  // C. ICONIC NORTH TWIN-ARCH MISSION ENTRANCE PORTICO (u = 63.4 .. 70.6, center u = 67.0, Photos #8 & #9!)
  {
    const uC = 67.0, pU0 = 63.4, pU1 = 70.6, vWall = -26.80, vPort = -28.25;
    // Projecting warm taupe-cream gabled portico piers & upper pediment wall
    box(pU0, pU0 + 1.15, Y_SINK, 4.45, vPort, vWall + 0.2, C.porticoStucco);      // west pier
    box(uC - 0.36, uC + 0.36, Y_SINK, 4.45, vPort, vWall + 0.2, C.porticoStucco); // central pier
    box(pU1 - 1.15, pU1, Y_SINK, 4.45, vPort, vWall + 0.2, C.porticoStucco);      // east pier
    box(pU0, pU1, 3.72, 4.48, vPort, vWall + 0.2, C.porticoStucco);               // arch spandrel header
    gableAlongV(pU0, pU1, vPort, vWall + 2.2, 4.45, 6.95, C.porticoStucco, C.tile, 0.34, 1.8);
    // Circular Oculus Medallion centered in the entrance gable pediment (Photo #8!)
    oculusOnV(uC, 5.42, vPort - 0.02, 0.56, -1);

    // Twin Semicircular Cream-Trimmed Arches over Recessed Dark-Wood Doors (Photo #8!)
    const archCenters = [uC - 1.48, uC + 1.48];
    const archR = 1.12, springY = 2.60;
    for (const au of archCenters) {
      // Shaded recessed vestibule niche + dark wood door + glowing transom
      box(au - 1.05, au + 1.05, Y_SINK, 3.65, vWall - 0.05, vWall + 0.16, C.doorDark);
      box(au - 0.72, au + 0.72, 0.16, 2.38, vWall - 0.12, vWall + 0.04, C.woodDoor);
      box(au - 0.72, au + 0.72, 2.42, 3.15, vWall - 0.12, vWall + 0.04, C.glassLight, 0.62);
      // Segmented semicircular cream architrave ring (8 crisp voussoir segments)
      const segs = 8;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI, a1 = ((i + 1) / segs) * Math.PI;
        const am = (a0 + a1) / 2;
        const segLen = archR * (a1 - a0) + 0.05;
        const g = new THREE.BoxGeometry(segLen, 0.24, 0.22);
        g.rotateZ(am - Math.PI / 2).translate(au + Math.cos(am) * archR, springY + Math.sin(am) * archR, vPort - 0.05);
        push(g, C.archTrim);
      }
      // Crisp cream jamb trim down both sides of each arch
      box(au - archR - 0.10, au - archR + 0.10, 0.16, springY + 0.05, vPort - 0.12, vPort + 0.06, C.archTrim);
      box(au + archR - 0.10, au + archR + 0.10, 0.16, springY + 0.05, vPort - 0.12, vPort + 0.06, C.archTrim);
    }
    // Twin warm wall sconces flanking the arches (Photo #8)
    for (const su of [pU0 + 0.52, pU1 - 0.52]) {
      box(su - 0.14, su + 0.14, 2.45, 2.70, vPort - 0.22, vPort + 0.02, C.doorDark);
      box(su - 0.10, su + 0.10, 2.40, 2.50, vPort - 0.20, vPort - 0.04, C.lightWarm, 0.80);
    }

    // Curved Brick-Edged Concrete Entry Steps + Concrete Cheek Planters + ADA Ramp with Silver Pipe Rails (Photo #8!)
    // Porch landing deck
    box(pU0 - 0.3, pU1 + 0.3, Y_SINK, 0.16, -29.8, vWall + 0.1, C.concrete);
    // 3 cascading concrete steps with crisp terracotta-brick riser fronts stepping down to north plaza
    for (let s = 0; s < 3; s++) {
      const syTop = 0.02 - s * 0.16;
      const svFront = -30.35 - s * 0.52;
      const swHalf = 3.55 + s * 0.45;
      box(uC - swHalf, uC + swHalf, Y_SINK, syTop, svFront, -29.75, C.concrete);
      box(uC - swHalf, uC + swHalf, syTop - 0.16, syTop + 0.01, svFront - 0.06, svFront + 0.04, C.brick);
    }
    // Concrete ramp & retaining curb extending west along the north wing (u = 55.8 .. 63.6, Photo #8!)
    box(55.8, 63.6, Y_SINK, 0.12, -29.55, -27.85, C.concrete);
    box(55.8, 63.6, 0.08, 0.42, -29.72, -29.48, C.concrete);
    // East low curved cheek curb & planting bed
    box(pU1 + 0.1, pU1 + 4.8, Y_SINK, 0.58, -30.5, -28.0, C.concrete);
    box(pU1 + 0.3, pU1 + 4.6, 0.45, 0.62, -30.3, -28.2, C.mulch);
    for (const su of [pU1 + 1.2, pU1 + 2.6, pU1 + 3.9]) {
      push(new THREE.IcosahedronGeometry(0.58, 0).scale(1.15, 0.78, 1.0).translate(su, 0.92, -29.2), C.hedge);
    }
    // Walking: porch, cascading steps and the side walk; piers, curbs, planter and handrails block.
    porch.box(pU0 - 0.3, pU1 + 0.3, -29.8, vWall + 0.1, Y_SINK, 0.16);
    for (let s = 0; s < 3; s++) porch.box(uC - 3.55 - s * 0.45, uC + 3.55 + s * 0.45, -30.35 - s * 0.52, -29.75, Y_SINK, 0.03 - s * 0.16);
    porch.box(55.8, 63.6, -29.55, -27.85, Y_SINK, 0.12);
    for (const [a, b] of [[pU0, pU0 + 1.15], [uC - 0.36, uC + 0.36], [pU1 - 1.15, pU1]]) porch.wall(a, b, vPort, vWall, Y_SINK, 4.45);
    porch.wall(55.8, 64.2, -29.72, -29.48, Y_SINK, 1.02);
    porch.wall(pU1 + 0.1, pU1 + 4.8, -30.5, -28.0, Y_SINK, 0.62);
    for (const hu of [uC - 1.35, uC + 1.35]) porch.wall(hu - 0.035, hu + 0.035, -31.5, -29.4, Y_SINK, 0.69);
    // Slim silver steel pipe handrails along steps & ADA ramp
    box(55.8, 64.2, 0.95, 1.02, -29.60, -29.52, C.railSilver);
    for (let ru = 56.0; ru <= 64.0; ru += 2.0) box(ru - 0.035, ru + 0.035, 0.12, 1.0, -29.60, -29.52, C.railSilver);
    for (const hu of [uC - 1.35, uC + 1.35]) {
      box(hu - 0.035, hu + 0.035, 0.62, 0.69, -31.5, -29.4, C.railSilver);
      for (const hv of [-31.4, -30.4, -29.5]) box(hu - 0.035, hu + 0.035, -0.35, 0.68, hv - 0.035, hv + 0.035, C.railSilver);
    }
    // Campus bike-rack hoop bar (east of steps) & 2 wood-slat benches (west lawn, Photo #8!)
    for (let bu = 74.2; bu <= 78.2; bu += 0.80) {
      box(bu - 0.03, bu + 0.03, -0.35, 0.68, -31.6, -31.54, C.railSilver);
      box(bu - 0.03, bu + 0.03, -0.35, 0.68, -30.8, -30.74, C.railSilver);
      box(bu - 0.03, bu + 0.03, 0.65, 0.71, -31.6, -30.74, C.railSilver);
    }
    for (const benchU of [51.0, 56.5]) {
      box(benchU - 0.9, benchU + 0.9, 0.12, 0.22, -31.8, -31.25, C.benchWood);
      box(benchU - 0.9, benchU + 0.9, 0.32, 0.66, -31.25, -31.16, C.benchWood);
      for (const lu of [benchU - 0.72, benchU + 0.72]) box(lu - 0.06, lu + 0.06, -0.35, 0.42, -31.72, -31.22, C.doorDark);
    }
  }

  // D. North Low Wing Rhythmic Casement Windows (v = -26.75, Photo #8!)
  {
    const vN = -26.78;
    // East of portico (u = 71.5 .. 79.8): 3 pairs of vertical casement windows
    for (const wu of [72.2, 74.6, 77.6, 79.0]) {
      box(wu - 0.58, wu + 0.58, 1.35, 3.15, vN - 0.08, vN + 0.06, C.oliveFrame);
      box(wu - 0.48, wu + 0.48, 1.45, 3.05, vN - 0.10, vN + 0.02, C.glassLight, 0.42);
      box(wu - 0.04, wu + 0.04, 1.42, 3.08, vN - 0.12, vN - 0.02, C.mullion);
    }
    // West of portico (u = 44.2 .. 62.6): rhythmic tall narrow + wide multi-pane casement windows (Photo #8 & #9)
    for (let wu = 45.2; wu <= 61.8; wu += 2.2) {
      const hw = wu < 51.0 ? 0.78 : 0.52;
      box(wu - hw - 0.08, wu + hw + 0.08, 1.35, 3.15, vN - 0.08, vN + 0.06, C.oliveFrame);
      box(wu - hw, wu + hw, 1.45, 3.05, vN - 0.10, vN + 0.02, C.glassLight, 0.42);
      box(wu - 0.04, wu + 0.04, 1.42, 3.08, vN - 0.12, vN - 0.02, C.mullion);
    }
    // Foundation shrubs west of ADA ramp
    for (let su = 44.6; su <= 55.0; su += 2.4) {
      push(new THREE.IcosahedronGeometry(0.55, 0).scale(1.25, 0.75, 0.95).translate(su, 0.42, vN - 0.85), C.hedge);
    }
  }

  // E. NW Projecting Gable Wing: 3 Tall Dark-Brown-Framed Windows (O[16..17], v = -30.15, Photos #9 & #10!)
  {
    const vW = -30.16;
    // Bold continuous dark-brown surround frame, projecting cornice cap & sill ledge
    box(32.15, 40.15, 1.45, 4.48, vW - 0.16, vW + 0.06, C.brownTrim);
    box(31.90, 40.40, 4.45, 4.68, vW - 0.28, vW + 0.06, C.brownTrim); // cornice cap
    box(32.00, 40.30, 1.35, 1.52, vW - 0.24, vW + 0.06, C.brownTrim); // sill ledge
    // 3 tall multi-pane windows (center wider than side panes, matching Photo #10!)
    for (const [wu0, wu1] of [[32.65, 34.45], [35.05, 37.25], [37.85, 39.65]]) {
      box(wu0, wu1, 1.65, 4.25, vW - 0.20, vW - 0.04, C.glassLight, 0.45);
      const wm = (wu0 + wu1) / 2;
      box(wm - 0.045, wm + 0.045, 1.65, 4.25, vW - 0.23, vW - 0.12, C.mullion);
      box(wu0, wu1, 3.35, 3.45, vW - 0.23, vW - 0.12, C.mullion);
    }
    // Lush dark foundation shrubs along base (Photo #10)
    for (let su = 30.2; su <= 42.2; su += 2.0) {
      push(new THREE.IcosahedronGeometry(0.62, 0).scale(1.25, 0.72, 1.0).translate(su, 0.55, vW - 0.85), C.hedge);
    }
  }

  // F. SE Projecting Gable Bay facing Paseo (next to Student Wellness Center, u = 63.2 .. 78.48, v = +21.93, Photo #6!)
  {
    const vS = 21.94;
    // Bold dark-brown 4-window surround, cornice & sill (Photo #6 center!)
    box(64.5, 74.3, 1.48, 4.42, vS - 0.06, vS + 0.16, C.brownTrim);
    box(64.25, 74.55, 4.38, 4.62, vS - 0.06, vS + 0.26, C.brownTrim);
    box(64.35, 74.45, 1.38, 1.54, vS - 0.06, vS + 0.24, C.brownTrim);
    for (let i = 0; i < 4; i++) {
      const wu0 = 64.95 + i * 2.30, wu1 = wu0 + 1.80;
      box(wu0, wu1, 1.68, 4.20, vS + 0.04, vS + 0.20, C.glassLight, 0.45);
      const wm = (wu0 + wu1) / 2;
      box(wm - 0.04, wm + 0.04, 1.68, 4.20, vS + 0.12, vS + 0.23, C.mullion);
      box(wu0, wu1, 3.25, 3.34, vS + 0.12, vS + 0.23, C.mullion);
    }
    // Side entry door on east end next to SWC with dark-brown stair cheek wall (Photo #6 right!)
    box(75.3, 76.95, 0.25, 3.15, vS - 0.06, vS + 0.16, C.brownTrim);
    box(75.5, 76.75, 0.25, 2.95, vS + 0.04, vS + 0.18, C.woodDoor);
    box(75.1, 77.6, Y_SINK, 1.15, vS + 0.12, vS + 1.45, C.brownTrim);
    // Lush dark green shrub bed in front of SE gable (Photo #6 foreground)
    for (let su = 64.2; su <= 74.2; su += 2.2) {
      push(new THREE.IcosahedronGeometry(0.70, 0).scale(1.3, 0.72, 1.15).translate(su, 0.58, vS + 1.35), C.hedge);
    }
  }

  // G. South Low SPXE Paseo Wing (u = +29.4 .. +63.2, v = +21.93, Photo #7!)
  {
    const vS = 21.94;
    // Dark-brown continuous eave fascia trim (Photo #7)
    box(29.3, 63.3, SPXE_EAVE - 0.28, SPXE_EAVE + 0.04, vS - 0.06, vS + 0.24, C.brownTrim);
    // Rhythmic dark-brown-trimmed horizontal casement windows (Photo #7!)
    for (let wu = 32.0; wu <= 61.0; wu += 4.6) {
      box(wu - 1.25, wu + 1.25, 2.05, 3.30, vS - 0.04, vS + 0.10, C.brownTrim);
      box(wu - 1.14, wu + 1.14, 2.15, 3.20, vS + 0.02, vS + 0.14, C.glass, 0.35);
      box(wu - 0.04, wu + 0.04, 2.15, 3.20, vS + 0.08, vS + 0.16, C.mullion);
    }
    // Lush continuous mixed green & reddish-bronze Paseo shrub bed (Photo #7 foreground!)
    for (let su = 30.2; su <= 62.6; su += 2.3) {
      const colS = Math.sin(su * 1.4) > 0.22 ? C.russet : (Math.cos(su * 2.1) > 0 ? C.shrub : C.hedge);
      push(new THREE.IcosahedronGeometry(0.68, 0).scale(1.35, 0.70, 1.15).translate(su, 0.55, vS + 1.25), colS);
    }
  }

  // H. East SPXE Facade facing Student Wellness Center (u = 78.48 / 81.0, v = -26.8 .. +21.9)
  {
    // Windows on low north-east bay (u = 81.0, v = -25.0 .. -9.5)
    for (let wv = -24.0; wv <= -11.0; wv += 4.2) {
      box(80.92, 81.10, 1.45, 3.15, wv - 0.72, wv + 0.72, C.brownTrim);
      box(80.98, 81.14, 1.55, 3.05, wv - 0.62, wv + 0.62, C.glassLight, 0.35);
    }
    // Windows on east gym wing facing SWC walkway (u = 78.48, v = -5.5 .. +19.5)
    for (let wv = -4.0; wv <= 18.0; wv += 5.2) {
      box(78.40, 78.58, 1.55, 3.35, wv - 0.85, wv + 0.85, C.brownTrim);
      box(78.46, 78.62, 1.65, 3.25, wv - 0.75, wv + 0.75, C.glassLight, 0.35);
    }
    // High clerestory windows on east gable of tall SPXE gym (u = 75.8, y = 5.6 .. 7.4)
    for (let wv = -7.0; wv <= 9.0; wv += 4.0) {
      box(75.72, 75.90, 5.65, 7.35, wv - 0.95, wv + 0.95, C.brownTrim);
      box(75.78, 75.94, 5.75, 7.25, wv - 0.85, wv + 0.85, C.glassLight, 0.40);
    }
  }

  // =================================================================================================================
  // 7. WALKABLE SPXC TUNNEL COLLISION, FLOOR HEIGHT & OVERHEAD CEILING CONTRACT
  // =================================================================================================================
  // Every ring in `collide` is strictly disjoint so even-odd inside() treats all of them as solid obstacles,
  // while the entire 12 m wide SPXC breezeway tunnel (u in [-85.2, -73.2], v in [-6.54, +23.02]) remains 100% open!
  const vTunN = (TN0[1] + TN1[1]) / 2; // -6.53
  const vTunS = (TS0[1] + TS1[1]) / 2; // +23.02

  walk = {
    collide: [
      westNorthCollide,
      westSouthCollide,
      eastCollide,
      ...tunnelCols.map(([u, v]) => octRing(u, v, 0.30)),
      rectRing(-16.45, -2.05, 28.52, 29.35), // SPARTAN COMPLEX front sandstone seat wall
      rectRing(-2.25, 15.25, -27.68, -22.92), // white louvered backside mechanical yard fence
    ].map(r => r.map(toXZ)),

    floorAt(x, z) {
      const [u, v] = toUV([x, z]);
      // SPXC walkable breezeway tunnel deck & north/south aprons + west red-brick side passage
      if (u >= TUN_U0 - 0.25 && u <= TUN_U1 + 0.25 && v >= vTunN - 1.15 && v <= vTunS + 1.25) {
        return y0 + FLOOR_Y;
      }
      if (u >= -91.2 && u <= TUN_U0 && v >= SIDE_V0 - 0.1 && v <= SIDE_V1 + 0.1) {
        return y0 + FLOOR_Y;
      }
      return -Infinity;
    },

    roofed(x, y, z) {
      if (y < y0 + SIDE_H - 0.3 || y > y0 + BRIDGE_H + 0.7) return false;
      const [u, v] = toUV([x, z]);
      // 2nd-storey SPXC bridge overhead slab spanning the walkable breezeway tunnel & west side passage
      if (u >= TUN_U0 - 0.15 && u <= TUN_U1 + 0.15 && v >= vTunN - 0.15 && v <= vTunS + 0.15) return true;
      if (u >= -90.6 && u <= TUN_U0 + 0.1 && v >= SIDE_V0 - 0.1 && v <= SIDE_V1 + 0.1) return true;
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
    porch.install(mesh);
    return mesh;
  }
}
