// landmarks/central_plant.js: Central Plant (CP, OSM w25774697, "San Jose Cogeneration"): a closed brick plant on the west
// and an open equipment yard behind equally tall walls on the east. The yard is closed to the player.
// Heights and yard positions are measured from USGS LiDAR (2020): walls 11.7, roofs 10.7-11.2, corner room 5.7, gateway roofs
// 9.7, cooling tower deck 9.2 and fan stacks 12.5, yard floor +1.2 (north) and -1.4 (south), west docks 2.9 m deep, portals
// 15.5 with insulators to 17.
// Seen in street views (mapillary.com, Nov 2022 and Jan 2023, by networklanman): south, east and west walls (concrete fins
// proud of the band and ending below its top, brick set back), two gateways in the east wall (dark gate, three panes above),
// dark west docks with a crossbar, white tube portals with dark V-shaped insulators over the yard.
// Images: 526971389482203, 2183228068539328, 691601979228622, 637079411528862 (south), 549570297097400, 212010627935673
// (east), 523404383078749, 890759068596585, 817592015974912 (west).
// Seen in the overhead (data-images/main-campus/CP/central-plant.jpg): skylight grid, high pale panel, yard beams, machines,
// fans, the gateways' blue panes from inside, the south awning. An older photo (intpower.com, sj4good1.jpg) agrees.
// Seen in street level pictures of August 2024: grey concrete, three lines of letters and the doors on the west side, the brick
// panels of the low building to the south (plantAnnex, OSM w372243565).
// Inferred: the north face (same grid), the plant's wall to the yard, the corner room's south wall, the portals' back legs.
// Not modelled: LiDAR points over the roof at u 265-268, v 25-28 (to 15.5) and u 262-269, v 55-61 (to 17), probably exhaust
// stacks. No view shows them.

import { addBlockText } from './garage_kit.js';

