// landmarks/corporation_yard_offices.js: Corporation Yard Offices (CYA, "Corporation Yard Building A", OSM w25790948): a two-floor
// concrete-block box, with an open canopy toward the yard and a low canopy and a fenced machine at the south end.
// Measured from USGS LiDAR (2020), world y: roof 7.5 (west) falling to 7.2 (east), edge 7.7, roof units 8.3 and 9.0, yard canopy
// 5.4 at the wall falling to 4.9 at its edge (u 253.8), south canopy 2.6, fence about 1.9. The block fills the notch that
// the map footprint cuts at the south-east corner: LiDAR and the overhead both show roof there.
// Seen in street views (mapillary.com, by networklanman). From E San Fernando St, Dec 2022: north wall and its main entrance
// under the words "Facilities Development and Operations"; from beside the yard gate, upper windows of the east wall and the
// open yard canopy with dark beams. From the campus walk, 15 Nov 2022: west wall windows and blue door.
// Seen in the overhead (data-images/main-campus/CYA/corporation-yard-offices.jpg): pale canopy tops, three blue panes on the
// east wall above the canopy, south canopy, fence and machine.
// Inferred: post count and line, exact place and size of the east windows, the south wall and the wall under the yard canopy
// (left plain), the nature of the dark upright strip on the north wall. Not modelled: yard gate, planter, entrance steps.
// Moved for the map's lane: the overhead has the yard posts at the canopy's outer edge, and LiDAR has the south canopy and fence
// up to 0.8 m further south, but the drawn asphalt runs there. Posts and fence stand at its edge instead.
// Collision: the block, the fence, the machine and the posts. The player can walk under both canopies.

