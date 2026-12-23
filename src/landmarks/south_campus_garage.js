// landmarks/south_campus_garage.js: South Campus Parking Garage (SCG), OSM w956530357, S 10th St & E Alma Ave.
//
// Seen (reference only; no images bundled):
// - Local overhead illustration `data-images/main-campus/SCG/south-campus-garage.jpg`: 4-level open concrete roof
//   parking deck (no solar canopies), NW & SW & SE blue corner stair/elevator towers, S 10th St blue central portal,
//   Alma Ave open decks, and east external cascading express ramp wing matching the 6-vertex OSM footprint.
// - Local Wikimedia Commons ground photos by Cristiano Tomás (2021-02-15):
//   * `ground-blue-corner.jpg` (File:SJSU_Sports_Complex_Parking_Garage.jpg): NW blue corner elevator/stair tower
//     with 4-story white-mullioned glass curtain wall on S 10th St, adjacent silver "Speed City" sprinter silhouette
//     panel framed in blue on the north face, raw concrete open corner bay, dark charcoal horizontal folded-louver
//     metal screen with diagonal blue wave and yellow accent blocks over 3 open ground bays, and blue-framed SJSU
//     central portal.
//   * `ground-blue-side.jpg` (File:SJSU_garage_in_Spartan_Keyes,_San_Jose.jpg): full S 10th St west facade from
//     central SJSU portal south through louver screen, exposed concrete open bay, and south louver screen with
//     horizontal blue band and yellow blocks.
// - Public McCarthy Building Companies project photos (mccarthy.com/projects/san-jose-state-university-south-campus-
//   parking-structure-and-athletic-field, viewed without login: SJSU-Parking-Garage-03/04/05/08/13/15/19/21/22/25.jpg):
//   confirm SW matching blue elevator/stair tower, full SJSU portal chevron graphic & gold "SJSU" letters, full north
//   facade facing Recreation Field (11 open concrete bays with staggered bright blue and occasional yellow spandrel
//   accents), open concrete roof deck with yellow stall lines and silver light poles, and interior concrete decks.
// Inferred: exact east cascading double express ramp slope bays (from footprint bump-out + overhead + Watry/McCarthy
//   description), Alma Ave south facade blue/yellow spandrel rhythm and vehicle entry bay width, SW south-face Speed
//   City panel details.
// Local right-handed frame anchored at NW corner v5 = (1330.6, 1572.7):
//   +u = ENE (0.860657, -0.509185), +v = SSE along S 10th St (0.509185, 0.860657), y = world metres.
import { addBlockText } from './garage_kit.js';

const OX = 1330.6, OZ = 1572.7;
const UX = 0.8606572863, UZ = -0.5091846772;
const VX = 0.5091846772, VZ = 0.8606572863;

const C = {
  blue: '#1472c8',
  blueMid: '#1d68b8',
  blueDark: '#0c4c8e',
  blueJoint: '#0e4f8f',
  yellow: '#e5b528',
  yellowDark: '#c9961d',
  conc: '#808388',
  concRaw: '#aea89b',
  concDark: '#585c62',
  louver: '#4b5058',
  louverHi: '#696f77',
  screenBg: '#2b3036',
  runnerBg: '#a9afb6',
  runnerFig: '#565c64',
  glass: '#3b5566',
  mullion: '#dfe4e8',
  deck: '#9e9c96',
  deckIn: '#636568',
  soffit: '#36393e',
  dark: '#1d2025',
  rail: '#3a3f46',
  pole: '#adb2b7',
  lamp: '#f6efd4',
  line: '#d8c068',
};