export default function centralPlant({ THREE, building, palette, paint, mergeGeometries, material }) {
  // Plan frame in metres: s east along the north wall, t south along the west wall, y above building.base. At the end the
  // W x D rectangle is fitted to the four footprint corners, which are not quite square.
  const [SW, NW, NE, SE] = building.rings[0], W = 58.2, D = 44, TOP = building.h;
  const BAND = TOP - 1.98, FOOT = -3.2, SUNK = -2.45, FLOOR = 0.15;  // band underside, wall foot, south and north yard floor
  const EX = 44.35, EY = 32.6, MID = 29.1;                           // east walls of the north and south blocks, line between them
  const C = {
    brick: '#9a5a4d', frame: '#c6c1b6', roof: palette.roof, floor: '#d9d6ce', dock: '#8f918f', shade: '#45433f', tube: '#ebe9e3', panel: '#c3c4c4',
    metal: '#a4a5ab', dark: '#5b5d64', blue: '#35508f', glass: '#4a6c96', pane: '#8ba3b6', awning: '#2c3348',
  };
  const NS = Array.from({ length: 10 }, (_, k) => 3.2 + 5.75 * k), WE = Array.from({ length: 7 }, (_, k) => 2.95 + 6.35 * k);

  const parts = [];
  const push = (geo, col) => { const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); parts.push(paint(g, col)); };
  const box = (s0, s1, y0, y1, t0, t1, col) =>
    push(new THREE.BoxGeometry(s1 - s0, y1 - y0, t1 - t0).translate((s0 + s1) / 2, (y0 + y1) / 2, (t0 + t1) / 2), col);
  const tube = (s, t, r, y0, y1, col, n = 12) => push(new THREE.CylinderGeometry(r, r, y1 - y0, n).translate(s, (y0 + y1) / 2, t), col);

  // 1. Outer walls: brick panels, reaching below the lowest ground, under one pale band all the way round.
  const DOCKS = [1, 4].map(k => [WE[k] + 0.36, WE[k + 1] - 0.36]);
  box(-0.05, W + 0.05, FOOT, BAND, -0.05, 0.35, C.brick);
  box(-0.05, W + 0.05, FOOT, BAND, D - 0.35, D + 0.05, C.brick);
  [[0.35, DOCKS[0][0]], [DOCKS[0][1], DOCKS[1][0]], [DOCKS[1][1], D - 0.35]].forEach(([a, b]) => {
    box(-0.05, 0.35, FOOT, BAND, a, b, C.brick);
    box(W - 0.35, W + 0.05, FOOT, BAND, a, b, C.brick); // the east gateways stand in the same bays as the west docks
  });
  const OUT = 0.35, FIN = 0.75, HALF = 0.36, FTOP = TOP - 0.6; // band and fin faces outside the plan line, fin half width and top
  box(-OUT, W + OUT, BAND, TOP, -OUT, 0.6, C.frame);
  box(-OUT, W + OUT, BAND, TOP, D - 0.6, D + OUT, C.frame);
  box(-OUT, 0.6, BAND, TOP, 0.6, D - 0.6, C.frame);
  box(W - 0.6, W + OUT, BAND, TOP, 0.6, D - 0.6, C.frame);
  for (const s of NS) {
    box(s - HALF, s + HALF, FOOT, FTOP, -FIN, 0, C.frame);
    box(s - HALF, s + HALF, FOOT, FTOP, D, D + FIN, C.frame);
    if (s > EX) box(s - 0.4, s + 0.4, 0, BAND, 0.35, 0.6, C.frame);
  }
  for (const t of WE) {
    box(-FIN, 0, FOOT, FTOP, t - HALF, t + HALF, C.frame);
    box(W, W + FIN, FOOT, FTOP, t - HALF, t + HALF, C.frame);
    box(W - 0.6, W - 0.35, SUNK, BAND, t - 0.4, t + 0.4, C.frame);
  }

  // 2. West side: two deep docks, dark above a crossbar, and a pale panel high in the last full bay.
  for (const [a, b] of DOCKS) {
    box(-0.05, 3.2, FOOT, 0.06, a, b, C.floor);
    box(2.9, 3.2, 0.06, 4.4, a, b, C.dock);
    box(2.9, 3.2, 4.4, BAND, a, b, C.shade);
    box(2.5, 2.9, 4.4, 5.1, a, b, C.frame);
    box(2.8, 2.9, 0.06, 4.4, a + 0.2, b - 0.2, C.shade); // the rolling gate, three panes of glass above it
    for (let y = 0.35; y < 4.3; y += 0.3) box(2.77, 2.8, y, y + 0.03, a + 0.2, b - 0.2, C.dark);
    box(2.8, 2.9, 5.1, 8.9, a, b, C.pane);
    for (let i = 0; i <= 3; i++) { const t = a + (b - a) * i / 3; box(2.72, 2.8, 5.1, 8.9, t - 0.06, t + 0.06, C.dark); }
    box(2.72, 2.8, 8.8, 8.95, a, b, C.dark);
    box(-0.1, 3.2, 0.06, BAND, a - 0.3, a + 0.02, C.frame); // proud of the brick ends
    box(-0.1, 3.2, 0.06, BAND, b - 0.02, b + 0.3, C.frame);
    box(0.6, 3.2, BAND, BAND + 0.2, a - 0.3, b + 0.3, C.frame);
  }
  box(-0.12, -0.05, 6.6, 8.3, 35.6, 37.7, C.panel);
  [['FACILITIES DEVELOPMENT', 5.5], ['& OPERATIONS', 4.9], ['CENTRAL PLANT', 4.3]].forEach(([text, y]) =>
    addBlockText(text, { sCenter: (WE[2] + WE[3]) / 2, yCenter: y, letterH: 0.36, maxW: 4.7, emitRect: (a, b, y0, y1) => box(-0.1, -0.05, y0, y1, a, b, C.tube) }));

  // 3. Closed plant: walls to the yard, the parapet between the blocks, and two roofs that fall slightly from a middle ridge.
  box(EX - 0.4, EX, SUNK, BAND, 0.35, MID, C.brick);
  box(EX - 0.6, EX + 0.1, BAND, TOP, 0.6, MID - 0.4, C.frame);
  box(EY, EX, SUNK, BAND, MID, MID + 0.3, C.brick);
  box(0.6, EX + 0.1, BAND, TOP, MID - 0.4, MID + 0.45, C.frame);
  box(NS[6] - 0.4, NS[6] + 0.4, SUNK, BAND, MID + 0.3, MID + 0.45, C.frame);
  box(EX - 1.3, EX + 0.1, SUNK, BAND, MID + 0.3, MID + 0.45, C.frame);
  box(EY - 0.4, EY, SUNK, BAND, MID + 0.3, D - 0.35, C.brick);
  box(EY - 0.5, EY + 0.1, BAND, TOP, MID + 0.45, D - 0.6, C.frame);
  const N_ROOF = [[0.5, 9.6], [15.9, 10.16], [MID - 0.3, 9.63]], S_ROOF = [[MID + 0.3, 9.95], [37, 10.22], [D - 0.5, 10.05]];
  const roof = (line, s1) => {
    const p = [[line[0][0], 9], ...line, [line[2][0], 9]].map(([t, y]) => new THREE.Vector2(-t, y));
    push(new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth: s1 - 0.5, bevelEnabled: false }).rotateY(Math.PI / 2).translate(0.5, 0, 0), C.roof);
  };
  roof(N_ROOF, EX - 0.5); roof(S_ROOF, EY - 0.45);
  const roofY = t => {
    const [a, b, c] = t < MID ? N_ROOF : S_ROOF, [p, q] = t < b[0] ? [a, b] : [b, c];
    return p[1] + (q[1] - p[1]) * (t - p[0]) / (q[0] - p[0]);
  };

  // 4. Skylights on the overhead's grid: a pale curb and a low glass pyramid.
  const COL = [11, 17.25, 23.55, 29.85, 36.2];
  const LIGHTS = [...COL.flatMap(s => [[s, 14.3], [s, 20.7]]), [5, 16.6], [5, 23], [40.6, 25.2],
    ...[5.1, 11.3, 17.4, 23.5, 29.5].flatMap(s => [[s, 33.9], [s, 40.3]])];
  for (const [s, t] of LIGHTS) {
    const y = roofY(t);
    box(s - 0.7, s + 0.7, y - 0.2, y + 0.3, t - 0.7, t + 0.7, C.frame);
    push(new THREE.ConeGeometry(0.85, 0.35, 4, 1, true).rotateY(Math.PI / 4).translate(s, y + 0.475, t), C.glass);
  }

  // 5. Yard: floors, the low corner room, and two beams across at wall height.
  const IN = W - 0.35;
  box(EX, IN, FOOT, FLOOR, 5.8, MID, C.floor);
  box(EY, IN, FOOT, SUNK, MID, D - 0.35, C.floor);
  // The campus terrain falls more slowly here than the real floor, so three higher steps keep it covered.
  box(EX, IN, FOOT, FLOOR - 0.01, MID, 37, C.floor);
  box(51.95, IN, FOOT, -1.9, 37, D - 0.35, C.floor);
  box(EY, EX, FOOT, -0.95, MID + 0.3, 35, C.floor);
  box(EX, IN, 4.35, 4.65, 0.35, 6.1, C.roof);
  box(EX, IN, FLOOR, 4.35, 5.8, 6.1, C.brick);
  for (const t of [WE[1], WE[4]]) box(EX + 0.1, W - 0.6, 9.6, TOP - 0.03, t - 0.4, t + 0.4, C.frame);
  for (const [a, b] of DOCKS) { // east gateways: a recess with a dark gate and three panes above it, blue from the yard side
    box(55.4, W + 0.05, 8.45, 8.63, a - 0.3, b + 0.3, C.roof);
    for (const [p, q] of [[a - 0.3, a + 0.02], [b - 0.02, b + 0.3]]) box(55.4, W + 0.1, FOOT, 8.45, p, q, C.frame);
    box(IN, W + 0.05, FOOT, FLOOR - 0.01, a, b, C.floor);
    box(55.5, 55.6, FLOOR, 5.7, a, b, C.frame);
    box(55.6, 55.7, FLOOR, 5.7, a, b, C.shade);
    box(55.45, 55.75, 5.7, 5.85, a, b, C.dark);
    box(55.5, 55.6, 5.85, 8.45, a, b, C.blue);
    box(55.6, 55.7, 5.85, 8.45, a, b, C.pane);
    for (const k of [1, 2]) { const t = a + (b - a) * k / 3; box(55.45, 55.75, 5.85, 8.45, t - 0.06, t + 0.06, C.dark); }
  }
  for (const t of [11.4, 17.9]) { // machines beside the plant
    box(EX + 0.3, 48.1, FLOOR, 0.5, t, t + 4.4, C.dark);
    box(EX + 0.5, 47.2, 0.5, 2.9, t + 0.2, t + 3.3, C.metal);
    box(EX + 0.8, 46.4, 2.9, 3.65, t + 0.5, t + 2.6, C.dark);
  }
  box(53.8, 56, SUNK, 0.5, 38, 40.6, C.metal);

  // 6. Cooling tower: one casing, two open fan stacks with four-blade fans, a beam from the plant's corner between the cells.
  box(33.85, 51.95, SUNK, 8.15, 32.9, 42.3, C.metal);
  box(43.95, 44.35, 8.15, 8.9, MID + 0.45, 42.3, C.frame);
  for (const s of [38.8, 47.65]) {
    const r = 3.7, t = 37.5, n = 24;
    const ring = [[r - 0.15, 8.1], [r, 8.1], [r, 11.45], [r - 0.15, 11.45], [r - 0.15, 8.1]].map(p => new THREE.Vector2(...p));
    push(new THREE.LatheGeometry(ring, n).translate(s, 0, t), C.frame);
    push(new THREE.CircleGeometry(r - 0.1, n).rotateX(-Math.PI / 2).translate(s, 8.25, t), C.dark);
    tube(s, t, 0.65, 8.2, 10.35, C.frame);
    for (let k = 0; k < 4; k++)
      push(new THREE.BoxGeometry(2.8, 0.1, 0.65).rotateX(0.3).translate(2, 10, 0).rotateY(0.35 + k * Math.PI / 2).translate(s, 0, t), C.frame);
  }

  // 7. Switchgear portals over the two beams: white tube frames, a V of dark insulators per phase, two drooping at each end.
  const rod = (s, y, t, len, tilt) => push(new THREE.CylinderGeometry(0.1, 0.1, len, 6).translate(0, len / 2, 0).rotateZ(tilt).translate(s, y, t), C.awning);
  for (const [t0, t1] of [[7.1, 10.4], [25.6, 28.9]]) {
    const mid = (t0 + t1) / 2;
    for (const s of [46.9, 54.5]) for (const t of [t0, t1]) box(s - 0.13, s + 0.13, FLOOR, 14.25, t - 0.13, t + 0.13, C.tube);
    for (const t of [t0, t1]) box(46.77, 54.63, 14.25, 14.5, t - 0.13, t + 0.13, C.tube);
    for (const s of [46.9, 48.3, 50.8, 53.3, 54.5]) box(s - 0.1, s + 0.1, 14.28, 14.47, t0 + 0.13, t1 - 0.13, C.tube);
    for (const s of [48.3, 50.8, 53.3]) for (const d of [-1, 1]) rod(s + d * 0.1, 14.4, mid, 1.6, -d * 0.45);
    for (const t of [t0, t1]) { rod(46.8, 14.2, t, 1.5, 2.2); rod(54.6, 14.2, t, 1.5, -2.2); }
  }

  // 8. Slatted awning on the south band.
  box(21, 37.4, 8.95, 9.1, D + 1.75, D + 1.9, C.awning);
  for (let s = 21.1; s < 37.4; s += 0.54) box(s - 0.12, s + 0.12, 9.1, 9.2, D + 0.33, D + 1.9, C.awning);

  // Fit the plan rectangle to the footprint corners.
  const geo = mergeGeometries(parts, false), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / W, b = p.getZ(i) / D, at = k => (1 - b) * ((1 - a) * NW[k] + a * NE[k]) + b * ((1 - a) * SW[k] + a * SE[k]);
    p.setXYZ(i, at(0), p.getY(i) + building.base, at(1));
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

