// landmarks/paseo_fountain.js: San José State University — 7th Street Plaza / Paseo de San Carlos Fountain.
//
// Standalone campus monument at the 7th Street Plaza palm court between Student Union & PCU Event Center:
//   Center: (39.0, 74.3), aligned to the Paseo ENE axis (theta = atan2(-99.9, 169.0) = -0.5339 rad).
//   Local frame: +u = ENE along Paseo de San Carlos, +v = SSE perpendicular across Paseo.
//   Features (from ground-level SJSU reference photos):
//   - Flush 8.4 m x 8.4 m light-stone plaza surround pad with recessed 4.5 m x 4.5 m dark wet-granite
//     splash basin and shimmering teal-slate water surface.
//   - Central sculpted dark bronze-stone tapered pedestal with 8 vertical relief flutes/ribs over a
//     square dark plinth base and subtle underwater warm night uplights.
//   - Wide flared curved stone overflow bowl with turquoise water basin and 8 cascading pale-blue/white
//     water-stream ribbons falling into splash foam rings in the shallow pool.
//   - Iconic glossy dark polished granite sphere perched cleanly atop the center of the bowl.
//   - Square ring of 12 low square granite seat blocks (3 per side with open corners).
//   - 6 cream-beige spherical concrete bollards placed around the outer plaza perimeter.
//   - Single 2.6 m x 2.6 m central collision ring so players can walk right up to the seat blocks.
//   Single merged BufferGeometry (1 draw call, <= 6,000 triangles).

