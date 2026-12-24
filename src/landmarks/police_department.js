// landmarks/police_department.js: University Police Department (UPD) & Parking Services, OSM w359599136,
// 377 S 7th St (east side of South Parking Garage, facing S 7th St U-turn and Washburn Hall).
//
// Seen at ground level (Wikimedia Commons / Mapillary street sequence by jleistman20, 10 Jan 2020, driving north
//   and south along S 7th St from E San Salvador St to the SRAC U-turn — images 811966246362281, 2591523977820554,
//   142778724497241, 930607604437025, 229004985660413, 3849847715137485, 743394569682462, 203450468279624,
//   1774253409451382, 840336720168427):
//   - Three-story narrow frontage attached directly to the east face of South Parking Garage (no north return wing;
//     the north end opens onto the SPG vehicle exit ramp with a silver guardrail and recessed round corner column).
//   - Light silver-grey metal composite panel facade on the north glazed corner/bay, canted central entrance bay,
//     and long south wing; warm beige stucco on the north stair/mechanical block, north link wall, south tower, and
//     south corner screen wall.
//   - Deep burgundy/maroon standing-seam sloped shed roof with deep east eave overhang, stepping up over the
//     outward-leaning (canted) 2nd–3rd floor central entrance bay above the recessed "377" glass lobby doors.
//   - Three-lane dark recessed South Garage vehicle entrance just south of the center bay with concrete piers and
//     overhead signs, continuous 2nd/3rd floor ribbon windows across the south wing, dark grey tiled base with
//     translucent glass-block clerestory bands, and a tall 3-story gridded window bay beside the south tower.
//   - Tall warm cream/beige stucco south tower, tall walled south-east corner courtyard (~4 m high), two white
//     flagpoles (US & California flags) at the SE corner, and rooftop radio antenna masts behind the center bay.
// Seen in overheads: data-images/main-campus/UPD/seventh-street.jpg, map.png, and SPG/south-parking-garage.jpg
//   (flat grey roof terrace behind the burgundy shed roof, north penthouse box, south tower, south walled yard).
// Measured (2020 USGS 3DEP LiDAR & OSM footprint): no north return; flat back deck y = 13.28 m, north penthouse
//   y = 17.04 m, south tower y = 16.95 m, wing burgundy roof ridge y = 15.40 m -> eave 12.95 m, raised center bay
//   roof ridge y = 16.45 m -> eave 12.75 m, south courtyard screen wall y = 3.95 m, rooftop antenna peak ~22.5 m.
// Inferred: exact rooftop HVAC box sizes on the back deck, rear service door proportions inside the south yard,
//   interior ceiling lighting spacing inside the 3-lane garage entry bay.
// Frame: same campus axes as south_parking_garage.js:
//   u = 0.8585x - 0.5128z (east-north-east), v = 0.5128x + 0.8585z (south-south-east).
import { addBlockText } from './garage_kit.js';

const COS = 0.8585, SIN = 0.5128;
const toWorld = (u, v) => [COS * u + SIN * v, -SIN * u + COS * v];

const UW = -24.92;   // west join against SPG east bands (SPG E = -24.95 -> 3 cm clearance, zero z-fighting)
const UE = -13.35;   // main east facade plane along S 7th St
const VN = 176.95;   // north wall beside SPG vehicle exit lane
const VS = 258.70;   // south face of the south tower
const V_TWR = 248.70; // join between south wing and south tower
const V_CB0 = 203.90, V_CB1 = 211.55; // center canted entrance bay span
const FOOT = -0.50;  // buried below surrounding terrain (0.59..1.07 m)

const C = {
  panel: '#c5cdd3',      // light silver-grey architectural metal composite panels
  panelSeam: '#9ba5ad',  // panel joint / trim accent
  stucco: '#dccbb6',     // warm beige-tan stucco (matches north block, link, south tower, SPG)
  stuccoTrim: '#e8dccb', // coping / fascia light stucco trim
  baseTile: '#6d7175',   // dark grey tiled ground-floor wainscot
  glassBlock: '#aab8b8', // frosty translucent glass-block clerestory bands
  gbGrid: '#7b8a8d',     // glass-block frame / mortar divider
  glass: '#32495d',      // deep blue-grey curtain-wall & ribbon glazing
  mullion: '#b4bec6',    // bright silver anodized aluminum mullions
  roof: '#7c3531',       // burgundy / oxblood standing-seam sloped shed roof
  roofRib: '#672926',    // standing-seam rib & shadow trim
  soffit: '#522422',     // deep burgundy-brown roof overhang soffit
  deck: '#8d8a84',       // flat grey roof terrace & tower roofs
  hvac: '#a4a7aa',       // rooftop mechanical boxes
  dark: '#1f2226',       // recessed garage vehicle entry & dark lobby shadow
  asphalt: '#4a4e54',    // garage entry driveway apron
  paving: '#c8c3b8',     // recessed entry & courtyard concrete slab
  signBlue: '#1c4f8a',   // SJSU blue signage
  signWhite: '#eef2f5',  // white lettering & sign backing
  lamp: '#efe9d2',       // warm overhead garage entry lights
  rail: '#c8cdd2',       // silver tubular guardrails, masts & flagpoles
  bollard: '#d9a528',    // yellow safety bollards at garage entry
  flagRed: '#b4302c',
  flagWhite: '#f0eee8',
  flagBlue: '#213f78',
  flagBear: '#6e4a2e',
  gold: '#d4a63a',
};

