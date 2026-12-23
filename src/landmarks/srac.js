// landmarks/srac.js: Spartan Recreation and Aquatic Center (SRAC) + Connected Aquatics Complex
// OSM w1078136775 (main building), plus w1078136776 (North Aquatics Pavilion) & w1078136777 (South Aquatics Pavilion).
// Seen: architect's photos of 2019-2020 (north-west corner, Paseo side from above, pool side from the south and from the
// second-floor terrace), street photos of Nov 15, 2022 (S 7th St looking south and north at the west wall, Paseo de San
// Carlos looking south at u 76 and u 106), and the campus map drawing from above.
// Measured (2020 LiDAR and footprint): all roof levels, parapets, the entrance canopy, the west wall line, the competition pool.
// From the map drawing: solar panel blocks, leisure pool outline. Inferred: ground floor of the east wall, the south
// perimeter wall and its gates, the pavilion walls that face the pools and the promenade (no photo of them was found).
import { poolWater } from '../look.js';

export default function buildSRAC({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const outer = building.rings[0];
  const [x0, z0, x1, z1] = building.box;
  const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2, y0 = building.base;

  // Derive local campus-grid frame directly from the footprint's longest north edge (edge 15->0, ~100.6 m).
  let bestLen = 0, udx = 1, udz = 0;
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L > bestLen) { bestLen = L; udx = dx / L; udz = dz / L; }
  }
  const rotY = -Math.atan2(udz, udx); // Three.js rotateY sends +X -> (udx, 0, udz), +Z -> (-udz, 0, udx)
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  const toUV = ([wx, wz]) => {
    const rx = wx - ox, rz = wz - oz;
    return [rx * cosR - rz * sinR, rx * sinR + rz * cosR];
  };
  const toWorld = (u, v) => [ox + u * cosR + v * sinR, oz - u * sinR + v * cosR];
  const gY = (u, v) => {
    const [wx, wz] = toWorld(u, v);
    return (heightAt ? heightAt(wx, wz) : y0) - y0;
  };
  const fpUV = outer.map(toUV);

  // One continuous deck outline (campus-grid u, v) shared by the deck mesh, its terrain sampling and floorAt.
  const unifiedDeckPoly = [
    [-17.4, 25.5], [-16.3, 20.1], [-14.4, 18.8], [-1.7, 16.5],
    [41.5, 16.7], [41.5, 13.6], [60.0, 13.6], [60.0, -3.3],
    [57.9, -3.3], [57.9, -26.6], [94.4, -26.6], [94.4, 34.8],
    [56.3, 34.8], [56.3, 42.3], [-17.4, 42.3],
  ];
  const inRing = (ring, u, v) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ui, vi] = ring[i], [uj, vj] = ring[j];
      if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) c = !c;
    }
    return c;
  };
  const inDeck = (u, v) => inRing(unifiedDeckPoly, u, v);
  // Sample terrain every 2 m across the whole deck outline so the flat deck clears its highest ground point.
  let maxDeckG = 0;
  for (let du = -17.4; du <= 94.4; du += 2) {
    for (let dv = -26.6; dv <= 42.3; dv += 2) if (inDeck(du, dv)) maxDeckG = Math.max(maxDeckG, gY(du, dv));
  }
  const deckY = maxDeckG + 0.14; // flat aquatics deck surface above building.base (sunk to -1.1 m below)

  // The water, as one source for the drawn basins, the player and the map. A ring is an outline (campus-grid u, v, clockwise
  // from above). `depths` are [place, depth] pairs along one axis (0 = u, 1 = v); two pairs at one place make a step.
  // The lap pool and the free-form leisure pool are one body of water: broad steps lead in at the east end of the leisure pool.
  const recPts = new THREE.CatmullRomCurve3([
    [16.9, 24.3], [23.7, 21.6], [30.3, 21.6], [33.4, 26.9], [40.6, 26.3], [46.6, 29.6], [47.6, 35.4], [43.0, 39.6],
    [37.6, 38.8], [33.9, 33.9], [28.8, 33.0], [23.2, 33.7], [20.6, 29.6], [16.9, 27.8],
  ].map(([u, v]) => new THREE.Vector3(u, 0, v)), true, 'catmullrom', 0.5).getPoints(56).slice(0, -1).map(p => [p.x, p.z]);
  const east = 17.5, first = recPts.findIndex(p => p[0] > east), last = recPts.findLastIndex(p => p[0] > east);
  const cross = (a, b) => [east, a[1] + (b[1] - a[1]) * (east - a[0]) / (b[0] - a[0])]; // where the curve meets the lap pool's end wall
  const waterY = deckY - 0.15;
  const GATE = [45.7, 52.8], TREAD = 0.4, gateStep = k => deckY - k * 0.165; // the open part of the S 8th St gate and its three steps
  const POOLS = [
    { axis: 0, ring: [[-6.2, 23.8], [east, 23.8], cross(recPts[first - 1], recPts[first]), ...recPts.slice(first, last + 1), cross(recPts[last], recPts[last + 1]), [east, 38.6], [-6.2, 38.6]],
      depths: [[-6.2, 1.7], [east, 2], [38, 1.7], [42.2, 1.25], [42.2, 1], [43.3, 1], [43.3, 0.75], [44.4, 0.75], [44.4, 0.5], [45.5, 0.5], [45.5, 0.25], [48.5, 0.25]] },
    { axis: 1, ring: [[66.5, -22.4], [90.3, -22.4], [90.3, 27.6], [66.5, 27.6]], depths: [[-22.4, 2], [27.6, 3]] },
  ];
  for (const p of POOLS) p.box = [0, 1].flatMap(k => [Math.min(...p.ring.map(q => q[k])), Math.max(...p.ring.map(q => q[k]))]);
  const poolAt = (u, v) => POOLS.find(({ box, ring }) => u > box[0] && u < box[1] && v > box[2] && v < box[3] && inRing(ring, u, v));
  const depthIn = ({ depths, axis }, u, v) => {
    const t = axis ? v : u, k = Math.max(1, depths.findIndex(d => d[0] > t)), [a, da] = depths[k - 1], [b, db] = depths[k];
    return da + (db - da) * Math.min(1, Math.max(0, (t - a) / (b - a)));
  };

  // Palette researched from all real daytime SRAC & Aquatics photos, tuned for SJSU's natural daylight shader.
  const C = {
    sandstone: '#d9c39e',      // Porcelanosa Ocean Caliza warm limestone cladding
    sandDark: '#c4ab82',       // shadow reveals / base course
    portal: '#ebe8e1',         // folded white-warm-grey entrance canopy & leaning pier
    portalSoffit: '#dad6cc',   // cantilevered portal underside
    precast: '#e7e4dc',        // aquatics courtyard walls, pavilions & perimeter concrete wall
    wallCream: '#e2ddd2',      // south/north aquatics pavilion warm off-white stucco
    metalLight: '#a6a8b0',     // grey upper metal cladding
    metalMid: '#969da6',       // 2nd-floor SW corner metal panels & standing-seam trim
    metalDark: '#858b95',      // grey pool wing & pavilion upper fascia
    solar: '#2a3352',          // roof solar panels
    gymClad: '#b9bfc6',        // real daylight light silver-grey corrugated high-bay gym volume
    gymRib: '#8e969f',         // corrugated horizontal reveal ribs / subtle lettering tone
    gymVent: '#5f6873',        // recessed dark mechanical louver grilles on gym clerestory
    cortenWood: '#8f5d3e',     // angled brown wood/corten privacy louver panels atop pool walls
    cortenDark: '#6b432b',     // shadow slats on privacy screens
    spartanBlue: '#0055a2',    // SJSU Spartan Blue umbrellas, emergency phone, pool pennants & accents
    spartanBlueDark: '#16568a',// entrance vestibule soffit accent
    goldAccent: '#e5a823',     // Spartan Gold pool pennant flags & lane accents
    glass: '#3d6e82',          // blue-teal architectural curtain wall glass
    glassGreen: '#56858a',     // pale sea-green ground-floor fritted ribbon glass (SW & South)
    glassStore: '#375a6d',     // rich ground-floor storefront & entrance glazing
    glassRail: '#a8ccd9',      // airy pale-sky 2nd-floor balcony glass balustrade
    frit: '#b2ccd4',           // horizontal ceramic frit sun-shade stripes across glass
    mullion: '#3c4955',        // dark anodized aluminum mullions
    aluFrame: '#c4cbd1',       // brushed-silver door, storefront & bench frames
    roofDeck: '#9aa0a6',       // flat roof membrane
    roofGym: '#b2b9c1',        // cool architectural standing-seam high-bay roof
    roofDark: '#737b84',       // recessed mechanical roof / louver interior
    plinth: '#c0b9ae',         // concrete base plinth sunk below terrain
    poolDeck: '#d8d4cb',       // outdoor aquatic concrete sundeck
    coping: '#edeae3',         // pool coping border, white gates & deck loungers
    poolTile: '#1c6ca8',       // blue tile band at the waterline and lane lines on the pool floor
    poolWall: '#cfe6ea',       // pale plaster of the pool walls
    poolFloor: '#dcecec',      // pale plaster of the pool floors
    signDark: '#2b3540',       // dark architectural signage bar
    pole: '#3a424b',           // lamp posts, fence posts & hardware
    hedge: '#477638',          // trimmed campus boxwood hedges
    shrub: '#5d8a45',          // ornamental planting bed foliage
    grassTuft: '#a89f6b',      // California ornamental grasses along CV2 walk
    turf: '#588a41',           // west poolside sunbathing lawn
    backflowBlue: '#276cb5',   // blue water backflow pipe at S 8th St
    redCurb: '#b8423a',        // red curb / safety accent
  };

  const parts = [];
  const push = (g, col) => parts.push(paint(g, col, col === C.glassStore ? 0.45 : col === C.glass ? 0.18 : 0));

  // Axis-aligned box in local (u, v, y) using exact min/max bounds to avoid coplanar overlap.
  const span = (u0, u1, v0, v1, y0b, y1b, col) => {
    const du = u1 - u0, dv = v1 - v0, dy = y1b - y0b;
    if (du <= 0.001 || dv <= 0.001 || dy <= 0.001) return;
    push(new THREE.BoxGeometry(du, dy, dv).translate((u0 + u1) / 2, (y0b + y1b) / 2, (v0 + v1) / 2), col);
  };

  // Extrude a 2D polygon in (u, v) vertically from y0b to y1b.
  function prismUV(pts, y0b, y1b, col, holes = []) {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], -pts[i][1]);
    shape.closePath();
    for (const h of holes) shape.holes.push(new THREE.Path(h.map(([u, v]) => new THREE.Vector2(u, -v))));
    const g = new THREE.ExtrudeGeometry(shape, { depth: y1b - y0b, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0b, 0);
    push(g, col);
  }

  // Extrude a 2D profile in (v, y) along u from u0 to u1.
  function profileU(vyPts, u0, u1, col) {
    const s = new THREE.Shape();
    s.moveTo(-vyPts[0][0], vyPts[0][1]);
    for (let i = 1; i < vyPts.length; i++) s.lineTo(-vyPts[i][0], vyPts[i][1]);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: u1 - u0, bevelEnabled: false, curveSegments: 1 });
    g.rotateY(Math.PI / 2);
    g.translate(u0, 0, 0);
    push(g, col);
  }

  // Extrude a 2D profile in (u, y) along v from v0 to v1.
  function profileV(uyPts, v0, v1, col) {
    const shape = new THREE.Shape();
    shape.moveTo(uyPts[0][0], uyPts[0][1]);
    for (let i = 1; i < uyPts.length; i++) shape.lineTo(uyPts[i][0], uyPts[i][1]);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: v1 - v0, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, v0);
    push(g, col);
  }

  // Place a rotated glass curtain-wall assembly along any 2D segment (u0, v0) -> (u1, v1).
  function curtainWall(u0, v0, u1, v1, yb, yt, opts = {}) {
    const {
      bay = 3.2, frits = 5, glassCol = C.glass, mullionCol = C.mullion,
      fritCol = C.frit, outSign = 1, depth = 0.24, hasTopTrim = true, pushBars = false,
    } = opts;
    const dx = u1 - u0, dz = v1 - v0, L = Math.hypot(dx, dz);
    if (L < 0.3) return;
    const ang = -Math.atan2(dz, dx);
    const cx = (u0 + u1) / 2, cz = (v0 + v1) / 2, h = yt - yb;
    const place = (w, hh, d, lx, ly, lz, col) => {
      const g = new THREE.BoxGeometry(w, hh, d).translate(lx, ly, lz);
      g.rotateY(ang);
      g.translate(cx, 0, cz);
      push(g, col);
    };
    place(L, h, depth, 0, (yb + yt) / 2, outSign * (0.02 - depth * 0.5), glassCol);
    if (hasTopTrim) place(L + 0.04, 0.16, 0.14, 0, yt - 0.08, outSign * 0.07, mullionCol);
    place(L + 0.04, 0.14, 0.14, 0, yb + 0.07, outSign * 0.07, mullionCol);
    const n = Math.max(1, Math.round(L / bay));
    for (let i = 0; i <= n; i++) {
      const lx = -L / 2 + (i / n) * L;
      place(0.11, h, 0.14, lx, (yb + yt) / 2, outSign * 0.08, mullionCol);
    }
    if (pushBars) {
      place(L - 0.12, 0.09, 0.09, 0, yb + 1.05, outSign * 0.10, mullionCol);
      place(L - 0.12, 0.11, 0.10, 0, yb + 2.25, outSign * 0.09, mullionCol);
    }
    for (let k = 1; k <= frits; k++) {
      const ly = yb + (k / (frits + 1)) * h;
      place(L - 0.06, 0.065, 0.07, 0, ly, outSign * 0.055, fritCol);
    }
  }

  // Overhead swimming-pool pennant flag line stretched between two slender silver poles (Image 2!).
  function addPennantLine(u0, v0, u1, v1, baseH, lineH, flagCount) {
    const dx = u1 - u0, dz = v1 - v0, L = Math.hypot(dx, dz);
    const ang = -Math.atan2(dz, dx);
    for (const [pu, pv] of [[u0, v0], [u1, v1]]) {
      push(new THREE.CylinderGeometry(0.045, 0.055, lineH + 0.4, 6).translate(pu, baseH + (lineH + 0.4) / 2, pv), C.aluFrame);
    }
    // Thin cord line
    const wire = new THREE.BoxGeometry(L, 0.04, 0.04).translate(0, baseH + lineH, 0);
    wire.rotateY(ang); wire.translate((u0 + u1) / 2, 0, (v0 + v1) / 2);
    push(wire, C.aluFrame);
    // Alternating Spartan Blue & Spartan Gold triangular-feel rectangular pennants
    for (let i = 1; i < flagCount; i++) {
      const t = i / flagCount;
      const fx = u0 + dx * t, fz = v0 + dz * t;
      for (const turn of [0, Math.PI]) { // front and back
        push(new THREE.PlaneGeometry(0.32, 0.36).rotateY(ang + turn).translate(fx, baseH + lineH - 0.2, fz), i % 2 ? C.spartanBlue : C.goldAccent);
      }
    }
  }

  // Modern light-grey curved-leg campus bench (CV2 walkway & NE corner, Images 6 & 7).
  function addModernBench(u, v, rot) {
    const gy = gY(u, v);
    const benchParts = [
      [new THREE.BoxGeometry(1.9, 0.08, 0.48).translate(0, 0.46, 0.02), C.aluFrame],
      [new THREE.BoxGeometry(1.9, 0.38, 0.07).rotateX(-0.18).translate(0, 0.72, -0.22), C.aluFrame],
      [new THREE.BoxGeometry(0.08, 0.48, 0.50).translate(-0.78, 0.24, 0), C.pole],
      [new THREE.BoxGeometry(0.08, 0.48, 0.50).translate(0.78, 0.24, 0), C.pole],
    ];
    for (const [g, col] of benchParts) {
      g.rotateY(rot); g.translate(u, gy, v);
      push(g, col);
    }
  }

  // Modern dark single-arm rectangular LED pedestrian lamp post (South promenade, CV2 walk, NE corner).
  function addModernLamp(u, v, armRot) {
    const gy = gY(u, v);
    const lampParts = [
      [new THREE.CylinderGeometry(0.14, 0.17, 0.22, 6).translate(0, 0.11, 0), C.plinth],
      [new THREE.BoxGeometry(0.13, 4.4, 0.13).translate(0, 2.3, 0), C.pole],
      [new THREE.BoxGeometry(0.16, 0.12, 0.95).translate(0, 4.46, 0.42), C.pole],
      [new THREE.BoxGeometry(0.14, 0.05, 0.55).translate(0, 4.38, 0.58), C.portal],
    ];
    for (const [g, col] of lampParts) {
      g.rotateY(armRot); g.translate(u, gy, v);
      push(g, col);
    }
  }

  // Deterministic pseudo-random helper for dark geometric pixel-mosaic facade tiles.
  const h01 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // ============================================================================
  // 1. EXACT FOOTPRINT PLINTH & SOLID BACKING CORE (sunk -1.0 m into slope)
  // ============================================================================
  // The outline at the main entrance steps back under the canopy, and the west wall stands 1.6 m inside the map outline
  // (LiDAR), so that it stays off the sidewalk of S 7th St.
  const wallUV = fpUV.map(([u, v]) => (u < -52 ? [-51.9, v] : u < -42 ? [-37.9, v < -35 ? v : -26.9] : [u, v]));
  prismUV(wallUV, -1.0, 0.28, C.plinth);
  // Move every part that was added since index `from`.
  const shift = (from, du, dy, dv) => { for (const g of parts.slice(from)) g.translate(du, dy, dv); };

  span(-35.2, 57.3, -39.4, 13.0, 0.25, 9.6, C.precast);
  span(-35.2, 41.2, 12.9, 15.6, 0.25, 9.6, C.precast);
  span(41.2, 59.4, -3.1, 13.0, 0.25, 9.8, C.precast);
  const elbowCore = [
    [-1.7, 15.1], [-14.0, 17.7], [-15.8, 19.2], [-17.5, 24.8], [-18.0, 24.8], [-18.0, 12.0], [-1.7, 12.0],
  ];
  prismUV(elbowCore, 0.25, 9.5, C.precast);
  span(-51.6, -17.9, -25.6, 42.3, 0.25, 4.85, C.sandstone);
  span(-51.3, -17.9, -12.5, 42.3, 4.85, 10.0, C.metalLight);

  // ============================================================================
  // 2. NORTH FACADE (PASEO DE SAN CARLOS, v = -40.1, u = -37.9 .. +58.7)
  // ============================================================================
  span(-37.9, -28.7, -40.15, -39.4, 0.25, 4.8, C.sandstone);
  span(-37.9, 57.9, -40.15, -39.4, 4.2, 4.85, C.sandstone);
  span(-37.9, 57.9, -40.18, -39.4, 0.25, 0.72, C.sandDark);
  curtainWall(-28.7, -39.92, 1.8, -39.92, 0.72, 4.2, {
    bay: 3.6, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.24,
  });
  span(1.8, 57.9, -40.15, -39.4, 0.25, 4.85, C.sandstone);
  curtainWall(50.0, -40.17, 53.7, -40.17, 0.0, 2.3, { bay: 0.93, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, pushBars: true });

  // 2nd Floor North Curtain Wall (u = -37.9 .. +20.2, y = 4.85 .. 10.0) and the glass corner high above the east end
  curtainWall(-37.9, -39.95, 20.2, -39.95, 4.85, 10.0, {
    bay: 1.6, frits: 6, glassCol: C.glass, outSign: -1, depth: 0.24,
  });
  curtainWall(50.8, -39.95, 58.6, -39.95, 8.5, 13.7, { bay: 2.0, frits: 3, outSign: -1, depth: 0.6 });

  // Grey panel skin: above the glass to the west, down to the stone east of the slanted glass edge
  profileV([
    [-37.6, 9.98], [11.4, 9.98], [20.2, 4.65], [21.4, 3.4], [58.75, 3.4],
    [58.75, 8.6], [51.1, 13.78], [-37.6, 13.78],
  ], -40.19, -39.3, C.metalLight);
  span(-37.9, 11.3, -40.3, -39.42, 9.9, 10.04, C.metalDark);
  for (let y = 3.95; y < 13.7; y += 0.6) { // panel joints
    span(y > 9.98 ? -37.5 : Math.min(21.4, 20.5 - (y - 4.65) * 1.65), 58.6 - Math.max(0, y - 8.6) * 1.477,
      -40.21, -40.1, y, y + 0.05, C.metalMid);
  }
  // Tilted shutters: a flap that stands off the wall above a dark slot. put(a, b, y0, y1, out0, out1, color).
  const shutters = (n, seed, at, put) => {
    for (let i = 0; i < n; i++) {
      const [a, y] = at(h01(i * 3 + seed), h01(i * 3 + seed + 1)), b = a + (h01(i * 3 + seed + 2) > 0.6 ? 4.8 : 2.4);
      put(a, b, y - 0.3, y, 0.03, C.gymVent);
      put(a, b, y, y + 0.1, 0.42, C.portalSoffit);
    }
  };
  shutters(46, 1, (t, s) => { // dense beside the slanted glass edge, a few far along the wall
    const a = Math.round((14 + t * t * 30) / 2.4) * 2.4;
    return [a, 5.15 + 0.6 * Math.round((Math.max(0, 20 - a) * 0.61 + 1 + s * Math.max(3, 8 - t * 6)) / 0.6)];
  }, (a, b, p, q, o, col) => { if (q < 13.4) span(a, b, -40.19 - o, -40.1, p, q, col); });

  // ============================================================================
  // 3. MAIN ENTRANCE PLAZA & ICONIC FOLDED PORTAL (u = -42.7, v = -40.1..-23.5)
  // ============================================================================
  // Everything from here to the portal is placed for the map outline and then moved 4.65 m back under the canopy.
  const entG = gY(-40.0, -33.0), entry0 = parts.length;
  span(-43.5, -39.6, -40.1, -26.8, -0.8, Math.max(entG + 0.04, 0.14), C.poolDeck);

  // Recessed entrance vestibule with crisp silver-framed doors & push-bars
  span(-40.1, -39.7, -39.4, -29.6, 0.15, 4.1, C.glassStore);
  curtainWall(-40.28, -38.7, -40.28, -30.3, 0.18, 3.45, {
    bay: 2.1, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.16, pushBars: true,
  });
  span(-43.2, -40.1, -39.6, -38.66, 0.15, 3.68, C.mullion);
  span(-43.2, -40.1, -30.34, -29.4, 0.15, 3.68, C.mullion);
  span(-43.2, -40.1, -39.6, -29.4, 3.56, 3.76, C.spartanBlueDark);

  // Warm Ocean Caliza sandstone vestibule surround
  span(-43.35, -42.5, -40.15, -38.7, 0.15, 4.85, C.sandstone);
  span(-43.35, -42.5, -30.3, -28.8, 0.15, 4.85, C.sandstone);
  span(-43.4, -42.5, -40.15, -28.8, 3.68, 4.88, C.sandstone);
  span(-43.4, -42.6, -40.18, -39.5, 0.15, 4.88, C.sandstone);
  span(-43.48, -43.38, -39.3, -34.2, 4.16, 4.52, C.signDark);

  // Narrow vertical sidelight glass slot between sandstone vestibule and leaning portal pier
  curtainWall(-42.55, -28.8, -42.55, -26.8, 0.2, 4.85, {
    bay: 1.9, frits: 0, glassCol: C.glass, mullionCol: C.aluFrame, outSign: 1, depth: 0.18,
  });

  // 2nd Floor Main Entrance Curtain Wall
  curtainWall(-42.65, -40.0, -42.65, -26.8, 4.85, 9.95, {
    bay: 2.6, frits: 5, glassCol: C.glass, outSign: 1, depth: 0.22,
  });

  shift(entry0, 4.65, 0, 0);
  span(-43.6, -38.0, -40.0, -26.8, -0.8, entG + 0.03, C.poolDeck); // paving under the canopy

  // FOLDED WHITE PORTAL: a canopy in front of the glass, a thin wedge that runs on along the Paseo side, and a broad
  // pier that faces north and leans in on its west edge.
  profileV([[-43.6, 10.9], [-42.6, 10.5], [-37.5, 9.95], [-37.5, 10.8], [-40.0, 11.05], [-43.6, 11.5]], -40.0, -25.9, C.portal);
  profileV([[-43.6, 10.9], [-37.9, 10.0], [-26.0, 10.0], [-26.0, 10.15], [-43.6, 11.5]], -40.4, -39.95, C.portal);
  profileV([[-45.4, -0.6], [-37.5, -0.6], [-37.5, 10.6], [-42.4, 10.9]], -26.9, -25.8, C.portal);
  for (const [u, y] of [[-40.0, 2.45], [-40.6, 2.0]]) span(-43.6, u, -27.0, -26.85, y, y + 0.3, C.signDark);

  // ============================================================================
  // 4. SOUTH-WEST WING (7TH ST & SOUTH PROMENADE, IMAGES 8, 9, 10)
  // ============================================================================
  // 4a. NW Corner Projecting Sandstone Volume + 2nd-Floor Open-Air Terrace (moved to its measured place at the end)
  const terrace0 = parts.length;
  span(-52.25, -38.3, -23.6, -10.2, -1.4, 4.88, C.sandstone);
  span(-52.32, -38.3, -23.68, -11.4, 4.72, 4.94, C.sandDark);
  curtainWall(-49.6, -23.62, -47.0, -23.62, -0.2, 2.9, {
    bay: 2.3, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.18,
  });
  curtainWall(-52.27, -21.8, -52.27, -16.4, 0.25, 3.95, {
    bay: 1.8, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.18, pushBars: true,
  });

  // 2nd Floor Open-Air Balcony Terrace with airy glass balustrade & patio tables
  span(-52.1, -42.0, -23.5, -18.5, 4.86, 5.02, C.poolDeck);
  span(-52.15, -38.3, -23.54, -23.48, 5.14, 5.96, C.glassRail);
  span(-52.2, -38.3, -23.58, -23.44, 6.02, 6.10, C.aluFrame);
  for (let ru = -52.0; ru <= -38.8; ru += 1.85) {
    span(ru - 0.04, ru + 0.04, -23.57, -23.45, 5.02, 6.04, C.aluFrame);
  }
  span(-52.14, -52.08, -23.54, -19.2, 5.14, 5.96, C.glassRail);
  span(-52.18, -52.04, -23.58, -19.2, 6.02, 6.10, C.aluFrame);
  for (let rv = -22.2; rv <= -19.5; rv += 1.6) {
    span(-52.17, -52.05, rv - 0.04, rv + 0.04, 5.02, 6.04, C.aluFrame);
  }
  for (const tu of [-49.8, -47.2, -44.6]) {
    span(tu - 0.55, tu + 0.55, -22.4, -21.3, 5.72, 5.82, C.coping);
    span(tu - 0.07, tu + 0.07, -21.92, -21.78, 5.02, 5.72, C.pole);
  }

  // Setback 2nd-floor corner glass studio box behind terrace
  span(-51.3, -35.0, -19.1, -10.2, 4.88, 9.2, C.precast);
  curtainWall(-51.7, -19.4, -36.0, -19.4, 5.0, 10.05, {
    bay: 3.1, frits: 4, glassCol: C.glass, outSign: -1, depth: 0.22,
  });
  curtainWall(-51.75, -19.4, -51.75, -10.2, 5.0, 10.05, {
    bay: 2.75, frits: 4, glassCol: C.glass, outSign: 1, depth: 0.22,
  });
  span(-51.65, -37.0, -19.3, -10.2, 9.2, 9.6, C.roofDeck);
  shift(terrace0, 0.6, 0.5, -2.4);

  // 4b. Main 7th Street West Facade (v = -12.6..+42.6): plain stone below, grey panels above, one pale service door
  const west0 = parts.length;
  span(-53.45, -52.85, -12.6, 42.8, 0.22, 5.4, C.sandstone);
  curtainWall(-53.48, 33.4, -53.48, 42.6, 0.35, 2.9, {
    bay: 2.6, frits: 6, glassCol: C.glassGreen, mullionCol: C.aluFrame, fritCol: C.coping, outSign: 1, depth: 0.18,
  });
  span(-53.52, -53.3, 5.9, 7.7, -0.2, 2.35, C.aluFrame);
  span(-53.56, -53.3, 6.0, 7.6, -0.2, 2.25, C.wallCream);
  profileU([[-12.6, 5.3], [5.6, 3.3], [42.5, 3.3], [42.5, 11.55], [26.6, 13.78], [-12.6, 13.78]], -53.6, -52.6, C.metalLight);
  for (let y = 3.9; y < 11.5; y += 0.6) span(-53.62, -53.5, -12.55 + Math.max(0, 5.3 - y) * 9.1, 42.4, y, y + 0.05, C.metalMid);
  shutters(30, 200, (t, s) => { // most of them near the glass corner, then a loose line to the south
    const a = -12.2 + Math.round(t * t * 40 / 2.4) * 2.4;
    return [a, 5.6 + 0.6 * Math.round((a < 0 ? 1 + s * 6 : 3 - a * 0.05 + s * 3) / 0.6)];
  }, (a, b, p, q, o, col) => span(-53.6 - o, -53.5, a, b, p, q, col));
  shift(west0, 1.6, 0, 0);

  // 4c. SW CORNER & SOUTH PROMENADE FACADE (v = +42.8, u = -53.5..-17.5, Images 9 & 10!)
  // Ground floor: warm sandstone + long continuous pale sea-green horizontally-fritted glass ribbon!
  span(-51.9, -17.5, 42.15, 42.85, 0.22, 4.88, C.sandstone);
  curtainWall(-51.8, 42.88, -22.5, 42.88, 0.95, 3.85, {
    bay: 3.1, frits: 6, glassCol: C.glassGreen, mullionCol: C.aluFrame, fritCol: C.coping, outSign: 1, depth: 0.18,
  });
  // 2nd Floor SW Corner: mid-grey metal cladding with the iconic PROJECTING BEVEL-FRAMED CORNER WINDOW BOX!
  span(-51.9, -42.5, 42.15, 42.92, 4.88, 10.95, C.metalLight);
  // Projecting corner window hood that wraps the SW corner
  const hood0 = parts.length;
  span(-54.25, -51.1, 36.8, 43.55, 9.35, 9.65, C.metalDark);
  span(-54.25, -51.1, 36.8, 43.55, 5.75, 6.0, C.metalDark);
  curtainWall(-53.95, 36.9, -53.95, 43.1, 6.0, 9.36, {
    bay: 3.5, frits: 0, glassCol: C.glass, mullionCol: C.mullion, outSign: 1, depth: 0.22,
  });
  curtainWall(-53.95, 43.15, -51.1, 43.15, 6.0, 9.36, {
    bay: 3.5, frits: 0, glassCol: C.glass, mullionCol: C.mullion, outSign: 1, depth: 0.22,
  });
  shift(hood0, 1.6, 0, 0);

  // 2nd Floor South Facade: BOLD PROJECTING SILVER-FRAMED GLASS BOX + SLOPED CANOPY WING (Images 9 & 10!)
  span(-42.5, -17.5, 42.15, 42.92, 4.88, 10.88, C.metalLight);
  // Projecting silver-grey rectangular frame sticking +1.6 m south (u = -42.2..-17.5, v = 42.8..44.45)
  span(-42.4, -17.3, 42.7, 44.55, 10.3, 10.9, C.portal);    // bold cantilevered top frame
  span(-42.4, -17.3, 42.7, 44.55, 4.88, 5.38, C.portal);     // bold cantilevered bottom soffit
  span(-42.4, -41.7, 42.7, 44.55, 5.35, 10.32, C.portal);     // west frame cheek
  curtainWall(-41.7, 44.15, -17.7, 44.15, 5.38, 10.3, {
    bay: 3.0, frits: 2, glassCol: C.glass, mullionCol: C.aluFrame, outSign: 1, depth: 0.22,
  });
  // Horizontal sandstone/silver canopy eyebrow extending east past the south facade & folding diagonally down to pool wall!
  profileV([
    [-17.6, 4.88], [-11.5, 4.88], [-9.2, 0.22], [-10.4, 0.22], [-12.5, 4.25], [-17.6, 4.25],
  ], 42.15, 43.8, C.portal);
  span(-51.9, -17.4, 42.1, 42.98, 10.86, 11.14, C.portal);

  // 4d. East Pool-Facing Facade of SW Wing (u = -17.5, v = +25.4..+42.8, Image 2!)
  span(-18.1, -17.45, 25.4, 42.8, 0.22, 4.8, C.precast);
  // Ground-floor dark glass storefront looking onto the lap pool (visible on far left of Image 2!)
  curtainWall(-17.43, 26.5, -17.43, 40.5, 0.4, 4.4, {
    bay: 3.5, frits: 0, glassCol: C.glassStore, mullionCol: C.mullion, outSign: -1, depth: 0.2,
  });
  curtainWall(-17.43, 25.6, -17.43, 41.4, 4.82, 9.5, {
    bay: 3.0, frits: 3, glassCol: C.glass, outSign: -1, depth: 0.22,
  });
  span(-18.1, -17.1, 25.4, 42.85, 9.5, 10.85, C.metalLight);
  span(-18.1, -16.75, 25.2, 42.9, 9.48, 10.02, C.portal);

  // ============================================================================
  // 5. SOUTH POOL-FACING COURTYARD FACADE & CURVED ELBOW (Image 2!)
  // ============================================================================
  span(-1.8, 41.5, 15.8, 16.5, 0.22, 4.78, C.precast);
  curtainWall(-1.7, 16.54, 4.3, 16.54, 0.75, 4.2, { bay: 1.5, frits: 0, glassCol: C.glassStore, depth: 0.18 });
  span(22.4, 38.6, 16.4, 16.56, 3.2, 3.6, C.glassStore); // long strip window
  curtainWall(29.2, 16.54, 31.2, 16.54, 0.7, 2.9, { bay: 1, frits: 0, glassCol: C.glassStore, depth: 0.18, pushBars: true });
  for (const [a, b] of [[15.6, 18.1], [20.4, 22.1]]) span(a, b, 16.4, 16.54, 0.7, 3.4, C.portalSoffit); // recessed doorways
  // East step & bump-out ground floor (facing the connected Big Olympic Pool deck!)
  span(41.3, 60.05, 13.1, 13.8, 0.22, 4.78, C.precast);
  span(59.5, 60.1, -3.3, 13.8, 0.22, 4.78, C.precast);
  span(57.3, 58.0, -40.1, -3.1, 0.22, 4.78, C.precast);
  curtainWall(58.74, -24.0, 58.74, -5.0, 0.5, 3.7, {
    bay: 3.8, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.18,
  });
  // Projecting corner glass lookout window on the SE bump-out overlooking both pools (Image 4!)
  curtainWall(60.14, 6.0, 60.14, 13.2, 5.4, 9.3, {
    bay: 2.4, frits: 2, glassCol: C.glass, outSign: -1, depth: 0.2,
  });

  // Sweeping 2nd-floor CURVED GLASS OVERLOOK wrapping inner elbow (9->8->7->6) and straight on to the slanted panel edge
  const elbowSegs = [
    [-17.45, 25.5, -16.4, 20.1],
    [-16.4, 20.1, -14.4, 18.8],
    [-14.4, 18.8, -1.7, 16.45],
    [-1.7, 16.45, 38.4, 16.45],
  ];
  for (const [ua, va, ub, vb] of elbowSegs) {
    const dx = ub - ua, dz = vb - va, L = Math.hypot(dx, dz);
    const ang = -Math.atan2(dz, dx);
    const gw = new THREE.BoxGeometry(L + 0.25, 4.56, 0.55).translate(0, 2.5, -0.32);
    gw.rotateY(ang); gw.translate((ua + ub) / 2, 0, (va + vb) / 2);
    push(gw, C.precast);
    curtainWall(ua, va, ub, vb, 4.8, 10.46, {
      bay: 2.8, frits: 4, glassCol: C.glass, outSign: 1, depth: 0.22,
    });
    if (ub < 0) curtainWall(ua, va, ub, vb, 0.75, 4.2, { bay: 1.5, frits: 0, glassCol: C.glassStore, depth: 0.2 });
    const ev = new THREE.BoxGeometry(L + 0.4, 0.44, 2.3).translate(0, 10.68, 0.75);
    ev.rotateY(ang); ev.translate((ua + ub) / 2, 0, (va + vb) / 2);
    push(ev, C.portal);
  }

  // Grey panels east of the slanted glass edge, and the end of the long eave
  profileV([[29.9, 10.5], [38.4, 4.78], [41.55, 4.78], [41.55, 10.5]], 16.2, 16.92, C.metalDark);
  for (let ru = 31.4; ru <= 41; ru += 1.2) {
    span(ru - 0.03, ru + 0.03, 16.90, 16.95, Math.max(4.82, 10.5 - (ru - 29.9) * 0.673), 10.45, C.metalMid);
  }
  span(38.4, 41.85, 16.2, 18.35, 10.46, 10.9, C.portal);

  // Dark charcoal-slate upper metal cladding around SE bump-out & East aquatics face
  span(41.3, 60.15, 13.3, 13.95, 4.78, 10.35, C.metalDark);
  span(59.55, 60.2, -3.3, 13.95, 4.78, 10.35, C.metalDark);
  span(57.3, 58.7, -39.4, -5.9, 4.78, 13.78, C.metalDark);
  for (let rv = -37.0; rv <= -6.0; rv += 3.0) {
    span(58.7, 58.76, rv - 0.06, rv + 0.06, 4.82, 13.7, C.metalMid);
  }
  span(41.2, 60.35, 13.2, 14.25, 10.28, 10.6, C.portal);
  span(59.4, 60.35, -3.4, 14.25, 10.28, 10.6, C.portal);

  // ============================================================================
  // 6. ROOFS (levels from the LiDAR), PARAPETS, SOLAR PANELS & THE RAISED "SPARTANS" BOX
  // ============================================================================
  span(-31.0, 41.5, -6.2, 16.1, 9.5, 10.12, C.roofDeck);
  span(41.4, 59.8, -6.2, 13.4, 9.5, 10.12, C.roofDeck);
  prismUV(elbowCore, 9.5, 10.12, C.roofDeck);
  span(-51.4, -17.9, 15.0, 42.3, 9.9, 10.17, C.roofDeck);
  profileU([[-39.4, 9.6], [-6.3, 9.6], [-6.3, 13.12], [-39.4, 12.45]], -37.4, 57.4, C.roofGym); // gym roof
  profileU([[-12.5, 9.9], [25.6, 9.9], [25.6, 12.48], [-12.5, 13.15]], -51.3, -31.3, C.roofGym); // west wing roof
  span(-37.6, -37.1, -39.4, -12.6, 9.6, 13.78, C.metalLight);
  span(-51.4, -37.1, -12.7, -12.2, 9.6, 13.78, C.metalLight);
  span(-31.3, 58.7, -6.6, -6.0, 9.6, 13.78, C.metalLight);
  span(-31.6, -31.0, -6.3, 26.0, 9.9, 13.78, C.metalLight);
  span(-51.4, -31.0, 25.4, 25.95, 9.9, 13.78, C.metalLight);
  curtainWall(-5.0, -5.98, 57.0, -5.98, 10.9, 12.9, { bay: 3.1, frits: 0 }); // window strips above the lower roofs
  curtainWall(-49.0, 25.97, -33.0, 25.97, 10.6, 12.4, { bay: 3.2, frits: 0 });
  // Solar panel blocks: [u0, u1, v0, v1, roof height at v0, at v1], with light gaps between the panel rows
  const solar = [[-49.5, -34.0, -1.4, 8.6, 12.95, 12.78], [-49.5, -34.0, 12.0, 21.6, 12.72, 12.55],
    [-49.0, -33.0, 28.6, 33.1, 10.17, 10.17], [-49.0, -33.0, 34.6, 39.1, 10.17, 10.17]];
  for (const u of [-35.0, -12.0, 12.0, 35.0]) solar.push([u, u + 21.0, -37.0, -24.0, 12.5, 12.76], [u, u + 21.0, -21.5, -8.8, 12.81, 13.07]);
  for (const [u0, u1, v0, v1, a, b] of solar) {
    profileU([[v0, a - 0.1], [v1, b - 0.1], [v1, b + 0.14], [v0, a + 0.14]], u0, u1, C.solar);
    for (let v = v0 + 2; v < v1 - 1; v += 2) {
      const y = a + (b - a) * (v - v0) / (v1 - v0) + 0.14;
      span(u0, u1, v - 0.05, v + 0.05, y - 0.1, y + 0.03, C.gymRib);
    }
    for (let u = u0 + 3; u < u1 - 1; u += 3) profileU([[v0, a], [v1, b], [v1, b + 0.17], [v0, a + 0.17]], u - 0.05, u + 0.05, C.gymRib);
  }
  // Raised box (15.5 m at its west end, 16.4 m at its east end) and the open equipment screen beside it
  profileV([[-4.0, 9.9], [41.2, 9.9], [41.2, 15.8], [-4.0, 14.9]], -2.8, 12.0, C.gymClad);
  for (let y = 10.6; y < 14.8; y += 0.6) span(-3.95, 41.15, 11.95, 12.05, y, y + 0.1, C.gymRib);
  span(34.6, 38.8, 11.9, 12.1, 11.7, 13.1, C.gymVent);
  span(-28.5, -4.0, 11.1, 11.5, 10.0, 13.6, C.gymClad);
  span(-28.5, -8.0, 6.7, 7.1, 10.0, 12.6, C.gymClad);
  span(-28.6, -28.1, 6.6, 11.6, 10.0, 12.6, C.gymClad);
  const P = [[0, 0], [0, 4], [2, 4], [2, 2], [0, 2]], A = [[[0, 0], [1, 4], [2, 0]], [[0.4, 1.4], [1.6, 1.4]]];
  const S = [[[2, 4], [0, 4], [0, 2], [2, 2], [2, 0], [0, 0]]], N = [[[0, 0], [0, 4], [2, 0], [2, 4]]]; // strokes on a 2 x 4 grid
  [S, [P], A, [P, [[0.8, 2], [2, 0]]], [[[0, 4], [2, 4]], [[1, 0], [1, 4]]], A, N, S].forEach((letter, i) => {
    for (const line of letter) for (let k = 1; k < line.length; k++) {
      const [[a, p], [b, q]] = [line[k - 1], line[k]].map(([x, y]) => [12.6 + i * 1.95 + x * 0.6 + y * 0.08, 11.9 + y * 0.5]);
      const g = new THREE.BoxGeometry(Math.hypot(b - a, q - p) + 0.26, 0.26, 0.2).rotateZ(Math.atan2(q - p, b - a));
      push(g.translate((a + b) / 2, (p + q) / 2, 12.06), C.gymVent);
    }
  });

  // ============================================================================
  // 7. UNIFIED, CONNECTED OUTDOOR AQUATIC COMPLEX (Images 1, 2, 3, 4, 5, 6, 7)
  // Connects the small courtyard pools seamlessly east into the big 50m Olympic pool!
  // ============================================================================
  // 7a. ONE Continuous Raised Concrete Aquatics Deck (sunk -1.1 m so zero floating on slope!)
  const outset = (pts, d) => pts.map(([u, v], i) => { // d metres outwards, with square corners
    const [a, b] = pts[(i + pts.length - 1) % pts.length], [c, e] = pts[(i + 1) % pts.length], L = Math.hypot(u - a, v - b), M = Math.hypot(c - u, e - v);
    const n = [(v - b) / L, (a - u) / L], m = [(e - v) / M, (u - c) / M], k = d / (1 + n[0] * m[0] + n[1] * m[1]);
    return [u + (n[0] + m[0]) * k, v + (n[1] + m[1]) * k];
  });
  prismUV(unifiedDeckPoly, -1.1, deckY, C.poolDeck, POOLS.map(p => outset(p.ring, 0.1)));

  // 7b. West Poolside Sunbathing Turf Lawn (bottom-left of Image 2!)
  span(-16.8, -8.2, 26.0, 41.5, deckY, deckY + 0.06, C.turf);
  span(-17.0, -8.0, 25.8, 26.05, deckY, deckY + 0.12, C.coping);
  span(-8.2, -7.95, 25.8, 41.6, deckY, deckY + 0.12, C.coping);

  // 7c. THE BASINS: walls with a tile band, floors that follow `depths`, coping, lane lines, floating lane ropes, ladders
  const faces = (pos, col) => { // triangles from a flat list of u, y, v
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    push(g, col);
  };
  const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
  const surface = { position: [], aDepth: [] };
  for (const pool of POOLS) {
    const { ring, axis, depths } = pool, bottom = waterY - Math.max(...depths.map(d => d[1])) - 0.05, rim = outset(ring, 0.65), wall = [], band = [], coping = [];
    ring.forEach(([u, v], i) => {
      const k = (i + 1) % ring.length, [s, t] = ring[k], [ru, rv] = rim[i], [rs, rt] = rim[k], top = deckY + 0.08;
      wall.push(...quad([u, waterY - 0.25, v], [u, bottom, v], [s, bottom, t], [s, waterY - 0.25, t]));
      band.push(...quad([u, deckY, v], [u, waterY - 0.25, v], [s, waterY - 0.25, t], [s, deckY, t]));
      coping.push(...quad([u, top, v], [s, top, t], [rs, top, rt], [ru, top, rv]), ...quad([u, top, v], [u, deckY, v], [s, deckY, t], [s, top, t]),
        ...quad([rs, top, rt], [rs, deckY, rt], [ru, deckY, rv], [ru, top, rv]));
    });
    faces(wall, C.poolWall); faces(band, C.poolTile); faces(coping, C.coping);
    const floor = [], risers = [];
    for (let k = 1; k < depths.length; k++) {
      const [a, da] = depths[k - 1], [b, db] = depths[k];
      if (a === b) { // a step: its face looks into the deep part
        const hits = [];
        ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if ((p[axis] > a) !== (q[axis] > a)) hits.push(p[1 - axis] + (q[1 - axis] - p[1 - axis]) * (a - p[axis]) / (q[axis] - p[axis])); });
        hits.sort((x, y) => x - y);
        risers.push(...quad([a, waterY - db, hits[0]], [a, waterY - da, hits[0]], [a, waterY - da, hits[1]], [a, waterY - db, hits[1]]));
        continue;
      }
      const part = [[a, 1], [b, -1]].reduce((poly, [at, side]) => poly.flatMap((p, i) => { // the outline between a and b
        const q = poly[(i + 1) % poly.length], dp = (p[axis] - at) * side, dq = (q[axis] - at) * side, t = dp / (dp - dq);
        return [...(dp >= 0 ? [p] : []), ...((dp > 0 && dq < 0) || (dp < 0 && dq > 0) ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [])];
      }), ring);
      const depth = p => da + (db - da) * (p[axis] - a) / (b - a);
      for (const f of THREE.ShapeUtils.triangulateShape(part.map(p => new THREE.Vector2(...p)), [])) {
        let [p, q, r] = f.map(i => part[i]);
        if ((q[1] - p[1]) * (r[0] - p[0]) < (q[0] - p[0]) * (r[1] - p[1])) [q, r] = [r, q];
        for (const c of [p, q, r]) { floor.push(c[0], waterY - depth(c), c[1]); surface.position.push(c[0], waterY, c[1]); surface.aDepth.push(depth(c)); }
      }
    }
    faces(floor, C.poolFloor);
    if (risers.length) faces(risers, C.poolTile);
  }
  // A line painted on the floor, and a rope of floats along u or v
  const line = (u0, u1, v0, v1) => {
    const y = (u, v) => waterY + 0.02 - depthIn(poolAt(u, v), u, v);
    faces(quad([u0, y(u0, v0), v0], [u0, y(u0, v1), v1], [u1, y(u1, v1), v1], [u1, y(u1, v0), v0]), C.poolTile);
  };
  const rope = (axis, at, from, to, colors) => colors.forEach((col, i) => {
    const a = from + (to - from) * i / colors.length, b = from + (to - from) * (i + 1) / colors.length, r = 0.07, y0b = waterY - 0.05, y1b = waterY + 0.07;
    const p = (t, side, y) => (axis ? [at + side * r, y, t] : [t, y, at - side * r]);
    faces([...quad(p(a, -1, y1b), p(b, -1, y1b), p(b, 1, y1b), p(a, 1, y1b)), ...quad(p(a, 1, y1b), p(b, 1, y1b), p(b, 1, y0b), p(a, 1, y0b)),
      ...quad(p(b, -1, y1b), p(a, -1, y1b), p(a, -1, y0b), p(b, -1, y0b))], col);
  });
  const LANE = 14.8 / 6, blueWhite = n => Array.from({ length: n }, (_, i) => (i % 2 ? C.coping : C.spartanBlue));
  for (let l = 0; l < 6; l++) line(-4.4, 15.7, 23.8 + (l + 0.5) * LANE - 0.13, 23.8 + (l + 0.5) * LANE + 0.13);
  for (let l = 1; l <= 5; l++) rope(0, 23.8 + l * LANE, -6.2, l === 1 ? 11.5 : 17.5, blueWhite(l === 1 ? 6 : 8)); // the way to the leisure pool stays open
  for (let l = 0; l < 9; l++) line(67.8 + (l + 0.5) * 21.2 / 9 - 0.13, 67.8 + (l + 0.5) * 21.2 / 9 + 0.13, -20.4, 25.6);
  // Ladder at an edge point whose outward direction is (nu, nv): two rails that bend over the coping, and three rungs
  const ladder = (u, v, nu, nv) => {
    const part = (in0, in1, s0, s1, a, b) => { // in: metres into the water, s: along the edge
      const us = [in0, in1].map(d => u - nu * d), vs = [in0, in1].map(d => v - nv * d), au = Math.abs(nv), av = Math.abs(nu);
      span(Math.min(...us) + s0 * au, Math.max(...us) + s1 * au, Math.min(...vs) + s0 * av, Math.max(...vs) + s1 * av, a, b, C.aluFrame);
    };
    for (const s of [-0.28, 0.24]) {
      part(0.08, 0.12, s, s + 0.04, waterY - 1.2, deckY + 0.86);
      part(-0.5, 0.12, s, s + 0.04, deckY + 0.86, deckY + 0.9);
      part(-0.5, -0.46, s, s + 0.04, deckY, deckY + 0.86);
    }
    for (const y of [0.35, 0.7, 1.05]) part(0.04, 0.14, -0.24, 0.24, waterY - y, waterY - y + 0.04);
  };
  ladder(0, 38.6, 0, 1); ladder(4, 23.8, 0, -1); ladder(...recPts.find(p => p[0] > 26), 0, -1);
  for (const v of [-17.5, 22.7]) { ladder(66.5, v, -1, 0); ladder(90.3, v, 1, 0); }
  // Starting blocks on the west lap pool
  for (let b = 0; b < 6; b++) {
    const bv = 25.2 + b * 2.25;
    span(-6.8, -6.15, bv - 0.30, bv + 0.30, deckY + 0.08, deckY + 0.56, C.coping);
  }
  // Overhead blue & gold pennant flag strings spanning the west lap pool (Image 2!)
  addPennantLine(-1.2, 22.8, -1.2, 39.6, deckY, 2.4, 18);
  addPennantLine(12.8, 22.8, 12.8, 39.6, deckY, 2.4, 18);

  // 7d. BIG 50-METER OLYMPIC COMPETITION POOL (blocks and flags are moved at the end to where the LiDAR sees its water)
  const pool0 = parts.length;
  // Competition starting blocks along both North (v = -21.4) and South (v = +29.8) ends
  for (let b = 0; b < 9; b++) {
    const bu = 66.7 + b * 2.55;
    span(bu - 0.34, bu + 0.34, -21.5, -20.85, deckY + 0.08, deckY + 0.68, C.coping);
    span(bu - 0.34, bu + 0.34, 29.25, 29.9, deckY + 0.08, deckY + 0.68, C.coping);
  }
  // Overhead competition backstroke pennant flag strings (North & South ends of the 50m pool!)
  addPennantLine(64.4, -15.2, 89.4, -15.2, deckY, 2.5, 24);
  addPennantLine(64.4, 23.8, 89.4, 23.8, deckY, 2.5, 24);
  shift(pool0, 1.5, 0, -1.6);
  // Lane ropes, gold at both ends
  for (let l = 1; l <= 8; l++) rope(1, 66.5 + l * 23.8 / 9, -22.4, 27.6, [C.goldAccent, ...blueWhite(6), C.goldAccent]);
  // Rolled blue lane-line storage reels & lifeguard chairs along the east competition pool deck
  for (const rv of [-12.0, -4.0, 6.0, 14.0]) {
    push(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 8).rotateX(Math.PI / 2).translate(91.8, deckY + 0.52, rv), C.spartanBlue);
    span(91.3, 92.3, rv - 1.05, rv + 1.05, deckY, deckY + 0.14, C.aluFrame);
  }
  for (const [lu, lv] of [[62.4, -4.0], [62.4, 14.0], [91.4, 22.0]]) {
    span(lu - 0.45, lu + 0.45, lv - 0.45, lv + 0.45, deckY + 0.05, deckY + 1.55, C.aluFrame);
    span(lu - 0.42, lu + 0.42, lv - 0.42, lv + 0.42, deckY + 1.55, deckY + 1.85, C.coping);
  }

  // 7e. Poolside Umbrellas, Loungers & Courtyard Lights (Images 2 & 4)
  const umbrellaCoords = [
    [-3.5, 40.3], [4.5, 40.3], [12.5, 40.3],
    [19.8, 34.5], [19.8, 30.8], [51.5, 34.0], [52.5, 25.0],
    [61.8, 22.0], [61.8, 28.0], [91.2, 1.0],
  ];
  for (const [uu, uv] of umbrellaCoords) {
    push(new THREE.CylinderGeometry(0.05, 0.06, 2.35, 6).translate(uu, deckY + 1.18, uv), C.pole);
    push(new THREE.ConeGeometry(1.55, 0.55, 8).translate(uu, deckY + 2.32, uv), C.spartanBlue);
  }
  const loungerCoords = [
    [-4.5, 21.2, 0], [-2.2, 21.2, 0], [0.1, 21.2, 0], [2.4, 21.2, 0],
    [4.7, 21.2, 0], [7.0, 21.2, 0], [9.3, 21.2, 0], [11.6, 21.2, 0],
    [52.2, 29.0, Math.PI / 2], [52.2, 26.6, Math.PI / 2], [52.2, 21.0, Math.PI / 2], [52.2, 18.6, Math.PI / 2],
  ];
  for (const [lu, lv, lrot] of loungerCoords) {
    const seat = new THREE.BoxGeometry(0.75, 0.16, 1.85).translate(0, deckY + 0.34, 0);
    const back = new THREE.BoxGeometry(0.75, 0.55, 0.14).rotateX(-0.55).translate(0, deckY + 0.61, -0.78);
    for (const part of [seat, back]) {
      part.rotateY(lrot); part.translate(lu, 0, lv);
      push(part, C.coping);
    }
  }
  // Tall pool courtyard light poles (matching Images 2 & 4)
  for (const [pu, pv] of [[18.5, 19.6], [29.0, 19.6], [40.0, 19.6], [53.0, 17.5], [61.5, -10.0], [61.5, 8.0], [92.5, -14.0], [92.5, 16.0]]) {
    span(pu - 0.08, pu + 0.08, pv - 0.08, pv + 0.08, deckY, deckY + 4.8, C.pole);
    span(pu - 0.28, pu + 0.28, pv - 0.16, pv + 0.16, deckY + 4.8, deckY + 5.04, C.portal);
  }

  // ============================================================================
  // 8. NORTH & SOUTH AQUATICS SUPPORT PAVILIONS (w1078136776 & w1078136777!)
  // ============================================================================
  // 8a. NORTH AQUATICS PAVILION (w1078136776: u in [57.9, 94.5], v in [-40.1, -26.4], Image 7!)
  const nPavTop = deckY + 4.95, pav0 = parts.length;
  span(61.8, 94.5, -39.9, -26.4, -1.0, deckY + 3.05, C.wallCream);   // cream lower stucco
  span(57.8, 62.0, -38.2, -37.8, -1.0, deckY + 5.0, C.spartanBlue);
  span(61.6, 62.05, -39.7, -37.8, -1.0, deckY + 5.0, C.spartanBlue);
  span(57.8, 61.8, -39.95, -39.85, -0.8, deckY + 2.6, C.coping); // white gate in the recess
  // Continuous recessed dark-framed horizontal clerestory ribbon window (North & East, Image 7!)
  curtainWall(62.2, -39.92, 94.45, -39.92, deckY + 3.02, deckY + 3.68, {
    bay: 2.8, frits: 0, glassCol: C.glassStore, mullionCol: C.mullion, outSign: -1, depth: 0.22,
  });
  curtainWall(94.52, -39.85, 94.52, -26.45, deckY + 3.02, deckY + 3.68, {
    bay: 2.6, frits: 0, glassCol: C.glassStore, mullionCol: C.mullion, outSign: -1, depth: 0.22,
  });
  // Dark charcoal horizontal-paneled upper fascia & crisp silver coping (Image 7!)
  span(61.7, 94.62, -40.05, -26.3, deckY + 3.68, nPavTop, C.metalDark);
  span(61.65, 94.68, -40.12, -26.25, nPavTop - 0.14, nPavTop + 0.12, C.metalMid);
  span(62.1, 94.2, -39.6, -26.7, nPavTop - 0.18, nPavTop - 0.04, C.roofDeck);
  // Subtle diagonal Spartan Blue architectural stripe on the pool-facing south wall (v = -26.4)
  profileV([
    [62.2, deckY], [71.5, deckY], [74.5, deckY + 3.68], [62.2, deckY + 3.68],
  ], -26.38, -26.28, C.spartanBlue);
  curtainWall(76.0, -26.34, 91.0, -26.34, deckY + 0.1, deckY + 2.7, {
    bay: 3.0, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: 1, depth: 0.16,
  });

  // 8b. SOUTH AQUATICS PAVILION (w1078136777: u in [56.3, 94.2], v in [34.5, 42.8], Images 4 & 6!)
  const sPavTop = deckY + 4.75;
  span(56.3, 94.2, 34.5, 42.8, -1.0, deckY + 3.25, C.wallCream);      // warm cream lower stucco
  span(56.22, 94.3, 34.42, 42.9, deckY + 3.25, deckY + 4.10, C.metalDark); // bold dark charcoal horizontal fascia (Images 4 & 6!)
  span(56.25, 94.26, 34.45, 42.86, deckY + 4.10, sPavTop, C.wallCream);    // cream upper parapet
  span(56.18, 94.34, 34.38, 42.94, sPavTop - 0.12, sPavTop + 0.12, C.portal);
  span(56.7, 93.8, 34.9, 42.4, sPavTop - 0.16, sPavTop - 0.04, C.roofDeck);
  // Pool-facing aquatics office windows & doors on north face (v = 34.5, Image 2!)
  curtainWall(60.0, 34.46, 90.0, 34.46, deckY + 0.4, deckY + 2.8, {
    bay: 3.8, frits: 0, glassCol: C.glassStore, mullionCol: C.aluFrame, outSign: -1, depth: 0.18,
  });
  // The pavilion roofs are at 4.9 and 5.0 m (LiDAR): lower everything above the deck to match.
  for (const g of parts.slice(pav0)) g.translate(0, -deckY, 0).scale(1, 0.76, 1).translate(0, deckY, 0);
  span(51.0, 66.0, -40.45, -37.0, 4.75, 5.5, C.metalDark);

  // ============================================================================
  // 9. TALL CONCRETE + WOOD/CORTEN PRIVACY WALLS & S 8TH ST GATES (Images 4, 5, 6!)
  // ============================================================================
  // 9a. SOUTH AQUATICS PERIMETER WALL (v = 42.3, u in [-17.4, +42.0]) — solid cream wall + angled brown louver cutouts!
  const wallH = deckY + 2.95;
  span(-17.4, 42.0, 41.95, 42.55, -0.8, deckY + 1.55, C.precast); // solid lower half
  // Alternating solid white pilasters & recessed angled brown wood/corten louver bays (Images 4 & 5!)
  for (let bu = -17.0; bu < 41.0; bu += 7.4) {
    const bu1 = Math.min(41.8, bu + 6.2);
    // White concrete pilaster between louver bays
    span(bu - 0.65, bu + 0.55, 41.90, 42.60, -0.8, wallH + 0.08, C.precast);
    // Recessed brown wood/corten angled louver screen bay
    if (bu1 - bu > 1.2) {
      span(bu + 0.55, bu1, 42.05, 42.45, deckY + 1.55, wallH, C.cortenWood);
      for (let lu = bu + 1.0; lu < bu1 - 0.2; lu += 0.65) {
        span(lu, lu + 0.12, 42.44, 42.54, deckY + 1.58, wallH - 0.05, C.cortenDark);
      }
      // White sloped concrete diagonal cheek flanking the cutout (distinctive trapezoidal slant in Image 4!)
      profileV([
        [bu + 0.45, deckY + 1.55], [bu + 1.55, deckY + 1.55], [bu + 0.45, wallH],
      ], 41.94, 42.56, C.precast);
    }
  }
  span(41.2, 42.2, 41.90, 42.62, -0.8, wallH + 0.08, C.precast);

  // 9b. S 8TH STREET WHITE DIAGONAL-SLAT SECURITY GATES, BOLLARDS, FLAGPOLE & BLUE PHONE (Images 4 & 5!)
  // Wide white slatted metal gates (u = 42.2..56.3, v = 42.25). The two in the middle stand open, slid behind the outer ones,
  // and steps lead from the street up to the deck.
  for (const [u0, u1] of [[42.2, GATE[0]], [GATE[1], 56.3]]) {
    span(u0, u1, 42.10, 42.42, deckY + 0.05, wallH, C.coping);
    span(u0, u1, 41.88, 42.04, deckY + 0.05, wallH - 0.08, C.coping);
  }
  for (let k = 1; k <= 3; k++) span(...GATE, 42.3 + (k - 1) * TREAD, 42.3 + k * TREAD, -0.3, gateStep(k), C.plinth);
  for (const gu of [42.25, ...GATE, 56.2]) {
    span(gu - 0.08, gu + 0.08, 42.05, 42.50, deckY, wallH + 0.06, C.portal);
  }
  // Subtle diagonal louver shadow bars across the white gate leaves
  for (let su = 42.8; su <= 55.6; su += 0.9) {
    if (su > GATE[0] - 0.2 && su < GATE[1]) continue;
    span(su, su + 0.14, 42.40, 42.48, deckY + 0.2, wallH - 0.15, C.metalMid);
  }
  // Blue SJSU Emergency Phone Tower (u = 41.3, v = 43.2), tall white flagpole (u = 37.6) & blue backflow pipe (u = 39.6)
  const gGate = gY(41.3, 43.2);
  span(41.12, 41.48, 43.05, 43.40, gGate - 0.2, gGate + 2.85, C.spartanBlue);
  span(41.18, 41.42, 43.12, 43.34, gGate + 2.85, gGate + 3.15, C.portal); // blue beacon cap
  push(new THREE.CylinderGeometry(0.10, 0.16, 11.5, 8).translate(37.6, gGate + 5.75, 43.3), C.coping); // white flagpole
  span(39.0, 40.3, 43.05, 43.32, gGate + 0.55, gGate + 0.85, C.backflowBlue); // blue fire backflow assembly
  span(39.1, 39.32, 43.08, 43.30, gGate - 0.1, gGate + 0.85, C.backflowBlue);
  span(40.0, 40.22, 43.08, 43.30, gGate - 0.1, gGate + 0.85, C.backflowBlue);
  // Stainless steel bollards across the S 8th St promenade threshold (Image 4!)
  for (const bu of [40.5, 44.5, 48.5, 52.5]) {
    const by = gY(bu, 49.4);
    push(new THREE.CylinderGeometry(0.09, 0.10, 0.95, 8).translate(bu, by + 0.45, 49.4), C.aluFrame);
  }

  // 9c. EAST AQUATICS PERIMETER WALL BETWEEN BIG POOL & CAMPUS VILLAGE 2 (u = 94.3, v in [-26.4, +34.5], Image 6!)
  span(93.95, 94.60, -26.4, 34.5, -1.0, deckY + 1.65, C.precast); // tall solid cream concrete wall
  // Angled brown wood/corten privacy louver screens topping the entire CV2-facing wall (Images 2 & 6!)
  for (let bv = -25.8; bv < 33.8; bv += 7.5) {
    const bv1 = Math.min(34.2, bv + 6.3);
    span(93.90, 94.66, bv - 0.55, bv + 0.55, -1.0, wallH + 0.10, C.precast);
    if (bv1 - bv > 1.2) {
      span(94.08, 94.50, bv + 0.55, bv1, deckY + 1.65, wallH + 0.05, C.cortenWood);
      for (let lv = bv + 1.0; lv < bv1 - 0.2; lv += 0.65) {
        span(94.48, 94.58, lv, lv + 0.12, deckY + 1.68, wallH, C.cortenDark);
      }
    }
  }
  span(93.90, 94.66, 33.7, 34.6, -1.0, wallH + 0.10, C.precast);

  // ============================================================================
  // 10. STREETSCAPE DETAILS: HEDGES, BENCHES, LAMPS & TRASH BINS (Images 5–10)
  // ============================================================================
  // 10a. South Promenade (between SRAC & Washburn Hall, Images 5, 9, 10!)
  // Low trimmed green boxwood hedge along SRAC south facade & south aquatics wall
  for (let hu = -52.5; hu <= 36.0; hu += 6.0) {
    const hy = gY(hu + 2.5, 43.3);
    span(hu, Math.min(36.8, hu + 5.4), 42.95, 43.75, hy - 0.25, hy + 0.58, C.hedge);
  }
  // Low hedge along Washburn lawn edge on south side of promenade (v = 50.8)
  for (let hu = -48.0; hu <= 38.0; hu += 7.0) {
    const hy = gY(hu + 3.0, 50.9);
    span(hu, Math.min(40.0, hu + 6.2), 50.45, 51.35, hy - 0.25, hy + 0.68, C.hedge);
  }
  // Two square sandstone/concrete trash bins flanking the SW 7th St entry (Images 9 & 10!)
  for (const [tu, tv] of [[-48.2, 44.8], [-44.6, 48.2]]) {
    const ty = gY(tu, tv);
    span(tu - 0.44, tu + 0.44, tv - 0.44, tv + 0.44, ty - 0.2, ty + 0.92, C.sandstone);
    span(tu - 0.34, tu + 0.34, tv - 0.34, tv + 0.34, ty + 0.90, ty + 0.96, C.pole);
  }
  // Modern dark single-arm LED pedestrian lamp posts along south promenade curb (Images 5, 9, 10!)
  for (const lu of [-36.0, -18.0, 0.0, 18.0, 35.0]) {
    addModernLamp(lu, 49.4, Math.PI); // arm facing north over the promenade
  }

  // 10b. CV2 <-> Big Pool Walkway (u in [95.0, 106.5], v in [-44, +43], Images 6 & 7!)
  // Modern light-grey curved-leg park benches lined cleanly on the west edge of the walk facing CV2 (Image 6!)
  for (const bv of [-24.0, -8.0, 8.0, 22.0]) {
    addModernBench(97.9, bv, Math.PI / 2); // facing +u (east toward CV2 walkway)
  }
  // Bench near NE corner across from w1078136776 (Image 7!)
  addModernBench(104.2, -42.5, Math.PI);
  // Modern dark pedestrian lamps along CV2 walkway (east & west edges, Images 6 & 7!)
  for (const lv of [-36.0, -16.0, 2.0, 20.0, 36.0]) {
    addModernLamp(104.2, lv, -Math.PI / 2); // arm facing west over walkway
  }
  // Organic low-poly green shrubs & California ornamental grass mounds along BOTH sides of the CV2 walkway (Image 6!)
  for (let sv = -32.0; sv <= 36.0; sv += 3.8) {
    const gyW = gY(96.3, sv);
    const colW = Math.round(sv) % 2 === 0 ? C.shrub : C.grassTuft;
    const radW = 0.72 + (Math.abs(Math.sin(sv * 1.7)) * 0.26);
    push(new THREE.IcosahedronGeometry(radW, 0).scale(1.25, 0.68, 1.35).translate(96.2, gyW + 0.34, sv), colW);
    if (sv > -32 && sv < 32) {
      const gyE = gY(105.4, sv);
      const colE = Math.round(sv) % 3 === 0 ? C.grassTuft : C.hedge;
      push(new THREE.IcosahedronGeometry(0.76, 0).scale(1.15, 0.72, 1.30).translate(105.4, gyE + 0.36, sv), colE);
    }
  }

  // 10c. NE Corner Landscaping in front of North Aquatics Pavilion (w1078136776, Image 7!)
  for (let nu = 63.0; nu <= 92.0; nu += 5.5) {
    const ny = gY(nu + 2.0, -40.8);
    span(nu, Math.min(93.5, nu + 4.8), -41.4, -40.2, ny - 0.25, ny + 0.72, C.hedge);
  }
  // Low hedge framing the north mulch island + dark lamp post + modern trash bin (Image 7!)
  for (let nu = 64.0; nu <= 90.0; nu += 6.5) {
    const ny = gY(nu + 2.5, -45.5);
    span(nu, Math.min(91.5, nu + 5.6), -46.2, -44.8, ny - 0.25, ny + 0.55, C.shrub);
  }
  addModernLamp(82.0, -44.2, 0);
  const trY = gY(66.5, -46.4);
  span(66.15, 66.85, -46.75, -46.05, trY - 0.2, trY + 0.95, C.pole);
  span(66.22, 66.78, -46.68, -46.12, trY + 0.92, trY + 1.02, C.aluFrame);

  // Merge all colored parts into ONE draw call sharing solidMaterial(true).
  const geo = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(ox, y0, oz);
  mesh.rotation.y = rotY;

  // Collision outlines: keep SRAC's real building footprint + add the South & East 3m aquatics perimeter walls
  // (non-overlapping rings so players walk freely on the CV2 walkway & south promenade without passing through walls).
  const rectRing = (u0, u1, v0, v1) => [
    toWorld(u0, v0), toWorld(u0, v1), toWorld(u1, v1), toWorld(u1, v0),
  ];
  mesh.userData.collide = [
    wallUV.map(([u, v]) => toWorld(u, v)),
    rectRing(-17.88, GATE[0], 41.95, 42.55),  // South aquatics perimeter wall & the closed S 8th St gates
    rectRing(GATE[1], 56.2, 41.95, 42.55),
    rectRing(93.95, 94.60, -26.3, 34.4),  // East Big Pool perimeter wall along CV2 walkway
  ];
  // Walkable floor elevation across the unified aquatics deck, and the pool floor in the water (it lies under the terrain).
  const deckWorldY = y0 + deckY;

  // The water: one see-through mesh for all pools. userData.pools answers for the player, the terrain and the map.
  const { mesh: water, ripple, splash } = poolWater(surface, [78, waterY, 5]);
  mesh.add(water);
  const pools = mesh.userData.pools = {
    level: y0 + waterY, ripple, splash,
    floorAt(wx, wz) { // height of the pool floor, or null outside the water
      const [u, v] = toUV([wx, wz]), pool = poolAt(u, v);
      return pool ? y0 + waterY - depthIn(pool, u, v) : null;
    },
    edge(wx, wz) { // the nearest point of an edge: { x, z, d, nx, nz }, with the direction out of the water
      const [u, v] = toUV([wx, wz]);
      let best = null;
      for (const { ring } of POOLS) ring.forEach(([a, b], i) => {
        const [c, e] = ring[(i + 1) % ring.length], du = c - a, dv = e - b, L = du * du + dv * dv, t = Math.min(1, Math.max(0, ((u - a) * du + (v - b) * dv) / L));
        const p = a + du * t, q = b + dv * t, d = Math.hypot(u - p, v - q);
        if (!best || d < best.d) best = { p, q, d, nu: dv / Math.sqrt(L), nv: -du / Math.sqrt(L) };
      });
      const { p, q, d, nu, nv } = best, [x, z] = toWorld(p, q), s = poolAt(u, v) ? -1 : 1; // at a corner the way out is the way to it
      const [nx, nz] = d > 0.05 ? [(wx - x) / d * s, (wz - z) / d * s] : [nu * cosR + nv * sinR, nv * cosR - nu * sinR];
      return { x, z, d, nx, nz };
    },
    outlines: POOLS.map(({ ring }) => ring.map(([u, v]) => toWorld(u, v))),
  };
  mesh.userData.floorAt = (wx, wz) => {
    const [u, v] = toUV([wx, wz]);
    if (inDeck(u, v)) return pools.floorAt(wx, wz) ?? deckWorldY;
    const k = Math.floor((v - 42.3) / TREAD) + 1; // the steps at the open gate
    return u > GATE[0] && u < GATE[1] && k >= 1 && k <= 3 ? y0 + gateStep(k) : -Infinity;
  };
  return mesh;
}
