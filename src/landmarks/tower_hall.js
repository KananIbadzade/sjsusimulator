// landmarks/tower_hall.js: San José State University — Tower Hall (TH) & Morris Dailey Auditorium (MDA)
// OSM id: w25774628 (1910 Spanish Colonial Revival landmark, designed by Sellon & Hemmings).
//
// Aligned directly to building.rings[0] in rotated local (u, y, v) coordinates:
//   -u = WSW (front entrance & Tower Lawn / 4th St)
//   +u = ENE (Morris Dailey Auditorium & East stage wing toward campus interior)
//   -v = NNW (Bell Tower corner & North wing toward Spartan Rose Garden)
//   +v = SSE (South buttressed auditorium pavilion toward Tower Lawn South)
// Single merged BufferGeometry using the shared solidMaterial() (1 draw call, well under 20k tris).

export default function towerHall({ THREE, building, palette, paint, mergeGeometries, material }) {
  const outer = building.rings[0];
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = building.base;

  // Compute dominant building axis angle (mod 90 deg) from the longest footprint edges.
  let sumW = 0, sumA = 0;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L > 12) {
      let deg = Math.atan2(dz, dx) * 180 / Math.PI;
      deg = ((deg + 45) % 90 + 90) % 90 - 45;
      sumA += deg * L; sumW += L;
    }
  }
  const theta = (sumW > 0 ? sumA / sumW : -30.854) * Math.PI / 180;

  // Palette (matched to real ground-level photos of Tower Hall & DESIGN.md natural daylight look)
  const STUCCO      = palette.wallHeritage || '#eadfce'; // warm California sandstone stucco
  const STUCCO_WARM = '#ddd2be';                         // buttresses, pilasters, recessed gables
  const STUCCO_DARK = '#c4b9a4';                         // corbels, stone sills, deep trim
  const BRICK       = '#9b4331';                         // signature terracotta-red brick bands & arches
  const BRICK_LITE  = '#b3553c';                         // lighter brick step/arch accents
  const TILE        = palette.roofPitched || '#b85a3a';  // mission clay terracotta roof tiles
  const TILE_BRIGHT = '#c8603c';                         // sunlit clay tile slopes
  const TILE_DARK   = '#8f3f26';                         // roof soffits, eaves, ridge caps
  const SAGE_TILE   = '#617767';                         // polychrome sage-green geometric tile accents
  const CREAM_TRIM  = '#f2ece0';                         // medallions, window mullions, trim lines
  const GLASS       = '#2d3d4a';                         // deep cool architectural window glass
  const RECESS      = '#201c19';                         // shadowed vestibules, belfry slits, louvers
  const WOOD        = '#8c592e';                         // warm oak main arched doors & loggia railing
  const FLAT_ROOF   = '#c6c0b4';                         // pale auditorium flat roof deck

  const parts = [];
  const push = (g, col) => parts.push(paint(g, col, col === GLASS ? 0.58 : 0));

  // Axis-aligned box in local (u, y, v) where X = u, Y = y, Z = v; bottom sits at yBot.
  const box = (u0, u1, yBot, yTop, v0, v1, col) => {
    const du = u1 - u0, dy = yTop - yBot, dv = v1 - v0;
    if (du <= 0 || dy <= 0 || dv <= 0) return;
    push(new THREE.BoxGeometry(du, dy, dv).translate((u0 + u1) / 2, (yBot + yTop) / 2, (v0 + v1) / 2), col);
  };

  // Truncated rectangular pyramid (hipped roof volume or tapered base), bottom at yBot, top at yTop.
  // Counter-clockwise winding viewed from outside in Three.js right-handed (X=u, Y=y, Z=v) space.
  function frustum(u0, u1, v0, v1, tu0, tu1, tv0, tv1, yBot, yTop, col) {
    const p = [
      [u0, yBot, v0], [u1, yBot, v0], [u1, yBot, v1], [u0, yBot, v1], // 0..3 bottom
      [tu0, yTop, tv0], [tu1, yTop, tv0], [tu1, yTop, tv1], [tu0, yTop, tv1], // 4..7 top
    ];
    const quads = [
      [0, 4, 5, 1], // -v slope (outward: -v, +y)
      [1, 5, 6, 2], // +u slope (outward: +u, +y)
      [2, 6, 7, 3], // +v slope (outward: +v, +y)
      [3, 7, 4, 0], // -u slope (outward: -u, +y)
      [4, 7, 6, 5], // top      (outward: +y)
      [0, 1, 2, 3], // bottom   (outward: -y)
    ];
    const verts = [];
    for (const [a, b, c, d] of quads) {
      verts.push(...p[a], ...p[b], ...p[c], ...p[a], ...p[c], ...p[d]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    push(g, col);
  }

  // Extrude a 2D shape in (x, y) along depth d, then orient onto a plane.
  // axis = 'v' -> shape lies in (u, y) plane extruded along +v from vStart to vStart+d.
  // axis = 'u' -> shape lies in (v, y) plane extruded along +u from uStart to uStart+d.
  function extrudeProfile(pts2d, start, depth, axis, col) {
    const shape = new THREE.Shape();
    shape.moveTo(pts2d[0][0], pts2d[0][1]);
    for (let i = 1; i < pts2d.length; i++) shape.lineTo(pts2d[i][0], pts2d[i][1]);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
    if (axis === 'v') {
      g.translate(0, 0, start);
    } else {
      // rotateY(+PI/2): local x -> -z, local z -> +x. Map pts2d x as -v so v maps accurately!
      g.rotateY(Math.PI / 2);
      g.translate(start, 0, 0);
    }
    push(g, col);
  }

  // Helper: pitched gable roof with ridge along `ridgeAxis` ('u' or 'v').
  // Builds both sloping tile slabs with thickness `thick` and optional ridge cap.
  function gableRoof(u0, u1, v0, v1, yEave, yPeak, ridgeAxis, thick = 0.24, col = TILE_BRIGHT) {
    if (ridgeAxis === 'u') {
      // Ridge runs along u at vMid = (v0+v1)/2; slopes face -v and +v
      const vm = (v0 + v1) / 2;
      const pts = [
        [-v0, yEave], [-vm, yPeak], [-v1, yEave],
        [-v1, yEave - thick], [-vm, yPeak - thick], [-v0, yEave - thick],
      ];
      extrudeProfile(pts, u0, u1 - u0, 'u', col);
      // Ridge cap
      box(u0 - 0.05, u1 + 0.05, yPeak - 0.04, yPeak + 0.16, vm - 0.18, vm + 0.18, TILE_DARK);
    } else {
      // Ridge runs along v at uMid = (u0+u1)/2; slopes face -u and +u
      const um = (u0 + u1) / 2;
      const pts = [
        [u0, yEave], [um, yPeak], [u1, yEave],
        [u1, yEave - thick], [um, yPeak - thick], [u0, yEave - thick],
      ];
      extrudeProfile(pts, v0, v1 - v0, 'v', col);
      box(um - 0.18, um + 0.18, yPeak - 0.04, yPeak + 0.16, v0 - 0.05, v1 + 0.05, TILE_DARK);
    }
  }

  // Helper: gable wall triangle filling under a gable roof.
  function gableTriangle(pos, span0, span1, yBase, yPeak, thick, axis, col) {
    const mid = (span0 + span1) / 2;
    if (axis === 'v') {
      // Faces +/-v, spans u in [span0, span1], thickness along v starting at pos
      extrudeProfile([[span0, yBase], [span1, yBase], [mid, yPeak]], pos, thick, 'v', col);
    } else {
      // Faces +/-u, spans v in [span0, span1], thickness along u starting at pos
      extrudeProfile([[-span0, yBase], [-span1, yBase], [-mid, yPeak]], pos, thick, 'u', col);
    }
  }

  // Helper: arched window mounted proud on a wall face.
  // face: '-u' | '+u' | '-v' | '+v'
  // wallCoord: wall plane coordinate; center: position along wall; yBot: sill; w: total width; h: total height (incl arch)
  function archedWindow(face, wallCoord, center, yBot, w, h, opts = {}) {
    const {
      brickArch = true,
      mullion = true,
      glassCol = GLASS,
      trimCol = BRICK,
      sill = true,
      archDepth = 0.08,
      seg = 8,
    } = opts;
    const r = w / 2;
    const spring = Math.max(yBot + 0.2, yBot + h - r);

    // Build arched shape in local (x, y)
    const mkArch = (rad, bot, sp, depth) => {
      const sh = new THREE.Shape();
      sh.moveTo(-rad, bot);
      sh.lineTo(rad, bot);
      sh.lineTo(rad, sp);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI;
        sh.lineTo(Math.cos(a) * rad, sp + Math.sin(a) * rad);
      }
      sh.closePath();
      return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
    };

    const place = (g, offsetOut, depth, col) => {
      if (face === '-u') {
        g.rotateY(-Math.PI / 2);
        g.translate(wallCoord - offsetOut, 0, center);
      } else if (face === '+u') {
        g.rotateY(Math.PI / 2);
        g.translate(wallCoord + offsetOut, 0, center);
      } else if (face === '-v') {
        g.rotateY(Math.PI);
        g.translate(center, 0, wallCoord - offsetOut);
      } else {
        g.translate(center, 0, wallCoord + offsetOut);
      }
      push(g, col);
    };

    // Brick arch hood surround (slightly proud, behind glass frame)
    if (brickArch) {
      const bw = r + 0.20;
      const gBrick = mkArch(bw, yBot - 0.05, spring, archDepth * 0.7);
      place(gBrick, 0.01, archDepth * 0.7, trimCol);
    }

    // Dark recessed glass pane (proud of brick surround)
    const gGlass = mkArch(r, yBot, spring, 0.05);
    place(gGlass, archDepth * 0.72, 0.05, glassCol);

    // Cream mullions (vertical center bar + spring transom bar)
    if (mullion) {
      const mOut = archDepth * 0.72 + 0.055;
      const mBar = (x0m, x1m, y0m, y1m) => {
        const bg = new THREE.BoxGeometry(x1m - x0m, y1m - y0m, 0.04)
          .translate((x0m + x1m) / 2, (y0m + y1m) / 2, 0.02);
        place(bg, mOut, 0.04, CREAM_TRIM);
      };
      mBar(-0.04, 0.04, yBot, spring + r * 0.85);
      mBar(-r * 0.92, r * 0.92, spring - 0.04, spring + 0.04);
    }

    // Proud stone/brick sill
    if (sill) {
      const sg = new THREE.BoxGeometry(w + 0.34, 0.14, 0.16).translate(0, yBot - 0.07, 0.08);
      place(sg, 0.02, 0.16, STUCCO_DARK);
    }
  }

  // Helper: sloped stucco wall buttress mounted against a face ('-u', '+u', '-v', '+v')
  function buttress(face, wallCoord, center, yBot, ySlopeStart, yTop, width, projBot, projTop, col = STUCCO_WARM) {
    const hw = width / 2;
    if (face === '+v') {
      // Projects toward +v; profile in (v, y), extruded along u
      const pts = [
        [-wallCoord, yBot], [-(wallCoord + projBot), yBot],
        [-(wallCoord + projBot), ySlopeStart], [-(wallCoord + projTop), yTop],
        [-wallCoord, yTop],
      ];
      extrudeProfile(pts, center - hw, width, 'u', col);
    } else if (face === '-v') {
      const pts = [
        [-wallCoord, yBot], [-(wallCoord - projBot), yBot],
        [-(wallCoord - projBot), ySlopeStart], [-(wallCoord - projTop), yTop],
        [-wallCoord, yTop],
      ];
      extrudeProfile(pts, center - hw, width, 'u', col);
    } else if (face === '-u') {
      const pts = [
        [wallCoord, yBot], [wallCoord - projBot, yBot],
        [wallCoord - projBot, ySlopeStart], [wallCoord - projTop, yTop],
        [wallCoord, yTop],
      ];
      extrudeProfile(pts, center - hw, width, 'v', col);
    } else {
      const pts = [
        [wallCoord, yBot], [wallCoord + projBot, yBot],
        [wallCoord + projBot, ySlopeStart], [wallCoord + projTop, yTop],
        [wallCoord, yTop],
      ];
      extrudeProfile(pts, center - hw, width, 'v', col);
    }
  }

  // =========================================================================
  // 1. ICONIC 1910 BELL TOWER (NW corner: u in [-21.2, -12.6], v in [-20.5, -13.7])
  //    Height: ~31.8 m (real 105 ft). Steep terracotta roof between two steep
  //    stucco parapet gables (-v and +v), arched eyebrow hoods & Juliet balconies
  //    on -u and +u, corner flared buttresses & octagonal corner piers.
  // =========================================================================
  const tu0 = -21.1, tu1 = -12.7, tv0 = -20.3, tv1 = -13.9;
  const tum = (tu0 + tu1) / 2, tvm = (tv0 + tv1) / 2;

  // Deep sunk plinth + decorative brick base course
  box(tu0 - 0.55, tu1 + 0.45, -0.8, 1.35, tv0 - 0.55, tv1 + 0.45, BRICK);
  box(tu0 - 0.60, tu1 + 0.50, 1.25, 1.48, tv0 - 0.60, tv1 + 0.50, STUCCO_DARK);

  // Main tower stucco shaft (rises to belfry eave at y = 23.6 m)
  box(tu0, tu1, 1.35, 23.6, tv0, tv1, STUCCO);

  // Decorative brick horizontal base-tier band around lower tower (y = 4.3 .. 5.45)
  box(tu0 - 0.08, tu1 + 0.08, 4.3, 5.45, tv0 - 0.08, tv1 + 0.08, BRICK);
  // Subtle cream/sage inlay accents on the brick band
  for (let i = -1; i <= 1; i++) {
    box(tu0 - 0.12, tu0 - 0.06, 4.55, 5.20, tvm + i * 1.45 - 0.25, tvm + i * 1.45 + 0.25, SAGE_TILE);
    box(tum + i * 1.9 - 0.28, tum + i * 1.9 + 0.28, 4.55, 5.20, tv0 - 0.12, tv0 - 0.06, SAGE_TILE);
  }

  // Four corner flared base buttresses + engaged vertical corner piers + corbel ears + pinnacles
  const corners = [
    [tu0, tv0, -1, -1], [tu1, tv0, 1, -1],
    [tu0, tv1, -1, 1],  [tu1, tv1, 1, 1],
  ];
  for (const [cu, cv, su, sv] of corners) {
    // Lower flared haunch (y = -0.8 .. 7.4) with sloped shoulder
    frustum(
      cu + (su < 0 ? -0.65 : -0.85), cu + (su < 0 ? 0.85 : 0.65),
      cv + (sv < 0 ? -0.65 : -0.85), cv + (sv < 0 ? 0.85 : 0.65),
      cu + (su < 0 ? -0.25 : -0.80), cu + (su < 0 ? 0.80 : 0.25),
      cv + (sv < 0 ? -0.25 : -0.80), cv + (sv < 0 ? 0.80 : 0.25),
      5.2, 7.6, STUCCO_WARM
    );
    box(
      cu + (su < 0 ? -0.65 : -0.85), cu + (su < 0 ? 0.85 : 0.65),
      1.35, 5.2,
      cv + (sv < 0 ? -0.65 : -0.85), cv + (sv < 0 ? 0.85 : 0.65),
      STUCCO_WARM
    );
    // Brick collar wrapping the flared haunch
    box(
      cu + (su < 0 ? -0.71 : -0.90), cu + (su < 0 ? 0.90 : 0.71),
      4.25, 5.35,
      cv + (sv < 0 ? -0.71 : -0.90), cv + (sv < 0 ? 0.90 : 0.71),
      BRICK
    );
    // Engaged tall vertical corner pier shaft (y = 7.2 .. 24.8)
    box(
      cu + (su < 0 ? -0.32 : -0.78), cu + (su < 0 ? 0.78 : 0.32),
      7.2, 24.8,
      cv + (sv < 0 ? -0.32 : -0.78), cv + (sv < 0 ? 0.78 : 0.32),
      STUCCO_WARM
    );
    // Signature projecting corbel brackets ("ears") on the outer corner shaft faces
    for (const cy of [16.8, 19.8]) {
      box(
        cu + (su < 0 ? -0.58 : -0.70), cu + (su < 0 ? 0.70 : 0.58),
        cy, cy + 0.55,
        cv + (sv < 0 ? -0.58 : -0.70), cv + (sv < 0 ? 0.70 : 0.58),
        STUCCO_DARK
      );
    }
    // Brick band near top of corner pier (y = 22.0 .. 23.2)
    box(
      cu + (su < 0 ? -0.36 : -0.82), cu + (su < 0 ? 0.82 : 0.36),
      22.0, 23.2,
      cv + (sv < 0 ? -0.36 : -0.82), cv + (sv < 0 ? 0.82 : 0.36),
      BRICK
    );
    // Octagonal corner pinnacle turret cap (y = 23.6 .. 25.6)
    const pin = new THREE.CylinderGeometry(0.42, 0.48, 2.0, 8)
      .translate(cu + su * 0.08, 24.6, cv + sv * 0.08);
    push(pin, STUCCO_WARM);
    const cap = new THREE.SphereGeometry(0.44, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2)
      .translate(cu + su * 0.08, 25.55, cv + sv * 0.08);
    push(cap, STUCCO_DARK);
  }

  // Lower 3-bay brick-framed vertical window composition on West (-u) and North (-v) faces
  // West (-u) face: 3 narrow vertical bays centered on tvm
  box(tu0 - 0.14, tu0, 1.4, 8.9, tvm - 1.95, tvm + 1.95, BRICK);
  for (const dv of [-1.25, 0, 1.25]) {
    // Ground floor rectangular dark window
    box(tu0 - 0.19, tu0 - 0.13, 1.55, 4.05, tvm + dv - 0.36, tvm + dv + 0.36, GLASS);
    box(tu0 - 0.21, tu0 - 0.17, 3.35, 3.45, tvm + dv - 0.36, tvm + dv + 0.36, CREAM_TRIM);
    // Decorative sage/cream tile spandrel between ground and upper window
    box(tu0 - 0.18, tu0 - 0.13, 4.35, 5.15, tvm + dv - 0.32, tvm + dv + 0.32, CREAM_TRIM);
    box(tu0 - 0.20, tu0 - 0.16, 4.50, 5.00, tvm + dv - 0.20, tvm + dv + 0.20, SAGE_TILE);
    // Second floor low-arched tall window
    archedWindow('-u', tu0 - 0.12, tvm + dv, 5.55, 0.72, 3.05, { brickArch: false, sill: false });
  }
  // North (-v) face: matching 3-bay lower brick window group centered on tum
  box(tum - 2.15, tum + 2.15, 1.4, 8.9, tv0 - 0.14, tv0, BRICK);
  for (const du of [-1.35, 0, 1.35]) {
    box(tum + du - 0.38, tum + du + 0.38, 1.55, 4.05, tv0 - 0.19, tv0 - 0.13, GLASS);
    box(tum + du - 0.32, tum + du + 0.32, 4.35, 5.15, tv0 - 0.18, tv0 - 0.13, CREAM_TRIM);
    archedWindow('-v', tv0 - 0.12, tum + du, 5.55, 0.74, 3.05, { brickArch: false, sill: false });
  }

  // Upper Belfry continuous polychrome brick frieze band wrapping all 4 faces (y = 21.6 .. 23.0)
  box(tu0 - 0.08, tu1 + 0.08, 21.7, 23.0, tv0 - 0.08, tv1 + 0.08, BRICK);
  box(tu0 - 0.12, tu1 + 0.12, 22.05, 22.65, tv0 - 0.12, tv1 + 0.12, SAGE_TILE);

  // Steep Triangular Stucco Parapet Gables on North (-v) and South (+v) faces (peak y = 31.8 m!)
  const gableTop = 31.8;
  const gableEave = 23.5;
  gableTriangle(tv0 - 0.05, tu0, tu1, gableEave, gableTop, 0.56, 'v', STUCCO);
  gableTriangle(tv1 - 0.51, tu0, tu1, gableEave, gableTop, 0.56, 'v', STUCCO);
  // Subtle coping trim along the raking edges of both steep gables
  for (const gv of [tv0 - 0.08, tv1 - 0.53]) {
    const pts = [
      [tu0 - 0.06, gableEave], [tum, gableTop + 0.18], [tu1 + 0.06, gableEave],
      [tu1 - 0.18, gableEave], [tum, gableTop - 0.22], [tu0 + 0.18, gableEave],
    ];
    extrudeProfile(pts, gv, 0.62, 'v', STUCCO_WARM);
  }

  // Steep Pitched Terracotta Tile Roof recessed cleanly inside the two stucco parapet gables
  gableRoof(tu0 + 0.08, tu1 - 0.08, tv0 + 0.54, tv1 - 0.54, 23.55, 31.05, 'v', 0.30, TILE_BRIGHT);

  // North (-v) and South (+v) Gable Belfry Details:
  //   - 3 tall vertical recessed shadow slits under the balcony (y = 18.8 .. 20.8)
  //   - 4 carved corbel brackets supporting cantilevered brick-and-tile balcony (y = 21.5 .. 22.9)
  //   - White/cream circular medallion centered on balcony parapet
  //   - Triple round-arched belfry windows above balcony (y = 22.9 .. 25.4)
  for (const [face, fv, sgn] of [['-v', tv0, -1], ['+v', tv1, 1]]) {
    // 3 dark vertical shadow slits below balcony
    for (const du of [-1.1, 0, 1.1]) {
      box(tum + du - 0.16, tum + du + 0.16, 18.8, 20.85,
        sgn < 0 ? fv - 0.08 : fv, sgn < 0 ? fv : fv + 0.08, RECESS);
    }
    // 4 carved corbel brackets
    for (const du of [-1.75, -0.6, 0.6, 1.75]) {
      box(tum + du - 0.22, tum + du + 0.22, 20.95, 21.65,
        sgn < 0 ? fv - 0.90 : fv, sgn < 0 ? fv : fv + 0.90, STUCCO_DARK);
    }
    // Balcony slab + brick/tile parapet balustrade
    box(tum - 2.15, tum + 2.15, 21.55, 21.85,
      sgn < 0 ? fv - 1.00 : fv, sgn < 0 ? fv : fv + 1.00, STUCCO_WARM);
    box(tum - 2.12, tum + 2.12, 21.85, 23.0,
      sgn < 0 ? fv - 0.96 : fv, sgn < 0 ? fv : fv + 0.96, BRICK);
    // Decorative sage tile panel & iconic center white circular medallion
    box(tum - 1.75, tum + 1.75, 22.10, 22.75,
      sgn < 0 ? fv - 1.01 : fv + 0.95, sgn < 0 ? fv - 0.95 : fv + 1.01, SAGE_TILE);
    const med = new THREE.CylinderGeometry(0.32, 0.32, 0.10, 10)
      .rotateX(Math.PI / 2)
      .translate(tum, 22.42, fv + sgn * 1.01);
    push(med, CREAM_TRIM);

    // Triple round-arched belfry windows above balcony (center slightly taller)
    archedWindow(face, fv, tum - 1.22, 23.0, 0.92, 2.25, { sill: false, glassCol: RECESS });
    archedWindow(face, fv, tum,        23.0, 0.98, 2.55, { sill: false, glassCol: RECESS });
    archedWindow(face, fv, tum + 1.22, 23.0, 0.92, 2.25, { sill: false, glassCol: RECESS });
  }

  // West (-u) and East (+u) Belfry Details:
  //   - Stepped corbeled Juliet balcony (y = 19.4 .. 21.9) with brick & cream diamonds
  //   - Paired tall arched belfry windows inside brick tympanum (y = 21.9 .. 24.5)
  //   - Curved barrel-vaulted terracotta eyebrow hood rooflet emerging from the steep roof!
  for (const [face, fu, sgn] of [['-u', tu0, -1], ['+u', tu1, 1]]) {
    // Stepped corbeled base under Juliet balcony
    frustum(
      sgn < 0 ? fu - 0.45 : fu, sgn < 0 ? fu : fu + 0.45, tvm - 0.95, tvm + 0.95,
      sgn < 0 ? fu - 1.15 : fu, sgn < 0 ? fu : fu + 1.15, tvm - 1.55, tvm + 1.55,
      19.35, 20.65, STUCCO_DARK
    );
    // Juliet balcony parapet wall (brick + cream trim + diamond)
    box(sgn < 0 ? fu - 1.18 : fu, sgn < 0 ? fu : fu + 1.18,
      20.65, 21.85, tvm - 1.55, tvm + 1.55, STUCCO_WARM);
    box(sgn < 0 ? fu - 1.22 : fu + 1.16, sgn < 0 ? fu - 1.16 : fu + 1.22,
      20.85, 21.65, tvm - 1.25, tvm + 1.25, BRICK);
    box(sgn < 0 ? fu - 1.25 : fu + 1.19, sgn < 0 ? fu - 1.19 : fu + 1.25,
      21.05, 21.45, tvm - 0.45, tvm + 0.45, CREAM_TRIM);

    // Recessed brick arch tympanum housing paired belfry windows + small cream medallion
    box(sgn < 0 ? fu - 0.18 : fu, sgn < 0 ? fu : fu + 0.18,
      21.85, 24.45, tvm - 1.48, tvm + 1.48, STUCCO);
    archedWindow(face, fu + sgn * 0.15, tvm - 0.54, 21.9, 0.84, 2.25, { sill: false, glassCol: RECESS });
    archedWindow(face, fu + sgn * 0.15, tvm + 0.54, 21.9, 0.84, 2.25, { sill: false, glassCol: RECESS });
    // Arched dark brick tympanum spandrel tucked right beneath the curved terracotta eyebrow
    const tympPts = [];
    const tr = 1.65, tSeg = 8;
    tympPts.push([-(tvm - tr), 23.70]);
    for (let i = tSeg; i >= 0; i--) {
      const a = (i / tSeg) * Math.PI;
      tympPts.push([-(tvm + Math.cos(a) * tr), 23.70 + Math.sin(a) * (tr * 0.68)]);
    }
    extrudeProfile(tympPts, sgn < 0 ? fu - 0.28 : fu - 0.02, 0.30, 'u', BRICK);

    // Curved barrel-vault terracotta eyebrow hood rooflet hugging the belfry dormer!
    const hoodPts = [];
    const hr = 2.10, hSeg = 10;
    for (let i = 0; i <= hSeg; i++) {
      const a = Math.PI * (0.12 + 0.76 * i / hSeg);
      hoodPts.push([-(tvm + Math.cos(a) * hr), 23.25 + Math.sin(a) * (hr * 0.88)]);
    }
    for (let i = hSeg; i >= 0; i--) {
      const a = Math.PI * (0.12 + 0.76 * i / hSeg);
      hoodPts.push([-(tvm + Math.cos(a) * (hr - 0.34)), 23.25 + Math.sin(a) * ((hr - 0.34) * 0.88)]);
    }
    extrudeProfile(hoodPts, sgn < 0 ? fu - 1.15 : fu - 1.55, 2.70, 'u', TILE_BRIGHT);
  }

  // =========================================================================
  // 2. FRONT ENTRANCE FACADE & CONNECTING WING (West -u face, v in [-13.9, +6.4])
  //    Matched to tower_hall_north.jpg, tower_hall_usa5.jpg, tower_hall_main.jpg
  // =========================================================================

  // 2A. North Connecting Loggia/Balcony Bay (between Tower and Entrance Gable: v in [-13.9, -7.6])
  const cu0 = -18.45, cu1 = -12.3, cv0 = -13.9, cv1 = -7.6;
  box(cu0 - 0.1, cu1, -0.8, 1.15, cv0, cv1, BRICK);
  box(cu0, cu1, 1.15, 9.0, cv0, cv1, STUCCO);
  // Sloped terracotta roof leaning cleanly back to the auditorium wall
  frustum(cu0 - 0.70, cu1 + 0.4, cv0 - 0.1, cv1 + 0.2,
    cu1 - 0.5, cu1 + 0.4, cv0 - 0.1, cv1 + 0.2, 8.85, 11.45, TILE_BRIGHT);
  box(cu0 - 0.70, cu0 - 0.45, 8.65, 8.92, cv0, cv1, TILE_DARK); // eave fascia
  // Cantilevered warm wood/terracotta balcony (y = 4.6 .. 5.75) on 4 corbels
  for (let i = 0; i < 4; i++) {
    const bv = cv0 + 1.0 + i * 1.45;
    box(cu0 - 0.85, cu0, 4.4, 4.78, bv - 0.14, bv + 0.14, WOOD);
  }
  box(cu0 - 0.95, cu0, 4.75, 4.98, cv0 + 0.65, cv1 - 0.65, WOOD);
  box(cu0 - 0.95, cu0 - 0.78, 5.55, 5.78, cv0 + 0.65, cv1 - 0.65, WOOD);
  for (let i = 0; i <= 7; i++) {
    const bv = cv0 + 0.75 + i * ((cv1 - cv0 - 1.5) / 7);
    box(cu0 - 0.92, cu0 - 0.80, 4.95, 5.58, bv - 0.08, bv + 0.08, WOOD);
  }
  // 3 upper arched windows behind the balcony + 1 rectangular ground window
  for (const wv of [-12.2, -10.7, -9.2]) {
    archedWindow('-u', cu0, wv, 5.75, 1.05, 2.35, { sill: false });
  }
  box(cu0 - 0.12, cu0, 1.5, 3.65, -12.6, -11.3, GLASS);
  box(cu0 - 0.16, cu0 - 0.08, 1.4, 1.56, -12.75, -11.15, STUCCO_DARK);

  // 2B. Central Grand Entrance Gable Pavilion (u in [-19.0, -12.3], v in [-7.6, +3.6])
  const eu0 = -19.0, eu1 = -12.3, ev0 = -7.6, ev1 = 3.6, evm = (ev0 + ev1) / 2; // evm = -2.0
  // Plinth & main stucco pavilion wall (broad low-pitched California Mission gable peak y = 11.45)
  box(eu0 - 0.08, eu1, -0.8, 1.10, ev0 - 0.08, ev1 + 0.08, BRICK);
  box(eu0, eu1, 1.10, 9.30, ev0, ev1, STUCCO);
  gableTriangle(eu0, ev0, ev1, 9.25, 11.45, eu1 - eu0, 'u', STUCCO);
  // Broad overhanging terracotta tile gable roof (eave at 9.10, peak at 11.75, overhangs -u by 0.90 m!)
  gableRoof(eu0 - 0.90, eu1 + 0.6, ev0 - 0.75, ev1 + 0.55, 9.10, 11.75, 'u', 0.28, TILE_BRIGHT);
  // Crisp dark underside eave fascia along front gable edges
  gableRoof(eu0 - 0.88, eu0 - 0.15, ev0 - 0.72, ev1 + 0.52, 8.95, 11.55, 'u', 0.14, TILE_DARK);

  // Grand Recessed Semicircular Arched Main Portal (centered at v = evm = -2.0)
  // Wide red-brick entry steps projecting out toward Tower Lawn (-u)
  for (let s = 0; s < 4; s++) {
    const sy = -0.2 + s * 0.24;
    const su = eu0 - 2.15 + s * 0.45;
    box(su, eu0 + 0.05, sy, sy + 0.25, evm - 2.95, evm + 2.95, s % 2 ? BRICK : BRICK_LITE);
  }
  // Flanking low cream-and-brick decorative geometric-tile balustrade wing walls
  for (const sgn of [-1, 1]) {
    const wv0 = evm + sgn * 2.95, wv1 = evm + sgn * 4.45;
    const va = Math.min(wv0, wv1), vb = Math.max(wv0, wv1);
    box(eu0 - 1.55, eu0 + 0.05, -0.6, 1.55, va, vb, CREAM_TRIM);
    box(eu0 - 1.60, eu0 - 1.50, 0.35, 1.25, va + 0.18, vb - 0.18, SAGE_TILE);
    box(eu0 - 1.62, eu0 + 0.08, 1.50, 1.68, va - 0.05, vb + 0.05, BRICK);
  }
  // Concentric polychrome arched surround (outer brick, sage-cream band, inner brick) + recessed wood doors
  const mkPortalRing = (rOut, rIn, yBase, depth, seg = 14) => {
    const sh = new THREE.Shape();
    sh.moveTo(-rOut, yBase);
    sh.lineTo(-rOut, yBase + 0.6);
    for (let i = seg; i >= 0; i--) {
      const a = (i / seg) * Math.PI;
      sh.lineTo(Math.cos(a) * rOut, yBase + 0.6 + Math.sin(a) * rOut);
    }
    sh.lineTo(rOut, yBase);
    sh.lineTo(rIn, yBase);
    sh.lineTo(rIn, yBase + 0.6);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI;
      sh.lineTo(Math.cos(a) * rIn, yBase + 0.6 + Math.sin(a) * rIn);
    }
    sh.lineTo(-rIn, yBase);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
  };
  const placePortal = (g, uOff, col) => {
    g.rotateY(-Math.PI / 2);
    g.translate(eu0 - uOff, 0, evm);
    push(g, col);
  };
  placePortal(mkPortalRing(2.90, 2.48, 0.80, 0.24), 0.02, BRICK);      // outer brick archivolt
  placePortal(mkPortalRing(2.48, 2.14, 0.80, 0.18), 0.02, SAGE_TILE);  // polychrome tile band
  placePortal(mkPortalRing(2.14, 1.82, 0.80, 0.14), 0.02, BRICK_LITE); // inner brick trim
  // Deep shadowed entry arch backdrop + warm oak arched double doors
  const doorArch = (rad, yB, depth, seg = 12) => {
    const sh = new THREE.Shape();
    sh.moveTo(-rad, yB); sh.lineTo(rad, yB); sh.lineTo(rad, yB + 0.6);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI;
      sh.lineTo(Math.cos(a) * rad, yB + 0.6 + Math.sin(a) * rad);
    }
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
  };
  placePortal(doorArch(1.84, 0.80, 0.08), 0.02, RECESS); // dark vestibule depth
  placePortal(doorArch(1.56, 0.80, 0.06), 0.10, WOOD);   // arched oak door surround
  // Glass door panes & center stile
  box(eu0 - 0.19, eu0 - 0.14, 1.05, 2.75, evm - 1.15, evm - 0.12, GLASS);
  box(eu0 - 0.19, eu0 - 0.14, 1.05, 2.75, evm + 0.12, evm + 1.15, GLASS);
  box(eu0 - 0.20, eu0 - 0.14, 0.85, 3.05, evm - 0.08, evm + 0.08, WOOD);

  // Flanking ground-floor arched windows left & right of main portal
  archedWindow('-u', eu0, evm - 3.95, 1.55, 1.35, 2.05, { sill: true });
  archedWindow('-u', eu0, evm + 3.95, 1.55, 1.35, 2.05, { sill: true });

  // Signature row of 5 second-floor round-arched windows with linked brick/tile archivolts!
  for (let i = -2; i <= 2; i++) {
    const wv = evm + i * 1.72;
    archedWindow('-u', eu0, wv, 5.35, 1.24, 2.85, { sill: true });
  }
  // Continuous proud brick sill band under the 5-window gallery
  box(eu0 - 0.18, eu0, 5.15, 5.36, evm - 4.35, evm + 4.35, BRICK);

  // 2C. South Entrance Stair Turret / Cupola (u in [-18.9, -14.5], v in [+3.6, +6.4])
  //     Distinctive square stucco shoulder tower with arched louver & gabled terracotta roof!
  const stu0 = -18.85, stu1 = -14.5, stv0 = 3.55, stv1 = 6.35;
  box(stu0 - 0.08, stu1, -0.8, 1.15, stv0, stv1 + 0.08, BRICK);
  box(stu0, stu1, 1.15, 12.65, stv0, stv1, STUCCO);
  // Brick frieze band near top of turret
  box(stu0 - 0.06, stu1 + 0.06, 11.45, 12.45, stv0 - 0.06, stv1 + 0.06, BRICK);
  // Recessed dark semicircular arched louver on -u and +v faces
  archedWindow('-u', stu0 - 0.02, (stv0 + stv1) / 2, 11.2, 1.45, 1.15, {
    brickArch: false, mullion: false, sill: false, glassCol: RECESS,
  });
  archedWindow('+v', stv1 + 0.02, (stu0 + stu1) / 2, 11.2, 1.65, 1.15, {
    brickArch: false, mullion: false, sill: false, glassCol: RECESS,
  });
  // Gabled terracotta tile roof (ridge along v, overhanging all 4 sides)
  gableRoof(stu0 - 0.55, stu1 + 0.55, stv0 - 0.55, stv1 + 0.55, 12.50, 14.05, 'v', 0.24, TILE_BRIGHT);
  gableTriangle(stv0 - 0.02, stu0, stu1, 12.50, 13.85, 0.20, 'v', STUCCO_WARM);
  gableTriangle(stv1 - 0.18, stu0, stu1, 12.50, 13.85, 0.20, 'v', STUCCO_WARM);

  // =========================================================================
  // 3. NORTH WING BEHIND BELL TOWER (u in [-12.7, +0.25], v in [-20.7, -14.8])
  //    Matched to tower_hall_mda.jpg, tower_hall_dsc03891.jpg, tower_hall_from_mlk.jpg
  // =========================================================================
  const nu0 = -12.7, nu1 = 0.25, nv0 = -20.65, nv1 = -14.7;
  box(nu0, nu1 + 0.1, -0.8, 1.25, nv0 - 0.1, nv1, BRICK);
  box(nu0, nu1, 1.25, 9.0, nv0, nv1, STUCCO);
  // Decorative diamond/brick eave frieze band (clearly visible in tower_hall_mda.jpg!)
  box(nu0, nu1 + 0.06, 7.65, 8.35, nv0 - 0.06, nv1, STUCCO_DARK);
  box(nu0, nu1 + 0.08, 7.50, 7.70, nv0 - 0.08, nv1, BRICK);
  // Corner buttress & tall arched windows on North (-v) and East (+u) return
  buttress('-v', nv0, nu1 - 0.55, -0.8, 5.0, 8.8, 1.1, 0.75, 0.25);
  for (const wu of [-10.0, -6.4, -2.8]) {
    archedWindow('-v', nv0, wu, 1.9, 1.85, 4.6, { sill: true });
  }
  archedWindow('+u', nu1, (nv0 + nv1) / 2, 2.2, 1.7, 4.1, { sill: true });
  // Hipped terracotta tile roof sloping into the central auditorium mass
  frustum(nu0 - 0.1, nu1 + 0.75, nv0 - 0.75, nv1 + 0.2,
    nu0 + 0.2, nu1 - 2.0, nv1 - 0.6, nv1 + 0.2, 8.85, 12.15, TILE_BRIGHT);

  // =========================================================================
  // 4. MORRIS DAILEY AUDITORIUM & SOUTH / EAST WINGS
  //    Matched to tower_hall_main.jpg, tower_hall_dsc03877.jpg, tower_hall_usa1.jpg,
  //    and tower_hall_from_mlk.jpg
  // =========================================================================

  // 4A. SW Stepped Foyer Wing (u in [-18.3, -12.2], v in [+6.2, +15.2])
  const swu0 = -18.25, swu1 = -12.1, swv0 = 6.2, swv1 = 15.15;
  box(swu0 - 0.08, swu1, -0.8, 1.20, swv0, swv1 + 0.08, BRICK);
  box(swu0, swu1, 1.20, 7.6, swv0, swv1, STUCCO);
  // Lower projecting porch wing with terracotta shed awning (y = 4.0 .. 5.3, visible in tower_hall_main.jpg!)
  box(swu0 - 0.55, swu0 + 0.1, -0.8, 1.15, swv0 + 0.3, swv1 - 0.8, BRICK);
  box(swu0 - 0.50, swu0 + 0.1, 1.15, 4.15, swv0 + 0.35, swv1 - 0.85, STUCCO);
  frustum(swu0 - 1.10, swu0 + 0.2, swv0 + 0.10, swv1 - 0.55,
    swu0 - 0.02, swu0 + 0.2, swv0 + 0.35, swv1 - 0.85, 4.05, 5.35, TILE_BRIGHT);
  // Narrow arched foyer windows on the SW wing (-u and +v faces)
  archedWindow('-u', swu0 - 0.50, 8.4, 1.4, 0.95, 2.15, { sill: true });
  archedWindow('-u', swu0 - 0.50, 11.4, 1.4, 0.95, 2.15, { sill: true });
  archedWindow('+v', swv1, -15.3, 1.5, 1.1, 2.35, { sill: true });
  // Upper sloped terracotta roof climbing from y = 7.45 to 11.4 against auditorium
  frustum(swu0 - 0.65, swu1 + 0.3, swv0 - 0.2, swv1 + 0.65,
    swu1 - 0.4, swu1 + 0.3, swv0 + 0.8, swv1 - 2.2, 7.45, 11.45, TILE_BRIGHT);

  // 4B. South Buttressed Auditorium Pavilion (u in [-12.4, +0.1], v in [+15.0, +19.4])
  //     Stands proudly facing Tower Lawn South (right side of tower_hall_main.jpg & center of usa1.jpg!)
  const spu0 = -12.35, spu1 = 0.05, spv0 = 14.9, spv1 = 19.35;
  box(spu0 - 0.08, spu1 + 0.08, -0.8, 1.35, spv0, spv1 + 0.10, BRICK);
  box(spu0, spu1, 1.35, 9.0, spv0, spv1, STUCCO);
  // Decorative brick frieze under the eaves
  box(spu0 - 0.06, spu1 + 0.06, 7.85, 8.55, spv0, spv1 + 0.06, BRICK);
  box(spu0 - 0.09, spu1 + 0.09, 8.05, 8.35, spv0, spv1 + 0.09, SAGE_TILE);
  // Bold signature sloped stucco buttresses at corners & flanks (clearly seen in tower_hall_main.jpg!)
  buttress('-u', spu0, spv1 - 1.1, -0.8, 4.8, 8.8, 1.15, 0.95, 0.28);
  buttress('+v', spv1, spu0 + 0.95, -0.8, 4.8, 8.8, 1.25, 0.95, 0.28);
  buttress('+v', spv1, spu1 - 0.95, -0.8, 4.8, 8.8, 1.25, 0.95, 0.28);
  buttress('+u', spu1, spv1 - 1.1, -0.8, 4.8, 8.8, 1.15, 0.85, 0.25);
  // Arched windows on the South pavilion (proportioned to tower_hall_usa1.jpg)
  archedWindow('+v', spv1, -8.5, 2.7, 1.65, 3.65, { sill: true });
  archedWindow('+v', spv1, -3.8, 2.7, 1.65, 3.65, { sill: true });
  archedWindow('-u', spu0, 16.5, 4.6, 1.40, 2.65, { sill: true });
  // Hipped terracotta roof covering the South pavilion and tying into the main auditorium roof
  frustum(spu0 - 0.70, spu1 + 0.70, spv0 - 0.8, spv1 + 0.75,
    spu0 + 2.1, spu1 - 2.1, spv0 - 0.8, spv1 - 2.6, 8.85, 12.15, TILE_BRIGHT);

  // 4C. Main Morris Dailey Auditorium Perimeter Block (u in [-12.4, +20.15], v in [-14.85, +15.2])
  const au0 = -12.35, au1 = 20.15, av0 = -14.85, av1 = 15.20;
  // Base brick plinth sunk -0.8 m
  box(au0, au1 + 0.10, -0.8, 1.35, av0 - 0.10, av1 + 0.10, BRICK);
  // Main auditorium stucco walls (y = 1.35 .. 9.0)
  box(au0, au1, 1.35, 9.0, av0, av1, STUCCO);
  // Upper brick frieze band beneath the terracotta eaves
  box(au0, au1 + 0.06, 7.90, 8.55, av0 - 0.06, av1 + 0.06, BRICK);

  // Rhythmic sloped stucco buttresses + arched auditorium windows along South (+v) & North (-v) flanks
  for (const bu of [2.5, 8.2, 13.9, 19.2]) {
    buttress('+v', av1, bu, -0.8, 4.6, 8.8, 1.10, 0.85, 0.25);
    buttress('-v', av0, bu, -0.8, 4.6, 8.8, 1.10, 0.85, 0.25);
  }
  for (const wu of [5.35, 11.05, 16.55]) {
    archedWindow('+v', av1, wu, 2.7, 1.70, 3.70, { sill: true });
    archedWindow('-v', av0, wu, 2.7, 1.70, 3.70, { sill: true });
  }
  // Small ground-level covered side doors along the south auditorium flank (visible in tower_hall_usa1.jpg!)
  for (const du of [5.35, 14.8]) {
    box(du - 1.05, du + 1.05, 0.0, 2.55, av1, av1 + 0.55, WOOD);
    gableRoof(du - 1.30, du + 1.30, av1 - 0.1, av1 + 0.90, 2.55, 3.25, 'v', 0.15, TILE_DARK);
  }

  // Broad Continuous Hipped Terracotta Skirt Roof wrapping the entire Morris Dailey Auditorium!
  // Eave overhang: 0.78 m proud of walls at y = 8.85, sloping up to y = 12.25 around the raised central box
  frustum(
    au0 - 0.30, au1 + 0.80, av0 - 0.80, av1 + 0.80,
    au0 + 2.20, au1 - 2.60, av0 + 3.80, av1 - 3.80,
    8.85, 12.25, TILE_BRIGHT
  );
  // Crisp dark underside eave fascia along +v and -v
  box(au0, au1 + 0.75, 8.65, 8.90, av1 + 0.55, av1 + 0.80, TILE_DARK);
  box(au0, au1 + 0.75, 8.65, 8.90, av0 - 0.80, av0 - 0.55, TILE_DARK);

  // 4D. East Stage / Backstage Wing (u in [+20.1, +27.15], v in [-6.45, +10.35])
  const su0 = 20.1, su1 = 27.15, sv0 = -6.45, sv1 = 10.35;
  box(su0, su1 + 0.10, -0.8, 1.35, sv0 - 0.10, sv1 + 0.10, BRICK);
  box(su0, su1, 1.35, 9.0, sv0, sv1, STUCCO);
  box(su0, su1 + 0.06, 7.90, 8.55, sv0 - 0.06, sv1 + 0.06, BRICK);
  // Buttresses & windows on East (+u) stage facade
  for (const bv of [-5.5, -0.5, 4.5, 9.4]) {
    buttress('+u', su1, bv, -0.8, 4.6, 8.8, 1.05, 0.75, 0.25);
  }
  for (const wv of [-3.0, 2.0, 7.0]) {
    archedWindow('+u', su1, wv, 2.7, 1.65, 3.65, { sill: true });
  }
  // Hipped terracotta roof on East wing
  frustum(
    su0 - 0.6, su1 + 0.75, sv0 - 0.75, sv1 + 0.75,
    su0 - 0.6, su1 - 2.4, sv0 + 2.4, sv1 - 2.4,
    8.85, 12.10, TILE_BRIGHT
  );

  // 4E. Raised Central Auditorium Clerestory & Stage Box (visible in tower_hall_from_mlk.jpg!)
  //     Set back slightly from west gable so front Tower Lawn silhouette stays low & faithful!
  const cuBox0 = -9.4, cuBox1 = 19.6, cvBox0 = -10.4, cvBox1 = 10.8;
  box(cuBox0, cuBox1, 11.4, 13.85, cvBox0, cvBox1, STUCCO_WARM);
  // Recessed pale flat gravel roof deck inside low parapet
  box(cuBox0 + 0.45, cuBox1 - 0.45, 13.35, 13.60, cvBox0 + 0.45, cvBox1 - 0.45, FLAT_ROOF);
  // Parapet coping trim around all 4 edges (proud 0.06 m)
  box(cuBox0 - 0.06, cuBox1 + 0.06, 13.85, 14.05, cvBox0 - 0.06, cvBox0 + 0.48, CREAM_TRIM);
  box(cuBox0 - 0.06, cuBox1 + 0.06, 13.85, 14.05, cvBox1 - 0.48, cvBox1 + 0.06, CREAM_TRIM);
  box(cuBox0 - 0.06, cuBox0 + 0.48, 13.85, 14.05, cvBox0 + 0.48, cvBox1 - 0.48, CREAM_TRIM);
  box(cuBox1 - 0.48, cuBox1 + 0.06, 13.85, 14.05, cvBox0 + 0.48, cvBox1 - 0.48, CREAM_TRIM);
  // Rooftop skylight monitors & HVAC penthouse units (seen in tower_hall_from_mlk.jpg)
  for (const [mu, mv, mw, md, mh] of [
    [-5.5, -3.5, 2.8, 2.2, 1.0],
    [-1.5,  3.5, 2.6, 2.0, 0.9],
    [ 4.5, -4.0, 3.2, 1.8, 1.1],
    [ 9.5,  2.5, 3.2, 1.8, 1.1],
  ]) {
    box(mu - mw / 2, mu + mw / 2, 13.55, 13.55 + mh, mv - md / 2, mv + md / 2, STUCCO_DARK);
    box(mu - mw / 2 - 0.08, mu + mw / 2 + 0.08, 13.55 + mh, 13.70 + mh, mv - md / 2 - 0.08, mv + md / 2 + 0.08, CREAM_TRIM);
  }

  // 4F. East Roof Chimney / Vent Towers with Terracotta Caps
  //     Matched to tower_hall_from_mlk.jpg (NE roof corner) & tower_hall_usa1.jpg (SE/east roof edge)
  for (const [vu, vv] of [[14.5, -10.2], [19.2, 9.6]]) {
    box(vu - 1.35, vu + 1.35, 11.4, 15.8, vv - 0.95, vv + 0.95, STUCCO_WARM);
    // 3 dark vertical vent louvers on broad faces
    for (const d of [-0.72, 0, 0.72]) {
      box(vu + d - 0.16, vu + d + 0.16, 14.3, 15.4, vv - 1.00, vv - 0.94, RECESS);
      box(vu + d - 0.16, vu + d + 0.16, 14.3, 15.4, vv + 0.94, vv + 1.00, RECESS);
    }
    // Overhanging terracotta hipped/gabled cap
    gableRoof(vu - 1.70, vu + 1.70, vv - 1.30, vv + 1.30, 15.75, 16.75, 'u', 0.20, TILE_BRIGHT);
  }

  // Merge all parts into ONE non-indexed BufferGeometry using the shared solidMaterial() (1 draw call!)
  const clean = parts.map(g => {
    const ng = g.index ? g.toNonIndexed() : g;
    ng.deleteAttribute('uv');
    ng.deleteAttribute('normal');
    return ng;
  });
  const geo = mergeGeometries(clean);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = -theta;
  return mesh;
}
