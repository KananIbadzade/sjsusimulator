// landmarks/music_building.js: SJSU Music Complex — Music Building / Concert Hall (MUS, OSM w25774728)
// and attached Music Annex (OSM w25790802).
//
// Sources viewed (reference only; no images imported):
// - data-images/main-campus/MUS/ground-front.jpg (Daderot, Wikimedia Commons DSC03931, 2012-02-02):
//   Concert Hall west portico — 4 smooth cream piers, stepped cream entablature/eave, 3 entrance bays
//   with white-framed double glass doors, sidelights, 4x2 glazed transoms with interior dome lamps,
//   coral-terracotta panels (center bay signed white "MUSIC" + small relief medallions), 3-course cream
//   geometric fretwork screens over dark terracotta backing, recessed soffit lights, red-brown brick
//   landing, central brick ramp flanked by level grey concrete cheek walls and dark pipe handrails, and
//   flanking 4-riser brick stairs with low outer concrete curbs and dark handrails.
// - data-images/details/accessibility/music-ramp.jpg: railed ramp approach from 7th St Paseo, stepped
//   portico, lower 1-story flanking west lobby wings, and auditorium clerestory band.
// - data-images/main-campus/MUS/music-building.jpg & music-plaza.jpg: stepped roof massing of both
//   buildings — 1-story west lobby wings & auditorium side aisles, stepped portico, taller Concert Hall
//   auditorium with clerestory windows and rooftop solar arrays, raised transverse stagehouse block over
//   the auditorium-east bar junction, 2-story N-S east classroom bar with solar arrays, south end entry
//   bay, and Music Annex (shallow hipped main hall roof, lower south wing with upper court notch,
//   1-story far-south wing, enclosed connector bridge, and small terracotta-roofed utility shed).
// - USGS 3DEP Santa Clara County 2020 LiDAR (cached in scratch/lidar-cache): verified landing elevation
//   (~0.26 m world, ~7 m ramp run) and roof levels for every stepped volume on w25774728 & w25790802.
//
// Inferred (not directly seen in a ground photo): exact fretwork bar dimensions, rail post count,
// north end and east courtyard window rhythms of MUS, and east/north facade openings of Music Annex.
import { walkKit } from './walk_kit.js';
import { addBlockText } from './garage_kit.js';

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

  const edgeBox = (a, b, s0, s1, yA, yB, d0, d1, col, glow = 0) => {
    const w = Math.abs(s1 - s0);
    const h = Math.abs(yB - yA);
    const dep = Math.abs(d1 - d0);
    if (w < 0.004 || h < 0.004 || dep < 0.004) return;
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1;
    const tu = du / L, tv = dv / L;
    const nu = tv, nv = -tu;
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

  const edgePt = (a, b, s, d = 0) => {
    const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1;
    const tu = du / L, tv = dv / L;
    return [a[0] + tu * s + tv * d, a[1] + tv * s - tu * d];
  };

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

  // Shallow hipped roof over rectangle [u0..u1] x [v0..v1] with N-S ridge along uMid from vR0..vR1
  const hipRoof = (u0, u1, v0, v1, yEave, yRidge, insetV, col) => {
    const uM = (u0 + u1) * 0.5;
    const vR0 = v0 + insetV;
    const vR1 = v1 - insetV;
    const a = [u0, yEave, v0], b = [u1, yEave, v0], c = [u1, yEave, v1], d = [u0, yEave, v1];
    const r0 = [uM, yRidge, vR0], r1 = [uM, yRidge, vR1];
    const pos = [];
    const tri = (p0, p1, p2) => pos.push(...p0, ...p1, ...p2);
    // Outward-upward winding in (x=u, y, z=v)
    tri(a, r0, b);                   // North hip
    tri(c, r1, d);                   // South hip
    tri(a, d, r1); tri(a, r1, r0);   // West slope
    tri(b, r0, r1); tri(b, r1, c);   // East slope
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, 0);
  };

  const ringBand = (outerPts, innerPts, yA, yB, col, { top = true, bottom = false, inner = true, outer = true } = {}) => {
    const n = outerPts.length;
    const pos = [];
    const tri = (p0, p1, p2) => pos.push(...p0, ...p1, ...p2);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const oa = outerPts[i], ob = outerPts[j];
      const ia = innerPts[i], ib = innerPts[j];
      const oA0 = [oa[0], yA, oa[1]], oB0 = [ob[0], yA, ob[1]];
      const oA1 = [oa[0], yB, oa[1]], oB1 = [ob[0], yB, ob[1]];
      const iA0 = [ia[0], yA, ia[1]], iB0 = [ib[0], yA, ib[1]];
      const iA1 = [ia[0], yB, ia[1]], iB1 = [ib[0], yB, ib[1]];
      if (outer) { tri(oA0, oA1, oB1); tri(oA0, oB1, oB0); }
      if (inner) { tri(iA0, iB0, iB1); tri(iA0, iB1, iA1); }
      if (top) { tri(oA1, iA1, iB1); tri(oA1, iB1, oB1); }
      if (bottom) { tri(oA0, oB0, iB0); tri(oA0, iB0, iA0); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    push(g, col, 0);
  };

  // Flat-roofed rectangular parapet rim + inset roof membrane (zero overlap with walls below yTop)
  const addFlatCap = (u0, u1, v0, v1, yTop, parapetH, t, wallCol, roofCol, trimCol) => {
    const yM = yTop - parapetH;
    box(u0 + t, u1 - t, yM, yM + 0.05, v0 + t, v1 - t, roofCol);
    box(u0, u1, yM, yTop, v0, v0 + t, wallCol);
    box(u0, u1, yM, yTop, v1 - t, v1, wallCol);
    box(u0, u0 + t, yM, yTop, v0 + t, v1 - t, wallCol);
    box(u1 - t, u1, yM, yTop, v0 + t, v1 - t, wallCol);
    if (trimCol) {
      box(u0 - 0.04, u1 + 0.04, yTop, yTop + 0.08, v0 - 0.04, v0 + t + 0.03, trimCol);
      box(u0 - 0.04, u1 + 0.04, yTop, yTop + 0.08, v1 - t - 0.03, v1 + 0.04, trimCol);
      box(u0 - 0.04, u0 + t + 0.03, yTop, yTop + 0.08, v0 + t + 0.03, v1 - t - 0.03, trimCol);
      box(u1 - t - 0.03, u1 + 0.04, yTop, yTop + 0.08, v0 + t + 0.03, v1 - t - 0.03, trimCol);
    }
  };

  // Low-poly rooftop solar panel array (tilted thin navy strips on pale frame)
  const addSolarArray = (u0, u1, v0, v1, yRoof, rows, alongU, solarCol, frameCol) => {
    const gap = 0.35;
    if (alongU) {
      const stripV = (v1 - v0 - gap * (rows - 1)) / rows;
      for (let i = 0; i < rows; i++) {
        const va = v0 + i * (stripV + gap), vb = va + stripV;
        box(u0, u1, yRoof + 0.04, yRoof + 0.14, va, vb, frameCol);
        box(u0 + 0.08, u1 - 0.08, yRoof + 0.14, yRoof + 0.19, va + 0.06, vb - 0.06, solarCol);
      }
    } else {
      const stripU = (u1 - u0 - gap * (rows - 1)) / rows;
      for (let i = 0; i < rows; i++) {
        const ua = u0 + i * (stripU + gap), ub = ua + stripU;
        box(ua, ub, yRoof + 0.04, yRoof + 0.14, v0, v1, frameCol);
        box(ua + 0.06, ub - 0.06, yRoof + 0.14, yRoof + 0.19, v0 + 0.08, v1 - 0.08, solarCol);
      }
    }
  };

  const addWindowBand = (a, b, s0, s1, yBot, yTop, opts) => {
    const {
      bayW = 2.4,
      winW = 1.65,
      frameCol,
      glassCol,
      shadeCol,
      glowBase = 0.45,
      eyebrow = true,
      eyebrowD = 0.32,
      eyebrowT = 0.11,
      seed = 1,
      sillCol = null,
      spandrelCol = null,
      spandrelBot = null,
      pierCol = null,
    } = opts;
    const span = s1 - s0;
    if (span < 1.0) return;

    const count = Math.max(1, Math.floor(span / bayW));
    const used = count * bayW;
    const start = s0 + (span - used) * 0.5;
    const eb0 = start + (bayW - winW) * 0.5 - 0.12;
    const eb1 = start + used - (bayW - winW) * 0.5 + 0.12;

    if (sillCol) {
      edgeBox(a, b, eb0 + 0.06, eb1 - 0.06, yBot - 0.09, yBot, 0.01, 0.18, sillCol);
    }
    for (let i = 0; i < count; i++) {
      const cx = start + (i + 0.5) * bayW;
      const w0 = cx - winW * 0.5;
      const w1 = cx + winW * 0.5;
      const gVal = hash01(seed + i * 2.3, yBot, cx) > 0.34 ? glowBase : glowBase * 0.2;

      edgeBox(a, b, w0, w1, yBot, yTop, 0.01, 0.075, frameCol);
      edgeBox(a, b, w0 + 0.07, w1 - 0.07, yBot + 0.07, yTop - 0.07, 0.075, 0.105, glassCol, gVal);

      const yMid = yBot + (yTop - yBot) * 0.56;
      edgeBox(a, b, w0 + 0.05, w1 - 0.05, yMid - 0.028, yMid + 0.028, 0.105, 0.135, frameCol);
      if (winW > 1.25) {
        edgeBox(a, b, cx - 0.026, cx + 0.026, yBot + 0.05, yTop - 0.05, 0.105, 0.132, frameCol);
      }
      if (spandrelCol && spandrelBot !== null && spandrelBot < yBot - 0.10) {
        edgeBox(a, b, w0 + 0.02, w1 - 0.02, spandrelBot, yBot - 0.09, 0.01, 0.065, spandrelCol);
      }
      if (pierCol && i < count - 1) {
        const px = start + (i + 1) * bayW;
        edgeBox(a, b, px - 0.14, px + 0.14, yBot - 0.08, yTop + 0.10, 0.01, 0.16, pierCol);
      }
    }
    if (eyebrow) {
      edgeBox(a, b, eb0, eb1, yTop + 0.01, yTop + 0.01 + eyebrowT, 0.01, eyebrowD, shadeCol);
    }
  };

  const walk = walkKit(); // steps, landings and handrails at the entrances
  const solid = (a, b, s0, s1, d0, d1, yA, yB) =>
    walk.prism([[s0, d0], [s1, d0], [s1, d1], [s0, d1]].map(([s, d]) => edgePt(a, b, s, d)), yA, yB);
  const addCanopyEntrance = (a, b, sCenter, opts) => {
    const {
      alcoveW = 3.5,
      doorW = 2.15,
      doorH = 2.45,
      canopyY = 2.95,
      canopyD = 1.85,
      canopyT = 0.24,
      landingY = 0.34,
      landingD = 1.55,
      steps = 2,
      frameCol,
      glassCol,
      canopyCol,
      trimCol,
      brickCol,
      concreteCol,
      concreteDark,
      lightCol = '#ffe4a8',
      doorGlow = 0.62,
      sideCheeks = true,
      handrails = true,
    } = opts;

    const s0 = sCenter - alcoveW * 0.5;
    const s1 = sCenter + alcoveW * 0.5;
    const d0 = sCenter - doorW * 0.5;
    const d1 = sCenter + doorW * 0.5;

    const [gu, gv] = edgePt(a, b, sCenter, landingD + steps * 0.36 + 0.3);
    const gLocal = Math.min(0.05, gy(gu, gv));

    edgeBox(a, b, s0, s1, landingY, canopyY, 0.01, 0.07, '#283038');
    if (sideCheeks && brickCol) {
      edgeBox(a, b, s0, d0 - 0.04, landingY, canopyY, 0.01, 0.24, brickCol);
      edgeBox(a, b, d1 + 0.04, s1, landingY, canopyY, 0.01, 0.24, brickCol);
    }

    const yDoorTop = landingY + doorH;
    edgeBox(a, b, d0 + 0.08, sCenter - 0.045, landingY + 0.14, yDoorTop - 0.08, 0.04, 0.11, glassCol, doorGlow);
    edgeBox(a, b, sCenter + 0.045, d1 - 0.08, landingY + 0.14, yDoorTop - 0.08, 0.04, 0.11, glassCol, doorGlow);
    if (canopyY - yDoorTop > 0.20) {
      edgeBox(a, b, d0 + 0.08, d1 - 0.08, yDoorTop + 0.06, canopyY - 0.08, 0.04, 0.11, glassCol, doorGlow * 0.78);
    }
    edgeBox(a, b, d0, d0 + 0.08, landingY, canopyY, 0.04, 0.16, frameCol);
    edgeBox(a, b, d1 - 0.08, d1, landingY, canopyY, 0.04, 0.16, frameCol);
    edgeBox(a, b, sCenter - 0.045, sCenter + 0.045, landingY, yDoorTop, 0.04, 0.16, frameCol);
    edgeBox(a, b, d0, d1, yDoorTop - 0.08, yDoorTop + 0.06, 0.04, 0.16, frameCol);
    edgeBox(a, b, d0, d1, canopyY - 0.08, canopyY, 0.04, 0.16, frameCol);
    edgeBox(a, b, d0, d1, landingY, landingY + 0.15, 0.04, 0.16, frameCol);
    edgeBox(a, b, d0 + 0.16, sCenter - 0.12, landingY + 1.02, landingY + 1.08, 0.10, 0.18, frameCol);
    edgeBox(a, b, sCenter + 0.12, d1 - 0.16, landingY + 1.02, landingY + 1.08, 0.10, 0.18, frameCol);

    const canW0 = s0 - 0.30, canW1 = s1 + 0.30;
    edgeBox(a, b, canW0, canW1, canopyY, canopyY + canopyT, 0.01, canopyD, canopyCol);
    edgeBox(a, b, canW0 - 0.03, canW1 + 0.03, canopyY + canopyT - 0.06, canopyY + canopyT + 0.03, 0.01, canopyD + 0.04, trimCol);
    edgeBox(a, b, d0 + 0.25, d1 - 0.25, canopyY - 0.03, canopyY + 0.01, 0.55, 0.85, lightCol, 0.80);

    const landW0 = s0 - 0.22, landW1 = s1 + 0.22;
    const baseFoot = Math.min(-0.45, gLocal - 0.25);
    edgeBox(a, b, landW0, landW1, baseFoot, landingY, 0.01, landingD, concreteCol);
    solid(a, b, landW0, landW1, 0, landingD, baseFoot, landingY);
    const tread = 0.36;
    const riser = Math.max(0.11, (landingY - gLocal) / Math.max(1, steps));
    for (let k = 1; k <= steps; k++) {
      const sy = Math.max(gLocal + 0.03, landingY - k * riser);
      edgeBox(a, b, landW0, landW1, baseFoot, sy, landingD + (k - 1) * tread, landingD + k * tread, concreteCol);
      solid(a, b, landW0, landW1, landingD + (k - 1) * tread, landingD + k * tread, baseFoot, sy);
    }
    edgeBox(a, b, landW0 - 0.15, landW0, baseFoot, landingY + 0.08, 0.01, landingD + steps * tread, concreteDark);
    edgeBox(a, b, landW1, landW1 + 0.15, baseFoot, landingY + 0.08, 0.01, landingD + steps * tread, concreteDark);

    if (handrails) {
      const dEnd = landingD + steps * tread - 0.08;
      const yEnd = Math.max(gLocal + 0.04, landingY - steps * riser);
      for (const sRail of [landW0 + 0.12, landW1 - 0.12]) {
        solid(a, b, sRail - 0.03, sRail + 0.03, landingD - 0.10, dEnd, baseFoot, landingY + 0.93);
        const [uTop, vTop] = edgePt(a, b, sRail, landingD - 0.10);
        const [uBot, vBot] = edgePt(a, b, sRail, dEnd);
        tube(uTop, landingY, vTop, uTop, landingY + 0.90, vTop, 0.025, 6, trimCol);
        tube(uBot, yEnd, vBot, uBot, yEnd + 0.90, vBot, 0.025, 6, trimCol);
        tube(uTop, landingY + 0.90, vTop, uBot, yEnd + 0.90, vBot, 0.028, 6, trimCol);
      }
    }
  };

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

  return {
    toUV, toXZ, gy, push, box, edgeBox, edgePt, tube, prismUV, hipRoof, ringBand,
    addFlatCap, addSolarArray, addWindowBand, addCanopyEntrance, finalize, walk,
  };
}

