// landmarks/corporation_yard_trades.js: Corporation Yard Trades Building (CYB, OSM w25790942, "Corporation Yard B" in
// the map data), a flat-roofed concrete-block workshop on S 10th Street, two storeys high, with a parking lot on the south.
// Levels are measured from USGS LiDAR (2020): roof 7.0 on the north rising to 7.5 on the south, parapet 7.75, north-east
// box 5.0, gabled shed 6.35 to 7.45, enclosure roof 3.35 to 3.05, upper stair landings 3.2, upper canopies
// 5.9, east canopy 3.2, and the rooftop machines at 8.0 to 9.4.
// Photos seen (Mapillary): 31 Mar 2018 (3vivekb) and Jan 2023 (networklanman, 360) from S 10th St at the lot entrance: the
// tan block walls, narrow dark upper windows, both black steel stairs' style, blue canopies, pale tall door, vent by the
// south-east corner, east canopy on posts with a barred window under it, machines on the roof. From S 10th St further north:
// the east wall has no windows. From the 9th Street walk (360): the west wall with two pale bands and a blue door, and the
// red-brown slatted front of the enclosure under a pale roof edge.
// Overhead (data-images/main-campus/CYB): positions of the windows, stairs, landing, ramp, dock and the boxes on the north.
// Inferred: heights of the dock, ramp and middle landing, the dark end of the enclosure, sizes of the machines, and the
// depth of each canopy. The north walls face the closed yard, no photo shows them, and they are plain.

import { walkKit } from './walk_kit.js';

