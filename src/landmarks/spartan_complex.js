// landmarks/spartan_complex.js: Spartan Complex (OSM r7974256) — covering BOTH Spartan Complex Central (SPXC)
// and historic Spartan Complex East (SPXE, 1930s Spanish Colonial Revival), including the walkable ground-level
// SPXC pedestrian breezeway tunnel along Paseo de San Carlos (OSM path[4037]).
//
// Wave 10 SPXE verification sources:
// - Local overhead references: data-images/main-campus/SPXE/spartan-complex-east.jpg and
//   data-images/main-campus/SPXC/spartan-complex-center.jpg (two parallel N-S terracotta gabled halls separated
//   by a wide flat grey central roof: tall hip-north/gable-south West Gym with south oculus & 5 attic windows +
//   1-storey flat south apron & projecting concrete entrance steps, small SW terracotta vestibule beside SPXC
//   East Gym, long N-S East Wing facing SWC with west clerestory row & south gable oculus, NW projecting gable
//   wing with west windows, open NE courtyard framed by low north/west/east terracotta cloisters and a white-
//   parapet flat grey south deck).
// - Ground references: data-images/main-campus/SPXC/ground-entry.jpg (Wikimedia Commons CC0, Daderot, 2012) and
//   SJSU Events Calendar SPXE card photo (north wing eave sitting cleanly below the twin-arch portico gable).
// - Public exterior reference: Saiful Bouquet project photo (SPXC SE entrance with SPXE south gable to east).
// - Measured heights: USGS 3DEP 2020 LiDAR (CA_SantaClaraCounty_2020) over SPXE: West Gym 6.9 m eave / 10.9 m
//   ridge (hipped north at v=-13.6..-10.4, gabled south at v=+18.3), West Gym south apron 4.9 m, SW link 4.2 m
//   with SW terracotta bump 5.3-5.4 m, NW wing 4.9 m eave / 8.1-8.2 m ridge, middle flat roofs 5.2 m (west/north)
//   and 4.0-4.2 m (center/south), courtyard-south flat deck 5.3 m, East Wing 5.2 m eave / 8.6-8.8 m ridge, north
//   and courtyard cloister wings 3.6-4.0 m eave / 5.2-5.5 m ridge.
//
// Wave 9 SPXC verification sources:
// - Local overhead references: data-images/main-campus/SPXC/spartan-complex-center.jpg and
//   data-images/main-campus/SPXE/spartan-complex-east.jpg (solar arrays across all SPXC roof tiers, raised west
//   penthouse over tunnel-east, L-shaped East Gym north tier, taller East Gym south box, NE yard chillers,
//   modernized curved ADA north porch approach).
// - Local ground reference: data-images/main-campus/SPXC/ground-entry.jpg (Wikimedia Commons CC0, Daderot,
//   2012-02-02: historic twin-arch north porch with raised SPARTAN COMPLEX lettering, terracotta diagonal-lattice
//   oculus, slender round central Tuscan column, white architrave moldings & imposts, paired dark-wood double doors
//   with upper glass panes & arched iron-grille fanlights, black carriage lanterns, SPX-SPARTAN COMPLEX plaque).
//   Note: ground-entry.jpg (2012) shows 4 straight all-brick steps, cream cheek blocks & a red bench before the
//   later ADA renovation; the modernized curved steps + west ADA ramp visible in spartan-complex-east.jpg are kept
//   at the existing uC / pU0..pU1 / vPort / vWall coordinates.
// - Public architectural photo: Donald Satterlee Photography (SE curved-roof entrance pavilion, slanted glass
//   atrium with yellow-ochre wall, cut terracotta-rose sandstone pylon aligned with the East Gym south parapet,
//   recessed 4-leaf aluminum doors, low sandstone seat wall, blue emergency phone pillar).
// - Measured heights: USGS 3DEP 2020 LiDAR (CA_SantaClaraCounty_2020) over r7974256 (West bump 6.8 m, West bridge
//   north 8.8 m / south 10.8 m, West penthouse 12.3 m, Main North Gym 9.8 m deck / 10.5 m parapet, South Paseo wing
//   8.7 m, East Gym north L-wing 10.5 m, East Gym south raised hall 12.3 m, Backside utility 4.1 m, SPXE link 4.3 m).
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
    solar: '#27354c',          // dark navy-slate rooftop PV solar panel arrays
    solarFrame: '#6a7482',     // thin aluminum PV array framing / dividers
    chillerTeal: '#7fa8a8',    // pale teal mechanical chillers in NE yard
    mech: '#c1beb6',           // rooftop HVAC & mechanical boxes
    mechDark: '#4d5258',       // dark mechanical equipment units in NE yard
    lightWarm: '#f6eac8',      // recessed warm tunnel & atrium lights
    binBlue: '#1f5aa3',        // utility alley recycling bin

    // SPXE 1930s Spanish Colonial Revival palette
    stucco: '#e7dfd0',         // warm historic cream stucco
    porticoStucco: '#d9d0c0',  // warm cream stucco on north twin-arch gable portico
    archTrim: '#f3efe6',       // crisp white-cream semicircular arch & oculus moldings
    tile: '#b85b3a',           // Spanish terracotta barrel-tile pitched roofs
    tileRib: '#944328',        // darker terracotta barrel-tile texture ribs & ridge caps
    terracottaLattice: '#b45542', // terracotta diagonal lattice inside porch oculus
    brownTrim: '#654d3e',      // bold dark-brown SPXE window surrounds, cornices & eave fascia
    oliveFrame: '#555d52',     // dark olive-bronze north wing casement frames
    woodDoor: '#5e4636',       // historic recessed wood doors
    woodDoorWarm: '#7a5234',   // rich warm medium-brown paneled wood double doors (porch)
    lanternBlack: '#2b2d2f',   // wrought-iron carriage wall lanterns & fanlight grilles
    plaqueGrey: '#8b9094',     // SPX-SPARTAN COMPLEX wall plaque
    signBlue: '#215aa6',       // ADA / campus signage on porch pier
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

  // Pitched roof along V with a true hipped north end (v0..vHip) and gabled south end (v1).
  const hipNorthGableSouthAlongV = (u0, u1, v0, v1, vHip, yEave, yRidge, colWall, colRoof, overhang = 0.42, ribStep = 2.8) => {
    const um = (u0 + u1) / 2, hw = (u1 - u0) / 2;
    // South gable wall triangle at v = v1 (extruded 0.25 m inward so it seals cleanly against the hall walls)
    const wallShape = new THREE.Shape();
    wallShape.moveTo(u0, yEave);
    wallShape.lineTo(u1, yEave);
    wallShape.lineTo(um, yRidge);
    wallShape.closePath();
    const wg = new THREE.ExtrudeGeometry(wallShape, { depth: 0.30, bevelEnabled: false });
    wg.translate(0, 0, v1 - 0.30);
    push(wg, colWall);

    // Outer eave footprint with overhang; eave drops along roof pitch
    const dy = yRidge - yEave;
    const eaveDrop = (dy / hw) * overhang;
    const ye = yEave - eaveDrop;
    const ru0 = u0 - overhang, ru1 = u1 + overhang;
    const rv0 = v0 - overhang, rv1 = v1 + overhang;
    const yTop = yRidge + 0.14;
    const yeTop = ye + 0.14;
    // Build solid sloped roof shell (west slope quad, east slope quad, north hip triangle, south rake soffit)
    const tris = [];
    const tri = (a, b, c) => tris.push(...a, ...b, ...c);
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    const pNW = [ru0, yeTop, rv0], pNE = [ru1, yeTop, rv0];
    const pSW = [ru0, yeTop, rv1], pSE = [ru1, yeTop, rv1];
    const pRN = [um, yTop, vHip], pRS = [um, yTop, rv1];
    // Top roof surfaces (outward normals)
    quad(pNW, pSW, pRS, pRN); // west slope
    quad(pRN, pRS, pSE, pNE); // east slope
    tri(pNW, pRN, pNE);       // north hip slope
    // Underside soffit thickness (0.24 m below top surface)
    const d = 0.24;
    const bNW = [ru0, yeTop - d, rv0], bNE = [ru1, yeTop - d, rv0];
    const bSW = [ru0, yeTop - d, rv1], bSE = [ru1, yeTop - d, rv1];
    const bRN = [um, yTop - d, vHip], bRS = [um, yTop - d, rv1];
    quad(bSW, bNW, bRN, bRS);
    quad(bRS, bRN, bNE, bSE);
    tri(bNE, bRN, bNW);
    // Fascia edges (west, east, north, south rakes)
    quad(bNW, bSW, pSW, pNW);
    quad(bSE, bNE, pNE, pSE);
    quad(bNE, bNW, pNW, pNE);
    quad(bSW, bRS, pRS, pSW);
    quad(bRS, bSE, pSE, pRS);
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
    rg.computeVertexNormals();
    push(rg, colRoof);

    // Ridge cap along vHip..rv1 + hip ridges down to NW and NE eaves
    box(um - 0.20, um + 0.20, yTop - 0.04, yTop + 0.18, vHip - 0.08, rv1 + 0.04, C.tileRib);
    for (const [eu, ev] of [[ru0, rv0], [ru1, rv0]]) {
      const dx = eu - um, dyH = yeTop - yTop, dz = ev - vHip;
      const len = Math.hypot(dx, dyH, dz);
      const hg = new THREE.BoxGeometry(0.22, 0.16, len);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dx, dyH, dz).normalize());
      hg.applyQuaternion(q).translate((um + eu) / 2, (yTop + yeTop) / 2 + 0.06, (vHip + ev) / 2);
      push(hg, C.tileRib);
    }
    // Barrel-tile texture ribs along the straight west & east slopes (vHip..rv1)
    if (ribStep > 0) {
      const slopeLen = Math.hypot(hw + overhang, dy * (1 + overhang / hw));
      const slopeAng = Math.atan2(dy, hw);
      const spanV = rv1 - vHip;
      const nRibs = Math.max(2, Math.floor(spanV / ribStep));
      for (let i = 0; i <= nRibs; i++) {
        const rv = vHip + 0.20 + (i / nRibs) * (spanV - 0.36);
        for (const side of [-1, 1]) {
          const g = new THREE.BoxGeometry(slopeLen - 0.10, 0.08, 0.11);
          g.rotateZ(-side * slopeAng);
          const uc = um + side * (hw + overhang) / 2;
          const yc = (yTop + yeTop) / 2 + 0.05;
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
  const oculusOnV = (u, y, v, r, dir = -1, terracottaLattice = false) => {
    const segs = terracottaLattice ? 18 : 14;
    const gOut = new THREE.CylinderGeometry(r, r, 0.14, segs).rotateX(Math.PI / 2).translate(u, y, v + dir * 0.06);
    push(gOut, C.archTrim);
    const gIn = new THREE.CylinderGeometry(r * 0.76, r * 0.76, 0.10, segs).rotateX(Math.PI / 2).translate(u, y, v + dir * 0.10);
    push(gIn, terracottaLattice ? C.glassDark : C.louverDark);
    if (terracottaLattice) {
      // Diagonal terracotta crisscross diamond lattice inside the porch oculus (ground-entry.jpg)
      const rLat = r * 0.74;
      for (const ang of [Math.PI / 4, -Math.PI / 4]) {
        for (const off of [-rLat * 0.44, 0, rLat * 0.44]) {
          const halfLen = Math.sqrt(Math.max(0.01, rLat * rLat - off * off));
          const bar = new THREE.BoxGeometry(halfLen * 2, 0.085, 0.06);
          bar.rotateZ(ang).translate(u - Math.sin(ang) * off, y + Math.cos(ang) * off, v + dir * 0.155);
          push(bar, C.terracottaLattice);
        }
      }
    } else {
      // Cross lattice mullions inside the oculus
      box(u - r * 0.70, u + r * 0.70, y - 0.05, y + 0.05, v + dir * 0.15, v + dir * 0.18, C.archTrim);
      box(u - 0.05, u + 0.05, y - r * 0.70, y + r * 0.70, v + dir * 0.15, v + dir * 0.18, C.archTrim);
    }
  };

  // Rooftop photovoltaic solar panel array: rows along v (or strips along u), low-poly & crisp from overhead
  const solarArray = (u0, u1, v0, v1, y, rows = 3, cols = 2, gapU = 0.28, gapV = 0.36) => {
    const totalU = u1 - u0, totalV = v1 - v0;
    const cw = (totalU - (cols - 1) * gapU) / cols;
    const rh = (totalV - (rows - 1) * gapV) / rows;
    if (cw < 0.4 || rh < 0.4) return;
    // Thin aluminum rack frame base just proud of roof membrane
    box(u0 - 0.06, u1 + 0.06, y, y + 0.06, v0 - 0.06, v1 + 0.06, C.solarFrame);
    for (let r = 0; r < rows; r++) {
      const rv0 = v0 + r * (rh + gapV), rv1 = rv0 + rh;
      for (let c = 0; c < cols; c++) {
        const cu0 = u0 + c * (cw + gapU), cu1 = cu0 + cw;
        box(cu0, cu1, y + 0.05, y + 0.18, rv0, rv1, C.solar);
      }
    }
  };

  // Simple 3D geometric block capitals along +u (dir=+1, +v wall) or -u (dir=-1, -v wall)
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
  const textOnV = (str, uCenter, yBase, vFace, h, col, glow = 0.25, dir = 1) => {
    const chW = h * 0.54, gap = h * 0.24, spW = h * 0.45, thick = h * 0.14;
    let totalW = 0;
    for (let i = 0; i < str.length; i++) totalW += (str[i] === ' ' ? spW : chW) + (i < str.length - 1 ? gap : 0);
    let cur = uCenter - dir * (totalW / 2);
    for (const ch of str) {
      if (ch === ' ') { cur += dir * (spW + gap); continue; }
      const segs = LETTERS[ch];
      if (segs) {
        for (const [x0s, y0s, x1s, y1s] of segs) {
          const ax = cur + dir * (x0s / 2) * chW, ay = yBase + (y0s / 4) * h;
          const bx = cur + dir * (x1s / 2) * chW, by = yBase + (y1s / 4) * h;
          const len = Math.hypot(bx - ax, by - ay);
          if (len < 1e-4) continue;
          const ang = Math.atan2(by - ay, bx - ax);
          const g = new THREE.BoxGeometry(len + thick * 0.7, thick, 0.06);
          g.rotateZ(ang).translate((ax + bx) / 2, (ay + by) / 2, vFace + dir * 0.04);
          push(g, col, glow);
        }
      }
      cur += dir * (chW + gap);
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

  // ---- Key Elevations & Tunnel Coordinates (verified against OSM r7974256, path[4037] & USGS 2020 LiDAR) --------
  const Y_SINK = -0.85;       // sink all foundations cleanly below lowest NE terrain (-0.45 m)
  const porch = walkKit();
  const FLOOR_Y = 0.14;       // SPXC tunnel paved floor (cleanly clears terrain crown inside tunnel, zero grass bleed)
  const TUNNEL_H = 4.30;      // clear SPXC breezeway ceiling soffit
  const BRICK_BUMP_H = 6.90;  // west red-brick stair bump (LiDAR 6.8 m)
  const BRIDGE_N_H = 8.95;    // SPXC tunnel bridge north lower tier (LiDAR 8.8 m)
  const BRIDGE_S_H = 10.95;   // SPXC tunnel bridge south higher tier over Paseo (LiDAR 10.8 m)
  const PENT_H = 12.40;       // raised west stair/elevator penthouse block between bridge & gym (LiDAR 12.3 m)
  const PASEO_H = 8.85;       // SPXC long 2-storey emerald-spandrel Paseo wing (LiDAR 8.7 m)
  const GYM_H = 10.45;        // SPXC main north gym hall parapet (roof deck 9.85 m, LiDAR 9.7..10.6 m)
  const EAST_GYM_N_H = 10.70; // SPXC east gym north L-wing (LiDAR 10.5 m)
  const EAST_GYM_S_H = 12.55; // SPXC east gym south raised hall behind entrance pavilion (LiDAR 12.3 m)
  const UTIL_H = 4.25;        // backside low utility connector & NE utility block (LiDAR 4.0..4.2 m)
  const LINK_H = 4.35;        // low SPXC-to-SPXE transition bay (LiDAR 4.2-4.3 m)
  const SPXE_EAVE = 3.95;     // SPXE historic 1-storey north & courtyard cloister perimeter (LiDAR 3.6-4.0 m)
  const SPXE_GYM_EAVE = 6.85; // SPXE tall west gymnasium hall eave (LiDAR 6.8-7.0 m)
  const SPXE_GYM_RIDGE = 10.95; // SPXE tall west gymnasium hall N-S ridge (LiDAR 10.8-11.0 m)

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

  // Stepped 2nd-storey bridge volumes verified against spartan-complex-center.jpg & 2020 LiDAR:
  // a) West red-brick stair bump (u = -90.50 .. -87.50, v = -1.74 .. +10.15, height = 6.90 m)
  box(-90.50, -87.50, TUNNEL_H, BRICK_BUMP_H, -1.74, 10.15, C_BRICK);
  box(-90.15, -87.55, BRICK_BUMP_H - 0.04, BRICK_BUMP_H + 0.04, -1.40, 9.80, C.roofFlat);
  box(-90.54, -87.50, BRICK_BUMP_H - 0.22, BRICK_BUMP_H + 0.06, -1.78, 10.19, C.taupe);
  // b) North lower tunnel-bridge tier (u = -87.63 .. -69.61, v = -6.54 .. +7.20, height = 8.95 m)
  box(-87.63, -69.61, TUNNEL_H, BRIDGE_N_H, -6.54, 7.20, C.cream);
  box(-87.05, -70.15, BRIDGE_N_H - 0.22, BRIDGE_N_H - 0.14, -5.95, 6.75, C.roofFlat);
  // Parapet coping rim around north bridge tier
  box(-87.65, -69.60, BRIDGE_N_H - 0.22, BRIDGE_N_H + 0.04, -6.56, -6.00, C.cream);
  box(-87.65, -87.08, BRIDGE_N_H - 0.22, BRIDGE_N_H + 0.04, -6.56, 7.20, C.cream);
  box(-70.12, -69.60, BRIDGE_N_H - 0.22, BRIDGE_N_H + 0.04, -6.56, 7.20, C.cream);
  solarArray(-86.2, -71.0, -5.2, 5.8, BRIDGE_N_H - 0.14, 3, 2, 0.35, 0.42);
  // c) South higher tunnel-bridge tier overlooking Paseo (u = -87.48 .. -69.61, v = +7.20 .. +23.02, height = 10.95 m)
  box(-87.48, -69.61, TUNNEL_H, BRIDGE_S_H, 7.20, 23.02, C.cream);
  box(-86.90, -70.15, BRIDGE_S_H - 0.22, BRIDGE_S_H - 0.14, 7.75, 22.45, C.roofFlat);
  // Parapet coping rim around south bridge tier
  box(-87.50, -69.60, BRIDGE_S_H - 0.22, BRIDGE_S_H + 0.04, 7.18, 7.72, C.cream);
  box(-87.50, -69.60, BRIDGE_S_H - 0.22, BRIDGE_S_H + 0.04, 22.48, 23.04, C.cream);
  box(-87.50, -86.92, BRIDGE_S_H - 0.22, BRIDGE_S_H + 0.04, 7.18, 23.04, C.cream);
  box(-70.12, -69.60, BRIDGE_S_H - 0.22, BRIDGE_S_H + 0.04, 7.18, 23.04, C.cream);
  solarArray(-86.0, -71.0, 8.8, 21.5, BRIDGE_S_H - 0.14, 4, 2, 0.35, 0.40);
  // d) Raised West Stair/Elevator Penthouse Block (u = -69.62 .. -60.87, v = -5.16 .. +11.40, height = 12.40 m)
  box(-69.62, -60.87, TUNNEL_H, PENT_H, -5.16, 11.40, C.cream);
  box(-69.08, -61.40, PENT_H - 0.24, PENT_H - 0.16, -4.60, 10.85, C.roofFlat);
  box(-69.66, -60.85, PENT_H - 0.24, PENT_H + 0.05, -5.20, -4.64, C.taupe);
  box(-69.66, -60.85, PENT_H - 0.24, PENT_H + 0.05, 10.88, 11.44, C.taupe);
  box(-69.66, -69.10, PENT_H - 0.24, PENT_H + 0.05, -5.20, 11.44, C.taupe);
  box(-61.38, -60.85, PENT_H - 0.24, PENT_H + 0.05, -5.20, 11.44, C.taupe);
  // e) Lower east-of-bridge transition bay (u = -69.61 .. -63.78, v = +11.40 .. +23.01, height = PASEO_H = 8.85 m)
  box(-69.61, -63.78, TUNNEL_H, PASEO_H, 11.40, 23.01, C.cream);
  box(-69.15, -64.15, PASEO_H - 0.16, PASEO_H - 0.08, 11.80, 22.50, C.roofFlat);

  // South Paseo Bridge Facade (v = +23.02, Photo #1): 5-bay panoramic glass curtain wall on raised south tier
  {
    const vF = 23.04;
    const u0b = -86.6, u1b = -70.4;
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
    box(-87.48, -69.60, 8.85, BRIDGE_S_H + 0.05, vF - 0.04, vF + 0.12, C.cream);
    box(-87.48, -69.60, TUNNEL_H, 4.88, vF - 0.04, vF + 0.10, C.cream);
    // Lower glazed stair/entry bay east of bridge joint (u = -69.6 .. -63.8)
    box(-69.2, -64.4, 4.95, 7.85, vF - 0.14, vF + 0.03, C.glass, 0.30);
    for (const um of [-69.2, -66.8, -64.4]) box(um - 0.09, um + 0.09, 4.90, 7.90, vF - 0.04, vF + 0.14, C.mullion);
    // Ground-floor dark recessed stair/entry niche on right side of tunnel (Photo #1)
    box(-72.8, -65.2, FLOOR_Y, 3.65, 22.90, 23.08, C.creamShade);
    box(-68.6, -66.8, FLOOR_Y, 2.55, 22.96, 23.10, C.doorDark);
  }

  // North Bridge Facade (v = -6.54, Photo #12): 4 recessed architectural concrete panels + ground glazed vestibule
  {
    const vN = -6.54;
    // Taupe-cream frame bands top, bottom & vertical dividers
    box(-87.68, -69.56, TUNNEL_H, 4.88, vN - 0.12, vN + 0.04, C.taupe);
    box(-87.68, -69.56, BRIDGE_N_H - 0.50, BRIDGE_N_H + 0.04, vN - 0.12, vN + 0.04, C.taupe);
    for (let i = 0; i <= 4; i++) {
      const um = -87.4 + (i / 4) * (17.5);
      box(um - 0.16, um + 0.16, TUNNEL_H, BRIDGE_N_H, vN - 0.12, vN + 0.04, C.taupe);
      if (i < 4) {
        const umNext = -87.4 + ((i + 1) / 4) * 17.5;
        box(um + 0.18, umNext - 0.18, 4.92, BRIDGE_N_H - 0.52, vN - 0.06, vN + 0.02, C.creamShade);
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

  // West Bridge Facade facing Uchida Hall (u = -87.5 .. -90.5): upper ribbon windows + lower brick-bump windows
  {
    box(-87.58, -87.42, 5.2, 8.2, 11.2, 21.6, C.glass, 0.30);
    for (const vm of [11.2, 14.6, 18.0, 21.6]) box(-87.64, -87.42, 5.15, 8.25, vm - 0.08, vm + 0.08, C.mullion);
    box(-90.58, -90.44, 4.6, 6.2, -0.8, 9.2, C.glass, 0.30);
    for (const vm of [-0.8, 2.5, 5.8, 9.2]) box(-90.62, -90.44, 4.55, 6.25, vm - 0.08, vm + 0.08, C.mullion);
  }

  // SPXC Walkable Breezeway Tunnel Interior (u in [-85.2, -73.2], v in [-6.54, +23.02]) — Photos #1 & #12
  const tunnelCols = [];
  {
    // Continuous paved concrete tunnel deck flush with north & south tunnel faces
    box(TUN_U0 - 0.15, TUN_U1 + 0.15, Y_SINK, FLOOR_Y, -6.75, 23.25, C.pave);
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
  // 2. SPXC MAIN NORTH GYM HALL & STEPPED EAST GYM BLOCKS (u in [-61.0, +22.35]) — LiDAR + spartan-complex-center.jpg
  // =================================================================================================================
  // Main SPXC north gym core (u = -61.0 .. -12.0, v = -27.82 .. +11.4, deck 9.85 m, parapet 10.45 m)
  const northGymRoofY = 9.85;
  box(-61.00, -11.96, Y_SINK, northGymRoofY, -27.80, 11.40, C.cream);
  box(-60.45, -12.50, northGymRoofY - 0.02, northGymRoofY + 0.04, -27.25, 10.85, C.roofFlat);
  // Crisp perimeter parapet walls around main north gym
  box(-61.02, -11.94, northGymRoofY, GYM_H, -27.82, -27.22, C.cream);
  box(-61.02, -11.94, northGymRoofY, GYM_H, 10.82, 11.42, C.cream);
  box(-61.02, -60.42, northGymRoofY, GYM_H, -27.82, 11.42, C.cream);
  box(-12.52, -11.94, northGymRoofY, GYM_H, -27.82, 11.42, C.cream);
  // Small exterior flue/pilaster projection O[5..8] (u = -37.4 .. -35.5, v = -29.3 .. -27.8), framed cleanly
  box(-37.40, -35.55, 3.84, GYM_H, -29.25, -27.78, C.taupe);
  // 6 rooftop PV solar panel clusters on Main North Gym (2 columns x 3 rows matching spartan-complex-center.jpg!)
  for (const [cu0, cu1] of [[-56.8, -38.8], [-34.6, -16.6]]) {
    for (const [cv0, cv1] of [[-24.2, -14.2], [-12.0, -2.0], [0.2, 8.8]]) {
      solarArray(cu0, cu1, cv0, cv1, northGymRoofY + 0.04, 3, 2, 0.55, 0.35);
    }
  }

  // North Gym Facade (O[4]->O[9], v = -27.78, Photo #13): crisp vertical taupe pilasters + breeze-block entry porch
  {
    const vN = -27.80;
    // Top horizontal taupe cornice band
    box(-61.08, -11.88, GYM_H - 0.58, GYM_H + 0.05, vN - 0.22, vN + 0.08, C.taupe);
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
    box(-61.12, -60.86, GYM_H - 0.58, GYM_H + 0.05, -27.85, -5.12, C.taupe);
    // High horizontal dark-metal intake louver grille visible just east of the north tunnel mouth (Photo #12)
    box(-61.16, -60.88, 6.20, 8.05, -13.4, -7.8, C.louverDark);
    for (let ly = 6.38; ly <= 7.92; ly += 0.28) {
      box(-61.20, -61.08, ly - 0.04, ly + 0.04, -13.35, -7.85, C.mullion);
    }
  }

  // SPXC East Gym — TWO LiDAR-measured stepped tiers matching spartan-complex-center.jpg:
  // A) East Gym North L-wing (u = -12.0 .. +22.35, v = -12.2 .. +3.6 PLUS NW L-arm u = -12.0 .. -3.5, v = -22.84 .. -12.2, 10.70 m)
  const eastNDeck = EAST_GYM_N_H - 0.24;
  box(-12.0, -3.5, Y_SINK, eastNDeck, -22.84, -12.15, C.gymGrey);
  box(-12.0, 22.35, Y_SINK, eastNDeck, -12.20, 3.65, C.gymGrey);
  box(-12.0, -7.45, Y_SINK, eastNDeck, 3.60, 11.40, C.gymGrey);
  box(-11.45, -4.05, eastNDeck - 0.02, eastNDeck + 0.04, -22.30, -12.10, C.roofFlat);
  box(-11.45, 21.80, eastNDeck - 0.02, eastNDeck + 0.04, -11.65, 3.25, C.roofFlat);
  // Crisp parapet rim along East Gym North L-wing edges
  box(-12.02, -3.48, eastNDeck, EAST_GYM_N_H, -22.86, -22.32, C.cream);
  box(-4.02, -3.48, eastNDeck, EAST_GYM_N_H, -22.86, -11.65, C.cream);
  box(-4.02, 22.37, eastNDeck, EAST_GYM_N_H, -12.22, -11.68, C.cream);
  box(21.82, 22.37, eastNDeck, EAST_GYM_N_H, -12.22, 3.65, C.cream);
  box(-12.02, -11.48, eastNDeck, EAST_GYM_N_H, -22.86, 11.42, C.cream);
  // Rooftop PV solar arrays on East Gym North L-wing (NW narrow strip + long east-north array)
  solarArray(-10.8, -5.0, -21.2, -13.4, eastNDeck + 0.04, 3, 1, 0.25, 0.35);
  solarArray(-2.6, 20.6, -10.8, 2.2, eastNDeck + 0.04, 4, 3, 0.45, 0.35);

  // B) East Gym South Raised Box behind SE Entrance Pavilion (u = -7.5 .. +22.35, v = +3.6 .. +21.78, 12.55 m!)
  const eastSDeck = EAST_GYM_S_H - 0.28;
  box(-7.50, 22.35, Y_SINK, eastSDeck, 3.60, 21.78, C.gymGrey);
  box(-6.95, 21.80, eastSDeck - 0.02, eastSDeck + 0.04, 4.15, 21.20, C.roofFlat);
  // Crisp perimeter parapet rim on tall East Gym South box
  box(-7.52, 22.38, eastSDeck, EAST_GYM_S_H, 3.58, 4.12, C.cream);
  box(-7.52, 22.38, eastSDeck, EAST_GYM_S_H, 21.24, 21.82, C.cream);
  box(-7.52, -6.96, eastSDeck, EAST_GYM_S_H, 3.58, 21.82, C.cream);
  box(21.82, 22.38, eastSDeck, EAST_GYM_S_H, 3.58, 21.82, C.cream);
  // Dense rooftop PV solar panel grid covering East Gym South roof (spartan-complex-center.jpg!)
  solarArray(-6.0, 20.8, 5.0, 20.2, eastSDeck + 0.04, 5, 3, 0.40, 0.38);

  // Crisp vertical corner pilasters & top coping on east gym flank facing Paseo (Photo #5 right side)
  box(2.70, 22.38, EAST_GYM_S_H - 0.52, EAST_GYM_S_H + 0.06, 21.65, 21.92, C.cream);
  for (const pu of [3.2, 12.5, 21.8]) {
    box(pu - 0.42, pu + 0.42, Y_SINK, EAST_GYM_S_H, 21.68, 21.94, C.cream);
  }
  // Low concrete planter & lush green/russet shrub border along Paseo between stair tower & SPXE (Photos #5 & #7)
  box(4.2, 22.0, Y_SINK, 0.35, 21.85, 23.4, C.mulch);
  for (let su = 5.2; su <= 21.2; su += 2.2) {
    const r = 0.65 + ((Math.abs(Math.sin(su * 1.7)) * 0.35));
    push(new THREE.IcosahedronGeometry(r, 0).scale(1.25, 0.72, 1.0).translate(su, 0.65, 22.65),
      Math.sin(su * 2.9) > 0.25 ? C.russet : C.hedge);
  }

  // Smooth cream low transition bay connecting SPXC East Gym to SPXE West Gym (u = +22.35 .. +29.40, LiDAR 4.2-4.3 m)
  box(22.30, 29.45, Y_SINK, LINK_H - 0.12, -16.55, 20.66, C.stucco);
  box(22.75, 29.05, LINK_H - 0.14, LINK_H - 0.06, -16.10, 14.90, C.roofFlat);
  // Crisp perimeter parapet rim on flat link bay
  box(22.30, 29.45, LINK_H - 0.14, LINK_H + 0.08, -16.58, -16.12, C.stucco);
  box(22.30, 29.45, LINK_H - 0.14, LINK_H + 0.08, 20.22, 20.68, C.stucco);
  // Small SW terracotta-roofed stair/vestibule bump tucked cleanly against SPXC East Gym (LiDAR 5.3-5.4 m, spartan-complex-east.jpg)
  gableAlongV(22.40, 29.42, 14.80, 20.66, LINK_H - 0.12, 5.48, C.stucco, C.tile, 0.22, 2.4);
  box(22.40, 29.42, Y_SINK, 3.85, 20.52, 20.72, C.stucco);
  box(24.80, 27.40, 1.45, 3.15, 20.58, 20.78, C.brownTrim);
  box(24.95, 27.25, 1.55, 3.05, 20.64, 20.82, C.glassLight, 0.35);

  // =================================================================================================================
  // 3. SPXC LONG 2-STOREY MODERN PASEO WING (u in [-63.78, -14.89], v in [+11.0, +21.40]) — Photos #2, #4, #5
  // =================================================================================================================
  box(-63.78, -14.88, Y_SINK, PASEO_H, 11.0, 21.40, C.cream);
  box(-14.90, -7.45, Y_SINK, PASEO_H, 11.0, 21.40, C.cream); // connects Paseo roof cleanly to East Gym South box
  box(-63.2, -15.4, PASEO_H - 0.02, PASEO_H + 0.04, 11.4, 20.9, C.roofFlat);
  // Long double-row rooftop PV solar strip along the South Paseo Wing (spartan-complex-center.jpg!)
  solarArray(-61.5, -16.5, 12.8, 19.6, PASEO_H + 0.04, 2, 4, 0.45, 0.36);
  {
    const u0w = -63.4, u1w = -15.1, vF = 21.40;
    // Ground-floor dark plinth base
    box(u0w - 0.35, u1w + 0.2, Y_SINK, 0.55, vF - 0.04, vF + 0.10, C.colBase);
    // Ground-floor continuous ribbon window with pale interior blinds & subtle night glow
    box(u0w, u1w, 0.55, 3.45, vF - 0.08, vF + 0.05, C.glass, 0.42);
    box(u0w + 0.2, u1w - 0.2, 0.75, 3.25, vF - 0.14, vF + 0.01, C.blinds, 0.20);
    // SIGNATURE CONTINUOUS EMERALD / SAGE-TEAL METAL SPANDREL BAND (y = 3.45 .. 4.95 m) — Photos #2, #4, #5!
    box(u0w - 0.35, u1w + 0.2, 3.45, 4.95, vF - 0.04, vF + 0.16, C.emerald);
    box(u0w - 0.35, u1w + 0.2, 3.42, 3.54, vF - 0.04, vF + 0.20, C.mullion);
    box(u0w - 0.35, u1w + 0.2, 4.88, 5.00, vF - 0.04, vF + 0.20, C.mullion);
    // Fluted vertical panel seam ribs along emerald spandrel
    for (let us = u0w; us <= u1w; us += 2.2) {
      box(us - 0.04, us + 0.04, 3.50, 4.90, vF + 0.14, vF + 0.20, C.emeraldDark);
    }
    // 2nd-floor continuous ribbon glass (y = 4.95 .. 7.75 m)
    box(u0w, u1w, 4.95, 7.75, vF - 0.08, vF + 0.05, C.glassLight, 0.48);
    // Slim silver vertical mullions across both floors (every 2.2 m)
    for (let um = u0w; um <= u1w; um += 2.2) {
      box(um - 0.045, um + 0.045, 0.55, 3.45, vF + 0.02, vF + 0.12, C.mullion);
      box(um - 0.045, um + 0.045, 4.95, 7.75, vF + 0.02, vF + 0.12, C.mullion);
    }
    // Deep dark-bronze structural vertical fins on 2nd floor (spaced every 4.4 m, Photos #2 & #5!)
    for (let uf = u0w + 2.2; uf <= u1w - 1.5; uf += 4.4) {
      box(uf - 0.14, uf + 0.14, 4.95, 7.80, vF + 0.02, vF + 0.34, C.bronzeFin);
    }
    // Crisp overhanging white-silver roof parapet fascia
    box(u0w - 0.40, u1w + 0.25, 7.75, PASEO_H + 0.04, vF - 0.04, vF + 0.28, C.canopySilver);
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

    // C. Slanted 2-Storey Glass Atrium Curtain Wall (u = -14.8 .. -5.6, hugging underside of curved canopy!) — Satterlee photo
    box(-14.85, -5.65, 4.35, 4.52, 27.32, 27.55, C.mullion);
    box(-14.95, -5.65, 6.40, 6.54, 27.34, 27.56, C.mullion);
    box(-15.05, -5.65, 8.35, 8.49, 27.36, 27.58, C.mullion);
    // Smooth curved upper dark-tinted glass transom + cream soffit enclosure hugging canopyArchY (zero stair-stepping!)
    {
      const uL = -15.10, uR = -5.65, nPts = 12;
      const gShape = new THREE.Shape();
      gShape.moveTo(uL, 8.42);
      gShape.lineTo(uR, 8.42);
      for (let i = nPts; i >= 0; i--) {
        const uu = uL + (i / nPts) * (uR - uL);
        gShape.lineTo(uu, canopyAtU(uu) - 0.22);
      }
      gShape.closePath();
      const gTransom = new THREE.ExtrudeGeometry(gShape, { depth: 0.16, bevelEnabled: false });
      gTransom.translate(0, 0, 27.28);
      push(gTransom, C.glassDark, 0.25);

      const bShape = new THREE.Shape();
      bShape.moveTo(-14.70, 9.10);
      bShape.lineTo(-5.60, 9.10);
      for (let i = nPts; i >= 0; i--) {
        const uu = -14.70 + (i / nPts) * (9.10);
        bShape.lineTo(uu, canopyAtU(uu) - 0.26);
      }
      bShape.closePath();
      const gBack = new THREE.ExtrudeGeometry(bShape, { depth: 4.85, bevelEnabled: false });
      gBack.translate(0, 0, 21.40);
      push(gBack, C.cream);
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

    // E. TALL TERRACOTTA-ROSE SANDSTONE FEATURE PYLON (u = -5.75 .. -1.85, aligned with East Gym South parapet ~12.45 m!)
    box(-5.75, -1.85, Y_SINK, 12.42, 24.80, 27.82, C.sandstone);
    box(-5.80, -1.80, 12.34, 12.50, 24.75, 27.88, C.sandstoneJoint);
    // Rusticated buff-sandstone accent band near base (y = 1.15 .. 1.65 m, Satterlee photo)
    box(-5.78, -1.82, 1.15, 1.65, 27.78, 27.88, C.sandstoneBuff);
    // Horizontal & subtle vertical cut-sandstone panel joint courses up the pylon (Satterlee photo)
    for (const jy of [2.45, 3.65, 4.95, 6.25, 8.00, 9.45, 10.90]) {
      box(-5.78, -1.82, jy - 0.03, jy + 0.03, 27.80, 27.86, C.sandstoneJoint);
    }
    for (const ju of [-4.45, -3.15]) {
      box(ju - 0.025, ju + 0.025, 1.65, 12.34, 27.80, 27.85, C.sandstoneJoint);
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
  // 5. BACKSIDE UTILITY CONNECTOR & WHITE LOUVERED MECHANICAL YARD (O[10..15]) — LiDAR (4.2 m) + spartan-complex-center.jpg
  // =================================================================================================================
  {
    // Low north connector wing (east of East Gym North NW L-arm: u = -3.50 .. +15.40, v = -22.84 .. -12.15)
    box(-3.50, 15.40, Y_SINK, UTIL_H, -22.84, -12.15, C.cream);
    box(-3.10, 15.0, UTIL_H - 0.02, UTIL_H + 0.04, -22.4, -12.5, C.roofFlat);
    box(-3.55, 15.45, UTIL_H - 0.34, UTIL_H + 0.05, -22.92, -22.74, C.taupe);
    // Clerestory windows along north connector wall behind mechanical fence
    box(-2.4, 13.5, 2.35, 3.55, -22.90, -22.78, C.glass, 0.25);
    for (let um = -2.4; um <= 13.5; um += 2.65) box(um - 0.08, um + 0.08, 2.30, 3.60, -22.94, -22.78, C.taupe);

    // Projecting 1-storey cream-stucco utility block (O[11..14], u = +15.35 .. +24.80, v = -27.67 .. -12.15)
    box(15.35, 24.80, Y_SINK, UTIL_H, -27.67, -12.15, C.cream);
    box(15.8, 24.3, UTIL_H - 0.02, UTIL_H + 0.04, -27.2, -12.6, C.roofFlat);
    // Crisp taupe-brown trim framing the north utility facade
    box(15.28, 24.86, UTIL_H - 0.34, UTIL_H + 0.05, -27.76, -27.58, C.taupe);
    for (const pu of [15.48, 20.10, 24.66]) box(pu - 0.16, pu + 0.16, Y_SINK, UTIL_H, -27.78, -27.58, C.taupe);
    // Dark-brown double utility doors + overhead horizontal metal intake louver grille
    box(20.95, 23.35, Y_SINK, 2.45, -27.74, -27.60, C.doorDark);
    box(20.95, 23.35, 2.68, 3.62, -27.76, -27.60, C.louverDark);
    // Second wide metal intake louver on west bay of utility block
    box(16.65, 19.05, 1.95, 3.45, -27.76, -27.60, C.louverDark);
    for (let ly = 2.12; ly <= 3.35; ly += 0.25) {
      box(16.68, 19.02, ly - 0.03, ly + 0.03, -27.80, -27.72, C.mullion);
    }
    // Recessed service alley loading ramp & blue campus recycling dumpster (O[14..15])
    box(25.1, 28.8, Y_SINK, 0.45, -21.5, -16.6, C.concrete);
    box(26.1, 27.8, 0.45, 1.85, -20.8, -19.2, C.binBlue);

    // WHITE HORIZONTALLY LOUVERED MECHANICAL ENCLOSURE FENCE (u = -2.2 .. +18.2, v = -27.6 .. -22.9)
    const fU0 = -2.2, fU1 = 18.2, fV0 = -27.6, fV1 = -22.9, fH = 2.35;
    box(fU0, fU1, Y_SINK, 0.16, fV0 - 0.12, fV0 + 0.12, C.concrete);
    box(fU0 - 0.12, fU0 + 0.12, Y_SINK, 0.16, fV0, fV1, C.concrete);
    box(fU1 - 0.12, fU1 + 0.12, Y_SINK, 0.16, fV0, fV1, C.concrete);
    for (let pu = fU0; pu <= fU1 + 0.1; pu += 2.55) {
      box(pu - 0.09, pu + 0.09, 0.10, fH, fV0 - 0.09, fV0 + 0.09, C.louverWhite);
    }
    for (let sy = 0.36; sy <= fH - 0.15; sy += 0.33) {
      box(fU0, fU1, sy - 0.09, sy + 0.09, fV0 - 0.06, fV0 + 0.06, C.louverWhite);
      box(fU0 - 0.06, fU0 + 0.06, sy - 0.09, sy + 0.09, fV0, fV1, C.louverWhite);
      box(fU1 - 0.06, fU1 + 0.06, sy - 0.09, sy + 0.09, fV0, -27.55, C.louverWhite);
    }
    for (const pv of [-25.25, fV1]) box(fU0 - 0.09, fU0 + 0.09, 0.10, fH, pv - 0.09, pv + 0.09, C.louverWhite);
    // Two pale teal HVAC chillers + two dark equipment boxes inside NE yard (spartan-complex-center.jpg!)
    box(0.4, 4.4, Y_SINK, 2.25, -26.5, -23.7, C.chillerTeal);
    box(5.6, 9.6, Y_SINK, 2.25, -26.5, -23.7, C.chillerTeal);
    box(11.0, 14.2, Y_SINK, 1.85, -26.4, -24.2, C.mechDark);
    box(11.0, 14.2, Y_SINK, 1.55, -24.0, -23.1, C.mechDark);
  }

  // =================================================================================================================
  // 6. SPXE HISTORIC 1930s SPANISH COLONIAL REVIVAL WING (u in [+29.2, +81.0], open hole I) — spartan-complex-east.jpg & LiDAR
  // =================================================================================================================
  // A. 1-Storey Cream-Stucco Base Perimeter covering exact SPXE footprint with OPEN inner courtyard hole I[0..3]!
  const spxeBaseOuter = [
    O[15], O[16], O[17], O[18], O[19], O[20], O[21], O[22], O[23],
  ];
  prism(spxeBaseOuter, Y_SINK, SPXE_EAVE, C.stucco, I);
  // Open courtyard interior inside I[0..3] (u in [59.2, 77.8], v in [-18.77, -11.03]) — spartan-complex-east.jpg
  if (I && I.length === 4) {
    flat(I, 0.02, C.concrete);
    // Green lawn bed & two courtyard trees/planters visible inside the open light-well
    box(61.0, 76.0, 0.02, 0.08, -17.0, -12.8, C.shrub);
    for (const [tu, tv, r] of [[65.2, -14.8, 1.35], [73.4, -15.2, 1.65]]) {
      cyl(tu, 0.06, 2.35, tv, 0.18, C.woodDoor, 6);
      push(new THREE.IcosahedronGeometry(r, 0).scale(1.15, 0.92, 1.05).translate(tu, 3.05, tv), C.hedge);
    }
    // Cloister openings facing into the courtyard along the north (v=-18.77) and south (v=-11.05) inner walls
    for (let wu = 61.5; wu <= 75.5; wu += 3.4) {
      box(wu - 0.85, wu + 0.85, 0.25, 2.85, -18.84, -18.68, C.brownTrim);
      box(wu - 0.72, wu + 0.72, 0.35, 2.75, -18.80, -18.64, C.glassDark, 0.25);
      box(wu - 0.85, wu + 0.85, 1.25, 2.95, -11.12, -10.96, C.brownTrim);
      box(wu - 0.72, wu + 0.72, 1.35, 2.85, -11.16, -11.00, C.glassLight, 0.30);
    }
  }

  // B. SPXE Authentic Roof Massing (verified against spartan-complex-east.jpg & USGS 2020 LiDAR):
  // 1) North 1-Storey Entrance Wing Roof (u = 43.1 .. 81.0, v = -26.85 .. -18.65, LiDAR 3.6-5.3 m)
  //    Sits cleanly below the Wave 9 twin-arch portico gable (eave 4.45 m, ridge 6.95 m) as in ground-entry.jpg!
  gableAlongU(43.1, 81.0, -26.85, -18.65, SPXE_EAVE - 0.08, 5.48, C.stucco, C.tile, 0.42, 2.8);
  // 1b) West & East Courtyard Terracotta Cloister Wings framing open courtyard I (tucked to north wing ridge at v=-22.5 for crisp L/T corners)
  gableAlongV(55.6, 59.3, -22.50, -10.95, SPXE_EAVE - 0.08, 5.35, C.stucco, C.tile, 0.30, 2.8);
  gableAlongV(77.7, 81.0, -22.50, -8.10, SPXE_EAVE - 0.08, 5.45, C.stucco, C.tile, 0.30, 2.8);
  // 2) NW Projecting Gable Wing (O[16..17], u = 29.16 .. 43.15, v = -30.15 .. -12.4, LiDAR 4.9 m eave / 8.15 m ridge)
  box(29.16, 43.15, SPXE_EAVE - 0.05, 4.88, -30.15, -12.4, C.stucco);
  gableAlongV(29.16, 43.15, -30.15, -12.4, 4.82, 8.15, C.stucco, C.tile, 0.36, 2.8);
  // 3) TALL WEST GYMNASIUM HALL — N-S Pitched Terracotta Roof (u = 29.4 .. 49.0, v = -13.6 .. +18.3)
  //    Hipped north (v=-13.6..-10.4) meeting NW wing, gabled south (v=+18.3) facing Paseo (LiDAR 6.9 m eave / 10.95 m ridge!)
  box(29.4, 49.0, SPXE_EAVE - 0.08, SPXE_GYM_EAVE, -13.6, 18.3, C.stucco);
  hipNorthGableSouthAlongV(29.4, 49.0, -13.6, 18.3, -10.4, SPXE_GYM_EAVE - 0.05, SPXE_GYM_RIDGE, C.stucco, C.tile, 0.45, 3.0);
  // South gable pediment details on West Gym (v = +18.3, spartan-complex-east.jpg): oculus + 5 upper attic windows
  box(29.35, 49.05, SPXE_GYM_EAVE - 0.16, SPXE_GYM_EAVE + 0.04, 18.22, 18.42, C.stucco);
  oculusOnV(39.2, 9.35, 18.30, 0.72, 1);
  for (const wu of [33.6, 36.4, 39.2, 42.0, 44.8]) {
    box(wu - 0.62, wu + 0.62, 7.22, 8.20, 18.24, 18.38, C.brownTrim);
    box(wu - 0.50, wu + 0.50, 7.32, 8.10, 18.28, 18.42, C.glassLight, 0.35);
  }
  // 1-Storey Flat-Roofed South Apron in front of West Gym south gable (u = 29.4 .. 49.1, v = +18.2 .. +21.93, LiDAR 4.9 m)
  box(29.4, 49.1, SPXE_EAVE - 0.05, 4.92, 18.2, 21.93, C.stucco);
  box(29.85, 48.70, 4.90, 4.98, 18.55, 21.48, C.roofFlat);
  box(29.38, 49.12, 4.90, 5.18, 21.48, 21.95, C.stucco); // south parapet
  box(29.38, 29.86, 4.90, 5.18, 18.20, 21.95, C.stucco); // west parapet
  box(48.68, 49.12, 4.90, 5.18, 18.20, 21.95, C.stucco); // east parapet
  // 4) WIDE MIDDLE FLAT GREY ROOF & COURTYARD-SOUTH DECK (u = 43.1 .. 78.4, spartan-complex-east.jpg & LiDAR!)
  //    a) NW-to-courtyard flat grey roof (u = 43.1 .. 55.7, v = -18.75 .. -10.95, LiDAR 4.8-5.0 m)
  box(43.1, 55.7, SPXE_EAVE - 0.05, 4.86, -18.75, -10.95, C.stucco);
  box(43.4, 55.4, 4.84, 4.92, -18.40, -11.20, C.roofFlat);
  //    b) Center-west flat grey roof (u = 49.0 .. 56.8, v = -11.0 .. +14.5, LiDAR 5.2-5.4 m)
  box(49.0, 56.8, SPXE_EAVE - 0.05, 5.18, -11.0, 14.5, C.stucco);
  box(49.3, 56.4, 5.16, 5.24, -10.7, 14.2, C.roofFlat);
  //    c) Center-east & south flat grey roof (u = 56.8 .. 63.7, v = -11.0 .. +21.93 & u = 49.0 .. 56.8, v = +14.5 .. +21.93, LiDAR 4.0-4.2 m)
  box(49.0, 63.7, SPXE_EAVE - 0.05, 4.08, 14.5, 21.93, C.stucco);
  box(56.8, 63.7, SPXE_EAVE - 0.05, 4.08, -11.0, 14.5, C.stucco);
  box(49.4, 63.3, 4.06, 4.14, 14.8, 21.48, C.roofFlat);
  box(57.1, 63.3, 4.06, 4.14, -10.7, 14.8, C.roofFlat);
  box(49.0, 63.7, 4.06, 4.44, 21.48, 21.95, C.stucco); // crisp cream south Paseo parapet
  //    d) Courtyard-south white-parapet flat grey deck (u = 59.2 .. 78.4, v = -11.05 .. -4.2, LiDAR 5.2-5.5 m)
  box(59.2, 78.4, SPXE_EAVE - 0.05, 5.18, -11.05, -4.2, C.stucco);
  box(59.65, 77.90, 5.16, 5.24, -10.60, -4.55, C.roofFlat);
  box(59.20, 78.42, 5.16, 5.46, -11.08, -10.62, C.stucco); // north parapet facing open courtyard
  box(77.92, 78.42, 5.16, 5.46, -11.08, -4.20, C.stucco);  // east parapet facing SWC walkway
  // 5) LONG EAST PITCHED TERRACOTTA WING facing SWC (u = 63.6 .. 78.48, v = -4.2 .. +21.93, LiDAR 5.2 m eave / 8.7 m ridge!)
  box(63.6, 78.48, SPXE_EAVE - 0.05, 5.22, -4.2, 21.93, C.stucco);
  gableAlongV(63.6, 78.48, -4.2, 21.93, 5.18, 8.70, C.stucco, C.tile, 0.42, 3.0);
  // Small circular medallion/vent high in East Wing south gable (spartan-complex-east.jpg)
  oculusOnV(71.05, 6.95, 21.94, 0.50, 1);
  // Clerestory window row along West eave wall of East Wing overlooking the flat grey middle roof (spartan-complex-east.jpg)
  for (let wv = -2.0; wv <= 18.0; wv += 3.3) {
    box(63.50, 63.68, 4.18, 4.96, wv - 0.85, wv + 0.85, C.oliveFrame);
    box(63.46, 63.62, 4.26, 4.88, wv - 0.75, wv + 0.75, C.glassLight, 0.35);
  }

  // C. ICONIC NORTH TWIN-ARCH MISSION ENTRANCE PORTICO (u = 63.4 .. 70.6, center u = 67.0, verified vs SPXC/ground-entry.jpg)
  {
    const uC = 67.0, pU0 = 63.4, pU1 = 70.6, vWall = -26.80, vPort = -28.25;
    // Projecting cream-stucco gabled portico outer piers & upper pediment wall (open recessed arcade behind arches!)
    box(pU0, pU0 + 1.05, Y_SINK, 4.45, vPort, vWall + 0.2, C.porticoStucco);      // west pier (viewer's right)
    box(pU1 - 1.05, pU1, Y_SINK, 4.45, vPort, vWall + 0.2, C.porticoStucco);      // east pier (viewer's left)
    box(pU0, pU1, 3.80, 4.48, vPort, vWall + 0.2, C.porticoStucco);               // arch spandrel header
    // Curved stucco spandrel fill between twin semicircular arches above central column capital
    box(uC - 0.30, uC + 0.30, 2.75, 3.85, vPort, vPort + 0.42, C.porticoStucco);
    // Crisp molded horizontal white impost caps & base plinths on outer piers (ground-entry.jpg)
    for (const [pu0, pu1] of [[pU0 - 0.04, pU0 + 1.12], [pU1 - 1.12, pU1 + 0.04]]) {
      box(pu0, pu1, 0.16, 0.34, vPort - 0.08, vPort + 0.42, C.archTrim);
      box(pu0 + 0.65 * (pu0 < uC ? 1 : 0), pu1 - 0.65 * (pu0 > uC ? 1 : 0), 2.52, 2.66, vPort - 0.12, vPort + 0.44, C.archTrim);
    }
    // Slender round cream Tuscan/Doric central column between the twin arches (ground-entry.jpg!)
    cyl(uC, 0.28, 2.50, vPort + 0.20, 0.17, C.archTrim, 12, 0.155);               // tapered shaft
    cyl(uC, 0.16, 0.29, vPort + 0.20, 0.24, C.archTrim, 12, 0.21);                // molded column base
    cyl(uC, 2.48, 2.62, vPort + 0.20, 0.16, C.archTrim, 12, 0.24);                // echinus capital
    box(uC - 0.25, uC + 0.25, 2.60, 2.72, vPort - 0.06, vPort + 0.44, C.archTrim);// abacus block
    // Portico gabled terracotta barrel-tile roof + terracotta diagonal-lattice oculus (ground-entry.jpg)
    gableAlongV(pU0, pU1, vPort, vWall + 2.2, 4.45, 6.95, C.porticoStucco, C.tile, 0.34, 1.8);
    oculusOnV(uC, 5.42, vPort - 0.02, 0.58, -1, true);
    // Raised white "SPARTAN COMPLEX" block lettering centered above the twin arches (ground-entry.jpg!)
    textOnV('SPARTAN COMPLEX', uC, 4.05, vPort - 0.03, 0.27, C.letter, 0.25, -1);

    // Twin Semicircular White-Molded Arches over Recessed Paired Dark-Wood Double Doors & Arched Fanlights (ground-entry.jpg)
    const archCenters = [uC - 1.32, uC + 1.32];
    const archR = 1.24, springY = 2.60;
    for (const au of archCenters) {
      // Shaded recessed doorway backing (trimmed cleanly inside the arch opening) + true semicircular fanlight
      box(au - 1.02, au + 1.02, Y_SINK, 2.52, vWall - 0.04, vWall + 0.16, C.doorDark);
      const fanShape = new THREE.Shape();
      fanShape.absarc(au, 2.48, 0.98, 0, Math.PI, false);
      fanShape.closePath();
      const fanG = new THREE.ExtrudeGeometry(fanShape, { depth: 0.14, bevelEnabled: false, curveSegments: 12 });
      fanG.translate(0, 0, vWall - 0.10);
      push(fanG, C.glassDark, 0.35);
      // Fanlight transom bar + vertical & horizontal iron security grille bars inside the semicircle
      box(au - 0.99, au + 0.99, 2.42, 2.52, vWall - 0.15, vWall - 0.02, C.lanternBlack);
      box(au - 0.86, au + 0.86, 2.86, 2.91, vWall - 0.15, vWall - 0.08, C.lanternBlack);
      for (let gu = au - 0.72; gu <= au + 0.73; gu += 0.24) {
        const gh = Math.sqrt(Math.max(0.04, 0.95 * 0.95 - (gu - au) * (gu - au)));
        box(gu - 0.018, gu + 0.018, 2.48, 2.48 + gh, vWall - 0.15, vWall - 0.08, C.lanternBlack);
      }
      // Paired warm medium-brown paneled wood double doors (2 leaves per arch) with upper glass panes & muntins
      for (const side of [-1, 1]) {
        const du0 = side < 0 ? au - 0.94 : au + 0.03;
        const du1 = side < 0 ? au - 0.03 : au + 0.94;
        const dm = (du0 + du1) / 2;
        box(du0, du1, 0.16, 2.42, vWall - 0.12, vWall - 0.02, C.woodDoorWarm);
        // Upper multi-pane recessed glass lite on each door leaf
        box(du0 + 0.14, du1 - 0.14, 1.38, 2.18, vWall - 0.15, vWall - 0.08, C.glassDark, 0.45);
        box(dm - 0.02, dm + 0.02, 1.38, 2.18, vWall - 0.16, vWall - 0.10, C.woodDoor);
        box(du0 + 0.14, du1 - 0.14, 1.76, 1.80, vWall - 0.16, vWall - 0.10, C.woodDoor);
        // Dark vertical door pull handle near center meeting stile
        const hu = side < 0 ? du1 - 0.10 : du0 + 0.10;
        box(hu - 0.022, hu + 0.022, 0.95, 1.28, vWall - 0.18, vWall - 0.11, C.lanternBlack);
      }
      // Smooth 14-segment semicircular white-molded architrave ring (ground-entry.jpg)
      const segs = 14;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI, a1 = ((i + 1) / segs) * Math.PI;
        const am = (a0 + a1) / 2;
        const segLen = archR * (a1 - a0) + 0.04;
        const g = new THREE.BoxGeometry(segLen, 0.22, 0.18);
        g.rotateZ(am - Math.PI / 2).translate(au + Math.cos(am) * archR, springY + Math.sin(am) * archR, vPort - 0.06);
        push(g, C.archTrim);
      }
      // Outer jamb molding down outer side of each arch
      const outerU = au < uC ? au - archR : au + archR;
      box(outerU - 0.09, outerU + 0.09, 0.16, springY + 0.05, vPort - 0.11, vPort + 0.06, C.archTrim);
    }
    // Flanking black wrought-iron carriage wall lanterns on scrolled brackets (ground-entry.jpg)
    for (const su of [pU0 + 0.50, pU1 - 0.50]) {
      box(su - 0.04, su + 0.04, 2.35, 2.68, vPort - 0.14, vPort + 0.02, C.lanternBlack); // bracket
      box(su - 0.16, su + 0.16, 2.72, 2.86, vPort - 0.34, vPort - 0.04, C.lanternBlack); // lantern hood
      box(su - 0.12, su + 0.12, 2.36, 2.74, vPort - 0.30, vPort - 0.08, C.lightWarm, 0.80); // glass lantern body
      box(su - 0.13, su + 0.13, 2.28, 2.38, vPort - 0.31, vPort - 0.07, C.lanternBlack); // lantern base
    }
    // Small silver-grey "SPX-SPARTAN COMPLEX" wall plaque on viewer's left (+u) pier & blue sign on viewer's right (-u) pier
    box(pU1 - 0.88, pU1 - 0.18, 1.88, 2.08, vPort - 0.06, vPort + 0.02, C.plaqueGrey);
    box(pU0 + 0.22, pU0 + 0.72, 1.55, 1.98, vPort - 0.06, vPort + 0.02, C.signBlue);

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
    // West facade of NW wing facing SPXC service alley (u = 29.16, v = -28.0 .. -17.5, spartan-complex-center.jpg)
    for (const wv of [-26.8, -23.4, -20.0]) {
      box(29.06, 29.22, 1.55, 3.65, wv - 0.85, wv + 0.85, C.brownTrim);
      box(29.02, 29.14, 1.65, 3.55, wv - 0.74, wv + 0.74, C.glassLight, 0.35);
      box(29.00, 29.10, 1.65, 3.55, wv - 0.04, wv + 0.04, C.mullion);
    }
    // Lush dark foundation shrubs along base (Photo #10)
    for (let su = 30.2; su <= 42.2; su += 2.0) {
      push(new THREE.IcosahedronGeometry(0.62, 0).scale(1.25, 0.72, 1.0).translate(su, 0.55, vW - 0.85), C.hedge);
    }
  }

  // F. SE Projecting Gable Bay facing Paseo (next to Student Wellness Center, u = 63.6 .. 78.48, v = +21.93, Photo #6!)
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

  // G. South SPXE Paseo Wall under West Gym Apron & Middle Flat Roof (u = +29.4 .. +63.6, v = +21.93, spartan-complex-east.jpg)
  {
    const vS = 21.94;
    // Crisp stepped cream parapet coping bands (5.18 m under West Gym apron, 4.44 m across flat middle roof)
    box(29.35, 49.15, 5.02, 5.22, vS - 0.04, vS + 0.18, C.taupe);
    box(49.05, 63.65, 4.28, 4.48, vS - 0.04, vS + 0.18, C.taupe);
    // Exterior white concrete entrance stair & recessed double doors under SW corner of West Gym (spartan-complex-east.jpg!)
    box(31.2, 33.9, 0.72, 3.25, vS - 0.06, vS + 0.12, C.brownTrim);
    box(31.35, 33.75, 0.72, 3.10, vS + 0.04, vS + 0.16, C.woodDoor);
    box(31.35, 33.75, 2.48, 3.04, vS + 0.08, vS + 0.19, C.glassDark, 0.30); // door transom
    box(32.51, 32.59, 0.72, 3.10, vS + 0.08, vS + 0.20, C.brownTrim);        // center meeting stile
    box(31.35, 33.75, 2.42, 2.50, vS + 0.08, vS + 0.20, C.brownTrim);        // transom bar
    box(30.9, 34.2, Y_SINK, 0.72, vS + 0.02, vS + 1.15, C.concrete); // landing
    for (let s = 0; s < 4; s++) {
      box(31.1, 34.0, Y_SINK, 0.56 - s * 0.15, vS + 1.15 + s * 0.34, vS + 1.50 + s * 0.34, C.concrete);
    }
    for (const cu of [30.92, 34.18]) {
      box(cu - 0.14, cu + 0.14, Y_SINK, 1.28, vS + 0.04, vS + 2.48, C.stucco); // white cheek walls
    }
    // Rhythmic dark-brown-trimmed horizontal casement windows along south wall
    for (let wu = 37.0; wu <= 61.2; wu += 4.6) {
      box(wu - 1.25, wu + 1.25, 2.05, 3.30, vS - 0.04, vS + 0.10, C.brownTrim);
      box(wu - 1.14, wu + 1.14, 2.15, 3.20, vS + 0.02, vS + 0.14, C.glass, 0.35);
      box(wu - 0.04, wu + 0.04, 2.15, 3.20, vS + 0.08, vS + 0.16, C.mullion);
    }
    // Lush continuous mixed green & reddish-bronze Paseo shrub bed (gap kept clear for SW entrance stair!)
    for (let su = 35.4; su <= 62.6; su += 2.3) {
      const colS = Math.sin(su * 1.4) > 0.22 ? C.russet : (Math.cos(su * 2.1) > 0 ? C.shrub : C.hedge);
      push(new THREE.IcosahedronGeometry(0.68, 0).scale(1.35, 0.70, 1.15).translate(su, 0.55, vS + 1.25), colS);
    }
  }

  // H. East SPXE Facade facing Student Wellness Center (u = 78.48 / 81.0, v = -26.8 .. +21.9)
  {
    // Windows on low north-east courtyard wing (u = 81.0, v = -25.0 .. -9.5)
    box(80.92, 81.14, SPXE_EAVE - 0.24, SPXE_EAVE + 0.02, -26.85, -8.10, C.brownTrim);
    for (let wv = -24.0; wv <= -11.0; wv += 4.2) {
      box(80.92, 81.10, 1.35, 3.05, wv - 0.72, wv + 0.72, C.brownTrim);
      box(80.98, 81.14, 1.45, 2.95, wv - 0.62, wv + 0.62, C.glassLight, 0.35);
    }
    // Continuous dark-brown eave fascia & rhythmic windows along full length of East Wing facing SWC (u = 78.48, v = -4.2 .. +21.9)
    box(78.40, 78.64, 5.02, 5.24, -4.25, 21.95, C.brownTrim);
    for (let wv = -2.2; wv <= 18.8; wv += 4.2) {
      box(78.40, 78.58, 1.55, 3.45, wv - 0.85, wv + 0.85, C.brownTrim);
      box(78.46, 78.62, 1.65, 3.35, wv - 0.75, wv + 0.75, C.glassLight, 0.35);
      box(78.50, 78.64, 1.65, 3.35, wv - 0.04, wv + 0.04, C.mullion);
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
      if (y < y0 + SIDE_H - 0.3 || y > y0 + BRIDGE_S_H + 0.7) return false;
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
