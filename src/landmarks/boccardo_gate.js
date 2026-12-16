// landmarks/boccardo_gate.js: San José State University — Boccardo Gate at 4th & San Carlos.
//
// Standalone campus monument at the 4th Street mouth of Paseo de San Carlos:
//   Center: (-226.0, 232.6), aligned to the Paseo ENE axis (theta = atan2(-99.9, 169.0) = -0.5339 rad).
//   Local frame: +u = ENE along Paseo de San Carlos, +v = SSE perpendicular across Paseo.
//   Features (from ground-level SJSU reference photos):
//   - Two ~9.6 m central precast towers flanking a 5.1 m clear pedestrian gateway, with concrete plinths,
//     red-brick pedestals + green-and-tan diamond ceramic tile medallions, smooth cream inscription bands,
//     grooved cream-tan shafts with 3 tiers of twin vertical dark slit vents, glowing arched upper lantern
//     windows with mullions on all 4 sides, and overhanging dark-bronze pyramidal hipped roofs.
//   - Two walkable outer semicircular pedestrian side arches with sloped cream spandrels, recessed-tone
//     archivolts, and proud sloped stone copings connecting the main towers to two ~4.7 m outer end piers.
//   - Terracotta-brick entry apron and 5 slim yellow bollards on the 4th St (-u) side.
//   - 4 collision rings (2 main towers + 2 outer end piers) keeping the central gateway & both side arches walkable.
//   Single merged BufferGeometry (1 draw call, <= 6,000 triangles).

