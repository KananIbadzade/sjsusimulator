// landmarks/childhood_development_center.js: Associated Students Child Development Center (CDC, OSM w363686847, unnamed
// in the map data), a one-storey building on the east side of S 8th Street, south of E San Salvador Street.
// Measured (USGS LiDAR 2020, world y, pad 2.00): main deck 5.9, west parapet 6.4, two raised roofs rising eastward from
// 6.3 to 6.6 with their edge near u 146, a separate lower eave at 4.8 along the east side with open ground under it, blue
// block roof 6.7, lower block south of it 6.0, entrance canopy 6.9 falling to 6.7, flat eave over the entrance 5.45.
// Photos seen: Mapillary, S 8th Street, 12 Jan 2020 (jleistman20, five frames near 37.33305, -121.87822) and 18 Mar 2018
// (3vivekb): yellow board-and-batten west wall with three wide white windows and small dark ones; brown canopy on a white
// frame; cream panel fence with a blue sign; blue ribbed block with a thin projecting roof, a high window band on its
// north face and a tall white window on the west; pale green lap siding, blank to the street, at its south end.
// The center's own web page (a front photo with a watercolor filter): arched gate, flat white eave with glazing behind the
// canopy, two canopy posts, the sign panel south of the gate. Overhead (data-images/main-campus/CDC): the roofs, four
// canopy slats, the court's outline, the brown east eave and the small windows on the south side.
// Inferred: window positions (from perspective), the panes and door of the entrance, windows between the entrance and the
// blue block, the wall line under the east eave, fence height. The north and east walls were not seen and are plain.
// The sign carries no text. The gate is shut.