export default function southCampusGarage({ THREE, building, paint, mergeGeometries, material }) {
  const B = building.base;
  const FOOT = B - 1.2;
  const L1 = B + 0.02;         // ground floor slab
  const L2 = B + 3.60;         // 2nd level deck
  const L3 = B + 6.75;         // 3rd level deck
  const L4 = B + 9.90;         // 4th level (open roof) deck
  const PAR = B + 11.45;       // concrete roof parapet top
  const SCR_TOP = B + 12.25;   // top of west louver screen panels
  const PORTAL_TOP = B + 13.55;// central SJSU blue portal header top
  const RUNNER_TOP = B + 13.65;// NW/SW runner frame header top
  const TOWER_TOP = B + 16.60; // NW & SW blue elevator/stair tower crown
  const SE_TOP = B + 15.20;    // SE blue stair tower crown
  const LEVELS = [L2, L3, L4];

  const U_MAIN = 94.45;
  const U_EAST = 103.45;
  const V_RAMP = 87.20;
  const V_SOUTH = 111.00;
  const DEPTH = 6.5;           // open deck visual recess depth

  // ---- triangle collector keyed by (hex, glow) ----
  const bags = new Map();
  const tri = (hex, glow, a, b, c) => {
    const k = `${hex}|${glow}`;
    let bag = bags.get(k);
    if (!bag) { bag = { hex, glow, p: [] }; bags.set(k, bag); }
    bag.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const quad = (a, b, c, d, n, hex, glow = 0) => {
    const e0 = b[0] - a[0], e1 = b[1] - a[1], e2 = b[2] - a[2];
    const f0 = c[0] - a[0], f1 = c[1] - a[1], f2 = c[2] - a[2];
    const s = (e1 * f2 - e2 * f1) * n[0] + (e2 * f0 - e0 * f2) * n[1] + (e0 * f1 - e1 * f0) * n[2];
    if (s >= 0) { tri(hex, glow, a, b, c); tri(hex, glow, a, c, d); }
    else { tri(hex, glow, a, c, b); tri(hex, glow, a, d, c); }
  };
  // Axis-aligned box in local (u, y, v); skip omits any of 'u','U','y','Y','v','V'
  const box = (u0, u1, y0, y1, v0, v1, hex, skip = '', glow = 0) => {
    if (u1 <= u0 || y1 <= y0 || v1 <= v0) return;
    if (!skip.includes('u')) quad([u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0], [-1, 0, 0], hex, glow);
    if (!skip.includes('U')) quad([u1, y0, v0], [u1, y0, v1], [u1, y1, v1], [u1, y1, v0], [1, 0, 0], hex, glow);
    if (!skip.includes('v')) quad([u0, y0, v0], [u1, y0, v0], [u1, y1, v0], [u0, y1, v0], [0, 0, -1], hex, glow);
    if (!skip.includes('V')) quad([u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1], [0, 0, 1], hex, glow);
    if (!skip.includes('y')) quad([u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], [0, -1, 0], hex, glow);
    if (!skip.includes('Y')) quad([u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1], [0, 1, 0], hex, glow);
  };
  // Quad strip between two sloped edges (used for cascading east ramps and angled portal stripes)
  const slopedBoxU = (u0, u1, v0, v1, y0b, y0t, y1b, y1t, hex) => {
    quad([u0, y0b, v0], [u0, y0b, v1], [u0, y0t, v1], [u0, y0t, v0], [-1, 0, 0], hex);
    quad([u1, y0b, v0], [u1, y1b, v1], [u1, y1t, v1], [u1, y0t, v0], [1, 0, 0], hex);
    quad([u0, y0t, v0], [u1, y0t, v0], [u1, y1t, v1], [u0, y1t, v1], [0, 1, 0], hex);
    quad([u0, y0b, v0], [u1, y0b, v0], [u1, y1b, v1], [u0, y1b, v1], [0, -1, 0], hex);
    quad([u0, y0b, v0], [u1, y0b, v0], [u1, y0t, v0], [u0, y0t, v0], [0, 0, -1], hex);
    quad([u0, y1b, v1], [u1, y1b, v1], [u1, y1t, v1], [u0, y1t, v1], [0, 0, 1], hex);
  };

  // =========================================================================
  // 1. INTERIOR CORE, OPEN DECK SLABS, SOFFITS & ROOF DECK
  // =========================================================================
  // Shaded core box inset DEPTH from perimeter walls so all open bays read with true interior depth
  box(DEPTH, U_MAIN - DEPTH, FOOT, L4 - 0.30, DEPTH, V_SOUTH - DEPTH, C.dark, 'yY');
  // Ground slab around the open perimeter band
  quad([0, L1, 0], [U_MAIN, L1, 0], [U_MAIN, L1, V_SOUTH], [0, L1, V_SOUTH], [0, 1, 0], C.deckIn);
  quad([U_MAIN, L1, 0.3], [U_EAST, L1, 0.3], [U_EAST, L1, V_RAMP], [U_MAIN, L1, V_RAMP], [0, 1, 0], C.deckIn);

  // Intermediate deck slabs (L2, L3) and ceiling soffit under L4 around the perimeter band
  for (const y of [L2, L3]) {
    const slabH = 0.32;
    // West & east perimeter strips
    box(0.15, DEPTH, y - slabH, y, 0.15, V_SOUTH - 0.15, C.deckIn, 'uU');
    box(U_MAIN - DEPTH, U_MAIN - 0.15, y - slabH, y, 0.15, V_SOUTH - 0.15, C.deckIn, 'uU');
    // North & south perimeter strips (between west & east strips)
    box(DEPTH, U_MAIN - DEPTH, y - slabH, y, 0.15, DEPTH, C.deckIn, 'vV');
    box(DEPTH, U_MAIN - DEPTH, y - slabH, y, V_SOUTH - DEPTH, V_SOUTH - 0.15, C.deckIn, 'vV');
  }
  // Underside soffit of roof deck over open perimeter bands
  quad([0.15, L4 - 0.30, 0.15], [DEPTH, L4 - 0.30, 0.15], [DEPTH, L4 - 0.30, V_SOUTH - 0.15], [0.15, L4 - 0.30, V_SOUTH - 0.15], [0, -1, 0], C.soffit);
  quad([U_MAIN - DEPTH, L4 - 0.30, 0.15], [U_MAIN - 0.15, L4 - 0.30, 0.15], [U_MAIN - 0.15, L4 - 0.30, V_SOUTH - 0.15], [U_MAIN - DEPTH, L4 - 0.30, V_SOUTH - 0.15], [0, -1, 0], C.soffit);
  quad([DEPTH, L4 - 0.30, 0.15], [U_MAIN - DEPTH, L4 - 0.30, 0.15], [U_MAIN - DEPTH, L4 - 0.30, DEPTH], [DEPTH, L4 - 0.30, DEPTH], [0, -1, 0], C.soffit);
  quad([DEPTH, L4 - 0.30, V_SOUTH - DEPTH], [U_MAIN - DEPTH, L4 - 0.30, V_SOUTH - DEPTH], [U_MAIN - DEPTH, L4 - 0.30, V_SOUTH - 0.15], [DEPTH, L4 - 0.30, V_SOUTH - 0.15], [0, -1, 0], C.soffit);

  // Open concrete top roof deck (main rectangle + east express ramp top landing)
  quad([0.2, L4, 0.2], [U_MAIN - 0.2, L4, 0.2], [U_MAIN - 0.2, L4, V_SOUTH - 0.2], [0.2, L4, V_SOUTH - 0.2], [0, 1, 0], C.deck);
  quad([U_MAIN - 0.2, L4, 0.4], [U_EAST - 0.2, L4, 0.4], [U_EAST - 0.2, L4, 24.0], [U_MAIN - 0.2, L4, 24.0], [0, 1, 0], C.deck);

  // Interior ceiling lights visible through open decks on all levels
  for (const y of [L1, L2, L3]) {
    const ly = y + (y === L1 ? 3.18 : 2.75);
    for (let v = 10; v < V_SOUTH - 8; v += 12) {
      box(2.5, 3.0, ly - 0.08, ly, v - 0.7, v + 0.7, C.lamp, 'Y', 1);
      box(U_MAIN - 3.0, U_MAIN - 2.5, ly - 0.08, ly, v - 0.7, v + 0.7, C.lamp, 'Y', 1);
    }
    for (let u = 18; u < U_MAIN - 10; u += 12) {
      box(u - 0.7, u + 0.7, ly - 0.08, ly, 2.5, 3.0, C.lamp, 'Y', 1);
      box(u - 0.7, u + 0.7, ly - 0.08, ly, V_SOUTH - 3.0, V_SOUTH - 2.5, C.lamp, 'Y', 1);
    }
  }

  // =========================================================================
  // 2. NW & SW BLUE ELEVATOR / STAIR TOWERS + SPEED CITY RUNNER PANELS
  // =========================================================================
  const buildCornerTower = (vStart, vEnd, isNorth) => {
    const u0 = -0.35, u1 = 5.60;
    const v0 = isNorth ? vStart - 0.25 : vStart;
    const v1 = isNorth ? vEnd : vEnd + 0.25;
    // Solid blue corner tower massing (recessed slightly at the west glass slot)
    const gv0 = isNorth ? vStart + 1.55 : vStart + 0.85;
    const gv1 = gv0 + 3.55;
    const glassTop = B + 13.55;
    // Left & right blue piers flanking the glass curtain wall on the west face
    box(u0, u1, FOOT, TOWER_TOP, v0, gv0, C.blue, 'y');
    box(u0, u1, FOOT, TOWER_TOP, gv1, v1, C.blue, 'y');
    // Blue tower cap above glass + backing behind glass
    box(u0, u1, glassTop, TOWER_TOP, gv0, gv1, C.blue, 'vV');
    box(u0 + 0.45, u1, FOOT, glassTop, gv0, gv1, C.blue, 'yvV');
    // Base sill under glass
    box(u0, u0 + 0.50, FOOT, B + 0.32, gv0, gv1, C.blue, 'yU');
    // Horizontal aluminum panel seam lines on outer blue walls
    for (let y = B + 3.3; y < TOWER_TOP - 0.5; y += 3.25) {
      box(u0 - 0.03, u0 + 0.02, y - 0.03, y + 0.03, v0, gv0, C.blueJoint, 'U');
      box(u0 - 0.03, u0 + 0.02, y - 0.03, y + 0.03, gv1, v1, C.blueJoint, 'U');
      if (isNorth) box(u0 - 0.02, u1, y - 0.03, y + 0.03, v0 - 0.03, v0 + 0.02, C.blueJoint, 'V');
      else box(u0 - 0.02, u1, y - 0.03, y + 0.03, v1 - 0.02, v1 + 0.03, C.blueJoint, 'v');
    }
    // 4-story glass curtain wall facing S 10th St with crisp white mullions
    quad([u0 + 0.28, B + 0.32, gv0], [u0 + 0.28, B + 0.32, gv1], [u0 + 0.28, glassTop, gv1], [u0 + 0.28, glassTop, gv0], [-1, 0, 0], C.glass, 0.18);
    // White outer & center vertical mullions
    const gm = (gv0 + gv1) * 0.5;
    for (const mv of [gv0 + 0.07, gm, gv1 - 0.07]) {
      box(u0 + 0.14, u0 + 0.34, B + 0.32, glassTop, mv - 0.07, mv + 0.07, C.mullion, 'U');
    }
    // Horizontal white spandrel mullions (4 floors + mid-pane transoms)
    for (const my of [B + 0.36, L2, L3, L4, glassTop - 0.08]) {
      box(u0 + 0.14, u0 + 0.34, my - 0.14, my + 0.14, gv0, gv1, C.mullion, 'U');
    }
    for (const my of [B + 2.0, B + 5.18, B + 8.32, B + 11.75]) {
      box(u0 + 0.19, u0 + 0.32, my - 0.04, my + 0.04, gv0, gv1, C.mullion, 'U');
    }

    // Adjacent Speed City graphic panel wrapping onto North (Rec Field) or South (Alma Ave) face
    const pu0 = u1, pu1 = u1 + 7.80;
    const faceV = isNorth ? -0.25 : V_SOUTH + 0.25;
    const outSign = isNorth ? -1 : 1;
    const pv0 = Math.min(faceV, faceV - outSign * 0.55);
    const pv1 = Math.max(faceV, faceV - outSign * 0.55);
    // Ground floor dark concrete base + stair exit door recess
    box(pu0, pu1, FOOT, L2 - 0.10, pv0 + (isNorth ? 0.25 : 0), pv1 - (isNorth ? 0 : 0.25), C.concDark, 'y');
    const doorV = faceV - outSign * 0.22;
    quad([pu0 + 0.9, B + 0.02, doorV], [pu0 + 3.2, B + 0.02, doorV], [pu0 + 3.2, B + 2.75, doorV], [pu0 + 0.9, B + 2.75, doorV], [0, 0, outSign], C.dark);
    // Bright blue architectural frame (heavy top header, thin lower sill, outer vertical trim)
    box(pu0, pu1 + 0.35, RUNNER_TOP - 0.90, RUNNER_TOP, pv0 - (isNorth ? 0.20 : 0), pv1 + (isNorth ? 0 : 0.20), C.blue);
    box(pu0, pu1 + 0.35, L2 - 0.15, L2 + 0.25, pv0 - (isNorth ? 0.15 : 0), pv1 + (isNorth ? 0 : 0.15), C.blue);
    box(pu1, pu1 + 0.35, L2 - 0.15, RUNNER_TOP, pv0 - (isNorth ? 0.10 : 0), pv1 + (isNorth ? 0 : 0.10), C.blue);
    // Silver perforated Speed City backdrop panel
    const panelV = faceV - outSign * 0.06;
    const pBot = L2 + 0.25, pTop = RUNNER_TOP - 0.90;
    box(pu0, pu1, pBot, pTop, Math.min(panelV, faceV - outSign * 0.45), Math.max(panelV, faceV - outSign * 0.45), C.runnerBg, 'yY');
    // Subtle vertical panel seam lines (behind the silhouette, 1.5 cm proud of panel)
    for (const t of [1 / 3, 2 / 3]) {
      const su = pu0 + (pu1 - pu0) * t;
      box(su - 0.02, su + 0.02, pBot, pTop, panelV + (isNorth ? -0.015 : 0.0), panelV + (isNorth ? 0.0 : 0.015), C.conc, 'yY');
    }

    // Stylized Speed City sprinter silhouette (3.5 cm proud of silver panel so no z-fighting)
    // Oriented so the athlete sprints toward the corner tower (t = 0 is the tower edge!)
    const figV = panelV + outSign * 0.035;
    const figN = [0, 0, outSign];
    const figQuad = (a, b, c, d) => {
      const U = t => pu0 + (pu1 - pu0) * t;
      const Y = t => pBot + (pTop - pBot) * t;
      quad([U(a[0]), Y(a[1]), figV], [U(b[0]), Y(b[1]), figV], [U(c[0]), Y(c[1]), figV], [U(d[0]), Y(d[1]), figV], figN, C.runnerFig);
    };
    // Head & neck (compact athletic proportion)
    figQuad([0.36, 0.78], [0.45, 0.78], [0.46, 0.85], [0.37, 0.85]);
    figQuad([0.40, 0.74], [0.46, 0.74], [0.45, 0.79], [0.39, 0.79]);
    // Leaning sprinter torso (broad shoulders tapering to waist/hips)
    figQuad([0.41, 0.50], [0.56, 0.52], [0.51, 0.75], [0.35, 0.73]);
    // Driving front arm (bent upward at elbow, hand reaching forward toward corner)
    figQuad([0.36, 0.69], [0.22, 0.62], [0.25, 0.57], [0.39, 0.64]);
    figQuad([0.22, 0.62], [0.16, 0.71], [0.21, 0.73], [0.26, 0.63]);
    // Trailing back arm (pumping backward & down)
    figQuad([0.50, 0.70], [0.68, 0.59], [0.65, 0.54], [0.48, 0.65]);
    figQuad([0.68, 0.59], [0.78, 0.49], [0.74, 0.46], [0.64, 0.55]);
    // Forward striding leg (high knee lift + bent shin)
    figQuad([0.42, 0.51], [0.52, 0.50], [0.36, 0.36], [0.28, 0.40]);
    figQuad([0.30, 0.39], [0.37, 0.36], [0.32, 0.17], [0.25, 0.19]);
    // Extended trailing leg (powerful push-off stride)
    figQuad([0.49, 0.51], [0.58, 0.50], [0.74, 0.31], [0.66, 0.29]);
    figQuad([0.67, 0.30], [0.74, 0.31], [0.87, 0.14], [0.81, 0.12]);
  };

  buildCornerTower(0.0, 6.0, true);          // NW corner tower (S 10th & Rec Field)
  buildCornerTower(105.0, V_SOUTH, false);   // SW corner tower (S 10th & E Alma Ave)

  // =========================================================================
  // 3. WEST FACADE ALONG S 10TH STREET (u = 0, v = 6.0 .. 105.0)
  // =========================================================================
  // Helper: open exposed concrete parking bay on west face
  const westOpenBay = (v0, v1, rawNorthPier = false) => {
    const pierHex = rawNorthPier ? C.concRaw : C.conc;
    // End concrete structural piers
    box(0, 1.35, FOOT, PAR, v0, v0 + 1.15, pierHex, 'y');
    box(0, 1.35, FOOT, PAR, v1 - 1.15, v1, C.conc, 'y');
    // Ground floor low barrier curb & open bay
    box(0.15, 0.55, FOOT, B + 0.52, v0 + 1.15, v1 - 1.15, C.concDark, 'y');
    // Upper concrete spandrel bands (Levels 2, 3, and roof parapet)
    for (const y of LEVELS) {
      const topY = y === L4 ? PAR : y + 1.05;
      box(0, 0.45, y - 0.35, topY, v0 + 1.15, v1 - 1.15, C.conc);
      if (y !== L4) {
        // Metal safety rail bar above each spandrel
        box(0.12, 0.22, topY + 0.32, topY + 0.42, v0 + 1.15, v1 - 1.15, C.rail);
      }
    }
    // Mid-bay interior column set back slightly
    const vm = (v0 + v1) * 0.5;
    box(5.2, 6.0, FOOT, L4 - 0.30, vm - 0.35, vm + 0.35, C.concDark, 'yY');
  };

  // Helper: folded-louver aluminum screen section over open ground-floor bays
  // `accents` is array of { col0, col1, r0, r1, hex } in normalized grid [0..cols] x [0..12 rows]
  const westLouverScreen = (v0, v1, groundBays, cols, accents) => {
    const len = v1 - v0;
    const bayW = len / groundBays;
    // Ground floor open bays & concrete piers
    for (let i = 0; i <= groundBays; i++) {
      const pv = v0 + i * bayW;
      const a = Math.max(v0, pv - 0.55), b = Math.min(v1, pv + 0.55);
      box(0, 1.25, FOOT, L2, a, b, C.concDark, 'yY');
    }
    for (let i = 0; i < groundBays; i++) {
      const a = v0 + i * bayW + 0.55, b = v0 + (i + 1) * bayW - 0.55;
      box(0.25, 0.60, FOOT, B + 0.48, a, b, C.concDark, 'y');
    }
    // Upper concrete spandrels behind screen + backing
    box(0.25, 0.55, L2 - 0.15, SCR_TOP, v0, v1, C.screenBg);
    // Edge frame rails
    box(-0.18, 0.28, L2 - 0.15, SCR_TOP, v0, v0 + 0.22, C.conc);
    box(-0.18, 0.28, L2 - 0.15, SCR_TOP, v1 - 0.22, v1, C.conc);
    box(-0.18, 0.28, SCR_TOP - 0.22, SCR_TOP, v0, v1, C.conc);
    box(-0.18, 0.28, L2 - 0.18, L2 + 0.05, v0, v1, C.conc);

    // 12 horizontal folded-louver rows across `cols` panel columns
    const ROWS = 12;
    const yBot = L2 + 0.05, yTop = SCR_TOP - 0.22;
    const rowH = (yTop - yBot) / ROWS;
    const colW = (len - 0.44) / cols;

    // Determine color of each cell (col, row) where row 0 is bottom, row 11 is top
    const cellColor = (c, r) => {
      for (const a of accents) {
        if (c >= a.c0 && c < a.c1 && r >= a.r0 && r < a.r1) return a.hex;
      }
      return (r % 2 === 0) ? C.louver : C.louverHi;
    };

    // Merge contiguous horizontal runs of identical color on each row to keep triangle count lean
    for (let r = 0; r < ROWS; r++) {
      const ry0 = yBot + r * rowH + 0.04;
      const ry1 = yBot + (r + 1) * rowH - 0.04;
      const proud = (r % 2 === 0) ? -0.14 : -0.22; // alternating fold depth catches two-tone sun/shade!
      let c = 0;
      while (c < cols) {
        const hex = cellColor(c, r);
        let cEnd = c + 1;
        while (cEnd < cols && cellColor(cEnd, r) === hex) cEnd++;
        const cv0 = v0 + 0.22 + c * colW;
        const cv1 = v0 + 0.22 + cEnd * colW;
        box(proud, 0.25, ry0, ry1, cv0, cv1, hex, 'U');
        c = cEnd;
      }
    }
    // Thin vertical panel support mullions every column
    for (let c = 1; c < cols; c++) {
      const mv = v0 + 0.22 + c * colW;
      box(-0.24, 0.25, yBot, yTop, mv - 0.025, mv + 0.025, C.screenBg, 'yYU');
    }
  };

  // West bay 1: Open exposed concrete bay beside NW corner tower (v = 6.0 .. 19.5)
  westOpenBay(6.0, 19.5, true);

  // West bay 2: North-Mid folded louver screen (v = 19.5 .. 41.0)
  // Diagonal blue band stepping down from upper-north to lower-south + yellow blocks (ground-blue-corner.jpg & 04.jpg)
  westLouverScreen(19.5, 41.0, 3, 7, [
    { c0: 0, c1: 2, r0: 7, r1: 11, hex: C.blueMid },
    { c0: 1, c1: 3, r0: 5, r1: 8,  hex: C.blueMid },
    { c0: 3, c1: 5, r0: 4, r1: 7,  hex: C.blueMid },
    { c0: 5, c1: 7, r0: 1, r1: 5,  hex: C.blueMid },
    { c0: 1, c1: 2, r0: 1, r1: 2,  hex: C.yellow },
    { c0: 5, c1: 6, r0: 9, r1: 10, hex: C.yellow },
  ]);

  // West bay 3: Central Blue-Framed "SJSU" Entrance Portal (v = 41.0 .. 58.5, matched to 08.jpg)
  {
    const pv0 = 41.0, pv1 = 58.5, pvm = (pv0 + pv1) * 0.5;
    const iw0 = pv0 + 1.65, iw1 = pv1 - 1.65;
    // Heavy projecting bright blue outer portal frame
    box(-0.55, 0.45, FOOT, PORTAL_TOP, pv0, iw0, C.blue, 'y');
    box(-0.55, 0.45, FOOT, PORTAL_TOP, iw1, pv1, C.blue, 'y');
    box(-0.55, 0.45, SCR_TOP, PORTAL_TOP, iw0, iw1, C.blue, 'vV');
    // Ground-floor pedestrian/shuttle entrance under the portal
    box(0.0, 1.35, FOOT, L2, pv0 + 5.2, pv0 + 6.4, C.concDark, 'yY');
    box(0.0, 1.35, FOOT, L2, pv1 - 6.4, pv1 - 5.2, C.concDark, 'yY');
    // Illuminated ground entry ceiling & flanking low curbs
    box(0.25, 0.65, FOOT, B + 0.45, iw0, pv0 + 5.2, C.concDark, 'y');
    box(0.25, 0.65, FOOT, B + 0.45, pv1 - 5.2, iw1, C.concDark, 'y');
    box(0.5, 4.5, L2 - 0.36, L2 - 0.28, pv0 + 6.6, pv1 - 6.6, C.lamp, 'Y', 1);
    // Entry bollards
    for (const bv of [pv0 + 6.65, pv1 - 6.65]) {
      box(-0.65, -0.45, B, B + 0.95, bv - 0.10, bv + 0.10, C.mullion, 'y');
    }

    // Upper graphic screen backdrop (silver-grey perforated aluminum)
    const sy0 = L2 - 0.05, sy1 = SCR_TOP;
    box(-0.08, 0.35, sy0, sy1, iw0, iw1, C.runnerBg);
    // Bold Spartan gold (yellow) & deep navy blue intersecting diagonal chevron ribbons (matched to 08.jpg!)
    const gfxU = -0.12;
    const gfxN = [-1, 0, 0];
    const gPt = (tv, ty) => [gfxU, sy0 + (sy1 - sy0) * ty, iw0 + (iw1 - iw0) * tv];
    // Yellow broad diagonal sweeping up-right from left mid to upper peak
    quad(gPt(0.0, 0.34), gPt(0.35, 0.90), gPt(0.35, 0.66), gPt(0.0, 0.16), gfxN, C.yellow);
    // Yellow diagonal sweeping down-right from upper peak to mid-lower center-right
    quad(gPt(0.35, 0.90), gPt(0.70, 0.36), gPt(0.62, 0.22), gPt(0.35, 0.66), gfxN, C.yellow);
    // Yellow diagonal rising up-right from center-right to upper right
    quad(gPt(0.62, 0.22), gPt(0.98, 0.92), gPt(1.0, 0.66), gPt(0.70, 0.36), gfxN, C.yellow);
    // Deep navy blue dramatic inverted-V / mountain stripes proud by 2 cm over the yellow
    const gfxU2 = -0.145;
    const gPt2 = (tv, ty) => [gfxU2, sy0 + (sy1 - sy0) * ty, iw0 + (iw1 - iw0) * tv];
    quad(gPt2(0.37, 0.02), gPt2(0.53, 0.95), gPt2(0.59, 0.95), gPt2(0.47, 0.02), gfxN, C.blueDark);
    quad(gPt2(0.61, 0.72), gPt2(1.0, 0.24), gPt2(1.0, 0.04), gPt2(0.61, 0.56), gfxN, C.blueDark);
    // Thin vertical panel mullions on the portal graphic
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const mv = iw0 + (iw1 - iw0) * t;
      box(-0.16, -0.08, sy0, sy1, mv - 0.025, mv + 0.025, C.rail, 'yYU');
    }

    // Subtle dark recessed sign bar behind "SJSU" so the gold block letters read crisply from down S 10th St
    box(-0.22, -0.14, sy0 + 0.04, sy0 + 1.80, pvm - 3.35, pvm + 3.35, C.screenBg, 'U');
    // Raised 3D golden "SJSU" block lettering centered above the portal opening (matched to 08.jpg!)
    addBlockText('SJSU', {
      sCenter: pvm,
      yCenter: sy0 + 0.92,
      letterH: 1.50,
      maxW: 6.1,
      emitRect: (s0, s1, y0, y1) => {
        box(-0.38, -0.22, y0, y1, s0, s1, C.yellow, 'U');
        box(-0.22, -0.16, y0, y1, s0, s1, C.yellowDark, 'uU');
      },
    });
  }

  // West bay 4: South-Mid folded louver screen (v = 58.5 .. 76.5, matched to ground-blue-side.jpg)
  westLouverScreen(58.5, 76.5, 3, 6, [
    { c0: 0, c1: 2, r0: 1, r1: 4,  hex: C.blueMid },
    { c0: 1, c1: 3, r0: 3, r1: 7,  hex: C.blueMid },
    { c0: 3, c1: 5, r0: 5, r1: 9,  hex: C.blueMid },
    { c0: 4, c1: 6, r0: 7, r1: 11, hex: C.blueMid },
    { c0: 1, c1: 2, r0: 10, r1: 11, hex: C.yellow },
    { c0: 4, c1: 6, r0: 4, r1: 5,  hex: C.yellow },
  ]);

  // West bay 5: Exposed concrete open bay (v = 76.5 .. 86.0, matched to ground-blue-side.jpg & 03.jpg)
  westOpenBay(76.5, 86.0, false);

  // West bay 6: South folded louver screen (v = 86.0 .. 105.0, matched to ground-blue-side.jpg, 03.jpg & 25.jpg)
  westLouverScreen(86.0, 105.0, 3, 6, [
    { c0: 0, c1: 6, r0: 7, r1: 10, hex: C.blueMid },
    { c0: 4, c1: 6, r0: 6, r1: 8,  hex: C.blueDark },
    { c0: 1, c1: 3, r0: 2, r1: 4,  hex: C.yellow },
    { c0: 4, c1: 5, r0: 10, r1: 12, hex: C.yellow },
  ]);

  // =========================================================================
  // 4. NORTH FACADE — RECREATION FIELD (v = 0, u = 13.4 .. 103.4, matched to 04.jpg & 13.jpg)
  // =========================================================================
  {
    const uStart = 13.4, uEnd = U_EAST, bays = 11, bw = (uEnd - uStart) / bays;
    // Accent map (bay index 0..10 -> level 0=L2, 1=L3, 2=L4/parapet) directly mirroring 04.jpg & 13.jpg
    const northAccents = new Map([
      ['0,0', C.blue], ['1,2', C.blue], ['2,0', C.yellow], ['2,1', C.blue],
      ['3,1', C.blue], ['4,0', C.blue], ['5,2', C.blue], ['6,1', C.blue],
      ['7,0', C.blue], ['7,2', C.yellow], ['8,1', C.blue], ['9,2', C.blue],
    ]);
    for (let i = 0; i <= bays; i++) {
      const pu = uStart + i * bw;
      const a = Math.max(uStart, pu - 0.55), b = Math.min(uEnd, pu + 0.55);
      box(a, b, FOOT, L2, 0, 1.15, C.concDark, 'yY');
      box(a, b, L2, PAR, 0, 1.15, C.conc, 'y');
    }
    for (let i = 0; i < bays; i++) {
      const a = uStart + i * bw + 0.55, b = uStart + (i + 1) * bw - 0.55;
      // Dark grey ground-floor low wall
      box(a, b, FOOT, B + 0.95, 0.12, 0.50, C.concDark, 'y');
      // 3 upper concrete spandrels with staggered blue/yellow accent panels
      LEVELS.forEach((y, lvl) => {
        const topY = lvl === 2 ? PAR : y + 1.05;
        const hex = northAccents.get(`${i},${lvl}`) || C.conc;
        const vFront = hex === C.conc ? 0.0 : -0.06; // color panels stand 6 cm proud of concrete
        box(a, b, y - 0.35, topY, vFront, 0.45, hex);
        if (lvl < 2) box(a, b, topY + 0.35, topY + 0.45, 0.12, 0.22, C.rail);
      });
    }
  }

  // =========================================================================
  // 5. SOUTH FACADE — E ALMA AVE (v = 111.0, u = 13.4 .. 88.8) & SE BLUE STAIR TOWER
  // =========================================================================
  {
    const uStart = 13.4, uEnd = 88.8, bays = 9, bw = (uEnd - uStart) / bays;
    const southAccents = new Map([
      ['1,1', C.blue], ['2,2', C.blue], ['3,0', C.blue], ['4,1', C.yellow],
      ['5,1', C.blue], ['6,2', C.blue], ['7,0', C.blue],
    ]);
    for (let i = 0; i <= bays; i++) {
      const pu = uStart + i * bw;
      const a = Math.max(uStart, pu - 0.55), b = Math.min(uEnd, pu + 0.55);
      box(a, b, FOOT, L2, V_SOUTH - 1.15, V_SOUTH, C.concDark, 'yY');
      box(a, b, L2, PAR, V_SOUTH - 1.15, V_SOUTH, C.conc, 'y');
    }
    for (let i = 0; i < bays; i++) {
      const a = uStart + i * bw + 0.55, b = uStart + (i + 1) * bw - 0.55;
      const isDriveEntry = (i === 3 || i === 4); // wide Alma Ave vehicle entrance opening
      if (!isDriveEntry) {
        box(a, b, FOOT, B + 0.85, V_SOUTH - 0.50, V_SOUTH - 0.12, C.concDark, 'y');
      } else {
        // Overhead clearance sign bar over Alma Ave car entry
        box(a + 0.5, b - 0.5, L2 - 0.85, L2 - 0.55, V_SOUTH - 0.40, V_SOUTH - 0.10, C.yellow);
      }
      LEVELS.forEach((y, lvl) => {
        const topY = lvl === 2 ? PAR : y + 1.05;
        const hex = southAccents.get(`${i},${lvl}`) || C.conc;
        const vBack = hex === C.conc ? V_SOUTH : V_SOUTH + 0.06;
        box(a, b, y - 0.35, topY, V_SOUTH - 0.45, vBack, hex);
        if (lvl < 2) box(a, b, topY + 0.35, topY + 0.45, V_SOUTH - 0.22, V_SOUTH - 0.12, C.rail);
      });
    }

    // SE Blue Corner Stair Tower (u = 88.8 .. 94.75, v = 105.5 .. 111.35, confirmed in south-campus-garage.jpg)
    const su0 = 88.8, su1 = U_MAIN + 0.30, sv0 = 105.5, sv1 = V_SOUTH + 0.35;
    const gu0 = su0 + 1.15, gu1 = su1 - 1.15;
    const gTop = B + 12.9;
    box(su0, gu0, FOOT, SE_TOP, sv0, sv1, C.blue, 'y');
    box(gu1, su1, FOOT, SE_TOP, sv0, sv1, C.blue, 'y');
    box(gu0, gu1, gTop, SE_TOP, sv0, sv1, C.blue, 'uU');
    box(gu0, gu1, FOOT, gTop, sv0, sv1 - 0.45, C.blue, 'yuU');
    box(gu0, gu1, FOOT, B + 0.35, sv1 - 0.50, sv1, C.blue, 'yv');
    quad([gu0, B + 0.35, sv1 - 0.26], [gu1, B + 0.35, sv1 - 0.26], [gu1, gTop, sv1 - 0.26], [gu0, gTop, sv1 - 0.26], [0, 0, 1], C.glass, 0.18);
    const gum = (gu0 + gu1) * 0.5;
    for (const mu of [gu0 + 0.07, gum, gu1 - 0.07]) box(mu - 0.07, mu + 0.07, B + 0.35, gTop, sv1 - 0.32, sv1 - 0.14, C.mullion, 'v');
    for (const my of [B + 0.38, L2, L3, L4, gTop - 0.08]) box(gu0, gu1, my - 0.13, my + 0.13, sv1 - 0.32, sv1 - 0.14, C.mullion, 'v');
  }

  // =========================================================================
  // 6. EAST CASCADING DOUBLE EXPRESS RAMP WING (u = 94.45..103.45, v = 0.5..87.2)
  //    + EAST NOTCH WALL (u = 94.45, v = 87.2..105.5)
  // =========================================================================
  {
    // Main east wall behind the express ramp wing + dark NE interior backing (prevents daylight see-through at NE corner)
    box(U_MAIN - 0.45, U_MAIN, FOOT, L4, 0.5, V_RAMP, C.dark, 'yY');
    box(U_MAIN, U_EAST - 0.35, FOOT, L4 - 0.30, 5.5, 6.2, C.dark, 'yY');
    box(U_EAST - 0.45, U_EAST, FOOT, L4 - 0.30, 0.5, 12.0, C.conc, 'y'); // solid concrete NE corner return on east ramp head
    // Intermediate floor slabs inside the NE corner landing so north bay 11 has solid decks & ceilings
    for (const y of [L2, L3]) box(U_MAIN, U_EAST - 0.15, y - 0.32, y, 0.15, 5.6, C.deckIn);
    quad([U_MAIN, L4 - 0.30, 0.15], [U_EAST - 0.15, L4 - 0.30, 0.15], [U_EAST - 0.15, L4 - 0.30, 5.6], [U_MAIN, L4 - 0.30, 5.6], [0, -1, 0], C.soffit);

    // Exact sloped outer parapet top height along the cascading east ramp
    const rampTopAt = v => {
      if (v <= 24.0) return PAR;
      if (v <= 56.0) return PAR + (L3 + 1.25 - PAR) * ((v - 24.0) / 32.0);
      return (L3 + 1.25) + (L2 + 1.25 - (L3 + 1.25)) * ((v - 56.0) / (V_RAMP - 56.0));
    };
    // Outer east wing structural concrete columns along u = U_EAST, cleanly capped flush with the sloped parapet
    const colVs = [0.5, 13.0, 24.0, 38.0, 56.0, 71.0, V_RAMP - 1.0];
    for (const cv of colVs) {
      const yCap = rampTopAt(cv + 0.5) - 0.02;
      box(U_EAST - 1.05, U_EAST + 0.04, FOOT, yCap, cv, cv + 1.0, C.conc, 'y');
      box(U_MAIN, U_MAIN + 0.85, FOOT, yCap, cv, cv + 1.0, C.concDark, 'y');
    }
    // Cascading sloped ramp decks & outer concrete spandrel parapets
    box(U_MAIN, U_EAST, L4 - 0.35, PAR, 0.5, 1.0, C.conc); // north parapet return
    box(U_EAST - 0.45, U_EAST, L4 - 0.35, PAR, 0.5, 24.0, C.conc);
    // Ramp 1: Roof L4 (v = 24.0) descending south to L3 (v = 56.0)
    slopedBoxU(U_MAIN, U_EAST - 0.45, 24.0, 56.0, L4 - 0.38, L4, L3 - 0.38, L3, C.deck);
    slopedBoxU(U_EAST - 0.45, U_EAST, 24.0, 56.0, L4 - 0.40, PAR, L3 - 0.40, L3 + 1.25, C.conc);
    // Ramp 2: L3 (v = 56.0) descending south to L2 (v = 87.2)
    slopedBoxU(U_MAIN, U_EAST - 0.45, 56.0, V_RAMP, L3 - 0.38, L3, L2 - 0.38, L2, C.deck);
    slopedBoxU(U_EAST - 0.45, U_EAST, 56.0, V_RAMP, L3 - 0.40, L3 + 1.25, L2 - 0.40, L2 + 1.25, C.conc);
    // Lower cascade ramp parallel below: L3 (v = 12.0) -> L2 (v = 48.0) -> Ground L1 (v = 87.2)
    slopedBoxU(U_MAIN, U_EAST - 0.45, 12.0, 48.0, L3 - 0.35, L3, L2 - 0.35, L2, C.deckIn);
    slopedBoxU(U_EAST - 0.45, U_EAST, 12.0, 48.0, L3 - 0.38, L3 + 1.05, L2 - 0.38, L2 + 1.05, C.conc);
    slopedBoxU(U_MAIN, U_EAST - 0.45, 48.0, V_RAMP, L2 - 0.35, L2, L1, L1 + 0.30, C.deckIn);
    slopedBoxU(U_EAST - 0.45, U_EAST, 48.0, V_RAMP, L2 - 0.38, L2 + 1.05, FOOT, B + 1.20, C.concDark);
    // South end wall of express ramp bump-out (v = V_RAMP, u = U_MAIN .. U_EAST)
    box(U_MAIN, U_EAST, FOOT, L2 + 1.25, V_RAMP - 0.45, V_RAMP, C.conc, 'y');

    // East notch face (u = U_MAIN, v = V_RAMP .. 105.5, open concrete bays connecting to SE tower)
    const nv0 = V_RAMP, nv1 = 105.5, nb = 2, nbw = (nv1 - nv0) / nb;
    for (let i = 0; i <= nb; i++) {
      const pv = nv0 + i * nbw;
      box(U_MAIN - 1.15, U_MAIN, FOOT, PAR, Math.max(nv0, pv - 0.5), Math.min(nv1, pv + 0.5), C.conc, 'y');
    }
    for (let i = 0; i < nb; i++) {
      const a = nv0 + i * nbw + 0.5, b = nv0 + (i + 1) * nbw - 0.5;
      box(U_MAIN - 0.50, U_MAIN - 0.12, FOOT, B + 0.85, a, b, C.concDark, 'y');
      for (const y of LEVELS) {
        const topY = y === L4 ? PAR : y + 1.05;
        box(U_MAIN - 0.45, U_MAIN, y - 0.35, topY, a, b, C.conc);
        if (y !== L4) box(U_MAIN - 0.22, U_MAIN - 0.12, topY + 0.35, topY + 0.45, a, b, C.rail);
      }
    }
  }

  // =========================================================================
  // 7. ROOF DECK DETAILS: PARAPET RETURNS, STALL LINES & LIGHT POLES
  // =========================================================================
  // Roof concrete parapet along east edge of main deck (above ramp opening)
  box(U_MAIN - 0.40, U_MAIN, L4, PAR, 24.0, V_RAMP, C.conc);

  // Yellow-cream painted roof parking stall lines (5 continuous double-loaded aisles, matched to south-campus-garage.jpg & 15.jpg)
  const line = (u0, v0, u1, v1) => {
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv) || 1;
    const pu = -dv / L * 0.06, pv = du / L * 0.06, ly = L4 + 0.03;
    quad([u0 + pu, ly, v0 + pv], [u1 + pu, ly, v1 + pv], [u1 - pu, ly, v1 - pv], [u0 - pu, ly, v0 - pv], [0, 1, 0], C.line);
  };
  for (const uc of [17.5, 34.0, 50.5, 67.0, 82.0]) {
    line(uc, 12.0, uc, 98.0);
    for (let v = 12.0; v <= 98.0; v += 3.1) {
      line(uc - 4.8, v, uc + 4.8, v);
    }
  }
  // Perimeter stall rows along west & east edges of roof
  for (let v = 14.0; v <= 96.0; v += 3.1) {
    line(1.2, v, 5.8, v);
    line(U_MAIN - 5.8, v, U_MAIN - 1.2, v);
  }

  // Slender silver roof light poles with dual glowing LED heads (matched to 04.jpg, 13.jpg, 15.jpg)
  const poleH = 6.2;
  for (const pu of [17.5, 59.5, 76.0]) {
    for (const pv of [24.0, 55.0, 86.0]) {
      box(pu - 0.30, pu + 0.30, L4, L4 + 0.75, pv - 0.30, pv + 0.30, C.conc, 'y');
      box(pu - 0.08, pu + 0.08, L4 + 0.75, L4 + poleH, pv - 0.08, pv + 0.08, C.pole, 'y');
      box(pu - 0.95, pu + 0.95, L4 + poleH - 0.14, L4 + poleH + 0.06, pv - 0.18, pv + 0.18, C.pole);
      box(pu - 0.85, pu + 0.85, L4 + poleH - 0.18, L4 + poleH - 0.12, pv - 0.14, pv + 0.14, C.lamp, 'Y', 1);
    }
  }
  // Perimeter light poles along west & north parapets
  for (const pv of [16.0, 40.0, 68.0, 92.0]) {
    box(0.15, 0.31, PAR, PAR + 4.5, pv - 0.08, pv + 0.08, C.pole, 'y');
    box(0.05, 0.85, PAR + 4.4, PAR + 4.56, pv - 0.16, pv + 0.16, C.lamp, '', 1);
  }

  // ---- Transform all vertices from local (u, y, v) to world (x, y, z) and merge ----
  const geos = [];
  for (const { hex, glow, p } of bags.values()) {
    for (let i = 0; i < p.length; i += 3) {
      const u = p[i], v = p[i + 2];
      p[i] = OX + u * UX + v * VX;
      p[i + 2] = OZ + u * UZ + v * VZ;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    geos.push(paint(g, hex, glow));
  }
  return new THREE.Mesh(mergeGeometries(geos), material);
}
