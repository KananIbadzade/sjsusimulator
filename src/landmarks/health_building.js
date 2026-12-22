// landmarks/health_building.js: Health Building (HB, OSM w25774724, "Student Health Center" in the map data), a
// four-storey block near 9th Street and the Paseo de San Carlos.
// Levels are measured from USGS LiDAR (2020), not from the baked h (which is the rooftop enclosure): roof deck 15.85,
// parapet 16.85, enclosure 20.1 (rim 20.35), stair box 18.7, sunshade banks up to 7.5, 11.2 and 14.95 and 1.2 m out from
// the west wall, east window frames 5.85-7.6 with a 3.65 m floor pitch, yard walls 2.1.
// Photos seen (SJSU archive on Calisphere, undated and old): the west side with three slatted sunshade banks over window
// bands and eleven low windows in the base (ua_health_bldg_004); the east side from the south (_002, colour: grey-beige
// stucco, red base) and from the north (item d34ab53d): three framed window bands two panes high, eight base windows and
// a recessed entrance towards the north end. Mapillary 360 views, Nov 2022 (networklanman, image 1111202596244435 and the
// next few): the east side is unchanged, its bands and the south windows have raised red-brown surrounds, and the base,
// the dark entrance recess and the south door are as modelled. Overhead (data-images/main-campus/HB): the south wall, the roof objects, the
// walled yard with its machine, the white screen on the west side and the red base colour today.
// Inferred: the depth and doors of the east entrance, the margins of the east bands, the machine's size, and
// the base north of the entrance today (behind shrubs in 2022). The north wall was not seen and is plain. No sign is modelled.