export default function corporationYardOffices({ THREE, building, palette, paint, mergeGeometries, material }) {
  // Campus frame: u east-north-east, v south-south-east. y is world height with the pad at 0.22.
  const W = 229.3, E = 246.3, N = -259.6, S = -218.7, FOOT = -0.6, TOP = 7.58, T = 0.3;
  const C = {
    block: '#b5a79d', band: '#c4b9af', strip: '#9c8f87', roof: palette.roof, edge: '#d3d2d3', canopy: '#d5d5d8', beam: '#5a5553',
    glass: '#46586e', frame: '#3b3a3d', door: '#5f82b4', louvre: '#4b4644', unit: '#dedcd8', letter: '#d9d2ca', fence: '#6b5a5a', rail: '#c3b0ac',
  };
  const parts = [];
  const push = (geo, col) => { const g = geo.toNonIndexed(); g.deleteAttribute('uv'); parts.push(paint(g, col)); };
  const box = (u0, u1, y0, y1, v0, v1, col) =>
    push(new THREE.BoxGeometry(u1 - u0, y1 - y0, v1 - v0).translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2), col);
  const slope = (u0, u1, yw, ye, thick, v0, v1, col) => { // a slab whose top falls from yw at u0 to ye at u1
    const g = new THREE.BoxGeometry(u1 - u0, thick, v1 - v0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - thick / 2 + (p.getX(i) < 0 ? yw : ye));
    push(g.translate((u0 + u1) / 2, 0, (v0 + v1) / 2), col);
  };

  // 1. Walls with real openings. at(a0, a1, y0, y1, d0, d1, col) puts a box on one wall: a along it, d inward from its face.
  const COURSES = [[FOOT, 3.55, C.block], [3.55, 4.15, C.band], [4.15, 6.65, C.block], [6.65, TOP, C.band]];
  const wall = (at, a0, a1, holes) => {
    const cuts = [...new Set([a0, a1, ...holes.flatMap(h => [h[0], h[1]])])].sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const p = cuts[i], q = cuts[i + 1], open = holes.filter(h => h[0] < q && h[1] > p).sort((g, h) => g[2] - h[2]);
      for (const [c0, c1, col] of COURSES) {
        let y = c0;
        for (const [, , h0, h1] of open) {
          if (h0 > y && y < c1) at(p, q, y, Math.min(h0, c1), 0, T, col);
          y = Math.max(y, h1);
        }
        if (y < c1) at(p, q, y, c1, 0, T, col);
      }
    }
    for (const [p, q, y0, y1, fill = C.glass, panes = 1] of holes) {
      at(p, q, y0, y1, 0.2, 0.28, fill);
      if (fill !== C.glass) continue;
      const f = 0.07;
      at(p, q, y0, y0 + f, 0.1, 0.2, C.frame); at(p, q, y1 - f, y1, 0.1, 0.2, C.frame);
      for (let k = 0; k <= panes; k++) { const a = p + f / 2 + (q - p - f) * k / panes; at(a - f / 2, a + f / 2, y0 + f, y1 - f, 0.1, 0.2, C.frame); }
    }
  };
  const north = (a0, a1, y0, y1, d0, d1, col) => box(a0, a1, y0, y1, N + d0, N + d1, col);
  const south = (a0, a1, y0, y1, d0, d1, col) => box(a0, a1, y0, y1, S - d1, S - d0, col);
  const west = (a0, a1, y0, y1, d0, d1, col) => box(W + d0, W + d1, y0, y1, a0, a1, col);
  const east = (a0, a1, y0, y1, d0, d1, col) => box(E - d1, E - d0, y0, y1, a0, a1, col);
  wall(north, W, E, [
    [244.4, 245.75, 5, 6.25], [239.6, 240.9, 4.85, 6.1], [235.1, 237.8, 4.75, 6.15, C.glass, 2], [234.1, 238.05, 0.25, 3.35, C.glass, 4]]);
  wall(west, N + T, S - T, [
    [-259.2, -258.1, 4.8, 6.15], [-254.6, -248.9, 4.8, 6.15, C.glass, 4], [-256.2, -254.8, 1.05, 2.45], [-251.8, -250.95, 0.45, 2.5], [-250, -249, 0.45, 2.5],
    [-237.2, -235.5, 4.75, 6.05, C.glass, 2], [-233.8, -232.7, 0.2, 2.4, C.door], [-233.6, -232.5, 3.27, 3.87, C.louvre], [-232.1, -231.7, 4.2, 4.6, C.louvre]]);
  wall(east, N + T, S - T, [
    [-257.2, -255.4, 4.8, 6.15], [-252.1, -250.3, 4.8, 6.15], [-248.8, -247, 4.8, 6.15], [-244.9, -243.1, 4.8, 6.15],
    [-232.2, -230.8, 5.65, 6.35], [-225.6, -224.4, 5.65, 6.35], [-223.8, -222.6, 5.65, 6.35]]);
  wall(south, W, E, []);
  north(243.3, 244.1, FOOT, TOP, -0.05, 0, C.strip);

  // Entrance: a transom, door pulls, and the two lines of small letters, drawn as pale blocks.
  north(234.17, 237.98, 2.5, 2.6, 0.08, 0.2, C.frame);
  for (const u of [235.98, 236.17]) north(u - 0.025, u + 0.025, 1, 1.5, 0.05, 0.1, C.unit);
  [['FACILITIES DEVELOPMENT', 3.78], ['AND OPERATIONS', 3.5]].forEach(([line, y]) => [...line].forEach((c, k) => {
    if (c !== ' ') north(237.95 - 0.17 * k - 0.11, 237.95 - 0.17 * k, y, y + 0.19, -0.03, 0, C.letter); // reads from east to west
  }));

  // 2. Roof, thin pale edge, and the pale units on it.
  slope(W + T, E - T, 7.52, 7.2, 0.4, N + T, S - T, C.roof);
  north(W - 0.05, E + 0.05, TOP, 7.7, -0.05, 0.35, C.edge); south(W - 0.05, E + 0.05, TOP, 7.7, -0.05, 0.35, C.edge);
  west(N + 0.35, S - 0.35, TOP, 7.7, -0.05, 0.35, C.edge); east(N + 0.35, S - 0.35, TOP, 7.7, -0.05, 0.35, C.edge);
  box(236, 237.4, 7.2, 8.3, -252.6, -236.8, C.unit);
  box(231, 233.3, 7.2, 9, -242.5, -238.8, C.unit);

  // 3. Yard canopy: open, with a pale top, dark edge and beams, and posts set back to stay out of the map's yard lane.
  const V0 = -239.3, V1 = -219.9, OUT = 253.8, YP = 250.95;
  slope(E, OUT, 5.45, 4.92, 0.1, V0, V1, C.canopy);
  const beams = [0, 1, 2, 3, 4].map(k => V0 + 0.1 + (V1 - V0 - 0.2) * k / 4);
  for (const v of beams) slope(E, OUT - 0.1, 5.34, 4.82, 0.22, v - 0.08, v + 0.08, C.beam);
  box(OUT - 0.1, OUT + 0.04, 4.6, 4.9, V0 - 0.02, V1 + 0.02, C.beam);
  for (const v of beams) box(YP, YP + 0.15, FOOT, 4.85, v - 0.07, v + 0.07, C.beam);

  // 4. South end: low canopy on posts, and a machine behind a panelled fence.
  const [A0, A1, D] = [235.5, 243.9, -215.9];
  const SP = [A0 + 0.15, (A0 + A1) / 2, A1 - 0.15];
  box(A0, A1, 2.5, 2.62, S, D, C.canopy);
  box(A0 + 0.05, A1 - 0.05, 2.32, 2.5, D - 0.2, D - 0.08, C.beam);
  for (const u of SP) box(u - 0.06, u + 0.06, FOOT, 2.32, D - 0.21, D - 0.07, C.beam);
  box(230.9, 234, FOOT, 1.75, -217.7, -216.35, C.unit);
  box(230.84, 230.9, 0.6, 1.5, -217.5, -216.55, C.louvre);
  const FS = -216.05, FW = 229.4, FE = 237.2;
  box(FW, FE, 0.2, 1.85, FS - 0.03, FS + 0.03, C.fence);
  box(FW - 0.03, FW + 0.03, 0.2, 1.85, S, FS - 0.03, C.fence);
  box(FW - 0.05, FE, 1.85, 1.92, FS - 0.05, FS + 0.05, C.rail);
  box(FW - 0.05, FW + 0.05, 1.85, 1.92, S, FS - 0.05, C.rail);
  for (let k = 0; k <= 5; k++) { const u = FW + (FE - FW) * k / 5; box(u - 0.05, u + 0.05, FOOT, 1.85, FS - 0.05, FS + 0.05, C.rail); }
  for (const v of [S + 0.06, (S + FS) / 2]) box(FW - 0.05, FW + 0.05, FOOT, 1.85, v - 0.05, v + 0.05, C.rail);

  const at = (u, v) => [0.8585 * u + 0.5128 * v, 0.8585 * v - 0.5128 * u];
  const ring = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  const geo = mergeGeometries(parts, false), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = at(p.getX(i), p.getZ(i));
    p.setXYZ(i, x, p.getY(i) + building.base - 0.22, z);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.collide = [
    ring(W, E, N, S), ring(230.9, 234, -217.7, -216.35),
    [[FW - 0.05, S], [FW + 0.05, S], [FW + 0.05, FS - 0.05], [FE, FS - 0.05], [FE, FS + 0.05], [FW - 0.05, FS + 0.05]].map(([u, v]) => at(u, v)),
    ...beams.map(v => ring(YP, YP + 0.15, v - 0.07, v + 0.07)),
    ...SP.slice(1).map(u => ring(u - 0.06, u + 0.06, D - 0.21, D - 0.07)), // the first post stands in the fence line
  ];
  return mesh;
}