// ============================================================================
// 1. MUSIC BUILDING / CONCERT HALL (MUS, OSM w25774728)
// ============================================================================
export default function musicBuilding({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const outerW = normalizeRing(building?.rings?.[0], DEFAULT_MUSIC_RING);
  const ox = 30.0;
  const oz = -45.0;
  const y0 = building?.base ?? (heightAt ? heightAt(ox, oz) : 0);
  const H = building?.h || 11.28;

  const B = makeBuilder({ THREE, ox, oz, y0, heightAt, paint, mergeGeometries, material });
  let ringUV = outerW.map(B.toUV);
  if (signedArea2D(ringUV) < 0) ringUV = [...ringUV].reverse();

  // Calibrated daylight palette from ground-front.jpg & music-building.jpg
  const C = {
    stucco: '#e8e3d6',       // warm cream stucco
    stuccoShade: '#d9d3c4',  // recessed fascia / shadow trim
    plinth: '#cbc5b8',       // architectural concrete base plinth & sills
    eyebrow: '#dcd6c8',      // subtle window brows & lintels
    coral: '#b45642',        // coral-terracotta portico panel (ground-front.jpg)
    brick: '#a04e3c',        // warm terracotta brick accents & end stairwell spandrels
    brickDark: '#6b2c20',    // deep recessed dark terracotta backing behind fretwork screen
    brickPave: '#935540',    // red-brown brick paving on ramp, landing & flanking stairs
    brickNose: '#b17358',    // lighter brick step nosing highlights
    frame: '#313a42',        // dark bronze/steel window frames & ramp handrails
    whiteFrame: '#f2efe7',   // crisp white-framed doors, transoms & "MUSIC" lettering
    glass: '#3b5062',        // tinted architectural glazing
    roof: '#aca69c',         // clean light tan-grey architectural roof membrane
    roofTrim: '#cfc9bc',     // light parapet coping matching music-building.jpg
    copingDark: '#5b6066',   // dark trim on secondary flat canopies
    concrete: '#c6c1b7',     // grey concrete ramp cheek walls & stair curbs
    concreteDark: '#b2aca1', // secondary step curbs
    downlight: '#ffe4a8',    // warm recessed portico soffit & interior transom dome lamps
    solar: '#27314a',        // rooftop solar panels (music-building.jpg)
    solarFrame: '#9aa0a8',   // solar array rack trim
  };

  // USGS LiDAR-measured roof elevations (converted from world metres to local y above y0)
  const hLow = 4.95 - y0;    // 1-story west flanking lobby wings & auditorium side aisles (~5.03 m)
  const hPort = 9.38 - y0;   // Concert Hall west portico roof (~9.46 m)
  const hEast = 9.25 - y0;   // 2-story N-S east classroom & practice bar eaves (~9.33 m)
  const hAud = Math.max(H, 11.25 - y0); // Concert Hall main auditorium roof (~11.33 m)
  const hFly = 13.20 - y0;   // Raised transverse stagehouse over auditorium-east bar junction (~13.28 m)

  const edge = i => [ringUV[i], ringUV[(i + 1) % ringUV.length]];
  const edgeLen = i => {
    const [a, b] = edge(i);
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };

  // --------------------------------------------------------------------------
  // A. STEPPED MASSING MATCHING 15-VERTEX FOOTPRINT, OVERHEAD & USGS LIDAR
  // --------------------------------------------------------------------------
  // 1. Exact 15-vertex ground-story shell from -0.60 up to hLow (no leaks along any edge)
  B.prismUV(ringUV, -0.60, hLow, C.stucco);
  const outerPlinth = offsetPoly(ringUV, -0.04);
  B.ringBand(outerPlinth, ringUV, -0.60, 0.56, C.plinth, { top: true, inner: false, outer: true });

  // Clean seamless L-shaped roof surfaces & low cream parapets on the 1-story north & south lobby wings / side aisles
  const capLowPoly = (pts) => {
    const inner = offsetPoly(pts, 0.24);
    const trimOut = offsetPoly(pts, -0.03);
    const trimIn = offsetPoly(pts, 0.25);
    B.prismUV(inner, hLow - 0.02, hLow + 0.04, C.roof);
    B.ringBand(pts, inner, hLow, hLow + 0.24, C.stucco, { top: false, inner: true, outer: true });
    B.ringBand(trimOut, trimIn, hLow + 0.24, hLow + 0.30, C.roofTrim, { top: true, bottom: true, inner: true, outer: true });
  };
  // South 1-story L-shaped wing + auditorium side aisle (CCW in UV)
  capLowPoly([
    [1.87, 8.50], [1.87, 15.75], [-12.50, 15.70], [-12.49, 20.73], [-28.54, 20.69], [-28.82, 8.50],
  ]);
  // North 1-story L-shaped wing + auditorium side aisle (CCW in UV)
  capLowPoly([
    [-28.64, -5.68], [-28.64, -17.57], [-12.51, -17.48], [-12.51, -12.60], [1.83, -12.56], [1.83, -5.68],
  ]);

  // 2. Long 2-story N-S East classroom & practice bar (exact east footprint vertices, hLow..hEast)
  const eastPoly = [ringUV[0], ringUV[1], ringUV[2], ringUV[3], ringUV[12], ringUV[13], ringUV[14]];
  const eastInner = offsetPoly(eastPoly, 0.26);
  const eastTrimOut = offsetPoly(eastPoly, -0.04);
  const eastTrimIn = offsetPoly(eastPoly, 0.28);
  B.prismUV(eastPoly, hLow, hEast - 0.24, C.stucco);
  B.prismUV(eastInner, hEast - 0.26, hEast - 0.20, C.roof);
  B.ringBand(eastPoly, eastInner, hEast - 0.24, hEast, C.stucco, { top: false, inner: true, outer: true });
  B.ringBand(eastTrimOut, eastTrimIn, hEast, hEast + 0.12, C.roofTrim, { top: true, bottom: true, inner: true, outer: true });
  // Four rooftop solar panel banks sitting cleanly on the flat East bar roof (music-building.jpg)
  B.addSolarArray(3.4, 9.8, -28.0, -13.0, hEast - 0.20, 4, false, C.solar, C.solarFrame);
  B.addSolarArray(12.2, 18.6, -28.0, -13.0, hEast - 0.20, 4, false, C.solar, C.solarFrame);
  B.addSolarArray(3.4, 9.8, 13.5, 31.0, hEast - 0.20, 4, false, C.solar, C.solarFrame);
  B.addSolarArray(12.2, 18.6, 13.5, 31.0, hEast - 0.20, 4, false, C.solar, C.solarFrame);

  // 3. Tall Concert Hall Auditorium (u = -21.6..+8.2, v = -6.2..+8.5, rising cleanly above side aisles & east bar)
  B.box(-21.6, 1.87, hLow, hAud - 0.34, -6.2, 8.5, C.stucco);
  B.box(1.87, 8.2, hEast, hAud - 0.34, -6.2, 8.5, C.stucco);
  B.addFlatCap(-21.6, 8.2, -6.2, 8.5, hAud, 0.34, 0.30, C.stucco, C.roof, C.roofTrim);
  // Two solar panel arrays on the Concert Hall auditorium roof (music-building.jpg)
  B.addSolarArray(-19.5, 6.4, -4.8, 0.6, hAud - 0.30, 3, true, C.solar, C.solarFrame);
  B.addSolarArray(-19.5, 6.4, 2.0, 7.2, hAud - 0.30, 3, true, C.solar, C.solarFrame);
  // Row of small dark clerestory windows along South & North upper auditorium walls (music-building.jpg & music-ramp.jpg)
  for (const [vFace, dir] of [[8.5, 1], [-6.2, -1]]) {
    const d0 = dir > 0 ? vFace + 0.01 : vFace - 0.10;
    const d1 = dir > 0 ? vFace + 0.10 : vFace - 0.01;
    const yC0 = hAud - 1.42, yC1 = hAud - 0.72;
    // Continuous recessed clerestory band trim
    B.box(-20.8, 1.2, yC0 - 0.07, yC0, dir > 0 ? vFace : vFace - 0.16, dir > 0 ? vFace + 0.16 : vFace, C.plinth);
    B.box(-20.8, 1.2, yC1, yC1 + 0.07, dir > 0 ? vFace : vFace - 0.16, dir > 0 ? vFace + 0.16 : vFace, C.eyebrow);
    for (let u = -20.2; u <= 0.2; u += 1.75) {
      B.box(u, u + 1.10, yC0, yC1, d0, d1, C.frame);
      B.box(u + 0.08, u + 1.02, yC0 + 0.08, yC1 - 0.08,
        dir > 0 ? vFace + 0.07 : vFace - 0.12, dir > 0 ? vFace + 0.12 : vFace - 0.07, C.glass, 0.38);
    }
  }

  // 4. Raised Transverse Stagehouse / Fly-Tower over auditorium-east bar junction (LiDAR: ~13.2 m, music-building.jpg)
  B.box(8.2, 15.2, hEast, hFly - 0.32, -8.6, 10.6, C.stucco);
  B.addFlatCap(8.2, 15.2, -8.6, 10.6, hFly, 0.32, 0.28, C.stucco, C.roof, C.roofTrim);

  // --------------------------------------------------------------------------
  // B. CONCERT HALL WEST/SW PORTICO & RAILED BRICK RAMP (ground-front.jpg, music-ramp.jpg)
  //    Edge e06: [16.1,-12.6] -> [2.0,-35.0] (L = 26.47 m), portico s = 12.20..26.00 m
  // --------------------------------------------------------------------------
  const barriers = [];
  let entryFloor;
  {
    const [a, b] = edge(6);
    const sP0 = 12.20, sP1 = 26.00;
    const portW = sP1 - sP0; // 13.80 m
    const pilW = 1.06;       // 4 smooth cream square/rectangular piers (ground-front.jpg)
    const pilD = 1.02;       // deep portico reveal
    const bayClear = (portW - 4 * pilW) / 3; // ~3.19 m clear bay width
    const barrier = (s0, s1, d0, d1) => {
      const corners = [[s0, d0], [s1, d0], [s1, d1], [s0, d1]];
      barriers.push(corners.map(([s, d]) => B.toXZ(...B.edgePt(a, b, s, d))));
    };

    // Portico volume rising from hLow up to hPort (flush with e06, reaching back into auditorium at d = -7.6)
    const yLand = 0.26 - y0; // LiDAR landing elevation (~0.34 m local = 0.26 m world)
    const ySoffit = hPort - 1.06; // ~8.40 m local
    B.edgeBox(a, b, sP0, sP1, hLow, hPort - 0.24, -7.6, 0.0, C.stucco);
    // Clean portico roof cap & shallow cream parapet behind front cornice
    B.edgeBox(a, b, sP0 + 0.24, sP1 - 0.24, hPort - 0.26, hPort - 0.20, -7.4, -0.1, C.roof);
    B.edgeBox(a, b, sP0, sP0 + 0.24, hPort - 0.24, hPort, -7.5, 0.0, C.stucco);
    B.edgeBox(a, b, sP1 - 0.24, sP1, hPort - 0.24, hPort, -7.5, 0.0, C.stucco);

    // Recessed portico backing panel behind the 3 entrance bays
    B.edgeBox(a, b, sP0 + 0.04, sP1 - 0.04, yLand, ySoffit, 0.01, 0.08, C.brickDark);

    // 4 Smooth monumental cream piers (ground-front.jpg shows smooth stucco piers without fluting)
    for (let i = 0; i < 4; i++) {
      const p0 = sP0 + i * (pilW + bayClear);
      const p1 = p0 + pilW;
      barrier(p0 - 0.04, p1 + 0.04, 0.01, pilD + 0.04);
      B.edgeBox(a, b, p0, p1, yLand - 0.04, ySoffit, 0.01, pilD, C.stucco);
      // Subtle plinth reveal at pier foot
      B.edgeBox(a, b, p0 - 0.02, p1 + 0.02, yLand - 0.04, yLand + 0.14, 0.01, pilD + 0.03, C.plinth);
    }

    // Stepped cream entablature header & crisp projecting eaves overhang (ground-front.jpg)
    B.edgeBox(a, b, sP0 - 0.08, sP1 + 0.08, ySoffit, ySoffit + 0.44, 0.01, pilD + 0.06, C.stucco);
    B.edgeBox(a, b, sP0 - 0.12, sP1 + 0.12, ySoffit + 0.44, ySoffit + 0.84, 0.01, pilD + 0.16, C.stucco);
    B.edgeBox(a, b, sP0 - 0.08, sP1 + 0.08, ySoffit + 0.40, ySoffit + 0.46, pilD + 0.02, pilD + 0.14, C.stuccoShade);
    B.edgeBox(a, b, sP0 - 0.24, sP1 + 0.24, ySoffit + 0.84, hPort + 0.06, 0.01, pilD + 0.34, C.stucco);
    B.edgeBox(a, b, sP0 - 0.24, sP1 + 0.24, hPort + 0.06, hPort + 0.13, 0.01, pilD + 0.36, C.roofTrim);

    // Outward-facing flat quad helper for crisp signage along e06
    const face = (s0, s1, yA, yB, d, col) => {
      const [u, v] = B.edgePt(a, b, (s0 + s1) / 2, d);
      const panel = new THREE.PlaneGeometry(s1 - s0, yB - yA);
      panel.rotateY(Math.atan2(b[1] - a[1], a[0] - b[0]));
      B.push(panel.translate(u, (yA + yB) / 2, v), col);
    };

    // 3 Entrance bays: white-framed doors + sidelights + 4x2 glazed transom, coral-red panel + "MUSIC",
    // 3-course cream geometric fretwork screen over dark terracotta recess, and recessed soffit lamp.
    const yDoorTop = yLand + 2.38;   // ~2.72 m
    const yTransTop = 4.30;          // top of glazed transom
    const yRedTop = 6.08;            // top of coral-red panel
    const yScrTop = ySoffit - 0.10;  // ~8.30 m top of fretwork screen

    for (let i = 0; i < 3; i++) {
      const b0 = sP0 + pilW + i * (pilW + bayClear);
      const b1 = b0 + bayClear;
      const mid = (b0 + b1) * 0.5;
      const dHalf = 0.96; // double door width = 1.92 m, leaving ~0.63 m glazed sidelights each side

      // White aluminum door/transom surround + recessed glass
      B.edgeBox(a, b, b0, b1, yLand, yTransTop, 0.08, 0.14, C.whiteFrame);
      B.edgeBox(a, b, b0 + 0.06, b1 - 0.06, yLand + 0.12, yTransTop - 0.06, 0.14, 0.175, C.glass, 0.56);

      // Vertical white stiles: outer jambs, sidelight mullions, center meeting stiles (aligned through transom!)
      for (const s of [b0 + 0.04, b1 - 0.04]) {
        B.edgeBox(a, b, s - 0.04, s + 0.04, yLand, yTransTop, 0.15, 0.23, C.whiteFrame);
      }
      for (const s of [mid - dHalf, mid, mid + dHalf]) {
        B.edgeBox(a, b, s - 0.065, s + 0.065, yLand, yDoorTop, 0.16, 0.24, C.whiteFrame);
        B.edgeBox(a, b, s - 0.035, s + 0.035, yDoorTop, yTransTop, 0.16, 0.22, C.whiteFrame);
      }
      // Solid white door kickplates, mid rails, transom bar, and upper transom horizontal bar
      B.edgeBox(a, b, mid - dHalf, mid + dHalf, yLand, yLand + 0.34, 0.16, 0.235, C.whiteFrame);
      B.edgeBox(a, b, b0, b1, yLand + 1.04, yLand + 1.15, 0.16, 0.23, C.whiteFrame);
      B.edgeBox(a, b, b0, b1, yDoorTop - 0.07, yDoorTop + 0.07, 0.16, 0.24, C.whiteFrame);
      const yTrMid = (yDoorTop + yTransTop) * 0.5;
      B.edgeBox(a, b, b0, b1, yTrMid - 0.035, yTrMid + 0.035, 0.16, 0.22, C.whiteFrame);
      B.edgeBox(a, b, b0, b1, yTransTop - 0.07, yTransTop + 0.02, 0.16, 0.24, C.whiteFrame);
      // Vertical door pull handles near center meeting stiles
      for (const s of [mid - 0.15, mid + 0.15]) {
        B.edgeBox(a, b, s - 0.02, s + 0.02, yLand + 0.92, yLand + 1.46, 0.23, 0.29, C.frame);
      }

      // Coral-terracotta panel above transom (ground-front.jpg)
      B.edgeBox(a, b, b0, b1, yTransTop, yRedTop, 0.08, 0.21, C.coral);
      // Subtle sculpted relief medallion on upper coral panel (visible in ground-front.jpg)
      B.edgeBox(a, b, mid - 0.17, mid + 0.17, yRedTop - 0.64, yRedTop - 0.22, 0.21, 0.255, C.stuccoShade);
      // Crisp white "MUSIC" block lettering centered near bottom of center bay's coral panel
      // Looking at the portico from outside, s decreases to the right, so mirror s around mid.
      if (i === 1) {
        addBlockText('MUSIC', {
          sCenter: mid, letterH: 0.38, yCenter: yTransTop + 0.34,
          emitRect: (s0, s1, yA, yB) => face(2 * mid - s1, 2 * mid - s0, yA, yB, 0.24, C.whiteFrame),
        });
      }

      // 3-course cream geometric fretwork screen with real 9 cm relief depth over dark terracotta backing
      B.edgeBox(a, b, b0, b1, yRedTop, yScrTop, 0.08, 0.15, C.brickDark);
      const courseH = (yScrTop - yRedTop) / 3;
      const colW = bayClear / 3;
      for (let row = 0; row < 3; row++) {
        const yB = yRedTop + row * courseH;
        const yT = yB + courseH;
        // Horizontal course divider bar
        B.edgeBox(a, b, b0, b1, yB, yB + 0.11, 0.15, 0.24, C.stucco);
        for (let j = 0; j < 3; j++) {
          const s = b0 + j * colW;
          // Interlocking rectangular Greek-key motif matching ground-front.jpg
          B.edgeBox(a, b, s + 0.04, s + 0.15, yB + 0.11, yB + courseH * 0.76, 0.15, 0.24, C.stucco);
          B.edgeBox(a, b, s + 0.15, s + colW * 0.50, yB + courseH * 0.62, yB + courseH * 0.76, 0.15, 0.24, C.stucco);
          B.edgeBox(a, b, s + colW * 0.52, s + colW * 0.63, yB + courseH * 0.30, yT, 0.15, 0.24, C.stucco);
          B.edgeBox(a, b, s + colW * 0.63, s + colW * 0.94, yB + courseH * 0.30, yB + courseH * 0.44, 0.15, 0.24, C.stucco);
        }
      }
      B.edgeBox(a, b, b0, b1, yScrTop - 0.10, yScrTop, 0.15, 0.24, C.stucco);

      // Recessed rectangular portico ceiling soffit light (ground-front.jpg)
      B.edgeBox(a, b, mid - 0.62, mid + 0.62, ySoffit - 0.04, ySoffit + 0.01, 0.34, 0.78, C.downlight, 0.85);
    }

    // Brick landing, central brick ramp with level concrete cheek walls & dark rails,
    // and flanking 4-riser brick stairs with low outer concrete curbs & dark rails.
    const mid = (sP0 + sP1) * 0.5;
    const half = 1.66;       // 3.32 m clear brick ramp width between cheek walls
    const cheek = 0.34;      // solid concrete cheek wall width
    const land = 1.92;       // 0.90 m clear walkway in front of pilasters (player R = 0.38)
    const end = 7.05;        // ramp meets paseo ~7 m from portico wall (LiDAR & music-ramp.jpg)
    const foot = B.gy(...B.edgePt(a, b, mid, end)) + 0.025;
    const steps = 4;         // 4 brick risers (3 treads) matching ground-front.jpg
    const tread = 0.36;
    const stairEnd = land + (steps - 1) * tread;
    const cheekTop = yLand + 0.28; // level concrete knee wall (~0.80 m tall at plaza end, ground-front.jpg)

    // Full-width brick portico landing
    B.edgeBox(a, b, sP0, sP1, -0.58, yLand, 0, land, C.brickPave);

    // Central sloped brick ramp (ExtrudeGeometry aligned to e06 outward normal + tangent)
    const slope = new THREE.Shape();
    slope.moveTo(land, -0.58);
    slope.lineTo(end, -0.58);
    slope.lineTo(end, foot);
    slope.lineTo(land, yLand);
    const ramp = new THREE.ExtrudeGeometry(slope, { depth: 2 * half, bevelEnabled: false });
    const [ru, rv] = B.edgePt(a, b, mid - half);
    ramp.rotateY(Math.atan2(b[0] - a[0], b[1] - a[1]));
    B.push(ramp.translate(ru, 0, rv), C.brickPave);

    // Flanking brick stairs, concrete cheek walls, outer concrete curbs & tubular steel handrails
    const grade = B.gy(...B.edgePt(a, b, mid, stairEnd + 0.25));
    const stepY = n => yLand + (grade - yLand) * n / steps;
    const curbW = 0.26;

    for (const dir of [-1, 1]) {
      const inner = mid + dir * half;
      const outer = inner + dir * cheek;
      const edgeS = dir < 0 ? sP0 : sP1;
      const curbOut = edgeS + dir * curbW;

      // Solid level-top grey concrete cheek wall flanking the central brick ramp
      B.edgeBox(a, b, inner, outer, -0.58, cheekTop, land - 0.02, end - 0.18, C.concrete);
      barrier(inner, outer, land - 0.02, end - 0.18);

      // Flanking brick stair treads & subtle brick nosings
      for (let k = 1; k < steps; k++) {
        const d = land + k * tread;
        const sy = stepY(k);
        B.edgeBox(a, b, outer, edgeS, -0.58, sy, d - tread, d, C.brickPave);
        B.edgeBox(a, b, outer, edgeS, sy - 0.024, sy, d, d + 0.02, C.brickNose);
      }
      // Low outer concrete stair cheek curb (ground-front.jpg)
      B.edgeBox(a, b, edgeS, curbOut, -0.58, yLand + 0.14, 0.01, stairEnd + 0.04, C.concrete);
      barrier(edgeS, curbOut, 0.01, stairEnd + 0.04);

      // Tubular dark steel handrail helper (slopes linearly from (d0, yA) to (d1, yB))
      const rail = (s, d0, yA, d1, yB, posts, railH = 0.90) => {
        const p = (d, y) => { const [u, v] = B.edgePt(a, b, s, d); return [u, y, v]; };
        for (let k = 0; k < posts; k++) {
          const t = k / (posts - 1);
          const d = d0 + (d1 - d0) * t;
          const y = yA + (yB - yA) * t;
          B.tube(...p(d, y - 0.04), ...p(d, y + railH), 0.024, 6, C.frame);
        }
        B.tube(...p(d0, yA + railH), ...p(d1, yB + railH), 0.030, 6, C.frame);
      };

      // Ramp inner handrail: runs just inside the concrete cheek wall and extends slightly past wall end
      rail(inner - dir * 0.08, land - 0.08, yLand, end + 0.12, foot, 5, 0.92);
      // Outer stair handrail above the outer concrete curb
      rail(edgeS + dir * 0.12, land - 0.08, yLand, stairEnd + 0.04, grade, 3, 0.88);
    }

    // Walkable floor height on brick landing, central brick ramp, and both flanking brick stair flights
    const [x0, z0] = B.toXZ(...a), [x1, z1] = B.toXZ(...b);
    const L6 = edgeLen(6);
    const tx = (x1 - x0) / L6, tz = (z1 - z0) / L6;
    entryFloor = (x, z) => {
      const s = (x - x0) * tx + (z - z0) * tz;
      const d = (x - x0) * tz - (z - z0) * tx;
      if (s < sP0 || s > sP1 || d < 0 || d > end) return -Infinity;
      if (d <= land) return y0 + yLand;
      if (Math.abs(s - mid) <= half) {
        return y0 + yLand + (foot - yLand) * (d - land) / (end - land);
      }
      if (Math.abs(s - mid) >= half + cheek && d <= stairEnd) {
        const k = Math.min(steps - 1, Math.max(1, Math.ceil((d - land) / tread)));
        return y0 + stepY(k);
      }
      return -Infinity;
    };

    // South 1-story flanking lobby wing along e06 (s = 0.6..11.6 m, below hLow; music-ramp.jpg)
    B.addWindowBand(a, b, 1.4, 10.8, 1.05, 3.45, {
      bayW: 2.35, winW: 1.70, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, eyebrow: false, glowBase: 0.45, seed: 11,
    });
  }

  // North 1-story flanking lobby wing along e08 ([2.5,-35.2] -> [-3.6,-45.4], L = 11.88 m, below hLow)
  {
    const [a, b] = edge(8);
    const L = edgeLen(8);
    B.addWindowBand(a, b, 1.4, L - 1.4, 1.05, 3.45, {
      bayW: 2.35, winW: 1.70, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, eyebrow: false, glowBase: 0.45, seed: 17,
    });
  }

  // South & North 1-story lobby wing side walls (e05, e09; L ~ 16.1 m, below hLow; music-ramp.jpg)
  for (const [idx, seed] of [[5, 43], [9, 41]]) {
    const [a, b] = edge(idx);
    const L = edgeLen(idx);
    B.addWindowBand(a, b, 1.6, L - 1.6, 1.05, 3.45, {
      bayW: 2.5, winW: 1.75, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, eyebrow: false, glowBase: 0.44, seed,
    });
  }

  // 1-story auditorium side-aisle courtyard walls (e03, e11; L ~ 14.3 m, below hLow; music-building.jpg)
  for (const [idx, seed] of [[3, 59], [11, 53]]) {
    const [a, b] = edge(idx);
    const L = edgeLen(idx);
    B.addWindowBand(a, b, 1.8, L - 1.8, 1.25, 3.35, {
      bayW: 2.8, winW: 1.65, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, eyebrow: false, glowBase: 0.42, seed,
    });
  }

  // --------------------------------------------------------------------------
  // C. 2-STORY N-S EAST CLASSROOM & PRACTICE BAR (hEast ~ 9.33 m)
  //    Verified from music-building.jpg (south end e01, west faces e02/e12)
  // --------------------------------------------------------------------------
  // South end wing facade (e01: [65.6,-26.1] -> [49.2,-16.5], L = 19.00 m — visible in music-building.jpg)
  {
    const [a, b] = edge(1);
    const L = edgeLen(1);
    const slMid = L * 0.5;
    const sl0 = slMid - 1.70, sl1 = slMid + 1.70;

    // Central stairwell / entrance vertical slot fitted cleanly below hEast (~9.33 m)
    B.edgeBox(a, b, sl0, sl1, 3.15, 4.15, 0.03, 0.16, C.brick);
    B.edgeBox(a, b, sl0 + 0.08, sl1 - 0.08, 4.15, 6.45, 0.03, 0.10, C.glass, 0.50);
    B.edgeBox(a, b, sl0, sl1, 6.45, 7.10, 0.03, 0.16, C.brick);
    B.edgeBox(a, b, sl0 + 0.08, sl1 - 0.08, 7.10, 8.35, 0.03, 0.10, C.glass, 0.46);
    for (const ms of [sl0 + 0.06, sl0 + 1.15, sl1 - 1.15, sl1 - 0.06]) {
      B.edgeBox(a, b, ms - 0.04, ms + 0.04, 3.15, 8.35, 0.07, 0.17, C.whiteFrame);
    }
    B.addCanopyEntrance(a, b, slMid, {
      alcoveW: 3.40, doorW: 2.10, doorH: 2.40, canopyY: 2.92, canopyD: 1.85, canopyT: 0.24,
      landingY: 0.34, landingD: 1.50, steps: 2,
      frameCol: C.whiteFrame, glassCol: C.glass, canopyCol: C.brick, trimCol: C.copingDark,
      brickCol: C.brick, concreteCol: C.concrete, concreteDark: C.concreteDark, doorGlow: 0.60,
    });
    // Flanking punched windows on left & right of south end entry (music-building.jpg)
    for (const [w0, w1, sd] of [[1.4, sl0 - 1.0, 71], [sl1 + 1.0, L - 1.4, 73]]) {
      B.addWindowBand(a, b, w0, w1, 1.55, 3.40, {
        bayW: 2.5, winW: 1.15, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
        sillCol: C.plinth, eyebrow: false, glowBase: 0.45, seed: sd,
      });
      B.addWindowBand(a, b, w0, w1, 5.15, 7.35, {
        bayW: 2.5, winW: 1.15, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
        sillCol: C.plinth, eyebrow: false, glowBase: 0.48, seed: sd + 2,
      });
    }
  }

  // North end wing facade (e13: [15.7,-72.6] -> [32.1,-82.2], L = 19.00 m — fitted cleanly below hEast)
  {
    const [a, b] = edge(13);
    const L = edgeLen(13);
    const sl0 = 2.20, sl1 = 5.60, slMid = (sl0 + sl1) * 0.5;
    B.edgeBox(a, b, sl0, sl1, 3.15, 4.15, 0.03, 0.16, C.brick);
    B.edgeBox(a, b, sl0 + 0.08, sl1 - 0.08, 4.15, 6.45, 0.03, 0.10, C.glass, 0.52);
    B.edgeBox(a, b, sl0, sl1, 6.45, 7.10, 0.03, 0.16, C.brick);
    B.edgeBox(a, b, sl0 + 0.08, sl1 - 0.08, 7.10, 8.35, 0.03, 0.10, C.glass, 0.48);
    for (const ms of [sl0 + 0.06, sl0 + 1.15, sl1 - 1.15, sl1 - 0.06]) {
      B.edgeBox(a, b, ms - 0.04, ms + 0.04, 3.15, 8.35, 0.07, 0.17, C.whiteFrame);
    }
    B.addCanopyEntrance(a, b, slMid, {
      alcoveW: 3.40, doorW: 2.15, doorH: 2.40, canopyY: 2.92, canopyD: 1.90, canopyT: 0.24,
      landingY: 0.34, landingD: 1.55, steps: 2,
      frameCol: C.whiteFrame, glassCol: C.glass, canopyCol: C.stucco, trimCol: C.copingDark,
      brickCol: C.brick, concreteCol: C.concrete, concreteDark: C.concreteDark, doorGlow: 0.62,
    });
    B.addWindowBand(a, b, 6.8, L - 1.1, 1.55, 3.55, {
      bayW: 2.6, winW: 1.45, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.46, eyebrowD: 0.32, seed: 23,
    });
    B.addWindowBand(a, b, 6.8, L - 1.1, 5.10, 7.65, {
      bayW: 2.6, winW: 1.45, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.32, seed: 29,
    });
  }

  // West faces of North & South classroom wings (e12, e02; L ~ 18.5 m — vertical cream piers & 2-story windows in music-building.jpg)
  {
    const [a2, b2] = edge(2);
    const L2 = edgeLen(2);
    // Sheltered SW courtyard entry door tucked near north end of e02 (music-building.jpg)
    B.addCanopyEntrance(a2, b2, L2 - 2.3, {
      alcoveW: 2.80, doorW: 1.90, doorH: 2.35, canopyY: 2.86, canopyD: 1.45, canopyT: 0.22,
      landingY: 0.28, landingD: 1.25, steps: 1,
      frameCol: C.whiteFrame, glassCol: C.glass, canopyCol: C.brick, trimCol: C.copingDark,
      brickCol: C.brick, concreteCol: C.concrete, concreteDark: C.concreteDark, handrails: false, doorGlow: 0.56,
    });
    B.addWindowBand(a2, b2, 1.2, L2 - 4.4, 1.45, 3.65, {
      bayW: 2.4, winW: 1.55, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, pierCol: C.stucco, eyebrow: false, glowBase: 0.46, seed: 61,
    });
    B.addWindowBand(a2, b2, 1.2, L2 - 4.4, 5.05, 7.65, {
      bayW: 2.4, winW: 1.55, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, pierCol: C.stucco, eyebrow: false, glowBase: 0.48, seed: 67,
    });

    const [a12, b12] = edge(12);
    const L12 = edgeLen(12);
    B.addCanopyEntrance(a12, b12, 2.9, {
      alcoveW: 3.00, doorW: 1.95, doorH: 2.38, canopyY: 2.88, canopyD: 1.55, canopyT: 0.22,
      landingY: 0.30, landingD: 1.35, steps: 2,
      frameCol: C.whiteFrame, glassCol: C.glass, canopyCol: C.stucco, trimCol: C.copingDark,
      brickCol: C.brick, concreteCol: C.concrete, concreteDark: C.concreteDark, doorGlow: 0.58,
    });
    B.addWindowBand(a12, b12, 5.4, L12 - 1.1, 1.45, 3.65, {
      bayW: 2.4, winW: 1.55, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, pierCol: C.stucco, eyebrow: false, glowBase: 0.46, seed: 31,
    });
    B.addWindowBand(a12, b12, 5.4, L12 - 1.1, 5.05, 7.65, {
      bayW: 2.4, winW: 1.55, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, pierCol: C.stucco, eyebrow: false, glowBase: 0.48, seed: 37,
    });
  }

  // East faces of East classroom bar facing Music Annex (e00: 25.74 m, e14: 39.60 m; keep Annex bridge junction clean)
  {
    const [a0, b0] = edge(0);
    const L0 = edgeLen(0);
    B.addWindowBand(a0, b0, 1.8, L0 - 1.2, 1.50, 3.60, {
      bayW: 2.7, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.46, eyebrowD: 0.30, seed: 79,
    });
    B.addWindowBand(a0, b0, 1.8, L0 - 1.2, 5.05, 7.65, {
      bayW: 2.7, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.30, seed: 83,
    });

    const [a14, b14] = edge(14);
    const L14 = edgeLen(14);
    const sCleanEnd = L14 - 5.0; // stop cleanly before Music Annex bridge junction
    B.addWindowBand(a14, b14, 1.4, sCleanEnd - 0.8, 1.50, 3.60, {
      bayW: 2.7, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.46, eyebrowD: 0.30, seed: 89,
    });
    B.addWindowBand(a14, b14, 1.4, sCleanEnd - 0.8, 5.05, 7.65, {
      bayW: 2.7, winW: 1.50, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, glowBase: 0.48, eyebrowD: 0.30, seed: 97,
    });
  }

  const mesh = B.finalize(outerW);
  mesh.userData.collide.push(...barriers);
  mesh.userData.floorAt = entryFloor;
  B.walk.install(mesh);
  return mesh;
}

// ============================================================================
// 2. MUSIC ANNEX (OSM w25790802, joined east of Music Building)
//    Verified against music-building.jpg & USGS 3DEP LiDAR:
//    - North rehearsal hall: shallow hipped roof (eave ~8.55 m -> ridge ~9.40 m), clean cream stucco
//    - South 2-story wing (~8.10 m) with recessed upper court notch (~5.15 m)
//    - Far-south 1-story wing (~4.30 m)
//    - Enclosed connector bridge (~7.65 m) + small terracotta-roofed utility shed north of bridge
// ============================================================================
export function musicAnnex({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  const outerW = normalizeRing(building?.rings?.[0], DEFAULT_ANNEX_RING);
  const ox = 65.0;
  const oz = -65.0;
  const y0 = building?.base ?? (heightAt ? heightAt(ox, oz) : 0);

  const B = makeBuilder({ THREE, ox, oz, y0, heightAt, paint, mergeGeometries, material });
  let ringUV = outerW.map(B.toUV);
  if (signedArea2D(ringUV) < 0) ringUV = [...ringUV].reverse();

  const C = {
    stucco: '#e6e2d8',       // clean warm cream-white stucco (music-building.jpg)
    plinth: '#cbc5b8',       // concrete base plinth
    roof: '#ada79d',         // light warm-grey roof membrane & hipped roof
    roofTrim: '#cfc9bc',     // light parapet coping
    tile: '#a25642',         // terracotta pitched roof on small utility shed north of bridge
    frame: '#343e47',        // dark aluminum window frames
    whiteFrame: '#f0ece2',   // light window/door frames
    glass: '#3b5062',        // architectural glazing
    eyebrow: '#dad4c8',
  };

  // USGS LiDAR-measured elevations converted to local y above y0 (~0.088 m)
  const hFarSouth = 4.30 - y0;  // 1-story far-south wing (~4.21 m)
  const hNotch = 5.15 - y0;     // recessed upper courtyard notch in south wing (~5.06 m)
  const hBridge = 7.65 - y0;    // enclosed connector bridge (~7.56 m)
  const hSouth = 8.10 - y0;     // 2-story south wing (~8.01 m)
  const hEave = 8.55 - y0;      // main north rehearsal hall eave (~8.46 m)
  const hRidge = 9.40 - y0;     // main north rehearsal hall hipped ridge (~9.31 m)

  // 1. Exact 16-vertex 1-story base up to hFarSouth + continuous perimeter concrete plinth
  B.prismUV(ringUV, -0.60, hFarSouth, C.stucco);
  const outerPlinth = offsetPoly(ringUV, -0.04);
  B.ringBand(outerPlinth, ringUV, -0.60, 0.52, C.plinth, { top: true, inner: false, outer: true });

  // 2. Far-south 1-story wing cap (u = -13.59..4.52, v = 23.43..30.07)
  B.addFlatCap(-13.59, 4.52, 23.43, 30.07, hFarSouth + 0.24, 0.24, 0.24, C.stucco, C.roof, C.roofTrim);

  // 3. South 2-story wing (u = -13.60..12.88, v = 7.95..23.52) with recessed upper court notch
  //    Lower notch floor (u = -13.60..-4.60, v = 15.60..23.52) rises to hNotch
  B.box(-13.60, -4.60, hFarSouth, hNotch, 15.60, 23.52, C.stucco);
  B.addFlatCap(-13.60, -4.60, 15.60, 23.52, hNotch + 0.20, 0.20, 0.22, C.stucco, C.roof, C.roofTrim);
  //    Full-height seamless L-shaped south 2-story wing wrapping around the upper court notch
  const southL = [
    [-13.60, 7.95], [-9.15, 7.95], [-9.15, 9.20], [12.88, 9.20],
    [12.86, 23.52], [-4.60, 23.52], [-4.60, 15.60], [-13.60, 15.60],
  ];
  const southLIn = offsetPoly(southL, 0.26);
  const southLOutT = offsetPoly(southL, -0.04);
  const southLInT = offsetPoly(southL, 0.28);
  B.prismUV(southL, hFarSouth, hSouth - 0.30, C.stucco);
  B.prismUV(southLIn, hSouth - 0.32, hSouth - 0.26, C.roof);
  B.ringBand(southL, southLIn, hSouth - 0.30, hSouth, C.stucco, { top: false, inner: true, outer: true });
  B.ringBand(southLOutT, southLInT, hSouth, hSouth + 0.08, C.roofTrim, { top: true, bottom: true, inner: true, outer: true });
  //    Two small upper windows looking south into the recessed court notch (visible in music-building.jpg)
  for (const wu of [-10.8, -7.8]) {
    B.box(wu, wu + 1.65, hNotch + 0.70, hSouth - 0.75, 15.60, 15.68, C.whiteFrame);
    B.box(wu + 0.08, wu + 1.57, hNotch + 0.78, hSouth - 0.83, 15.66, 15.72, C.glass, 0.42);
  }

  // 4. Enclosed 2-story connector bridge to Music Building (u = -19.43..-9.15, v = 4.18..7.97)
  B.box(-19.43, -9.15, hFarSouth, hBridge - 0.24, 4.18, 7.97, C.stucco);
  B.addFlatCap(-19.43, -9.15, 4.18, 7.97, hBridge, 0.24, 0.22, C.stucco, C.roof, C.roofTrim);

  // 5. Small terracotta-roofed utility shed tucked north of connector bridge (v01..v04 notch, music-building.jpg)
  B.hipRoof(-13.78, -10.94, 1.67, 4.24, hFarSouth, hFarSouth + 0.85, 0.6, C.tile);

  // 6. Main North Rehearsal Hall (u = -9.16..13.84, v = -32.26..9.22) with shallow hipped roof (music-building.jpg & LiDAR)
  B.box(-9.16, 13.84, hFarSouth, hEave, -32.26, 9.22, C.stucco);
  B.box(-9.26, 13.94, hEave - 0.14, hEave + 0.04, -32.36, 9.32, C.roofTrim);
  B.hipRoof(-9.22, 13.90, -32.32, 9.28, hEave + 0.02, hRidge, 8.8, C.roof);

  // Subtle architectural openings on South/West Annex courtyard faces (music-building.jpg) and clean understated East/North walls
  const edge = i => [ringUV[i], ringUV[(i + 1) % ringUV.length]];
  const edgeLen = i => {
    const [a, b] = edge(i);
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };
  // West face of South wing (e13: L = 22.02 m) — modest punched studio windows seen in music-building.jpg
  {
    const [a, b] = edge(13);
    const L = edgeLen(13);
    B.addWindowBand(a, b, 2.2, L - 8.0, 1.35, 3.05, {
      bayW: 3.4, winW: 1.55, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, eyebrow: false, glowBase: 0.42, seed: 173,
    });
    B.addWindowBand(a, b, L - 7.5, L - 1.4, 5.10, 6.75, {
      bayW: 3.0, winW: 1.45, frameCol: C.whiteFrame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, eyebrow: false, glowBase: 0.42, seed: 177,
    });
  }
  // Subtle understated service/practice openings on unseen East (e07) & North (e06) faces of rehearsal hall
  {
    const [a6, b6] = edge(6);
    B.addWindowBand(a6, b6, 3.5, edgeLen(6) - 3.5, 5.40, 7.00, {
      bayW: 4.0, winW: 1.80, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, eyebrow: false, glowBase: 0.35, seed: 113,
    });
    const [a7, b7] = edge(7);
    B.addWindowBand(a7, b7, 4.0, edgeLen(7) - 4.0, 5.40, 7.00, {
      bayW: 4.6, winW: 1.80, frameCol: C.frame, glassCol: C.glass, shadeCol: C.eyebrow,
      sillCol: C.plinth, eyebrow: false, glowBase: 0.35, seed: 127,
    });
  }

  return B.finalize(outerW);
}
