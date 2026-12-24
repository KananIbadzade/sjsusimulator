// landmarks/washburn_hall.js: Washburn Hall (WSH, OSM r10631685, "Lucy M Washburn Hall"), a three-story brick dormitory at
// S 7th and E San Salvador Street: two long slabs that overlap at a joint, a low wing to the south and a low block to the north.
// Measured from USGS LiDAR (2020): slab roof 10.1 with an overhang of about 0.8 m, wing and north block roofs 4.84, roof box
// 11.2, wall lines, the open porches at both slab ends (ground points under the roof), the round shelter roof 4.7, the brick
// box in the patio 2.1.
// Photos seen: Mapillary, loop at the north end of S 8th Street, looking south-west and west (24 Jan 2020, four pictures):
// the north side with three rows of windows, twelve columns on each slab, the name over a recessed brick panel, dark glass
// doors beside it, and the north block with plain brick walls and one dark door near the north end of its east wall. Two small
// pictures on the SJSU housing page (no date, before the recreation center): the same entrance from the north-east, and the
// north side of the west slab.
// Street level pictures of 2024 and 2026: the window bays in the two end walls, the blinds, the wooden fence of the patio.
// Overhead (data-images/main-campus/WSH): the south side (columns, two columns of low windows, three white doors), the tower at
// the joint, the canopy, the walled yard, the round shelter, the porch openings with a pier, the west steps, the patio fence.
// Inferred: window heights (from the photos, about 0.2 m), depth of the porches and of the entrance recess, the shelter posts,
// the height of the yard wall, the size of the wing's east windows, the cheek wall at the west steps. The west
// side of the north block and the west and north sides of the wing were not seen in a photo and are plain.