export default function paseoFountain({ THREE, heightAt, palette, paint, mergeGeometries, material }) {
  const CX = 39.0;
  const CZ = 74.3;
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

  // Palette matched to SJSU 7th Street Plaza / Paseo de San Carlos Fountain photos
  const C = {
    plazaLight: palette?.paving || '#d2ccc0', // light warm-grey stone plaza surround
    plazaTrim: '#bbb4a6',                     // outer plaza border trim
    poolDark: '#2c3135',                      // wet dark-granite splash basin floor
    poolRim: '#4a4f54',                       // wet honed granite splash rim
    waterPool: '#376270',                     // shimmering teal-slate shallow splash pool
    waterBowl: '#4d8da0',                     // turquoise overflow bowl water
    waterStream: '#cde7f0',                   // cascading pale-blue/white water ribbons & foam
    bronzeDark: '#3c2f24',                    // dark plinth base & recessed neck collar
    bronzeMid: '#584636',                     // weathered bronze-stone tapered pedestal body
    bronzeFlute: '#765f49',                   // sculpted warm vertical relief flutes
    bowlStone: '#6a5948',                     // flared stone/bronze overflow bowl
    bowlLip: '#7d6a56',                       // highlighted bowl rim lip
    sphereGranite: '#1c2127',                 // iconic dark polished granite sphere
    seatSide: '#9e978d',                      // square granite seat block sides
    seatTop: '#b9b2a8',                       // honed light warm-grey seat block top
    bollardCream: '#dfd4be',                  // cream-beige spherical concrete bollards
    bollardBase: '#8a8275',                   // recessed base collar under spherical bollards
    uplightWarm: '#ffdfa0',                   // subtle underwater night accent uplights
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

  // Tapered segment connecting 3D point (ax, ay, az) to (bx, by, bz)
  const UP = new THREE.Vector3(0, 1, 0);
  function segment(ax, ay, az, bx, by, bz, rBot, rTop, segs, col, glow = 0) {
    const a = new THREE.Vector3(ax, ay, az);
    const b = new THREE.Vector3(bx, by, bz);
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(rTop, rBot, len, segs, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
    g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    push(g, col, glow);
  }

  // =========================================================================
  // 1. FLUSH SQUARE LIGHT-STONE PLAZA PAD & DARK WET-GRANITE SPLASH POOL
  //    Top at y = 0.068 clears gentle plaza slope (dy = +-0.035 m); bottom sunk to -0.25 m.
  // =========================================================================
  box(-4.30, 4.30, -0.25, 0.056, -4.30, 4.30, C.plazaTrim);
  box(-4.20, 4.20, -0.20, 0.068, -4.20, 4.20, C.plazaLight);

  // Recessed dark wet-granite square splash pool (4.5 m x 4.5 m) & teal-slate water surface
  box(-2.34, 2.34, 0.062, 0.084, -2.34, 2.34, C.poolRim);
  box(-2.25, 2.25, 0.080, 0.096, -2.25, 2.25, C.poolDark);
  box(-2.18, 2.18, 0.096, 0.114, -2.18, 2.18, C.waterPool, 0.12);

  // =========================================================================
  // 2. CENTRAL SCULPTED BRONZE-STONE FLUTED TAPERED PEDESTAL (y = 0.08..2.05)
  // =========================================================================
  // Square dark plinth base sitting in the splash pool
  box(-0.86, 0.86, 0.08, 0.24, -0.86, 0.86, C.bronzeDark);
  box(-0.75, 0.75, 0.24, 0.31, -0.75, 0.75, C.bronzeMid);

  // 4 subtle underwater warm night uplight fixtures flanking the pedestal plinth
  for (const [ux, uz] of [[-0.98, 0], [0.98, 0], [0, -0.98], [0, 0.98]]) {
    push(new THREE.CylinderGeometry(0.085, 0.095, 0.04, 8, 1).translate(ux, 0.125, uz), C.bronzeDark);
    push(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 8, 1).translate(ux, 0.150, uz), C.uplightWarm, 0.90);
  }

  // Tapered bronze-stone pedestal core (base r = 0.82 m -> neck r = 0.58 m)
  push(new THREE.CylinderGeometry(0.58, 0.82, 1.78, 16, 1).translate(0, 1.17, 0), C.bronzeMid);

  // 8 bold vertical sculpted relief flutes/ribs tapering smoothly up the pedestal
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const ca = Math.cos(a), sa = Math.sin(a);
    const r0 = 0.80, r1 = 0.57;
    segment(ca * r0, 0.29, sa * r0, ca * r1, 2.04, sa * r1, 0.115, 0.085, 6, C.bronzeFlute);
  }

  // Recessed neck collar ring directly beneath the flared bowl
  push(new THREE.CylinderGeometry(0.62, 0.60, 0.10, 16, 1).translate(0, 2.02, 0), C.bronzeDark);

  // =========================================================================
  // 3. FLARED CURVED STONE OVERFLOW BOWL, WATER BASIN & 8 CASCADING STREAMS
  // =========================================================================
  const bowlProfile = [
    new THREE.Vector2(0.58, 2.05),
    new THREE.Vector2(0.76, 2.15),
    new THREE.Vector2(1.02, 2.28),
    new THREE.Vector2(1.28, 2.43),
    new THREE.Vector2(1.45, 2.55),
    new THREE.Vector2(1.45, 2.65),
    new THREE.Vector2(1.33, 2.65),
    new THREE.Vector2(1.24, 2.56),
    new THREE.Vector2(0.28, 2.54),
    new THREE.Vector2(0.01, 2.54),
  ];
  push(new THREE.LatheGeometry(bowlProfile, 20), C.bowlStone);

  // Highlighted top rim lip band
  const rimTorus = new THREE.TorusGeometry(1.40, 0.032, 6, 20);
  rimTorus.rotateX(Math.PI / 2);
  rimTorus.translate(0, 2.645, 0);
  push(rimTorus, C.bowlLip);

  // Cupped turquoise water fill inside the overflow bowl
  push(new THREE.CylinderGeometry(1.30, 1.30, 0.028, 18, 1).translate(0, 2.585, 0), C.waterBowl, 0.18);

  // 8 thin pale-blue/white vertical water-stream ribbons cascading from bowl rim to splash pool
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) * Math.PI) / 4;
    const ca = Math.cos(a), sa = Math.sin(a);
    // Gentle outward spill arc from bowl rim (r = 1.42) down to pool surface (r = 1.54, y = 0.11)
    segment(ca * 1.42, 2.61, sa * 1.42, ca * 1.49, 2.12, sa * 1.49, 0.022, 0.020, 5, C.waterStream, 0.25);
    segment(ca * 1.49, 2.12, sa * 1.49, ca * 1.53, 1.15, sa * 1.53, 0.020, 0.022, 5, C.waterStream, 0.25);
    segment(ca * 1.53, 1.15, sa * 1.53, ca * 1.55, 0.11, sa * 1.55, 0.024, 0.020, 5, C.waterStream, 0.25);

    // Subtle splash foam ring where each stream meets the shallow pool
    const foam = new THREE.TorusGeometry(0.11, 0.022, 4, 8);
    foam.rotateX(Math.PI / 2);
    foam.translate(ca * 1.55, 0.116, sa * 1.55);
    push(foam, C.waterStream, 0.22);
  }

  // =========================================================================
  // 4. ICONIC DARK POLISHED GRANITE SPHERE ATOP THE BOWL (r = 0.44 m, y = 3.02 m)
  // =========================================================================
  push(new THREE.CylinderGeometry(0.24, 0.30, 0.14, 12, 1).translate(0, 2.62, 0), C.bronzeDark);
  push(new THREE.SphereGeometry(0.44, 16, 12).translate(0, 3.02, 0), C.sphereGranite);

  // =========================================================================
  // 5. SQUARE RING OF 12 LOW SQUARE STONE SEAT BLOCKS (3 per edge, open corners)
  //    Each block: 0.54 m x 0.54 m x 0.48 m tall above the plaza pad.
  // =========================================================================
  const seatPositions = [];
  for (const s of [-1.25, 0, 1.25]) {
    seatPositions.push([s, -2.40], [s, 2.40], [-2.40, s], [2.40, s]);
  }
  const seatHalf = 0.27;
  for (const [su, sv] of seatPositions) {
    box(su - seatHalf, su + seatHalf, 0.05, 0.505, sv - seatHalf, sv + seatHalf, C.seatSide);
    box(su - seatHalf - 0.008, su + seatHalf + 0.008, 0.505, 0.548, sv - seatHalf - 0.008, sv + seatHalf + 0.008, C.seatTop);
  }

  // =========================================================================
  // 6. 6 CREAM-BEIGE SPHERICAL CONCRETE BOLLARDS (r = 0.36 m) ON OUTER PERIMETER
  // =========================================================================
  const bollardPositions = [
    [-4.8, -4.8],
    [4.8, -4.8],
    [-4.8, 4.8],
    [4.8, 4.8],
    [0, -5.6],
    [0, 5.6],
  ];
  for (const [bu, bv] of bollardPositions) {
    const g = groundAt(bu, bv);
    push(new THREE.CylinderGeometry(0.19, 0.23, 0.22, 10, 1).translate(bu, g - 0.04, bv), C.bollardBase);
    push(new THREE.SphereGeometry(0.36, 12, 8).translate(bu, g + 0.34, bv), C.bollardCream);
  }

  // =========================================================================
  // 7. MERGE INTO ONE NON-INDEXED MESH (1 DRAW CALL) & CENTRAL COLLISION RING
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

  // Single 2.6 m x 2.6 m central collision ring around the splash basin/pedestal
  // Players can walk right up to all 12 stone seat blocks without clipping into the fountain
  mesh.userData.collide = [[
    toWorld(-1.3, -1.3),
    toWorld(1.3, -1.3),
    toWorld(1.3, 1.3),
    toWorld(-1.3, 1.3),
  ]];

  return mesh;
}