export default function boccardoGate({ THREE, heightAt, palette, paint, mergeGeometries, material }) {
  const CX = -226.0;
  const CZ = 232.6;
  const THETA = Math.atan2(-99.9, 169.0); // -0.5339 rad (-30.59 deg, Paseo ENE axis)
  const COS = Math.cos(THETA);
  const SIN = Math.sin(THETA);
  const y0 = heightAt(CX, CZ);

  // Maps local (u, v) to world [x, z], matching mesh.rotation.y = -THETA
  const toWorld = (u, v) => [CX + u * COS - v * SIN, CZ + u * SIN + v * COS];
  const groundAt = (u, v) => {
    const [x, z] = toWorld(u, v);
    return heightAt(x, z) - y0;
  };

  // Palette matched to SJSU Boccardo Gate ground photos & Swenson Gate (uchida_hall.js)
  const C = {
    concrete: '#c6c1b7',      // grey concrete base plinth & pedestal cap molding
    brick: '#a24d37',         // red-brick pedestal (matches Swenson Gate pBrick)
    tileTan: '#e0d6bf',       // ceramic diamond tile outer (matches Swenson Gate pTile)
    tileGreen: '#3d6d5c',     // ceramic diamond tile green center & accents (pTileIn)
    stucco: '#ece3cf',        // warm cream-tan precast concrete shaft & spandrels (pStucco)
    stuccoShade: '#ded2ba',   // recessed panel frames, archivolts, coping reveals
    trim: '#f3ede0',          // projecting cornice bands & sloped stone coping caps
    groove: '#6e6357',        // horizontal rustication grooves & vertical joints
    slotDark: '#26221e',      // dark recessed vertical slit vents
    glass: '#3b4e5c',         // arched upper lantern glass (glows warmly at night)
    mullion: '#2c2926',       // dark bronze window frames & mullions
    roofDark: '#44362d',      // overhanging dark-bronze/charcoal pyramidal hipped roof
    roofEave: '#342a23',      // deep dark roof soffit / fascia
    apronBrick: '#b96443',    // warm terracotta-brick tile entry apron on 4th St side
    apronEdge: palette?.paving || '#d4cec2',
    bollardYellow: '#e8ca4e', // yellow entry bollards on 4th St side
    bollardBase: '#4b4742',   // dark bollard base collar
    plaqueBronze: '#524032',  // bronze commemorative wall plaque (no seal/trademark)
    uplightWarm: '#ffdfa0',   // warm architectural night uplight strip
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    parts.push(paint(geo, col, glow));
  };

  // Axis-aligned box in local (u, y, v)
  const box = (u0, u1, yA, yB, v0, v1, col, glow = 0) => {
    const a0 = Math.min(u0, u1), a1 = Math.max(u0, u1);
    const b0 = Math.min(yA, yB), b1 = Math.max(yA, yB);
    const c0 = Math.min(v0, v1), c1 = Math.max(v0, v1);
    if (a1 - a0 < 1e-3 || b1 - b0 < 1e-3 || c1 - c0 < 1e-3) return;
    push(
      new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2),
      col,
      glow
    );
  };

  // Thin proud panel on a vertical face ('N' = -v, 'S' = +v, 'W' = -u, 'E' = +u)
  const onFace = (face, p, a0, a1, yA, yB, proud, col, glow = 0) => {
    if (face === 'N') box(a0, a1, yA, yB, p - proud, p + 0.015, col, glow);
    else if (face === 'S') box(a0, a1, yA, yB, p - 0.015, p + proud, col, glow);
    else if (face === 'W') box(p - proud, p + 0.015, yA, yB, a0, a1, col, glow);
    else box(p - 0.015, p + proud, yA, yB, a0, a1, col, glow);
  };

  const cyl = (u, v, rTop, rBot, yA, yB, seg, col, rot = 0, glow = 0) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, yB - yA, seg, 1);
    if (rot) g.rotateY(rot);
    push(g.translate(u, (yA + yB) / 2, v), col, glow);
  };

  // Green-and-tan diamond ceramic tile medallion (matched to Boccardo & Swenson Gate photos)
  function diamondMedallion(face, p, u, v, yMid) {
    const place = (w, off, da, dy, col) => {
      const g = new THREE.BoxGeometry(w, w, 0.036).rotateZ(Math.PI / 4);
      if (face === 'N' || face === 'S') {
        g.translate(u + da, yMid + dy, p + (face === 'N' ? -off : off));
      } else {
        g.rotateY(Math.PI / 2).translate(p + (face === 'W' ? -off : off), yMid + dy, v + da);
      }
      push(g, col);
    };
    // Outer tan diamond + center green diamond + 4 small green compass corner tiles
    place(0.46, 0.022, 0, 0, C.tileTan);
    place(0.20, 0.038, 0, 0, C.tileGreen);
    const d = 0.27;
    place(0.13, 0.028, -d, 0, C.tileGreen);
    place(0.13, 0.028, d, 0, C.tileGreen);
    place(0.13, 0.028, 0, -d, C.tileGreen);
    place(0.13, 0.028, 0, d, C.tileGreen);
  }

  // Horizontal rustication groove band wrapping around all 4 sides of a shaft
  function grooveBand(u0, u1, v0, v1, yMid, h = 0.042, proud = 0.016) {
    box(u0 - proud, u1 + proud, yMid - h / 2, yMid + h / 2, v0 - proud, v1 + proud, C.groove);
  }

  // Subtle recessed-look inscription frame on the cream band (no official seal or text)
  function inscriptionFrame(face, p, aMid, span, y0f, y1f) {
    const half = span / 2;
    onFace(face, p, aMid - half, aMid + half, y0f, y1f, 0.018, C.stuccoShade);
    onFace(face, p, aMid - half + 0.07, aMid + half - 0.07, y0f + 0.07, y1f - 0.07, 0.028, C.stucco);
    // Thin ruled inscription shadow lines
    const ym = (y0f + y1f) / 2;
    onFace(face, p, aMid - half + 0.16, aMid + half - 0.16, ym + 0.08, ym + 0.115, 0.034, C.groove);
    onFace(face, p, aMid - half + 0.24, aMid + half - 0.24, ym - 0.115, ym - 0.08, 0.034, C.groove);
  }

  // Tall semicircular-arched glowing lantern window with mullions on one tower face
  function lanternWindow(face, p, aMid) {
    const halfW = 0.50;
    const frameW = 0.56;
    const yBot = 7.18;
    const ySpring = 8.10;
    const yTop = ySpring + halfW; // 8.60

    // Sill & outer dark frame
    onFace(face, p, aMid - frameW - 0.04, aMid + frameW + 0.04, 7.10, yBot, 0.075, C.trim);
    onFace(face, p, aMid - frameW, aMid + frameW, yBot, ySpring, 0.032, C.mullion);

    // Outer frame arch semicircle
    const fArch = new THREE.CylinderGeometry(frameW, frameW, 0.044, 10, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
    if (face === 'N' || face === 'S') fArch.translate(aMid, ySpring, p + (face === 'N' ? -0.02 : 0.02));
    else fArch.rotateY(Math.PI / 2).translate(p + (face === 'W' ? -0.02 : 0.02), ySpring, aMid);
    push(fArch, C.mullion);

    // Glowing glass rectangle + arched glass crown (lights up warmly at night!)
    onFace(face, p, aMid - halfW, aMid + halfW, yBot + 0.03, ySpring, 0.048, C.glass, 0.85);
    const gArch = new THREE.CylinderGeometry(halfW, halfW, 0.056, 10, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
    if (face === 'N' || face === 'S') gArch.translate(aMid, ySpring, p + (face === 'N' ? -0.028 : 0.028));
    else gArch.rotateY(Math.PI / 2).translate(p + (face === 'W' ? -0.028 : 0.028), ySpring, aMid);
    push(gArch, C.glass, 0.85);

    // Crisp vertical center mullion + 2 horizontal transoms
    onFace(face, p, aMid - 0.026, aMid + 0.026, yBot, yTop + 0.01, 0.068, C.mullion);
    onFace(face, p, aMid - halfW - 0.02, aMid + halfW + 0.02, 7.62, 7.67, 0.068, C.mullion);
    onFace(face, p, aMid - halfW - 0.02, aMid + halfW + 0.02, ySpring - 0.025, ySpring + 0.025, 0.068, C.mullion);
  }

  // =========================================================================
  // 1. TERRACOTTA-BRICK ENTRY APRON & 5 YELLOW BOLLARDS (4th St side, -u)
  //    Top at y = 0.10 clears subtle south terrain rise (dy ~ +0.072 m); bottom sunk to -0.22 m.
  // =========================================================================
  box(-5.05, 1.45, -0.22, 0.085, -10.05, 10.05, C.apronEdge);
  box(-4.80, 1.20, 0.085, 0.102, -9.80, 9.80, C.apronBrick);

  for (const bv of [-7.2, -3.6, 0, 3.6, 7.2]) {
    const bu = -4.2;
    const baseY = Math.max(groundAt(bu, bv), 0.10);
    cyl(bu, bv, 0.105, 0.115, baseY - 0.04, baseY + 0.06, 8, C.bollardBase);
    cyl(bu, bv, 0.080, 0.084, baseY + 0.06, baseY + 0.87, 8, C.bollardYellow);
    const dome = new THREE.SphereGeometry(0.080, 7, 4).translate(bu, baseY + 0.87, bv);
    push(dome, C.bollardYellow);
  }

  // =========================================================================
  // 2. TWO TALL MAIN TOWERS (v = -3.7 and v = +3.7, 2.3 m x 2.3 m, ~9.85 m tall)
  // =========================================================================
  function buildMainTower(vc, sideSign) {
    // sideSign: -1 = north tower (arch on 'N' face), +1 = south tower (arch on 'S' face)
    const hw = 1.15;
    const u0 = -hw, u1 = hw, v0 = vc - hw, v1 = vc + hw;
    const archFace = sideSign < 0 ? 'N' : 'S';
    const innerFace = sideSign < 0 ? 'S' : 'N';

    // Concrete base plinth (sunk -0.60 m below ground)
    box(u0 - 0.12, u1 + 0.12, -0.60, 0.28, v0 - 0.12, v1 + 0.12, C.concrete);

    // Subtle warm uplight grazing bars on West & East plinth edges
    box(u0 - 0.10, u0 - 0.04, 0.275, 0.305, v0 + 0.25, v1 - 0.25, C.uplightWarm, 0.85);
    box(u1 + 0.04, u1 + 0.10, 0.275, 0.305, v0 + 0.25, v1 - 0.25, C.uplightWarm, 0.85);

    // Red-brick pedestal + green-and-tan diamond ceramic tile medallions on all 4 faces
    const hb = 1.17;
    box(-hb, hb, 0.28, 1.95, vc - hb, vc + hb, C.brick);
    for (const [f, p] of [['W', -hb], ['E', hb], ['N', vc - hb], ['S', vc + hb]]) {
      diamondMedallion(f, p, 0, vc, 1.12);
    }

    // Grey concrete pedestal cap molding
    box(-1.23, 1.23, 1.95, 2.08, vc - 1.23, vc + 1.23, C.concrete);
    box(-1.18, 1.18, 2.08, 2.13, vc - 1.18, vc + 1.18, C.trim);

    // Smooth cream inscription band (y = 2.13..3.15)
    box(u0, u1, 2.13, 3.15, v0, v1, C.stucco);
    inscriptionFrame('W', u0, vc, 1.76, 2.28, 2.98);
    inscriptionFrame('E', u1, vc, 1.76, 2.28, 2.98);
    // Small dark bronze commemorative plaque on inner walkway face (observed in photo #1)
    onFace(innerFace, innerFace === 'N' ? v0 : v1, -0.28, 0.28, 2.22, 2.94, 0.032, C.plaqueBronze);

    // Grooved warm cream-tan precast shaft (y = 3.15..6.85)
    box(u0, u1, 3.15, 6.85, v0, v1, C.stucco);
    for (const gy of [3.15, 3.92, 4.56, 5.26, 5.92, 6.62]) {
      grooveBand(u0, u1, v0, v1, gy);
    }

    // Twin pairs of dark recessed vertical slit slots on every face (3 tiers; top tier clears side arch)
    const slitTiers = [
      [3.38, 3.76],
      [4.72, 5.10],
      [6.14, 6.52],
    ];
    for (const [f, p] of [['W', u0], ['E', u1], ['N', v0], ['S', v1]]) {
      const aMid = f === 'N' || f === 'S' ? 0 : vc;
      for (let t = 0; t < slitTiers.length; t++) {
        // On the outer face joined by the sloping arch (top at y = 6.10), only top tier sits above the arch
        if (f === archFace && t < 2) continue;
        const [sy0, sy1] = slitTiers[t];
        for (const off of [-0.34, 0.34]) {
          onFace(f, p, aMid + off - 0.065, aMid + off + 0.065, sy0, sy1, 0.038, C.slotDark);
        }
      }
    }

    // Projecting lantern cornice band (y = 6.85..7.10)
    box(u0 - 0.06, u1 + 0.06, 6.82, 6.88, v0 - 0.06, v1 + 0.06, C.groove);
    box(u0 - 0.12, u1 + 0.12, 6.88, 7.10, v0 - 0.12, v1 + 0.12, C.trim);

    // Upper lantern story (y = 7.10..8.85) with arched glowing windows on all 4 sides
    const hl = 1.10;
    box(-hl, hl, 7.10, 8.85, vc - hl, vc + hl, C.stucco);
    grooveBand(-hl, hl, vc - hl, vc + hl, 8.10, 0.036, 0.014);
    for (const [f, p] of [['W', -hl], ['E', hl], ['N', vc - hl], ['S', vc + hl]]) {
      lanternWindow(f, p, f === 'N' || f === 'S' ? 0 : vc);
    }

    // Upper cornice & overhanging dark-bronze/charcoal pyramidal hipped roof (y = 8.85..9.92)
    box(-1.22, 1.22, 8.85, 8.97, vc - 1.22, vc + 1.22, C.trim);
    box(-1.44, 1.44, 8.95, 9.12, vc - 1.44, vc + 1.44, C.roofEave);
    cyl(0, vc, 0.14, 1.46 * Math.SQRT2, 9.12, 9.85, 4, C.roofDark, Math.PI / 4);
    box(-0.16, 0.16, 9.85, 9.93, vc - 0.16, vc + 0.16, C.roofEave);
  }

  buildMainTower(-3.7, -1);
  buildMainTower(3.7, 1);

  // =========================================================================
  // 3. TWO OUTER PEDESTRIAN SIDE ARCHES (|v| = 4.85..8.35, clear span 3.5 m, peak 3.7 m)
  // =========================================================================
  function buildSideArch(sideSign) {
    // sideSign: +1 = south wing (+v: 4.85 -> 8.35), -1 = north wing (-v: -4.85 -> -8.35)
    const span = 3.50;
    const R = 1.75;
    const ySpring = 1.95; // crown at 1.95 + 1.75 = 3.70 m (completely walkable)
    const yInnerTop = 6.10;
    const yOuterTop = 4.30;
    const thick = 1.30;

    // Curved spandrel wall profile in (s, y) where s = 0 at main tower, s = 3.50 at outer pier
    const wallShape = new THREE.Shape();
    wallShape.moveTo(-0.08, ySpring);
    wallShape.lineTo(0, ySpring);
    wallShape.absarc(R, ySpring, R, Math.PI, 0, true);
    wallShape.lineTo(span + 0.08, ySpring);
    wallShape.lineTo(span + 0.08, yOuterTop);
    wallShape.lineTo(-0.08, yInnerTop);
    wallShape.closePath();

    const orientWing = geo => {
      geo.translate(0, 0, -thick / 2);
      if (sideSign > 0) {
        geo.rotateY(-Math.PI / 2); // (x, y, z) -> (-z, y, x): +x maps to +v
        geo.translate(0, 0, 4.85);
      } else {
        geo.rotateY(Math.PI / 2);  // (x, y, z) -> (z, y, -x): +x maps to -v
        geo.translate(0, 0, -4.85);
      }
      return geo;
    };

    const wallGeo = orientWing(new THREE.ExtrudeGeometry(wallShape, { depth: thick, bevelEnabled: false, curveSegments: 14 }));
    push(wallGeo, C.stucco);

    // Subtle recessed-tone curved archivolt trim ring proud of West & East arch faces
    const archBand = new THREE.Shape();
    archBand.absarc(R, ySpring, R + 0.22, Math.PI, 0, true);
    archBand.lineTo(span, ySpring);
    archBand.absarc(R, ySpring, R, 0, Math.PI, false);
    archBand.closePath();
    const bandThick = thick + 0.06;
    const bandGeo = new THREE.ExtrudeGeometry(archBand, { depth: bandThick, bevelEnabled: false, curveSegments: 14 });
    bandGeo.translate(0, 0, -bandThick / 2);
    if (sideSign > 0) {
      bandGeo.rotateY(-Math.PI / 2).translate(0, 0, 4.85);
    } else {
      bandGeo.rotateY(Math.PI / 2).translate(0, 0, -4.85);
    }
    push(bandGeo, C.stuccoShade);

    // Vertical center spandrel joint & horizontal springing accent lines (observed in photo #1)
    const vMid = sideSign * (4.85 + R);
    for (const [f, p] of [['W', -thick / 2], ['E', thick / 2]]) {
      onFace(f, p, vMid - 0.022, vMid + 0.022, ySpring + R + 0.22, (yInnerTop + yOuterTop) / 2 - 0.04, 0.022, C.groove);
    }

    // Proud sloped stone coping cap + under-fascia running from main tower (y = 6.10) to outer pier (y = 4.30)
    const dv = span + 0.16;
    const dy = yInnerTop - yOuterTop;
    const len = Math.hypot(dv, dy);
    const tilt = Math.atan2(dy, dv) * sideSign; // +tilt lowers +z end; -tilt lowers -z end
    const yMid = (yInnerTop + yOuterTop) / 2;

    const coping = new THREE.BoxGeometry(thick + 0.26, 0.18, len + 0.04);
    coping.rotateX(tilt);
    coping.translate(0, yMid + 0.09, vMid);
    push(coping, C.trim);

    const fascia = new THREE.BoxGeometry(thick + 0.14, 0.08, len + 0.02);
    fascia.rotateX(tilt);
    fascia.translate(0, yMid - 0.03, vMid);
    push(fascia, C.stuccoShade);
  }

  buildSideArch(-1);
  buildSideArch(1);

  // =========================================================================
  // 4. TWO SHORTER OUTER END PIERS (v = -9.15 and v = +9.15, 2.1 m x 1.6 m, ~4.72 m tall)
  // =========================================================================
  function buildOuterPier(vc, sideSign) {
    const hu = 1.05; // 2.10 m depth along Paseo
    const hv = 0.80; // 1.60 m width across Paseo (|v| = 8.35..9.95)
    const u0 = -hu, u1 = hu, v0 = vc - hv, v1 = vc + hv;
    const outerFace = sideSign < 0 ? 'N' : 'S';

    // Concrete plinth base (sunk -0.60 m below ground)
    box(u0 - 0.10, u1 + 0.10, -0.60, 0.28, v0 - 0.10, v1 + 0.10, C.concrete);

    // Red-brick pedestal + diamond ceramic tile medallions on exposed faces (W, E, outer)
    box(u0 - 0.02, u1 + 0.02, 0.28, 1.95, v0 - 0.02, v1 + 0.02, C.brick);
    diamondMedallion('W', u0 - 0.02, 0, vc, 1.12);
    diamondMedallion('E', u1 + 0.02, 0, vc, 1.12);
    diamondMedallion(outerFace, outerFace === 'N' ? v0 - 0.02 : v1 + 0.02, 0, vc, 1.12);

    // Concrete cap molding
    box(u0 - 0.07, u1 + 0.07, 1.95, 2.07, v0 - 0.07, v1 + 0.07, C.concrete);

    // Smooth cream inscription band (y = 2.07..3.10) + upper cream shaft (y = 3.10..4.35)
    box(u0, u1, 2.07, 4.35, v0, v1, C.stucco);
    inscriptionFrame('W', u0, vc, 1.18, 2.24, 2.94);
    inscriptionFrame('E', u1, vc, 1.18, 2.24, 2.94);
    grooveBand(u0, u1, v0, v1, 3.10);
    grooveBand(u0, u1, v0, v1, 3.92);

    // Dark vertical slit vents (single central slit on narrow W/E faces, twin slits on wider outer face — photo #1)
    onFace('W', u0, vc - 0.065, vc + 0.065, 3.32, 3.72, 0.036, C.slotDark);
    onFace('E', u1, vc - 0.065, vc + 0.065, 3.32, 3.72, 0.036, C.slotDark);
    for (const off of [-0.30, 0.30]) {
      onFace(outerFace, outerFace === 'N' ? v0 : v1, off - 0.065, off + 0.065, 3.32, 3.72, 0.036, C.slotDark);
    }

    // Projecting stone cornice + overhanging dark-bronze cap (y = 4.35..4.76)
    box(u0 - 0.08, u1 + 0.08, 4.35, 4.50, v0 - 0.08, v1 + 0.08, C.trim);
    box(u0 - 0.14, u1 + 0.14, 4.50, 4.62, v0 - 0.14, v1 + 0.14, C.roofEave);
    box(u0 - 0.08, u1 + 0.08, 4.62, 4.74, v0 - 0.08, v1 + 0.08, C.roofDark);
  }

  buildOuterPier(-9.15, -1);
  buildOuterPier(9.15, 1);

  // =========================================================================
  // 5. MERGE INTO ONE NON-INDEXED MESH (1 DRAW CALL) & 4 PIER COLLISION RINGS
  // =========================================================================
  const clean = parts.map(g => {
    const ni = g.index ? g.toNonIndexed() : g;
    if (ni.attributes.uv) ni.deleteAttribute('uv');
    if (ni.attributes.normal) ni.deleteAttribute('normal');
    return ni;
  });
  const geo = mergeGeometries(clean, false);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(CX, y0, CZ);
  mesh.rotation.y = -THETA;

  // 4 rectangular world-coordinate collision rings (2 main towers + 2 outer end piers)
  // Leaves the ~4.9 m central gateway AND both ~3.3 m side arches completely walkable!
  const rectRing = (u0, u1, v0, v1) => [
    toWorld(u0, v0),
    toWorld(u1, v0),
    toWorld(u1, v1),
    toWorld(u0, v1),
  ];
  mesh.userData.collide = [
    rectRing(-1.25, 1.25, -4.95, -2.45),   // North main tower
    rectRing(-1.25, 1.25, 2.45, 4.95),     // South main tower
    rectRing(-1.15, 1.15, -10.05, -8.25),  // North outer end pier
    rectRing(-1.15, 1.15, 8.25, 10.05),    // South outer end pier
  ];

  return mesh;
}
