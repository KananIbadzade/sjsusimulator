// landmarks/music_building.js: SJSU Music Complex — Music Building / Concert Hall (MT, OSM w25774728)
// and attached Music Annex (OSM w25790802).
//
// Modeled from ground-level Street View photographs (7th St Paseo Concert Hall portico at aim (6.3, 5.3, -29.2)
// and North/Left side wing entrance at aim (16.2, 1.2, -72.5)) and SJSU's 1953 Stanton Willard mid-century
// Music Complex architecture:
//
// 1. default export `musicBuilding` (OSM w25774728, H = 11.2 m, 15-vertex footprint):
//    - Warm cream-white stucco massing (#e8e4d9), darker concrete plinth/trim (#cfc9bc), warm terracotta-red
//      brick accent panels (#a4523f / #8f4434), dark bronze/aluminum frames (#303a42), deep tinted glazing
//      (#364b5c, night glow 0.50 / 0.65 on entrance doors), recessed gravel roof (#adaaa2), dark coping (#565c62).
//    - Monumental Concert Hall (MT) West/SW Portico facing 7th St Paseo: 4 full-height fluted square cream
//      pilasters framing 3 tall deep-set vertical entrance bays (~10.8 m high), terracotta-red brick recessed
//      spandrels, tall glazed foyer curtain windows, 3 pairs of glass double doors, broad stepped concrete
//      entry stairs with cheek walls and dark handrails.
//    - North / Left Side Wing Entrance (along [15.7,-72.6]->[32.1,-82.2] & [25.1,-56.7]->[15.7,-72.6]):
//      tall recessed vertical stairwell/entry window slot with terracotta-red brick spandrels, crisp flat
//      projecting concrete entry canopy over white-framed double glass doors, concrete landing & steps, plus
//      secondary recessed side courtyard double glass doorway tucked in the NW notch.
//    - East/Central performance & practice wings: exact 15-vertex footprint (-0.6..H), recessed flat roof +
//      parapet coping, taller Concert Hall stagehouse / fly-tower volume (+3.2 m above main roof) with
//      horizontal acoustic louver screens, rhythmic mid-century vertical strip windows with concrete eyebrow
//      sunshades, and terracotta brick base accents.
//    - Budget: 1 draw call, <= 14,000 triangles, 0 NaNs.
//
// 2. named export `musicAnnex` (OSM w25790802, H = 8.9 m, 16-vertex footprint joined east at [52.4,-48.2]):
//    - Cohesive 1950s SJSU Music Complex mid-century architecture: exact 16-vertex footprint (-0.6..H),
//      warm cream-white stucco (#e5e1d6), warm terracotta-red brick lower base course & vertical end piers
//      (#a4523f), 2 stories of horizontal ribbon/punched practice-room windows (glow 0.45) shaded by crisp
//      0.45 m concrete eyebrow sunshades, recessed covered entrance alcoves with flat canopies & glass double
//      doors facing the north, south, and west Music/Art courtyards, inset flat gravel roof with dark coping,
//      and subtle rooftop acoustic mechanical penthouse screens.
//    - Budget: 1 draw call, <= 10,000 triangles, 0 NaNs.

const DEFAULT_MUSIC_RING = [
  [52.4, -48.2], [65.6, -26.1], [49.2, -16.5], [39.7, -32.4], [27.3, -25.1],
  [29.9, -20.8], [16.1, -12.6], [2.0, -35.0], [2.5, -35.2], [-3.6, -45.4],
  [10.3, -53.6], [12.8, -49.4], [25.1, -56.7], [15.7, -72.6], [32.1, -82.2],
];

const DEFAULT_ANNEX_RING = [
  [50.5, -51.5], [55.4, -54.4], [54.2, -56.4], [56.4, -57.8],
  [57.7, -55.7], [59.3, -56.7], [40.6, -88.0], [60.4, -99.7],
  [81.6, -64.2], [80.8, -63.7], [88.1, -51.4], [80.9, -47.2],
  [84.3, -41.5], [68.7, -32.3], [57.4, -51.2], [52.4, -48.2],
];

// Shared SJSU campus grid orientation aligned to Music Complex edges (+u = ENE, +v = SSE)
const GRID_T = -0.538254;
const GRID_ROT_Y = -GRID_T;

function normalizeRing(rawRing, fallback) {
  if (!rawRing || !rawRing.length) return fallback.map(p => [p[0], p[1]]);
  if (typeof rawRing[0] === 'number') {
    return Array.from({ length: rawRing.length / 2 }, (_, i) => [rawRing[i * 2], rawRing[i * 2 + 1]]);
  }
  return rawRing.map(p => [p[0], p[1]]);
}

function signedArea2D(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a * 0.5;
}

function edgeOut(a, b) {
  const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1;
  return [dv / L, -du / L];
}

// Miter-offset a CCW 2D polygon inward by d metres (negative d offsets outward).
function offsetPoly(pts, d) {
  const n = pts.length;
  return pts.map((p, i) => {
    const n1 = edgeOut(pts[(i - 1 + n) % n], p);
    const n2 = edgeOut(p, pts[(i + 1) % n]);
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1];
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml; mz /= ml;
    const k = d / Math.max(0.5, mx * n1[0] + mz * n1[1]);
    return [p[0] - mx * k, p[1] - mz * k];
  });
}

