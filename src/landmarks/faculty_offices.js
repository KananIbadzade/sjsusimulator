// landmarks/faculty_offices.js: Faculty Offices Building (FOB, OSM w25774806).
//
// Original model from ground-level photos along Paseo de San Antonio; Wave 10 refined against 2020 USGS 3DEP LiDAR
// and campus overhead illustrations (faculty-offices.jpg, spartan-memorial.jpg, spartan-complex-center.jpg;
// Mapillary checked at 37.33460,-121.88261 — no daytime walkway coverage around FOB):
// - Mapped onto the exact 12-vertex OSM footprint in its native campus-grid frame (T = -0.536911 rad, +u = ENE,
//   +v = SSE), sunk -0.70 m below building.base and merged into ONE non-indexed vertex-colored mesh (1 draw call,
//   <= 12,000 triangles, UVs stripped, vertex normals computed).
// - Main 2-story warm cream-white stucco wing (H = 7.97 m from data/sjsu.json; parapet top ~8.66 world y vs LiDAR
//   8.55..8.80) with terracotta-clay base band (y = -0.70..1.15 m), continuous 1st & 2nd floor horizontal ribbon bands
//   alternating muted sage-green metal panels and recessed 2-pane dark sliding windows (slim aluminum frames + center
//   mullions + varied warm night glow via paintLit), flush SW & SE projecting south bays (matching LiDAR 8.55..8.72
//   world y and overhead maps), recessed gravel roof (7.80 world y vs LiDAR median 7.80), and one center-south
//   rooftop HVAC unit (9.05..9.38 world y vs LiDAR 9.01..9.40).
// - Signature East projecting monolithic terracotta-rust stair/elevator tower (u = +31.14..+35.64, v = -1.51..+1.35,
//   parapet top at H + 0.68 = 8.65 m above pad / ~9.30 world y matching LiDAR 9.15..9.36 and recessed roof 8.90).
// - Recessed NE & NW corner ground-floor entry vestibules beneath the overhanging 2nd floor, each supported by a
//   round grey concrete corner column, with double aluminum glass doors, ceiling downlight, wall-pack light, and
//   dark architectural sign bar above the NE entrance.
// - Grounded site details: dark-purple ornamental plum tree beside the terracotta tower, light concrete bench
//   (seat preserved for src/seats.js), square tan aggregate trash bin, yellow fire hydrant seated on the NE lawn
//   corner clear of paved walkways, north foundation shrubs, and south mulch bed with 4 pink-blooming crape myrtles
//   and 9 glowing dark path bollards.