export default function healthBuilding({ THREE, building, palette, paint, mergeGeometries, material }) {
  // Everything is in the campus frame (u east-north-east, v south-south-east) and in world height for a pad at 0.79.
  const U0 = 174.2, U1 = 195.4, V0 = 22.45, V1 = 64.95;
  const BASE = 3.95, DECK = 15.85, TOP = 16.85, FOOT = 0.2; // FOOT is below the lowest ground on the outline (0.62)
  const FLOORS = [5.85, 9.5, 13.15];                        // window sills of the three upper floors
  const C = {
    wall: '#d6cec2', trim: '#e4ded3', surround: '#94695f', brick: '#a65f4f', joint: '#8d4f42', glass: palette.glass, bar: '#dfe1df',
    shade: '#e0ddd6', top: '#a39d94', roof: palette.roof, cap: '#c2bbb0', paving: palette.paving, dark: '#3a3d40', box: '#dcd8d0',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const box = (u0, u1, yA, yB, v0, v1, col, glow) =>
    push(new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  const prism = (pts, yA, yB, col, hole) => {
    const vec = ([u, v]) => new THREE.Vector2(u, -v), shape = new THREE.Shape(pts.map(vec));
    if (hole) shape.holes.push(new THREE.Path(hole.map(vec)));
    push(new THREE.ExtrudeGeometry(shape, { depth: yB - yA, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, yA, 0), col);
  };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  // Box on a wall: s0..s1 along it, o0..o1 outward from it.
  const west = (s0, s1, yA, yB, o0, o1, col, glow) => box(U0 - o1, U0 - o0, yA, yB, s0, s1, col, glow);
  const east = (s0, s1, yA, yB, o0, o1, col, glow) => box(U1 + o0, U1 + o1, yA, yB, s0, s1, col, glow);
  const south = (s0, s1, yA, yB, o0, o1, col, glow) => box(s0, s1, yA, yB, V1 + o0, V1 + o1, col, glow);
  // Glass with a pale frame: cols x rows panes. t is the frame width, d how far the frame stands out.
  const windowOn = (wall, s0, s1, yA, yB, o, cols, rows, t = 0.08, d = 0.05) => {
    wall(s0, s1, yA, yB, o - 0.1, o + 0.03, C.glass, 0.85);
    wall(s0, s1, yA, yA + t, o + 0.03, o + 0.03 + d, C.bar);
    wall(s0, s1, yB - t, yB, o + 0.03, o + 0.03 + d, C.bar);
    for (let k = 0; k <= cols; k++) {
      const c = s0 + t / 2 + (s1 - s0 - t) * k / cols;
      wall(c - t / 2, c + t / 2, yA + t, yB - t, o + 0.03, o + 0.03 + d, C.bar);
    }
    for (let k = 1; k < rows; k++) {
      const y = yA + (yB - yA) * k / rows;
      wall(s0 + t, s1 - t, y - t / 2, y + t / 2, o + 0.03, o + 0.02 + d, C.bar);
    }
  };

  // 1. Red base, a little behind the stucco, with the entrance recess (east) and the door niche (south) cut out.
  const I = 0.06, R = { v0: 34.5, v1: 39.9, u: U1 - 2.6 }, D = { u0: 179.5, u1: 181.3, v: V1 - 0.35 };
  prism([[U0 + I, V0 + I], [U1 - I, V0 + I], [U1 - I, R.v0], [R.u, R.v0], [R.u, R.v1], [U1 - I, R.v1], [U1 - I, V1 - I],
    [D.u1, V1 - I], [D.u1, D.v], [D.u0, D.v], [D.u0, V1 - I], [U0 + I, V1 - I]], FOOT, BASE, C.brick);

  // 2. Stucco block, parapet and deck.
  const P = 0.35;
  prism(rect(U0, U1, V0, V1), BASE, DECK, C.wall);
  prism(rect(U0, U1, V0, V1), DECK, TOP - 0.12, C.wall, rect(U0 + P, U1 - P, V0 + P, V1 - P));
  prism(rect(U0 - 0.03, U1 + 0.03, V0 - 0.03, V1 + 0.03), TOP - 0.12, TOP, C.cap, rect(U0 + P + 0.03, U1 - P - 0.03, V0 + P + 0.03, V1 - P - 0.03));
  box(U0 + P, U1 - P, DECK, DECK + 0.02, V0 + P, V1 - P, C.roof);

  // 3. West side: window bands under the sunshade banks, and the low windows in the base.
  const W0 = 24, W1 = 60.7, OUT = 1.2;
  for (const y of FLOORS) {
    windowOn(west, W0 + 0.25, W1 - 0.25, y, y + 1.72, 0, 28, 1);
    west(W0, W1, y - 0.12, y, 0, 0.18, C.trim);
    west(W0, W1, y + 1.74, y + 1.82, 0, OUT - 0.1, C.top);                                          // top sheet
    for (let k = 0; k < 4; k++) west(W0, W1, y + 1.04 + k * 0.22, y + 1.17 + k * 0.22, OUT - 0.1, OUT, C.shade); // slats
    for (const s of [W0, W1 - 0.08]) west(s, s + 0.08, y + 1.04, y + 1.74, 0, OUT - 0.1, C.shade);      // closed ends
  }
  for (let k = 0; k < 11; k++) {
    const s = 26 + k * 3.07;
    windowOn(west, s, s + 2.4, 2.4, 3.25, -I, 2, 1);
    west(s - 0.05, s + 2.45, 2.3, 2.4, -I, 0.1, C.brick);
  }

  // 4. East side: three framed bands, two panes high, eight base windows, and the recessed entrance.
  const E0 = 24.2, E1 = 63.1, OF = 0.35;
  for (const y of FLOORS) {
    const yB = y + 1.75;
    windowOn(east, E0 + 0.15, E1 - 0.15, y + 0.1, yB - 0.12, 0, 36, 2, 0.07);
    east(E0, E1, y - 0.05, y + 0.1, 0, OF, C.surround);
    east(E0, E1, yB - 0.12, yB, 0, OF, C.surround);
    for (const s of [E0, E1 - 0.15]) east(s, s + 0.15, y + 0.1, yB - 0.12, 0, OF, C.surround);
  }
  for (let k = 0; k < 8; k++) {
    const s = 40.8 + k * 3.03;
    windowOn(east, s, s + 2, 2.4, 3.25, -I, 2, 1);
    east(s - 0.05, s + 2.05, 2.3, 2.4, -I, 0.1, C.brick);
  }
  for (let k = 1; k < 5; k++) { const s = V0 + k * (R.v0 - V0) / 5; east(s - 0.02, s + 0.02, FOOT, BASE - 0.02, -I - 0.02, -I + 0.015, C.joint); }
  east(V0 + 0.1, R.v0 - 0.05, 2.36, 2.4, -I - 0.02, -I + 0.01, C.joint);
  box(R.u, U1 - 0.02, FOOT, 0.99, R.v0, R.v1, C.paving); // just above the ground in the recess (0.96)
  windowOn(east, R.v0 + 0.8, R.v1 - 0.8, 0.99, 3.4, -2.6, 4, 1, 0.1, 0.06);

  // 5. South side: one window per floor, two low ones in the base, and the glass door in its niche.
  for (const y of FLOORS) {
    windowOn(south, 185.6, 188.1, y, y + 1.75, 0, 2, 2, 0.1);
    for (const [a, b] of [[y - 0.12, y], [y + 1.75, y + 1.87]]) south(185.48, 188.22, a, b, 0, 0.2, C.surround);
    for (const a of [185.48, 188.1]) south(a, a + 0.12, y, y + 1.75, 0, 0.2, C.surround);
  }
  for (const s of [185.6, 188.7]) windowOn(south, s, s + 2.2, 2.4, 3.25, -I, 2, 1);
  windowOn(south, D.u0, D.u1, 0.8, BASE - 0.1, -0.35, 2, 2, 0.12);
  box(D.u0, D.u1, FOOT, 0.92, D.v, V1 + 0.05, C.paving);

  // 6. Roof enclosure, narrower at its north end, with a low box, a vent and a door on its west side.
  const Q = { u0: 181.85, un: 188.3, u1: 189.15, v0: 34.7, vn: 40.5, v1: 55.5 };
  const plan = d => [[Q.u0 + d, Q.v0 + d], [Q.un - d, Q.v0 + d], [Q.un - d, Q.vn + d], [Q.u1 - d, Q.vn + d], [Q.u1 - d, Q.v1 - d], [Q.u0 + d, Q.v1 - d]];
  prism(plan(0), DECK, 20.1, C.wall);
  prism(plan(-0.02), 20.0, 20.35, C.cap, plan(0.25));
  prism(plan(0.25), 20.1, 20.12, C.roof);
  box(180, Q.u0, DECK, 18.6, 47.6, 50.2, C.wall);
  box(179.95, Q.u0, 18.6, 18.7, 47.55, 50.25, C.roof);
  box(Q.u0 - 0.04, Q.u0, 18.8, 19.7, 38.9, 40, C.dark);
  box(Q.u0 - 0.05, Q.u0, DECK, 17.95, 41.2, 42.2, C.trim);

  // 7. Stair box near the north parapet: flat top, then a slope down to the west, door on the south.
  const S = [[183, DECK], [183, 16.05], [186.6, 18.7], [188.7, 18.7], [188.7, DECK]];
  push(new THREE.ExtrudeGeometry(new THREE.Shape(S.map(([u, y]) => new THREE.Vector2(u, y))), { depth: 2.2, bevelEnabled: false }).translate(0, 0, 23.6), C.wall);
  box(186.7, 188.6, 18.7, 18.73, 23.7, 25.7, C.roof);
  box(187.4, 188.2, DECK, 17.9, 25.8, 25.85, C.trim);

  // 8. Walled yard outside the south-west corner, with a machine in it (generator-like: pale box, red cylinder).
  const Y = { u1: 178.1, v1: 71, t: 0.25, top: 2.1 };
  box(U0, U0 + Y.t, FOOT, Y.top, V1, Y.v1, C.brick);
  box(Y.u1 - Y.t, Y.u1, FOOT, Y.top, V1, Y.v1, C.brick);
  box(U0 + Y.t, Y.u1 - Y.t, FOOT, Y.top, Y.v1 - Y.t, Y.v1, C.brick);
  box(175.4, 177, FOOT, 1.8, 66.6, 70, C.box);
  push(new THREE.CylinderGeometry(0.2, 0.2, 1.8, 10).rotateX(Math.PI / 2).translate(176.2, 2, 68.5), C.brick);

  // 9. White screen that stands 2.1 m off the west wall, with an open frame at its north end.
  const N = { u: U0 - 2.1, v0: 26.6, v1: 31.7, top: 3.4 };
  box(N.u - 0.03, N.u + 0.03, 0.75, N.top, N.v0 + 1.1, N.v1, '#e9ebea');
  for (const v of [N.v0, N.v0 + 1.1, (N.v0 + 1.1 + N.v1) / 2, N.v1]) box(N.u - 0.05, N.u + 0.05, FOOT, N.top + 0.02, v - 0.04, v + 0.04, C.bar);
  box(N.u + 1.05, N.u + 1.13, FOOT, N.top + 0.02, N.v0 - 0.04, N.v0 + 0.04, C.bar);
  box(N.u + 0.05, N.u + 1.05, N.top - 0.06, N.top + 0.02, N.v0 - 0.04, N.v0 + 0.04, C.bar);
  box(N.u - 0.04, N.u + 0.04, N.top - 0.06, N.top + 0.01, N.v0 + 0.04, N.v0 + 1.06, C.bar);

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material), a = Math.atan2(0.5128, 0.8585), c = Math.cos(a), s = Math.sin(a);
  mesh.rotation.y = a;
  mesh.position.y = building.base - 0.79;
  // The footprint blocks, except in the entrance recess. The yard and the screen stand outside it and block too.
  mesh.userData.collide = [
    [[U0, V0], [U1, V0], [U1, R.v0], [R.u, R.v0], [R.u, R.v1], [U1, R.v1], [U1, V1], [Y.u1, V1], [Y.u1, Y.v1], [U0, Y.v1]],
    rect(N.u - 0.05, N.u + 0.05, N.v0, N.v1),
  ].map(r => r.map(([u, v]) => [c * u + s * v, -s * u + c * v]));
  return mesh;
}