// Deterministic hash in [0, 1) for natural night-time studio/practice-room glow variation
function hash01(a, b = 0, c = 0) {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

// Shared local-frame geometry builder helper set for both Music Complex landmarks
function makeBuilder({ THREE, ox, oz, y0, heightAt, paint, mergeGeometries, material }) {
  const cosR = Math.cos(GRID_ROT_Y);
  const sinR = Math.sin(GRID_ROT_Y);

  const toUV = ([wx, wz]) => {
    const dx = wx - ox, dz = wz - oz;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };
  const toXZ = (u, v) => [ox + u * cosR + v * sinR, oz - u * sinR + v * cosR];

  const gy = (u, v) => {
    if (!heightAt) return 0;
    const [wx, wz] = toXZ(u, v);
    const h = heightAt(wx, wz);
    return Number.isFinite(h) ? h - y0 : 0;
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const ng = geo.index ? geo.toNonIndexed() : geo;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    parts.push(paint(ng, col, glow));
  };

  // Axis-aligned box in local (u, y, v)
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(yA, yB), b1 = Math.max(yA, yB);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 0.004 || b1 - b0 < 0.004 || c1 - c0 < 0.004) return;
    push(
      new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2),
      col,
      glow
    );
  };

  // Box aligned strictly to polygon edge a->b:
  //   s0..s1 along edge tangent (from a toward b), yA..yB vertical, d0..d1 along outward normal (d > 0 proud).
  const edgeBox = (a, b, s0, s1, yA, yB, d0, d1, col, glow = 0) => {
    const w = Math.abs(s1 - s0);
    const h = Math.abs(yB - yA);
    const dep = Math.abs(d1 - d0);
    if (w < 0.004 || h < 0.004 || dep < 0.004) return;
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1;
    const tu = du / L, tv = dv / L;
    const nu = tv, nv = -tu; // outward normal for CCW edge in (u, v)
    const sMid = (s0 + s1) * 0.5;
    const yMid = (yA + yB) * 0.5;
    const dMid = (d0 + d1) * 0.5;
    const uC = a[0] + tu * sMid + nu * dMid;
    const vC = a[1] + tv * sMid + nv * dMid;
    const g = new THREE.BoxGeometry(w, h, dep);
    g.rotateY(Math.atan2(-tv, tu));
    g.translate(uC, yMid, vC);
    push(g, col, glow);
  };

  // Point along edge a->b at tangent distance s and outward offset d
  const edgePt = (a, b, s, d = 0) => {
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1;
    const tu = du / L, tv = dv / L;
    return [a[0] + tu * s + tv * d, a[1] + tv * s - tu * d];
  };

  // Tube connecting two 3D points in local (u, y, v) (for handrails & canopy rods)
  const UP = new THREE.Vector3(0, 1, 0);
  const tube = (au, ay, av, bu, by, bv, r, segs, col, glow = 0) => {
    const dx = bu - au, dy = by - ay, dz = bv - av;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    const g = new THREE.CylinderGeometry(r, r, len, segs);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(dx, dy, dz).normalize()));
    g.translate((au + bu) * 0.5, (ay + by) * 0.5, (av + bv) * 0.5);
    push(g, col, glow);
  };

  // Extruded solid vertical prism from a CCW 2D (u, v) polygon
  const prismUV = (pts, yA, yB, col, glow = 0) => {
    const h = yB - yA;
    if (h < 0.004) return;
    const shape = new THREE.Shape();
    pts.forEach(([u, v], i) => { if (i === 0) shape.moveTo(u, -v); else shape.lineTo(u, -v); });
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yA, 0);
    push(g, col, glow);
  };

  // Clean mitered hollow ring band (zero overlapping corners, outward-facing winding)
  // Between CCW outerPts and innerPts from yA to yB.
  const ringBand = (outerPts, innerPts, yA, yB, col, { top = true, bottom = false, inner = true, outer = true } = {}) => {
    const n = outerPts.length;
    const pos = [];
    const tri = (p0, p1, p2) => {
      pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const oa = outerPts[i], ob = outerPts[j];
      const ia = innerPts[i], ib = innerPts[j];
      const oA0 = [oa[0], yA, oa[1]], oB0 = [ob[0], yA, ob[1]];
      const oA1 = [oa[0], yB, oa[1]], oB1 = [ob[0], yB, ob[1]];
      const iA0 = [ia[0], yA, ia[1]], iB0 = [ib[0], yA, ib[1]];
      const iA1 = [ia[0], yB, ia[1]], iB1 = [ib[0], yB, ib[1]];
      if (outer) {
        tri(oA0, oA1, oB1);
        tri(oA0, oB1, oB0);
      }
      if (inner) {
        tri(iA0, iB0, iB1);
        tri(iA0, iB1, iA1);
      }
      if (top) {
        tri(oA1, iA1, iB1);
        tri(oA1, iB1, oB1);
      }
      if (bottom) {
        tri(oA0, oB0, iB0);
        tri(oA0, iB0, iA0);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, 0);
  };

  // Build crisp recessed flat roof, mitered parapet wall, dark coping, and concrete plinth base
  const buildShell = (ringUV, H, colors, plinthH = 0.72, parapetInset = 0.34, parapetH = 0.56) => {
    const yRoof = H - parapetH;
    const innerRoof = offsetPoly(ringUV, parapetInset);
    const outerCoping = offsetPoly(ringUV, -0.05);
    const innerCoping = offsetPoly(ringUV, parapetInset + 0.04);
    const outerPlinth = offsetPoly(ringUV, -0.045);

    // 1. Main stucco massing up to roof membrane datum
    prismUV(ringUV, -0.60, yRoof, colors.stucco);
    // 2. Inset architectural gravel roof membrane
    prismUV(innerRoof, yRoof - 0.02, yRoof + 0.03, colors.roof);
    // 3. Mitered stucco parapet wall (outer flush with facade, inner facing roof)
    ringBand(ringUV, innerRoof, yRoof, H, colors.stucco, { top: false, inner: true, outer: true });
    // 4. Crisp dark parapet coping overhanging slightly on both faces
    ringBand(outerCoping, innerCoping, H, H + 0.14, colors.coping, { top: true, bottom: true, inner: true, outer: true });
    // 5. Continuous architectural concrete base plinth sunk below grade
    ringBand(outerPlinth, ringUV, -0.60, plinthH, colors.plinth, { top: true, inner: false, outer: true });
  };

  // Reusable mid-century horizontal/vertical window bay along an edge with eyebrow sunshade & mullions
  const addWindowBand = (a, b, s0, s1, yBot, yTop, opts) => {
    const {
      bayW = 2.4,
      winW = 1.65,
      frameCol,
      glassCol,
      shadeCol,
      glowBase = 0.45,
      eyebrow = true,
      eyebrowD = 0.44,
      eyebrowT = 0.13,
      seed = 1,
      ribbon = false,
      sillCol = null,
      spandrelCol = null,
      spandrelBot = null,
      mullionSub = 2,
    } = opts;
    const span = s1 - s0;
    if (span < 1.2) return;

    if (ribbon) {
      // Continuous horizontal ribbon window band framed in dark bronze/aluminum with regular mullions
      const count = Math.max(2, Math.round(span / bayW));
      const step = span / count;
      // Outer top & bottom continuous frame rails
      edgeBox(a, b, s0, s1, yTop - 0.09, yTop + 0.02, 0.01, 0.13, frameCol);
      edgeBox(a, b, s0, s1, yBot - 0.02, yBot + 0.09, 0.01, 0.13, frameCol);
      if (sillCol) {
        edgeBox(a, b, s0 - 0.06, s1 + 0.06, yBot - 0.11, yBot - 0.01, 0.01, 0.22, sillCol);
      }
      // Vertical end jambs & bay mullions + glowing glass panes
      for (let i = 0; i <= count; i++) {
        const ms = s0 + i * step;
        edgeBox(a, b, ms - 0.055, ms + 0.055, yBot - 0.02, yTop + 0.02, 0.01, 0.14, frameCol);
        if (i < count) {
          const gVal = hash01(seed + i * 1.7, yBot, span) > 0.36 ? glowBase : glowBase * 0.22;
          edgeBox(a, b, ms + 0.055, ms + step - 0.055, yBot + 0.08, yTop - 0.08, 0.01, 0.075, glassCol, gVal);
          // Slim center mullion & transom bar
          if (mullionSub >= 2 && step > 1.5) {
            const midS = ms + step * 0.5;
            edgeBox(a, b, midS - 0.025, midS + 0.025, yBot + 0.08, yTop - 0.08, 0.04, 0.11, frameCol);
          }
        }
      }
      if (eyebrow) {
        edgeBox(a, b, s0 - 0.18, s1 + 0.18, yTop + 0.02, yTop + 0.02 + eyebrowT, 0.01, eyebrowD, shadeCol);
      }
      return;
    }

    // Rhythmic mid-century punched / vertical strip windows centered along [s0, s1]
    const count = Math.max(1, Math.floor(span / bayW));
    const used = count * bayW;
    const start = s0 + (span - used) * 0.5;
    const eb0 = start + (bayW - winW) * 0.5 - 0.16;
    const eb1 = start + used - (bayW - winW) * 0.5 + 0.16;

    if (sillCol) {
      edgeBox(a, b, eb0 + 0.08, eb1 - 0.08, yBot - 0.10, yBot, 0.01, 0.21, sillCol);
    }
    for (let i = 0; i < count; i++) {
      const cx = start + (i + 0.5) * bayW;
      const w0 = cx - winW * 0.5;
      const w1 = cx + winW * 0.5;
      const gVal = hash01(seed + i * 2.3, yBot, cx) > 0.34 ? glowBase : glowBase * 0.2;

      // Single crisp dark frame backing + recessed-look glass inset 8 cm inside frame perimeter
      edgeBox(a, b, w0, w1, yBot, yTop, 0.01, 0.085, frameCol);
      edgeBox(a, b, w0 + 0.08, w1 - 0.08, yBot + 0.08, yTop - 0.08, 0.085, 0.112, glassCol, gVal);

      // Horizontal mid-transom bar (characteristic 1950s steel/aluminum sash)
      const yMid = yBot + (yTop - yBot) * 0.58;
      edgeBox(a, b, w0 + 0.06, w1 - 0.06, yMid - 0.032, yMid + 0.032, 0.112, 0.148, frameCol);
      if (winW > 1.35) {
        edgeBox(a, b, cx - 0.028, cx + 0.028, yBot + 0.06, yTop - 0.06, 0.112, 0.144, frameCol);
      }
      if (spandrelCol && spandrelBot !== null && spandrelBot < yBot - 0.12) {
        edgeBox(a, b, w0 + 0.02, w1 - 0.02, spandrelBot, yBot - 0.10, 0.01, 0.07, spandrelCol);
      }
    }
    if (eyebrow) {
      edgeBox(a, b, eb0, eb1, yTop + 0.01, yTop + 0.01 + eyebrowT, 0.01, eyebrowD, shadeCol);
    }
  };

  // Reusable flat-canopy glass double-door entrance alcove with landing, steps & handrails
  const addCanopyEntrance = (a, b, sCenter, opts) => {
    const {
      alcoveW = 3.6,
      doorW = 2.15,
      doorH = 2.55,
      canopyY = 3.05,
      canopyD = 1.95,
      canopyT = 0.26,
      landingY = 0.34,
      landingD = 1.65,
      steps = 2,
      frameCol,
      glassCol,
      canopyCol,
      trimCol,
      brickCol,
      concreteCol,
      concreteDark,
      lightCol = '#ffe4a8',
      doorGlow = 0.65,
      sideCheeks = true,
      handrails = true,
    } = opts;

    const s0 = sCenter - alcoveW * 0.5;
    const s1 = sCenter + alcoveW * 0.5;
    const d0 = sCenter - doorW * 0.5;
    const d1 = sCenter + doorW * 0.5;

    // Ground grade right in front of the entrance
    const [gu, gv] = edgePt(a, b, sCenter, landingD + steps * 0.36 + 0.3);
    const gLocal = Math.min(0.05, gy(gu, gv));

    // Recessed shadow surround & flanking terracotta brick entry piers
    edgeBox(a, b, s0, s1, landingY, canopyY, 0.01, 0.07, '#283038');
    if (sideCheeks && brickCol) {
      edgeBox(a, b, s0, d0 - 0.04, landingY, canopyY, 0.01, 0.28, brickCol);
      edgeBox(a, b, d1 + 0.04, s1, landingY, canopyY, 0.01, 0.28, brickCol);
    }

    // Glazed double entrance doors + sidelights + crisp frame
    const yDoorTop = landingY + doorH;
    // Left & right door leaves
    edgeBox(a, b, d0 + 0.08, sCenter - 0.045, landingY + 0.14, yDoorTop - 0.08, 0.04, 0.11, glassCol, doorGlow);
    edgeBox(a, b, sCenter + 0.045, d1 - 0.08, landingY + 0.14, yDoorTop - 0.08, 0.04, 0.11, glassCol, doorGlow);
    // Transom glass above doors
    if (canopyY - yDoorTop > 0.22) {
      edgeBox(a, b, d0 + 0.08, d1 - 0.08, yDoorTop + 0.06, canopyY - 0.08, 0.04, 0.11, glassCol, doorGlow * 0.78);
    }
    // Outer frame, center meeting stiles, kickplates & horizontal push-bars
    edgeBox(a, b, d0, d0 + 0.08, landingY, canopyY, 0.04, 0.16, frameCol);
    edgeBox(a, b, d1 - 0.08, d1, landingY, canopyY, 0.04, 0.16, frameCol);
    edgeBox(a, b, sCenter - 0.045, sCenter + 0.045, landingY, yDoorTop, 0.04, 0.16, frameCol);
    edgeBox(a, b, d0, d1, yDoorTop - 0.08, yDoorTop + 0.06, 0.04, 0.16, frameCol);
    edgeBox(a, b, d0, d1, canopyY - 0.08, canopyY, 0.04, 0.16, frameCol);
    edgeBox(a, b, d0, d1, landingY, landingY + 0.15, 0.04, 0.16, frameCol);
    // Door horizontal push bars
    edgeBox(a, b, d0 + 0.16, sCenter - 0.12, landingY + 1.02, landingY + 1.08, 0.10, 0.18, frameCol);
    edgeBox(a, b, sCenter + 0.12, d1 - 0.16, landingY + 1.02, landingY + 1.08, 0.10, 0.18, frameCol);

    // Crisp flat projecting concrete entry canopy + fascia trim + warm soffit downlight
    const canW0 = s0 - 0.35, canW1 = s1 + 0.35;
    edgeBox(a, b, canW0, canW1, canopyY, canopyY + canopyT, 0.01, canopyD, canopyCol);
    edgeBox(a, b, canW0 - 0.03, canW1 + 0.03, canopyY + canopyT - 0.07, canopyY + canopyT + 0.03, 0.01, canopyD + 0.04, trimCol);
    // Warm recessed soffit light bar
    edgeBox(a, b, d0 + 0.25, d1 - 0.25, canopyY - 0.03, canopyY + 0.01, 0.55, 0.85, lightCol, 0.82);

    // Concrete landing & steps sunk safely below local grade
    const landW0 = s0 - 0.25, landW1 = s1 + 0.25;
    const baseFoot = Math.min(-0.45, gLocal - 0.25);
    edgeBox(a, b, landW0, landW1, baseFoot, landingY, 0.01, landingD, concreteCol);
    const tread = 0.36;
    const riser = Math.max(0.11, (landingY - gLocal) / Math.max(1, steps));
    for (let k = 1; k <= steps; k++) {
      const sy = Math.max(gLocal + 0.03, landingY - k * riser);
      edgeBox(a, b, landW0, landW1, baseFoot, sy, landingD + (k - 1) * tread, landingD + k * tread, concreteCol);
    }
    // Low concrete side curbs
    edgeBox(a, b, landW0 - 0.16, landW0, baseFoot, landingY + 0.10, 0.01, landingD + steps * tread, concreteDark);
    edgeBox(a, b, landW1, landW1 + 0.16, baseFoot, landingY + 0.10, 0.01, landingD + steps * tread, concreteDark);

    // Crisp dark tubular steel handrails
    if (handrails) {
      const dEnd = landingD + steps * tread - 0.08;
      const yEnd = Math.max(gLocal + 0.04, landingY - steps * riser);
      for (const sRail of [landW0 + 0.12, landW1 - 0.12]) {
        const [uTop, vTop] = edgePt(a, b, sRail, landingD - 0.12);
        const [uBot, vBot] = edgePt(a, b, sRail, dEnd);
        tube(uTop, landingY, vTop, uTop, landingY + 0.90, vTop, 0.025, 6, trimCol);
        tube(uBot, yEnd, vBot, uBot, yEnd + 0.90, vBot, 0.025, 6, trimCol);
        tube(uTop, landingY + 0.90, vTop, uBot, yEnd + 0.90, vBot, 0.028, 6, trimCol);
      }
    }
  };

  // Merge all collected non-indexed geometries into ONE single mesh (1 draw call)
  const finalize = (collideRing) => {
    const clean = parts.map(g => {
      const ni = g.index ? g.toNonIndexed() : g;
      if (ni.attributes.uv) ni.deleteAttribute('uv');
      if (ni.attributes.normal) ni.deleteAttribute('normal');
      return ni;
    });
    const geo = mergeGeometries(clean, false);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(ox, y0, oz);
    mesh.rotation.y = GRID_ROT_Y;
    if (collideRing) {
      mesh.userData.collide = [collideRing.map(([x, z]) => [x, z])];
    }
    return mesh;
  };

  return { toUV, toXZ, gy, push, box, edgeBox, edgePt, tube, prismUV, ringBand, buildShell, addWindowBand, addCanopyEntrance, finalize };
}