export default function facultyOffices({ THREE, building, heightAt, paint, mergeGeometries, material }) {
  const y0 = building.base;
  const rawRing = building.rings[0];
  const outerW = typeof rawRing[0] === 'number'
    ? Array.from({ length: rawRing.length / 2 }, (_, i) => [rawRing[i * 2], rawRing[i * 2 + 1]])
    : rawRing;

  // World bounding-box center (for w25774806: cx = -124.70, cz = 66.00)
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [wx, wz] of outerW) {
    if (wx < x0) x0 = wx;
    if (wx > x1) x1 = wx;
    if (wz < z0) z0 = wz;
    if (wz > z1) z1 = wz;
  }
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;

  // Campus-grid frame: T = -0.536911 rad (+u = ENE along Paseo de San Antonio, +v = SSE).
  // With mesh.rotation.y = rotY = -T:
  //   world_x = cx + u * cos(rotY) + v * sin(rotY)
  //   world_z = cz - u * sin(rotY) + v * cos(rotY)
  const T = -0.536911;
  const rotY = -T;
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  const toUV = ([wx, wz]) => {
    const dx = wx - cx, dz = wz - cz;
    return [dx * cosR - dz * sinR, dx * sinR + dz * cosR];
  };
  const toXZ = (u, v) => [cx + u * cosR + v * sinR, cz - u * sinR + v * cosR];

  // Local ground elevation relative to y0 so outdoor props never float on terrain slope
  const gy = (u, v) => {
    if (!heightAt) return 0;
    const [wx, wz] = toXZ(u, v);
    const h = heightAt(wx, wz);
    return Number.isFinite(h) ? h - y0 : 0;
  };

  // Exact aligned 12-vertex footprint bounds (verified against w25774806 in data/sjsu.json)
  const ringUV = outerW.map(toUV);
  const valid12 = ringUV.length === 12;
  const U_W     = valid12 ? (ringUV[0][0] + ringUV[1][0]) / 2 : -32.286;
  const U_E     = valid12 ? (ringUV[2][0] + ringUV[3][0] + ringUV[6][0] + ringUV[7][0]) / 4 : 31.170;
  const V_N     = valid12 ? (ringUV[1][1] + ringUV[2][1]) / 2 : -6.927;
  const V_S     = valid12 ? (ringUV[9][1] + ringUV[10][1]) / 2 : 4.847;
  const U_SW1   = valid12 ? (ringUV[10][0] + ringUV[11][0]) / 2 : -28.612;
  const V_SW_S  = valid12 ? (ringUV[0][1] + ringUV[11][1]) / 2 : 6.264;
  const U_SE0   = valid12 ? (ringUV[8][0] + ringUV[9][0]) / 2 : 27.460;
  const V_SE_S  = valid12 ? (ringUV[7][1] + ringUV[8][1]) / 2 : 6.277;
  const U_TWR0  = valid12 ? (ringUV[3][0] + ringUV[6][0]) / 2 : 31.170;
  const U_TWR1  = valid12 ? (ringUV[4][0] + ringUV[5][0]) / 2 : 35.612;
  const V_TWR0  = valid12 ? (ringUV[3][1] + ringUV[4][1]) / 2 : -1.498;
  const V_TWR1  = valid12 ? (ringUV[5][1] + ringUV[6][1]) / 2 : 1.332;

  // Vertical datums (metres above y0 = building.base ≈ 0.65 world y; calibrated to 2020 USGS LiDAR)
  const Y_FOOT  = -0.70;
  const Y_BASE  = 1.15;                  // top of terracotta-clay base plinth / 1st floor sill
  const Y_F1_T  = 2.85;                  // top of 1st floor ribbon band
  const Y_PORCH = 3.35;                  // underside soffit of overhanging 2nd floor at NE & NW vestibules
  const Y_F2_B  = 4.65;                  // bottom of 2nd floor ribbon band
  const Y_F2_T  = 6.35;                  // top of 2nd floor ribbon band
  const H       = building.h || 7.97;    // main 2-story parapet top (~8.62 world y; LiDAR 8.55..8.80)
  const Y_ROOF  = H - 0.82;              // recessed flat gravel roof membrane (~7.80 world y; LiDAR median 7.80)
  const H_TOWER = H + 0.68;              // East terracotta-rust stair/elevator tower (~9.30 world y; LiDAR 9.15..9.36)

  // Recessed corner vestibule limits (NE & NW ground floor)
  const U_NW_IN = U_W + 3.05;            // ~ -29.24 (inner east wall of NW vestibule)
  const U_NE_IN = U_E - 2.95;            // ~ +28.22 (inner west wall of NE vestibule)
  const V_PORCH_S = -2.05;               // inner south wall of both vestibules

  // Calibrated daylight palette from real FOB photographs, harmonized with look.js two-tone lighting
  const C = {
    stucco: '#f0eadb',         // warm cream-white California stucco upper facade & spandrels
    stuccoShade: '#e0d9c8',    // shaded vestibule soffits & recessed porch inner walls
    coping: '#d9d2c1',         // crisp flat parapet metal coping
    base: '#b67154',           // terracotta-clay ground base plinth band (y = -0.70..1.15 m)
    tower: '#b36345',          // bold monolithic East terracotta-rust stair tower
    towerCap: '#8e4c34',       // darker terracotta parapet coping on East tower
    sage: '#9caa94',           // muted sage-green solid metal ribbon panels & west vertical bay
    sageTrim: '#6f786e',       // slim panel border reveal
    glass: '#3b4750',          // recessed dark tinted horizontal sliding window glass
    glassAlt: '#46525a',       // subtle pane tint variation
    glassBack: '#232b31',      // opaque recessed shadow backing behind window ribbons
    glassDoor: '#33424c',      // double aluminum glass entry doors
    alum: '#cfd5da',           // slim silver-aluminum window frames, mullions & door stiles
    colGrey: '#8d9296',        // round grey concrete corner columns in recessed vestibules
    signDark: '#34383c',       // dark architectural sign bar, wall-pack housing & roof scuppers
    lampGlow: '#f6e8c8',       // warm night glow for porch downlights, wall-packs & bollards
    roof: '#b5b1a8',           // flat gravel roof membrane
    mech: '#b8bdc1',           // rooftop HVAC units
    mechDark: '#5e666d',       // HVAC louvers & exhaust vents
    concrete: '#d4cfc4',       // entry porch concrete aprons, bench seat & hydrant pad
    concreteDark: '#bcb6aa',   // bench support legs & curbs
    trashTan: '#b6a089',       // square tan aggregate trash bin body
    trashRim: '#c8b6a2',       // trash bin top rim
    trashHole: '#363433',      // dark recessed trash chute opening
    hydrant: '#e0b624',        // bright yellow cast-iron fire hydrant on NE lawn corner
    hydrantDark: '#c49c1a',    // hydrant flange & nozzle caps
    bollard: '#2b2e31',        // dark metal path light bollards along south walkway
    mulch: '#a68c72',          // warm tan woodchip mulch bed along South facade
    barkLight: '#9b8f80',      // slender pale grey-tan crape myrtle multi-stem trunks
    barkDark: '#4a3933',       // dark ornamental plum tree trunk
    blossomPink: '#c86d82',    // crape myrtle pink-magenta blossoms
    blossomBright: '#da8297',  // sunlit pink blossom highlights
    blossomDeep: '#b2566c',    // shaded lower blossom clusters
    leafSage: '#566f48',       // crape myrtle olive-sage leaves mixed into crowns
    plumDark: '#3b202e',       // dark-purple ornamental plum tree foliage beside tower
    plumMid: '#4f2b3d',        // burgundy-plum crown highlights
    plumDeep: '#2c1622',       // deep shaded plum crown interior
    hedge: '#3b5932',          // trimmed dark-green north foundation shrubs
    hedgeTop: '#4d6d41',       // sunlit upper shrub trim
    dirBlue: '#3b5878',        // subtle interior directory panel frame in NE vestibule
    dirLight: '#dce3ea',       // interior directory board face
    serviceDoor: '#a8654b',    // south facade utility service doors
    acWhite: '#e3e0d8',        // ground-level AC condenser beside south service doors
  };

  const parts = [];
  const push = (g, col, glow = 0) => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (ng.attributes.uv) ng.deleteAttribute('uv');
    parts.push(paint(ng, col, glow));
  };

  // Axis-aligned box in local (u, y, v) coordinates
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

  // Vertical cylinder centered at (u, v) from yA to yB
  const cyl = (u, v, yA, yB, rTop, rBot, segs, col, glow = 0) => {
    const h = yB - yA;
    if (h < 0.004) return;
    push(new THREE.CylinderGeometry(rTop, rBot, h, segs).translate(u, (yA + yB) / 2, v), col, glow);
  };

  // Deterministic pseudo-random hash in [0, 1) for night office glow clusters & organic foliage
  const hash = (a, b = 0, c = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // ============================================================================
  // 1. MAIN 2-STORY STRUCTURAL SHELL (Layered cleanly for zero z-fighting)
  // ============================================================================
  const INSET = 0.16; // depth of horizontal ribbon recess on North & South facades

  // --- 1a. Ground Floor Base (y = Y_FOOT..Y_BASE = -0.70..1.15 m) ---
  // Stop 0.04 m short of recessed vestibule walls (U_NW_IN, U_NE_IN, V_PORCH_S) so inner stucco walls never z-fight.
  box(U_W + 0.16, U_E - 0.16, Y_FOOT, Y_BASE, V_PORCH_S + 0.04, V_S, C.base);
  // North central segment (between NW & NE entry vestibules): terracotta-clay base on North face
  box(U_NW_IN + 0.04, U_NE_IN - 0.04, Y_FOOT, Y_BASE, V_N, V_PORCH_S + 0.04, C.base);
  // West & East non-recessed lower strips (y = Y_FOOT..Y_BASE)
  // West face: cream pier at v = -2.01..-0.55, terracotta base under West window bay v = -0.55..+2.75
  box(U_W, U_W + 0.16, Y_FOOT, Y_BASE, V_PORCH_S + 0.04, -0.55, C.stucco);
  box(U_W, U_W + 0.16, Y_FOOT, Y_BASE, -0.55, 2.75, C.base);
  box(U_W, U_W + 0.16, Y_FOOT, Y_BASE, 2.75, V_S, C.stucco);
  // East face south of terracotta tower (v = +1.33..+4.85): terracotta base band
  box(U_E - 0.16, U_E, Y_FOOT, Y_BASE, V_TWR1, V_S, C.base);
  // East face behind tower & south of NE vestibule (v = -2.01..+1.33)
  box(U_E - 0.16, U_E, Y_FOOT, Y_BASE, V_PORCH_S + 0.04, V_TWR1, C.stucco);

  // --- 1b. Floor 1 Recessed Core (y = Y_BASE..Y_F1_T = 1.15..2.85 m) ---
  // Inset INSET m from North & South ribbon faces so ribbon windows recess cleanly in 3D
  box(U_W + INSET, U_E - INSET, Y_BASE, Y_F1_T, V_PORCH_S + 0.04, V_S - INSET, C.glassBack);
  box(U_NW_IN + 0.04, U_NE_IN - 0.04, Y_BASE, Y_F1_T, V_N + INSET, V_PORCH_S + 0.04, C.glassBack);
  // West solid cream piers flanking the West window bay
  box(U_W, U_W + INSET, Y_BASE, Y_F1_T, V_PORCH_S + 0.04, -0.55, C.stucco);
  box(U_W, U_W + INSET, Y_BASE, Y_F1_T, 2.75, V_S, C.stucco);
  // East solid stucco behind tower (v = -2.01..+1.33)
  box(U_E - INSET, U_E, Y_BASE, Y_F1_T, V_PORCH_S + 0.04, V_TWR1, C.stucco);
  // Corner piers on South facade framing SW & SE projecting bays
  box(U_W, U_SW1, Y_BASE, Y_F1_T, V_S - INSET, V_S, C.stucco);
  box(U_SE0, U_E, Y_BASE, Y_F1_T, V_S - INSET, V_S, C.stucco);
  // End piers on North facade framing NW & NE vestibules
  box(U_NW_IN + 0.04, U_SW1, Y_BASE, Y_F1_T, V_N, V_N + INSET, C.stucco);
  box(U_SE0, U_NE_IN - 0.04, Y_BASE, Y_F1_T, V_N, V_N + INSET, C.stucco);

  // --- 1c. Floor 1 Header / Vestibule Soffit Band (y = Y_F1_T..Y_PORCH = 2.85..3.35 m) ---
  // Still open at NW & NE entry vestibules up to Y_PORCH = 3.35 m!
  box(U_W, U_E, Y_F1_T, Y_PORCH, V_PORCH_S + 0.04, V_S, C.stucco);
  box(U_NW_IN + 0.04, U_NE_IN - 0.04, Y_F1_T, Y_PORCH, V_N, V_PORCH_S + 0.04, C.stucco);

  // --- 1d. Overhanging 2nd Floor Spandrel Band (y = Y_PORCH..Y_F2_B = 3.35..4.65 m) ---
  // Full footprint rectangle — overhangs BOTH NW and NE ground-floor entry vestibules!
  box(U_W, U_E, Y_PORCH, Y_F2_B, V_N, V_S, C.stucco);
  // Shaded underside soffits inside NW & NE vestibules (2 cm proud below slab)
  box(U_W + 0.04, U_NW_IN, Y_PORCH - 0.03, Y_PORCH, V_N + 0.04, V_PORCH_S, C.stuccoShade);
  box(U_NE_IN, U_E - 0.04, Y_PORCH - 0.03, Y_PORCH, V_N + 0.04, V_PORCH_S, C.stuccoShade);

  // --- 1e. Floor 2 Recessed Core (y = Y_F2_B..Y_F2_T = 4.65..6.35 m) ---
  // Recessed behind North & South ribbons; FULL smooth cream stucco over NW & NE vestibules (Photos 1 & 3!)
  box(U_W + INSET, U_E - INSET, Y_F2_B, Y_F2_T, V_N + INSET, V_S - INSET, C.glassBack);
  // Smooth cream stucco 2nd floor above NW vestibule & West piers
  box(U_W, U_SW1, Y_F2_B, Y_F2_T, V_N, -0.55, C.stucco);
  box(U_W, U_W + INSET, Y_F2_B, Y_F2_T, 2.75, V_S, C.stucco);
  box(U_W, U_SW1, Y_F2_B, Y_F2_T, V_S - INSET, V_S, C.stucco);
  // Smooth cream stucco 2nd floor above NE vestibule & behind terracotta tower (Photo 3!)
  box(U_SE0, U_E, Y_F2_B, Y_F2_T, V_N, V_TWR1, C.stucco);
  box(U_SE0, U_E, Y_F2_B, Y_F2_T, V_S - INSET, V_S, C.stucco);

  // --- 1f. Upper Parapet Fascia, Flush SW/SE South Bays & Roof Deck (y = Y_F2_T..H) ---
  // Solid floor-to-roof volume up to Y_ROOF (main body + flush SW & SE projecting south bays)
  box(U_W, U_E, Y_F2_T, Y_ROOF, V_N, V_S, C.stucco);
  box(U_W, U_SW1, Y_FOOT, Y_ROOF, V_S, V_SW_S, C.stucco);
  box(U_SE0, U_E, Y_FOOT, Y_ROOF, V_S, V_SE_S, C.stucco);

  // Recessed flat gravel roof surface inside parapets (flowing seamlessly into SW & SE bays)
  const P_THK = 0.36;
  box(U_W + P_THK, U_E - P_THK, Y_ROOF, Y_ROOF + 0.05, V_N + P_THK, V_S - P_THK, C.roof);
  box(U_W + P_THK, U_SW1 - P_THK, Y_ROOF, Y_ROOF + 0.05, V_S - P_THK, V_SW_S - P_THK, C.roof);
  box(U_SE0 + P_THK, U_E - P_THK, Y_ROOF, Y_ROOF + 0.05, V_S - P_THK, V_SE_S - P_THK, C.roof);

  // Non-overlapping perimeter parapet walls (y = Y_ROOF..H) following the exact notched footprint
  box(U_W, U_E, Y_ROOF, H, V_N, V_N + P_THK, C.stucco);
  box(U_W, U_W + P_THK, Y_ROOF, H, V_N + P_THK, V_SW_S, C.stucco);
  box(U_E - P_THK, U_E, Y_ROOF, H, V_N + P_THK, V_SE_S, C.stucco);
  box(U_W + P_THK, U_SW1, Y_ROOF, H, V_SW_S - P_THK, V_SW_S, C.stucco);
  box(U_SW1 - P_THK, U_SW1, Y_ROOF, H, V_S - P_THK, V_SW_S - P_THK, C.stucco);
  box(U_SW1, U_SE0, Y_ROOF, H, V_S - P_THK, V_S, C.stucco);
  box(U_SE0, U_SE0 + P_THK, Y_ROOF, H, V_S - P_THK, V_SE_S - P_THK, C.stucco);
  box(U_SE0, U_E - P_THK, Y_ROOF, H, V_SE_S - P_THK, V_SE_S, C.stucco);

  // Crisp overhanging parapet metal coping cap around entire flush roof (split cleanly at East tower)
  const C_OVR = 0.03;
  box(U_W - C_OVR, U_E + C_OVR, H, H + 0.09, V_N - C_OVR, V_N + P_THK + C_OVR, C.coping);
  box(U_W - C_OVR, U_W + P_THK + C_OVR, H, H + 0.09, V_N + P_THK + C_OVR, V_SW_S + C_OVR, C.coping);
  box(U_E - P_THK - C_OVR, U_E + C_OVR, H, H + 0.09, V_N + P_THK + C_OVR, V_TWR0, C.coping);
  box(U_E - P_THK - C_OVR, U_E + C_OVR, H, H + 0.09, V_TWR1, V_SE_S + C_OVR, C.coping);
  box(U_W + P_THK + C_OVR, U_SW1 + C_OVR, H, H + 0.09, V_SW_S - P_THK - C_OVR, V_SW_S + C_OVR, C.coping);
  box(U_SW1 - P_THK - C_OVR, U_SW1 + C_OVR, H, H + 0.09, V_S - P_THK - C_OVR, V_SW_S - P_THK - C_OVR, C.coping);
  box(U_SW1 + C_OVR, U_SE0 - C_OVR, H, H + 0.09, V_S - P_THK - C_OVR, V_S + C_OVR, C.coping);
  box(U_SE0 - C_OVR, U_SE0 + P_THK + C_OVR, H, H + 0.09, V_S - P_THK - C_OVR, V_SE_S - P_THK - C_OVR, C.coping);
  box(U_SE0 - C_OVR, U_E - P_THK - C_OVR, H, H + 0.09, V_SE_S - P_THK - C_OVR, V_SE_S + C_OVR, C.coping);

  // Subtle dark roof scuppers near top of North & South parapets
  for (const su of [-20.5, -6.5, 7.5, 21.5]) {
    box(su - 0.11, su + 0.11, H - 0.62, H - 0.44, V_S - 0.01, V_S + 0.03, C.signDark);
    box(su - 0.11, su + 0.11, H - 0.62, H - 0.44, V_N - 0.03, V_N + 0.01, C.signDark);
  }

  // ============================================================================
  // 2. EAST PROJECTING MONOLITHIC TERRACOTTA-RUST STAIR / ELEVATOR TOWER
  //    Exact footprint vertices [3..6]: u = +31.17..+35.61, v = -1.50..+1.33,
  //    parapet top H_TOWER = H + 0.68 (~9.30 world y, recessed roof ~8.90 world y per 2020 LiDAR)
  // ============================================================================
  {
    const t = 0.34;
    const uT0 = U_E - 0.08; // anchor 8 cm inside main wall so junction is razor-sharp with zero hairline gap
    const yTwrRoof = H_TOWER - 0.40; // ~8.25 m above pad (~8.90 world y, matches LiDAR 8.90)
    // Bold monolithic terracotta-rust stucco shaft (sunk -0.70 m below base)
    box(uT0, U_TWR1, Y_FOOT, yTwrRoof, V_TWR0, V_TWR1, C.tower);
    // Recessed flat roof inside tower parapet
    box(uT0 + t, U_TWR1 - t, yTwrRoof, yTwrRoof + 0.05, V_TWR0 + t, V_TWR1 - t, C.roof);
    // Parapet walls (terracotta)
    box(uT0, U_TWR1, yTwrRoof, H_TOWER, V_TWR0, V_TWR0 + t, C.tower);
    box(uT0, U_TWR1, yTwrRoof, H_TOWER, V_TWR1 - t, V_TWR1, C.tower);
    box(uT0, uT0 + t, yTwrRoof, H_TOWER, V_TWR0 + t, V_TWR1 - t, C.tower);
    box(U_TWR1 - t, U_TWR1, yTwrRoof, H_TOWER, V_TWR0 + t, V_TWR1 - t, C.tower);
    // Crisp flat coping cap at y = H_TOWER..H_TOWER + 0.08 (~9.38 world y; LiDAR parapet 9.15..9.36)
    box(uT0 - C_OVR, U_TWR1 + C_OVR, H_TOWER, H_TOWER + 0.08, V_TWR0 - C_OVR, V_TWR0 + t + C_OVR, C.towerCap);
    box(uT0 - C_OVR, U_TWR1 + C_OVR, H_TOWER, H_TOWER + 0.08, V_TWR1 - t - C_OVR, V_TWR1 + C_OVR, C.towerCap);
    box(uT0 - C_OVR, uT0 + t + C_OVR, H_TOWER, H_TOWER + 0.08, V_TWR0 + t + C_OVR, V_TWR1 - t - C_OVR, C.towerCap);
    box(U_TWR1 - t - C_OVR, U_TWR1 + C_OVR, H_TOWER, H_TOWER + 0.08, V_TWR0 + t + C_OVR, V_TWR1 - t - C_OVR, C.towerCap);

    // Ground-level rear stair exit door on the tower's South face (separate frame members so door leaf is never buried)
    const dU0 = U_TWR0 + 1.35, dU1 = U_TWR0 + 2.45;
    const gDoor = gy((dU0 + dU1) / 2, V_TWR1 + 0.15);
    const yD0 = Math.min(0.0, gDoor - 0.02), yD1 = yD0 + 2.18;
    // Aluminum outer jambs & header (6 cm proud) framing the terracotta service door leaf (3.5 cm proud)
    box(dU0 - 0.06, dU0, yD0, yD1 + 0.06, V_TWR1 - 0.01, V_TWR1 + 0.06, C.alum);
    box(dU1, dU1 + 0.06, yD0, yD1 + 0.06, V_TWR1 - 0.01, V_TWR1 + 0.06, C.alum);
    box(dU0, dU1, yD1, yD1 + 0.06, V_TWR1 - 0.01, V_TWR1 + 0.06, C.alum);
    box(dU0, dU1, yD0, yD1, V_TWR1 - 0.01, V_TWR1 + 0.035, C.serviceDoor);
    // Subtle dark vertical door handle bar
    box(dU0 + 0.12, dU0 + 0.17, yD0 + 0.88, yD0 + 1.12, V_TWR1 + 0.035, V_TWR1 + 0.07, C.signDark);
    // Small subtle window peeking behind purple plum tree at junction of tower north face & east wall
    box(U_TWR0 + 0.12, U_TWR0 + 1.10, 1.25, 2.45, V_TWR0 - 0.05, V_TWR0 + 0.02, C.alum);
    box(U_TWR0 + 0.18, U_TWR0 + 1.04, 1.31, 2.39, V_TWR0 - 0.06, V_TWR0 - 0.01, C.glass, 0.45);
  }

  // ============================================================================
  // 4. CONTINUOUS HORIZONTAL RIBBON BANDS (South & North Long Facades)
  //    Alternating muted sage-green metal panels & recessed 2-pane dark sliding windows
  //    with slim aluminum frames, center mullions & varied warm night glow.
  // ============================================================================
  function buildLongRibbon(vFace, dir, uStart, uEnd, yBot, yTop, floorIdx, sideIdx, serviceBayIdx = -1) {
    // dir = +1 for South (+v), -1 for North (-v)
    const span = uEnd - uStart;
    const nWin = 16; // 16 wide 2-pane windows + 17 sage panels across ~56.1 m
    const panelRatio = 0.99 / (2.45 + 0.99);
    const totalUnits = nWin + (nWin + 1) * (panelRatio / (1 - panelRatio));
    const winW = span / totalUnits;
    const panW = winW * (panelRatio / (1 - panelRatio));

    // Depth offsets relative to vFace (outside is vFace, inward is vFace - dir * d)
    const vBand = (d0, d1) => dir > 0 ? [vFace - d1, vFace - d0] : [vFace + d0, vFace + d1];

    // Continuous slim silver-aluminum head & sill rails across the full ribbon (low tri count + authentic look!)
    const [vSil0, vSil1] = vBand(-0.025, 0.12);
    box(uStart, uEnd, yBot, yBot + 0.055, vSil0, vSil1, C.alum);
    const [vHed0, vHed1] = vBand(0.01, 0.12);
    box(uStart, uEnd, yTop - 0.055, yTop, vHed0, vHed1, C.alum);

    const [vPan0, vPan1] = vBand(0.02, 0.085);  // sage panel sits 2 cm inside stucco line
    const [vGls0, vGls1] = vBand(0.09, 0.125);  // tinted glass recessed 9 cm inside stucco line
    const [vMul0, vMul1] = vBand(0.035, 0.105); // slim aluminum vertical dividers & center mullions

    let u = uStart;
    for (let i = 0; i <= nWin; i++) {
      // Muted sage-green solid panel
      const p0 = u, p1 = Math.min(uEnd, u + panW);
      if (p1 - p0 > 0.05) {
        box(p0 + 0.02, p1 - 0.02, yBot + 0.055, yTop - 0.055, vPan0, vPan1, C.sage);
        // Crisp vertical aluminum seam mullions at panel edges
        box(p0, p0 + 0.045, yBot + 0.05, yTop - 0.05, vMul0, vMul1, C.alum);
        box(p1 - 0.045, p1, yBot + 0.05, yTop - 0.05, vMul0, vMul1, C.alum);
      }
      u = p1;
      if (i === nWin) break;

      // Wide 2-pane recessed horizontal sliding window
      const w0 = u, w1 = Math.min(uEnd, u + winW);
      if (w1 - w0 > 0.10) {
        if (serviceBayIdx === i && floorIdx === 0) {
          // Recessed terracotta-tan double utility doors on South facade ground floor (Photo 2!)
          box(w0, w1, 0.0, yTop - 0.04, vFace - 0.08, vFace + 0.02, C.serviceDoor);
          box(w0, w0 + 0.06, 0.0, yTop - 0.04, vFace - 0.04, vFace + 0.04, C.alum);
          box(w1 - 0.06, w1, 0.0, yTop - 0.04, vFace - 0.04, vFace + 0.04, C.alum);
          const wm = (w0 + w1) / 2;
          box(wm - 0.025, wm + 0.025, 0.04, yTop - 0.08, vFace - 0.02, vFace + 0.04, C.signDark);
        } else {
          // Varied warm office glow at night (~45% of faculty offices lit in natural clusters)
          const r = hash(i * 3.1 + sideIdx * 17.3, floorIdx * 7.7 + 1.5, 4.2);
          const lit = r < 0.44 ? (0.48 + hash(i, floorIdx, sideIdx) * 0.38) : 0;
          const glassCol = (i % 2 === 0) ? C.glass : C.glassAlt;
          box(w0 + 0.02, w1 - 0.02, yBot + 0.055, yTop - 0.055, vGls0, vGls1, glassCol, lit);
          // Slim vertical center sliding meeting stile dividing window into 2 equal panes
          const wm = (w0 + w1) / 2;
          box(wm - 0.025, wm + 0.025, yBot + 0.055, yTop - 0.055, vMul0, vMul1, C.alum);
        }
      }
      u = w1;
    }
  }

  // South facade Floor 1 & Floor 2 ribbons (Photo 2!) — service alcove at bay index 10 (u ~ +6..+9)
  buildLongRibbon(V_S, +1, U_SW1, U_SE0, Y_BASE, Y_F1_T, 0, 0, 10);
  buildLongRibbon(V_S, +1, U_SW1, U_SE0, Y_F2_B, Y_F2_T, 1, 0, -1);

  // Small white ground-level AC condenser unit right next to South service doors (Photo 2!)
  {
    const gAc = gy(4.8, V_S + 0.35);
    box(4.40, 5.25, gAc - 0.10, gAc + 0.05, V_S + 0.02, V_S + 0.65, C.concreteDark);
    box(4.48, 5.18, gAc + 0.05, gAc + 0.92, V_S + 0.06, V_S + 0.56, C.acWhite);
    box(4.56, 5.10, gAc + 0.22, gAc + 0.80, V_S + 0.55, V_S + 0.58, C.mechDark);
  }

  // North facade Floor 1 & Floor 2 ribbons (Photos 1 & 3!)
  buildLongRibbon(V_N, -1, U_SW1, U_SE0, Y_BASE, Y_F1_T, 0, 1, -1);
  buildLongRibbon(V_N, -1, U_SW1, U_SE0, Y_F2_B, Y_F2_T, 1, 1, -1);

  // ============================================================================
  // 5. WEST & EAST END-WALL WINDOW BAYS (Photo 1 right side & East courtyard face)
  // ============================================================================
  // West end vertical window bay (u = U_W, v = -0.55..+2.75): Floor 1 & Floor 2 sliding windows
  // linked by the signature muted sage-green vertical spandrel panel (clearly seen in Photo 1!).
  function buildEndWindowU(uFace, dir, v0, v1, yBot, yTop, glow) {
    // dir = -1 for West (-u), +1 for East (+u)
    const uBand = (d0, d1) => dir > 0 ? [uFace - d1, uFace - d0] : [uFace + d0, uFace + d1];
    const [uSil0, uSil1] = uBand(-0.02, 0.12);
    const [uGls0, uGls1] = uBand(0.09, 0.13);
    const [uMul0, uMul1] = uBand(0.035, 0.105);
    box(uSil0, uSil1, yBot, yBot + 0.055, v0, v1, C.alum);
    box(uMul0, uMul1, yTop - 0.055, yTop, v0, v1, C.alum);
    box(uMul0, uMul1, yBot, yTop, v0, v0 + 0.05, C.alum);
    box(uMul0, uMul1, yBot, yTop, v1 - 0.05, v1, C.alum);
    const vm = (v0 + v1) / 2;
    box(uMul0, uMul1, yBot + 0.055, yTop - 0.055, vm - 0.025, vm + 0.025, C.alum);
    box(uGls0, uGls1, yBot + 0.055, yTop - 0.055, v0 + 0.05, v1 - 0.05, C.glass, glow);
  }
  // West end bay (Photo 1!)
  buildEndWindowU(U_W, -1, -0.55, 2.75, Y_BASE, Y_F1_T, 0.55);
  // Muted sage-green vertical spandrel panel uniting Floor 1 & Floor 2 on the West facade (Photo 1!)
  box(U_W - 0.015, U_W + 0.04, Y_F1_T, Y_F2_B, -0.55, 2.75, C.sage);
  box(U_W - 0.025, U_W + 0.02, Y_F1_T, Y_F2_B, -0.55, -0.50, C.sageTrim);
  box(U_W - 0.025, U_W + 0.02, Y_F1_T, Y_F2_B, 2.70, 2.75, C.sageTrim);
  buildEndWindowU(U_W, -1, -0.55, 2.75, Y_F2_B, Y_F2_T, 0.65);

  // East end bay south of terracotta tower (u = U_E, v = +1.45..+4.75)
  buildEndWindowU(U_E, +1, 1.55, 4.65, Y_BASE, Y_F1_T, 0.45);
  box(U_E - 0.04, U_E + 0.015, Y_F1_T, Y_F2_B, 1.55, 4.65, C.sage);
  buildEndWindowU(U_E, +1, 1.55, 4.65, Y_F2_B, Y_F2_T, 0.60);

  // ============================================================================
  // 6. RECESSED CORNER ENTRY VESTIBULES (NE Photo 3 & NW Photo 1)
  //    Round grey concrete corner column, double aluminum glass doors, ceiling downlight,
  //    wall-pack fascia light, and dark architectural "FACULTY OFFICES" sign bar at NE!
  // ============================================================================
  function buildVestibule(isEast) {
    const dir = isEast ? 1 : -1;
    const uOuter = isEast ? U_E : U_W;
    const uInner = isEast ? U_NE_IN : U_NW_IN;
    const uCol   = isEast ? U_E - 0.52 : U_W + 0.52;
    const vCol   = V_N + 0.56;
    const gPorch = gy(uCol, vCol);
    const yFloor = Math.max(0.03, gPorch + 0.04);

    // Concrete porch floor apron (grounded cleanly, extending slightly out along North/End entrance)
    const uApr0 = isEast ? uInner - 0.10 : uOuter - 0.65;
    const uApr1 = isEast ? uOuter + 0.65 : uInner + 0.10;
    box(uApr0, uApr1, Y_FOOT, yFloor, V_N - 0.55, V_PORCH_S + 0.05, C.concrete);

    // Recessed inner cream stucco wall on the uInner plane (facing East for NE, West for NW)
    const uW0 = isEast ? uInner - 0.04 : uInner;
    const uW1 = isEast ? uInner : uInner + 0.04;
    box(uW0, uW1, Y_FOOT, Y_PORCH, V_N + 0.04, V_PORCH_S + 0.04, C.stuccoShade);
    // Recessed inner cream stucco south return wall closing the vestibule cleanly
    box(Math.min(uOuter, uInner), Math.max(uOuter, uInner), Y_FOOT, Y_PORCH, V_PORCH_S, V_PORCH_S + 0.04, C.stuccoShade);

    // Round grey concrete corner column supporting the overhanging 2nd-floor slab (Photos 1 & 3!)
    cyl(uCol, vCol, yFloor - 0.20, Y_PORCH + 0.02, 0.195, 0.195, 14, C.colGrey);
    // Subtle dark base collar ring on column
    cyl(uCol, vCol, yFloor - 0.02, yFloor + 0.07, 0.21, 0.21, 14, C.concreteDark);

    // Double aluminum glass entry doors on the recessed uInner wall (v = -5.15..-2.95)
    const vD0 = -5.15, vD1 = -2.95, vDM = (vD0 + vD1) / 2;
    const yDTop = 2.38, yTrTop = 3.04;
    const uF0 = isEast ? uInner - 0.02 : uInner - 0.09;
    const uF1 = isEast ? uInner + 0.09 : uInner + 0.02;
    const uG0 = isEast ? uInner + 0.01 : uInner - 0.05;
    const uG1 = isEast ? uInner + 0.05 : uInner - 0.01;
    // Door glass panes + transom glass (glow warmly at night!)
    box(uG0, uG1, yFloor + 0.22, yDTop - 0.06, vD0 + 0.08, vD1 - 0.08, C.glassDoor, 0.74);
    box(uG0, uG1, yDTop + 0.05, yTrTop - 0.05, vD0 + 0.06, vD1 - 0.06, C.glassDoor, 0.66);
    // Slim silver-aluminum outer jambs, transom bar, top rail, bottom kickplates & center stiles
    box(uF0, uF1, yFloor, yTrTop, vD0, vD0 + 0.08, C.alum);
    box(uF0, uF1, yFloor, yTrTop, vD1 - 0.08, vD1, C.alum);
    box(uF0, uF1, yTrTop - 0.07, yTrTop, vD0, vD1, C.alum);
    box(uF0, uF1, yDTop - 0.06, yDTop + 0.06, vD0, vD1, C.alum);
    box(uF0, uF1, yFloor, yFloor + 0.24, vD0 + 0.06, vD1 - 0.06, C.alum);
    box(uF0, uF1, yFloor, yDTop, vDM - 0.055, vDM + 0.055, C.alum);
    // Horizontal aluminum push bars across both door leaves (Photo 1!)
    const uPush0 = isEast ? uInner + 0.05 : uInner - 0.11;
    const uPush1 = isEast ? uInner + 0.11 : uInner - 0.05;
    box(uPush0, uPush1, yFloor + 1.00, yFloor + 1.07, vD0 + 0.14, vDM - 0.10, C.alum);
    box(uPush0, uPush1, yFloor + 1.00, yFloor + 1.07, vDM + 0.10, vD1 - 0.14, C.alum);

    // Subtle interior blue-framed campus directory board beside the NE entry doors (Photo 3!)
    if (isEast) {
      box(uInner, uInner + 0.05, 1.08, 2.02, -6.30, -5.45, C.dirBlue);
      box(uInner + 0.04, uInner + 0.065, 1.15, 1.95, -6.22, -5.53, C.dirLight);
    }

    // Recessed glowing ceiling downlight centered in the vestibule soffit
    const uL = (uOuter + uInner) / 2;
    const vL = (V_N + V_PORCH_S) / 2;
    box(uL - 0.24, uL + 0.24, Y_PORCH - 0.05, Y_PORCH - 0.01, vL - 0.24, vL + 0.24, C.lampGlow, 0.92);

    // Exterior dark wall-pack light mounted on North fascia directly above the corner column (Photos 1 & 3!)
    box(uCol - 0.18, uCol + 0.18, Y_PORCH + 0.20, Y_PORCH + 0.42, V_N - 0.13, V_N + 0.01, C.signDark);
    box(uCol - 0.14, uCol + 0.14, Y_PORCH + 0.17, Y_PORCH + 0.21, V_N - 0.11, V_N - 0.02, C.lampGlow, 0.88);

    // Crisp dark architectural sign bar ("FACULTY OFFICES") on North fascia above NE entrance (Photo 3!)
    if (isEast) {
      // Subtle backing shadow rail + rhythmic dark letter-block clusters (7 + 7 chars, no logos)
      const ySign0 = Y_PORCH + 0.85, ySign1 = Y_PORCH + 1.11;
      const vS0 = V_N - 0.03, vS1 = V_N + 0.005;
      // Word 1 ("FACULTY", u = +28.35..+29.35) & Word 2 ("OFFICES", u = +29.55..+30.55)
      const charWidths = [0.11, 0.11, 0.11, 0.11, 0.10, 0.11, 0.11];
      let su = 28.35;
      for (let k = 0; k < charWidths.length; k++) {
        box(su, su + charWidths[k], ySign0, ySign1, vS0, vS1, C.signDark);
        su += charWidths[k] + 0.045;
      }
      su += 0.18;
      for (let k = 0; k < charWidths.length; k++) {
        box(su, su + charWidths[k], ySign0, ySign1, vS0, vS1, C.signDark);
        su += charWidths[k] + 0.045;
      }
    }
    void dir;
  }
  buildVestibule(true);  // NE entrance (Photo 3)
  buildVestibule(false); // NW entrance (Photo 1)

  // ============================================================================
  // 7. ROOFTOP MECHANICAL HVAC UNIT (Placed from 2020 LiDAR: u = 0..6.5, v = 0.5..3.0, y = 9.0..9.4 world y)
  // ============================================================================
  function buildRoofHVAC(u0, u1, v0, v1, hUnit) {
    box(u0, u1, Y_ROOF, Y_ROOF + hUnit, v0, v1, C.mech);
    box(u0 - 0.04, u1 + 0.04, Y_ROOF + hUnit, Y_ROOF + hUnit + 0.07, v0 - 0.04, v1 + 0.04, C.coping);
    // Dark louver grilles on North & South faces
    box(u0 + 0.35, u1 - 0.35, Y_ROOF + 0.25, Y_ROOF + hUnit - 0.18, v0 - 0.03, v0 + 0.01, C.mechDark);
    box(u0 + 0.35, u1 - 0.35, Y_ROOF + 0.25, Y_ROOF + hUnit - 0.18, v1 - 0.01, v1 + 0.03, C.mechDark);
  }
  // Single compact center-south rooftop mechanical unit matching LiDAR returns (9.01, 9.04, 9.40, 8.69 world y)
  buildRoofHVAC(-0.2, 6.4, 0.5, 3.0, 1.22);
  buildRoofHVAC(3.0, 4.7, 0.9, 2.4, 1.56);

  // ============================================================================
  // 8. SOUTH WALKWAY LANDSCAPING (Photo 2!)
  //    Mulch bed, 4 delicate pink-blooming crape myrtle ornamental trees, and 9 dark path bollards
  // ============================================================================
  // Warm tan woodchip mulch strip tightly along South facade (v = +4.86..+7.30, clear of south walkway v > 10)
  {
    const gM = (gy(-20, 6.0) + gy(0, 6.0) + gy(20, 6.0)) / 3;
    box(U_SW1, U_SE0, gM - 0.25, gM + 0.04, V_S + 0.02, 7.28, C.mulch);
  }

  // Helper: tilted branch/stem cylinder from (uA, yA, vA) to (uB, yB, vB)
  function stem(uA, yA, vA, uB, yB, vB, rBot, rTop, segs, col) {
    const dx = uB - uA, dy = yB - yA, dz = vB - vA;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.02) return;
    const g = new THREE.CylinderGeometry(rTop, rBot, len, segs);
    const dirVec = new THREE.Vector3(dx, dy, dz).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec);
    g.applyQuaternion(quat);
    g.translate((uA + uB) / 2, (yA + yB) / 2, (vA + vB) / 2);
    push(g, col);
  }

  // Helper: organic faceted foliage puff (detail = 0 gives 20 tris, detail = 1 gives 80 tris)
  function puff(u, y, v, rx, ry, rz, detail, col, seed) {
    const g = new THREE.IcosahedronGeometry(1, detail);
    g.scale(rx, ry, rz);
    g.rotateY(seed * 2.7);
    g.rotateX(seed * 1.1);
    g.translate(u, y, v);
    push(g, col);
  }

  // 4 delicate pink-blooming crape myrtle ornamental trees (Photo 2!)
  const crapeUs = [-18.4, -9.2, -0.4, 13.6];
  crapeUs.forEach((tu, idx) => {
    const tv = 6.32;
    const g = gy(tu, tv);
    // 3 slender splayed pale grey-tan multi-stems rising from mulch bed
    const stems = [
      [-0.10, -0.06, -0.58, 1.95, -0.35],
      [ 0.08, -0.08,  0.54, 2.08, -0.28],
      [ 0.00,  0.09,  0.04, 2.20,  0.52],
    ];
    for (let s = 0; s < stems.length; s++) {
      const [ou0, ov0, ou1, hy, ov1] = stems[s];
      stem(tu + ou0, g - 0.15, tv + ov0, tu + ou1, g + hy, tv + ov1, 0.055, 0.032, 5, C.barkLight);
    }
    // Airy crown mixing olive-sage leaves (lower/core) & pink-magenta crape myrtle blossoms (outer/upper)
    puff(tu, g + 2.55, tv, 1.25, 0.88, 1.18, 1, C.leafSage, idx + 0.3);
    puff(tu - 0.65, g + 2.38, tv - 0.25, 0.82, 0.66, 0.78, 0, C.leafSage, idx + 1.1);
    puff(tu + 0.62, g + 2.45, tv + 0.20, 0.80, 0.65, 0.75, 0, C.leafSage, idx + 2.2);
    // Pink-magenta crape myrtle blossom clusters (8 crisp puffs per crown)
    const blooms = [
      [-0.82, 2.90, -0.32, 0.68, 0.56, 0.65, C.blossomPink],
      [ 0.80, 2.98, -0.22, 0.72, 0.58, 0.68, C.blossomBright],
      [ 0.02, 3.38,  0.05, 0.82, 0.64, 0.78, C.blossomBright],
      [-0.45, 3.22,  0.48, 0.64, 0.54, 0.62, C.blossomPink],
      [ 0.48, 3.12,  0.52, 0.62, 0.52, 0.60, C.blossomPink],
      [-0.32, 2.75, -0.68, 0.62, 0.50, 0.58, C.blossomDeep],
      [ 0.38, 2.72, -0.62, 0.60, 0.48, 0.56, C.blossomDeep],
      [ 0.05, 2.68,  0.76, 0.60, 0.50, 0.55, C.blossomPink],
    ];
    blooms.forEach(([du, dy, dv, rx, ry, rz, col], bi) => {
      puff(tu + du, g + dy, tv + dv, rx, ry, rz, 0, col, idx * 5 + bi);
    });
  });

  // Row of 9 dark metal bollard path lights along South walkway edge (Photo 2!)
  const bollardUs = [-29.0, -21.8, -14.6, -7.4, -0.2, 7.0, 14.2, 21.4, 28.6];
  for (const bu of bollardUs) {
    const bv = 7.48;
    const g = gy(bu, bv);
    cyl(bu, bv, g - 0.16, g + 0.76, 0.072, 0.078, 8, C.bollard);
    cyl(bu, bv, g + 0.76, g + 0.88, 0.066, 0.066, 8, C.lampGlow, 0.95);
    cyl(bu, bv, g + 0.88, g + 0.93, 0.080, 0.082, 8, C.bollard);
  }

  // ============================================================================
  // 9. EAST ENTRANCE & NORTH PASEO SITE DETAILS (Photos 1 & 3!)
  //    Dark-purple ornamental plum tree beside terracotta tower, concrete bench,
  //    square tan trash bin, yellow fire hydrant on NE lawn corner, & north shrubs.
  // ============================================================================
  // Dark-purple ornamental plum tree tucked directly north of the East terracotta tower (Photo 3!)
  {
    const pu = 32.45, pv = -2.45;
    const g = gy(pu, pv);
    // Multi-stemmed dark trunk
    stem(pu, g - 0.18, pv, pu - 0.12, g + 2.35, pv - 0.10, 0.11, 0.065, 6, C.barkDark);
    stem(pu - 0.04, g + 0.80, pv + 0.04, pu + 0.55, g + 2.45, pv - 0.35, 0.065, 0.038, 5, C.barkDark);
    stem(pu + 0.04, g + 0.95, pv - 0.06, pu - 0.45, g + 2.60, pv + 0.30, 0.06, 0.035, 5, C.barkDark);
    // Lush dark burgundy-purple rounded-conical crown hugging the terracotta tower (y = 2.0..6.2 m)
    puff(pu, g + 3.75, pv, 1.75, 1.55, 1.65, 1, C.plumDark, 1.2);
    puff(pu + 0.55, g + 3.20, pv - 0.65, 1.20, 1.05, 1.15, 1, C.plumMid, 2.4);
    puff(pu - 0.55, g + 3.35, pv - 0.45, 1.15, 1.00, 1.10, 0, C.plumDark, 3.1);
    puff(pu + 0.15, g + 4.95, pv - 0.15, 1.22, 1.12, 1.15, 1, C.plumMid, 4.7);
    puff(pu - 0.15, g + 2.65, pv + 0.45, 1.15, 0.92, 1.05, 0, C.plumDeep, 5.5);
    puff(pu + 0.72, g + 4.25, pv + 0.10, 0.98, 0.92, 0.95, 0, C.plumMid, 6.3);
    puff(pu - 0.10, g + 5.75, pv - 0.10, 0.78, 0.68, 0.74, 0, C.plumMid, 7.1);
  }

  // Light concrete bench just outside NE corner column (Photo 3!)
  {
    const bu = 31.25, bv = -7.55;
    const g = gy(bu, bv);
    // Two inset concrete support legs
    box(bu - 0.72, bu - 0.48, g - 0.18, g + 0.36, bv - 0.21, bv + 0.21, C.concreteDark);
    box(bu + 0.48, bu + 0.72, g - 0.18, g + 0.36, bv - 0.21, bv + 0.21, C.concreteDark);
    // Smooth overhanging concrete slab seat
    box(bu - 0.92, bu + 0.92, g + 0.36, g + 0.47, bv - 0.26, bv + 0.26, C.concrete);
  }

  // Square tan aggregate trash bin along North edge just west of NE entrance (Photo 3!)
  {
    const tu = 26.65, tv = -7.65;
    const g = gy(tu, tv);
    box(tu - 0.28, tu + 0.28, g - 0.16, g + 0.82, tv - 0.28, tv + 0.28, C.trashTan);
    box(tu - 0.31, tu + 0.31, g + 0.82, g + 0.89, tv - 0.31, tv + 0.31, C.trashRim);
    box(tu - 0.18, tu + 0.18, g + 0.88, g + 0.91, tv - 0.18, tv + 0.18, C.trashHole);
  }

  // Small bright yellow fire hydrant seated on the NE lawn corner clear of paved walkways
  {
    const hu = 34.20, hv = -4.20;
    const g = gy(hu, hv);
    // Ground concrete collar pad
    cyl(hu, hv, g - 0.14, g + 0.04, 0.24, 0.26, 10, C.concrete);
    // Hydrant base flange & cast-iron yellow barrel
    cyl(hu, hv, g + 0.04, g + 0.11, 0.145, 0.155, 10, C.hydrantDark);
    cyl(hu, hv, g + 0.11, g + 0.56, 0.110, 0.115, 10, C.hydrant);
    // Upper neck flange & domed bonnet + pentagon operating nut
    cyl(hu, hv, g + 0.56, g + 0.62, 0.140, 0.140, 10, C.hydrantDark);
    cyl(hu, hv, g + 0.62, g + 0.72, 0.065, 0.125, 10, C.hydrant);
    cyl(hu, hv, g + 0.72, g + 0.78, 0.036, 0.042, 6, C.hydrantDark);
    // Two opposing side hose nozzles (along u) + front steamer nozzle (along -v)
    const nozU = new THREE.CylinderGeometry(0.048, 0.048, 0.32, 8).rotateZ(Math.PI / 2).translate(hu, g + 0.43, hv);
    push(nozU, C.hydrantDark);
    const nozV = new THREE.CylinderGeometry(0.060, 0.060, 0.18, 8).rotateX(Math.PI / 2).translate(hu, g + 0.40, hv - 0.09);
    push(nozV, C.hydrant);
  }

  // Neat trimmed dark-green foundation hedge tucked along North facade base (Photos 1 & 3!)
  const northShrubs = [
    [-27.8, -12.5],
    [-10.5,   4.5],
    [  6.5,  25.2],
  ];
  for (const [su0, su1] of northShrubs) {
    const g = gy((su0 + su1) / 2, V_N - 0.35);
    box(su0, su1, g - 0.18, g + 0.58, V_N - 0.68, V_N - 0.04, C.hedge);
    box(su0 + 0.06, su1 - 0.06, g + 0.58, g + 0.72, V_N - 0.62, V_N - 0.10, C.hedgeTop);
  }

  // ============================================================================
  // 10. MERGE ALL PARTS INTO ONE SINGLE MESH (1 DRAW CALL, NON-INDEXED, NO UVS)
  // ============================================================================
  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(cx, y0, cz);
  mesh.rotation.y = rotY;
  return mesh;
}
