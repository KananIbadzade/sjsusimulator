// landmarks/dining_commons.js: Dining Commons (DC, OSM w25774754), one dining floor lifted off the ground on columns,
// between Washburn Hall and Joe West Hall, north of E San Salvador Street.
// Photos seen (Mapillary, street level). End of S 8th Street, looking east, north-east and south-east, 18 March 2018:
// the whole west side with its columns, roof brackets, brick, blue entrance wall, yellow landing, stairs and glass lift.
// E San Salvador Street, looking west, 21 December 2019: the south side with four columns, a brick middle bay and window
// groups in the outer bays. The south-east photo of Joe West Hall (undated) shows the roof edge and the floor band.
// The overhead (data-images/main-campus/DC) agrees with them.
// Measured, USGS LiDAR 2020: roof deck 8.7, rim 8.93, underside of the roof 7.8, roof outline, roof box 11.3, landing 3.8 to
// 3.9 with its parapet 4.3 and rail 4.9, stairs v 226 to 232 with a flat part at 2.0, lift top 6.1, east gallery 3.7 to 4.1
// at v 220 to 239 with its rail 4.7.
// Street level pictures of 2024 and 2026: the north side with its windows, the outside stair at the south end of the gallery
// (drawn in dining_yard.js), the things stored under the floor (also there).
// Inferred: the wall line (2.7 m behind the roof edge, as far as the laser reaches under it), the heights of the floor band
// (3.1 to 4.3), the inner columns, and the look of the east gallery. The east wall was not seen: brick, no openings.
// Not modelled: a low roof at 2.5 on the north side and small objects on the roof (LiDAR only).