// ============================================================================
// 1. MUSIC BUILDING / CONCERT HALL (MT, OSM w25774728, H = 11.2 m)
// ============================================================================
export default function musicBuilding({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const outerW = normalizeRing(building?.rings?.[0], DEFAULT_MUSIC_RING);
  const ox = 30.0;
  const oz = -45.0;
  const y0 = building?.base ?? (heightAt ? heightAt(ox, oz) : 0);
  const H = building?.h || 11.2;

  const B = makeBuilder({ THREE, ox, oz, y0, heightAt, paint, mergeGeometries, material });
  let ringUV = outerW.map(B.toUV);
  if (signedArea2D(ringUV) < 0) ringUV = [...ringUV].reverse();

  // Calibrated SJSU 1953 Stanton Willard Concert Hall daylight palette
  const C = {
    stucco: '#e8e4d9',       // smooth warm cream-white stucco
    stuccoShade: '#dad5c8',  // shaded recessed fascia / pilaster flute reveals
    plinth: '#cfc9bc',       // darker architectural concrete plinth & trim
    eyebrow: '#dcd6c9',      // projecting concrete eyebrow sunshades & sills
    brick: '#a4523f',        // warm terracotta-red brick accent panels
    brickDark: '#8f4434',    // deeper terracotta brick spandrels & shadow courses
    frame: '#303a42',        // dark bronze/aluminum glass entry & window frames
    whiteFrame: '#f2eee5',   // crisp white-framed double doors on North side wing
    glass: '#364b5c',        // deep tinted architectural glazing (glow 0.50 / 0.65)
    roof: '#adaaa2',         // flat architectural gravel roof membrane
    coping: '#565c62',       // crisp dark parapet coping
    louverFrame: '#6a7076',  // stagehouse acoustic louver surround
    louverSlat: '#3e444a',   // dark horizontal acoustic louver blades
    concrete: '#d6d1c6',     // broad Concert Hall entry stairs & landings
    concreteDark: '#bdb7aa', // stair cheek walls & step risers
    downlight: '#ffe4a8',    // warm entrance portico soffit downlights
    hvac: '#9ea5ab',         // tucked rooftop mechanical equipment
  };

  // --------------------------------------------------------------------------
  // A. EXACT 15-VERTEX SHELL, RECESSED FLAT ROOF, DARK COPING & CONCRETE PLINTH
  // --------------------------------------------------------------------------
  B.buildShell(ringUV, H, C, 0.72, 0.34, 0.56);

  const edge = i => [ringUV[i], ringUV[(i + 1) % ringUV.length]];
  const edgeLen = i => {
    const [a, b] = edge(i);
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };

  // --------------------------------------------------------------------------
  // B. MONUMENTAL CONCERT HALL (MT) WEST/SW PORTICO FACING 7TH ST PASEO
  //    Edge e06: [16.1,-12.6] -> [2.0,-35.0] (L = 26.47 m), centered at aim1 (6.3, 5.3, -29.2)
  //    aim1 sits at s = 19.27 m along e06; portico spans s = 12.2..26.0 m (13.8 m wide).
  // --------------------------------------------------------------------------
  {
    const [a, b] = edge(6);
    const sP0 = 12.20, sP1 = 26.00;
    const portW = sP1 - sP0; // 13.80 m
    const pilW = 1.12;       // 4 monumental square fluted pilasters
    const pilD = 1.16;       // deep sculptural projection
    const bayClear = (portW - 4 * pilW) / 3; // ~3.10 m clear entrance bay width
    const yLand = 0.56;
    const yPilTop = 10.48;   // rising ~10.8 m including plinth & entablature

    // Recessed portico backing panel & warm terracotta-red brick spandrel wall
    B.edgeBox(a, b, sP0 + 0.05, sP1 - 0.05, yLand, yPilTop, 0.01, 0.08, C.brickDark);

    // 4 Monumental full-height square fluted cream pilasters (rising from concrete bases to entablature)
    for (let i = 0; i < 4; i++) {
      const p0 = sP0 + i * (pilW + bayClear);
      const p1 = p0 + pilW;
      // Stepped concrete pedestal base
      B.edgeBox(a, b, p0 - 0.06, p1 + 0.06, yLand - 0.04, yLand + 0.44, 0.01, pilD + 0.08, C.plinth);
      // Main cream pilaster shaft
      B.edgeBox(a, b, p0, p1, yLand + 0.44, yPilTop - 0.26, 0.01, pilD, C.stucco);
      // Crisp vertical fluting ribs (4 projecting cream arris ribs on front face creating 3 shadow flutes)
      for (let f = 0; f < 4; f++) {
        const fs = p0 + 0.09 + f * ((pilW - 0.18) / 3);
        B.edgeBox(a, b, fs - 0.045, fs + 0.045, yLand + 0.52, yPilTop - 0.34, pilD, pilD + 0.055, C.stucco);
      }
      // Subtle side flute ribs on inner/outer cheeks
      for (const dRib of [0.36, 0.78]) {
        B.edgeBox(a, b, p0 - 0.03, p0, yLand + 0.52, yPilTop - 0.34, dRib - 0.045, dRib + 0.045, C.stuccoShade);
        B.edgeBox(a, b, p1, p1 + 0.03, yLand + 0.52, yPilTop - 0.34, dRib - 0.045, dRib + 0.045, C.stuccoShade);
      }
      // Clean square capital necking
      B.edgeBox(a, b, p0 - 0.06, p1 + 0.06, yPilTop - 0.26, yPilTop, 0.01, pilD + 0.08, C.plinth);
    }

    // Bold horizontal portico entablature / fascia header tying all 4 pilasters together (~10.5..11.28 m)
    B.edgeBox(a, b, sP0 - 0.14, sP1 + 0.14, yPilTop, H + 0.06, 0.01, pilD + 0.22, C.stucco);
    B.edgeBox(a, b, sP0 - 0.10, sP1 + 0.10, yPilTop - 0.06, yPilTop + 0.02, 0.08, pilD + 0.14, C.stuccoShade);
    B.edgeBox(a, b, sP0 - 0.18, sP1 + 0.18, H + 0.06, H + 0.19, 0.01, pilD + 0.27, C.coping);

    // 3 Tall deep-set vertical entrance bays between the 4 monumental pilasters
    for (let i = 0; i < 3; i++) {
      const b0 = sP0 + pilW + i * (pilW + bayClear);
      const b1 = b0 + bayClear;
      const bMid = (b0 + b1) * 0.5;
      const door0 = bMid - 1.08, door1 = bMid + 1.08;
      const yDoorTop = yLand + 2.48; // 3.04 m

      // Ground-level double glass entrance doors + glazed sidelights (night glow 0.65)
      B.edgeBox(a, b, b0 + 0.08, door0 - 0.04, yLand + 0.14, yDoorTop - 0.06, 0.08, 0.15, C.glass, 0.55);
      B.edgeBox(a, b, door1 + 0.04, b1 - 0.08, yLand + 0.14, yDoorTop - 0.06, 0.08, 0.15, C.glass, 0.55);
      B.edgeBox(a, b, door0 + 0.06, bMid - 0.04, yLand + 0.16, yDoorTop - 0.08, 0.10, 0.17, C.glass, 0.65);
      B.edgeBox(a, b, bMid + 0.04, door1 - 0.06, yLand + 0.16, yDoorTop - 0.08, 0.10, 0.17, C.glass, 0.65);

      // Dark bronze/aluminum entry frames, center stiles, kickplates & push-bars
      B.edgeBox(a, b, b0, b0 + 0.08, yLand, yPilTop, 0.08, 0.22, C.frame);
      B.edgeBox(a, b, b1 - 0.08, b1, yLand, yPilTop, 0.08, 0.22, C.frame);
      B.edgeBox(a, b, door0 - 0.04, door0 + 0.06, yLand, yDoorTop, 0.10, 0.22, C.frame);
      B.edgeBox(a, b, door1 - 0.06, door1 + 0.04, yLand, yDoorTop, 0.10, 0.22, C.frame);
      B.edgeBox(a, b, bMid - 0.04, bMid + 0.04, yLand, yDoorTop, 0.10, 0.22, C.frame);
      B.edgeBox(a, b, b0, b1, yLand, yLand + 0.16, 0.10, 0.22, C.frame);
      B.edgeBox(a, b, b0, b1, yDoorTop - 0.08, yDoorTop + 0.08, 0.08, 0.26, C.frame);
      // Push-bars on double doors
      B.edgeBox(a, b, door0 + 0.14, bMid - 0.10, yLand + 1.02, yLand + 1.08, 0.16, 0.24, C.plinth);
      B.edgeBox(a, b, bMid + 0.10, door1 - 0.14, yLand + 1.02, yLand + 1.08, 0.16, 0.24, C.plinth);

      // Crisp dark bronze entry canopy lintel + recessed warm portico downlight
      B.edgeBox(a, b, b0, b1, yDoorTop + 0.06, yDoorTop + 0.28, 0.08, 0.72, C.frame);
      B.edgeBox(a, b, bMid - 0.75, bMid + 0.75, yDoorTop + 0.02, yDoorTop + 0.07, 0.32, 0.56, C.downlight, 0.85);

      // Warm terracotta-red brick recessed spandrel wall panel above doors (y = 3.32..4.35 m)
      B.edgeBox(a, b, b0 + 0.08, b1 - 0.08, yDoorTop + 0.28, 4.32, 0.08, 0.24, C.brick);
      B.edgeBox(a, b, b0 + 0.08, b1 - 0.08, 3.74, 3.84, 0.22, 0.27, C.brickDark);
      B.edgeBox(a, b, b0 + 0.06, b1 - 0.06, 4.32, 4.44, 0.08, 0.30, C.plinth);

      // Tall glazed upper foyer windows (y = 4.44..9.48 m, glow = 0.50 at night)
      B.edgeBox(a, b, b0 + 0.08, b1 - 0.08, 4.44, 9.48, 0.08, 0.16, C.glass, 0.50);
      // 3-wide x 3-high dark bronze curtain-wall mullions & transoms
      for (const fFrac of [1 / 3, 2 / 3]) {
        const ms = b0 + bayClear * fFrac;
        B.edgeBox(a, b, ms - 0.04, ms + 0.04, 4.44, 9.48, 0.10, 0.24, C.frame);
      }
      for (const ty of [6.10, 7.78, 9.44]) {
        B.edgeBox(a, b, b0 + 0.06, b1 - 0.06, ty - 0.045, ty + 0.045, 0.10, 0.24, C.frame);
      }

      // Upper terracotta-red brick frieze spandrel below entablature (y = 9.48..10.48 m)
      B.edgeBox(a, b, b0 + 0.08, b1 - 0.08, 9.48, yPilTop, 0.08, 0.24, C.brick);
      B.edgeBox(a, b, b0 + 0.08, b1 - 0.08, 9.94, 10.04, 0.22, 0.27, C.brickDark);
    }

    // Broad stepped concrete entry stairs descending outward from portico to 7th St Paseo
    const st0 = sP0 - 0.30, st1 = sP1 + 0.30;
    const [gu, gv] = B.edgePt(a, b, (sP0 + sP1) * 0.5, 3.6);
    const gGrade = Math.min(0.05, B.gy(gu, gv));
    const footY = Math.min(-0.50, gGrade - 0.28);
    const landD = 1.90;
    const nSteps = 4;
    const tread = 0.38;
    const riser = Math.max(0.12, (yLand - gGrade) / nSteps);

    B.edgeBox(a, b, st0, st1, footY, yLand, 0.01, landD, C.concrete);
    for (let k = 1; k <= nSteps; k++) {
      const sy = Math.max(gGrade + 0.03, yLand - k * riser);
      B.edgeBox(a, b, st0, st1, footY, sy, landD + (k - 1) * tread, landD + k * tread, C.concrete);
    }
    // Low architectural concrete cheek walls flanking the broad steps
    const stairEnd = landD + nSteps * tread;
    B.edgeBox(a, b, st0 - 0.28, st0, footY, yLand + 0.22, 0.01, stairEnd, C.concreteDark);
    B.edgeBox(a, b, st1, st1 + 0.28, footY, yLand + 0.22, 0.01, stairEnd, C.concreteDark);

    // 4 Dark bronze tubular handrails (outer cheeks + 2 interior dividers aligned to inner pilasters)
    const yBotStep = Math.max(gGrade + 0.04, yLand - nSteps * riser);
    const railPos = [st0 + 0.14, sP0 + pilW * 1.5 + bayClear, sP0 + pilW * 2.5 + bayClear * 2, st1 - 0.14];
    for (const rs of railPos) {
      const [uT, vT] = B.edgePt(a, b, rs, landD - 0.14);
      const [uM, vM] = B.edgePt(a, b, rs, landD + (nSteps * 0.5) * tread);
      const [uB, vB] = B.edgePt(a, b, rs, stairEnd - 0.08);
      const yM = (yLand + yBotStep) * 0.5;
      B.tube(uT, yLand, vT, uT, yLand + 0.92, vT, 0.028, 6, C.frame);
      B.tube(uM, yM, vM, uM, yM + 0.92, vM, 0.024, 6, C.frame);
      B.tube(uB, yBotStep, vB, uB, yBotStep + 0.92, vB, 0.028, 6, C.frame);
      B.tube(uT, yLand + 0.92, vT, uB, yBotStep + 0.92, vB, 0.032, 6, C.frame);
    }

    // South half of West Concert Hall facade (e06, s = 0.7..11.6 m): brick base accent + vertical strip windows
    B.edgeBox(a, b, 0.40, 11.70, 0.72, 2.05, 0.01, 0.08, C.brick);
    B.edgeBox(a, b, 0.40, 11.70, 2.05, 2.18, 0.01, 0.14, C.plinth);
    B.addWindowBand(a, b, 1.4, 10.8, 3.4, 9.2, {
      bayW: 2.9, winW: 1.25, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.46, seed: 11,
    });
    // Vertical cream architectural relief pilasters framing south West wall
    for (const ps of [0.55, 11.55]) {
      B.edgeBox(a, b, ps - 0.24, ps + 0.24, 0.72, H, 0.01, 0.20, C.stucco);
    }
  }

  // North half of West Concert Hall facade (e08: [2.5,-35.2] -> [-3.6,-45.4], L = 11.88 m)
  {
    const [a, b] = edge(8);
    const L = edgeLen(8);
    B.edgeBox(a, b, 0.40, L - 0.40, 0.72, 2.05, 0.01, 0.08, C.brick);
    B.edgeBox(a, b, 0.40, L - 0.40, 2.05, 2.18, 0.01, 0.14, C.plinth);
    B.addWindowBand(a, b, 1.3, L - 1.3, 3.4, 9.2, {
      bayW: 2.9, winW: 1.25, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.46, seed: 17,
    });
    for (const ps of [0.55, L - 0.55]) {
      B.edgeBox(a, b, ps - 0.24, ps + 0.24, 0.72, H, 0.01, 0.20, C.stucco);
    }
  }

  // --------------------------------------------------------------------------
  // C. NORTH / LEFT SIDE WING ENTRANCE (aim: (16.2, 1.2, -72.5))
  //    Edge e13: [15.7,-72.6] -> [32.1,-82.2] (L = 19.00 m, facing NNW)
  //    Edge e12: [25.1,-56.7] -> [15.7,-72.6] (L = 18.47 m, facing WSW into NW courtyard notch)
  // --------------------------------------------------------------------------
  {
    const [a, b] = edge(13);
    const L = edgeLen(13);
    // Tall recessed vertical stairwell / entry window slot near west corner (s = 2.1..5.7 m, right at aim2!)
    const sl0 = 2.10, sl1 = 5.70, slMid = (sl0 + sl1) * 0.5;

    // Warm terracotta-red brick frame surround & vertical spandrel panels in the tall entry slot (y = 3.25..10.35 m)
    B.edgeBox(a, b, sl0 - 0.14, sl1 + 0.14, 3.25, 10.40, 0.01, 0.07, C.frame);
    B.edgeBox(a, b, sl0, sl1, 3.25, 4.42, 0.04, 0.18, C.brick);
    B.edgeBox(a, b, sl0, sl1, 7.05, 8.12, 0.04, 0.18, C.brick);
    B.edgeBox(a, b, sl0, sl1, 9.75, 10.38, 0.04, 0.18, C.brickDark);
    // Glazed stairwell window tiers between terracotta brick spandrels
    B.edgeBox(a, b, sl0 + 0.08, sl1 - 0.08, 4.42, 7.05, 0.04, 0.11, C.glass, 0.55);
    B.edgeBox(a, b, sl0 + 0.08, sl1 - 0.08, 8.12, 9.75, 0.04, 0.11, C.glass, 0.52);
    // Crisp white/aluminum stairwell mullions & concrete sills
    for (const ms of [sl0 + 0.06, sl0 + 1.22, sl1 - 1.22, sl1 - 0.06]) {
      B.edgeBox(a, b, ms - 0.04, ms + 0.04, 3.25, 10.38, 0.08, 0.19, C.whiteFrame);
    }
    for (const sy of [4.42, 7.05, 8.12, 9.75, 10.38]) {
      B.edgeBox(a, b, sl0 - 0.12, sl1 + 0.12, sy - 0.05, sy + 0.05, 0.04, 0.24, C.plinth);
    }

    // Crisp flat projecting concrete entry canopy over white-framed double glass doors + landing & steps
    B.addCanopyEntrance(a, b, slMid, {
      alcoveW: 3.60, doorW: 2.25, doorH: 2.52, canopyY: 3.04, canopyD: 2.15, canopyT: 0.28,
      landingY: 0.36, landingD: 1.75, steps: 2,
      frameCol: C.whiteFrame, glassCol: C.glass, canopyCol: C.stucco, trimCol: C.coping,
      brickCol: C.brick, concreteCol: C.concrete, concreteDark: C.concreteDark, doorGlow: 0.65,
    });

    // East portion of North wing (s = 6.8..18.0 m): terracotta brick base + 2-story vertical strip windows
    B.edgeBox(a, b, 6.60, L - 0.55, 0.72, 1.45, 0.01, 0.075, C.brick);
    B.addWindowBand(a, b, 7.0, L - 1.0, 1.55, 3.70, {
      bayW: 2.6, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.44, seed: 23,
    });
    B.addWindowBand(a, b, 7.0, L - 1.0, 5.20, 8.15, {
      bayW: 2.6, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, spandrelCol: C.brick, spandrelBot: 4.35, glowBase: 0.50, eyebrowD: 0.44, seed: 29,
    });
  }

  // West face of North wing (e12: [25.1,-56.7] -> [15.7,-72.6], L = 18.47 m)
  {
    const [a, b] = edge(12);
    const L = edgeLen(12);
    // Secondary recessed side courtyard double glass doorway tucked in the NW notch (s = 3.2 m)
    B.addCanopyEntrance(a, b, 3.25, {
      alcoveW: 3.20, doorW: 2.05, doorH: 2.48, canopyY: 2.98, canopyD: 1.65, canopyT: 0.24,
      landingY: 0.30, landingD: 1.45, steps: 2,
      frameCol: C.whiteFrame, glassCol: C.glass, canopyCol: C.stucco, trimCol: C.coping,
      brickCol: C.brick, concreteCol: C.concrete, concreteDark: C.concreteDark, doorGlow: 0.60,
    });
    // Practice-room 2-story vertical strip windows leading toward the North corner (s = 6.0..17.3 m)
    B.edgeBox(a, b, 5.60, L - 0.50, 0.72, 1.45, 0.01, 0.075, C.brick);
    B.addWindowBand(a, b, 6.0, L - 1.1, 1.55, 3.70, {
      bayW: 2.7, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.42, seed: 31,
    });
    B.addWindowBand(a, b, 6.0, L - 1.1, 5.20, 8.15, {
      bayW: 2.7, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, spandrelCol: C.brick, spandrelBot: 4.35, glowBase: 0.50, eyebrowD: 0.42, seed: 37,
    });
  }

  // --------------------------------------------------------------------------
  // D. REMAINING CONCERT HALL SIDE WALLS & EAST/SOUTH PERFORMANCE/PRACTICE WINGS
  // --------------------------------------------------------------------------
  // North & South sides of Concert Hall (e09, e05; L ~ 16.1 m)
  for (const [idx, seed] of [[9, 41], [5, 43]]) {
    const [a, b] = edge(idx);
    const L = edgeLen(idx);
    B.edgeBox(a, b, 0.55, L - 0.55, 0.72, 1.90, 0.01, 0.08, C.brick);
    B.edgeBox(a, b, 0.55, L - 0.55, 1.90, 2.02, 0.01, 0.13, C.plinth);
    // Rhythmic vertical pilasters + upper Concert Hall clerestory strip windows
    for (let k = 0; k < 5; k++) {
      const ps = 1.4 + k * ((L - 2.8) / 4);
      B.edgeBox(a, b, ps - 0.20, ps + 0.20, 2.02, H, 0.01, 0.16, C.stucco);
    }
    B.addWindowBand(a, b, 1.8, L - 1.8, 6.10, 9.25, {
      bayW: 3.1, winW: 1.45, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.46, eyebrowD: 0.45, seed,
    });
  }

  // NW & SW courtyard notch inner walls (e11, e03; L ~ 14.3 m)
  for (const [idx, seed] of [[11, 53], [3, 59]]) {
    const [a, b] = edge(idx);
    const L = edgeLen(idx);
    B.edgeBox(a, b, 0.45, L - 0.45, 0.72, 1.45, 0.01, 0.075, C.brick);
    B.addWindowBand(a, b, 1.2, L - 1.2, 1.55, 3.70, {
      bayW: 2.8, winW: 1.55, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.42, seed,
    });
    B.addWindowBand(a, b, 1.2, L - 1.2, 5.20, 8.15, {
      bayW: 2.8, winW: 1.55, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, spandrelCol: C.brick, spandrelBot: 4.35, glowBase: 0.50, eyebrowD: 0.42, seed: seed + 2,
    });
  }

  // West face of South wing (e02, L = 18.52 m)
  {
    const [a, b] = edge(2);
    const L = edgeLen(2);
    B.edgeBox(a, b, 0.50, L - 0.50, 0.72, 1.45, 0.01, 0.075, C.brick);
    B.addWindowBand(a, b, 1.3, L - 1.3, 1.55, 3.70, {
      bayW: 2.7, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.42, seed: 61,
    });
    B.addWindowBand(a, b, 1.3, L - 1.3, 5.20, 8.15, {
      bayW: 2.7, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, spandrelCol: C.brick, spandrelBot: 4.35, glowBase: 0.50, eyebrowD: 0.42, seed: 67,
    });
  }

  // South end wing facade (e01: [65.6,-26.1] -> [49.2,-16.5], L = 19.00 m — mirrors North wing composition)
  {
    const [a, b] = edge(1);
    const L = edgeLen(1);
    const sl0 = L - 5.70, sl1 = L - 2.10, slMid = (sl0 + sl1) * 0.5;
    B.edgeBox(a, b, sl0, sl1, 3.25, 4.42, 0.04, 0.18, C.brick);
    B.edgeBox(a, b, sl0, sl1, 7.05, 8.12, 0.04, 0.18, C.brick);
    B.edgeBox(a, b, sl0, sl1, 9.75, 10.38, 0.04, 0.18, C.brickDark);
    B.edgeBox(a, b, sl0 + 0.08, sl1 - 0.08, 4.42, 7.05, 0.04, 0.11, C.glass, 0.52);
    B.edgeBox(a, b, sl0 + 0.08, sl1 - 0.08, 8.12, 9.75, 0.04, 0.11, C.glass, 0.48);
    for (const ms of [sl0 + 0.06, sl0 + 1.22, sl1 - 1.22, sl1 - 0.06]) {
      B.edgeBox(a, b, ms - 0.04, ms + 0.04, 3.25, 10.38, 0.08, 0.19, C.whiteFrame);
    }
    B.addCanopyEntrance(a, b, slMid, {
      alcoveW: 3.60, doorW: 2.20, doorH: 2.50, canopyY: 3.04, canopyD: 2.05, canopyT: 0.26,
      landingY: 0.34, landingD: 1.65, steps: 2,
      frameCol: C.whiteFrame, glassCol: C.glass, canopyCol: C.stucco, trimCol: C.coping,
      brickCol: C.brick, concreteCol: C.concrete, concreteDark: C.concreteDark, doorGlow: 0.62,
    });
    B.edgeBox(a, b, 0.55, sl0 - 0.70, 0.72, 1.45, 0.01, 0.075, C.brick);
    B.addWindowBand(a, b, 1.0, sl0 - 1.1, 1.55, 3.70, {
      bayW: 2.6, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.44, seed: 71,
    });
    B.addWindowBand(a, b, 1.0, sl0 - 1.1, 5.20, 8.15, {
      bayW: 2.6, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, spandrelCol: C.brick, spandrelBot: 4.35, glowBase: 0.50, eyebrowD: 0.44, seed: 73,
    });
  }

  // East performance & practice facades facing Music Annex (e00: 25.74 m, e14: 39.60 m)
  // Note: e14 meets the Music Annex connector bridge at s = 34.8..39.6 m, so keep that 4.8 m contact clean.
  {
    const [a0, b0] = edge(0);
    const L0 = edgeLen(0);
    B.edgeBox(a0, b0, 0.80, L0 - 0.55, 0.72, 1.45, 0.01, 0.075, C.brick);
    B.addWindowBand(a0, b0, 1.6, L0 - 1.2, 1.55, 3.70, {
      bayW: 2.8, winW: 1.55, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.44, seed: 79,
    });
    B.addWindowBand(a0, b0, 1.6, L0 - 1.2, 5.20, 8.15, {
      bayW: 2.8, winW: 1.55, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, spandrelCol: C.brick, spandrelBot: 4.35, glowBase: 0.50, eyebrowD: 0.44, seed: 83,
    });

    const [a14, b14] = edge(14);
    const L14 = edgeLen(14);
    const sCleanEnd = L14 - 5.2; // stop cleanly before Music Annex bridge junction
    B.edgeBox(a14, b14, 0.55, sCleanEnd, 0.72, 1.45, 0.01, 0.075, C.brick);
    B.addWindowBand(a14, b14, 1.4, sCleanEnd - 0.8, 1.55, 3.70, {
      bayW: 2.8, winW: 1.55, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.44, seed: 89,
    });
    B.addWindowBand(a14, b14, 1.4, sCleanEnd - 0.8, 5.20, 8.15, {
      bayW: 2.8, winW: 1.55, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, spandrelCol: C.brick, spandrelBot: 4.35, glowBase: 0.50, eyebrowD: 0.44, seed: 97,
    });
  }

  // --------------------------------------------------------------------------
  // E. TALLER CONCERT HALL STAGEHOUSE / FLY-TOWER (+3.2 m ABOVE MAIN ROOF)
  //    AND HORIZONTAL ACOUSTIC LOUVER SCREENS
  // --------------------------------------------------------------------------
  {
    const yRoof = H - 0.54;
    // Stepped Concert Hall auditorium acoustic roof drum over west hall (u = -26.2..-13.5, v = -13.5..16.5)
    const audH = H + 1.35;
    B.box(-26.2, -13.5, yRoof, audH, -13.5, 16.5, C.stucco);
    B.box(-26.25, -13.45, audH, audH + 0.13, -13.55, 16.55, C.coping);
    B.box(-25.8, -13.9, audH - 0.02, audH + 0.03, -13.1, 16.1, C.roof);

    // Main taller Concert Hall stagehouse / fly-tower over central hall (+3.2 m above H = 14.40 m)
    const flyU0 = -13.5, flyU1 = -0.8;
    const flyV0 = -10.4, flyV1 = 13.6;
    const flyH = H + 3.20;
    B.box(flyU0, flyU1, yRoof, flyH, flyV0, flyV1, C.stucco);
    // Dark coping crown & inset gravel top on fly-tower
    B.box(flyU0 - 0.08, flyU1 + 0.08, flyH, flyH + 0.15, flyV0 - 0.08, flyV1 + 0.08, C.coping);
    B.box(flyU0 + 0.35, flyU1 - 0.35, flyH - 0.02, flyH + 0.04, flyV0 + 0.35, flyV1 - 0.35, C.roof);
    // Subtle vertical concrete structural pilasters on stagehouse corners
    for (const pu of [flyU0 + 0.25, flyU1 - 0.25]) {
      B.box(pu - 0.24, pu + 0.24, yRoof, flyH, flyV0 - 0.08, flyV0 + 0.02, C.plinth);
      B.box(pu - 0.24, pu + 0.24, yRoof, flyH, flyV1 - 0.02, flyV1 + 0.08, C.plinth);
    }

    // Horizontal acoustic louver screens wrapping all 4 upper stagehouse faces (y = H + 0.95..H + 2.65)
    const lvY0 = H + 0.95, lvY1 = H + 2.65;
    // West & East stagehouse louver banks
    for (const [lu0, lu1, dSign] of [[flyU0 - 0.10, flyU0 + 0.02, -1], [flyU1 - 0.02, flyU1 + 0.10, 1]]) {
      B.box(lu0, lu1, lvY0, lvY1, flyV0 + 2.0, flyV1 - 2.0, C.louverFrame);
      for (let k = 0; k < 6; k++) {
        const sy = lvY0 + 0.16 + k * 0.27;
        const xu = dSign < 0 ? flyU0 - 0.15 : flyU1 + 0.06;
        B.box(xu, xu + 0.09, sy, sy + 0.09, flyV0 + 2.15, flyV1 - 2.15, C.louverSlat);
      }
    }
    // North & South stagehouse louver banks
    for (const [lv0, lv1, dSign] of [[flyV0 - 0.10, flyV0 + 0.02, -1], [flyV1 - 0.02, flyV1 + 0.10, 1]]) {
      B.box(flyU0 + 1.6, flyU1 - 1.6, lvY0, lvY1, lv0, lv1, C.louverFrame);
      for (let k = 0; k < 6; k++) {
        const sy = lvY0 + 0.16 + k * 0.27;
        const zv = dSign < 0 ? flyV0 - 0.15 : flyV1 + 0.06;
        B.box(flyU0 + 1.75, flyU1 - 1.75, sy, sy + 0.09, zv, zv + 0.09, C.louverSlat);
      }
    }

    // Two low rooftop acoustic mechanical penthouses on the East practice wings
    for (const [mu0, mu1, mv0, mv1] of [
      [6.2, 16.4, -22.5, -14.0],
      [6.2, 16.4, 17.0, 25.5],
    ]) {
      const mH = yRoof + 1.85;
      B.box(mu0, mu1, yRoof, mH, mv0, mv1, C.louverFrame);
      B.box(mu0 - 0.05, mu1 + 0.05, mH, mH + 0.10, mv0 - 0.05, mv1 + 0.05, C.coping);
      for (let k = 0; k < 4; k++) {
        const sy = yRoof + 0.30 + k * 0.38;
        B.box(mu0 - 0.08, mu1 + 0.08, sy, sy + 0.08, mv0 - 0.08, mv1 + 0.08, C.louverSlat);
      }
      B.box(mu0 + 1.2, mu1 - 1.2, yRoof, mH - 0.25, mv0 + 1.2, mv1 - 1.2, C.hvac);
    }
  }

  return B.finalize(outerW);
}

// ============================================================================
// 2. MUSIC ANNEX (OSM w25790802, H = 8.9 m, 16-vertex footprint joined east)
// ============================================================================
export function musicAnnex({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const outerW = normalizeRing(building?.rings?.[0], DEFAULT_ANNEX_RING);
  const ox = 65.0;
  const oz = -65.0;
  const y0 = building?.base ?? (heightAt ? heightAt(ox, oz) : 0);
  const H = building?.h || 8.9;

  const B = makeBuilder({ THREE, ox, oz, y0, heightAt, paint, mergeGeometries, material });
  let ringUV = outerW.map(B.toUV);
  if (signedArea2D(ringUV) < 0) ringUV = [...ringUV].reverse();

  // Cohesive 1950s SJSU Music Complex palette (harmonized with Music Building)
  const C = {
    stucco: '#e5e1d6',       // warm cream-white stucco
    plinth: '#cfc9bc',       // architectural concrete base trim
    eyebrow: '#dcd7cb',      // crisp 0.45 m concrete eyebrow sunshades
    brick: '#a4523f',        // warm terracotta-red brick lower base course & vertical end piers
    brickDark: '#8f4434',    // deeper brick accent courses & coping reveals
    frame: '#303a42',        // dark bronze/aluminum window & door frames
    whiteFrame: '#f0ece2',   // crisp entrance door stiles
    glass: '#364b5c',        // practice-room ribbon glass (glow 0.45 / 0.60 at doors)
    roof: '#adaaa2',         // inset flat gravel roof
    coping: '#565c62',       // crisp dark parapet coping
    louverFrame: '#c6c1b6',  // rooftop acoustic mechanical penthouse screen frames
    louverSlat: '#5a6066',   // rooftop acoustic horizontal louver slats
    concrete: '#d5d0c5',     // entrance alcove landings & steps
    concreteDark: '#bcb6a9', // curbs & step cheeks
    hvac: '#9ea5ab',         // mechanical units behind acoustic roof screens
  };

  // --------------------------------------------------------------------------
  // A. EXACT 16-VERTEX SHELL, RECESSED GRAVEL ROOF, DARK COPING & BRICK BASE
  // --------------------------------------------------------------------------
  B.buildShell(ringUV, H, C, 0.56, 0.32, 0.52);

  const edge = i => [ringUV[i], ringUV[(i + 1) % ringUV.length]];
  const edgeLen = i => {
    const [a, b] = edge(i);
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };

  // Helper: decorate an Annex facade span with brick base course, end brick piers, and 2-story ribbon windows
  const decorateAnnexWall = (edgeIdx, {
    sStart = 0.0,
    sEnd = null,
    endPiers = true,
    pierW = 1.45,
    alcoveS = null,
    alcoveW = 4.4,
    seed = 10,
  } = {}) => {
    const [a, b] = edge(edgeIdx);
    const L = edgeLen(edgeIdx);
    const e0 = sStart;
    const e1 = sEnd ?? L;

    // Vertical terracotta-red brick end accent piers framing major facades
    const winStart = endPiers ? e0 + pierW + 0.35 : e0 + 0.65;
    const winEnd = endPiers ? e1 - pierW - 0.35 : e1 - 0.65;
    if (endPiers && e1 - e0 > 6.5) {
      B.edgeBox(a, b, e0 + 0.04, e0 + pierW, 0.56, H - 0.04, 0.01, 0.09, C.brick);
      B.edgeBox(a, b, e1 - pierW, e1 - 0.04, 0.56, H - 0.04, 0.01, 0.09, C.brick);
      // Subtle recessed brick shadow bands
      B.edgeBox(a, b, e0 + 0.04, e0 + pierW, 4.10, 4.24, 0.01, 0.12, C.brickDark);
      B.edgeBox(a, b, e1 - pierW, e1 - 0.04, 4.10, 4.24, 0.01, 0.12, C.brickDark);
    }

    // Build ground-floor ribbon spans (splitting cleanly around any recessed entrance alcove)
    const addFloor1Span = (u0, u1, spSeed) => {
      if (u1 - u0 < 1.6) return;
      B.edgeBox(a, b, u0 - 0.20, u1 + 0.20, 0.56, 1.32, 0.01, 0.08, C.brick);
      B.addWindowBand(a, b, u0, u1, 1.42, 3.22, {
        bayW: 2.5, winW: 1.75, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
        sillCol: C.plinth, glowBase: 0.45, eyebrow: true, eyebrowD: 0.45, eyebrowT: 0.13,
        ribbon: true, seed: spSeed,
      });
    };

    if (alcoveS !== null) {
      const a0 = alcoveS - alcoveW * 0.5;
      const a1 = alcoveS + alcoveW * 0.5;
      addFloor1Span(winStart, a0 - 0.45, seed);
      addFloor1Span(a1 + 0.45, winEnd, seed + 3);
      // Recessed covered entrance alcove with flat canopy & glass double doors
      B.addCanopyEntrance(a, b, alcoveS, {
        alcoveW, doorW: 2.20, doorH: 2.48, canopyY: 3.04, canopyD: 1.92, canopyT: 0.25,
        landingY: 0.30, landingD: 1.55, steps: 2,
        frameCol: C.frame, glassCol: C.glass, canopyCol: C.stucco, trimCol: C.coping,
        brickCol: C.brick, concreteCol: C.concrete, concreteDark: C.concreteDark, doorGlow: 0.60,
      });
    } else {
      addFloor1Span(winStart, winEnd, seed);
    }

    // Continuous 2nd-story mid-century horizontal ribbon practice-room windows + 0.45 m eyebrow sunshade
    if (winEnd - winStart >= 1.6) {
      B.addWindowBand(a, b, winStart, winEnd, 4.92, 6.88, {
        bayW: 2.5, winW: 1.75, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
        sillCol: C.plinth, glowBase: 0.45, eyebrow: true, eyebrowD: 0.45, eyebrowT: 0.14,
        ribbon: true, seed: seed + 7,
      });
    }
  };

  // --------------------------------------------------------------------------
  // B. FACADES AROUND THE 16-VERTEX ANNEX FOOTPRINT
  // --------------------------------------------------------------------------
  // e05: Long NW courtyard wall facing Music Building (L = 36.46 m) with covered West courtyard entrance alcove
  decorateAnnexWall(5, { endPiers: true, pierW: 1.50, alcoveS: 8.8, alcoveW: 4.4, seed: 101 });

  // e06: North end facade facing North Music/Art courtyard (L = 23.00 m) with covered North courtyard entrance alcove
  decorateAnnexWall(6, { endPiers: true, pierW: 1.55, alcoveS: 11.5, alcoveW: 4.6, seed: 113 });

  // e07: Long East facade facing Art Building (L = 41.35 m)
  decorateAnnexWall(7, { endPiers: true, pierW: 1.55, seed: 127 });

  // e09: SE East-facing wing wall (L = 14.30 m) with covered side entrance alcove
  decorateAnnexWall(9, { endPiers: true, pierW: 1.25, alcoveS: 7.15, alcoveW: 3.6, seed: 139 });

  // e10: South step wall (L = 8.34 m)
  decorateAnnexWall(10, { endPiers: false, seed: 149 });

  // e11: South-east projecting flank (L = 6.64 m)
  decorateAnnexWall(11, { endPiers: false, seed: 157 });

  // e12: South end facade facing South Music/Art courtyard (L = 18.11 m) with covered South courtyard entrance alcove
  decorateAnnexWall(12, { endPiers: true, pierW: 1.45, alcoveS: 9.05, alcoveW: 4.4, seed: 163 });

  // e13: Long SW courtyard wall facing Music Building South courtyard (L = 22.02 m)
  decorateAnnexWall(13, { endPiers: true, pierW: 1.45, seed: 173 });

  // Bridge neck north & south faces (e00: 5.69 m, e14: 5.83 m); e15 touches Music Building so leave flush & clean
  for (const [idx, seed] of [[0, 181], [14, 191]]) {
    const [a, b] = edge(idx);
    const L = edgeLen(idx);
    B.edgeBox(a, b, 0.35, L - 0.35, 0.56, 1.32, 0.01, 0.08, C.brick);
    B.addWindowBand(a, b, 0.85, L - 0.85, 1.42, 3.22, {
      bayW: 2.1, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.45, eyebrow: true, eyebrowD: 0.38, ribbon: true, seed,
    });
    B.addWindowBand(a, b, 0.85, L - 0.85, 4.92, 6.88, {
      bayW: 2.1, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.45, eyebrow: true, eyebrowD: 0.38, ribbon: true, seed: seed + 5,
    });
  }

  // Small mechanical jog walls e01..e04: continue terracotta brick base course cleanly
  for (const idx of [1, 2, 3, 4]) {
    const [a, b] = edge(idx);
    const L = edgeLen(idx);
    B.edgeBox(a, b, 0.05, L - 0.05, 0.56, 1.32, 0.01, 0.075, C.brick);
  }

  // --------------------------------------------------------------------------
  // C. SUBTLE ROOFTOP ACOUSTIC MECHANICAL PENTHOUSE SCREENS
  // --------------------------------------------------------------------------
  {
    const yRoof = H - 0.50;
    const screens = [
      { u0: -4.2, u1: 8.6, v0: -25.0, v1: -13.5, h: 2.05 }, // North wing acoustic screen enclosure
      { u0: -8.8, u1: 1.6, v0: 12.0, v1: 23.0, h: 1.85 },   // South wing acoustic screen enclosure
    ];
    for (const sc of screens) {
      const topY = yRoof + sc.h;
      const t = 0.14;
      // Perimeter acoustic screen walls
      B.box(sc.u0, sc.u1, yRoof, topY, sc.v0, sc.v0 + t, C.louverFrame);
      B.box(sc.u0, sc.u1, yRoof, topY, sc.v1 - t, sc.v1, C.louverFrame);
      B.box(sc.u0, sc.u0 + t, yRoof, topY, sc.v0 + t, sc.v1 - t, C.louverFrame);
      B.box(sc.u1 - t, sc.u1, yRoof, topY, sc.v0 + t, sc.v1 - t, C.louverFrame);
      // Dark top cap rail
      B.box(sc.u0 - 0.05, sc.u1 + 0.05, topY, topY + 0.09, sc.v0 - 0.05, sc.v0 + t + 0.05, C.coping);
      B.box(sc.u0 - 0.05, sc.u1 + 0.05, topY, topY + 0.09, sc.v1 - t - 0.05, sc.v1 + 0.05, C.coping);
      B.box(sc.u0 - 0.05, sc.u0 + t + 0.05, topY, topY + 0.09, sc.v0 + t, sc.v1 - t, C.coping);
      B.box(sc.u1 - t - 0.05, sc.u1 + 0.05, topY, topY + 0.09, sc.v0 + t, sc.v1 - t, C.coping);
      // Crisp horizontal acoustic louver slats on exterior faces
      for (let k = 0; k < 5; k++) {
        const sy = yRoof + 0.24 + k * ((sc.h - 0.42) / 4);
        B.box(sc.u0 - 0.05, sc.u1 + 0.05, sy, sy + 0.08, sc.v0 - 0.06, sc.v0, C.louverSlat);
        B.box(sc.u0 - 0.05, sc.u1 + 0.05, sy, sy + 0.08, sc.v1, sc.v1 + 0.06, C.louverSlat);
        B.box(sc.u0 - 0.06, sc.u0, sy, sy + 0.08, sc.v0, sc.v1, C.louverSlat);
        B.box(sc.u1, sc.u1 + 0.06, sy, sy + 0.08, sc.v0, sc.v1, C.louverSlat);
      }
      // Tucked rooftop HVAC equipment casings inside the acoustic screen
      const midU = (sc.u0 + sc.u1) * 0.5;
      const midV = (sc.v0 + sc.v1) * 0.5;
      B.box(sc.u0 + 1.4, midU - 0.5, yRoof, topY - 0.30, sc.v0 + 1.6, midV + 1.4, C.hvac);
      B.box(midU + 0.5, sc.u1 - 1.4, yRoof, topY - 0.45, midV - 1.2, sc.v1 - 1.6, C.hvac);
    }
  }

  return B.finalize(outerW);
}
