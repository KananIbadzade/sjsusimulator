// landmarks/tower_hall.js: San José State University — Tower Hall (TH) & Morris Dailey Auditorium (MDA)
// OSM id: w25774628 (1910 Spanish Colonial Revival landmark, designed by Sellon & Hemmings).
//
// Sources:
//   - Local overhead shots: data-images/main-campus/TH/tower-hall.jpg,
//     data-images/details/accessibility/tower-hall-west-ramp.jpg,
//     data-images/details/accessibility/tower-hall-south-ramp.jpg
//   - Local Wikimedia Commons ground photos: data-images/main-campus/TH/ground-{approach,entry-arches,
//     entry,facade,quad,tower-close,with-auditorium,lawn-event}.jpg
//   - Cached USGS 3DEP 2020 LiDAR (CA_SantaClaraCounty_2020): Bell Tower peak 27.87 m, corner piers ~23.3 m,
//     west flat roof 11.13 m, entrance gable ~11.2 m, south turret 12.5-13.3 m, SW flat roof 11.22 m,
//     MDA flat roof 12.74 m, SE chimney 15.65 m, east stage wing 11.6-13.0 m.
//
// Aligned directly to building.rings[0] in rotated local (u, y, v) coordinates:
//   -u = WSW (front arched entrance, west ramp & Tower Lawn / 4th St)
//   +u = ENE (Morris Dailey Auditorium & East stage wing toward campus interior)
//   -v = NNW (Bell Tower corner & North wing toward Spartan Rose Garden)
//   +v = SSE (South buttressed pavilion & Morris Dailey south entrance / ramp)
// Single merged BufferGeometry using the shared solidMaterial() (1 draw call, <= 20k tris).