export default function diningCommons({ THREE, building, heightAt, palette, paint, mergeGeometries, material }) {
  // Campus frame (u east-north-east, v south-south-east) and world height.
  const X = (u, v) => 0.8585 * u + 0.5128 * v, Z = (u, v) => -0.5128 * u + 0.8585 * v;
  const R = { u0: 118.95, u1: 162.42, v0: 200.82, v1: 257.72 };                    // roof edge
  const W = { u0: 121.7, u1: 159.7, v0: 203.5, v1: 255.05 };                       // outer face of the floor band and walls
  const FLOOR = 3.8, UNDER = 3.1, SILL = 4.3, SOFFIT = 7.8, DECK = 8.7, RIM = 8.93;
  const L = { u: 119.45, v0: 220.3, v1: 238.4 }, G = { u: 162.4, v0: 220.3, v1: 238.8 }; // west landing, east gallery
  const S = { v0: 226.05, v1: 232.05, g: 1.17, mid: 2.01, u0: 111.9, u1: 113.7, u2: 114.9, u3: L.u }; // stairs, two flights
  const E = { u0: 117.65, u1: 119.25, v0: 232.35, v1: 233.95, top: 6.1 };          // lift
  const BRIDGE = [226, 232];                                                       // open end toward the skybridge
  const C = {
    wall: '#dccdbf', joint: '#b5a698', soffit: '#c3b3a4', under: '#6f655f', brick: '#9a4c3b', course: '#8d4334', blue: '#33509b',
    rib: '#2a4486', yellow: '#dcc583', step: '#aaa69d', nosing: '#d8b64c', rail: '#c9cbcb', frame: '#b9bcbc', glass: palette.glass,
    dark: '#3a3f45', roof: '#aba29d', board: '#8d98a3', lift: '#8b9da2',
  };

  const parts = [];
  const push = (geo, col, glow = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g.attributes.uv) g.deleteAttribute('uv');
    parts.push(paint(g, col, glow));
  };
  const box = (u0, u1, yA, yB, v0, v1, col, glow) =>
    push(new THREE.BoxGeometry(u1 - u0, yB - yA, v1 - v0).translate((u0 + u1) / 2, (yA + yB) / 2, (v0 + v1) / 2), col, glow);
  // Outline in (u, y), pulled along v.
  const slab = (pts, v0, v1, col) =>
    push(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: v1 - v0, bevelEnabled: false }).translate(0, 0, v0), col);
  // Straight bar between two points in (u, y), at one v.
  const bar = (a, b, v, t, col) => {
    const du = b[0] - a[0], dy = b[1] - a[1];
    push(new THREE.BoxGeometry(Math.hypot(du, dy), t, t).rotateZ(Math.atan2(dy, du)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, v), col);
  };
  // Box on a wall: s0..s1 along it, o0..o1 outward from it.
  const west = (s0, s1, yA, yB, o0, o1, col, glow) => box(W.u0 - o1, W.u0 - o0, yA, yB, s0, s1, col, glow);
  const east = (s0, s1, yA, yB, o0, o1, col, glow) => box(W.u1 + o0, W.u1 + o1, yA, yB, s0, s1, col, glow);
  const north = (s0, s1, yA, yB, o0, o1, col, glow) => box(s0, s1, yA, yB, W.v0 - o1, W.v0 - o0, col, glow);
  const south = (s0, s1, yA, yB, o0, o1, col, glow) => box(s0, s1, yA, yB, W.v1 + o0, W.v1 + o1, col, glow);
  // Glass with a pale frame. cuts: heights of the cross bars.
  const windowOn = (wall, s0, s1, yA, yB, cols, cuts = [], t = 0.07) => {
    wall(s0, s1, yA, yB, 0, 0.03, C.glass, 0.6);
    for (let k = 0; k <= cols; k++) {
      const c = s0 + t / 2 + (s1 - s0 - t) * k / cols;
      wall(c - t / 2, c + t / 2, yA, yB, 0.03, 0.09, C.frame);
    }
    for (const y of [yA + t / 2, ...cuts, yB - t / 2]) wall(s0 + t, s1 - t, y - t / 2, y + t / 2, 0.03, 0.08, C.frame);
  };

  // 1. Roof: soffit slab, raised rim, deck and the one large roof box.
  box(R.u0, R.u1, SOFFIT, DECK, R.v0, R.v1, C.wall);
  box(R.u0 + 0.3, R.u1 - 0.3, SOFFIT - 0.02, SOFFIT, R.v0 + 0.3, R.v1 - 0.3, C.soffit);
  for (const [a, b] of [[R.u0, R.u0 + 0.35], [R.u1 - 0.35, R.u1]]) box(a, b, DECK, RIM, R.v0, R.v1, C.wall);
  for (const [a, b] of [[R.v0, R.v0 + 0.35], [R.v1 - 0.35, R.v1]]) box(R.u0 + 0.35, R.u1 - 0.35, DECK, RIM, a, b, C.wall);
  box(R.u0 + 0.35, R.u1 - 0.35, DECK, DECK + 0.02, R.v0 + 0.35, R.v1 - 0.35, C.roof);
  box(139, 141.3, DECK, 11.3, 233.9, 236.2, C.roof);

  // 2. Dining floor: the band round the floor slab, the dark underside and the brick block on it.
  box(W.u0, W.u1, UNDER, SILL, W.v0, W.v1, C.wall);
  box(W.u0 + 0.3, W.u1 - 0.3, UNDER - 0.02, UNDER, W.v0 + 0.3, W.v1 - 0.3, C.under);
  const I = 0.1;                                                                   // the walls stand a little behind the band
  box(W.u0 + I, W.u1 - I, SILL, SOFFIT, W.v0 + I, W.v1 - I, C.brick);

  // 3. Columns: four by four, from below the ground up to the roof. Outer ones stand 0.2 m proud of the band.
  const T = 1, CU = [0, 1, 2, 3].map(k => W.u0 - 0.2 + T / 2 + k * (W.u1 - W.u0 + 0.4 - T) / 3);
  const CV = [0, 1, 2, 3].map(k => W.v0 - 0.2 + T / 2 + k * (W.v1 - W.v0 + 0.4 - T) / 3);
  const solids = [];                                                               // [u0, u1, v0, v1, yA, yB]: blocks a player whose feet are between yA and yB
  CU.forEach((u, i) => CV.forEach((v, j) => {
    const g = heightAt(X(u, v), Z(u, v)), rim = i % 3 === 0 || j % 3 === 0;
    box(u - T / 2, u + T / 2, g - 0.6, rim ? SOFFIT : UNDER, v - T / 2, v + T / 2, C.wall);
    box(u - 0.7, u + 0.7, g - 0.6, g + 0.16, v - 0.7, v + 0.7, C.joint);
    solids.push([u - T / 2, u + T / 2, v - T / 2, v + T / 2, -9, rim ? SOFFIT : UNDER]);
    if (i === 0) box(R.u0 + 1, u - T / 2, SOFFIT - 0.55, SOFFIT - 0.02, v - 0.25, v + 0.25, C.wall); // roof bracket, west side
  }));
  // Panel joints in the band, five panels to a bay.
  const joints = (wall, at) => {
    for (let b = 0; b < 3; b++) for (let k = 1; k < 5; k++) {
      const s = at[b] + T / 2 + (at[b + 1] - at[b] - T) * k / 5;
      wall(s - 0.02, s + 0.02, UNDER + 0.02, SILL - 0.02, 0, 0.012, C.joint);
    }
  };
  joints(west, CV); joints(east, CV); joints(north, CU); joints(south, CU);

  // 4. Walls. Every brick bay seen in a photo has a narrow window beside each column.
  const inset = wall => (s0, s1, yA, yB, o0, o1, col, glow) => wall(s0, s1, yA, yB, o0 - I, o1 - I, col, glow);
  const [wW, wE, wN, wS] = [west, east, north, south].map(inset);
  const TOPW = SOFFIT - 0.1, slit = (wall, a, b) => windowOn(wall, a, b, SILL + 0.02, TOPW, 1, [5.2, 6.05, 6.9]);
  const courses = (wall, a, b) => { for (let y = SILL + 0.5; y < TOPW; y += 0.5) wall(a, b, y - 0.015, y + 0.015, 0, 0.012, C.course); };
  const bay = (at, k) => [at[k] + T / 2, at[k + 1] - T / 2];
  for (const k of [0, 2]) {
    const [a, b] = bay(CV, k);
    slit(wW, a, a + 0.9); slit(wW, b - 0.9, b); courses(wW, a + 0.95, b - 0.95);
  }
  for (let k = 0; k < 3; k++) {
    const [a, b] = bay(CU, k);
    for (const w of [wS, wN]) {
      slit(w, a, a + 0.7); slit(w, b - 0.7, b);
      if (k === 1) { courses(w, a + 0.75, b - 0.75); continue; }
      windowOn(w, a + 2.2, b - 2.2, SILL + 0.02, TOPW, 8, [6.9]);
      courses(w, a + 0.75, a + 2.15); courses(w, b - 2.15, b - 0.75);
    }
    courses(wE, ...bay(CV, k));
  }

  // 5. Entrance bay on the west side: ribbed blue panels, four glass doors in the middle, a single door on each side.
  const [e0, e1] = bay(CV, 1), M = (S.v0 + S.v1) / 2;
  west(e0, e1, FLOOR, SOFFIT, 0, 0.03, C.blue);
  for (let s = e0 + 0.4; s < e1; s += 0.4) west(s - 0.03, s + 0.03, FLOOR, SOFFIT - 0.02, 0.03, 0.06, C.rib);
  const onBlue = (s0, s1, yA, yB, o0, o1, col, glow) => west(s0, s1, yA, yB, o0 + 0.06, o1 + 0.06, col, glow);
  windowOn(onBlue, M - 2.2, M + 2.2, FLOOR, 7.45, 4, [6.1], 0.09);
  for (const s of [M - 5.4, M + 5.4]) windowOn(onBlue, s - 0.6, s + 0.6, FLOOR, 7.45, 1, [6.1], 0.09);
  slit(onBlue, e0, e0 + 0.9); slit(onBlue, e1 - 0.9, e1);
  for (const s of [-1.1, 0, 1.1]) onBlue(M + s - 0.25, M + s - 0.21, 4.7, 5.3, 0.09, 0.14, C.rail); // door handles
  onBlue(M + 2.6, M + 4.1, 4.85, 6.05, 0, 0.1, C.frame);                           // notice board
  onBlue(M + 2.68, M + 4.02, 4.93, 5.97, 0.1, 0.11, C.board);

  // 6. Parapets with rails. The rail stands on the parapet: posts, two long bars and thin bars.
  const RAIL = 4.9, PAR = 4.25;
  const guard = (u0, u1, v0, v1, col) => {                                         // one straight side, 0.2 m thick
    box(u0, u1, UNDER, PAR, v0, v1, col);
    const alongV = v1 - v0 > u1 - u0, c = alongV ? (u0 + u1) / 2 : (v0 + v1) / 2, a = alongV ? v0 : u0, b = alongV ? v1 : u1;
    const p = (s0, s1, yA, yB, t) => (alongV ? box(c - t, c + t, yA, yB, s0, s1, C.rail) : box(s0, s1, yA, yB, c - t, c + t, C.rail));
    p(a, b, RAIL - 0.07, RAIL, 0.04); p(a, b, PAR + 0.06, PAR + 0.1, 0.02);
    const n = Math.max(1, Math.round((b - a) / 0.2));
    for (let k = 0; k <= n; k++) {
      const s = a + 0.04 + (b - a - 0.08) * k / n, post = k % 9 === 0 || k === n;
      p(s - (post ? 0.035 : 0.012), s + (post ? 0.035 : 0.012), PAR, RAIL - 0.07, post ? 0.03 : 0.012);
    }
    solids.push([u0, u1, v0, v1, UNDER - 0.3, 6]);
  };
  // West landing, with the stairs open and the lift behind its rail gap.
  box(L.u + 0.03, W.u0, UNDER + 0.02, FLOOR, L.v0 + 0.02, L.v1 - 0.02, C.step);
  guard(L.u, L.u + 0.2, L.v0 + 0.2, S.v0, C.yellow);
  guard(L.u, L.u + 0.2, E.v1, L.v1 - 0.2, C.yellow);
  guard(L.u, W.u0 - 0.2, L.v0, L.v0 + 0.2, C.yellow);
  guard(L.u, W.u0 - 0.2, L.v1 - 0.2, L.v1, C.yellow);
  // East gallery, open where the skybridge meets it and at its south end, where a stair goes down (dining_yard.js).
  box(W.u1, G.u - 0.03, UNDER + 0.02, FLOOR, G.v0 + 0.02, G.v1 - 0.02, C.step);
  guard(G.u - 0.2, G.u, G.v0 + 0.2, BRIDGE[0], C.wall);
  guard(G.u - 0.2, G.u, BRIDGE[1], G.v1 - 0.2, C.wall);
  guard(W.u1 + 0.2, G.u, G.v0, G.v0 + 0.2, C.wall);

  // 7. Stairs: six risers, a flat part, twelve risers. Yellow edge on the first and last step of each flight.
  const prof = [[S.u0, 0.7], [S.u0, S.g]];
  const flight = (uA, uB, yA, yB, n) => {
    const t = (uB - uA) / (n - 1), h = (yB - yA) / n;
    for (let k = 0; k < n; k++) {
      const u = uA + k * t, y = yA + (k + 1) * h;
      prof.push([u, y]);
      if (k < n - 1) prof.push([u + t, y]);
      if (k === 0 || k === n - 1) box(u - 0.012, u + 0.06, y - 0.05, y + 0.008, S.v0, S.v1, C.nosing);
    }
  };
  flight(S.u0, S.u1, S.g, S.mid, 6);
  flight(S.u2, S.u3, S.mid, FLOOR, 12);
  slab([...prof, [S.u3 + 0.02, FLOOR], [S.u3 + 0.02, UNDER], [S.u2, 1.35], [S.u1, 0.7]], S.v0, S.v1, C.step);
  const line = d => [[S.u0, S.g + d], [S.u1, S.mid + d], [S.u2, S.mid + d], [S.u3, FLOOR + d]];
  for (const [v0, v1] of [[S.v0 - 0.2, S.v0], [S.v1, S.v1 + 0.2]]) {
    slab([[S.u0 - 0.1, 0.7], ...line(0.45), [S.u3, UNDER], [S.u2, 1.3], [S.u1, 0.7]], v0, v1, C.yellow);
    const v = (v0 + v1) / 2, top = line(1.08), low = line(0.55);
    for (let k = 0; k < 3; k++) {
      bar(top[k], top[k + 1], v, 0.075, C.rail); bar(low[k], low[k + 1], v, 0.04, C.rail);
      const n = Math.round((top[k + 1][0] - top[k][0]) / 0.2);
      for (let q = 0; q <= n; q++) {
        const u = top[k][0] + (top[k + 1][0] - top[k][0]) * q / n, y = top[k][1] + (top[k + 1][1] - top[k][1]) * q / n, t = q % n ? 0.012 : 0.035;
        if (q < n || k === 2) box(u - t, u + t, y - 0.66, y - 0.02, v - t, v + t, C.rail);
      }
    }
    solids.push([S.u0 - 0.1, S.u3 + 0.2, v0, v1, -9, 6]);
  }

  // 8. Glass lift beside the stairs, in a metal frame, with a door at the bottom.
  const F = 0.12;
  box(E.u0 + 0.04, E.u1 - 0.04, 0.8, E.top - 0.1, E.v0 + 0.04, E.v1 - 0.04, C.lift, 0.3);
  for (const u of [E.u0, E.u1 - F]) for (const v of [E.v0, E.v1 - F]) box(u, u + F, 0.7, E.top - 0.1, v, v + F, C.frame);
  for (const y of [1.2, 3.35, 4, 5.3]) box(E.u0 + 0.01, E.u1 - 0.01, y, y + 0.1, E.v0 + 0.01, E.v1 - 0.01, C.frame);
  box(E.u0 - 0.03, E.u1 + 0.03, E.top - 0.1, E.top, E.v0 - 0.03, E.v1 + 0.03, C.frame);
  box(E.u0 - 0.03, E.u0 + 0.01, 2.2, 2.3, E.v0 + 0.25, E.v0 + 0.33, C.dark);       // door handle
  box(E.u1, L.u + 0.2, UNDER, PAR, S.v1 + 0.2, E.v1, C.yellow);                    // joins the lift to the landing
  solids.push([E.u0, L.u + 0.2, S.v1 + 0.2, E.v1, -9, 7]);

  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.y = Math.atan2(0.5128, 0.8585);

  // 9. Walking. The player may stand on the ground under the floor, on the stairs, on the landing and on the gallery.
  solids.push([W.u0, W.u1, W.v0, W.v1, UNDER - 0.3, SOFFIT]);                      // the closed dining room
  const uvOf = (x, z) => [0.8585 * x - 0.5128 * z, 0.5128 * x + 0.8585 * z];
  const within = (u, v, b) => u >= b[0] && u <= b[1] && v >= b[2] && v <= b[3];
  const UP = [[L.u, W.u0, L.v0, L.v1], [W.u1, G.u, G.v0, G.v1]], ROOM = [W.u0, W.u1, W.v0, W.v1], ROOF = [R.u0, R.u1, R.v0, R.v1];
  const stairY = u => {                                                            // middle line of the steps
    if (u < S.u1) return Math.min(S.mid, S.g + 0.07 + (u - S.u0) * (S.mid - S.g) / (S.u1 - S.u0));
    return u < S.u2 ? S.mid : Math.min(FLOOR, S.mid + 0.07 + (u - S.u2) * (FLOOR - S.mid) / (S.u3 - S.u2));
  };
  const onStairs = (u, v) => within(u, v, [S.u0, S.u3, S.v0, S.v1]);
  mesh.userData.open = true;
  mesh.userData.collide = [];
  mesh.userData.floorAt = (x, z, y) => {
    const [u, v] = uvOf(x, z);
    if (onStairs(u, v)) { const h = stairY(u); return y === undefined || h <= y + 0.9 ? h : -Infinity; }
    return y !== undefined && y >= FLOOR - 0.9 && UP.some(b => within(u, v, b)) ? FLOOR : -Infinity;
  };
  mesh.userData.ceilAt = (x, z, y) => {
    const [u, v] = uvOf(x, z);
    if (!within(u, v, ROOF)) return Infinity;
    return (y ?? 0) < UNDER - 0.3 && (within(u, v, ROOM) || UP.some(b => within(u, v, b))) ? UNDER : SOFFIT;
  };
  mesh.userData.roofed = (x, y, z) => {
    const [u, v] = uvOf(x, z);
    if (within(u, v, ROOF) && y > SOFFIT - 0.15 && y < RIM + 0.2) return true;
    if (within(u, v, ROOM)) return y > UNDER - 0.15 && y < SOFFIT;
    return y > UNDER - 0.15 && y < FLOOR && UP.some(b => within(u, v, b));
  };
  mesh.userData.resolveCollision = (pos, r) => {
    let [u, v] = uvOf(pos.x, pos.z);
    if (u < 110 || u > 164 || v < 199 || v > 259) return;
    const hit = ([u0, u1, v0, v1, yA, yB]) => {
      if (pos.y < yA || pos.y > yB) return;
      const d = [u - u0 + r, u1 + r - u, v - v0 + r, v1 + r - v], m = Math.min(...d);
      if (m <= 0) return;
      if (m === d[0]) u = u0 - r; else if (m === d[1]) u = u1 + r; else if (m === d[2]) v = v0 - r; else v = v1 + r;
    };
    for (const s of solids) hit(s);
    if (pos.y < 2.2) hit([S.u2 + 0.7, S.u3, S.v0 - 0.2, S.v1 + 0.2, -9, stairY(u) - 0.9]); // no headroom under the upper flight
    pos.x = X(u, v); pos.z = Z(u, v);
  };
  return mesh;
}