export default function corporationYardTrades({ THREE, heightAt, paint, mergeGeometries, material }) {
  // Campus frame (u east-north-east, v south-south-east) and world height.
  const UW = 229.55, UE = 306.85, VN = -219.5, VM = -206, VS = -191.95, UL = 268.05, FOOT = -0.5, TOP = 7.75;
  const a = Math.atan2(0.5128, 0.8585), c = Math.cos(a), s = Math.sin(a);
  const world = (u, v) => [c * u + s * v, -s * u + c * v], ground = (u, v) => heightAt(...world(u, v));
  const C = {
    wall: '#cbbda6', joint: '#b9ab95', pale: '#d8ccb7', ghost: '#d1c4ae', cap: '#dcd9d2', roof: '#a59b94', lean: '#d9d6d0', slat: '#6f4338', slatLine: '#54322a',
    glass: '#33404c', bar: '#8f8a82', blue: '#2b6cb0', blueDoor: '#37506f', door: '#e6e1d7', steel: '#45434a', concrete: '#dedbd3', unit: '#b9b9b5', white: '#e8e6e1',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const box = (u0, u1, yA, yB, v0, v1, col, glow) =>
    push(new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  const shapeOf = pts => new THREE.Shape(pts.map(([p, q]) => new THREE.Vector2(p, q)));
  const prism = (pts, yA, yB, col, hole) => {
    const flip = r => r.map(([u, v]) => [u, -v]), shape = shapeOf(flip(pts));
    if (hole) shape.holes.push(new THREE.Path(flip(hole).map(([p, q]) => new THREE.Vector2(p, q))));
    push(new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, yA, 0), col);
  };
  // Profile [[v, y]] pulled along u from u0 to u1, and profile [[u, y]] pulled along v.
  const alongU = (pts, u0, u1, col) => push(new THREE.ExtrudeGeometry(shapeOf(pts), { depth: u1 - u0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(u1, 0, 0), col);
  const alongV = (pts, v0, v1, col) => push(new THREE.ExtrudeGeometry(shapeOf(pts), { depth: v1 - v0, bevelEnabled: false }).translate(0, 0, v0), col);
  // Square bar between two points [u, y, v].
  const bar = (p, q, t, col) => {
    const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), d = B.clone().sub(A), g = new THREE.BoxGeometry(t, t, d.length());
    push(g.applyMatrix4(new THREE.Matrix4().lookAt(B, A, new THREE.Vector3(0, 1, 0))).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), col);
  };
  // Railing: posts and three rails, 1 m high.
  const railing = (p, q, col, t = 0.05) => {
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 1.3));
    for (let k = 0; k <= n; k++) {
      const m = p.map((x, i) => x + (q[i] - x) * k / n);
      box(m[0] - t / 2, m[0] + t / 2, m[1], m[1] + 1.02, m[2] - t / 2, m[2] + t / 2, col);
    }
    for (const h of [0.35, 0.68, 1]) bar([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], t * 0.8, col);
  };
  // Box on a wall: s0..s1 along it, o0..o1 outward from it.
  const south = (s0, s1, yA, yB, o0, o1, col, glow) => box(s0, s1, yA, yB, VS + o0, VS + o1, col, glow);
  const east = (s0, s1, yA, yB, o0, o1, col, glow) => box(UE + o0, UE + o1, yA, yB, s0, s1, col, glow);
  const west = (s0, s1, yA, yB, o0, o1, col, glow) => box(UW - o1, UW - o0, yA, yB, s0, s1, col, glow);

  // 1. Block walls, parapet with a pale metal cap, and the roof, which falls to the north.
  const plan = d => [[UW + d, VM + d], [UL + d, VM + d], [UL + d, VN + d], [UE - d, VN + d], [UE - d, VS - d], [UW + d, VS - d]];
  prism(plan(0), FOOT, 6.8, C.wall);
  prism(plan(0), 6.8, TOP - 0.12, C.wall, plan(0.3));
  prism(plan(-0.04), TOP - 0.12, TOP, C.cap, plan(0.34));
  const deck = new THREE.ShapeGeometry(shapeOf(plan(0.3).map(([u, v]) => [u, -v]))).rotateX(-Math.PI / 2), P = deck.attributes.position;
  const deckAt = v => 7 + 0.52 * (v - VN) / (VS - VN);
  for (let i = 0; i < P.count; i++) P.setY(i, deckAt(P.getZ(i)));
  push(deck, C.roof);
  for (const [u0, u1, v0, v1, y] of [[254, 256.2, -201, -198.2, 9.35], [265.05, 266, -196.2, -195.3, 9.3], [270.95, 273.35, -204, -202.7, 8.45],
    [271.1, 271.6, -206.2, -205.6, 8.8], [277.3, 278.4, -194.35, -193.5, 9.35], [276.9, 277.5, -192.8, -192.28, 8.65], [277.2, 277.9, -199.3, -198.2, 8.25],
    [271.9, 272.6, -210.3, -207.8, 8.7], [294.9, 296.4, -210.2, -208.9, 7.95]]) box(u0, u1, 6.9, y, v0, v1, C.unit);

  // 2. Lower parts on the north: north-east box, gabled shed, loading dock. The box at u 257 to 263 is a map building of its own.
  const N1 = UE - 0.02, NV = -227.75;
  box(301, N1, FOOT, 4.9, NV, VN, C.wall);
  box(300.96, N1 + 0.04, 4.9, 5, NV - 0.04, VN, C.cap);
  box(301.2, N1 - 0.2, 5, 5.02, NV + 0.2, VN, C.roof);
  alongV([[249.3, FOOT], [253.9, FOOT], [253.9, 6.35], [251.6, 7.45], [249.3, 6.35]], -209.4, VM, C.white);
  box(286, 301, FOOT, 1.35, -222.6, VN, C.concrete);

  // 3. Joints of the block walls: a line every four courses and an upright joint about every 6.4 m.
  const joints = (wall, s0, s1, skip = () => false) => {
    for (let y = 0.9; y < 7.4; y += 0.8) if (!skip(y)) wall(s0 + 0.02, s1 - 0.02, y - 0.015, y + 0.015, -0.02, 0.015, C.joint);
    const n = Math.round((s1 - s0) / 6.4);
    for (let k = 1; k < n; k++) { const m = s0 + (s1 - s0) * k / n; wall(m - 0.015, m + 0.015, FOOT, TOP - 0.13, -0.02, 0.018, C.joint); }
  };
  joints(south, UW, UE);
  joints(east, VN, VS);
  joints(west, VM, VS, y => y > 4.8 && y < 5.9);

  // 4. West wall: two pale bands and the blue door.
  west(VM + 0.02, VS - 0.02, 4.9, 5.8, -0.02, 0.03, C.pale);
  west(VM + 0.02, VS - 0.02, 2.9, 3.1, -0.02, 0.03, C.pale);
  west(-196.7, -195.7, 0, 2.3, -0.02, 0.05, C.blueDoor);

  // 5. South wall: narrow upper windows, doors, vent, and the pale strips of the closed windows at the east end.
  for (const m of [246.9, 253.2, 255.7, 258.8, 266.8, 275.3, 279.7, 287.5, 289.2, 290.8]) {
    south(m - 0.3, m + 0.3, 3.95, 5.25, -0.02, 0.03, C.bar);
    south(m - 0.23, m + 0.23, 4.02, 5.18, -0.02, 0.05, C.glass, 0.5);
  }
  for (const [p, q] of [[297.4, 297.9], [299.1, 299.8], [301.3, 301.8], [303.1, 303.9]]) south(p, q, 3.9, 6.7, -0.02, 0.025, C.ghost);
  south(304.2, 305.4, 3.5, 4.2, -0.02, 0.06, C.steel);
  south(281.9, 284.7, 0.3, 3.3, -0.02, 0.05, C.bar);
  south(282, 284.6, 0.3, 3.2, -0.02, 0.07, C.door);
  south(280.6, 281.4, 0.3, 2.7, -0.02, 0.05, C.door);

  // 6. Canopies: curved blue tops with a straight front edge, on thin posts.
  const hood = (o, y) => [[0, y], [o * 0.45, y - 0.08], [o * 0.8, y - 0.24], [o, y - 0.42], [o, y - 0.66], [0, y - 0.66]];
  const hoodSouth = (u0, u1, y, foot, o = 1.6) => {
    alongU(hood(o, y).map(([p, q]) => [VS + p, q]), u0, u1, C.blue);
    for (const u of [u0 + 0.06, u1 - 0.06]) box(u - 0.03, u + 0.03, foot, y - 0.6, VS + o - 0.12, VS + o - 0.06, C.steel);
  };
  hoodSouth(299, 301.6, 3.15, 0);
  south(299.4, 301.2, 0, 2.45, -0.02, 0.05, C.blueDoor);
  alongV(hood(3.1, 3.3).map(([p, q]) => [UE + p, q]), -196, -193.2, C.blue);
  for (const v of [-195.9, -193.3]) box(UE + 2.95, UE + 3.03, -0.2, 2.7, v - 0.04, v + 0.04, C.blue);
  east(-194.2, -193.4, 1.3, 2.5, -0.02, 0.05, C.glass, 0.3);
  for (let k = 0; k < 4; k++) east(-194.1 + k * 0.2, -194.06 + k * 0.2, 1.3, 2.5, 0.05, 0.08, C.steel);
  east(-195.9, -194.9, 0, 2.45, -0.02, 0.05, C.blueDoor);

  // 7. The two steel stairs, which rise to the east to a landing and an upper door.
  const FLOOR = 3.2, WIDE = 1.5, DEEP = 2.15; // stair width, landing depth
  const steps = walkKit();
  const stair = (uFoot, uTop, uEnd) => {
    const y0 = ground(uFoot, VS + 0.8), o2 = VS + DEEP, n = 16, run = (uTop - uFoot) / n, rise = (FLOOR - y0) / n, o0 = VS + 0.12, o1 = VS + WIDE;
    for (let k = 0; k < n - 1; k++) box(uFoot + k * run, uFoot + (k + 1) * run + 0.02, y0 + (k + 1) * rise - 0.06, y0 + (k + 1) * rise, o0 + 0.05, o1 - 0.05, C.steel);
    for (const v of [o0, o1]) bar([uFoot, y0 + 0.02, v], [uTop, FLOOR - 0.12, v], 0.2, C.steel);
    railing([uFoot, y0, o1], [uTop, FLOOR, o1], C.steel);
    box(uTop, uEnd, FLOOR - 0.22, FLOOR, VS + 0.02, o2 + 0.05, C.steel);
    railing([uTop + 0.03, FLOOR, o1], [uTop + 0.03, FLOOR, o2], C.steel);
    railing([uTop + 0.03, FLOOR, o2], [uEnd - 0.03, FLOOR, o2], C.steel);
    railing([uEnd - 0.03, FLOOR, VS + 0.1], [uEnd - 0.03, FLOOR, o2], C.steel);
    for (const u of [uTop + 0.08, uEnd - 0.08]) box(u - 0.06, u + 0.06, FOOT, FLOOR - 0.2, o2 - 0.12, o2, C.steel);
    steps.ramp(uFoot, uTop, VS, o1, y0, FLOOR, 'u', { rise, deep: 0.3 });
    steps.box(uTop, uEnd, VS, o2 + 0.05, FLOOR - 0.22, FLOOR);
    steps.wall(uFoot, uTop, o1 - 0.04, o1 + 0.04, FOOT, FLOOR + 1);
    for (const u of [uTop + 0.03, uEnd - 0.03]) steps.wall(u - 0.04, u + 0.04, u > uTop + 1 ? VS : o1, o2, FLOOR - 0.2, FLOOR + 1);
    steps.wall(uTop, uEnd, o2 - 0.04, o2 + 0.04, FLOOR - 0.2, FLOOR + 1);
    for (const u of [uTop + 0.08, uEnd - 0.08]) steps.wall(u - 0.06, u + 0.06, o2 - 0.12, o2, FOOT, FLOOR);
    hoodSouth(uTop + 0.2, uEnd - 0.1, 5.95, FLOOR, DEEP);
    south(uTop + 0.9, uTop + 1.9, FLOOR, 5.25, -0.02, 0.05, C.blueDoor);
  };
  stair(243.6, 248.8, 251.9);
  stair(288.6, 293.7, 297);

  // 8. Enclosure: red-brown slats under a pale lean-to roof, dark framed panel on its east end.
  const E0 = 254.5, E1 = 274.8, VE = -189.25;
  alongU([[VS, FOOT], [VE, FOOT], [VE, 2.92], [VS, 3.2]], E0, E1, C.slat);
  alongU([[VS, 3.2], [VE + 0.12, 2.9], [VE + 0.12, 3.05], [VS, 3.35]], E0 - 0.08, E1 + 0.08, C.lean);
  for (let u = E0 + 0.3; u < E1 - 0.1; u += 0.3) box(u - 0.02, u + 0.02, FOOT, 2.88, VE - 0.02, VE + 0.02, C.slatLine);
  for (let v = VS + 0.3; v < VE - 0.1; v += 0.3) box(E0 - 0.02, E0 + 0.02, FOOT, 2.88, v - 0.02, v + 0.02, C.slatLine);
  box(E1 - 0.02, E1 + 0.04, 1.05, 2.8, VS + 0.3, VE - 0.3, C.glass, 0.3);
  for (const v of [VS + 0.3, (VS + VE) / 2, VE - 0.3]) box(E1, E1 + 0.07, 1.05, 2.8, v - 0.04, v + 0.04, C.bar);

  // 9. Middle door: raised landing, step, switchback ramp with railings, and the white walk in front of the pale doors.
  const L = { u0: E1, u1: 277.7, u2: 281.7, u3: 283.1, v0: VS + 2.6, v1: VS + 4.1, v2: VS + 7, y: 1, turn: 0.78 };
  const over = u => Math.max(...[0, 1, 2, 3, 4].map(k => ground(u, VS + k))) + 0.04, WE = 289.4; // the walk follows the ground, west to east
  const w0 = over(L.u1), w1 = over(WE), walkAt = u => w0 + (w1 - w0) * (u - L.u1) / (WE - L.u1), step = (L.y + w0) / 2;
  const walk = (u0, u1, v1) => alongV([[u0, FOOT], [u1, FOOT], [u1, walkAt(u1)], [u0, walkAt(u0)]], VS, v1, C.concrete);
  const yEnd = Math.max(ground(L.u2, L.v2), ground(L.u3, L.v2)) + 0.02;
  box(L.u0, L.u1, FOOT, L.y, VS, L.v1, C.concrete);
  box(L.u1, L.u1 + 0.35, FOOT, step, VS, L.v0, C.concrete);
  walk(L.u1 + 0.35, L.u3, L.v0);
  walk(L.u3, WE, L.v1);
  alongU([[L.v0, FOOT], [L.v1, FOOT], [L.v1, L.turn], [L.v0, L.turn]], L.u2, L.u3, C.concrete);
  alongV([[L.u1, FOOT], [L.u2, FOOT], [L.u2, L.turn], [L.u1, L.y]], L.v0, L.v1, C.concrete);
  alongU([[L.v1, FOOT], [L.v2, FOOT], [L.v2, yEnd], [L.v1, L.turn]], L.u2, L.u3, C.concrete);
  const T = 0.08, rails = [
    [[L.u0 + 0.05, L.y, L.v1 - T], [L.u1, L.y, L.v1 - T]], [[L.u1, L.y, L.v1 - T], [L.u2 + T, L.turn, L.v1 - T]], [[L.u2 + T, L.turn, L.v1 - T], [L.u2 + T, yEnd, L.v2]],
    [[L.u1, L.y, L.v0 + T], [L.u2, L.turn, L.v0 + T]], [[L.u2, L.turn, L.v0 + T], [L.u3 - T, L.turn, L.v0 + T]],
    [[L.u3 - T, L.turn, L.v0 + T], [L.u3 - T, L.turn, L.v1]], [[L.u3 - T, L.turn, L.v1], [L.u3 - T, yEnd, L.v2]], [[L.u0 + 0.05, L.y, VE + 0.08], [L.u0 + 0.05, L.y, L.v1 - T]]];
  for (const [p, q] of rails) railing(p, q, C.bar);
  hoodSouth(274.9, 277.1, 3.3, L.y);
  south(275.4, 276.6, L.y, 2.6, -0.02, 0.05, C.blueDoor);

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.y = a;
  // The walls, the enclosure, the dock and the lower boxes block. So do the railings and the posts outside.
  const thin = ([p, , r], [q, , t]) => [[Math.min(p, q) - 0.04, Math.min(r, t) - 0.04], [Math.max(p, q) + 0.04, Math.min(r, t) - 0.04],
    [Math.max(p, q) + 0.04, Math.max(r, t) + 0.04], [Math.min(p, q) - 0.04, Math.max(r, t) + 0.04]];
  mesh.userData.collide = [
    [[UW, VM], [249.3, VM], [249.3, -209.4], [253.9, -209.4], [253.9, VM], [UL, VM], [UL, VN], [286, VN],
      [286, -222.6], [301, -222.6], [301, -227.75], [UE, -227.75], [UE, VS], [E1, VS], [E1, VE], [E0, VE], [E0, VS],
      [UW, VS]],
    ...rails.map(([p, q]) => thin(p, q)),
    ...[[299.06, VS + 1.51], [301.54, VS + 1.51], [UE + 2.99, -195.9], [UE + 2.99, -193.3]].map(([u, v]) => thin([u, 0, v], [u, 0, v])),
  ].map(r => r.map(([u, v]) => world(u, v)));
  mesh.userData.floorAt = (x, z) => {
    const u = c * x - s * z, v = s * x + c * z;
    if (v < VS || v > L.v2 || u < L.u0 || u > WE) return -Infinity;
    if (u <= L.u1) return v <= L.v1 ? L.y : -Infinity;
    if (v <= L.v0) return u < L.u1 + 0.35 ? step : walkAt(u);
    if (v <= L.v1) return u <= L.u2 ? L.y + (L.turn - L.y) * (u - L.u1) / (L.u2 - L.u1) : u <= L.u3 ? L.turn : walkAt(u);
    return u >= L.u2 && u <= L.u3 ? L.turn + (yEnd - L.turn) * (v - L.v1) / (L.v2 - L.v1) : -Infinity;
  };
  steps.install(mesh); // the two steel stairs
  return mesh;
}
