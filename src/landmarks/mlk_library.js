// landmarks/mlk_library.js: Dr. Martin Luther King, Jr. Library (KING, OSM w25774796).
// Joint SJSU + City of San José 8-story library at 4th & E. San Fernando (Gunnar Birkerts & Anderson Brulé Architects, 2003).
//
// Architectural composition aligned directly to the 19-vertex OSM footprint:
// - Civic granite plinth sunk 0.8 m below building.base across the exact OSM ring.
// - Two parallel 8-story precast & glass tower bars rotated onto the campus/atrium axis (+34.3 deg):
//     * NE Bar (facing Hugh Gillis / Tower Lawn): warm precast panels, stepped blue ribbon windows, flush 4th-floor
//       reading-room ribbon wrapping Vertex 9, bronze brise-soleil louvers on the SSE face, and NW corner glass stair tower.
//     * SW Bar (facing 4th St & Campus Paseo): 8-story louvered & ribbon-glazed tower with recessed ground café canopy
//       on 4th St and full-height 8-story reflective glass curtain wall lining the Campus V-courtyard.
// - Central glass atrium spine joining both bars with a glazed rooftop skylight strip:
//     * NW (4th & San Fernando) iconic slanted diagonal glass sail rising above the 8-story roofline with top truss
//       and recessed dark vertical reveal separating it from the blank North Tower slab.
//     * SE (SJSU Campus Paseo) V-shaped recessed glass atrium with triangular skylight prism & dark bronze cantilevered fascia.
// - Three 4-story street-grid podium volumes (NW open 2-story corner portal at 4th & San Fernando, San Fernando NE wing,
//   and 4th St SW wing) with deeply recessed paired/single punched windows on levels 3-4.
// - Stepped, light-capped rooftop mechanical penthouse and crisp parapet coping.
import { walkKit } from './walk_kit.js';