export default function childhoodDevelopmentCenter({ THREE, palette, paint, mergeGeometries, material }) {
  // Everything is in the campus frame (u east-north-east, v south-south-east) and in world height.
  const FOOT = 1.5, DECK = 5.92, PARAPET = 6.4; // FOOT is below the lowest ground on the outline (1.89)
  const C = {
    yellow: '#dfcb96', batten: '#cdb881', blue: '#7f99a6', rib: '#6d8794', green: '#c4c8b0', lap: '#adb29a', trim: palette.trim,
    deck: '#a8a099', metal: '#c9c9cc', brown: '#64483b', purlin: '#533a2f', eave: '#87655a', white: '#ebe9e2', fence: '#e6dfcf',
    glass: palette.glass, sign: '#3f66a8', paving: palette.paving, dark: '#4a5058',
  };
  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const box = (u0, u1, yA, yB, v0, v1, col, glow) =>
    push(new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  // A box whose top and bottom fall along u: yA..yB at u0, moved by `rise` at u1.
  const slope = (u0, u1, yA, yB, rise, v0, v1, col, flatBottom) => {
    const g = new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) > (u0 + u1) / 2 && !(flatBottom && p.getY(i) < (yA + yB) / 2)) p.setY(i, p.getY(i) + rise);
    g.computeVertexNormals();
    push(g, col);
  };
  // Box on a wall that faces west, north or south: s0..s1 along it, o0..o1 outward from its line.
  const west = u => (s0, s1, yA, yB, o0, o1, col, glow) => box(u - o1, u - o0, yA, yB, s0, s1, col, glow);
  const east = u => (s0, s1, yA, yB, o0, o1, col, glow) => box(u + o0, u + o1, yA, yB, s0, s1, col, glow);
  const north = v => (s0, s1, yA, yB, o0, o1, col, glow) => box(s0, s1, yA, yB, v - o1, v - o0, col, glow);
  const south = v => (s0, s1, yA, yB, o0, o1, col, glow) => box(s0, s1, yA, yB, v + o0, v + o1, col, glow);
  const upright = (wall, s0, s1, yB, step, col) => { // battens and ribs, 3 cm proud
    const n = Math.round((s1 - s0) / step);
    for (let k = 0; k <= n; k++) { const s = s0 + 0.04 + (s1 - s0 - 0.08) * k / n; wall(s - 0.03, s + 0.03, FOOT, yB, 0, 0.03, col); }
  };
  const laps = (wall, s0, s1, yB) => { for (let y = 2.2; y < yB - 0.1; y += 0.28) wall(s0, s1, y - 0.02, y + 0.02, 0, 0.025, C.lap); };
  // Glass with a frame, proud of the battens. rows: heights of the bars as a share of the window.
  const pane = (wall, s0, s1, yA, yB, cols, rows = [], bar = C.white, t = 0.08) => {
    wall(s0, s1, yA, yB, 0, 0.06, C.glass, 0.6);
    wall(s0, s1, yA, yA + t, 0.06, 0.1, bar); wall(s0, s1, yB - t, yB, 0.06, 0.1, bar);
    for (let k = 0; k <= cols; k++) { const s = s0 + t / 2 + (s1 - s0 - t) * k / cols; wall(s - t / 2, s + t / 2, yA + t, yB - t, 0.06, 0.1, bar); }
    for (const r of rows) { const y = yA + (yB - yA) * r; wall(s0 + t, s1 - t, y - t / 2, y + t / 2, 0.06, 0.09, bar); }
  };

  // 1. Main flat-roofed body: walls, deck and parapet.
  const DK = DECK - 0.02;
  box(127.7, 134.6, FOOT, DK, 330.8, 356.5, C.yellow);
  box(129, 134.6, FOOT, DK, 356.5, 387.8, C.yellow);
  box(134.6, 143.6, FOOT, DK, 356.1, 362.2, C.yellow);
  box(126.7, 134.6, FOOT, DK, 387.8, 390.3, C.green);
  for (const [u0, u1, v0, v1] of [[127.8, 134.6, 330.9, 356.4], [129.1, 134.6, 356.4, 387.8], [134.6, 143.55, 356.1, 362.2], [126.8, 134.6, 387.8, 390.2]])
    box(u0, u1, DK, DECK, v0, v1, C.deck);
  const parapet = (wall, s0, s1, col) => { wall(s0, s1, DK, PARAPET - 0.08, -0.25, 0, col); wall(s0, s1, PARAPET - 0.08, PARAPET, -0.28, 0.05, C.trim); };
  const W = west(127.7), E = west(129), S = south(390.3);
  parapet(W, 330.8, 356.5, C.yellow); parapet(E, 356.75, 370.3, C.yellow);
  parapet(north(330.8), 127.95, 134.6, C.yellow); parapet(south(356.5), 127.95, 129.25, C.yellow);
  parapet(S, 126.7, 134.6, C.green); parapet(west(126.7), 387.8, 390.05, C.green);
  upright(W, 330.8, 356.5, PARAPET - 0.08, 0.6, C.batten);
  upright(E, 362.1, 370.3, PARAPET - 0.08, 0.6, C.batten);
  upright(north(330.8), 127.7, 134.6, PARAPET - 0.08, 0.6, C.batten);
  laps(S, 126.7, 134.6, PARAPET); laps(west(126.7), 387.8, 390.3, PARAPET);
  for (const [a, b] of [[331.5, 334], [341.1, 343.6], [344.7, 347.2]]) pane(W, a, b, 2.65, 4.85, 3, [0.68]);
  for (const s of [338.1, 349.2, 352.5]) pane(W, s, s + 0.8, 3.9, 4.85, 1, [], C.dark, 0.06);
  pane(S, 129, 129.8, 3.4, 4.3, 1);

  // 2. The two raised roofs: a wall block with a sloping top, and a thin roof that reaches past the east wall.
  const TOP = 6.33, R = 0.0271, U0 = 134.6, U1 = 144.6;
  for (const [v0, v1] of [[328.6, 356.1], [362.2, 391.4]]) {
    slope(U0, U1, FOOT, TOP - 0.14, R * (U1 - U0), v0, v1, C.yellow, true);
    slope(U0 - 0.15, 146, TOP - 0.16, TOP - 0.02, R * 11.55, v0 - 0.15, v1 + 0.15, C.trim);
    slope(U0, 145.85, TOP - 0.1, TOP, R * 11.25, v0, v1, C.metal);
    slope(U1 - 0.1, 147.7, 4.72, 4.86, -0.1, v0, v1, C.eave);
    box(147.68, 147.76, 4.6, 4.78, v0 - 0.02, v1 + 0.02, C.purlin);
    upright(south(v1), U0, U1, TOP - 0.16, 0.6, C.batten);
    upright(north(v0), U0, U1, TOP - 0.16, 0.6, C.batten);
    upright(east(U1), v0, v1, 4.6, 0.6, C.batten);
    pane(south(v1), 143.75, 144.45, 3.1, 4.4, 1);
  }
  box(143.5, 145.7, 5.42, 5.56, 356.8, 361.5, C.trim); // small flat roof between the two

  // 3. Entrance: glazing and door set back under a flat white eave.
  box(127, 129.05, 5.2, 5.45, 356.52, 363, C.white);
  pane(E, 356.8, 360, 2.75, 5, 3, [0.55]);
  pane(E, 360.4, 361.5, 2.13, 5, 1, [0.78]);
  for (const s of [363.6, 366.6]) pane(E, s, s + 0.8, 2.5, 4.7, 1, [0.65], C.dark);
  pane(E, 368.9, 369.6, 4.2, 4.8, 1, [], C.dark, 0.06);

  // 4. Blue block with its thin roof and high windows, and the lower pale block south of it.
  const B = west(120.9), N = north(370.3);
  box(120.9, 129, FOOT, 6.52, 370.3, 381.5, C.blue);
  box(120.35, 129.2, 6.5, 6.66, 369.5, 381.7, C.trim);
  box(120.5, 129.05, 6.6, 6.7, 369.65, 381.55, C.deck);
  upright(B, 370.3, 381.5, 6.5, 0.4, C.rib);
  upright(N, 120.9, 129, 6.5, 0.4, C.rib);
  for (const s of [121.3, 123.8, 126.3]) pane(N, s, s + 2.1, 5.25, 6.3, 2);
  box(120.9, 129, 4.5, 4.68, 369.6, 370.3, C.rib); // ledge under the high windows
  pane(B, 377.3, 379, 2.8, 5.2, 2, [0.33, 0.67]);
  box(120.9, 129, FOOT, 5.94, 381.5, 385.7, C.green);
  box(120.84, 129, 5.94, 6, 381.5, 385.76, C.deck);
  laps(B, 381.55, 385.7, 5.94); laps(south(385.7), 120.9, 129, 5.94);
  pane(south(385.7), 125.2, 126, 3.4, 4.3, 1);

  // 5. Canopy over the entrance court: four brown slats on brown purlins and a white frame with two posts.
  for (let k = 0; k < 4; k++) slope(120.1, 128.6, 6.76, 6.88, -0.21, 357 + k * 1.42, 358.1 + k * 1.42, C.brown);
  for (let k = 0; k < 7; k++) { const u = 120.8 + k * 1.2, y = 6.76 - 0.0247 * (u - 120.1); box(u - 0.06, u + 0.06, y - 0.2, y - 0.004, 356.9, 362.45, C.purlin); }
  for (const v of [357.5, 361.9]) { box(121.72, 129, 6.12, 6.37, v - 0.09, v + 0.09, C.white); box(121.5, 121.72, FOOT, 6.37, v - 0.11, v + 0.11, C.white); }
  box(121.52, 121.7, 6.12, 6.54, 357.61, 361.79, C.white);

  box(121.15, 129, FOOT, 2.12, 354.05, 370.3, C.paving); // pale court floor

  // 6. Fence round the court: cream panels between posts, an arched gate under the canopy, the blue sign south of it.
  const F = west(121.1), FN = north(354), G0 = 358.5, G1 = 360.9, fence = 3.7;
  const run = (wall, s0, s1) => {
    const n = Math.round((s1 - s0) / 1.8);
    wall(s0, s1, FOOT, fence - 0.08, -0.05, 0, C.fence); wall(s0, s1, fence - 0.08, fence, -0.08, 0.03, C.white);
    for (let k = 0; k <= n; k++) { const s = s0 + 0.05 + (s1 - s0 - 0.1) * k / n; wall(s - 0.05, s + 0.05, FOOT, fence + 0.05, -0.1, 0.05, C.white); }
  };
  run(F, 354, G0); run(F, G1, 370.2); run(FN, 121.2, 127.65);
  F(G0, G1, 2.05, fence - 0.1, -0.05, 0, C.fence);
  const arch = (y, t, o0, o1, col) => { // the gate's arched top, t metres deep
    const at = k => new THREE.Vector2(-(G0 + (G1 - G0) * k / 10), y + 0.4 * Math.sin(Math.PI * k / 10));
    const up = Array.from({ length: 11 }, (_, k) => at(k)), low = [new THREE.Vector2(-G1, y - t), new THREE.Vector2(-G0, y - t)];
    if (col === C.white) low.splice(0, 2, ...up.map(p => new THREE.Vector2(p.x, p.y - t)).reverse());
    push(new THREE.ExtrudeGeometry(new THREE.Shape([...up, ...low]), { depth: o1 - o0, bevelEnabled: false }).rotateY(Math.PI / 2).translate(121.1 - o1, 0, 0), col);
  };
  arch(fence - 0.1, 0.02, -0.05, 0, C.fence); arch(fence, 0.1, -0.08, 0.03, C.white);
  F((G0 + G1) / 2 - 0.04, (G0 + G1) / 2 + 0.04, 2.05, fence + 0.3, 0, 0.03, C.white);
  F(362.6, 366, 2.85, 3.5, 0.06, 0.1, C.sign);

  const geo = mergeGeometries(parts), a = 0.8585, b = 0.5128, k = 1 / (a * a + b * b);
  const xz = ([u, v]) => [k * (a * u + b * v), k * (a * v - b * u)];
  geo.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(b, a)));
  const mesh = new THREE.Mesh(geo, material);
  // The walls (the ground under the east eave stays open), then the fence.
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(xz);
  mesh.userData.collide = [
    [[127.7, 330.8], [134.6, 330.8], [134.6, 328.6], [144.6, 328.6], [144.6, 356.1], [143.6, 356.1], [143.6, 362.2], [144.6, 362.2],
      [144.6, 391.4], [134.6, 391.4], [134.6, 390.3], [126.7, 390.3], [126.7, 387.8], [129, 387.8], [129, 385.7], [120.9, 385.7],
      [120.9, 370.3], [129, 370.3], [129, 356.5], [127.7, 356.5]].map(xz),
    rect(121.05, 121.2, 354, 370.3), rect(121.05, 127.7, 353.95, 354.1)];
  return mesh;
}