export default function towerHall({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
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
  const cosT = Math.cos(theta), sinT = Math.sin(theta);

  // World <-> local (u, v) helpers matching mesh.position = (cx, y0, cz), mesh.rotation.y = -theta
  const toWorld = (u, v) => [cx + u * cosT - v * sinT, cz + u * sinT + v * cosT];
  const toLocal = (x, z) => {
    const dx = x - cx, dz = z - cz;
    return [dx * cosT + dz * sinT, -dx * sinT + dz * cosT];
  };
  const groundRel = (u, v) => {
    if (!heightAt) return 0;
    const [wx, wz] = toWorld(u, v);
    return heightAt(wx, wz) - y0;
  };

  // Palette (matched to real ground-level photos of Tower Hall & DESIGN.md daylight look)
  const STUCCO      = palette.wallHeritage || '#e4dccb'; // warm California sandstone stucco
  const STUCCO_WARM = '#d6ccb8';                         // buttresses, corner piers, recessed trim
  const STUCCO_DARK = '#bfb49f';                         // corbels, stone sills, parapet reveals
  const BRICK       = '#9b4331';                         // signature terracotta-red brick bands & arches
  const BRICK_LITE  = '#b3553c';                         // lighter brick step/arch accents
  const TILE        = palette.roofPitched || '#b85a3a';  // mission clay terracotta roof tiles
  const TILE_BRIGHT = '#c8603c';                         // sunlit clay tile slopes
  const TILE_DARK   = '#8f3f26';                         // roof soffits, eaves, ridge caps
  const SAGE_TILE   = '#5f7665';                         // polychrome sage-green geometric tile accents
  const CREAM_TRIM  = '#f0eadc';                         // medallions, window mullions, coping lines
  const GLASS       = '#2d3f4e';                         // deep cool architectural window glass
  const RECESS      = '#201c19';                         // shadowed vestibules, louvers
  const WOOD        = '#945f32';                         // warm oak main arched doors & loggia railing
  const DOOR_RED    = '#8e3d2d';                         // Morris Dailey south double exit doors
  const FLAT_ROOF   = '#9e9991';                         // muted grey-taupe membrane flat roof deck
  const CONCRETE    = '#d9d4c9';                         // exterior steps, ramps, south forecourt concrete
  const CONC_SIDE   = '#c5bfb3';                         // ramp cheek & terrace vertical concrete faces
  const RAIL_METAL  = '#2d3338';                         // dark tubular steel ADA handrails & posts

  const parts = [];
  const push = (g, col) => parts.push(paint(g, col, col === GLASS ? 0.58 : 0));

  // Axis-aligned box in local (u, y, v) where X = u, Y = y, Z = v; bottom sits at yBot.
  const box = (u0, u1, yBot, yTop, v0, v1, col) => {
    const du = u1 - u0, dy = yTop - yBot, dv = v1 - v0;
    if (du <= 1e-4 || dy <= 1e-4 || dv <= 1e-4) return;
    push(new THREE.BoxGeometry(du, dy, dv).translate((u0 + u1) / 2, (yBot + yTop) / 2, (v0 + v1) / 2), col);
  };

  // Closed prism/wedge ramp or sloped slab over [u0, u1] x [v0, v1] with 4 corner top elevations
  // (y00 at u0,v0; y10 at u1,v0; y11 at u1,v1; y01 at u0,v1) and flat bottom at yBot.
  function slopedSlab(u0, u1, v0, v1, yBot, y00, y10, y11, y01, topCol, sideCol = topCol) {
    const p = [
      [u0, yBot, v0], [u1, yBot, v0], [u1, yBot, v1], [u0, yBot, v1], // 0..3 bottom
      [u0, y00,  v0], [u1, y10,  v0], [u1, y11,  v1], [u0, y01,  v1], // 4..7 top
    ];
    const emit = (quads, col) => {
      const verts = [];
      for (const [a, b, c, d] of quads) {
        verts.push(...p[a], ...p[b], ...p[c], ...p[a], ...p[c], ...p[d]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.computeVertexNormals();
      push(g, col);
    };
    emit([[4, 7, 6, 5]], topCol);
    emit([
      [0, 4, 5, 1], // -v
      [1, 5, 6, 2], // +u
      [2, 6, 7, 3], // +v
      [3, 7, 4, 0], // -u
      [0, 1, 2, 3], // bottom
    ], sideCol);
  }

  // Tubular metal handrail segment between two 3D points (handles level or sloped runs + vertical posts).
  const UP = new THREE.Vector3(0, 1, 0);
  function pipe(ax, ay, az, bx, by, bz, r = 0.028, col = RAIL_METAL) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-3) return;
    const g = new THREE.CylinderGeometry(r, r, len, 6, 1);
    const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir));
    g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    push(g, col);
  }

  // Handrail run from (u0, y0r, v0) to (u1, y1r, v1) with double rail bars (top + mid) and spaced posts.
  function handrail(u0, y0r, v0, u1, y1r, v1, h = 0.92, postStep = 1.65) {
    pipe(u0, y0r + h, v0, u1, y1r + h, v1, 0.028);
    pipe(u0, y0r + h * 0.50, v0, u1, y1r + h * 0.50, v1, 0.020);
    const len = Math.hypot(u1 - u0, v1 - v0);
    const n = Math.max(1, Math.round(len / postStep));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const pu = u0 + (u1 - u0) * t, py = y0r + (y1r - y0r) * t, pv = v0 + (v1 - v0) * t;
      pipe(pu, py - 0.04, pv, pu, py + h, pv, 0.024);
    }
  }

  // Truncated rectangular pyramid (hipped roof volume or tapered base), bottom at yBot, top at yTop.
  function frustum(u0, u1, v0, v1, tu0, tu1, tv0, tv1, yBot, yTop, col) {
    const p = [
      [u0, yBot, v0], [u1, yBot, v0], [u1, yBot, v1], [u0, yBot, v1],
      [tu0, yTop, tv0], [tu1, yTop, tv0], [tu1, yTop, tv1], [tu0, yTop, tv1],
    ];
    const quads = [
      [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0], [4, 7, 6, 5], [0, 1, 2, 3],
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
  function extrudeProfile(pts2d, start, depth, axis, col) {
    const shape = new THREE.Shape();
    shape.moveTo(pts2d[0][0], pts2d[0][1]);
    for (let i = 1; i < pts2d.length; i++) shape.lineTo(pts2d[i][0], pts2d[i][1]);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
    if (axis === 'v') {
      g.translate(0, 0, start);
    } else {
      g.rotateY(Math.PI / 2);
      g.translate(start, 0, 0);
    }
    push(g, col);
  }

  // Pitched gable roof with ridge along `ridgeAxis` ('u' or 'v').
  function gableRoof(u0, u1, v0, v1, yEave, yPeak, ridgeAxis, thick = 0.24, col = TILE_BRIGHT) {
    if (ridgeAxis === 'u') {
      const vm = (v0 + v1) / 2;
      const pts = [
        [-v0, yEave], [-vm, yPeak], [-v1, yEave],
        [-v1, yEave - thick], [-vm, yPeak - thick], [-v0, yEave - thick],
      ];
      extrudeProfile(pts, u0, u1 - u0, 'u', col);
      box(u0 - 0.04, u1 + 0.04, yPeak - 0.04, yPeak + 0.14, vm - 0.16, vm + 0.16, TILE_DARK);
    } else {
      const um = (u0 + u1) / 2;
      const pts = [
        [u0, yEave], [um, yPeak], [u1, yEave],
        [u1, yEave - thick], [um, yPeak - thick], [u0, yEave - thick],
      ];
      extrudeProfile(pts, v0, v1 - v0, 'v', col);
      box(um - 0.16, um + 0.16, yPeak - 0.04, yPeak + 0.14, v0 - 0.04, v1 + 0.04, TILE_DARK);
    }
  }

  // Gable wall triangle filling under a gable roof.
  function gableTriangle(pos, span0, span1, yBase, yPeak, thick, axis, col) {
    const mid = (span0 + span1) / 2;
    if (axis === 'v') {
      extrudeProfile([[span0, yBase], [span1, yBase], [mid, yPeak]], pos, thick, 'v', col);
    } else {
      extrudeProfile([[-span0, yBase], [-span1, yBase], [-mid, yPeak]], pos, thick, 'u', col);
    }
  }

  // Arched window mounted proud on a wall face ('-u' | '+u' | '-v' | '+v').
  // Refined mullions: slender transom + upper fanlight bars (avoids thick cross silhouette).
  function archedWindow(face, wallCoord, center, yBot, w, h, opts = {}) {
    const {
      brickArch = true,
      mullion = 'transom', // 'transom' | 'fan' | 'grid' | false
      glassCol = GLASS,
      trimCol = BRICK,
      sill = true,
      archDepth = 0.08,
      seg = 8,
    } = opts;
    const r = w / 2;
    const spring = Math.max(yBot + 0.18, yBot + h - r);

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

    const place = (g, offsetOut, col) => {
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

    if (brickArch) {
      const bw = r + 0.19;
      place(mkArch(bw, yBot - 0.04, spring, archDepth * 0.72), 0.01, trimCol);
    }

    place(mkArch(r, yBot, spring, 0.05), archDepth * 0.72, glassCol);

    if (mullion) {
      const mOut = archDepth * 0.72 + 0.052;
      const mBar = (x0m, x1m, y0m, y1m, col = CREAM_TRIM) => {
        const bg = new THREE.BoxGeometry(x1m - x0m, y1m - y0m, 0.032)
          .translate((x0m + x1m) / 2, (y0m + y1m) / 2, 0.016);
        place(bg, mOut, col);
      };
      // Horizontal transom at arch spring line
      mBar(-r * 0.94, r * 0.94, spring - 0.03, spring + 0.03);
      if (mullion === 'fan') {
        // SJSU Tower Hall geometric diamond/arch fanlight bar in arch head + subtle meeting rail
        const midY = yBot + (spring - yBot) * 0.52;
        mBar(-r * 0.94, r * 0.94, midY - 0.022, midY + 0.022, STUCCO_DARK);
        mBar(-r * 0.36, -r * 0.36 + 0.036, spring, spring + r * 0.80);
        mBar(r * 0.36 - 0.036, r * 0.36, spring, spring + r * 0.80);
        mBar(-r * 0.62, r * 0.62, spring + r * 0.44, spring + r * 0.48);
      } else if (mullion === 'grid') {
        // Multi-pane grid for tall auditorium windows
        for (const f of [-0.34, 0.34]) {
          mBar(f * r - 0.022, f * r + 0.022, yBot, spring + r * 0.86);
        }
        const rows = Math.max(2, Math.round((spring - yBot) / 0.85));
        for (let k = 1; k < rows; k++) {
          const ry = yBot + ((spring - yBot) * k) / rows;
          mBar(-r * 0.94, r * 0.94, ry - 0.02, ry + 0.02);
        }
      } else {
        // Clean slim transom + mid-sash bar
        const midY = yBot + (spring - yBot) * 0.55;
        mBar(-r * 0.92, r * 0.92, midY - 0.022, midY + 0.022);
        mBar(-0.022, 0.022, spring, spring + r * 0.85);
      }
    }

    if (sill) {
      const sg = new THREE.BoxGeometry(w + 0.32, 0.13, 0.15).translate(0, yBot - 0.065, 0.075);
      place(sg, 0.02, STUCCO_DARK);
    }
  }

  // Sloped stucco wall buttress mounted against a face ('-u', '+u', '-v', '+v').
  function buttress(face, wallCoord, center, yBot, ySlopeStart, yTop, width, projBot, projTop, col = STUCCO_WARM) {
    const hw = width / 2;
    if (face === '+v') {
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
  // 1. ICONIC 1910 BELL TOWER (NW corner: u in [-21.1, -12.7], v in [-20.3, -13.9])
  //    Matched to 2020 LiDAR (gable peak 27.9 m, corner piers ~23.3 m, eave ~21.2 m)
  //    and ground-entry-arches.jpg, ground-quad.jpg, ground-with-auditorium.jpg, ground-tower-close.jpg.
  // =========================================================================
  const tu0 = -21.1, tu1 = -12.7, tv0 = -20.3, tv1 = -13.9;
  const tum = (tu0 + tu1) / 2, tvm = (tv0 + tv1) / 2;

  // Deep sunk plinth + decorative brick base course with sage/cream diamond accents
  box(tu0 - 0.55, tu1 + 0.45, -0.8, 1.25, tv0 - 0.55, tv1 + 0.45, BRICK);
  box(tu0 - 0.60, tu1 + 0.50, 1.16, 1.38, tv0 - 0.60, tv1 + 0.50, STUCCO_DARK);

  // Main tower stucco shaft (rises to belfry eave at y = 21.2 m per LiDAR)
  box(tu0, tu1, 1.25, 21.2, tv0, tv1, STUCCO);

  // Decorative brick horizontal base-tier band around lower tower (y = 3.95 .. 4.95)
  box(tu0 - 0.08, tu1 + 0.08, 3.95, 4.95, tv0 - 0.08, tv1 + 0.08, BRICK);
  for (let i = -1; i <= 1; i++) {
    box(tu0 - 0.12, tu0 - 0.06, 4.20, 4.72, tvm + i * 1.45 - 0.24, tvm + i * 1.45 + 0.24, SAGE_TILE);
    box(tum + i * 1.9 - 0.26, tum + i * 1.9 + 0.26, 4.20, 4.72, tv0 - 0.12, tv0 - 0.06, SAGE_TILE);
  }

  // Four corner flared base buttresses + stepped flat-topped square corner piers (no round domes!)
  const corners = [
    [tu0, tv0, -1, -1], [tu1, tv0, 1, -1],
    [tu0, tv1, -1, 1],  [tu1, tv1, 1, 1],
  ];
  for (const [cu, cv, su, sv] of corners) {
    // Lower flared haunch (y = 1.25 .. 6.8) with sloped shoulder
    box(
      cu + (su < 0 ? -0.64 : -0.84), cu + (su < 0 ? 0.84 : 0.64),
      1.25, 4.85,
      cv + (sv < 0 ? -0.64 : -0.84), cv + (sv < 0 ? 0.84 : 0.64),
      STUCCO_WARM
    );
    frustum(
      cu + (su < 0 ? -0.64 : -0.84), cu + (su < 0 ? 0.84 : 0.64),
      cv + (sv < 0 ? -0.64 : -0.84), cv + (sv < 0 ? 0.84 : 0.64),
      cu + (su < 0 ? -0.26 : -0.78), cu + (su < 0 ? 0.78 : 0.26),
      cv + (sv < 0 ? -0.26 : -0.78), cv + (sv < 0 ? 0.78 : 0.26),
      4.85, 6.95, STUCCO_WARM
    );
    // Brick collar wrapping the flared haunch
    box(
      cu + (su < 0 ? -0.70 : -0.88), cu + (su < 0 ? 0.88 : 0.70),
      3.90, 4.90,
      cv + (sv < 0 ? -0.70 : -0.88), cv + (sv < 0 ? 0.88 : 0.70),
      BRICK
    );
    // Engaged vertical square corner pier shaft (y = 6.7 .. 22.85 m)
    box(
      cu + (su < 0 ? -0.34 : -0.76), cu + (su < 0 ? 0.76 : 0.34),
      6.7, 22.85,
      cv + (sv < 0 ? -0.34 : -0.76), cv + (sv < 0 ? 0.76 : 0.34),
      STUCCO_WARM
    );
    // Single signature projecting corbel bracket ("ear") just below belfry level (y = 16.2..16.75)
    box(
      cu + (su < 0 ? -0.58 : -0.68), cu + (su < 0 ? 0.68 : 0.58),
      16.20, 16.72,
      cv + (sv < 0 ? -0.58 : -0.68), cv + (sv < 0 ? 0.68 : 0.58),
      STUCCO_DARK
    );
    // Brick band near top of corner pier (y = 20.1 .. 21.1)
    box(
      cu + (su < 0 ? -0.38 : -0.80), cu + (su < 0 ? 0.80 : 0.38),
      20.1, 21.1,
      cv + (sv < 0 ? -0.38 : -0.80), cv + (sv < 0 ? 0.80 : 0.38),
      BRICK
    );
    // Stepped flat-topped square stone cap matching ground-with-auditorium.jpg & LiDAR (~23.3 m)
    box(
      cu + (su < 0 ? -0.26 : -0.68), cu + (su < 0 ? 0.68 : 0.26),
      22.85, 23.22,
      cv + (sv < 0 ? -0.26 : -0.68), cv + (sv < 0 ? 0.68 : 0.26),
      STUCCO_WARM
    );
    box(
      cu + (su < 0 ? -0.30 : -0.72), cu + (su < 0 ? 0.72 : 0.30),
      23.22, 23.38,
      cv + (sv < 0 ? -0.30 : -0.72), cv + (sv < 0 ? 0.72 : 0.30),
      STUCCO_DARK
    );
  }

  // Lower 3-bay brick-framed vertical window composition on West (-u) and North (-v) faces (y = 1.3..8.3 m)
  box(tu0 - 0.14, tu0, 1.3, 8.3, tvm - 1.92, tvm + 1.92, BRICK);
  for (const dv of [-1.22, 0, 1.22]) {
    box(tu0 - 0.19, tu0 - 0.13, 1.45, 3.75, tvm + dv - 0.34, tvm + dv + 0.34, GLASS);
    box(tu0 - 0.21, tu0 - 0.17, 2.95, 3.03, tvm + dv - 0.34, tvm + dv + 0.34, CREAM_TRIM);
    box(tu0 - 0.18, tu0 - 0.13, 4.05, 4.82, tvm + dv - 0.30, tvm + dv + 0.30, CREAM_TRIM);
    box(tu0 - 0.20, tu0 - 0.16, 4.18, 4.68, tvm + dv - 0.19, tvm + dv + 0.19, SAGE_TILE);
    archedWindow('-u', tu0 - 0.12, tvm + dv, 5.15, 0.70, 2.85, { brickArch: false, sill: false, mullion: 'transom' });
  }
  box(tum - 2.12, tum + 2.12, 1.3, 8.3, tv0 - 0.14, tv0, BRICK);
  for (const du of [-1.32, 0, 1.32]) {
    box(tum + du - 0.36, tum + du + 0.36, 1.45, 3.75, tv0 - 0.19, tv0 - 0.13, GLASS);
    box(tum + du - 0.30, tum + du + 0.30, 4.05, 4.82, tv0 - 0.18, tv0 - 0.13, CREAM_TRIM);
    archedWindow('-v', tv0 - 0.12, tum + du, 5.15, 0.72, 2.85, { brickArch: false, sill: false, mullion: 'transom' });
  }

  // Upper Belfry continuous polychrome brick/sage frieze band wrapping all 4 faces (y = 19.6 .. 20.8)
  box(tu0 - 0.08, tu1 + 0.08, 19.65, 20.85, tv0 - 0.08, tv1 + 0.08, BRICK);
  box(tu0 - 0.11, tu1 + 0.11, 19.95, 20.55, tv0 - 0.11, tv1 + 0.11, SAGE_TILE);

  // Steep Triangular Stucco Parapet Gables on North (-v) and South (+v) faces (LiDAR peak = 27.9 m!)
  const gableTop = 27.9;
  const gableEave = 21.1;
  gableTriangle(tv0 - 0.05, tu0, tu1, gableEave, gableTop, 0.56, 'v', STUCCO);
  gableTriangle(tv1 - 0.51, tu0, tu1, gableEave, gableTop, 0.56, 'v', STUCCO);
  for (const gv of [tv0 - 0.08, tv1 - 0.53]) {
    const pts = [
      [tu0 - 0.06, gableEave], [tum, gableTop + 0.16], [tu1 + 0.06, gableEave],
      [tu1 - 0.18, gableEave], [tum, gableTop - 0.22], [tu0 + 0.18, gableEave],
    ];
    extrudeProfile(pts, gv, 0.62, 'v', STUCCO_WARM);
  }

  // Steep Pitched Terracotta Tile Roof cleanly inside the two stucco parapet gables
  gableRoof(tu0 + 0.08, tu1 - 0.08, tv0 + 0.54, tv1 - 0.54, 21.15, 27.35, 'v', 0.28, TILE_BRIGHT);

  // North (-v) and South (+v) Gable Belfry Details (matched to ground-tower-close.jpg & ground-with-auditorium.jpg):
  //   - 4 tall fluted corbel brackets directly under the balcony with shallow shadow recesses between them
  //   - Cantilevered brick & sage-tile balcony parapet with white circular medallion
  //   - Triple round-arched belfry windows above balcony
  for (const [face, fv, sgn] of [['-v', tv0, -1], ['+v', tv1, 1]]) {
    // Recessed dark shadow band tight behind the 4 tall corbel brackets (no floating slits!)
    box(tum - 1.85, tum + 1.85, 18.25, 19.35,
      sgn < 0 ? fv - 0.18 : fv, sgn < 0 ? fv : fv + 0.18, RECESS);
    for (const du of [-1.72, -0.58, 0.58, 1.72]) {
      buttress(face, fv, tum + du, 18.05, 18.60, 19.45, 0.44, 0.22, 0.88, STUCCO_WARM);
    }
    // Balcony slab + brick/tile parapet balustrade
    box(tum - 2.15, tum + 2.15, 19.40, 19.68,
      sgn < 0 ? fv - 0.96 : fv, sgn < 0 ? fv : fv + 0.96, STUCCO_WARM);
    box(tum - 2.12, tum + 2.12, 19.68, 20.72,
      sgn < 0 ? fv - 0.92 : fv, sgn < 0 ? fv : fv + 0.92, BRICK);
    box(tum - 1.75, tum + 1.75, 19.92, 20.50,
      sgn < 0 ? fv - 0.97 : fv + 0.91, sgn < 0 ? fv - 0.91 : fv + 0.97, SAGE_TILE);
    const med = new THREE.CylinderGeometry(0.30, 0.30, 0.10, 10)
      .rotateX(Math.PI / 2)
      .translate(tum, 20.20, fv + sgn * 0.97);
    push(med, CREAM_TRIM);

    // Triple round-arched belfry windows above balcony (center slightly taller)
    archedWindow(face, fv, tum - 1.18, 20.75, 0.88, 2.15, { sill: false, glassCol: RECESS, mullion: 'transom' });
    archedWindow(face, fv, tum,        20.75, 0.94, 2.40, { sill: false, glassCol: RECESS, mullion: 'transom' });
    archedWindow(face, fv, tum + 1.18, 20.75, 0.88, 2.15, { sill: false, glassCol: RECESS, mullion: 'transom' });
  }

  // West (-u) and East (+u) Belfry Details (matched to ground-entry-arches.jpg & ground-with-auditorium.jpg):
  //   - Stepped corbeled Juliet balcony (y = 17.55..19.55) with brick & cream diamond panel
  //   - Paired arched belfry windows inside stucco-and-brick arched tympanum
  //   - Tight curved barrel-tile eyebrow hood hugging the dormer (top ~22.8 m per LiDAR)
  for (const [face, fu, sgn] of [['-u', tu0, -1], ['+u', tu1, 1]]) {
    frustum(
      sgn < 0 ? fu - 0.42 : fu, sgn < 0 ? fu : fu + 0.42, tvm - 0.90, tvm + 0.90,
      sgn < 0 ? fu - 1.02 : fu, sgn < 0 ? fu : fu + 1.02, tvm - 1.48, tvm + 1.48,
      17.45, 18.50, STUCCO_DARK
    );
    box(sgn < 0 ? fu - 1.06 : fu, sgn < 0 ? fu : fu + 1.06,
      18.50, 19.62, tvm - 1.48, tvm + 1.48, STUCCO_WARM);
    box(sgn < 0 ? fu - 1.10 : fu + 1.04, sgn < 0 ? fu - 1.04 : fu + 1.10,
      18.70, 19.44, tvm - 1.20, tvm + 1.20, BRICK);
    box(sgn < 0 ? fu - 1.13 : fu + 1.07, sgn < 0 ? fu - 1.07 : fu + 1.13,
      18.88, 19.26, tvm - 0.44, tvm + 0.44, CREAM_TRIM);

    // Paired belfry windows & arched brick surround
    box(sgn < 0 ? fu - 0.14 : fu, sgn < 0 ? fu : fu + 0.14,
      19.62, 21.80, tvm - 1.40, tvm + 1.40, STUCCO);
    archedWindow(face, fu + sgn * 0.12, tvm - 0.50, 19.65, 0.78, 2.05, { sill: false, glassCol: RECESS, mullion: 'transom' });
    archedWindow(face, fu + sgn * 0.12, tvm + 0.50, 19.65, 0.78, 2.05, { sill: false, glassCol: RECESS, mullion: 'transom' });

    const tympPts = [];
    const tr = 1.52, tSeg = 8;
    tympPts.push([-(tvm - tr), 21.35]);
    for (let i = tSeg; i >= 0; i--) {
      const a = (i / tSeg) * Math.PI;
      tympPts.push([-(tvm + Math.cos(a) * tr), 21.35 + Math.sin(a) * (tr * 0.62)]);
    }
    extrudeProfile(tympPts, sgn < 0 ? fu - 0.22 : fu - 0.02, 0.24, 'u', BRICK);

    // Tight barrel-vault terracotta eyebrow hood blending into steep tile roof
    const hoodPts = [];
    const hr = 1.92, hSeg = 10;
    for (let i = 0; i <= hSeg; i++) {
      const a = Math.PI * (0.14 + 0.72 * i / hSeg);
      hoodPts.push([-(tvm + Math.cos(a) * hr), 21.05 + Math.sin(a) * (hr * 0.86)]);
    }
    for (let i = hSeg; i >= 0; i--) {
      const a = Math.PI * (0.14 + 0.72 * i / hSeg);
      hoodPts.push([-(tvm + Math.cos(a) * (hr - 0.30)), 21.05 + Math.sin(a) * ((hr - 0.30) * 0.86)]);
    }
    extrudeProfile(hoodPts, sgn < 0 ? fu - 0.65 : fu - 1.55, 2.20, 'u', TILE_BRIGHT);
  }

  // =========================================================================
  // 2. FRONT ENTRANCE FACADE, WEST STEPS & WEST ACCESSIBLE RAMP (West -u face)
  //    Matched to ground-entry.jpg, ground-entry-arches.jpg, ground-approach.jpg,
  //    ground-with-auditorium.jpg, and tower-hall-west-ramp.jpg.
  // =========================================================================

  // 2A. North Connecting Loggia/Balcony Bay (u in [-18.45, -12.3], v in [-13.9, -7.6])
  const cu0 = -18.45, cu1 = -12.3, cv0 = -13.9, cv1 = -7.6;
  box(cu0 - 0.1, cu1, -0.8, 1.15, cv0, cv1, BRICK);
  box(cu0, cu1, 1.15, 8.85, cv0, cv1, STUCCO);
  // Crisp front terracotta tile mansard skirt sloping up cleanly to lower west flat roof (y = 11.1 m)
  frustum(cu0 - 0.68, cu0 + 2.75, cv0 - 0.05, cv1 + 0.15,
    cu0 + 1.85, cu0 + 2.75, cv0 - 0.05, cv1 + 0.15, 8.70, 11.05, TILE_BRIGHT);
  box(cu0 - 0.68, cu0 - 0.44, 8.52, 8.76, cv0, cv1, TILE_DARK);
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
  for (const wv of [-12.2, -10.7, -9.2]) {
    archedWindow('-u', cu0, wv, 5.75, 1.02, 2.30, { sill: false, mullion: 'fan' });
  }
  box(cu0 - 0.12, cu0, 1.5, 3.65, -12.6, -11.3, GLASS);
  box(cu0 - 0.16, cu0 - 0.08, 1.4, 1.56, -12.75, -11.15, STUCCO_DARK);

  // 2B. Central Grand Entrance Gable Pavilion (u in [-19.0, -12.3], v in [-7.6, +3.6])
  const eu0 = -19.0, eu1 = -12.3, ev0 = -7.6, ev1 = 3.6, evm = (ev0 + ev1) / 2; // evm = -2.0
  box(eu0 - 0.08, eu1, -0.8, 1.08, ev0 - 0.08, ev1 + 0.08, BRICK);
  box(eu0, eu1, 1.08, 9.05, ev0, ev1, STUCCO);
  // Front gable triangle backing the terracotta gable skirt (depth 2.8 m, stops cleanly at west flat roof!)
  gableTriangle(eu0, ev0, ev1, 9.00, 11.15, 2.85, 'u', STUCCO);
  // Overhanging terracotta tile gable roof skirt (no clipping spike into north loggia!)
  gableRoof(eu0 - 0.88, eu0 + 2.85, ev0 - 0.55, ev1 + 0.45, 8.85, 11.30, 'u', 0.26, TILE_BRIGHT);
  gableRoof(eu0 - 0.86, eu0 - 0.15, ev0 - 0.52, ev1 + 0.42, 8.70, 11.12, 'u', 0.14, TILE_DARK);

  // Lower West Flat Roof Deck behind Front Gable & North Loggia (LiDAR p50 = 11.13 m; tower-hall-west-ramp.jpg)
  box(-16.25, -9.4, 8.80, 11.02, -13.9, 6.2, STUCCO);
  box(-16.10, -9.5, 10.95, 11.12, -13.7, 6.0, FLAT_ROOF);
  // Subtle perimeter parapet coping around lower west flat roof
  box(-16.25, -9.4, 11.02, 11.22, -13.95, -13.55, CREAM_TRIM);
  box(-16.25, -9.4, 11.02, 11.22, 5.85, 6.25, CREAM_TRIM);
  box(-16.28, -15.88, 11.02, 11.22, -13.6, -7.6, CREAM_TRIM);

  // Grand Recessed Semicircular Arched Main Portal (centered at v = evm = -2.0, raised landing y = 0.96 m)
  const W_TERR_Y = 0.96; // matches 5 brick risers (~0.15 m each) above +0.22 m ground
  const mkPortalRing = (rOut, rIn, yBase, depth, seg = 14) => {
    const sh = new THREE.Shape();
    sh.moveTo(-rOut, yBase);
    sh.lineTo(-rOut, yBase + 0.55);
    for (let i = seg; i >= 0; i--) {
      const a = (i / seg) * Math.PI;
      sh.lineTo(Math.cos(a) * rOut, yBase + 0.55 + Math.sin(a) * rOut);
    }
    sh.lineTo(rOut, yBase);
    sh.lineTo(rIn, yBase);
    sh.lineTo(rIn, yBase + 0.55);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI;
      sh.lineTo(Math.cos(a) * rIn, yBase + 0.55 + Math.sin(a) * rIn);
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
  placePortal(mkPortalRing(2.96, 2.52, W_TERR_Y, 0.24), 0.02, BRICK);      // outer brick archivolt
  placePortal(mkPortalRing(2.52, 2.16, W_TERR_Y, 0.18), 0.02, SAGE_TILE);  // polychrome tile band
  placePortal(mkPortalRing(2.16, 1.84, W_TERR_Y, 0.14), 0.02, BRICK_LITE); // inner brick trim
  const doorArch = (rad, yB, depth, seg = 12) => {
    const sh = new THREE.Shape();
    sh.moveTo(-rad, yB); sh.lineTo(rad, yB); sh.lineTo(rad, yB + 0.55);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI;
      sh.lineTo(Math.cos(a) * rad, yB + 0.55 + Math.sin(a) * rad);
    }
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
  };
  placePortal(doorArch(1.86, W_TERR_Y, 0.08), 0.02, RECESS);
  placePortal(doorArch(1.62, W_TERR_Y, 0.06), 0.10, WOOD);
  // Glazed oak double doors + sidelights + arched fanlight transom (ground-entry.jpg)
  box(eu0 - 0.19, eu0 - 0.14, W_TERR_Y + 0.18, W_TERR_Y + 1.98, evm - 0.92, evm - 0.08, GLASS);
  box(eu0 - 0.19, eu0 - 0.14, W_TERR_Y + 0.18, W_TERR_Y + 1.98, evm + 0.08, evm + 0.92, GLASS);
  box(eu0 - 0.19, eu0 - 0.14, W_TERR_Y + 0.18, W_TERR_Y + 1.55, evm - 1.48, evm - 1.06, GLASS);
  box(eu0 - 0.19, eu0 - 0.14, W_TERR_Y + 0.18, W_TERR_Y + 1.55, evm + 1.06, evm + 1.48, GLASS);
  box(eu0 - 0.20, eu0 - 0.14, W_TERR_Y + 0.02, W_TERR_Y + 2.08, evm - 0.05, evm + 0.05, WOOD);
  box(eu0 - 0.20, eu0 - 0.14, W_TERR_Y + 1.96, W_TERR_Y + 2.06, evm - 1.45, evm + 1.45, WOOD);

  // Flanking ground-floor twin-pane windows under single broad red brick arches (ground-entry.jpg)
  for (const sgn of [-1, 1]) {
    const fv = evm + sgn * 4.05;
    // Outer broad brick arch surround
    const sh = new THREE.Shape();
    const ro = 1.02;
    sh.moveTo(-ro, 1.45); sh.lineTo(ro, 1.45); sh.lineTo(ro, 2.35);
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      sh.lineTo(Math.cos(a) * ro, 2.35 + Math.sin(a) * ro);
    }
    sh.closePath();
    const gArch = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false, curveSegments: 1 });
    gArch.rotateY(-Math.PI / 2);
    gArch.translate(eu0 - 0.01, 0, fv);
    push(gArch, BRICK);
    // Twin dark arched panes + cream diamond spandrel medallion
    archedWindow('-u', eu0 - 0.04, fv - 0.44, 1.50, 0.72, 1.38, { brickArch: false, sill: false, mullion: 'transom' });
    archedWindow('-u', eu0 - 0.04, fv + 0.44, 1.50, 0.72, 1.38, { brickArch: false, sill: false, mullion: 'transom' });
    box(eu0 - 0.12, eu0 - 0.06, 2.75, 3.05, fv - 0.18, fv + 0.18, CREAM_TRIM);
    box(eu0 - 0.13, eu0 - 0.10, 2.81, 2.99, fv - 0.11, fv + 0.11, SAGE_TILE);
  }

  // Signature row of 5 second-floor round-arched windows with linked curved polychrome archivolts
  for (let i = -2; i <= 2; i++) {
    const wv = evm + i * 1.72;
    // Concentric curved sage-tile outer archivolt ring (matches ground-entry.jpg; no straight bar!)
    const sh = new THREE.Shape();
    const rOut = 0.87, sp = 7.43;
    sh.moveTo(-rOut, 5.20); sh.lineTo(rOut, 5.20); sh.lineTo(rOut, sp);
    for (let k = 0; k <= 8; k++) {
      const a = (k / 8) * Math.PI;
      sh.lineTo(Math.cos(a) * rOut, sp + Math.sin(a) * rOut);
    }
    sh.closePath();
    const gHood = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 1 });
    gHood.rotateY(-Math.PI / 2);
    gHood.translate(eu0 - 0.005, 0, wv);
    push(gHood, SAGE_TILE);
    archedWindow('-u', eu0 - 0.02, wv, 5.25, 1.22, 2.78, { sill: true, mullion: 'fan', trimCol: BRICK });
  }
  // Continuous proud brick sill band under the 5-window gallery
  box(eu0 - 0.18, eu0, 5.05, 5.26, evm - 4.35, evm + 4.35, BRICK);

  // 2B-ii. West Entry Raised Terrace, 5 Wide Brick Steps, Handrails & North-Side Accessible Ramp
  //        Matched to ground-entry.jpg, ground-with-auditorium.jpg, and tower-hall-west-ramp.jpg.
  const wGndSteps = groundRel(-23.4, evm);    // ~+0.22 m
  const wGndRampN = groundRel(-23.6, -10.5);  // ~+0.12 m
  const wRampTurnY = Math.max(wGndRampN + 0.14, 0.28);

  // Raised concrete entry terrace directly outside the grand arched portal (u: -21.55..-19.0, v: -5.15..+1.15)
  box(-21.55, eu0 + 0.05, -0.50, W_TERR_Y - 0.04, -5.15, 1.15, CONC_SIDE);
  box(-21.55, eu0 + 0.05, W_TERR_Y - 0.04, W_TERR_Y, -5.15, 1.15, CONCRETE);

  // 5 wide red-brick steps descending westward from terrace (-21.55) to brick plaza (-23.35)
  const wStepN = 5;
  for (let s = 0; s < wStepN; s++) {
    const topY = W_TERR_Y - (s + 1) * ((W_TERR_Y - wGndSteps) / (wStepN + 0.15));
    const su0 = -21.55 - (s + 1) * 0.36;
    const su1 = -21.55 - s * 0.36 + 0.04;
    box(su0, su1, -0.50, topY, -4.95, 0.95, s % 2 ? BRICK : BRICK_LITE);
  }
  // Low brick cheek curb on south (+v) edge of steps (no giant green block on right side per ground-entry.jpg!)
  box(-23.45, -21.50, -0.50, W_TERR_Y + 0.04, 0.95, 1.20, BRICK);

  // 4 dark metal tubular handrails on front brick steps (outer north, 2 center door rails, outer south)
  for (const rv of [-4.85, -3.25, -0.75, 0.85]) {
    handrail(-23.35, wGndSteps + 0.02, rv, -21.55, W_TERR_Y, rv, 0.90, 1.8);
  }
  // Short guardrails along south edge of entry terrace
  handrail(-21.55, W_TERR_Y, 1.08, eu0 - 0.10, W_TERR_Y, 1.08, 0.92, 1.4);

  // West Accessible Ramp on the North (-v) side (tower-hall-west-ramp.jpg):
  //   1) Short entry ramp from N-S walk (u=-23.65) east to turn landing (u=-22.40) at v in [-11.15, -9.65]
  slopedSlab(-23.65, -22.40, -11.15, -9.65, -0.50,
    wGndRampN, wRampTurnY, wRampTurnY, wGndRampN, CONCRETE, CONC_SIDE);
  //   2) Level 90-degree turn landing (u in [-22.40, -20.80], v in [-11.15, -9.65])
  box(-22.40, -20.80, -0.50, wRampTurnY - 0.04, -11.15, -9.65, CONC_SIDE);
  box(-22.40, -20.80, wRampTurnY - 0.04, wRampTurnY, -11.15, -9.65, CONCRETE);
  //   3) Main sloped concrete ramp climbing south (+v) from v=-9.65 (y=wRampTurnY) to v=-5.15 (y=W_TERR_Y)
  slopedSlab(-22.40, -20.80, -9.65, -5.15, -0.50,
    wRampTurnY, wRampTurnY, W_TERR_Y, W_TERR_Y, CONCRETE, CONC_SIDE);
  //   4) Signature freestanding low decorative cream/brick/sage-diamond cheek wall along west side of ramp
  //      (clearly visible in tower-hall-west-ramp.jpg, ground-with-auditorium.jpg & left edge of ground-entry.jpg!)
  box(-22.88, -22.44, -0.50, 1.48, -9.55, -5.15, CREAM_TRIM);
  box(-22.92, -22.86, 0.38, 1.24, -9.35, -5.35, SAGE_TILE);
  // Subtle geometric cream vertical panel dividers & center bands on the decorative cheek wall
  for (const dv of [-8.35, -7.35, -6.35]) {
    box(-22.95, -22.90, 0.36, 1.26, dv - 0.05, dv + 0.05, CREAM_TRIM);
  }
  box(-22.95, -22.90, 0.78, 0.84, -9.38, -5.32, CREAM_TRIM);
  box(-22.93, -22.40, 1.46, 1.62, -9.62, -5.08, BRICK);
  //   5) Dark metal tubular handrails on BOTH sides of west ramp + north turn guardrail
  handrail(-23.60, wGndRampN, -11.08, -22.40, wRampTurnY, -11.08, 0.90, 1.4);
  handrail(-22.40, wRampTurnY, -11.08, -20.86, wRampTurnY, -11.08, 0.90, 1.5);
  handrail(-20.86, wRampTurnY, -11.08, -20.86, wRampTurnY, -9.65, 0.90, 1.5);
  handrail(-20.86, wRampTurnY, -9.65, -20.86, W_TERR_Y, -5.15, 0.90, 1.5);
  handrail(-22.36, wRampTurnY, -9.65, -22.36, W_TERR_Y, -5.15, 0.90, 1.5);
  handrail(-23.60, wGndRampN, -9.65, -22.36, wRampTurnY, -9.65, 0.90, 1.4);

  // 2C. South Entrance Stair Turret / Cupola (u in [-18.85, -15.2], v in [+3.6, +6.2])
  //     Matched to ground-entry.jpg, ground-tower-close.jpg, tower-hall-west-ramp.jpg, LiDAR (12.5-13.3 m).
  const stu0 = -18.85, stu1 = -15.20, stv0 = 3.55, stv1 = 6.20;
  box(stu0 - 0.08, stu1, -0.8, 1.12, stv0, stv1 + 0.08, BRICK);
  box(stu0, stu1, 1.12, 11.75, stv0, stv1, STUCCO);
  // Polychrome brick & sage-diamond frieze band near top of turret (ground-entry.jpg & ground-tower-close.jpg)
  box(stu0 - 0.06, stu1 + 0.06, 10.65, 11.62, stv0 - 0.06, stv1 + 0.06, BRICK);
  box(stu0 - 0.09, stu1 + 0.09, 10.88, 11.38, stv0 - 0.09, stv1 + 0.09, SAGE_TILE);
  // Dark semicircular arched louver on -u face (ground-entry.jpg) + upper window on +v face (ground-tower-close.jpg)
  archedWindow('-u', stu0 - 0.02, (stv0 + stv1) / 2, 10.45, 1.38, 1.05, {
    brickArch: false, mullion: false, sill: false, glassCol: RECESS,
  });
  box(stu0 + 1.0, stu1 - 0.9, 8.2, 9.6, stv1, stv1 + 0.08, GLASS);
  box(stu0 + 0.9, stu1 - 0.8, 8.08, 8.22, stv1, stv1 + 0.14, STUCCO_DARK);
  // Gabled terracotta tile roof (ridge along v, overhanging cleanly, peak 13.25 m per LiDAR)
  gableRoof(stu0 - 0.52, stu1 + 0.52, stv0 - 0.50, stv1 + 0.50, 11.65, 13.25, 'v', 0.24, TILE_BRIGHT);
  gableTriangle(stv0 - 0.02, stu0, stu1, 11.65, 13.05, 0.20, 'v', STUCCO_WARM);
  gableTriangle(stv1 - 0.18, stu0, stu1, 11.65, 13.05, 0.20, 'v', STUCCO_WARM);

  // =========================================================================
  // 3. NORTH WING BEHIND BELL TOWER (u in [-12.7, +0.25], v in [-20.7, -14.8])
  //    Matched to ground-quad.jpg, tower-hall.jpg, and 2020 LiDAR (eave 8.4 m, top 11.15 m).
  // =========================================================================
  const nu0 = -12.7, nu1 = 0.25, nv0 = -20.65, nv1 = -14.7;
  box(nu0, nu1 + 0.1, -0.8, 1.25, nv0 - 0.1, nv1, BRICK);
  box(nu0, nu1, 1.25, 8.65, nv0, nv1, STUCCO);
  // Continuous decorative diamond/brick eave frieze band (clearly visible in ground-quad.jpg!)
  box(nu0, nu1 + 0.06, 7.25, 8.05, nv0 - 0.06, nv1, STUCCO_DARK);
  box(nu0, nu1 + 0.08, 7.12, 7.30, nv0 - 0.08, nv1, BRICK);
  box(nu0, nu1 + 0.08, 8.00, 8.18, nv0 - 0.08, nv1, BRICK);
  // Sloped buttresses along the North wall (ground-quad.jpg)
  buttress('-v', nv0, -6.8, -0.8, 4.6, 8.45, 1.1, 0.72, 0.24);
  buttress('-v', nv0, nu1 - 0.55, -0.8, 4.6, 8.45, 1.1, 0.72, 0.24);
  // Tall arched window on east bay of North return (seen on far left of ground-quad.jpg)
  archedWindow('-v', nv0, -2.8, 1.8, 1.85, 4.8, { sill: true, mullion: 'grid' });
  archedWindow('+u', nu1, (nv0 + nv1) / 2, 2.0, 1.75, 4.3, { sill: true, mullion: 'grid' });
  // Hipped terracotta tile roof sloping into the central auditorium mass (LiDAR top 11.15 m)
  frustum(nu0 - 0.1, nu1 + 0.70, nv0 - 0.72, nv1 + 0.2,
    nu0 + 0.2, nu1 - 2.0, nv1 - 0.5, nv1 + 0.2, 8.50, 11.15, TILE_BRIGHT);

  // =========================================================================
  // 4. MORRIS DAILEY AUDITORIUM, SOUTH PAVILION, SOUTH RAMP & EAST STAGE WING
  //    Matched to tower-hall.jpg, tower-hall-south-ramp.jpg, ground-facade.jpg,
  //    ground-tower-close.jpg, and 2020 LiDAR.
  // =========================================================================

  // 4A. SW Stepped Foyer Wing (exact OSM footprint: u in [-18.3, -12.1], v in [+6.2, +14.45],
  //     plus east step-out u in [-15.1, -12.4], v in [+14.45, +15.4])
  const swu0 = -18.25, swu1 = -12.1, swv0 = 6.2, swv1 = 14.45;
  box(swu0 - 0.08, swu1, -0.8, 1.18, swv0, swv1 + 0.08, BRICK);
  box(swu0, swu1, 1.18, 7.65, swv0, swv1, STUCCO);
  // East step-out pocket joining South Buttressed Pavilion
  box(-15.10, -12.1, -0.8, 1.18, 14.40, 15.40, BRICK);
  box(-15.05, -12.1, 1.18, 7.65, 14.40, 15.38, STUCCO);
  // Lower projecting porch wing on west face with terracotta shed awning (tower-hall-west-ramp.jpg)
  box(swu0 - 0.55, swu0 + 0.1, -0.8, 1.12, swv0 + 0.4, swv1 - 1.1, BRICK);
  box(swu0 - 0.50, swu0 + 0.1, 1.12, 4.10, swv0 + 0.45, swv1 - 1.15, STUCCO);
  frustum(swu0 - 1.05, swu0 + 0.15, swv0 + 0.15, swv1 - 0.85,
    swu0 - 0.02, swu0 + 0.15, swv0 + 0.45, swv1 - 1.15, 4.00, 5.25, TILE_BRIGHT);
  // Narrow arched foyer windows on the SW wing (-u and +v gable face per tower-hall-south-ramp.jpg)
  archedWindow('-u', swu0 - 0.50, 8.3, 1.4, 0.90, 2.05, { sill: true, mullion: 'transom' });
  archedWindow('-u', swu0 - 0.50, 11.1, 1.4, 0.90, 2.05, { sill: true, mullion: 'transom' });
  archedWindow('+v', swv1, -17.0, 1.4, 0.88, 2.05, { sill: true, mullion: 'transom' });
  archedWindow('+v', swv1, -15.7, 1.4, 0.88, 2.05, { sill: true, mullion: 'transom' });
  // Upper arched gable window visible beside the tall palm in ground-tower-close.jpg & tower-hall-south-ramp.jpg
  // Covered cleanly by a pitched terracotta gable roof (ridge along v at u = -15.15, matching tower-hall-south-ramp.jpg!)
  gableTriangle(swv1 - 0.30, swu0, swu1, 7.55, 10.65, 0.30, 'v', STUCCO);
  archedWindow('+v', swv1, -15.2, 5.2, 1.05, 2.05, { sill: true, mullion: 'transom' });
  gableRoof(swu0 - 0.58, swu1 + 0.55, swv0 - 0.15, swv1 + 0.55, 7.45, 10.90, 'v', 0.24, TILE_BRIGHT);
  // Secondary east hip connector tying SW gable cleanly into the SW flat roof pocket
  frustum(-15.2, -11.6, swv0, swv1 - 0.4,
    -15.2, -11.6, swv0 + 0.8, swv1 - 1.4, 9.60, 11.10, TILE_BRIGHT);

  // SW Flat Roof Pocket between SW Foyer & MDA Clerestory (LiDAR p50 = 11.22 m; tower-hall-south-ramp.jpg)
  // Tucked cleanly inside the terracotta roof slopes (v <= 13.6) so no grey edge protrudes.
  box(-12.2, -7.2, 8.40, 11.08, 6.2, 13.6, STUCCO);
  box(-12.0, -7.4, 11.08, 11.18, 6.4, 13.4, FLAT_ROOF);

  // 4B. South Buttressed Auditorium Pavilion (u in [-12.4, +0.1], v in [+14.9, +19.4])
  //     Matched to tower-hall-south-ramp.jpg & ground-facade.jpg: clean stucco south wall with
  //     sloped corner buttresses, brick/sage frieze, and hipped tile roof (LiDAR 8.6..11.3 m).
  const spu0 = -12.38, spu1 = 0.08, spv0 = 14.9, spv1 = 19.42;
  box(spu0 - 0.08, spu1 + 0.08, -0.8, 1.32, spv0, spv1 + 0.10, BRICK);
  box(spu0, spu1, 1.32, 8.65, spv0, spv1, STUCCO);
  // Decorative brick & sage frieze under eaves
  box(spu0 - 0.06, spu1 + 0.06, 7.55, 8.25, spv0, spv1 + 0.06, BRICK);
  box(spu0 - 0.09, spu1 + 0.09, 7.75, 8.05, spv0, spv1 + 0.09, SAGE_TILE);
  // Bold sloped stucco corner buttresses (tower-hall-south-ramp.jpg & ground-facade.jpg)
  buttress('-u', spu0, spv1 - 1.0, -0.8, 4.5, 8.45, 1.15, 0.92, 0.26);
  buttress('+v', spv1, spu0 + 0.95, -0.8, 4.5, 8.45, 1.25, 0.92, 0.26);
  buttress('+v', spv1, spu1 - 0.95, -0.8, 4.5, 8.45, 1.25, 0.92, 0.26);
  buttress('+u', spu1, spv1 - 1.0, -0.8, 4.5, 8.45, 1.15, 0.85, 0.24);
  // Hipped terracotta roof covering the South pavilion (LiDAR max = 11.66 m, p95 = 11.15 m)
  frustum(spu0 - 0.68, spu1 + 0.68, spv0 - 0.8, spv1 + 0.72,
    spu0 + 2.2, spu1 - 2.2, spv0 - 0.8, spv1 - 2.6, 8.50, 11.35, TILE_BRIGHT);

  // 4C. Main Morris Dailey Auditorium Perimeter Block (u in [-12.35, +20.15], v in [-14.85, +15.22])
  const au0 = -12.35, au1 = 20.15, av0 = -14.85, av1 = 15.22;
  box(au0, au1 + 0.10, -0.8, 1.28, av0 - 0.10, av1 + 0.10, BRICK);
  box(au0, au1, 1.28, 8.80, av0, av1, STUCCO);
  // Upper brick frieze band beneath the terracotta eaves
  box(au0, au1 + 0.06, 7.75, 8.38, av0 - 0.06, av1 + 0.06, BRICK);

  // North (-v) Auditorium Flank: buttresses + tall arched windows
  for (const bu of [2.5, 8.2, 13.9, 19.2]) {
    buttress('-v', av0, bu, -0.8, 4.5, 8.6, 1.05, 0.82, 0.24);
  }
  for (const wu of [5.35, 11.05, 16.55]) {
    archedWindow('-v', av0, wu, 2.4, 1.80, 4.20, { sill: true, mullion: 'grid' });
  }

  // South (+v) Morris Dailey Auditorium Entrance Wall (u in [0.1, 20.1], v = 15.22):
  //   Matched directly to tower-hall-south-ramp.jpg & tower-hall.jpg!
  //   3 monumental floor-to-eave round-arched window/door bays (red double doors below, multi-pane arch above)
  const S_TERR_Y = 0.86;
  for (const du of [3.7, 10.0, 16.3]) {
    // Tall monumental arched blue-grey multi-pane window rising from terrace to eaves
    archedWindow('+v', av1, du, S_TERR_Y + 0.02, 2.68, 6.75, {
      brickArch: true, sill: false, mullion: 'grid', archDepth: 0.09, seg: 10,
    });
    // Double terracotta-red auditorium exit doors in the lower third of each monumental arch
    box(du - 1.18, du + 1.18, S_TERR_Y, S_TERR_Y + 2.38, av1 + 0.04, av1 + 0.15, DOOR_RED);
    box(du - 0.04, du + 0.04, S_TERR_Y, S_TERR_Y + 2.38, av1 + 0.13, av1 + 0.18, RECESS);
    box(du - 1.24, du + 1.24, S_TERR_Y + 2.35, S_TERR_Y + 2.46, av1 + 0.04, av1 + 0.18, CREAM_TRIM);
  }

  // 4C-ii. South Concrete Forecourt, Raised Entry Terrace, Steps & Long Accessible Ramp
  //        Matched directly to tower-hall-south-ramp.jpg and 2020 LiDAR ground slope!
  const sGndW = groundRel(2.5, 20.5);   // ~+0.13 m at west end
  const sGndE = groundRel(19.5, 19.5);  // ~-0.15 m at east end
  const sPadW = sGndW + 0.03;
  const sPadE = sGndE + 0.03;
  const sPadY = (u) => {
    const t = Math.max(0, Math.min(1, (u - 0.1) / 20.0));
    return sPadW + (sPadE - sPadW) * t;
  };

  // Flush sloped concrete forecourt plaza joining the south auditorium entrance cleanly to the south sidewalk
  slopedSlab(0.10, 20.20, av1, 22.30, -0.60, sPadW, sPadE, sPadE, sPadW, CONCRETE, CONC_SIDE);

  // Raised concrete entry landing running along all 3 monumental south door-windows (v: 15.22..17.15)
  box(0.10, 20.15, -0.60, S_TERR_Y - 0.04, av1, 17.15, CONC_SIDE);
  box(0.10, 20.15, S_TERR_Y - 0.04, S_TERR_Y, av1, 17.15, CONCRETE);

  // Long South Accessible Ramp along front of raised landing (u: 5.0..19.5, v: 17.15..18.65):
  //   Starts flush with east forecourt pad (sPadE ~ -0.12 m) and climbs westward to terrace (S_TERR_Y = +0.86 m)
  slopedSlab(5.0, 19.5, 17.15, 18.65, -0.60, S_TERR_Y, sPadE, sPadE, S_TERR_Y, CONCRETE, CONC_SIDE);
  // Subtle concrete outer curb on south edge of ramp
  slopedSlab(5.0, 19.5, 18.55, 18.70, -0.60, S_TERR_Y + 0.07, sPadE + 0.07, sPadE + 0.07, S_TERR_Y + 0.07, CONC_SIDE, CONC_SIDE);

  // West-end stair landing projecting south (u: 0.10..5.0, v: 17.15..18.75) + 4 wide concrete steps
  box(0.10, 5.00, -0.60, S_TERR_Y - 0.04, 17.15, 18.75, CONC_SIDE);
  box(0.10, 5.00, S_TERR_Y - 0.04, S_TERR_Y, 17.15, 18.75, CONCRETE);
  // South-descending steps (u: 1.85..5.0, v: 18.75..20.15)
  const sStepN = 4;
  for (let s = 0; s < sStepN; s++) {
    const topY = S_TERR_Y - (s + 1) * ((S_TERR_Y - sPadW) / (sStepN + 0.15));
    const svA = 18.75 + s * 0.35 - 0.04;
    const svB = 18.75 + (s + 1) * 0.35;
    box(1.85, 5.00, -0.60, topY, svA, svB, s % 2 ? CONC_SIDE : CONCRETE);
  }
  // West side stair extension leading straight down to the SW walk (u: 0.10..1.85, v: 18.75..21.45, tower-hall-south-ramp.jpg)
  for (let s = 0; s < 5; s++) {
    const topY = S_TERR_Y - (s + 1) * ((S_TERR_Y - sPadW) / 5.2);
    const svA = 18.75 + s * 0.52 - 0.04;
    const svB = 18.75 + (s + 1) * 0.52;
    box(0.12, 1.85, -0.60, topY, svA, svB, s % 2 ? CONC_SIDE : CONCRETE);
  }

  // Dark metal tubular pipe handrails on South Ramp, Terrace & Steps (tower-hall-south-ramp.jpg)
  handrail(5.0, S_TERR_Y, 18.62, 19.5, sPadE, 18.62, 0.90, 1.8);           // outer ramp rail
  handrail(5.5, S_TERR_Y, 17.18, 19.5, S_TERR_Y, 17.18, 0.90, 2.0);        // upper terrace drop guardrail
  handrail(20.08, S_TERR_Y, av1 + 0.15, 20.08, S_TERR_Y, 17.18, 0.90, 1.5); // east terrace end rail
  // South steps handrails (left, center, right) + SW side stair rails
  handrail(4.92, S_TERR_Y, 18.75, 4.92, sPadW, 20.15, 0.90, 1.4);
  handrail(3.40, S_TERR_Y, 18.75, 3.40, sPadW, 20.15, 0.90, 1.4);
  handrail(1.88, S_TERR_Y, 18.75, 1.88, sPadW, 20.15, 0.90, 1.4);
  handrail(0.20, S_TERR_Y, 18.75, 0.20, sPadW, 21.35, 0.90, 1.4);
  handrail(1.78, S_TERR_Y, 18.75, 1.78, sPadW, 21.35, 0.90, 1.4);

  // Broad Continuous Hipped Terracotta Skirt Roof wrapping Morris Dailey Auditorium
  // (Eave at 8.65 m, sloping cleanly up to 11.75 m against the 12.75 m central flat roof — LiDAR match!)
  frustum(
    au0 - 0.15, au1 + 0.75, av0 - 0.78, av1 + 0.78,
    au0 + 2.60, au1 - 1.20, av0 + 4.30, av1 - 4.30,
    8.65, 11.75, TILE_BRIGHT
  );
  box(au0, au1 + 0.70, 8.46, 8.70, av1 + 0.54, av1 + 0.78, TILE_DARK);
  box(au0, au1 + 0.70, 8.46, 8.70, av0 - 0.78, av0 - 0.54, TILE_DARK);

  // 4D. East Stage / Backstage Wing (u in [+20.1, +27.15], v in [-6.45, +10.35])
  const su0 = 20.1, su1 = 27.15, sv0 = -6.45, sv1 = 10.35;
  box(su0, su1 + 0.10, -0.8, 1.28, sv0 - 0.10, sv1 + 0.10, BRICK);
  box(su0, su1, 1.28, 8.75, sv0, sv1, STUCCO);
  box(su0, su1 + 0.06, 7.70, 8.32, sv0 - 0.06, sv1 + 0.06, BRICK);
  for (const bv of [-5.5, -0.5, 4.5, 9.4]) {
    buttress('+u', su1, bv, -0.8, 4.5, 8.55, 1.05, 0.75, 0.24);
  }
  for (const wv of [-3.0, 2.0, 7.0]) {
    archedWindow('+u', su1, wv, 2.5, 1.65, 3.65, { sill: true, mullion: 'grid' });
  }
  // Hipped terracotta roof on East wing (LiDAR 8.6..11.65 m)
  frustum(
    su0 - 0.6, su1 + 0.72, sv0 - 0.72, sv1 + 0.72,
    su0 - 0.6, su1 - 2.3, sv0 + 2.3, sv1 - 2.3,
    8.60, 11.65, TILE_BRIGHT
  );
  // Recessed rectangular stage roof well/box on east wing (visible in tower-hall.jpg & LiDAR ~12.9 m)
  box(20.1, 24.4, 11.1, 12.85, -4.6, 1.8, STUCCO_WARM);
  box(20.4, 24.1, 12.75, 12.92, -4.3, 1.5, TILE_DARK);

  // 4E. Raised Central Morris Dailey Auditorium Flat Roof (LiDAR exact: deck 12.74 m, parapet 13.05 m!)
  //     Matched to tower-hall.jpg, tower-hall-south-ramp.jpg, ground-facade.jpg, ground-tower-close.jpg.
  const cuBox0 = -9.5, cuBox1 = 19.8, cvBox0 = -10.5, cvBox1 = 10.6;
  // Core clerestory mass stops below recessed flat membrane deck (y = 12.66 m)
  box(cuBox0, cuBox1, 10.8, 12.66, cvBox0, cvBox1, STUCCO_WARM);
  // Visible grey-taupe flat membrane roof deck recessed inside perimeter parapet walls
  box(cuBox0 + 0.42, cuBox1 - 0.42, 12.66, 12.75, cvBox0 + 0.42, cvBox1 - 0.42, FLAT_ROOF);
  // 4 perimeter parapet walls (12.66..12.98) + crisp pale coping trim (12.98..13.10)
  box(cuBox0, cuBox1, 12.66, 12.98, cvBox0, cvBox0 + 0.44, STUCCO_WARM);
  box(cuBox0, cuBox1, 12.66, 12.98, cvBox1 - 0.44, cvBox1, STUCCO_WARM);
  box(cuBox0, cuBox0 + 0.44, 12.66, 12.98, cvBox0 + 0.44, cvBox1 - 0.44, STUCCO_WARM);
  box(cuBox1 - 0.44, cuBox1, 12.66, 12.98, cvBox0 + 0.44, cvBox1 - 0.44, STUCCO_WARM);
  box(cuBox0 - 0.05, cuBox1 + 0.05, 12.98, 13.10, cvBox0 - 0.05, cvBox0 + 0.46, CREAM_TRIM);
  box(cuBox0 - 0.05, cuBox1 + 0.05, 12.98, 13.10, cvBox1 - 0.46, cvBox1 + 0.05, CREAM_TRIM);
  box(cuBox0 - 0.05, cuBox0 + 0.46, 12.98, 13.10, cvBox0 + 0.46, cvBox1 - 0.46, CREAM_TRIM);
  box(cuBox1 - 0.46, cuBox1 + 0.05, 12.98, 13.10, cvBox0 + 0.46, cvBox1 - 0.46, CREAM_TRIM);
  // Single low rooftop skylight/exhaust curb matching the one small LiDAR peak (~13.8 m at u=6..8, v=6..8)
  box(5.6, 8.0, 12.70, 13.65, 5.6, 7.6, STUCCO_DARK);
  box(5.52, 8.08, 13.65, 13.78, 5.52, 7.68, CREAM_TRIM);

  // 4F. Single SE Roof Chimney / Vent Tower with Terracotta Gable Cap
  //     Matched to tower-hall-south-ramp.jpg, ground-facade.jpg, ground-tower-close.jpg, and
  //     2020 LiDAR (exact peak 15.65 m at u=21.09, v=8.82; no NE chimney exists in photos or LiDAR!).
  {
    const vu = 21.1, vv = 8.1;
    box(vu - 1.35, vu + 1.35, 10.6, 14.75, vv - 0.95, vv + 0.95, STUCCO_WARM);
    for (const d of [-0.70, 0, 0.70]) {
      box(vu + d - 0.15, vu + d + 0.15, 13.35, 14.40, vv - 1.00, vv - 0.94, RECESS);
      box(vu + d - 0.15, vu + d + 0.15, 13.35, 14.40, vv + 0.94, vv + 1.00, RECESS);
    }
    gableRoof(vu - 1.65, vu + 1.65, vv - 1.25, vv + 1.25, 14.70, 15.65, 'u', 0.20, TILE_BRIGHT);
  }

  // Merge all parts into ONE non-indexed BufferGeometry using the shared solidMaterial() (1 draw call)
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

  // Walkable floor heights for the West Entry Terrace/Steps/Ramp and South Terrace/Steps/Ramp/Forecourt
  mesh.userData.floorAt = (x, z) => {
    const [u, v] = toLocal(x, z);

    // West entrance terrace, brick steps, and north-side accessible ramp
    if (u >= -23.70 && u <= eu0 + 0.05 && v >= -11.20 && v <= 1.20) {
      // Entry terrace
      if (u >= -21.55 && v >= -5.15 && v <= 1.15) return y0 + W_TERR_Y;
      // Wide brick entry steps
      if (u >= -23.40 && u < -21.55 && v >= -4.95 && v <= 0.95) {
        const t = (u - (-23.40)) / (23.40 - 21.55);
        return y0 + wGndSteps + (W_TERR_Y - wGndSteps) * t;
      }
      // Main north-south ramp run ascending to entry terrace
      if (u >= -22.40 && u <= -20.80 && v >= -9.65 && v < -5.15) {
        const t = (v - (-9.65)) / (-5.15 - (-9.65));
        return y0 + wRampTurnY + (W_TERR_Y - wRampTurnY) * t;
      }
      // Turn landing
      if (u >= -22.40 && u <= -20.80 && v >= -11.15 && v < -9.65) return y0 + wRampTurnY;
      // Short entry leg from N-S sidewalk
      if (u >= -23.65 && u < -22.40 && v >= -11.15 && v <= -9.65) {
        const t = (u - (-23.65)) / (23.65 - 22.40);
        return y0 + wGndRampN + (wRampTurnY - wGndRampN) * t;
      }
    }

    // South Morris Dailey terrace, long accessible ramp, west steps, and forecourt pad
    if (u >= 0.05 && u <= 20.25 && v >= av1 - 0.05 && v <= 22.35) {
      // Raised entry terrace along all 3 south arched doors
      if (v <= 17.15 && u <= 20.15) return y0 + S_TERR_Y;
      // West-end stair top landing
      if (u <= 5.00 && v <= 18.75) return y0 + S_TERR_Y;
      // Long east-to-west accessible ramp
      if (u > 5.00 && u <= 19.50 && v > 17.15 && v <= 18.65) {
        const t = (19.50 - u) / (19.50 - 5.00);
        return y0 + sPadE + (S_TERR_Y - sPadE) * t;
      }
      // South-descending concrete steps (u: 1.85..5.00, v: 18.75..20.15)
      if (u >= 1.85 && u <= 5.00 && v > 18.75 && v <= 20.15) {
        const t = (20.15 - v) / (20.15 - 18.75);
        return y0 + sPadW + (S_TERR_Y - sPadW) * t;
      }
      // SW side steps toward walk (u: 0.10..1.85, v: 18.75..21.35)
      if (u >= 0.10 && u < 1.85 && v > 18.75 && v <= 21.35) {
        const t = (21.35 - v) / (21.35 - 18.75);
        return y0 + sPadW + (S_TERR_Y - sPadW) * t;
      }
      // Flush south concrete forecourt pad
      return y0 + sPadY(u);
    }

    return -Infinity;
  };

  return mesh;
}