export default function mlkLibrary({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const [x0, z0, x1, z1] = building.box;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const y0 = building.base;
  const H = building.h || 39.2; // 39.2 m parapet height (8 tall library stories, 2020 LiDAR verified)

  // Local 2D vertices relative to box center: P[0..18]
  const P = building.rings[0].map(([x, z]) => [x - cx, z - cz]);

  // Exact architectural axes derived from the OSM ring
  // Rotated atrium axis `a` along 8->9 (NW -> SE), cross axis `b` perpendicular (NE -> SW)
  const aDx = P[9][0] - P[8][0], aDz = P[9][1] - P[8][1], aLen = Math.hypot(aDx, aDz) || 1;
  const ax = aDx / aLen, az = aDz / aLen;
  const bx = -az, bz = ax; // +90 deg in (x, z) -> points SW across the atrium

  const toPQ = ([x, z]) => [x * ax + z * az, x * bx + z * bz];
  const fromPQ = (p, q) => [p * ax + q * bx, p * az + q * bz];
  const PQ = P.map(toPQ);

  // Palette researched from ground-level photos of SJSU MLK Library (natural Silicon Valley daylight)
  const C = {
    precast: '#dedad0',      // warm pale limestone-grey precast panels
    precastAlt: '#d4cfc4',   // slightly shaded precast reveal / alternate panel
    precastDark: '#c5bfb3',  // recessed jambs / piers / base trim
    plinth: '#b8b2a7',       // granite civic plinth & corner entrance steps
    bronze: '#665d53',       // anodized architectural bronze spandrel bands & campus fascia
    bronzeDark: '#4d453d',   // deep bronze sunshade louver blades & soffits
    terracotta: '#8e4b3c',   // warm red-brown ground accent wall on campus SW base
    glassBright: '#5482a0',  // sunlit blue-silver atrium sail, stair tower & 4th-floor ribbon
    glassSky: '#6394b2',     // luminous campus skylight prism & roof atrium skylight
    glassCurtain: '#416c87', // 8-story campus atrium curtain wall glass
    glassLobby: '#335968',   // greenish-teal recessed 2-story corner lobby glass
    glassDeep: '#2b4354',    // dark recessed ribbon & punched window glazing
    mullion: '#d2d9df',      // bright silver-aluminum curtain wall mullions & sail truss
    coping: '#505559',       // crisp dark metal parapet coping & window frames
    roof: '#9d9990',         // warm architectural grey-taupe membrane roof deck (mlk-library.jpg)
    penthouse: '#cbc8c0',    // light recessed mechanical penthouse enclosure
    pentLouver: '#e4e7e8',   // bright pale louvered penthouse screen (ground-03.jpg, mlk-library.jpg)
    signWhite: '#f0eee8',    // crisp white/silver individual fascia letters
    solar: '#273848',        // rooftop photovoltaic panel arrays (mlk-library.jpg)
  };

  // Caret Plaza / south plaza fixtures (photos: Commons Mlkjl.jpg, "080 (2)", user photos 1 & 6)
  C.brick = '#a2523f';       // warm red-brown brick screen & planter walls left of the campus doors
  C.brickDark = '#7f3c31';   // darker brick square panel at the entrance end of the screen wall
  C.capstone = '#e4dfd4';    // pale cast-stone coping on brick walls
  C.prismGlass = '#86a9be';  // sky-reflecting glass of the hipped entrance prism & plaza pyramids
  C.benchStone = '#c9c4ba';  // pale granite skylight curbs
  C.lampGlobe = '#fff2ca';   // warm sconces & underpass soffit lights
  C.bikeSilver = '#c8cfd6';  // silver tubular bike rack hoops
  C.bamboo = '#5d8e3f';      // lush clumping bamboo foliage in the slim concrete planter

  const gy = (lx, lz) => (heightAt ? heightAt(lx + cx, lz + cz) : y0) - y0; // local ground height

  const parts = [];
  const add = (geo, col, glow) => parts.push(paint(geo, col, glow ?? (col === C.glassLobby ? 0.48 : col === C.glassDeep ? 0.28 : 0)));

  // Extrude a 2D polygon in local (x, z) from yMin to yMax (guaranteed outward normals)
  function extrudePoly(pts, yMin, yMax, col) {
    if (pts.length < 3 || yMax <= yMin) return;
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], -pts[i][1]);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: yMax - yMin, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, yMin, 0);
    add(geo, col);
  }

  // Oriented box aligned to edge A->B:
  // u0..u1 along A->B (m), yMin..yMax vertical (m), d0..d1 along outward normal n=(dz/L, -dx/L) (m)
  function edgeBox(A, B, u0, u1, yMin, yMax, d0, d1, col, glow) {
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz);
    if (L < 0.05 || u1 <= u0 || yMax <= yMin || d1 <= d0) return;
    const tx = dx / L, tz = dz / L;
    const nx = tz, nz = -tx; // outward normal for CW-in-(x,z) OSM outer ring
    const w = u1 - u0, h = yMax - yMin, d = d1 - d0;
    const um = (u0 + u1) * 0.5, ym = (yMin + yMax) * 0.5, dm = (d0 + d1) * 0.5;
    const mx = A[0] + tx * um + nx * dm;
    const mz = A[1] + tz * um + nz * dm;
    const g = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(tx, 0, tz),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-nx, 0, -nz)
    );
    g.applyMatrix4(mat);
    g.translate(mx, ym, mz);
    add(g, col, glow);
  }

  // Outward-facing quad aligned to edge A->B at offset `d` along outward normal n=(dz/L, -dx/L)
  function edgeQuad(A, B, u0, u1, yMin, yMax, d, col, glow) {
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz);
    if (L < 0.05 || u1 <= u0 || yMax <= yMin) return;
    const tx = dx / L, tz = dz / L;
    const nx = tz, nz = -tx;
    const w = u1 - u0, h = yMax - yMin;
    const um = (u0 + u1) * 0.5, ym = (yMin + yMax) * 0.5;
    const mx = A[0] + tx * um + nx * d;
    const mz = A[1] + tz * um + nz * d;
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateY(Math.PI); // +Z -> -Z so basis maps front normal to +n (outward)
    const mat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(tx, 0, tz),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-nx, 0, -nz)
    );
    g.applyMatrix4(mat);
    g.translate(mx, ym, mz);
    add(g, col, glow);
  }

  // Crisp block fascia lettering reading left-to-right from outside edge A->B (u1 -> u0)
  const SIGN_FONT = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    G: ['01111', '10000', '10000', '10011', '10001', '10001', '01110'],
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'],
    N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    '.': ['000', '000', '000', '000', '000', '010', '010'],
    ',': ['000', '000', '000', '000', '000', '010', '100'],
    ' ': ['000', '000', '000', '000', '000', '000', '000'],
  };
  function addSignText(A, B, text, u0, u1, y0, y1, d, col) {
    const glyphs = [...text].map(ch => SIGN_FONT[ch] || SIGN_FONT[' ']);
    const totalCols = glyphs.reduce((acc, g) => acc + g[0].length + 1.4, -1.4);
    if (totalCols <= 0 || u1 <= u0) return;
    const h = y1 - y0;
    const maxCell = (u1 - u0) / totalCols;
    const cell = Math.min(maxCell, (h / 7) * 0.92);
    const usedW = totalCols * cell;
    const uStart = (u0 + u1) * 0.5 + usedW * 0.5;
    const row = h / 7;
    let colOff = 0;
    for (const g of glyphs) {
      const gw = g[0].length;
      for (let r = 0; r < 7; r++) {
        const bits = g[r];
        let s = -1;
        for (let c = 0; c <= gw; c++) {
          if (bits[c] === '1' && s < 0) s = c;
          if (bits[c] !== '1' && s >= 0) {
            const ua = uStart - (colOff + c) * cell;
            const ub = uStart - (colOff + s) * cell;
            edgeQuad(A, B, ua, ub, y1 - (r + 1) * row, y1 - r * row + 0.004, d, col);
            s = -1;
          }
        }
      }
      colOff += gw + 1.4;
    }
  }

  // Slightly-tapered 4-sided prism from bottom ring `bot` at `yMin` to top ring `top` at `yMax`
  function addTaperedPrism(bot, top, yMin, yMax, col) {
    const n = bot.length;
    if (n < 3 || top.length !== n || yMax <= yMin) return;
    let ix = 0, iz = 0;
    for (let i = 0; i < n; i++) { ix += bot[i][0] + top[i][0]; iz += bot[i][1] + top[i][1]; }
    const inside = [ix / (2 * n), (yMin + yMax) * 0.5, iz / (2 * n)];
    const tris = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const b0 = [bot[i][0], yMin, bot[i][1]], b1 = [bot[j][0], yMin, bot[j][1]];
      const t0 = [top[i][0], yMax, top[i][1]], t1 = [top[j][0], yMax, top[j][1]];
      tris.push([b0, b1, t1], [b0, t1, t0]);
    }
    for (let i = 1; i < n - 1; i++) {
      tris.push(
        [[top[0][0], yMax, top[0][1]], [top[i][0], yMax, top[i][1]], [top[i + 1][0], yMax, top[i + 1][1]]],
        [[bot[0][0], yMin, bot[0][1]], [bot[i + 1][0], yMin, bot[i + 1][1]], [bot[i][0], yMin, bot[i][1]]]
      );
    }
    addFacets(tris, inside, col);
  }

  // Axis-aligned box in rotated atrium (p, q) space
  function pqBox(p0, p1, q0, q1, yMin, yMax, col) {
    if (p1 <= p0 || q1 <= q0 || yMax <= yMin) return;
    const w = p1 - p0, h = yMax - yMin, d = q1 - q0;
    const pm = (p0 + p1) * 0.5, qm = (q0 + q1) * 0.5, ym = (yMin + yMax) * 0.5;
    const [mx, mz] = fromPQ(pm, qm);
    const g = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(ax, 0, az),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-bx, 0, -bz)
    );
    g.applyMatrix4(mat);
    g.translate(mx, ym, mz);
    add(g, col);
  }

  // Thin square beam between two local 3D points [x, y, z]
  function beam(A, B, w, col) {
    const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
    const len = d.length();
    if (len < 0.02) return;
    const g = new THREE.BoxGeometry(w, w, len);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()));
    g.translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
    add(g, col);
  }

  // Flat triangles [[a, b, c], ...] wound so each faces away from the interior point `inside`
  function addFacets(tris, inside, col) {
    const pos = [];
    for (const [a, b, c] of tris) {
      const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        .cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
      const out = n.x * (a[0] - inside[0]) + n.y * (a[1] - inside[1]) + n.z * (a[2] - inside[2]);
      pos.push(...a, ...(out >= 0 ? b : c), ...(out >= 0 ? c : b));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    add(g, col);
  }

  // Helper: dark metal parapet coping cap running along an edge A->B
  function addCoping(A, B, yTop, inset = 0.45, thick = 0.24, proud = 0.08) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    edgeBox(A, B, -proud, L + proud, yTop, yTop + thick, -inset, proud, C.coping);
  }

  // Helper: subtle architectural horizontal panel-joint reveals along a precast facade
  function addPanelJoints(A, B, u0, u1, ys) {
    for (const y of ys) edgeQuad(A, B, u0, u1, y - 0.05, y + 0.05, 0.04, C.precastDark);
  }

  // Helper: Birkerts stepped ribbon window + bronze spandrel band + optional projecting brise-soleil louvers
  // Matches the real 8-story 39.2 m MLK Library facade rhythm (levels 2,3,5,6,7,8 + flush 4th floor at 14.7..19.6 m)
  const FLOOR_Y = [0.35, 5.5, 10.1, 14.7, 19.6, 24.2, 28.8, 33.4];
  const FLOOR_H = [5.15, 4.6, 4.6, 4.9, 4.6, 4.6, 4.6, 4.6];
  function addTowerFacade(A, B, opts = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const u0 = opts.u0 ?? 1.5;
    const u1 = opts.u1 ?? (L - 1.5);
    const span = u1 - u0;
    if (span < 3) return;
    const louvers = opts.louvers ?? false;
    const flush4 = opts.flush4 ?? true;
    const flush4U0 = opts.flush4U0 ?? u0;
    const flush4U1 = opts.flush4U1 ?? u1;
    const lowFloors = opts.lowFloors ?? [1, 2]; // 0-indexed: 1=Floor2, 2=Floor3
    const highFloors = opts.highFloors ?? [4, 5, 6, 7]; // Floors 5,6,7,8
    const spandrelU0 = opts.spandrelU0 ?? 0.04;
    const spandrelU1 = opts.spandrelU1 ?? (L - 0.04);

    // Floor 4: iconic continuous flush blue-glass reading-room ribbon (just below the 20 m podium parapet)
    if (flush4) {
      const y4 = FLOOR_Y[3], h4 = FLOOR_H[3];
      edgeQuad(A, B, flush4U0, flush4U1, y4 + 0.55, y4 + h4 - 0.55, 0.09, C.glassBright);
      edgeQuad(A, B, flush4U0, flush4U1, y4 + 0.45, y4 + 0.57, 0.12, C.coping);
      edgeQuad(A, B, flush4U0, flush4U1, y4 + h4 - 0.57, y4 + h4 - 0.45, 0.12, C.coping);
      const nMul = Math.max(2, Math.round((flush4U1 - flush4U0) / 3.8));
      for (let i = 0; i <= nMul; i++) {
        const u = flush4U0 + ((flush4U1 - flush4U0) * i) / nMul;
        edgeQuad(A, B, u - 0.06, u + 0.06, y4 + 0.55, y4 + h4 - 0.55, 0.13, C.mullion);
      }
    }

    // Stepped ribbon windows with anodized bronze spandrel bands & optional projecting brise-soleil louvers
    const allFloors = [...lowFloors, ...highFloors];
    for (const fl of allFloors) {
      const yb = FLOOR_Y[fl], fh = FLOOR_H[fl];
      // Continuous bronze spandrel header band running cleanly across the facade
      edgeQuad(A, B, spandrelU0, spandrelU1, yb + fh - 1.25, yb + fh - 0.58, 0.07, C.bronze);
      // Main ribbon glass strip
      edgeQuad(A, B, u0, u1, yb + 1.55, yb + fh - 1.25, 0.08, C.glassDeep);
      // Signature stepped "drop-down" reading-nook glass accents (alternating per story)
      const nDrops = Math.max(2, Math.round(span / 9.0));
      for (let d = 0; d < nDrops; d++) {
        const phase = ((fl * 0.37 + d * 0.91) % 1);
        const du0 = u0 + (d + 0.18 + phase * 0.25) * (span / nDrops);
        const du1 = Math.min(u1 - 0.5, du0 + Math.min(2.6, span / (nDrops * 2.5)));
        if (du1 > du0 + 0.5) {
          edgeQuad(A, B, du0, du1, yb + 0.65, yb + 1.60, 0.08, C.glassBright);
        }
      }
      // Subtle vertical mullions in the ribbon
      const nRib = Math.max(2, Math.round(span / 5.4));
      for (let i = 1; i < nRib; i++) {
        const u = u0 + (span * i) / nRib;
        edgeQuad(A, B, u - 0.05, u + 0.05, yb + 1.55, yb + fh - 1.25, 0.11, C.coping);
      }

      // Projecting horizontal brise-soleil sunshade canopy (inset from corners so blades never poke past corners)
      if (louvers && (fl >= 4 || opts.louversLow)) {
        const yl = yb + fh - 1.05;
        const lu0 = Math.max(0.85, u0 - 0.1);
        const lu1 = Math.min(L - 0.85, u1 + 0.1);
        if (lu1 > lu0 + 1.0) {
          edgeBox(A, B, lu0, lu1, yl, yl + 0.14, 0.06, 1.05, C.bronzeDark);
          edgeBox(A, B, lu0, lu1, yl + 0.08, yl + 0.19, 0.88, 1.12, C.bronze);
          const nBrk = Math.max(2, Math.round((lu1 - lu0) / 7.5));
          for (let i = 0; i <= nBrk; i++) {
            const u = lu0 + ((lu1 - lu0) * i) / nBrk;
            edgeBox(A, B, u - 0.06, u + 0.06, yl - 0.20, yl + 0.14, 0.04, 1.08, C.bronze);
          }
        }
      }
    }
  }

  // Helper: 4-story street podium punched square/paired window bays (quad-based for crisp low-tri look)
  function addPodiumWindows(A, B, u0, u1, rowYs, rowH = 2.35) {
    const span = u1 - u0;
    const bayW = 5.5;
    const count = Math.max(1, Math.floor(span / bayW));
    const pad = (span - count * bayW) * 0.5;
    for (const y of rowYs) {
      // Horizontal precast joint course below each window row
      edgeQuad(A, B, u0 - 0.8, u1 + 0.8, y - 0.48, y - 0.40, 0.04, C.precastDark);
      for (let i = 0; i < count; i++) {
        const bx0 = u0 + pad + i * bayW + 0.35;
        // Wide paired window (2.55 m wide)
        edgeQuad(A, B, bx0, bx0 + 2.55, y, y + rowH, 0.07, C.glassDeep);
        edgeQuad(A, B, bx0 - 0.06, bx0 + 2.61, y - 0.09, y + 0.04, 0.10, C.precastDark);
        edgeQuad(A, B, bx0 + 1.21, bx0 + 1.34, y, y + rowH, 0.10, C.precast);
        edgeQuad(A, B, bx0, bx0 + 2.55, y + rowH * 0.56, y + rowH * 0.64, 0.10, C.coping);
        // Companion narrow vertical window (1.05 m wide)
        const nx0 = bx0 + 3.2;
        edgeQuad(A, B, nx0, nx0 + 1.05, y, y + rowH, 0.07, C.glassDeep);
        edgeQuad(A, B, nx0 - 0.05, nx0 + 1.10, y - 0.09, y + 0.04, 0.10, C.precastDark);
        edgeQuad(A, B, nx0, nx0 + 1.05, y + rowH * 0.56, y + rowH * 0.64, 0.10, C.coping);
      }
    }
  }

  // Helper: Curtain wall glazing + crisp horizontal & vertical aluminum mullions on any edge A->B
  function addCurtainWall(A, B, u0, u1, yMin, yMax, glassCol, outOff = 0.0, mulSpacing = 3.2, flSpacing = 4.6) {
    const span = u1 - u0;
    if (span < 0.5 || yMax <= yMin) return;
    edgeQuad(A, B, u0, u1, yMin, yMax, outOff + 0.07, glassCol);
    for (let y = yMin; y <= yMax + 0.1; y += flSpacing) {
      edgeQuad(A, B, u0, u1, Math.min(y, yMax - 0.08), Math.min(y + 0.12, yMax), outOff + 0.12, C.mullion);
    }
    const nv = Math.max(2, Math.round(span / mulSpacing));
    for (let i = 0; i <= nv; i++) {
      const u = u0 + (span * i) / nv;
      edgeQuad(A, B, u - 0.06, u + 0.06, yMin, yMax, outOff + 0.12, C.mullion);
    }
  }

  // =========================================================================
  // 1. CIVIC PLINTH + EAST OVERHANG COVERED BREEZEWAY GEOMETRY (around P[9])
  // =========================================================================
  // At the NE-Bar east corner P[9], the upper 7 stories (y = 4.65..H) cantilever out to P[9],
  // while the ground floor sets back to create a ~5.0 m wide walkable covered breezeway/tunnel
  // between the recessed lobby glass wall and the detached monumental grey concrete support pier.
  const e910Dx = P[10][0] - P[9][0], e910Dz = P[10][1] - P[9][1], e910Len = Math.hypot(e910Dx, e910Dz) || 1;
  const u910x = e910Dx / e910Len, u910z = e910Dz / e910Len;
  const n910x = u910z, n910z = -u910x; // outward SE normal of edge 9->10
  const recessAlong89 = 9.45; // back from P[9] along 8->9 -> leaves ~5.05 m clear NE tunnel mouth beside the 4.2 m pier
  const recessAlong910 = 8.0; // back from P[9] along 9->10 -> leaves ~4.91 m clear SE tunnel mouth beside the pier
  const pRecess = PQ[9][0] - recessAlong89;
  const R8 = fromPQ(pRecess, PQ[9][1]);
  const R10 = [P[9][0] + u910x * recessAlong910, P[9][1] + u910z * recessAlong910];
  const qRecess = toPQ(R10)[1];
  const Rin = fromPQ(pRecess, qRecess);
  const gTunnel = Math.max(gy(...R8), gy(...Rin), gy(...R10), gy(...P[9]));

  // Civic plinth cut back at P[9] so the breezeway floor stays completely flat and walkable
  const plinthPoly = [...P.slice(0, 9), R8, Rin, R10, ...P.slice(10)];
  extrudePoly(plinthPoly, -0.8, 0.35, C.plinth);

  // Flush concrete breezeway floor (4 cm above ground, sunk -0.6 m so slopes never show a gap)
  const tunnelFloorPoly = [
    fromPQ(pRecess - 0.1, PQ[9][1] - 0.7),
    fromPQ(PQ[9][0] + 0.7, PQ[9][1] - 0.7),
    [R10[0] + n910x * 0.9, R10[1] + n910z * 0.9],
    fromPQ(pRecess - 0.1, qRecess + 0.1),
  ];
  extrudePoly(tunnelFloorPoly, gTunnel - 0.6, gTunnel + 0.04, '#d6d0c4');

  // =========================================================================
  // 2. NE 8-STORY TOWER BAR (North/East Campus Wing + North Slab behind San Fernando)
  // =========================================================================
  const neBarPoly = [
    fromPQ(-39.5, -18.95), // NW-NE corner (meets glass stair tower at 2-3)
    P[5], P[6], P[7], P[8], P[9], P[10], // exact OSM NE + mid-notch + SE campus slice
    fromPQ(-39.5, PQ[10][1]), // NW-SW corner (meets central glass atrium)
  ];
  const neBarGroundPoly = [
    fromPQ(-39.5, -18.95),
    P[5], P[6], P[7], P[8], R8, Rin, R10, P[10],
    fromPQ(-39.5, PQ[10][1]),
  ];
  // Upper 7 stories cantilever out to P[9]; ground floor steps back to R8 -> Rin -> R10
  // Extrude solid walls to H - 0.12 so the inset grey membrane roof deck at H - 0.12..H - 0.04 reads clearly from above
  extrudePoly(neBarPoly, 4.65, H - 0.12, C.precast);
  extrudePoly(neBarGroundPoly, 0.35, 4.65, C.precast);
  extrudePoly(neBarPoly.map(([x, z]) => [x * 0.992, z * 0.992]), H - 0.12, H - 0.04, C.roof);

  // Crisp dark soffit slab under the cantilevered east corner wedge (y = 4.45..4.65)
  const overhangSoffitPoly = [
    fromPQ(pRecess - 0.05, PQ[9][1] + 0.05),
    fromPQ(PQ[9][0] - 0.12, PQ[9][1] + 0.05),
    [R10[0] - n910x * 0.05, R10[1] - n910z * 0.05],
    fromPQ(pRecess - 0.05, qRecess + 0.05),
  ];
  extrudePoly(overhangSoffitPoly, 4.45, 4.65, C.bronzeDark);
  // Subtle recessed soffit ceiling light strips along the breezeway walk line
  pqBox(pRecess + 1.6, pRecess + 4.0, PQ[9][1] + 2.4, PQ[9][1] + 2.75, 4.43, 4.46, C.lampGlobe);
  pqBox(pRecess + 2.1, pRecess + 4.5, qRecess - 2.4, qRecess - 2.05, 4.43, 4.46, C.lampGlobe);

  // Recessed ground-floor lobby glass storefront walls inside the covered breezeway (R8 -> Rin & Rin -> R10)
  for (const [A, B, bays] of [[R8, Rin, 4], [Rin, R10, 3]]) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    edgeBox(A, B, 0.0, L, gTunnel - 0.15, gTunnel + 0.35, 0.0, 0.14, C.bronzeDark); // low base kickplate
    edgeBox(A, B, 0.08, L - 0.08, gTunnel + 0.35, 4.35, 0.0, 0.10, C.glassLobby);  // dark lobby glass
    edgeBox(A, B, 0.0, L, 3.20, 3.32, 0.08, 0.17, C.bronzeDark);                    // bronze transom bar
    edgeBox(A, B, 0.0, L, 4.32, 4.48, 0.0, 0.18, C.bronze);                         // bronze head beam
    for (let i = 0; i <= bays; i++) {
      const u = (L * i) / bays;
      edgeBox(A, B, Math.max(0, u - 0.08), Math.min(L, u + 0.08), gTunnel + 0.32, 4.38, 0.08, 0.18, C.bronzeDark);
    }
  }
  // Clean corner bronze mullion post where the two recessed storefront walls meet at Rin
  pqBox(pRecess - 0.04, pRecess + 0.20, qRecess - 0.20, qRecess + 0.04, gTunnel - 0.1, 4.48, C.bronzeDark);

  // Detached monumental precast-clad support pier at P[9] (y = -0.5..4.65; matches warm precast wall in ground-01 & ground-04)
  // ~4.2 m along P[8]->P[9] x ~2.2 m perpendicular, angled cleanly parallel to P[9]->P[10] under the corner.
  const pierBasePQ = [
    [PQ[9][0] - 4.40, PQ[9][1] + 0.04],
    [PQ[9][0] - 0.20, PQ[9][1] + 0.04],
    [PQ[9][0] - 1.30, PQ[9][1] + 2.24],
    [PQ[9][0] - 4.40, PQ[9][1] + 2.24],
  ];
  const pierTopPQ = [
    [PQ[9][0] - 4.32, PQ[9][1] + 0.10],
    [PQ[9][0] - 0.28, PQ[9][1] + 0.10],
    [PQ[9][0] - 1.34, PQ[9][1] + 2.18],
    [PQ[9][0] - 4.32, PQ[9][1] + 2.18],
  ];
  const pierBasePts = pierBasePQ.map(([p, q]) => fromPQ(p, q));
  const pierTopPts = pierTopPQ.map(([p, q]) => fromPQ(p, q));
  extrudePoly(pierBasePts, -0.5, gTunnel + 0.06, C.precastDark);
  addTaperedPrism(pierBasePts, pierTopPts, gTunnel + 0.06, 4.65, C.precast);
  // Small dark bronze dedication plaque seated flush on the pier's SE face (ground-01, ground-04)
  {
    const seA = pierBasePts[1], seB = pierBasePts[2];
    const seLen = Math.hypot(seB[0] - seA[0], seB[1] - seA[1]);
    edgeQuad(seA, seB, seLen * 0.32, seLen * 0.68, 1.55, 2.02, 0.05, C.bronzeDark);
  }

  // Parapet coping on all outer NE Bar edges
  addCoping(P[5], P[6], H);
  addCoping(P[6], P[7], H);
  addCoping(P[7], P[8], H);
  addCoping(P[8], P[9], H);
  addCoping(P[9], P[10], H);
  addCoping(fromPQ(-39.5, -18.95), P[5], H);
  addCoping(fromPQ(-39.5, PQ[10][1]), fromPQ(-39.5, -18.95), H);

  // NE Bar — SE Campus Face (Edge 9->10, 23.4 m): SUNSHADE LOUVERS + stepped ribbons + flush 4th floor wrapping Vertex 9!
  addTowerFacade(P[9], P[10], {
    u0: 1.5, u1: 21.8, louvers: true, louversLow: true,
    flush4: true, flush4U0: 0.0, flush4U1: 21.6,
  });

  // NE Bar — NE Campus Lawn Face (Edge 8->9, 37.6 m): NO louvers; stepped blue ribbons on left 60%, paired service slits on right 35%
  addTowerFacade(P[8], P[9], {
    u0: 15.2, u1: 37.5, louvers: false,
    flush4: true, flush4U0: 15.0, flush4U1: 37.6,
  });
  // Ground-floor recessed campus storefront & dark-bronze band along 8->9 (stops cleanly before the R8 breezeway mouth)
  edgeQuad(P[8], P[9], 0.04, 37.56, 4.65, 5.35, 0.08, C.bronze);
  edgeQuad(P[8], P[9], 16.0, 27.6, 0.65, 4.55, 0.07, C.glassDeep);
  for (const u of [20.0, 24.0, 27.8]) {
    edgeBox(P[8], P[9], u - 0.35, u + 0.35, 0.35, 4.6, 0.05, 0.22, C.precast);
  }
  // Subtle warm base plinth strip on the solid service end of 8->9
  edgeQuad(P[8], P[9], 1.5, 14.5, 0.35, 3.8, 0.06, C.precastAlt);
  // Paired small vertical service/stair slits on the solid right (NW) half of Edge 8->9 (ground-02, ground-09)
  for (const yb of [7.2, 11.8, 16.4, 21.3, 25.9, 30.5, 35.1]) {
    edgeQuad(P[8], P[9], 3.8, 4.45, yb, yb + 1.25, 0.08, C.glassDeep);
    edgeQuad(P[8], P[9], 4.85, 5.5, yb, yb + 1.25, 0.08, C.glassDeep);
    edgeQuad(P[8], P[9], 10.6, 11.2, yb + 0.1, yb + 1.05, 0.08, C.glassDeep);
  }
  // Full-height recessed vertical stairwell glazing inside notch 5->6->7->8 (ground-02, ground-09 right)
  addCurtainWall(P[6], P[7], 1.0, 10.0, 1.0, H - 0.9, C.glassCurtain, 0.0, 2.8, 4.6);
  // Clean horizontal joint courses on upper NE wall behind 4->5
  const neNorthA = fromPQ(-39.5, -18.95);
  addPanelJoints(neNorthA, P[5], 0.2, 41.0, [24.2, 28.8, 33.4, 38.0]);
  addCurtainWall(neNorthA, P[5], 1.0, 6.2, 19.6, H - 0.8, C.glassBright, 0.0, 2.5, 4.6);

  // NE Bar — NW Blank Precast Wall facing 4th & San Fernando (left side of ground-11, ground-12, ground-16)
  // Smooth pale precast with crisp horizontal & vertical panel joints right up to the projecting glass sail (no dark window slot).
  const neNwRight = fromPQ(-39.5, PQ[10][1]);
  const neNwLeft = fromPQ(-39.5, -18.95);
  addPanelJoints(neNwRight, neNwLeft, 3.2, 20.5, [24.2, 28.8, 33.4, 38.0]);
  for (const u of [8.5, 14.2]) {
    edgeQuad(neNwRight, neNwLeft, u - 0.05, u + 0.05, 20.0, H - 0.3, 0.04, C.precastDark);
  }

  // Projecting NW-NE Corner Glass Staircase Tower (exact OSM notch 1->2->3, left edge of upper tower in ground-11 & ground-12)
  const H_STAIR = H - 0.7; // LiDAR 38.5-39.1 m: stops cleanly ~0.7 m below main 39.2 m parapet
  const stairTowerPoly = [
    fromPQ(-46.2, -19.2),
    fromPQ(-39.4, -19.2),
    fromPQ(-39.4, -14.2),
    fromPQ(-46.2, -14.2),
  ];
  extrudePoly(stairTowerPoly, 19.4, H_STAIR, C.glassBright);
  const stNW_A = fromPQ(-46.2, -14.2), stNW_B = fromPQ(-46.2, -19.2);
  const stNE_A = fromPQ(-46.2, -19.2), stNE_B = fromPQ(-39.4, -19.2);
  addCurtainWall(stNW_A, stNW_B, 0.0, 5.0, 19.5, H_STAIR, C.glassBright, 0.02, 2.5, 4.6);
  addCurtainWall(stNE_A, stNE_B, 0.0, 6.8, 19.5, H_STAIR, C.glassBright, 0.02, 2.2, 4.6);
  extrudePoly([P[1], P[2], P[3], fromPQ(-46.2, -14.2)], 0.35, 19.8, C.precastAlt);
  addCoping(stNW_A, stNW_B, H_STAIR, 0.3, 0.22, 0.08);
  addCoping(stNE_A, stNE_B, H_STAIR, 0.3, 0.22, 0.08);

  // =========================================================================
  // 3. SW 8-STORY TOWER BAR (4th Street Rotated Tower + Campus South Wing)
  // =========================================================================
  const swNwInner = fromPQ(PQ[18][0], PQ[11][1]);
  const swBarPoly = [
    P[11], P[12], P[13], P[14], P[16], P[17], P[18], swNwInner,
  ];
  extrudePoly(swBarPoly, 0.35, H - 0.12, C.precast);
  extrudePoly(swBarPoly.map(([x, z]) => [x * 0.992, z * 0.992]), H - 0.12, H - 0.04, C.roof);

  // Parapet coping on SW Bar
  addCoping(P[11], P[12], H);
  addCoping(P[12], P[13], H);
  addCoping(P[13], P[14], H);
  addCoping(P[14], P[16], H);
  addCoping(P[16], P[17], H);
  addCoping(P[17], P[18], H);
  addCoping(P[18], swNwInner, H);

  // SW Bar — Inner Campus V-Courtyard Wall (Edge 11->12, 15.9 m):
  // Full-height glass curtain wall rising above the solid pale precast Floor 2 apron (ground-01, ground-04, ground-15)
  addCurtainWall(P[11], P[12], 0.1, 14.9, 10.6, H - 0.8, C.glassCurtain, 0.0, 2.9, 4.6);
  // Subtle lower triangular glazing tucked between pyramid apex and Floor 2 apron
  {
    const dx = P[12][0] - P[11][0], dz = P[12][1] - P[11][1], L = Math.hypot(dx, dz);
    const tx = dx / L, tz = dz / L, nx = tz, nz = -tx;
    const pt = (u, y, d) => [P[11][0] + tx * u + nx * d, y, P[11][1] + tz * u + nz * d];
    // Horizontal precast joint course on the solid Floor 2 precast spandrel below the glass
    edgeQuad(P[11], P[12], 0.0, 15.9, 8.2, 8.28, 0.04, C.precastDark);
    // Crisp dark sill flashing along the bottom of the V-courtyard glass
    edgeBox(P[11], P[12], 0.0, 15.0, 10.42, 10.62, 0.0, 0.16, C.mullion);
    // Corner precast pier on the outer (SE) edge of 11->12
    edgeBox(P[11], P[12], 14.9, 15.9, 0.35, H, 0.0, 0.14, C.precast);
    // Subtle angled glass fill right above the pyramid shoulder near P[11]
    const g0 = pt(0.1, 9.4, 0.07), g1 = pt(4.6, 10.58, 0.07), g2 = pt(0.1, 10.58, 0.07);
    addFacets([[g0, g1, g2]], pt(1.5, 10.2, -1.0), C.glassCurtain);
  }

  // SW Bar — SE Campus Face (Edge 12->13, 23.1 m): SUNSHADE LOUVERS + stepped ribbons + flush 4th floor
  addTowerFacade(P[12], P[13], {
    u0: 1.6, u1: 21.4, louvers: true, louversLow: true,
    flush4: true, flush4U0: 1.8, flush4U1: 20.5,
  });

  // SW Bar — SW Outer Face along Paseo / 4th St (Edges 13->14, 16->17, and upper wall above 14->16)
  addTowerFacade(P[13], P[14], {
    u0: 1.4, u1: 19.4, louvers: true, louversLow: false,
    flush4: true, flush4U0: 1.2, flush4U1: 19.6,
  });
  // Full-height 8-story vertical glass stairwell bay at the P[16] notch beside the SW 4-story podium (ground-03, mlk-library.jpg)
  addCurtainWall(P[16], P[17], 0.1, 5.2, 5.2, H - 0.8, C.glassBright, 0.02, 2.5, 4.6);
  addTowerFacade(P[16], P[17], {
    u0: 6.2, u1: 27.4, louvers: true, louversLow: false,
    flush4: true, flush4U0: 6.0, flush4U1: 28.9,
    spandrelU0: 5.5, spandrelU1: 28.86,
  });
  // Ground-floor recessed storefront & dark bronze band along 4th St side (16->17) & south side (13->14)
  edgeQuad(P[16], P[17], 0.04, 28.86, 4.65, 5.35, 0.08, C.bronze);
  edgeQuad(P[16], P[17], 2.0, 26.8, 0.65, 4.65, 0.07, C.glassDeep);
  for (const u of [7.0, 12.0, 17.0, 22.0]) {
    edgeBox(P[16], P[17], u - 0.35, u + 0.35, 0.35, 4.7, 0.05, 0.20, C.precast);
  }
  edgeQuad(P[13], P[14], 0.04, 20.76, 4.65, 5.35, 0.08, C.bronze);
  edgeQuad(P[13], P[14], 2.2, 18.6, 0.65, 4.65, 0.07, C.glassDeep);

  // Upper stories (Floors 5-8) above the SW 4-story 20 m podium between P[14] and P[16]
  addTowerFacade(P[14], P[16], {
    u0: 1.5, u1: 31.8, louvers: true, louversLow: false,
    flush4: false, lowFloors: [], highFloors: [4, 5, 6, 7],
  });
  // Return glass face on the notch wall beside P[16] (ground-03.jpg)
  addCurtainWall(P[14], P[16], 32.0, 34.8, 20.0, H - 0.8, C.glassCurtain, 0.02, 2.5, 4.6);

  // SW Bar — NW Face toward 4th & San Fernando (Edge 17->18 + continuation behind corner block, ground-11, ground-16)
  addTowerFacade(P[17], swNwInner, {
    u0: 1.5, u1: 19.3, louvers: true, louversLow: false,
    flush4: true, flush4U0: 0.0, flush4U1: 14.5,
  });
  // Ground-floor café storefront & projecting dark-bronze patio canopy along 17->18 (ground-16.jpg)
  edgeQuad(P[17], P[18], 0.8, 13.6, 0.35, 4.6, 0.07, C.glassDeep);
  edgeBox(P[17], P[18], -0.3, 14.0, 4.6, 5.3, 0.0, 2.35, C.bronze);
  edgeBox(P[17], P[18], -0.3, 14.0, 4.5, 4.62, 0.0, 2.30, C.bronzeDark);
  for (const u of [1.2, 5.2, 9.2, 13.2]) {
    edgeBox(P[17], P[18], u - 0.25, u + 0.25, 0.35, 4.6, 0.02, 0.28, C.precastDark);
  }

  // =========================================================================
  // 4. CENTRAL GLASS ATRIUM SPINE + ICONIC NW DIAGONAL GLASS SAIL & SLOPED MONITOR ROOF
  // =========================================================================
  // Central atrium core connecting NE Bar and SW Bar: stops at p = 30.5 at full height so the campus-facing
  // V-atrium opens to blue sky above H_ATR_TOP = 34.4 m (ground-01.jpg, ground-17.jpg)
  const H_ATR_TOP = 34.4;
  pqBox(-38.8, 30.5, PQ[10][1] - 0.2, PQ[11][1] + 0.2, 0.35, H - 0.18, C.precastAlt);
  pqBox(-38.4, 30.2, PQ[10][1], PQ[11][1], H - 0.18, H - 0.08, C.roof);
  pqBox(30.4, 37.2, PQ[10][1] - 0.2, PQ[11][1] + 0.2, 0.35, H_ATR_TOP - 0.15, C.precastAlt);
  pqBox(30.4, 37.2, PQ[10][1], PQ[11][1], H_ATR_TOP - 0.15, H_ATR_TOP - 0.05, C.roof);

  // SE Campus Recessed Glass Atrium Wall (Edge 10->11, 8.3 m wide):
  // Lower 4 stories (y = 5.5..19.6 m) forward at P[10]->P[11]; upper 3 stories (y = 19.6..34.4 m) set back ~2.4 m,
  // stopping ~4.8 m below the flanking 39.2 m tower peaks (ground-01.jpg, ground-17.jpg).
  pqBox(36.8, 39.9, PQ[10][1] - 0.1, PQ[11][1] + 0.1, 0.35, 19.6, C.glassCurtain);
  addCurtainWall(P[10], P[11], 0.0, 8.3, 5.5, 19.6, C.glassCurtain, 0.02, 2.1, 4.6);
  pqBox(37.0, 39.95, PQ[10][1], PQ[11][1], 19.45, 19.75, C.mullion);
  const atrUpA = fromPQ(37.4, PQ[10][1]), atrUpB = fromPQ(37.4, PQ[11][1]);
  pqBox(35.0, 37.4, PQ[10][1] - 0.1, PQ[11][1] + 0.1, 19.6, H_ATR_TOP, C.glassBright);
  addCurtainWall(atrUpA, atrUpB, 0.0, 8.3, 19.6, H_ATR_TOP, C.glassBright, 0.02, 2.1, 4.4);
  pqBox(37.1, 37.55, PQ[10][1], PQ[11][1], H_ATR_TOP - 0.15, H_ATR_TOP + 0.2, C.mullion);

  // ICONIC NW SLANTED DIAGONAL GLASS SAIL + 28 m SLOPED MONITOR ROOF
  // Verified against 2020 LiDAR (45.8-46.0 m NE peak sloping down to 39.2 m SW edge from p=-41.6 to p=-14.0),
  // ground-11, ground-12, ground-14, ground-16, and mlk-library.jpg!
  {
    const qL = -1.5, qR = 9.95, pFront = -41.6, pBack = -14.0;
    const yBase = 19.8, yPeakL = 46.2, yPeakR = 39.2;
    const sailW = qR - qL;
    const V = (p, q, y) => { const [x, z] = fromPQ(p, q); return [x, y, z]; };

    // Front projecting glass sail volume (p = -41.6..-38.4) rising cleanly from behind the 20 m corner podium
    const sailShape = new THREE.Shape();
    sailShape.moveTo(qL, yBase);
    sailShape.lineTo(qR, yBase);
    sailShape.lineTo(qR, yPeakR);
    sailShape.lineTo(qL, yPeakL);
    sailShape.closePath();
    const sailDepth = 3.2;
    const sailGeo = new THREE.ExtrudeGeometry(sailShape, { depth: sailDepth, bevelEnabled: false, curveSegments: 1 });
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(bx, 0, bz),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-ax, 0, -az)
    );
    sailGeo.applyMatrix4(basis);
    const [sx, sz] = fromPQ(pFront + sailDepth, 0);
    sailGeo.translate(sx, 0, sz);
    add(sailGeo, C.glassBright);

    // 28 m sloped light-clad rooftop monitor wedge continuing back to p = -14.0 (mlk-library.jpg & 2020 LiDAR)
    const M0 = V(pFront + 0.1, qL, H - 0.6), M1 = V(pBack, qL, H - 0.6);
    const M2 = V(pBack, qR, H - 0.6), M3 = V(pFront + 0.1, qR, H - 0.6);
    const T0 = V(pFront + 0.1, qL, yPeakL), T1 = V(pBack, qL, yPeakL - 0.4);
    const T2 = V(pBack, qR, yPeakR), T3 = V(pFront + 0.1, qR, yPeakR);
    const insideM = V((pFront + pBack) * 0.5, (qL + qR) * 0.5, H + 1.5);
    addFacets([
      [T0, T1, T2], [T0, T2, T3], // sloped white/light roof plane
      [M0, M1, T1], [M0, T1, T0], // NE vertical side wall of monitor
      [M1, M2, T2], [M1, T2, T1], // SE back vertical gable
    ], insideM, C.precast);

    // Photovoltaic solar arrays mounted cleanly 18 cm proud of the sloped monitor roof (mlk-library.jpg)
    for (const [f0, f1] of [[0.18, 0.48], [0.55, 0.85]]) {
      const qa = qL + sailW * f0, qb = qL + sailW * f1;
      const yFa = yPeakL + (yPeakR - yPeakL) * f0, yFb = yPeakL + (yPeakR - yPeakL) * f1;
      const yBa = (yPeakL - 0.4) + (yPeakR - (yPeakL - 0.4)) * f0;
      const yBb = (yPeakL - 0.4) + (yPeakR - (yPeakL - 0.4)) * f1;
      const s0 = V(pFront + 3.0, qa, yFa + 0.18), s1 = V(pBack - 2.5, qa, yBa + 0.18);
      const s2 = V(pBack - 2.5, qb, yBb + 0.18), s3 = V(pFront + 3.0, qb, yFb + 0.18);
      addFacets([[s0, s1, s2], [s0, s2, s3]], insideM, C.solar);
    }

    // Crisp horizontal & vertical silver aluminum mullions on the NW diagonal glass sail face (ground-11, ground-16)
    const sailA = fromPQ(pFront, qR), sailB = fromPQ(pFront, qL); // A->B goes SW->NE so outward normal points NW
    for (let y = yBase + 2.1; y < yPeakL - 0.4; y += 2.3) {
      const uStart = y <= yPeakR ? 0 : sailW * ((y - yPeakR) / (yPeakL - yPeakR));
      if (sailW - uStart > 0.6) {
        edgeQuad(sailA, sailB, uStart, sailW, y - 0.07, y + 0.07, 0.08, C.mullion);
      }
    }
    const nvSail = 4;
    for (let i = 0; i <= nvSail; i++) {
      const frac = i / nvSail;
      const u = frac * sailW;
      const yTopAtU = yPeakR + frac * (yPeakL - yPeakR);
      edgeQuad(sailA, sailB, u - 0.07, u + 0.07, yBase, yTopAtU, 0.09, C.mullion);
    }
    // Glazed NE return side mullions on the projecting sail cheek (pFront -> -39.5 at qL)
    const cheekA = fromPQ(pFront, qL), cheekB = fromPQ(-39.5, qL);
    addCurtainWall(cheekA, cheekB, 0.0, 2.1, yBase, yPeakL - 0.2, C.glassCurtain, 0.01, 1.5, 4.6);

    // Bright white/silver slanted roof-edge truss/sun-baffle along the diagonal top edge of the sail (ground-16.jpg)
    const diagLen = Math.hypot(sailW, yPeakL - yPeakR) + 1.0;
    const diagAng = Math.atan2(yPeakL - yPeakR, sailW);
    const truss = new THREE.BoxGeometry(diagLen, 0.78, 1.85);
    truss.rotateZ(diagAng);
    const trussMat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(-bx, 0, -bz),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(ax, 0, az)
    );
    truss.applyMatrix4(trussMat);
    const [tx, tz] = fromPQ(pFront + 0.6, (qL + qR) * 0.5);
    truss.translate(tx, (yPeakL + yPeakR) * 0.5 + 0.28, tz);
    add(truss, C.mullion);
  }

  // =========================================================================
  // 5. SE CAMPUS ENTRANCE: DARK BRONZE CANTILEVERED FASCIA + TRIANGULAR GLASS SKYLIGHT PRISM
  //    (Verified against ground-01, ground-04, ground-06, ground-15, ground-17!)
  // =========================================================================
  // Ground-floor dark storefront glazing along 9->10 with mullions & transom (starts cleanly after R10)
  edgeQuad(P[9], P[10], 8.2, 22.8, 0.35, 4.55, 0.07, C.glassDeep);
  edgeQuad(P[9], P[10], 8.2, 22.8, 3.35, 3.47, 0.11, C.bronzeDark);
  for (let u = 8.4; u <= 22.8; u += 2.4) {
    edgeQuad(P[9], P[10], u - 0.05, u + 0.05, 0.35, 4.55, 0.11, C.bronzeDark);
  }
  edgeBox(P[9], P[10], 7.95, 8.35, 0.35, 4.55, -0.05, 0.16, C.precast);
  edgeQuad(P[10], P[11], 0.2, 8.1, 0.35, 4.55, 0.09, C.glassLobby);
  edgeQuad(P[11], P[12], 0.2, 14.5, 0.35, 4.6, 0.09, C.glassDeep);
  // Brick screen wall left of the campus doors (ground-01, ground-04, ground-15): ~3 m red brick with a
  // pale cast-stone cap and a darker brick panel at the entrance end; cream precast shows above it up to the fascia.
  edgeBox(P[12], P[13], 0.6, 4.4, 0.35, 3.3, 0.0, 0.30, C.brickDark);
  edgeBox(P[12], P[13], 4.4, 15.8, 0.35, 3.3, 0.0, 0.24, C.brick);
  edgeBox(P[12], P[13], 0.5, 15.9, 3.3, 3.48, -0.02, 0.36, C.capstone);
  for (let u = 5.6; u < 15.5; u += 2.4) edgeBox(P[12], P[13], u - 0.09, u + 0.09, 2.55, 2.75, 0.2, 0.3, C.lampGlobe, 0.9); // wall sconces
  // (The bamboo stands in a walled bed out on the plaza, not against this wall: see section 10.)

  // Continuous dark-bronze cantilevered entrance fascia beam:
  // Stops cleanly against the precast corner pier at P[9] (u = 2.6..24.2), while the NE-side canopy projects
  // past the pier along P[8]->P[9] (matching ground-01.jpg far right without any floating box on the pier's SE face).
  edgeBox(P[9], P[10], 2.55, 24.2, 4.55, 5.75, -0.2, 2.2, C.bronze);
  edgeBox(P[9], P[10], 2.55, 24.2, 4.42, 4.56, -0.2, 2.15, C.bronzeDark);
  edgeBox(P[8], P[9], 33.2, 37.55, 4.55, 5.55, -0.1, 1.65, C.bronze);
  edgeBox(P[8], P[9], 33.2, 37.55, 4.44, 4.56, -0.1, 1.60, C.bronzeDark);
  const entBridgeA = [P[10][0] + ax * 4.5, P[10][1] + az * 4.5];
  const entBridgeB = [P[12][0] - ax * 1.5, P[12][1] - az * 1.5];
  const entLen = Math.hypot(entBridgeB[0] - entBridgeA[0], entBridgeB[1] - entBridgeA[1]);
  edgeBox(entBridgeA, entBridgeB, -2.4, entLen + 1.4, 4.55, 5.75, -2.2, 1.4, C.bronze);
  edgeBox(entBridgeA, entBridgeB, -2.4, entLen + 1.4, 4.42, 4.56, -2.2, 1.35, C.bronzeDark);
  // Subtle vertical fascia panel seams + crisp white individual letters mounted directly on the dark bronze fascia (ground-06)
  for (let u = 0.0; u <= entLen; u += 2.2) {
    edgeQuad(entBridgeA, entBridgeB, u - 0.025, u + 0.025, 4.58, 5.72, 1.42, C.bronzeDark);
  }
  addSignText(entBridgeA, entBridgeB, 'DR. MARTIN LUTHER KING, JR. LIBRARY', 1.4, entLen - 1.4, 4.86, 5.26, 1.45, C.signWhite);

  // Recessed entrance doors with bright silver-white aluminum frames & transom right under the fascia (ground-06.jpg)
  edgeBox(entBridgeA, entBridgeB, 1.5, entLen - 1.5, 0.35, 4.45, -1.8, -1.2, C.glassLobby);
  edgeQuad(entBridgeA, entBridgeB, 1.4, entLen - 1.4, 2.95, 3.12, -1.16, C.mullion);
  edgeQuad(entBridgeA, entBridgeB, 1.4, entLen - 1.4, 4.25, 4.42, -1.16, C.mullion);
  for (let i = 0; i <= 8; i++) {
    const u = 1.5 + ((entLen - 3.0) * i) / 8;
    const thick = (i === 0 || i === 4 || i === 8) ? 0.11 : 0.06;
    edgeQuad(entBridgeA, entBridgeB, u - thick, u + thick, 0.35, 4.45, -1.15, C.mullion);
  }
  // Bronze canopy continuation along 12->13, on past the south corner and round onto 13->14 toward 4th St.
  edgeBox(P[12], P[13], -0.8, 25.2, 4.55, 5.75, -0.2, 2.8, C.bronze);
  edgeBox(P[12], P[13], -0.8, 25.2, 4.42, 4.56, -0.2, 2.75, C.bronzeDark);
  edgeBox(P[13], P[14], -0.6, 20.4, 4.57, 5.77, -0.2, 2.2, C.bronze);
  edgeBox(P[13], P[14], -0.6, 20.4, 4.44, 4.58, -0.2, 2.15, C.bronzeDark);

  // Hipped/triangular glass entrance prism on the vestibule roof (ground-01, ground-04, ground-06, ground-15):
  // Wider, lower-pitched (~36 deg) triangular glass skylight seated cleanly behind the bronze fascia.
  {
    const yb = 5.74, yr = 9.75;
    const pb = 40.0, pr = 43.4, pf = 46.5;
    const q0 = 1.55, q1 = 10.05, qm = (q0 + q1) * 0.5;
    const V = (p, q, y) => { const [x, z] = fromPQ(p, q); return [x, y, z]; };
    const B0 = V(pb, q0, yb), B1 = V(pf, q0, yb), B2 = V(pf, q1, yb), B3 = V(pb, q1, yb);
    const R0 = V(pb, qm, yr), R1 = V(pr, qm, yr);
    const inside = V((pb + pf) * 0.5 - 1.0, qm, yb + 0.5);
    addFacets([[B0, B1, R1], [B0, R1, R0], [B3, R0, R1], [B3, R1, B2], [B1, B2, R1], [B0, R0, B3]], inside, C.prismGlass);
    // Vestibule roof slab between the atrium wall and the fascia bridge (closes the gap under the prism)
    extrudePoly([fromPQ(39.9, 0.8), fromPQ(43.2, 0.8), fromPQ(54.4, 10.1), fromPQ(39.9, 10.1)], 5.42, 5.71, C.precastDark);
    // Crisp aluminum frames: ridge, hips, eaves and glazing ribs
    const fr = 0.14;
    beam(R0, R1, fr, C.mullion);
    beam(R1, B1, fr, C.mullion); beam(R1, B2, fr, C.mullion);
    beam(B0, B1, fr, C.mullion); beam(B1, B2, fr, C.mullion); beam(B2, B3, fr, C.mullion);
    for (const t of [0.25, 0.5, 0.75]) {
      const p = pb + (pr - pb) * t;
      beam(V(p, q0, yb), V(p, qm, yr), 0.09, C.mullion);
      beam(V(p, q1, yb), V(p, qm, yr), 0.09, C.mullion);
    }
    beam(V(pf, qm, yb), R1, 0.09, C.mullion);
  }

  // Lower-level stair well with steel railing & low triangular glass stair hood at far left of doors (ground-06, ground-15)
  {
    const lx0 = entLen - 5.6, lx1 = entLen - 1.0, ld0 = -1.05, ld1 = 1.1;
    edgeBox(entBridgeA, entBridgeB, lx0, lx1, -0.25, 0.39, ld0, ld1, C.coping);
    for (const y of [0.75, 1.1]) {
      edgeBox(entBridgeA, entBridgeB, lx0 - 0.05, lx1 + 0.05, y, y + 0.06, ld1, ld1 + 0.06, C.mullion);
      edgeBox(entBridgeA, entBridgeB, lx0 - 0.05, lx0 + 0.01, y, y + 0.06, ld0, ld1 + 0.06, C.mullion);
    }
    for (let u = lx0; u <= lx1 + 0.01; u += (lx1 - lx0) / 4) {
      edgeBox(entBridgeA, entBridgeB, u - 0.04, u + 0.04, 0.35, 1.16, ld1, ld1 + 0.06, C.mullion);
    }
    // Low sloped glass stair hood tucked cleanly behind the railing (ground-06, ground-15)
    const dx = entBridgeB[0] - entBridgeA[0], dz = entBridgeB[1] - entBridgeA[1], L = Math.hypot(dx, dz);
    const tx = dx / L, tz = dz / L, nx = tz, nz = -tx;
    const ep = (u, y, d) => [entBridgeA[0] + tx * u + nx * d, y, entBridgeA[1] + tz * u + nz * d];
    const sA = ep(lx0 + 0.6, 0.38, 0.55), sB = ep(lx1 - 0.1, 0.38, 0.55);
    const sC = ep(lx1 - 0.1, 0.38, -1.0), sD = ep(lx0 + 0.6, 0.38, -1.0);
    const sTop = ep((lx0 + lx1) * 0.5 + 0.3, 1.95, -0.95);
    addFacets([[sA, sB, sTop], [sB, sC, sTop], [sD, sA, sTop]], ep((lx0 + lx1) * 0.5 + 0.2, 0.8, -0.3), C.glassCurtain);
    beam(sA, sTop, 0.07, C.mullion); beam(sB, sTop, 0.07, C.mullion);
  }

  // =========================================================================
  // 6. NW 4-STORY CORNER PORTAL PODIUM AT 4TH & SAN FERNANDO (20.0 m LiDAR; ground-11, 12, 14, 16)
  // =========================================================================
  const H_NW = 20.0;
  const H_PORTAL = 10.2;

  const nwBackRight = P[18];
  const nwBackMid = fromPQ(-38.5, 0.0);
  const nwBackLeft = P[1];
  const nwUpperPoly = [P[0], nwBackLeft, fromPQ(-39.5, -14.2), nwBackMid, nwBackRight];

  // Upper 2 stories (Floors 3 & 4: y = 10.2 -> 20.0 m)
  extrudePoly(nwUpperPoly, H_PORTAL, H_NW - 0.10, C.precast);
  extrudePoly(nwUpperPoly.map(([x, z]) => [x * 0.99, z * 0.99]), H_NW - 0.10, H_NW - 0.02, C.roof);
  addCoping(P[0], P[1], H_NW);
  addCoping(P[18], P[0], H_NW);

  // Punched square/paired windows on Floors 3 & 4 of BOTH street faces (3 clean bays per face, ground-11 & ground-16)
  addPodiumWindows(P[0], P[1], 1.8, 22.8, [11.6, 15.8], 2.45);
  addPodiumWindows(P[18], P[0], 1.6, 20.5, [11.6, 15.8], 2.45);

  const sfDx = P[1][0] - P[0][0], sfDz = P[1][1] - P[0][1], sfL = Math.hypot(sfDx, sfDz);
  const sfx = sfDx / sfL, sfz = sfDz / sfL;
  const f4Dx = P[18][0] - P[0][0], f4Dz = P[18][1] - P[0][1], f4L = Math.hypot(f4Dx, f4Dz);
  const f4x = f4Dx / f4L, f4z = f4Dz / f4L;

  // Massive square corner column at Vertex 0 (2.9 m × 2.9 m) with precast panel joints
  const pierS = 2.9;
  const cornerPierPoly = [
    P[0],
    [P[0][0] + sfx * pierS, P[0][1] + sfz * pierS],
    [P[0][0] + sfx * pierS + f4x * pierS, P[0][1] + sfz * pierS + f4z * pierS],
    [P[0][0] + f4x * pierS, P[0][1] + f4z * pierS],
  ];
  extrudePoly(cornerPierPoly, 0.35, H_PORTAL + 0.05, C.precast);
  for (const jy of [2.8, 5.2, 7.6]) {
    edgeQuad(P[0], P[1], 0.0, pierS, jy - 0.04, jy + 0.04, 0.04, C.precastDark);
    edgeQuad(P[18], P[0], f4L - pierS, f4L, jy - 0.04, jy + 0.04, 0.04, C.precastDark);
  }

  // Flanking end piers at P[1] and P[18]
  edgeBox(P[0], P[1], sfL - 3.6, sfL, 0.35, H_PORTAL + 0.05, -5.2, 0.0, C.precast);
  edgeBox(P[18], P[0], 0.0, 3.2, 0.35, H_PORTAL + 0.05, -5.2, 0.0, C.precast);

  // Deeply recessed 2-story greenish-teal glass lobby curtain wall (inset 4.8 m inside the open portal)
  const insetLobby = 4.8;
  const lobCorner = [P[0][0] + sfx * insetLobby + f4x * insetLobby, P[0][1] + sfz * insetLobby + f4z * insetLobby];
  const lobSF = [P[0][0] + sfx * (sfL - 2.8) + f4x * insetLobby, P[0][1] + sfz * (sfL - 2.8) + f4z * insetLobby];
  const lob4th = [P[0][0] + sfx * insetLobby + f4x * (f4L - 2.6), P[0][1] + sfz * insetLobby + f4z * (f4L - 2.6)];
  const lobPoly = [lobCorner, lobSF, fromPQ(-39.0, -14.0), nwBackMid, lob4th];
  const lobSFLen = Math.hypot(lobSF[0] - lobCorner[0], lobSF[1] - lobCorner[1]);
  const lob4thLen = Math.hypot(lobCorner[0] - lob4th[0], lobCorner[1] - lob4th[1]);
  extrudePoly(lobPoly, 0.35, H_PORTAL + 0.05, C.glassLobby);
  addCurtainWall(lobCorner, lobSF, 0.0, lobSFLen, 0.6, H_PORTAL - 0.1, C.glassLobby, 0.04, 2.8, 3.2);
  addCurtainWall(lob4th, lobCorner, 0.0, lob4thLen, 0.6, H_PORTAL - 0.1, C.glassLobby, 0.04, 2.8, 3.2);

  // Low dark-framed glass entrance vestibule canopy + "DR. MARTIN LUTHER KING, JR. LIBRARY" on BOTH street faces (ground-12, 14, 16)
  edgeBox(lobCorner, lobSF, -0.4, lobSFLen + 0.2, 3.70, 4.30, 0.0, 2.4, C.bronzeDark);
  edgeBox(lobCorner, lobSF, -0.3, lobSFLen + 0.1, 4.28, 4.38, 0.1, 2.35, C.prismGlass);
  addSignText(lobCorner, lobSF, 'DR. MARTIN LUTHER KING, JR. LIBRARY', 0.35, lobSFLen - 0.35, 3.84, 4.18, 2.44, C.signWhite);

  edgeBox(lob4th, lobCorner, -0.2, lob4thLen + 0.4, 3.70, 4.30, 0.0, 2.4, C.bronzeDark);
  edgeBox(lob4th, lobCorner, -0.1, lob4thLen + 0.3, 4.28, 4.38, 0.1, 2.35, C.prismGlass);
  addSignText(lob4th, lobCorner, 'DR. MARTIN LUTHER KING, JR. LIBRARY', 0.35, lob4thLen - 0.35, 3.84, 4.18, 2.44, C.signWhite);

  // Portal ceiling soffit + stepped civic granite stairs with low concrete cheek walls (ground-12, ground-14)
  extrudePoly(nwUpperPoly, H_PORTAL - 0.20, H_PORTAL + 0.02, C.precastDark);
  // A low first step in front (the walk lies 0.6 m below the second one); the top step runs back to the lobby glass.
  edgeBox(P[0], P[1], 1.5, sfL - 3.0, -0.25, 0.42, 1.2, 1.6, C.plinth);
  edgeBox(P[0], P[1], 1.5, sfL - 3.0, 0.35, 0.72, -1.8, 1.2, C.plinth);
  edgeBox(P[0], P[1], 2.2, sfL - 3.4, 0.72, 1.08, -insetLobby - 0.05, 0.3, C.plinth);
  edgeBox(P[0], P[1], sfL - 3.6, sfL - 3.1, 0.35, 1.45, -1.0, 1.3, C.precast);
  edgeBox(P[18], P[0], 2.8, f4L - 1.5, -0.25, 0.42, 1.2, 1.6, C.plinth);
  edgeBox(P[18], P[0], 2.8, f4L - 1.5, 0.35, 0.72, -1.8, 1.2, C.plinth);
  edgeBox(P[18], P[0], 3.2, f4L - 2.2, 0.72, 1.08, -insetLobby - 0.05, 0.3, C.plinth);
  edgeBox(P[18], P[0], 2.6, 3.1, 0.35, 1.45, -1.0, 1.3, C.precast);
  // Walking under the portal, from corner P[0]: u along San Fernando Street, v along 4th Street, both into the building.
  const portal = walkKit();
  for (const [d0, d1, a, b, y] of [[-1.6, 1.8, 0, 0, 0.42], [-1.2, 1.8, 0, 0, 0.72], [-0.3, insetLobby, 0.7, 0.4, 1.08]]) {
    portal.box(1.5 + a, sfL - 3.0 - b, d0, d1, -0.8, y);
    portal.box(d0, d1, 1.5 + a, f4L - 2.8 - b, -0.8, y);
  }
  portal.wall(0, pierS, 0, pierS, -0.8, H_PORTAL);
  portal.wall(sfL - 3.6, sfL, 0, 5.2, -0.8, H_PORTAL);
  portal.wall(0, 5.2, f4L - 3.2, f4L, -0.8, H_PORTAL);
  portal.wall(sfL - 3.6, sfL - 3.1, -1.3, 1.0, -0.8, 1.45);
  portal.wall(-1.3, 1.0, f4L - 3.1, f4L - 2.6, -0.8, 1.45);

  // =========================================================================
  // 7. SAN FERNANDO NE 4-STORY EXTENSION (Vertices 3 -> 4 -> 5, 19.6 m LiDAR; ground-11, ground-12 far left)
  // =========================================================================
  const H_SF = 19.6;
  const sfPodPoly = [P[3], P[4], P[5], fromPQ(-39.5, -18.95)];
  extrudePoly(sfPodPoly, 0.35, H_SF - 0.10, C.precast);
  extrudePoly(sfPodPoly.map(([x, z]) => [x * 0.992, z * 0.992]), H_SF - 0.10, H_SF - 0.02, C.roof);
  addCoping(P[3], P[4], H_SF);
  addCoping(P[4], P[5], H_SF);
  addCurtainWall(P[3], P[4], 1.5, 16.5, 0.6, 5.6, C.glassLobby, 0.0, 2.8, 3.0);
  addCurtainWall(P[4], P[5], 2.2, 18.0, 0.6, 5.6, C.glassLobby, 0.0, 3.0, 3.0);
  addPodiumWindows(P[3], P[4], 1.2, 17.8, [7.2, 11.4, 15.6], 2.25);
  addPodiumWindows(P[4], P[5], 1.8, 38.0, [7.2, 11.4, 15.6], 2.25);

  // =========================================================================
  // 8. 4TH STREET SW 4-STORY EXTENSION (Vertices 14 -> 15 -> 16, 20.0 m LiDAR; ground-03, mlk-library.jpg)
  // =========================================================================
  const H_SW = 20.0;
  const swPodPoly = [P[14], P[15], P[16]];
  extrudePoly(swPodPoly, 0.35, H_SW - 0.10, C.precast);
  extrudePoly(swPodPoly.map(([x, z]) => [x * 0.992, z * 0.992]), H_SW - 0.10, H_SW - 0.02, C.roof);
  addCoping(P[14], P[15], H_SW);
  addCoping(P[15], P[16], H_SW);
  addCurtainWall(P[15], P[16], 2.0, 28.5, 0.6, 5.4, C.glassLobby, 0.0, 3.2, 3.0);
  addPodiumWindows(P[15], P[16], 1.8, 29.6, [6.8, 11.2, 15.6], 2.35);
  addCurtainWall(P[14], P[15], 1.6, 13.2, 0.6, 5.4, C.glassDeep, 0.0, 3.0, 3.0);
  addPodiumWindows(P[14], P[15], 1.4, 13.6, [6.8, 11.2, 15.6], 2.35);

  // =========================================================================
  // 9. ROOFTOP SKYLIGHT, 4 LOUVERED MECHANICAL PENTHOUSES & SOLAR ARRAYS
  //    (Matched to 2020 LiDAR 42.5-43.0 m penthouse zones + mlk-library.jpg + ground-03.jpg)
  // =========================================================================
  // Recessed SE atrium skylight well (p = -6..30, q = 1.8..9.6; mlk-library.jpg)
  pqBox(-6.4, 30.2, 1.4, 10.0, H - 0.15, H + 0.16, C.coping);
  pqBox(-5.8, 29.6, 2.0, 9.4, H - 0.10, H + 0.22, C.glassSky);
  for (let p = -2; p <= 28; p += 5.0) {
    pqBox(p - 0.12, p + 0.12, 1.9, 9.5, H + 0.12, H + 0.28, C.mullion);
  }

  // Four bright pale-louvered mechanical penthouses (~42.8 m = H + 3.6 m in 2020 LiDAR; ground-03.jpg & mlk-library.jpg)
  const addPenthouse = (p0, p1, q0, q1, hTop) => {
    pqBox(p0, p1, q0, q1, H - 0.1, hTop, C.pentLouver);
    // Crisp dark horizontal louver shadow reveal + bright coping rim so penthouses read sharply from ground & above
    pqBox(p0 - 0.04, p1 + 0.04, q0 - 0.04, q1 + 0.04, H + 0.85, H + 1.05, C.precastDark);
    pqBox(p0 - 0.04, p1 + 0.04, q0 - 0.04, q1 + 0.04, H + 2.05, H + 2.25, C.precastDark);
    pqBox(p0 + 0.20, p1 - 0.20, q0 + 0.20, q1 - 0.20, hTop - 0.04, hTop + 0.14, C.roof);
    pqBox(p0 - 0.08, p1 + 0.08, q0 - 0.08, q1 + 0.08, hTop, hTop + 0.18, C.mullion);
  };
  addPenthouse(-34.0, -15.0, 18.5, 26.5, H + 3.4); // SW-NW penthouse (left in ground-03.jpg)
  addPenthouse(2.0, 16.0, 18.5, 26.5, H + 3.6);    // SW-SE penthouse main unit (right in ground-03.jpg)
  addPenthouse(17.5, 26.5, 19.0, 26.0, H + 3.2);   // SW-SE penthouse companion unit (mlk-library.jpg)
  addPenthouse(-29.0, -11.0, -16.5, -10.5, H + 3.5); // NE-NW penthouse
  addPenthouse(16.0, 34.0, -16.5, -10.5, H + 3.5);   // NE-SE penthouse

  // SE roof solar panel cluster on SW wing (mlk-library.jpg)
  for (let p = 33.5; p <= 43.5; p += 2.6) {
    pqBox(p, p + 1.8, 15.0, 25.0, H - 0.04, H + 0.28, C.solar);
  }

  // =========================================================================
  // 10. PLAZA FIXTURES THAT BELONG TO KING
  // =========================================================================
  // Front campus entrance plaza stays wide open concrete (no bench blocks or extra globe lamps).
  // South walkway (full 7.4 m width matching the Science Building tunnel) + slim single-line concrete-walled bamboo
  // planter hugging its outer (south) edge + compact 4-hoop silver tubular bike rack outside the entrance end.
  const bed = { u0: 4.2, u1: 22.0, d0: 7.4, d1: 9.4 };
  const e12 = (() => {
    const dx = P[13][0] - P[12][0], dz = P[13][1] - P[12][1], L = Math.hypot(dx, dz);
    const tx = dx / L, tz = dz / L, nx = tz, nz = -tx;
    return {
      at: (u, d) => [P[12][0] + tx * u + nx * d, P[12][1] + tz * u + nz * d],
      theta: Math.atan2(-tz, tx),
    };
  })();
  const gyE = (u, d) => gy(...e12.at(u, d));
  const BC = {
    wall: '#d8d3c8', wallCap: '#e6e2d9', soil: '#5a4c3c', pave: '#d6d0c4',
    culm1: '#6c8c42', culm2: '#557935',
    leaf1: '#4c7c34', leaf2: '#5d8e3f', leaf3: '#3f6b2c',
  };
  // Pale concrete paving across the full 7.4 m walkway (u = -1..26, d = 0..7.4), the bike rack apron (u = -1..4.2,
  // d = 7.4..10.6), and a clean outer concrete border along the planter (u = 4.2..26, d = 9.4..10.6).
  const paveStrip = (uStart, uEnd, d0, d1, tile = 4.5) => {
    for (let u = uStart; u < uEnd - 0.01; u += tile) {
      const u1 = Math.min(u + tile, uEnd);
      let g = -Infinity;
      for (const [uu, dd] of [[u, d0], [u1, d0], [u1, d1], [u, d1], [(u + u1) / 2, (d0 + d1) / 2]]) g = Math.max(g, gyE(uu, dd));
      edgeBox(P[12], P[13], u, u1, g - 0.6, g + 0.06, d0, d1, BC.pave);
    }
  };
  paveStrip(-1.0, 26.0, 0.0, bed.d0);
  paveStrip(-1.0, bed.u0, bed.d0, bed.d1 + 1.2, 5.5);
  paveStrip(bed.u0, 26.0, bed.d1, bed.d1 + 1.2, 5.5);
  {
    // Slim single-line concrete-walled planter strictly inside d = 7.4..9.4 (zero intrusion into the 7.4 m walk)
    const wallT = 0.28;
    const wallRun = (ua, ub, dMin, dMax, hTop) => {
      const n = Math.max(1, Math.round((ub - ua) / 4.5));
      for (let i = 0; i < n; i++) {
        const a0 = ua + ((ub - ua) * i) / n, a1 = ua + ((ub - ua) * (i + 1)) / n;
        const dm = (dMin + dMax) * 0.5;
        const g = Math.max(gyE(a0, dm), gyE(a1, dm)), gl = Math.min(gyE(a0, dm), gyE(a1, dm));
        edgeBox(P[12], P[13], a0, a1, gl - 0.35, g + hTop, dMin, dMax, BC.wall);
        edgeBox(P[12], P[13], a0 - 0.03, a1 + 0.03, g + hTop, g + hTop + 0.08, dMin - 0.03, dMax + 0.03, BC.wallCap);
      }
    };
    const endWall = (uMin, uMax, hTop) => {
      const um = (uMin + uMax) * 0.5;
      const g = Math.max(gyE(um, bed.d0), gyE(um, bed.d1)), gl = Math.min(gyE(um, bed.d0), gyE(um, bed.d1));
      edgeBox(P[12], P[13], uMin, uMax, gl - 0.35, g + hTop, bed.d0, bed.d1, BC.wall);
      edgeBox(P[12], P[13], uMin - 0.03, uMax + 0.03, g + hTop, g + hTop + 0.08, bed.d0 - 0.03, bed.d1 + 0.03, BC.wallCap);
    };
    wallRun(bed.u0, bed.u1, bed.d1 - wallT, bed.d1, 0.85);       // outer plaza-side wall
    wallRun(bed.u0, bed.u1, bed.d0, bed.d0 + wallT, 0.65);       // walkway-side wall (flush at d = 7.4)
    endWall(bed.u0, bed.u0 + wallT, 0.85);                       // entrance-end wall
    endWall(bed.u1 - wallT, bed.u1, 0.65);                       // passage-end wall

    // Mulch bed inside the narrow planter
    let gTop = -Infinity;
    for (const [u, d] of [[bed.u0, bed.d0], [bed.u1, bed.d0], [bed.u1, bed.d1], [bed.u0, bed.d1]]) gTop = Math.max(gTop, gyE(u, d));
    edgeBox(P[12], P[13], bed.u0 + wallT, bed.u1 - wallT, gTop - 0.6, gTop + 0.32, bed.d0 + wallT, bed.d1 - wallT, BC.soil);

    // Lush continuous single line of green bamboo (slender green-olive culms + dense overlapping leafy clusters to 5.2-6.8 m)
    let s = 17;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const leaves = [BC.leaf1, BC.leaf2, BC.leaf3];
    const culms = [BC.culm1, BC.culm2];
    const dMid = (bed.d0 + bed.d1) * 0.5;
    for (let u = bed.u0 + 0.65; u <= bed.u1 - 0.60; u += 1.05) {
      const uc = u + (rnd() - 0.5) * 0.18;
      const dc = dMid + (rnd() - 0.5) * 0.24;
      const [lx, lz] = e12.at(uc, dc), g = gy(lx, lz);
      const h = 5.2 + rnd() * 1.6;
      // 3 slender green-olive culms per clump (strictly within the planter walls)
      for (let k = 0; k < 3; k++) {
        const [cx2, cz2] = e12.at(uc + (k - 1) * 0.18, dc + ((k % 2) - 0.5) * 0.22);
        const ch = h * (0.82 + rnd() * 0.18);
        const culm = new THREE.CylinderGeometry(0.03, 0.048, ch, 3, 1, true);
        culm.translate(cx2, g + 0.25 + ch * 0.48, cz2);
        add(culm, culms[(k + Math.floor(rnd() * 2)) % 2]);
      }
      // 3 overlapping leafy bamboo foliage tiers aligned to the planter (wider along u, strictly inside d = 7.4..9.4)
      const [l1x, l1z] = e12.at(uc + (rnd() - 0.5) * 0.2, dc + (rnd() - 0.5) * 0.12);
      add(
        new THREE.OctahedronGeometry(1, 0)
          .scale(0.92, 1.15, 0.62)
          .rotateY(e12.theta)
          .translate(l1x, g + h * 0.44, l1z),
        leaves[Math.floor(rnd() * 3)]
      );
      const [l2x, l2z] = e12.at(uc + (rnd() - 0.5) * 0.2, dc + (rnd() - 0.5) * 0.12);
      add(
        new THREE.IcosahedronGeometry(1, 0)
          .scale(0.96, 1.10, 0.66)
          .rotateY(e12.theta)
          .translate(l2x, g + h * 0.72, l2z),
        leaves[Math.floor(rnd() * 3)]
      );
      const [l3x, l3z] = e12.at(uc + (rnd() - 0.5) * 0.18, dc + (rnd() - 0.5) * 0.10);
      add(
        new THREE.IcosahedronGeometry(1, 0)
          .scale(0.86, 0.82, 0.60)
          .rotateY(e12.theta)
          .translate(l3x, g + h * 0.95, l3z),
        leaves[Math.floor(rnd() * 3)]
      );
    }

    // Compact silver tubular bike rack (4 inverted-U hoops) cleanly outside the entrance end of the bamboo planter
    const rackD0 = 8.35, rackD1 = 9.45;
    const gRack = Math.max(gyE(1.6, rackD0), gyE(3.9, rackD0), gyE(1.6, rackD1), gyE(3.9, rackD1));
    edgeBox(P[12], P[13], 1.60, 3.92, gRack + 0.03, gRack + 0.08, rackD0, rackD0 + 0.09, C.bikeSilver);
    edgeBox(P[12], P[13], 1.60, 3.92, gRack + 0.03, gRack + 0.08, rackD1 - 0.09, rackD1, C.bikeSilver);
    for (const u of [1.80, 2.45, 3.10, 3.75]) {
      const gH = gyE(u, (rackD0 + rackD1) * 0.5);
      edgeBox(P[12], P[13], u - 0.035, u + 0.035, gH + 0.05, gH + 0.80, rackD0 + 0.01, rackD0 + 0.08, C.bikeSilver);
      edgeBox(P[12], P[13], u - 0.035, u + 0.035, gH + 0.05, gH + 0.80, rackD1 - 0.08, rackD1 - 0.01, C.bikeSilver);
      edgeBox(P[12], P[13], u - 0.035, u + 0.035, gH + 0.76, gH + 0.83, rackD0 + 0.01, rackD1 - 0.01, C.bikeSilver);
    }
  }

  // South plaza toward 4th St: two small glass pyramid skylights over the lower level, set parallel to the 4th St
  // wing (user photo 6 Street View + illustrated campus map). Exact spots are inferred: no plan or survey seen.
  {
    const tdx = P[16][0] - P[15][0], tdz = P[16][1] - P[15][1], tl = Math.hypot(tdx, tdz);
    const tx = tdx / tl, tz = tdz / tl, nx = tz, nz = -tx; // along the 4th St wing / outward (WSW)
    const theta = Math.atan2(-tz, tx);
    // Pale concrete paving pad around both skylights (sunk so terrain slope never shows a gap)
    {
      const [u0, u1, d0, d1] = [-8.5, 12.0, 0.35, 12.2];
      const um = (u0 + u1) / 2, dm = (d0 + d1) / 2;
      const ox = P[15][0] + tx * um + nx * dm, oz = P[15][1] + tz * um + nz * dm;
      let gTop = -Infinity;
      for (const [uu, dd] of [[u0, d0], [u1, d0], [u1, d1], [u0, d1], [um, dm]]) {
        gTop = Math.max(gTop, gy(P[15][0] + tx * uu + nx * dd, P[15][1] + tz * uu + nz * dd));
      }
      add(new THREE.BoxGeometry(u1 - u0, 0.9, d1 - d0).rotateY(theta).translate(ox, gTop + 0.07 - 0.45, oz), C.capstone);
    }
    for (const [u, d, s, h] of [[-3.0, 6.2, 5.0, 3.0], [5.2, 6.4, 4.2, 2.6]]) {
      const ox = P[15][0] + tx * u + nx * d, oz = P[15][1] + tz * u + nz * d;
      const g = gy(ox, oz);
      const curb = new THREE.BoxGeometry(s + 0.7, 0.95, s + 0.7).rotateY(theta).translate(ox, g + 0.075, oz);
      add(curb, C.benchStone);
      const yb = g + 0.55, hs = s / 2;
      const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [ox + tx * hs * i + nx * hs * j, yb, oz + tz * hs * i + nz * hs * j]);
      const A = [ox, yb + h, oz];
      addFacets([[K[0], K[1], A], [K[1], K[2], A], [K[2], K[3], A], [K[3], K[0], A]], [ox, yb + 0.3, oz], C.prismGlass);
      for (let i = 0; i < 4; i++) {
        const k0 = K[i], k1 = K[(i + 1) % 4];
        beam(k0, A, 0.12, C.mullion);
        beam(k0, k1, 0.14, C.mullion);
        const m0 = k0.map((v, a) => (v + A[a]) / 2), m1 = k1.map((v, a) => (v + A[a]) / 2);
        beam(m0, m1, 0.07, C.mullion);
      }
    }
  }

  // Merge all colored parts into ONE draw call with crisp flat-shaded normals
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  // Player collision (world metres; see index.js):
  // 1) Recessed building footprint (cut back at P[9] to open the walkable covered breezeway/tunnel)
  // 2) Detached monumental grey support pier at P[9]
  // 3) Slim walled bamboo planter (d = 7.4..9.4, keeping the 7.4 m south walkway clear)
  const toWorld = ([x, z]) => [x + cx, z + cz];
  const fromPortal = (u, v) => [P[0][0] + sfx * u + f4x * v, P[0][1] + sfz * u + f4z * v];
  const buildingRing = [[0, f4L - 3.2], [insetLobby, f4L - 3.2], [insetLobby, insetLobby], [sfL - 3.6, insetLobby], [sfL - 3.6, 0]] // open corner portal
    .map(p => fromPortal(...p)).concat(plinthPoly.slice(1)).map(toWorld);
  const pierRing = pierBasePts.map(toWorld);
  const bedRing = [
    [bed.u0 - 0.05, bed.d0],
    [bed.u1 + 0.05, bed.d0],
    [bed.u1 + 0.05, bed.d1 + 0.05],
    [bed.u0 - 0.05, bed.d1 + 0.05],
  ].map(([u, d]) => toWorld(e12.at(u, d)));
  mesh.userData.collide = [buildingRing, pierRing, bedRing];

  // Camera roof under the cantilevered east overhang around P[9]: keeps the third-person camera cleanly below the soffit
  mesh.userData.roofed = (x, y, z) => {
    if (y <= y0 + 4.0 || y >= y0 + H + 0.5) return false;
    const lx = x - cx, lz = z - cz;
    const [p, q] = toPQ([lx, lz]);
    if (p < pRecess - 0.1 || q < PQ[9][1] - 0.15 || q > qRecess + 0.1) return false;
    const dOut910 = (lx - P[9][0]) * n910x + (lz - P[9][1]) * n910z;
    return dOut910 <= (y < y0 + 5.9 ? 2.25 : 0.2);
  };
  portal.install(mesh, {
    uv: (x, z) => { const a = x - cx - P[0][0], b = z - cz - P[0][1]; return [a * sfx + b * sfz, a * f4x + b * f4z]; },
    xz: (u, v) => toWorld(fromPortal(u, v)),
  });
  return mesh;
}
