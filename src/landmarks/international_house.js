// landmarks/international_house.js: International House (IH, OSM w359599137), a two-storey stucco residence with an
// attic floor under slate roofs. Plan from the map, ridge and flat roof heights from USGS LiDAR, shape from photos (data-images/main-campus/IH/).
// - ground-portico.jpg (Wikimedia Commons): square cream columns on brick pads, frieze, cornice and parapet with piers,
//   flags on slanted poles, brick steps, the framed door with a balcony window over it, sash windows, blue-grey shutters.
// - international-house.jpg (overhead, seen from the south): six columns, a front gable bar and two gabled side wings
//   around a flat roof, small and long dormers, chimneys, south-east windows and door, front ramp, rear deck.
// Inferred: the north-west wall (the south-east window rhythm, no door), the rear wall rhythm, floor and sill heights.
// The frieze carries no lettering and the flags are plain stripes. The rear deck is closed: nothing leads up to it.

import { walkKit } from './walk_kit.js';

export default function internationalHouse({ THREE, building, palette, paint, mergeGeometries, material }) {
  // Footprint order (data/sjsu.json): P0 south corner, P1-P4 the portico, P5 west, P6 north, P7 east.
  // Local frame at P0: +u along the front to P5 (north-west), +v into the building to P7 (north-east), +y up.
  const P = building.rings[0], dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const W = dist(P[0], P[5]), D = dist(P[0], P[7]), H = 10.8; // ridge, LiDAR
  const PU0 = dist(P[0], P[1]), PU1 = W - dist(P[4], P[5]), PV = -dist(P[1], P[2]); // portico span and front line
  const UC = (PU0 + PU1) / 2;

  // Heights above building.base. The ridge and the flat roof are measured; the eaves are a proportion from the photos.
  const EAVE = 5.95, FLAT = 9.4, FLOOR = 0.6, SOFFIT = 5.25, DECK = 6.1;
  const RV = 4.1, RU = 3.0, T = 0.15;                       // ridge set back: front bar, side wings; slate thickness
  const SF = (H - EAVE) / RV, SS = (H - EAVE) / RU;         // roof slopes
  const FU = RU + (H - FLAT) / SS;                          // the flat roof starts here, from each side wall

  const C = {
    wall: '#cdc2b0',            // grey-tan stucco (both photos)
    trim: palette.trim,
    slate: palette.roofSlate,
    flat: palette.roof,
    glass: palette.glass,
    shutter: '#3f4d59',         // blue-grey shutters (ground-portico.jpg)
    brick: '#a95543',           // red step brick, a shade deeper than the palette (ground-portico.jpg)
    brickDark: '#87412f',       // step risers in shade (ground-portico.jpg)
    porch: palette.steps,
    chimney: '#ddd3bf',         // pale chimney stacks (overhead)
    iron: '#2b2f33',            // lanterns and the balcony lattice (ground-portico.jpg)
    rail: '#8b9096',
    wood: '#80583f',            // rear deck boards (overhead)
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    g.computeVertexNormals();
    parts.push(paint(g, col, glow));
  };
  const box = (u0, u1, y0, y1, v0, v1, col, glow = 0) =>
    push(new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0).translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2), col, glow);
  const extrude = (pts, depth) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))),
    { depth, bevelEnabled: false, curveSegments: 1 });
  // A (u, y) profile swept along v, and a (v, y) profile swept along u.
  const alongV = (pts, v0, v1, col) => push(extrude(pts, v1 - v0).translate(0, 0, v0), col);
  const alongU = (pts, u0, u1, col) =>
    push(extrude(pts.map(([v, y]) => [-v, y]), u1 - u0).rotateY(Math.PI / 2).translate(u0, 0, 0), col);

  // Wall faces: s runs along the wall (u or v), o is the distance proud of it.
  const FRONT = { u: true, at: 0, dir: -1 }, REAR = { u: true, at: D, dir: 1 };
  const SE = { u: false, at: 0, dir: -1 }, NW = { u: false, at: W, dir: 1 };
  const inset = (f, d) => ({ ...f, at: f.at - f.dir * d });
  const on = (f, s0, s1, y0, y1, o0, o1, col, glow = 0) => {
    const a = f.at + f.dir * o0, b = f.at + f.dir * o1, lo = Math.min(a, b), hi = Math.max(a, b);
    if (f.u) box(s0, s1, y0, y1, lo, hi, col, glow); else box(lo, hi, y0, y1, s0, s1, col, glow);
  };
  // Sash window: glass, a proud frame, a sill, thin glazing bars, optional shutters.
  const sash = (f, s, w, y0, y1, { shutters = false, cols = 3, rows = 4 } = {}) => {
    const a = s - w / 2, b = s + w / 2, F = 0.11;
    on(f, a, b, y0, y1, -0.05, 0.03, C.glass, 0.85);
    on(f, a - F, a, y0, y1, -0.05, 0.1, C.trim);
    on(f, b, b + F, y0, y1, -0.05, 0.1, C.trim);
    on(f, a - F, b + F, y1, y1 + F, -0.05, 0.12, C.trim);
    on(f, a - F - 0.03, b + F + 0.03, y0 - 0.1, y0, -0.05, 0.17, C.trim);
    for (let i = 1; i < cols; i++) { const x = a + w * i / cols; on(f, x - 0.018, x + 0.018, y0, y1, 0, 0.05, C.trim); }
    for (let j = 1; j < rows; j++) {
      const y = y0 + (y1 - y0) * j / rows, t = j * 2 === rows ? 0.035 : 0.018; // heavier meeting rail
      on(f, a, b, y - t, y + t, 0, 0.065, C.trim);
    }
    if (shutters) for (const c of [a - F - 0.26, b + F + 0.26]) on(f, c - 0.22, c + 0.22, y0 - 0.05, y1 + 0.05, -0.05, 0.08, C.shutter);
  };

  // 1. Walls. The front bar and the block behind it meet at the ridge line; their tops sit under the slate.
  const top = H - T - 0.02, eave = EAVE - T - 0.02;
  alongU([[0, -0.5], [RV, -0.5], [RV, eave], [2 * RV, eave], [RV, top], [0, eave]], 0, W, C.wall);
  alongV([[0, -0.5], [W, -0.5], [W, eave], [W - RU, top], [W - FU, FLAT - 0.05], [FU, FLAT - 0.05], [RU, top], [0, eave]], RV, D, C.wall);
  for (const f of [SE, NW]) on(f, 0.03, D - 0.03, -0.5, 0.35, -0.05, 0.05, palette.base); // low base course
  on(REAR, 0.03, W - 0.03, -0.5, 0.35, -0.05, 0.05, palette.base);
  for (const [a, b] of [[0.03, PU0 - 0.03], [PU1 + 0.03, W - 0.03]]) on(FRONT, a, b, -0.5, 0.35, -0.05, 0.05, palette.base);

  // 2. Slate roofs: a front chevron and one per side wing, then the flat roof with its rear parapet.
  const OH = 0.3; // eaves overhang
  const chevron = (ridge, slope, end) => [[-OH, EAVE - OH * slope], [ridge, H], [end, H - (end - ridge) * slope],
    [end, H - (end - ridge) * slope - T], [ridge, H - T], [-OH, EAVE - OH * slope - T]];
  alongU(chevron(RV, SF, 2 * RV), -0.18, W + 0.18, C.slate);
  const flip = pts => pts.map(([u, y]) => [W - u, y]);
  const wing = chevron(RU, SS, FU + 0.15);
  const IN = 0.04, yIn = EAVE + IN * SS; // the slate starts just inside the gable wall's face
  const eaveStrip = [[-OH, EAVE - OH * SS], [IN, yIn], [IN, yIn - T], [-OH, EAVE - OH * SS - T]];
  const wingIn = [[IN, yIn], ...wing.slice(1, 5), [IN, yIn - T]];
  for (const m of [p => p, flip]) {
    alongV(m(wingIn), RV + 0.1, D + 0.18, C.slate);
    alongV(m(eaveStrip), 2 * RV, D + 0.18, C.slate);
  }
  box(FU - 0.1, W - FU + 0.1, FLAT - 0.4, FLAT, RV + (H - FLAT) / SF - 0.1, D - 0.1, C.flat);
  box(FU + 0.05, W - FU - 0.05, FLAT - 0.3, FLAT + 0.28, D - 0.2, D + 0.06, C.trim);
  for (const f of [SE, NW]) on(f, 0.05, 2 * RV - 0.05, EAVE - 0.5, EAVE - 0.28, -0.05, 0.06, C.trim); // gable base line
  for (const f of [SE, NW]) on(f, 2 * RV + 0.05, D - 0.05, EAVE - 0.66, EAVE - 0.42, -0.05, 0.08, C.trim); // eaves board
  for (const [a, b] of [[0.05, PU0 - 0.05], [PU1 + 0.05, W - 0.05]]) on(FRONT, a, b, EAVE - 0.66, EAVE - 0.4, -0.05, 0.08, C.trim);

  // 3. Dormers. Each is a wall block with a slightly pitched flat roof that runs back into the slate.
  const dormer = (sweep, face, slope, s0, s1, rise) => {
    const yF = EAVE + rise, back = (rise + 0.35) / slope, yB = yF + 0.3, foot = EAVE + face * slope - 0.4;
    sweep([[face, foot], [face, yF], [back, yB], [back, foot]], s0, s1, C.wall);
    sweep([[face - 0.1, yF - 0.02], [face - 0.1, yF + 0.14], [back + 0.12, yB + 0.16], [back + 0.12, yB]], s0 - 0.09, s1 + 0.09, C.trim);
    sweep([[face + 0.08, yF], [face + 0.08, yF + 0.2], [back + 0.18, yB + 0.21], [back + 0.18, yB]], s0 + 0.1, s1 - 0.1, C.flat);
  };
  const WINDOWS = [3.3, 6.45], LONG = [9.4, W - 9.4];        // front wall axes, from each end (overhead)
  const fDorm = inset(FRONT, 0.6);
  for (const c of [...WINDOWS, ...WINDOWS.map(u => W - u)]) {
    dormer(alongU, 0.6, SF, c - 0.72, c + 0.72, 2.45);
    sash(fDorm, c, 0.8, EAVE + 0.95, EAVE + 2.2, { cols: 2 });
  }
  dormer(alongU, 0.6, SF, ...LONG, 2.45);
  for (const k of [0.07, 0.27, 0.42, 0.58, 0.73, 0.93]) sash(fDorm, LONG[0] + (LONG[1] - LONG[0]) * k, 0.8, EAVE + 0.95, EAVE + 2.2, { cols: 2 });
  const sideSweep = [(p, a, b, col) => alongV(p, a, b, col), (p, a, b, col) => alongV(flip(p), a, b, col)];
  [SE, NW].forEach((f, i) => {
    dormer(sideSweep[i], 0.6, SS, 5.6, 17.6, 2.8);
    for (const [v, w] of [[8.6, 0.7], [10.0, 0.7], [12.6, 0.9], [16.5, 1.5]]) sash(inset(f, 0.6), v, w, EAVE + 1.35, EAVE + 2.45, { cols: w > 1 ? 4 : 2 });
  });

  // 4. Windows on two floors.
  const G0 = 1.15, G1 = 3.05, U0 = 3.95, U1 = 5.1;
  for (const c of [...WINDOWS, ...WINDOWS.map(u => W - u)]) {
    sash(FRONT, c, 1.35, G0, G1, { shutters: true, cols: 4 });
    sash(FRONT, c, 0.95, U0, U1);
  }
  for (const f of [SE, NW]) for (const v of [1.6, 6.4, 9.1, 11.8, 14.6, 17.4]) {
    if (v !== 9.1 || f === NW) sash(f, v, 1.05, G0, G1); // the side door takes this bay on the south-east
    sash(f, v, 0.9, U0 + 0.05, U1);
  }
  for (let k = 0; k < 7; k++) {
    const u = W * (k + 0.5) / 7;
    sash(REAR, u, 1.05, k === 0 ? 1.55 : G0, G1);
    sash(REAR, u, 0.9, U0, U1);
  }

  // 5. South-east side door with its small stoop, and the areaway beside the chimney (overhead).
  on(SE, 8.5, 9.7, 0.3, 2.75, -0.05, 0.08, C.trim);
  on(SE, 8.65, 9.55, 0.32, 2.6, 0, 0.12, '#e9e6df');
  on(SE, 8.95, 9.25, 1.9, 2.3, 0, 0.15, C.glass);
  const kit = walkKit();
  for (let k = 0; k < 2; k++) kit.box(-0.75 - k * 0.4, 0, 8.5, 9.7, -0.3, 0.3 - k * 0.15);
  for (let k = 0; k < 2; k++) on(SE, 8.5 + k * 0.02, 9.7 - k * 0.02, -0.3, 0.3 - k * 0.15, 0.02, 0.75 + k * 0.4, C.porch);
  on(SE, 5.35, 7.4, -0.3, 0.06, 0.02, 1.0, palette.road);
  on(SE, 5.3, 7.5, -0.3, 0.36, 1.0, 1.16, C.trim);
  on(SE, 7.34, 7.5, -0.3, 0.36, 0.02, 1.02, C.trim);

  // 6. Chimneys: an outside stack on each gable end (wide base, shoulder at the first floor), a small one at the rear.
  for (const f of [SE, NW]) {
    on(f, RV - 1.12, RV + 1.12, -0.5, 3.7, -0.1, 0.95, C.chimney);
    on(f, RV - 1.17, RV + 1.17, 3.7, 3.86, -0.1, 1.0, C.trim);
    on(f, RV - 1.02, RV + 1.02, 3.8, 11.2, -0.25, 0.72, C.chimney);
    on(f, RV - 1.08, RV + 1.08, 11.2, 11.36, -0.31, 0.78, C.trim);
    for (const s of [-1, 1]) on(f, RV + s * 0.48 - 0.38, RV + s * 0.48 + 0.38, 11.3, 11.39, -0.1, 0.57, C.iron); // flues
  }
  sash(inset(SE, -0.72), RV, 0.6, 7.0, 7.9, { cols: 2, rows: 2 }); // small window on the south-east stack (overhead)
  box(W - FU - 1.35, W - FU - 0.2, FLAT - 0.3, FLAT + 1.35, D - 1.0, D + 0.1, C.chimney);
  box(W - FU - 1.42, W - FU - 0.13, FLAT + 1.35, FLAT + 1.5, D - 1.07, D + 0.17, C.trim);

  // 7. Portico floor and the brick steps in front of it (four risers, ground-portico.jpg).
  box(PU0 + 0.05, PU1 - 0.05, -0.5, FLOOR, PV + 0.34, 0.05, C.porch);
  kit.box(PU0, PU1, PV, 0.05, -0.5, FLOOR);
  kit.ramp(PU0, PU1, PV - 1.08, PV, 0, FLOOR * 0.75, 'v', { rise: FLOOR / 4 });
  for (let k = 0; k < 4; k++) {
    const y = FLOOR * (4 - k) / 4, v1 = PV + 0.36 - k * 0.36, e = 0.02 + k * 0.012;
    box(PU0 + e, PU1 - e, -0.5, y - 0.055, v1 - 0.33, v1, C.brickDark);
    box(PU0 + e - 0.015, PU1 - e + 0.015, y - 0.055, y + (k ? 0 : 0.012), v1 - 0.365, v1 + 0.02, C.brick); // nosing course
  }
  for (const u of [UC - 1.25, UC + 1.25]) { // the two stair rails (overhead)
    kit.wall(u - 0.035, u + 0.035, PV - 1.08, PV, -0.5, FLOOR + 0.92);
    for (const [v, y] of [[PV + 0.0, FLOOR], [PV - 1.05, 0]]) box(u - 0.025, u + 0.025, y, y + 0.9, v - 0.05, v, C.rail);
    alongU([[PV, FLOOR + 0.86], [PV, FLOOR + 0.92], [PV - 1.05, 0.92], [PV - 1.05, 0.86]], u - 0.035, u + 0.035, C.rail);
  }

  // 8. Six square columns with recessed panels, and a half column on the wall at each end.
  const NC = 6, HW = 0.27, colV = PV + 0.42, colU = k => PU0 + 0.42 + (PU1 - PU0 - 0.84) * k / (NC - 1);
  const column = (u, v0, v1) => {
    kit.wall(u - HW, u + HW, v0, v1, -0.5, SOFFIT);
    const ring = (y0, y1, g, col) => box(u - HW - g, u + HW + g, y0, y1, v0 - g, v1 + g, col);
    ring(FLOOR - 0.05, FLOOR + 0.13, 0.13, C.brick);
    ring(FLOOR + 0.13, FLOOR + 0.27, 0.09, C.trim);
    ring(FLOOR + 0.27, FLOOR + 0.37, 0.045, C.trim);
    ring(FLOOR + 0.37, SOFFIT - 0.1, -0.035, '#e6dfd0'); // panel ground, a shade under the trim
    for (const [a, b] of [[u - HW, u - HW + 0.1], [u + HW - 0.1, u + HW]])
      for (const [c, d] of [[v0, v0 + 0.1], [v1 - 0.1, v1]]) box(a, b, FLOOR + 0.37, SOFFIT - 0.3, c, d, C.trim);
    ring(SOFFIT - 0.5, SOFFIT - 0.28, 0, C.trim);
    ring(SOFFIT - 0.28, SOFFIT - 0.15, 0.05, C.trim);
    ring(SOFFIT - 0.15, SOFFIT + 0.02, 0.1, C.trim);
  };
  for (let k = 0; k < NC; k++) column(colU(k), colV - HW, colV + HW);
  for (const k of [0, NC - 1]) column(colU(k), -0.32, 0.12);

  // 9. Entablature: frieze (left blank), cornice in two steps, flat roof, parapet with a pier over each column.
  box(PU0 + 0.08, PU1 - 0.08, SOFFIT, DECK - 0.2, PV + 0.08, 0.05, C.trim);
  box(PU0 + 0.02, PU1 - 0.02, SOFFIT + 0.3, SOFFIT + 0.36, PV + 0.02, -0.02, C.trim);
  box(PU0 - 0.06, PU1 + 0.06, DECK - 0.2, DECK - 0.1, PV - 0.06, -0.03, C.trim);
  box(PU0 - 0.2, PU1 + 0.2, DECK - 0.1, DECK, PV - 0.2, -0.04, C.trim);
  box(PU0 + 0.3, PU1 - 0.3, DECK - 0.05, DECK + 0.05, PV + 0.3, 0.2, C.flat);
  const par = (u0, u1, v0, v1) => {
    box(u0, u1, DECK - 0.02, DECK + 0.62, v0, v1, C.trim);
    box(u0 - 0.05, u1 + 0.05, DECK + 0.62, DECK + 0.71, v0 - 0.05, v1 + 0.05, C.trim);
  };
  par(PU0 + 0.14, PU1 - 0.14, PV + 0.14, PV + 0.34);
  for (const [a, b] of [[PU0 + 0.15, PU0 + 0.35], [PU1 - 0.35, PU1 - 0.15]]) par(a, b, PV + 0.4, -0.35);
  const pier = (u, v) => {
    box(u - 0.27, u + 0.27, DECK - 0.03, DECK + 0.78, v - 0.2, v + 0.2, C.trim);
    box(u - 0.33, u + 0.33, DECK + 0.78, DECK + 0.88, v - 0.26, v + 0.26, C.trim);
  };
  for (let k = 0; k < NC; k++) pier(colU(k), PV + 0.25);
  for (const k of [0, NC - 1]) pier(colU(k), -0.2);

  // 10. The wall behind the columns: entrance, balcony window, two shuttered windows below, four plain ones above.
  for (const s of [-1, 1]) {
    sash(FRONT, UC + s * 5.3, 1.35, G0 + 0.05, G1 + 0.15, { shutters: true, cols: 4 });
    for (const d of [2.75, 5.3]) sash(FRONT, UC + s * d, 0.95, U0, U1 - 0.05);
    on(FRONT, UC + s * 1.38 - 0.24, UC + s * 1.38 + 0.24, FLOOR, 3.2, -0.05, 0.13, C.trim);  // outer pilasters
    on(FRONT, UC + s * 0.65 - 0.12, UC + s * 0.65 + 0.12, FLOOR, 2.85, -0.05, 0.2, C.trim);  // door jambs
    on(FRONT, UC + s * 0.955 - 0.185, UC + s * 0.955 + 0.185, FLOOR + 0.25, 2.8, -0.05, 0.04, C.glass, 0.85); // sidelights
    on(FRONT, UC + s * 0.955 - 0.185, UC + s * 0.955 + 0.185, FLOOR, FLOOR + 0.25, -0.05, 0.1, C.trim);
    on(FRONT, UC + s * 2.0 - 0.1, UC + s * 2.0 + 0.1, 2.55, 2.95, 0.1, 0.3, C.iron);         // lanterns
    on(FRONT, UC + s * 2.0 - 0.05, UC + s * 2.0 + 0.05, 2.35, 2.55, -0.05, 0.2, C.iron);
    on(FRONT, UC + s * 0.98 - 0.25, UC + s * 0.98 + 0.25, 3.58, U1 + 0.05, -0.05, 0.08, C.shutter);
    for (let j = 0; j < 3; j++) { // raised door panels, two per row
      const y = FLOOR + 0.2 + j * 0.68;
      on(FRONT, UC + s * 0.24 - 0.17, UC + s * 0.24 + 0.17, y, y + 0.54, 0, 0.09, C.trim);
    }
  }
  on(FRONT, UC - 0.53, UC + 0.53, FLOOR, 2.8, -0.05, 0.05, '#dcd8cf');                       // white panelled door
  on(FRONT, UC - 1.14, UC + 1.14, 2.8, 3.2, -0.05, 0.16, C.trim);
  on(FRONT, UC - 1.72, UC + 1.72, 3.2, 3.3, -0.05, 0.24, C.trim);
  on(FRONT, UC - 1.8, UC + 1.8, 3.3, 3.42, -0.05, 0.36, C.trim);
  sash(FRONT, UC, 1.1, 3.6, U1, { rows: 5 });
  for (const y of [3.62, 4.28]) on(FRONT, UC - 0.6, UC + 0.6, y, y + 0.05, 0.13, 0.17, C.iron);
  for (const s of [-0.6, 0.56]) on(FRONT, UC + s, UC + s + 0.04, 3.65, 4.3, 0.135, 0.165, C.iron);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) // crossed balcony lattice
    push(new THREE.BoxGeometry(0.03, 0.68, 0.02).rotateZ(s * 0.43).translate(UC - 0.42 + k * 0.28, 3.97, -0.15 + s * 0.006), C.iron);

  // 11. Flags on slanted poles along the cornice (both photos): plain stripes in the photo colours, no emblems.
  const cloth = (a, b, c, d, col) => { // both sides of one quad
    const q = [a, b, c, a, c, d, a, c, b, a, d, c].flat();
    push(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3)), col);
  };
  const R = '#c0392f', L = '#f1eee6', B = '#2f4c8c', N = '#2f7d4a', Y = '#e2b13c', K = '#2c2c30';
  const FLAGS = [[R, L, B], [R, R, R], [Y, L, N], [L, R, L], [N, L, R], [R, Y, R], [B, L, B], [B, Y, N], [N, Y, R],
    [N, N, R], [B, R, B], [N, N, L], [R, L, K], [K, L, N], [R, L, R], [L, L, B]];
  FLAGS.forEach((f, i) => {
    const u = PU0 + 0.55 + (PU1 - PU0 - 1.1) * i / (FLAGS.length - 1), v0 = PV - 0.05, y0 = DECK + 0.05, LEN = 1.6;
    const dv = -0.77, dy = 0.64; // pole direction: out from the parapet and up
    push(new THREE.BoxGeometry(0.035, 0.035, LEN).rotateX(Math.atan2(dy, -dv)).translate(u, y0 + dy * LEN / 2, v0 + dv * LEN / 2), C.iron);
    const at = (k, j) => { const s = LEN * (0.42 + 0.56 * k); return [u + j * 0.42, y0 + dy * s - 0.03 - j * 0.8, v0 + dv * s + j * 0.12]; };
    f.forEach((col, j) => cloth(at(0, j / 3), at(1, j / 3), at(1, (j + 1) / 3), at(0, (j + 1) / 3), col));
  });

  // 12. Accessible ramp (overhead): from the portico's north-west end toward the street, then along it, with rails.
  const A0 = PU1 + 0.01, A1 = PU1 + 1.65, VT = -7.6, VC = -5.95, B1 = W - 0.4, MID = 0.3;
  alongU([[-0.12, -0.4], [-0.12, FLOOR - 0.02], [PV, FLOOR - 0.02], [VC, MID], [VT, MID], [VT, -0.4]], A0, A1, C.porch);
  alongV([[A1, -0.4], [A1, MID], [B1, 0.03], [B1, -0.4]], VT, VC, C.porch);
  kit.box(A0 - 0.01, A1, PV, 0, -0.4, FLOOR - 0.02);
  kit.ramp(A0, A1, VC, PV, MID, FLOOR - 0.02, 'v');
  kit.box(A0, A1, VT, VC, -0.4, MID);
  kit.ramp(A1, B1, VT, VC, MID, 0.03);
  kit.wall(A0 + 0.04, A0 + 0.08, VT + 0.08, PV - 0.15, -0.4, FLOOR + 0.95);
  kit.wall(A1 - 0.08, A1 - 0.04, VC, -0.2, -0.4, FLOOR + 0.95);
  kit.wall(A0 + 0.06, B1 - 0.05, VT + 0.04, VT + 0.08, -0.4, MID + 0.95);
  const post = (u, v, y) => box(u - 0.025, u + 0.025, y - 0.05, y + 0.93, v - 0.025, v + 0.025, C.rail);
  const walk = v => (v > PV ? FLOOR : v < VC ? MID : MID + (FLOOR - MID) * (v - VC) / (PV - VC)) - 0.02;
  const railV = (u, a, b) => {
    for (const h of [0.5, 0.9]) {
      const pts = [a, VC, PV, b].filter(v => v >= a && v <= b);
      alongU([...pts.map(v => [v, walk(v) + h]), ...pts.reverse().map(v => [v, walk(v) + h + 0.05])], u - 0.02, u + 0.02, C.rail);
    }
    for (let k = 0; k <= 4; k++) { const v = a + (b - a) * k / 4; post(u, v, walk(v)); }
  };
  railV(A0 + 0.06, VT + 0.08, PV - 0.15);
  railV(A1 - 0.06, VC, -0.2);
  const rampY = u => (u < A1 ? MID : MID + (0.03 - MID) * (u - A1) / (B1 - A1));
  for (const h of [0.5, 0.9]) {
    const us = [A0 + 0.06, A1, B1 - 0.05];
    alongV([...us.map(u => [u, rampY(u) + h]), ...us.reverse().map(u => [u, rampY(u) + h + 0.05])], VT + 0.04, VT + 0.08, C.rail);
  }
  for (let k = 1; k <= 5; k++) { const u = A0 + 0.06 + (B1 - 0.11 - A0) * k / 5; post(u, VT + 0.06, rampY(u)); }

  // 13. Raised timber deck behind the east corner (overhead).
  box(1.8, 6.8, -0.5, 0.72, D + 0.02, D + 2.5, C.porch);
  box(1.72, 6.88, 0.72, 0.84, D + 0.07, D + 2.58, C.wood);
  kit.wall(1.72, 6.88, D, D + 2.58, -0.5, 1.79);
  for (const y of [1.3, 1.72]) {
    box(1.78, 6.82, y, y + 0.07, D + 2.44, D + 2.5, C.rail);
    for (const u of [1.8, 6.74]) box(u, u + 0.06, y + 0.01, y + 0.06, D + 0.08, D + 2.44, C.rail);
  }
  for (let k = 0; k <= 4; k++) box(1.82 + k * 1.225, 1.88 + k * 1.225, 0.8, 1.78, D + 2.43, D + 2.51, C.rail);

  const mesh = new THREE.Mesh(mergeGeometries(parts, false), material);
  mesh.position.set(P[0][0], building.base, P[0][1]);
  mesh.rotation.y = Math.atan2(-(P[5][1] - P[0][1]), P[5][0] - P[0][0]); // local +u onto P0 -> P5
  kit.install(mesh);
  mesh.userData.collide = [[P[0], P[5], P[6], P[7]]]; // the walls; the portico in front of them is open
  return mesh;
}