export default function policeDepartment({ THREE, building, paint, mergeGeometries, material }) {
  const parts = {};
  const tri = (hex, a, b, c) => (parts[hex] ??= []).push(...a, ...b, ...c);
  const quad = (hex, a, b, c, d) => { tri(hex, a, b, c); tri(hex, a, c, d); }; // [u, y, v]

  // Axis-aligned box in (u, y, v)
  const box = (hex, u0, u1, v0, v1, y0, y1) => {
    if (u0 > u1) [u0, u1] = [u1, u0];
    if (v0 > v1) [v0, v1] = [v1, v0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    const p = [
      [u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1],
      [u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1],
    ];
    quad(hex, p[4], p[7], p[6], p[5]); // +y top
    quad(hex, p[0], p[1], p[2], p[3]); // -y bottom
    quad(hex, p[0], p[4], p[5], p[1]); // -v north
    quad(hex, p[3], p[2], p[6], p[7]); // +v south
    quad(hex, p[0], p[3], p[7], p[4]); // -u west
    quad(hex, p[1], p[5], p[6], p[2]); // +u east
  };

  // Prism along v (v0..v1) defined by 4 corners in (u, y): bl, br, tr, tl (CCW looking from +v)
  const prismV = (hex, v0, v1, bl, br, tr, tl) => {
    const p0 = ([u, y]) => [u, y, v0], p1 = ([u, y]) => [u, y, v1];
    quad(hex, p0(bl), p0(tl), p0(tr), p0(br)); // -v north end
    quad(hex, p1(bl), p1(br), p1(tr), p1(tl)); // +v south end
    quad(hex, p0(bl), p0(br), p1(br), p1(bl)); // bottom
    quad(hex, p0(br), p0(tr), p1(tr), p1(br)); // east / front face
    quad(hex, p0(tr), p0(tl), p1(tl), p1(tr)); // top
    quad(hex, p0(tl), p0(bl), p1(bl), p1(tl)); // west / back face
  };

  // Vertical prism / cylinder (n sides)
  const cyl = (hex, u, v, r0, r1, y0, y1, n = 10, cap = true) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      quad(hex,
        [u + c0 * r0, y0, v + s0 * r0], [u + c1 * r0, y0, v + s1 * r0],
        [u + c1 * r1, y1, v + s1 * r1], [u + c0 * r1, y1, v + s0 * r1]);
      if (cap) {
        tri(hex, [u, y1, v], [u + c0 * r1, y1, v + s0 * r1], [u + c1 * r1, y1, v + s1 * r1]);
      }
    }
  };

  // East-facing gridded window panel proud of wall face uFace
  const eastWindow = (uFace, v0, v1, y0, y1, cols, rows, frame = 0.09, mull = 0.055) => {
    const uG = uFace + 0.025, uM = uFace + 0.055;
    quad(C.glass, [uG, y0, v1], [uG, y0, v0], [uG, y1, v0], [uG, y1, v1]);
    // Outer frame
    box(C.mullion, uFace, uM, v0, v0 + frame, y0, y1);
    box(C.mullion, uFace, uM, v1 - frame, v1, y0, y1);
    box(C.mullion, uFace, uM, v0, v1, y0, y0 + frame);
    box(C.mullion, uFace, uM, v0, v1, y1 - frame, y1);
    // Inner mullions
    for (let i = 1; i < cols; i++) {
      const v = v0 + (v1 - v0) * i / cols;
      box(C.mullion, uFace, uM, v - mull / 2, v + mull / 2, y0 + frame, y1 - frame);
    }
    for (let j = 1; j < rows; j++) {
      const y = y0 + (y1 - y0) * j / rows;
      box(C.mullion, uFace, uM, v0 + frame, v1 - frame, y - mull / 2, y + mull / 2);
    }
  };

  // North-facing gridded window panel proud of wall face vFace (facing -v)
  const northWindow = (vFace, u0, u1, y0, y1, cols, rows, frame = 0.09, mull = 0.055) => {
    const vG = vFace - 0.025, vM = vFace - 0.055;
    quad(C.glass, [u1, y0, vG], [u0, y0, vG], [u0, y1, vG], [u1, y1, vG]);
    box(C.mullion, u0, u0 + frame, vM, vFace, y0, y1);
    box(C.mullion, u1 - frame, u1, vM, vFace, y0, y1);
    box(C.mullion, u0, u1, vM, vFace, y0, y0 + frame);
    box(C.mullion, u0, u1, vM, vFace, y1 - frame, y1);
    for (let i = 1; i < cols; i++) {
      const u = u0 + (u1 - u0) * i / cols;
      box(C.mullion, u - mull / 2, u + mull / 2, vM, vFace, y0 + frame, y1 - frame);
    }
    for (let j = 1; j < rows; j++) {
      const y = y0 + (y1 - y0) * j / rows;
      box(C.mullion, u0 + frame, u1 - frame, vM, vFace, y - mull / 2, y + mull / 2);
    }
  };

  // Translucent glass-block horizontal clerestory band (east-facing)
  const eastGlassBlock = (uFace, v0, v1, y0, y1, cols = 6) => {
    const uG = uFace + 0.02, uF = uFace + 0.045;
    quad(C.glassBlock, [uG, y0, v1], [uG, y0, v0], [uG, y1, v0], [uG, y1, v1]);
    box(C.gbGrid, uFace, uF, v0, v1, y0, y0 + 0.06);
    box(C.gbGrid, uFace, uF, v0, v1, y1 - 0.06, y1);
    box(C.gbGrid, uFace, uF, v0, v0 + 0.06, y0, y1);
    box(C.gbGrid, uFace, uF, v1 - 0.06, v1, y0, y1);
    const ym = (y0 + y1) / 2;
    box(C.gbGrid, uFace, uF, v0 + 0.06, v1 - 0.06, ym - 0.02, ym + 0.02);
    for (let i = 1; i < cols; i++) {
      const v = v0 + (v1 - v0) * i / cols;
      box(C.gbGrid, uFace, uF, v - 0.022, v + 0.022, y0 + 0.06, y1 - 0.06);
    }
  };

  // =========================================================================
  // 1. BACK FLAT-ROOF CORE & ROOFTOP PENTHOUSES / TOWERS (2020 LiDAR heights)
  // =========================================================================
  // Flat back volume behind sloped burgundy roof: u = UW..-19.1, v = 184.8..V_TWR, top y = 13.28
  box(C.stucco, UW, -19.1, 184.8, V_TWR, FOOT, 13.26);
  // Flat grey roof deck + low perimeter coping on back terrace
  box(C.deck, UW + 0.05, -19.15, 184.8, V_TWR, 13.24, 13.30);
  box(C.stuccoTrim, UW, UW + 0.28, 184.8, V_TWR, 13.28, 13.52);

  // Rooftop HVAC mechanical units on flat back deck (inferred sizes, LiDAR-consistent height ~14.4 m)
  for (const [v0, v1] of [[191.5, 195.8], [220.0, 224.8], [233.0, 237.2]]) {
    box(C.hvac, -23.8, -20.6, v0, v1, 13.28, 14.35);
    box(C.panelSeam, -23.6, -20.8, v0 + 0.2, v1 - 0.2, 14.35, 14.46);
  }

  // Police radio communications antenna masts behind center bay (seen in Mapillary & LiDAR ~22.5 m)
  const mastBase = 13.28;
  cyl(C.rail, -23.4, 213.8, 0.10, 0.05, mastBase, 22.4, 8);
  cyl(C.rail, -21.8, 212.6, 0.07, 0.04, mastBase, 19.6, 8);
  cyl(C.rail, -22.2, 215.2, 0.06, 0.035, mastBase, 18.8, 8);
  for (const h of [17.8, 19.8, 21.4]) {
    box(C.rail, -24.2, -22.6, 213.75, 213.85, h, h + 0.07);
    box(C.rail, -23.45, -23.35, 213.0, 214.6, h, h + 0.07);
  }
  box(C.rail, -22.5, -21.1, 212.56, 212.64, 18.4, 18.46);

  // North penthouse / stair-elevator block: u = UW..-17.4, v = VN..184.8, top y = 17.04 (parapet 17.30)
  box(C.stucco, UW, -17.4, VN, 184.8, FOOT, 17.04);
  box(C.deck, UW + 0.35, -17.75, VN + 0.35, 184.45, 17.02, 17.08);
  // North penthouse parapet rim
  box(C.stuccoTrim, UW, -17.4, VN, VN + 0.35, 17.04, 17.32);
  box(C.stuccoTrim, UW, -17.4, 184.45, 184.8, 17.04, 17.32);
  box(C.stuccoTrim, UW, UW + 0.35, VN + 0.35, 184.45, 17.04, 17.32);
  box(C.stuccoTrim, -17.75, -17.4, VN + 0.35, 184.45, 17.04, 17.32);
  // Subtle horizontal stucco reveal joints on the north block wall (seen in Mapillary uturn_s)
  for (const y of [4.45, 8.55, 12.65]) {
    box(C.panelSeam, UW + 0.05, -17.45, VN - 0.025, VN + 0.01, y - 0.03, y + 0.03);
  }

  // South tower block: u = UW..-14.50, v = V_TWR..VS, top y = 16.95 (parapet 17.35)
  const UE_TWR = -14.50;
  box(C.stucco, UW, UE_TWR, V_TWR, VS, FOOT, 16.95);
  // The name on the south and the east wall of the tower (picture of March 2026).
  const NAME = '#8a8072';
  for (const [text, y, w] of [['UNIVERSITY', 9.3, 4.2], ['POLICE DEPARTMENT', 8.5, 6.6]]) {
    addBlockText(text, { sCenter: 0, yCenter: y, letterH: 0.55, maxW: w, emitRect: (a, b, y0, y1) => box(NAME, -19.4 + a, -19.4 + b, VS, VS + 0.05, y0, y1) });
    addBlockText(text, { sCenter: 0, yCenter: y, letterH: 0.45, maxW: w * 0.8, emitRect: (a, b, y0, y1) => box(NAME, UE_TWR + 0.02, UE_TWR + 0.07, 254.6 - b, 254.6 - a, y0, y1) });
  }
  box(C.deck, UW + 0.38, UE_TWR - 0.38, V_TWR + 0.38, VS - 0.38, 16.93, 16.99);
  // South tower parapet rim
  box(C.stuccoTrim, UW, UE_TWR, V_TWR, V_TWR + 0.38, 16.95, 17.36);
  box(C.stuccoTrim, UW, UE_TWR, VS - 0.38, VS, 16.95, 17.36);
  box(C.stuccoTrim, UW, UW + 0.38, V_TWR + 0.38, VS - 0.38, 16.95, 17.36);
  box(C.stuccoTrim, UE_TWR - 0.38, UE_TWR, V_TWR + 0.38, VS - 0.38, 16.95, 17.36);
  // Subtle horizontal architectural score bands on east & south faces of the south tower
  for (const y of [4.45, 8.55, 12.65]) {
    box(C.panelSeam, UE_TWR - 0.01, UE_TWR + 0.025, V_TWR + 0.05, VS - 0.05, y - 0.03, y + 0.03);
    box(C.panelSeam, UW + 0.05, UE_TWR - 0.05, VS - 0.01, VS + 0.025, y - 0.03, y + 0.03);
  }
  // Recessed service doorway on south face of the south tower (seen in seventh-street.jpg)
  box(C.dark, -21.2, -18.2, VS - 0.01, VS + 0.03, 1.05, 3.35);
  box(C.panelSeam, -21.3, -18.1, VS, VS + 0.06, 3.35, 3.55);

  // =========================================================================
  // 2. EAST FRONTAGE SECTIONS (NORTH -> SOUTH, ALL GROUND-PHOTO VERIFIED)
  // =========================================================================

  // --- SECTION A: NE Corner Glazed Tower & Recessed Corner Column (v = 176.95..183.0) ---
  // Recessed ground floor core inside the open corner portico
  box(C.baseTile, -19.1, -15.4, 179.3, 183.0, FOOT, 2.48);
  box(C.stucco, -19.1, -15.4, 179.3, 183.0, 2.48, 4.45);
  // Glass-block clerestory band wrapping east and north recessed ground walls (Mapillary uturn_s)
  eastGlassBlock(-15.4, 179.45, 182.85, 2.52, 3.58, 5);
  quad(C.glassBlock, [-15.48, 2.52, 179.28], [-17.2, 2.52, 179.28], [-17.2, 3.58, 179.28], [-15.48, 3.58, 179.28]);
  box(C.gbGrid, -17.25, -15.42, 179.25, 179.30, 2.50, 2.56);
  box(C.gbGrid, -17.25, -15.42, 179.25, 179.30, 3.54, 3.60);
  box(C.gbGrid, -17.25, -15.42, 179.25, 179.30, 3.03, 3.07);
  for (let u = -16.8; u < -15.6; u += 0.45) {
    box(C.gbGrid, u - 0.02, u + 0.02, 179.25, 179.30, 2.56, 3.54);
  }
  // Dark grey tiled base on north recessed wall
  box(C.baseTile, -17.4, -15.4, 179.27, 179.31, FOOT, 2.48);
  // Grey metal service door on north recessed wall beside the column
  box(C.panelSeam, -17.3, -16.1, 179.24, 179.32, 0.85, 3.10);
  // Round beige concrete corner column supporting cantilevered floors 2-3 (Mapillary uturn_s)
  cyl(C.stucco, -13.92, 177.52, 0.34, 0.34, FOOT, 4.48, 12, false);
  // Blue SJSU directional sign mounted on the corner column ("POLICE / PARKING SERVICES")
  box(C.signBlue, -14.15, -13.68, 177.12, 177.20, 2.75, 3.65);
  box(C.signWhite, -14.15, -13.68, 177.11, 177.14, 3.52, 3.65);
  // Silver tubular guardrail along the north SPG exit ramp edge (Mapillary uturn_s)
  for (const h of [0.55, 1.02]) {
    box(C.rail, -24.4, -14.6, 176.22, 176.29, 0.88 + h, 0.94 + h);
  }
  for (let u = -24.3; u <= -14.6; u += 1.6) {
    cyl(C.rail, u, 176.25, 0.03, 0.03, FOOT, 1.92, 6, false);
  }
  // Cantilevered floors 2-3 silver-grey metal panel volume at NE corner
  box(C.panel, -17.4, UE, VN, 183.0, 4.45, 13.05);
  // Corner-wrapping curtain-wall windows (floors 2 & 3, both east and north faces)
  eastWindow(UE, 177.08, 182.65, 5.42, 8.38, 3, 3);
  eastWindow(UE, 177.08, 182.65, 9.38, 12.35, 3, 3);
  northWindow(VN, -17.25, UE - 0.12, 5.42, 8.38, 2, 3);
  northWindow(VN, -17.25, UE - 0.12, 9.38, 12.35, 2, 3);

  // --- SECTION B: North 3-Story Glazed Silver-Panel Bay (v = 183.0..191.2) ---
  box(C.panel, -19.1, UE, 183.0, 191.2, FOOT, 13.05);
  eastWindow(UE, 183.55, 190.75, 1.48, 4.18, 4, 2);
  eastWindow(UE, 183.55, 190.75, 5.42, 8.38, 4, 3);
  eastWindow(UE, 183.55, 190.75, 9.38, 12.35, 4, 3);
  // Vertical expansion seam between corner and bay
  box(C.panelSeam, UE - 0.01, UE + 0.03, 182.95, 183.08, 0.8, 12.95);

  // --- SECTION C: North Recessed Warm Stucco & Glass-Block Link (v = 191.2..203.9) ---
  const UE_LINK = UE - 0.22;
  box(C.stucco, -19.1, UE_LINK, 191.2, V_CB0, FOOT, 13.05);
  box(C.baseTile, UE_LINK - 0.02, UE_LINK + 0.03, 191.2, V_CB0, FOOT, 2.42);
  // Three horizontal glass-block bands (1st, 2nd, 3rd floor — seen in Mapillary up_07 & up_09)
  eastGlassBlock(UE_LINK, 192.0, 203.2, 2.48, 3.45, 9);
  eastGlassBlock(UE_LINK, 192.0, 203.2, 6.25, 7.25, 9);
  eastGlassBlock(UE_LINK, 192.0, 203.2, 10.10, 11.10, 9);

  // --- SECTION D: Center Canted Entrance Bay (v = 203.9..211.55) ---
  // Back structural core behind the canted volume
  box(C.stucco, -19.1, -13.70, V_CB0, V_CB1, FOOT, 13.45);
  // Ground-floor recessed main UPD & Parking Services lobby entrance
  box(C.paving, -13.75, -11.5, V_CB0, V_CB1, FOOT, 0.84);
  // Flanking piers at ground level
  box(C.panel, -13.70, -13.10, V_CB0, V_CB0 + 0.72, FOOT, 4.30);
  box(C.panel, -13.70, -13.10, V_CB1 - 0.72, V_CB1, FOOT, 4.30);
  // Glazed storefront & double entry doors at u = -13.68
  eastWindow(-13.70, V_CB0 + 0.75, V_CB1 - 0.75, 0.86, 3.25, 4, 1, 0.08, 0.06);
  // Transom grille above entrance doors
  box(C.panelSeam, -13.70, -13.62, V_CB0 + 0.75, V_CB1 - 0.75, 3.25, 4.18);
  for (let y = 3.38; y <= 4.08; y += 0.16) {
    box(C.dark, -13.62, -13.58, V_CB0 + 0.85, V_CB1 - 0.85, y, y + 0.07);
  }
  // Crisp white address "377" centered above the lobby doors (viewer faces -u, so left->right is decreasing v)
  const vMidCB = (V_CB0 + V_CB1) * 0.5;
  box(C.dark, -13.64, -13.58, vMidCB - 0.55, vMidCB + 0.55, 3.22, 3.56);
  addBlockText('377', {
    sCenter: 0, yCenter: 3.39, letterH: 0.22,
    emitRect: (a, b, y0, y1) => quad(C.signWhite, [-13.56, y0, vMidCB - a], [-13.56, y0, vMidCB - b], [-13.56, y1, vMidCB - b], [-13.56, y1, vMidCB - a]),
  });

  // Outward-leaning (canted) 2nd-3rd floor silver-grey metal bay (Mapillary up_07, up_south, up_09)
  const Y_CB0 = 4.25, Y_CB1 = 12.75;
  const U_CB_BOT = -13.18, U_CB_TOP = -11.30; // leans 1.88 m outward toward 7th St
  const cantU = y => U_CB_BOT + (U_CB_TOP - U_CB_BOT) * ((y - Y_CB0) / (Y_CB1 - Y_CB0));
  prismV(C.panel, V_CB0, V_CB1, [-13.70, Y_CB0], [U_CB_BOT, Y_CB0], [U_CB_TOP, Y_CB1], [-13.70, Y_CB1]);

  // Two large canted 3x3 gridded windows following the exact lean of the center bay
  const cantedWindow = (v0, v1, y0, y1, cols, rows) => {
    const du = 0.03, dm = 0.06, fr = 0.10, mw = 0.055;
    const u0 = cantU(y0), u1 = cantU(y1);
    quad(C.glass, [u0 + du, y0, v1], [u0 + du, y0, v0], [u1 + du, y1, v0], [u1 + du, y1, v1]);
    // Outer frame strips along sloped plane
    const stripV = (va, vb, ya, yb) => {
      const ua = cantU(ya), ub = cantU(yb);
      quad(C.mullion, [ua + dm, ya, vb], [ua + dm, ya, va], [ub + dm, yb, va], [ub + dm, yb, vb]);
    };
    stripV(v0, v0 + fr, y0, y1);
    stripV(v1 - fr, v1, y0, y1);
    stripV(v0, v1, y0, y0 + fr);
    stripV(v0, v1, y1 - fr, y1);
    for (let i = 1; i < cols; i++) {
      const v = v0 + (v1 - v0) * i / cols;
      stripV(v - mw / 2, v + mw / 2, y0 + fr, y1 - fr);
    }
    for (let j = 1; j < rows; j++) {
      const y = y0 + (y1 - y0) * j / rows;
      stripV(v0 + fr, v1 - fr, y - mw / 2, y + mw / 2);
    }
  };
  cantedWindow(V_CB0 + 0.72, V_CB1 - 0.72, 5.15, 8.22, 3, 3);
  cantedWindow(V_CB0 + 0.72, V_CB1 - 0.72, 9.10, 12.18, 3, 3);

  // --- SECTION E: 3-Lane South Garage Vehicle Entrance (v = 211.55..224.2) ---
  const V_GAR1 = 224.20;
  // Recessed dark interior back wall, side cheeks, ceiling slab, and driveway apron
  box(C.dark, -19.1, -18.5, V_CB1, V_GAR1, FOOT, 4.45);
  box(C.dark, -18.5, UE, V_CB1, V_CB1 + 0.35, FOOT, 4.45);
  box(C.dark, -18.5, UE, V_GAR1 - 0.35, V_GAR1, FOOT, 4.45);
  box(C.dark, -18.5, UE, V_CB1, V_GAR1, 4.18, 4.45);
  box(C.asphalt, -18.6, UE + 0.05, V_CB1, V_GAR1, FOOT, 0.96);
  // Two sturdy concrete lane-divider piers + yellow protective bollards (Mapillary dn_north & dn_31)
  for (const vc of [215.7, 219.9]) {
    box(C.stucco, UE - 0.95, UE - 0.10, vc - 0.32, vc + 0.32, FOOT, 4.25);
    box(C.baseTile, UE - 0.98, UE - 0.07, vc - 0.34, vc + 0.34, FOOT, 1.85);
    cyl(C.bollard, UE + 0.08, vc, 0.08, 0.08, 0.80, 1.82, 8);
  }
  // Overhead "SOUTH GARAGE ENTRANCE" clearance signs & ceiling light tubes inside the 3 bays
  for (const [va, vb] of [[212.1, 215.2], [216.2, 219.4], [220.4, 223.7]]) {
    const vm = (va + vb) * 0.5;
    box(C.signBlue, UE - 0.16, UE - 0.06, vm - 0.95, vm + 0.95, 3.45, 3.92);
    box(C.signWhite, UE - 0.06, UE - 0.03, vm - 0.82, vm + 0.82, 3.60, 3.78);
    box(C.lamp, -16.8, -14.8, vm - 0.65, vm + 0.65, 4.08, 4.18);
  }

  // --- SECTION F: South Wing Long Ribbon-Window Facade & South Glazed Bay (v = 211.55..V_TWR) ---
  // Floors 2 & 3 continuous silver-grey metal cladding spanning above garage entry & south wing
  box(C.panel, -19.1, UE, V_CB1, V_TWR, 4.40, 13.05);
  // Ground floor south of garage entrance (v = 224.2..240.2): dark grey base + glass-block band + stucco lintel
  const V_SG0 = 240.20;
  box(C.baseTile, -19.1, UE, V_GAR1, V_SG0, FOOT, 2.52);
  box(C.stucco, -19.1, UE, V_GAR1, V_SG0, 2.52, 4.42);
  eastGlassBlock(UE, V_GAR1 + 0.35, V_SG0 - 0.35, 2.56, 3.62, 12);
  // Continuous 2nd & 3rd floor horizontal ribbon windows across garage entry & south wing (Mapillary dn_north, dn_31, dn_mid)
  eastWindow(UE, V_CB1 + 0.55, V_SG0 - 0.35, 5.62, 7.62, 22, 1, 0.08, 0.055);
  eastWindow(UE, V_CB1 + 0.55, V_SG0 - 0.35, 9.52, 11.52, 22, 1, 0.08, 0.055);
  // Subtle horizontal metal panel joint lines across the south wing spandrels
  for (const y of [4.42, 8.55, 12.28]) {
    box(C.panelSeam, UE - 0.01, UE + 0.02, V_CB1 + 0.05, V_SG0, y - 0.02, y + 0.02);
  }

  // South 3-story glazed curtain-wall bay right beside the South Tower (v = 240.2..248.7, Mapillary dn_mid)
  box(C.panel, -19.1, UE, V_SG0, V_TWR, FOOT, 13.05);
  eastWindow(UE, V_SG0 + 0.45, V_TWR - 0.55, 1.45, 4.15, 4, 2);
  eastWindow(UE, V_SG0 + 0.45, V_TWR - 0.55, 5.25, 8.28, 4, 3);
  eastWindow(UE, V_SG0 + 0.45, V_TWR - 0.55, 9.20, 12.25, 4, 3);
  box(C.panelSeam, UE - 0.01, UE + 0.03, V_SG0 - 0.05, V_SG0 + 0.05, 0.8, 12.95);

  // =========================================================================
  // 3. DEEP BURGUNDY SLOPED SHED ROOF & RAISED CENTER CANOPY ROOF (LiDAR fit)
  // =========================================================================
  // Wing sloped roof: ridge u = -19.2, y = 15.42 -> eave u = -12.35, y = 12.95 (thickness 0.34 m)
  const addShedRoof = (v0, v1, uBack, yBack, uFront, yFront, thick = 0.34) => {
    // Upper burgundy roof slab
    prismV(C.roof, v0, v1,
      [uBack, yBack - thick], [uFront, yFront - thick],
      [uFront, yFront], [uBack, yBack]);
    // Darker soffit strip underneath the projecting overhang
    const uWall = Math.max(uBack, UE);
    if (uFront > uWall - 0.5) {
      prismV(C.soffit, v0 + 0.04, v1 - 0.04,
        [uWall - 0.2, yFront - thick + (yBack - yFront) * (uFront - (uWall - 0.2)) / (uFront - uBack) - 0.04],
        [uFront - 0.04, yFront - thick - 0.04],
        [uFront - 0.04, yFront - thick],
        [uWall - 0.2, yFront - thick + (yBack - yFront) * (uFront - (uWall - 0.2)) / (uFront - uBack)]);
    }
    // Vertical back wall closing the wedge down to the 13.28 flat terrace
    box(C.roofRib, uBack - 0.16, uBack + 0.05, v0, v1, 13.05, yBack - thick + 0.05);
    // Standing-seam metal ribs running down the slope every ~2.5 m
    const nRibs = Math.max(2, Math.round((v1 - v0) / 2.5));
    for (let i = 1; i < nRibs; i++) {
      const vr = v0 + (v1 - v0) * i / nRibs;
      prismV(C.roofRib, vr - 0.035, vr + 0.035,
        [uBack, yBack - 0.02], [uFront, yFront - 0.02],
        [uFront, yFront + 0.045], [uBack, yBack + 0.045]);
    }
    // Exposed roof brackets along the east overhang soffit (Mapillary uturn_s & dn_north)
    const nBrk = Math.max(2, Math.round((v1 - v0) / 4.2));
    for (let i = 0; i <= nBrk; i++) {
      const vb = v0 + 0.35 + (v1 - v0 - 0.70) * (i / nBrk);
      box(C.soffit, uFront - 1.15, uFront - 0.15, vb - 0.08, vb + 0.08, yFront - thick - 0.28, yFront - thick);
    }
  };

  // North wing burgundy roof (from north penthouse east edge u=-17.45 at v=176.95..184.8, full depth from v=184.8..203.9)
  addShedRoof(VN - 0.25, 184.85, -17.42, 14.82, -12.35, 12.95);
  addShedRoof(184.85, V_CB0, -19.20, 15.42, -12.35, 12.95);
  // South wing burgundy roof (v = 211.55..248.70)
  addShedRoof(V_CB1, V_TWR, -19.20, 15.42, -12.35, 12.95);
  // Raised center bay burgundy roof (v = 203.75..211.70, steps up to ridge 16.45, projects to -10.55)
  addShedRoof(V_CB0 - 0.18, V_CB1 + 0.18, -18.60, 16.45, -10.55, 12.75, 0.38);
  // Side enclosure cheeks under the raised center roof down to the wing roofs
  for (const vc of [V_CB0 - 0.15, V_CB1 + 0.02]) {
    prismV(C.roofRib, vc, vc + 0.14, [-18.60, 13.0], [-12.35, 12.75], [-12.35, 13.45], [-18.60, 16.20]);
  }

  // =========================================================================
  // 4. SOUTH CORNER WALLED COURTYARD & TWO FLAGPOLES (seventh-street.jpg, dn_south, LiDAR 3.95 m)
  // =========================================================================
  // Enclosed privacy wall wrapping south of South Tower (u = UW..-14.3, v = VS..263.4, chamfered SE corner)
  const Y_WALL = 3.95, WT = 0.32;
  // Paved yard floor inside the walls
  box(C.paving, UW, -14.5, VS, 263.1, FOOT, 1.08);
  // West yard wall (meeting SPG south-east edge)
  box(C.stucco, UW, UW + WT, VS, 263.4, FOOT, Y_WALL);
  // South yard wall facing San Salvador St (with recessed gate panel)
  box(C.stucco, UW, -16.0, 263.4 - WT, 263.4, FOOT, Y_WALL);
  box(C.panelSeam, -22.8, -19.6, 263.36, 263.43, 1.05, 3.40);
  // East yard wall facing S 7th St
  box(C.stucco, -14.5 - WT, -14.5, VS, 261.6, FOOT, Y_WALL);
  // Chamfered SE corner wall from (-14.5, 261.6) to (-16.0, 263.4)
  const addWallSeg = (u0, v0, u1, v1, y0, y1, t, hex) => {
    const L = Math.hypot(u1 - u0, v1 - v0), nx = -(v1 - v0) / L * t, nz = (u1 - u0) / L * t;
    const a = [u0, v0], b = [u1, v1], c = [u1 + nx, v1 + nz], d = [u0 + nx, v0 + nz];
    const p = (q, y) => [q[0], y, q[1]];
    quad(hex, p(a, y0), p(b, y0), p(b, y1), p(a, y1));
    quad(hex, p(c, y0), p(d, y0), p(d, y1), p(c, y1));
    quad(hex, p(a, y1), p(b, y1), p(c, y1), p(d, y1));
    quad(hex, p(d, y0), p(a, y0), p(a, y1), p(d, y1));
    quad(hex, p(b, y0), p(c, y0), p(c, y1), p(b, y1));
  };
  addWallSeg(-16.0, 263.4, -14.5, 261.6, FOOT, Y_WALL, -WT, C.stucco);
  // Coping cap on the south courtyard walls
  box(C.stuccoTrim, UW - 0.04, UW + WT + 0.04, VS, 263.44, Y_WALL, Y_WALL + 0.14);
  box(C.stuccoTrim, UW - 0.04, -15.96, 263.4 - WT - 0.04, 263.44, Y_WALL, Y_WALL + 0.14);
  box(C.stuccoTrim, -14.5 - WT - 0.04, -14.46, VS, 261.64, Y_WALL, Y_WALL + 0.14);
  addWallSeg(-16.02, 263.42, -14.48, 261.58, Y_WALL, Y_WALL + 0.14, -(WT + 0.06), C.stuccoTrim);

  // Two white flagpoles at the SE corner facing 7th St (seen in seventh-street.jpg & Mapillary dn_south)
  const addFlag = (u, v, isUS) => {
    cyl(C.stucco, u, v, 0.24, 0.22, FOOT, 1.45, 8); // concrete pedestal
    cyl(C.rail, u, v, 0.07, 0.04, 1.40, 10.2, 8);   // tapered white/silver pole
    cyl(C.gold, u, v, 0.09, 0.09, 10.18, 10.36, 8); // gold finial
    // Flag banner streaming gently along +v (south-east along 7th St)
    const fy0 = 8.95, fy1 = 10.00, fl = 1.65, t = 0.03;
    if (isUS) {
      box(C.flagWhite, u - t, u + t, v + 0.06, v + 0.06 + fl, fy0, fy1);
      for (let i = 0; i < 4; i++) {
        const y = fy0 + i * 0.27;
        box(C.flagRed, u - t - 0.008, u + t + 0.008, v + 0.06, v + 0.06 + fl, y, y + 0.13);
      }
      box(C.flagBlue, u - t - 0.012, u + t + 0.012, v + 0.06, v + 0.06 + fl * 0.44, fy0 + 0.50, fy1);
    } else {
      // California Bear flag (white field, red bottom bar, bear & star accents)
      box(C.flagWhite, u - t, u + t, v + 0.06, v + 0.06 + fl, fy0 + 0.22, fy1);
      box(C.flagRed, u - t - 0.008, u + t + 0.008, v + 0.06, v + 0.06 + fl, fy0, fy0 + 0.22);
      box(C.flagBear, u - t - 0.012, u + t + 0.012, v + 0.55, v + 1.25, fy0 + 0.36, fy0 + 0.72);
      box(C.flagRed, u - t - 0.012, u + t + 0.012, v + 0.22, v + 0.38, fy0 + 0.72, fy0 + 0.88);
    }
  };
  addFlag(-14.42, 259.40, false); // California flag (north, clear of 7th St sidewalk)
  addFlag(-14.42, 260.95, true);  // US flag (south, clear of 7th St sidewalk)

  // =========================================================================
  // 5. MERGE GEOMETRY & TRANSFORM (u, y, v) -> WORLD (x, y, z)
  // =========================================================================
  const mesh = new THREE.Mesh(mergeGeometries(Object.entries(parts).map(([hex, p]) => {
    for (let i = 0; i < p.length; i += 3) {
      const u = p[i], v = p[i + 2];
      p[i] = COS * u + SIN * v;
      p[i + 2] = -SIN * u + COS * v;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return paint(g, hex);
  })), material);

  // Keep OSM footprint collision plus the walled south corner yard so players cannot clip through the 4 m wall
  const mainRing = [];
  const raw = building?.rings?.[0];
  if (raw) {
    if (Array.isArray(raw[0])) {
      for (const pt of raw) mainRing.push([pt[0], pt[1]]);
    } else {
      for (let i = 0; i < raw.length; i += 2) mainRing.push([raw[i], raw[i + 1]]);
    }
  }
  const yardRing = [
    toWorld(UW, VS), toWorld(-14.5, VS), toWorld(-14.5, 261.6),
    toWorld(-16.0, 263.4), toWorld(UW, 263.4),
  ];
  mesh.userData.collide = mainRing.length ? [mainRing, yardRing] : [yardRing];
  return mesh;
}