// The low building between the plant and Paseo de San Carlos: brick panels between concrete posts under a concrete band.
export function plantAnnex({ THREE, building, palette, paint, mergeGeometries, material }) {
  const R = building.rings[0], TOP = building.h, parts = [], C = { brick: '#9a5a4d', frame: '#c6c1b6', door: '#6d7478' };
  const push = (g, color) => { const f = g.toNonIndexed(); f.deleteAttribute('uv'); parts.push(paint(f, color)); };
  const roof = new THREE.ExtrudeGeometry(new THREE.Shape(R.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, TOP - 0.45, 0);
  roof.deleteAttribute('uv'); parts.push(paint(roof, palette.roof));
  R.forEach((a, i) => {
    const b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = -Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.max(2, Math.round(L / 5.2));
    const box = (s0, s1, y0, y1, d, color) => push(new THREE.BoxGeometry(s1 - s0, y1 - y0, d).translate((s0 + s1) / 2, (y0 + y1) / 2, 0).rotateY(turn).translate(a[0], 0, a[1]), color);
    box(0, L, -2.8, TOP - 0.55, 0.3, C.brick); box(-0.2, L + 0.2, TOP - 0.55, TOP, 0.44, C.frame);
    for (let k = 0; k <= n; k++) { const s = L * k / n; box(s - 0.2, s + 0.2, -2.8, TOP - 0.55, 0.42, C.frame); }
    if (L < 12) box(L / 4 - 0.55, L / 4 + 0.55, 0, 2.2, 0.36, C.door);
  });
  const geo = mergeGeometries(parts); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material); mesh.position.y = building.base;
  return mesh;
}