export default function washburnHall({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  // Slab frame: s along the slabs (to the south-east), t across them (to the north-east), origin at u 54, v 232 in the campus
  // frame. The mesh has x = s and z = -t. Heights are world heights for a pad at 1.20.
  const A = 0.75937, cu = 0.8585, su = 0.5128, X0 = cu * 54 + su * 232, Z0 = -su * 54 + cu * 232;
  const rot = Math.atan2(su, cu) - A, cr = Math.cos(rot), sr = Math.sin(rot);
  const world = ([s, t]) => [X0 + cr * s - sr * t, Z0 - sr * s - cr * t];
  const local = (x, z) => [cr * (x - X0) - sr * (z - Z0), -sr * (x - X0) - cr * (z - Z0)];
  const ground = (s, t) => heightAt(...world([s, t]));
  const FOOT = 0.2, PAD = 1.2, HEAD = 3.85, EAVE = 9.83, TOP = 10.08, LOW = 4.55, LTOP = 4.82; // FOOT is below the lowest ground (0.80)
  const C = {
    brick: '#a8533f', panel: '#8f493c', dark: '#6f3a31', trim: '#d8d2c6', roof: '#8d8784', glass: palette.glass, blind: '#8d9596', beige: '#cfc4b0', bar: '#cdd0cc', white: '#eceae4',
    canopy: '#a9adb6', metal: '#4b4e50', paving: palette.paving, step: palette.steps, fence: '#94795c', stone: '#8d8a86', black: '#33373a',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const box = (s0, s1, t0, t1, yA, yB, col, glow) =>
    push(new THREE.BoxGeometry(s1 - s0, yB - yA, t1 - t0).translate((s0 + s1) / 2, (yA + yB) / 2, -(t0 + t1) / 2), col, glow);
  const prism = (pts, yA, yB, col) =>
    push(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: yB - yA, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, yA, 0), col);
  // Upright panel between two points.
  const panel = ([a, b], [c, d], yA, yB, w, col) => {
    const L = Math.hypot(c - a, d - b);
    push(new THREE.BoxGeometry(L, yB - yA, w).rotateY(Math.atan2(d - b, c - a)).translate((a + c) / 2, (yA + yB) / 2, -(b + d) / 2), col);
  };
  const rect = (s0, s1, t0, t1) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];
  // Moves every side of a right-angled counter-clockwise outline outward by d.
  const grow = (pts, d) => pts.map(([s, t], i) => {
    const [a, b] = pts.at(i - 1), [c, e] = pts[(i + 1) % pts.length];
    return [s + d * Math.sign(t - b + e - t), t - d * Math.sign(s - a + c - s)];
  });
  // Box on a wall: a0..a1 along it, o0..o1 outward from its plane.
  const north = T => (a0, a1, yA, yB, o0, o1, col, glow) => box(a0, a1, T + o0, T + o1, yA, yB, col, glow);
  const south = T => (a0, a1, yA, yB, o0, o1, col, glow) => box(a0, a1, T - o1, T - o0, yA, yB, col, glow);
  const east = S => (a0, a1, yA, yB, o0, o1, col, glow) => box(S + o0, S + o1, a0, a1, yA, yB, col, glow);
  // Glass with a pale frame and cols panes.
  const windowOn = (wall, a0, a1, yA, yB, cols = 2, bar = C.bar, pane = C.glass) => {
    const w = 0.07;
    wall(a0, a1, yA, yB, -0.1, 0.02, pane, pane === C.glass ? 0.85 : 0.3);
    wall(a0, a1, yB - w, yB, 0.02, 0.06, bar);
    wall(a0 - 0.05, a1 + 0.05, yA - 0.06, yA + 0.02, -0.02, 0.1, bar); // sill
    for (let k = 0; k <= cols; k++) {
      const c = a0 + w / 2 + (a1 - a0 - w) * k / cols;
      wall(c - w / 2, c + w / 2, yA + 0.02, yB - w, 0.02, 0.055, bar);
    }
  };

  // 1. The two slabs and the tower at their joint. The ground floor has the two end porches and the entrance recess cut out.
  const E = { s0: 0.7, s1: 7, t: 7.2 }, PW = { s0: -48.5, s1: -46.2, t: -0.7 }, PE = { s0: 42.7, s1: 45, t: 3.4 };
  const upper = [[-49, -3.1], [-46.2, -3.1], [-46.2, -8], [-3.6, -8], [-3.6, -9.88], [0.8, -9.88], [0.8, -3.3], [42.1, -3.3], [42.1, 1.2], [45.6, 1.2],
    [45.6, 8.2], [0.2, 8.2], [0.2, 3.55], [-49, 3.55]];
  const lower = [[-49, -3.1], [PW.s0, -3.1], [PW.s0, PW.t], [PW.s1, PW.t], ...upper.slice(2, 9), [PE.s0, 1.2], [PE.s0, PE.t], [PE.s1, PE.t], [PE.s1, 1.2], [45.6, 1.2],
    [45.6, 8.2], [E.s1, 8.2], [E.s1, E.t], [E.s0, E.t], [E.s0, 8.2], ...upper.slice(11)];
  prism(lower, FOOT, HEAD, C.brick);
  prism(upper, HEAD, EAVE, C.brick);
  prism(grow(upper, 0.8), EAVE, TOP, C.trim);
  prism(grow(upper, 0.62), TOP, TOP + 0.03, C.roof);
  box(-3.9, -2.2, -7.8, -5.1, TOP, 11.22, C.stone);

  // 2. Low wing to the south with its neck, and the low block to the north. Its roof also covers the corner beside the entrance.
  const wing = [[-7.6, -22.85], [8.3, -22.85], [8.3, -3.2], [-3.2, -3.2], [-3.2, -14.4], [-7.6, -14.4]];
  const block = [[-7.3, 3], [0.2, 3], [0.2, 7.6], [-2.1, 7.6], [-2.1, 10.5], [0.2, 10.5], [0.2, 18.55], [-7.3, 18.55]];
  for (const [walls, roof] of [[wing, wing], [block, rect(-7.3, 0.2, 3, 18.55)]]) {
    prism(walls, FOOT, LOW, C.brick);
    prism(grow(roof, 0.8), LOW, LTOP, C.trim);
    prism(grow(roof, 0.62), LTOP, LTOP + 0.03, C.roof);
  }

  // 3. Windows. Sills of the three floors, and the column centers along the slabs.
  const SILL = [2.42, 5.17, 7.92], H = 1.28, W = 0.92;
  const columns = (wall, list, floors = [0, 1, 2], w = W, lift = 0) => {
    for (const c of list) for (const f of floors) windowOn(wall, c - w, c + w, SILL[f] + lift, SILL[f] + H, 2, C.bar, C.blind);
  };
  const NW = north(3.55), NE = north(8.2), SW = south(-8), SE = south(-3.3);
  columns(NW, [-43.6, -40.15, -36.7, -33.25, -29.8, -26.35, -22.9, -19.45, -16, -12.55, -9.1]);
  columns(NW, [-5.65], [1, 2]);
  columns(NE, [40.7, 37.2, 33.7, 30.2, 26.7, 23.2, 19.7, 16.15, 12.6, 9.05]);
  columns(NE, [5.55, 2.1], [1, 2]);
  columns(SW, [-44.35, -40.5, -36.7, -32.9, -29.05, -16.5]);
  columns(SW, [-24.5, -21], [0, 1, 2], 0.77, 0.63);
  columns(SW, [-13.1, -9.8, -6.45], [1, 2]);
  columns(SE, [11.8, 14.95, 18.05, 32.5, 36.5, 40.6]);
  columns(SE, [24, 27.3], [0, 1, 2], 0.77, 0.63);
  columns(SE, [2.4, 5.55, 8.7], [1, 2]);
  columns(SE, [10.2], [0], 0.77);

  // The end walls: one bay of tall windows with beige panels between the floors.
  const west = S => (a0, a1, yA, yB, o0, o1, col, glow) => box(S - o1, S - o0, a0, a1, yA, yB, col, glow);
  for (const [wall, a, b] of [[east(45.6), 4, 7], [west(-49), 0.1, 2.9]]) {
    wall(a - 0.06, b + 0.06, 1.25, EAVE - 0.35, -0.1, 0.03, C.beige);
    for (const y of [2.15, 4.95, 7.7]) windowOn((s0, s1, y0, y1, o0, o1, col, glow) => wall(s0, s1, y0, y1, o0 + 0.04, o1 + 0.04, col, glow), a, b, y, y + 1.7, 2);
  }

  // 4. Three white doors on the south side, and the canopy between the slab and the wing.
  for (const [a, b] of [[-13.95, -12.1], [-11.3, -10.4], [-9.6, -7.75]]) {
    SW(a, b, PAD, 3.5, -0.05, 0.05, C.white);
    SW(a - 0.08, b + 0.08, 3.5, 3.6, -0.05, 0.09, C.trim);
  }
  box(-6.5, -3.2, -14.4, -8, 3.28, 3.5, C.canopy);

  // 5. North entrance: brick panel with the name above it, dark glass doors, and dark glass in the covered corner.
  const back = north(E.t);
  back(3.65, E.s1, FOOT, HEAD, 0, 0.45, C.panel);
  windowOn(back, E.s0 + 0.05, 3.6, 1.3, HEAD - 0.05, 4, C.metal);
  windowOn(north(7.6), -2.05, 0.15, 1.3, LOW - 0.1, 3, C.metal);
  box(E.s0, E.s1, E.t, 8.25, FOOT, 1.28, C.paving);
  box(-2.1, 0.2, 7.6, 10.5, FOOT, 1.28, C.paving);
  // Letters of 3 x 5 cells, one digit per row. Seen from the north, the text runs toward smaller s.
  const FONT = { L: '44447', U: '55557', C: '74447', Y: '55222', M: '57755', W: '55775', A: '75755', S: '74717', H: '55755', B: '65656', R: '65655', N: '65555' };
  [...'LUCY M WASHBURN HALL'].forEach((ch, i) => [...(FONT[ch] ?? '')].forEach((row, r) => {
    for (let k = 0; k < 3; k++) {
      if (!(row & (4 >> k))) continue;
      let n = 1;
      while (k + n < 3 && row & (4 >> (k + n))) n++;
      const a = 6.45 - i * 0.14 - k * 0.036, y = 4.13 - r * 0.036;
      NE(a - n * 0.036, a, y - 0.036, y, 0, 0.03, C.white);
      k += n;
    }
  }));
  east(0.2)(15.9, 16.8, PAD, 3.3, -0.05, 0.04, C.black);

  // 6. Glass bays along the patio side of the wing.
  for (let k = 0; k < 7; k++) windowOn(east(8.3), -21.9 + k * 2.4, -20 + k * 2.4, 1.45, 3.9, 2, C.metal);

  // 7. End porches: floors, and three steps with a cheek wall at the west end. floors is also what the player stands on.
  const floors = [[PW.s0, PW.s1, -3.1, PW.t, 1.32], [-49, PW.s1, -4.7, -3.1, 1.32], [-49, PW.s1, -5.05, -4.7, 1.17], [-49, PW.s1, -5.4, -5.05, 1.02],
    [PE.s0, PE.s1, 1.2, PE.t, 1.32], [E.s0, 3.65, E.t, 8.25, 1.28], [-2.1, 0.2, 7.6, 10.5, 1.28]];
  for (const [a, b, c, d, y] of floors.slice(0, 5)) box(a, b, c, d, FOOT, y, C.step);
  box(-49.25, -49, -5.4, -3.12, FOOT, 1.9, C.dark);
  for (const [p, near, far] of [[PW, -3.05, PW.t], [PE, 1.25, PE.t]]) { // the porches are dark inside
    box(p.s0, p.s1, far - 0.03, far, 1.32, HEAD, C.dark);
    box(p.s0, p.s0 + 0.03, near, far - 0.03, 1.32, HEAD, C.dark);
    box(p.s1 - 0.03, p.s1, near, far - 0.03, 1.32, HEAD, C.dark);
    box(p.s0 + 0.03, p.s1 - 0.03, near, far - 0.03, HEAD - 0.03, HEAD, C.dark);
  }

  // 8. Walled yard at the west end of the wing, and the round shelter roof beside it.
  const Y = { s: -12.6, t0: -22.8, t1: -18, top: 2.95, w: 0.25 };
  for (const [a, b, c, d] of [[Y.s, -7.6, Y.t0, Y.t0 + Y.w], [Y.s, -7.6, Y.t1 - Y.w, Y.t1], [Y.s, Y.s + Y.w, Y.t0 + Y.w, Y.t1 - Y.w]]) {
    box(a, b, c, d, FOOT, Y.top, C.brick);
    box(a - 0.03, b, c - 0.03, d + 0.03, Y.top, Y.top + 0.08, C.trim);
  }
  box(Y.s + Y.w, -7.6, Y.t0 + Y.w, Y.t1 - Y.w, FOOT, 1.42, C.metal); // dark floor
  const R = { s: -15, t: -20.1, r: 2.05, t0: -23 }, arc = [];
  for (let k = 0; k <= 12; k++) arc.push([R.s + R.r * Math.cos(Math.PI * k / 12), R.t + R.r * Math.sin(Math.PI * k / 12)]);
  prism([[R.s - R.r, R.t0], [R.s + R.r, R.t0], ...arc], 4.55, 4.72, C.canopy);
  const posts = [[-16.7, -22.7], [-13.3, -22.7], [-16.5, -19.3], [-13.5, -19.3]].map(([s, t]) => rect(s - 0.06, s + 0.06, t - 0.06, t + 0.06));
  for (const p of posts) prism(p, FOOT, 4.55, C.metal);

  // 9. Patio: curved slat fence toward the street, dark gate, low wall toward the lawn, brick box.
  const curve = [[8.1, -27.4], [10.7, -27], [14.4, -26], [17.9, -24.6], [20.2, -23], [23.3, -19.8]], low = [[10.6, -5.7], [18, -9.9], [17.5, -11]], solid = [];
  const run = (pts, h, w, col, cap) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], g0 = Math.min(ground(...a), ground(...b)), g1 = Math.max(ground(...a), ground(...b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = [-(b[1] - a[1]) / L * 0.12, (b[0] - a[0]) / L * 0.12], at = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      panel(a, b, g0 - 0.3, g1 + h, w, col);
      if (cap) for (let k = 0.15; k < L; k += 0.3) panel(at((k - 0.1) / L), at((k + 0.1) / L), g0 - 0.2, g1 + h + 0.04, w + 0.05, cap); // slats
      solid.push([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]);
    }
  };
  run(curve, 2.1, 0.05, C.stone, C.fence);
  run(low, 0.5, 0.25, C.stone);
  const gate = ground(8.1, -25);
  for (const y of [0.15, 1.9]) box(8.07, 8.13, -27.35, -22.85, gate + y, gate + y + 0.06, C.black);
  for (let t = -27.2; t < -22.9; t += 0.16) box(8.085, 8.115, t, t + 0.03, gate - 0.1, gate + 2, C.black);
  const grill = [[15, -17.25], [15.65, -16.6], [15, -15.95], [14.35, -16.6]];
  prism(grill, 0.9, 2.02, C.brick);
  prism(grill.map(([s, t]) => [15 + (s - 15) * 1.06, -16.6 + (t + 16.6) * 1.06]), 2.02, 2.1, C.metal);

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.y = rot;
  mesh.position.set(X0, building.base - PAD, Z0);
  // The walls block, but not the porches, the entrance recess and the covered corner, which the footprint includes.
  mesh.userData.collide = [lower, wing, block, rect(Y.s, -7.6, Y.t0, Y.t1), rect(-49.25, -49, -5.4, -3.1), rect(8, 8.2, -27.4, -22.85), rect(3.65, E.s1, E.t, 7.65), grill, ...posts, ...solid]
    .map(r => r.map(world));
  mesh.userData.floorAt = (x, z) => {
    const [s, t] = local(x, z);
    let y = -Infinity;
    for (const [a, b, c, d, h] of floors) if (s >= a && s <= b && t >= c && t <= d) y = Math.max(y, h + mesh.position.y);
    return y;
  };
  // Keeps the camera out of the floors above the porches and the recess, and above the covered corner.
  const over = [[PW.s0, PW.s1, -3.1, PW.t, HEAD, TOP], [PE.s0, PE.s1, 1.2, PE.t, HEAD, TOP], [E.s0, E.s1, E.t, 8.2, HEAD, TOP], [-2.1, 1, 7.6, 10.5, LOW, LTOP]];
  mesh.userData.roofed = (x, y, z) => {
    const [s, t] = local(x, z);
    return over.some(([a, b, c, d, lo, hi]) => s >= a && s <= b && t >= c && t <= d && y >= lo - 0.1 && y <= hi);
  };
  return mesh;
}
