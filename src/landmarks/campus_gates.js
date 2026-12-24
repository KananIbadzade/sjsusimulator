// landmarks/campus_gates.js: five campus gates of the same family as Boccardo Gate, one merged mesh each.
//   Lucas Gate: two towers on the lawn between the two walks at S 10th St and Paseo de San Carlos.
//   San José National Bank Gate: a tower with two side piers and bench walls, and five pillars along S 7th St.
//   Swenson Gate: two pylons at S 4th St, between Washington Square Hall and Yoshihiro Uchida Hall.
//   San Fernando Gate: one pillar with a stone ball, between Dudley Moorhead Hall and the Administration Building.
//   Boyce Gate: two towers at E San Fernando St, each with an arch to a side pier, at the north end of the 9th Street walk.
// Seen: Mapillary street and walk pictures (Lucas 15 Nov 2022 and 16 Oct 2023, Bank 10 Jan 2020, Swenson 1 Dec 2022) and a
// 2008 Wikimedia Commons photo of the Bank Gate, "Portal (2529552181)". Boyce Gate: a 2005 Wikimedia Commons photo from the
// street with its name on a pier, and Mapillary walk pictures of 15 Nov 2022. Its side toward the campus is inferred.
// Measured (2020 LiDAR): the place of every tower, pier and pillar, tower width, eave, roof and ball heights, banner height.
// Inferred: heights between the ground and the eave (from the photos, about 0.15 m), wall and bench depths, faces that no photo
// shows, lit windows at night. The south Lucas tower and the Swenson pylons have lettering that no picture shows clearly, so it
// is left out. The banner at Lucas Gate changes with events, so it is plain.
// Campus frame: u = east-north-east along the paseos, v = south-south-east along the numbered streets.
import { addBlockText } from './garage_kit.js';

const COS = 0.8585, SIN = 0.5128, S = 0, E = 1, N = 2, W = 3; // faces: S looks to +v, E to +u
const C = {
  stucco: '#ddd3c1', trim: '#ece5d8', joint: '#a0968a', dark: '#46433f', slit: '#2b2927', brick: '#94402f', concrete: '#c6c1b7',
  roof: '#5b5a55', glass: '#4c6270', tile: '#e0d6bf', green: '#3d6d5c', letters: '#857b6e', bronze: '#524c40', banner: '#28508f',
};
// Heights above the ground; `half` is half the width of the shaft.
const TOWER = { half: 1.1, brick: 1.17, sill: 1.33, slits: [2.55, 3.6, 4.65, 5.7], off: 0.33, lantern: 6.7, win: [0.42, 6.95, 8.05], frieze: 8.8, eave: 9.3, over: 1.42, apex: 10.4 };
const PYLON = { half: 0.71, brick: 1.4, sill: 1.58, slits: [3.35], off: 0, lantern: 4.2, win: [0.25, 4.45, 5.02], frieze: 5.5, eave: 5.8, over: 1, apex: 6.5 };

// Collects parts around (cu, cv) and returns the merged mesh. `solids` are [u0, v0, u1, v1] boxes or outlines of [u, v] points.
function gate({ THREE, heightAt, paint, mergeGeometries, material }, cu, cv, solids, build) {
  const world = (u, v) => [COS * u + SIN * v, -SIN * u + COS * v], y0 = heightAt(...world(cu, cv)), parts = [];
  const add = (g, col, glow = 0) => {
    const p = g.index ? g.toNonIndexed() : g;
    p.deleteAttribute('uv'); p.deleteAttribute('normal');
    parts.push(paint(p, col, glow));
  };
  // Everything of one pier: heights from its own ground, square boxes, and flat pieces on its four faces.
  const at = (u, v) => {
    const g = heightAt(...world(u, v)) - y0, put = (geo, col, glow) => add(geo.translate(u - cu, g, v - cv), col, glow);
    const sq = (half, a, b, col) => put(new THREE.BoxGeometry(half * 2, b - a, half * 2).translate(0, (a + b) / 2, 0), col);
    const face = (f, geo, off, col, glow) => put(geo.translate(0, 0, off).rotateY(f === W ? -Math.PI / 2 : f * Math.PI / 2), col, glow);
    const flat = (f, x0, x1, a, b, off, col, glow) => face(f, new THREE.PlaneGeometry(x1 - x0, b - a).translate((x0 + x1) / 2, (a + b) / 2, 0), off, col, glow);
    const text = (f, lines, y, h, off, maxW) => lines.forEach((t, i) => addBlockText(t, {
      sCenter: 0, yCenter: y - i * h * 1.45, letterH: h, maxW, emitRect: (x0, x1, a, b) => flat(f, x0, x1, a, b, off, C.letters) }));
    const medal = (f, y, off, k) => { // white and green diamond tiles in the brick
      const tile = (w, x, dy, o, col) => face(f, new THREE.PlaneGeometry(w * k, w * k).rotateZ(Math.PI / 4).translate(x * k, y + dy * k, 0), off + o, col);
      tile(0.3, 0, 0, 0.01, C.tile); tile(0.13, 0, 0, 0.02, C.green);
      for (const [x, dy] of [[0.27, 0], [-0.27, 0], [0, 0.27], [0, -0.27]]) tile(0.12, x, dy, 0.01, C.green);
    };
    const cone = (r, a, b, col) => put(new THREE.ConeGeometry(r * Math.SQRT2, b - a, 4).rotateY(Math.PI / 4).translate(0, (a + b) / 2, 0), col);
    return { put, sq, face, flat, text, medal, cone };
  };
  build(at);
  const geo = mergeGeometries(parts, false);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material), c = world(cu, cv);
  mesh.position.set(c[0], y0, c[1]);
  mesh.rotation.y = Math.atan2(SIN, COS);
  mesh.userData.collide = solids.map(s => (Array.isArray(s[0]) ? s : [[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]]).map(p => world(...p)));
  return mesh;
}
const around = (u, v, half) => [u - half, v - half, u + half, v + half];

// A square tower: brick foot, jointed shaft with slits, arched lantern windows, dark frieze, hipped metal roof.
function tower(THREE, p, d, plinth) {
  const { half: h, win: [w, w0, w1] } = d, bh = h + 0.07;
  p.sq(bh, -0.6, d.brick, C.brick);
  if (plinth) p.sq(bh + 0.14, -0.6, plinth, C.concrete);
  p.sq(bh + 0.02, d.brick, d.sill, C.trim);
  p.sq(h, d.sill, d.eave, C.stucco);
  for (const y of d.slits) for (const e of [-0.21, 0.21]) p.sq(h + 0.006, y + e - 0.014, y + e + 0.014, C.joint);
  p.sq(h + 0.03, d.lantern, d.lantern + 0.13, C.dark);
  p.sq(h + 0.012, w1 - 0.05, w1, C.dark);
  p.sq(h + 0.03, d.frieze, d.eave - 0.12, C.dark);
  p.sq(d.over, d.eave - 0.06, d.eave + 0.06, C.dark);
  p.cone(d.over - 0.01, d.eave + 0.06, d.apex, C.roof);
  for (const f of [S, E, N, W]) {
    p.medal(f, (d.brick + (plinth || 0)) / 2, bh, h);
    for (const y of d.slits) for (const x of d.off ? [-d.off, d.off] : [0]) p.flat(f, x - 0.065, x + 0.065, y - 0.2, y + 0.2, h + 0.02, C.slit);
    const arch = (r, off, col, glow) => { // a window with a flat arch, up to 0.62 of its half width high
      p.flat(f, -r, r, w0 - r + w, w1, off, col, glow);
      p.face(f, new THREE.CircleGeometry(r, 10, 0, Math.PI).scale(1, 0.62, 1).translate(0, w1, 0), off, col, glow);
    };
    arch(w + 0.05, h + 0.02, C.trim);
    arch(w, h + 0.03, C.glass, 0.85);
    p.flat(f, -0.02, 0.02, w0, w1 + w * 0.6, h + 0.04, C.dark);
    for (const y of [w0 + 0.25 * (w1 - w0), w1]) p.flat(f, -w, w, y - 0.02, y + 0.02, h + 0.04, C.dark);
  }
}

// A short pillar with a stone ball: the side piers and the row of the Bank Gate.
function pillar(THREE, p) {
  p.sq(0.61, -0.6, 1.13, C.brick);
  p.sq(0.63, 1.13, 1.3, C.trim);
  p.sq(0.55, 1.3, 3.5, C.stucco);
  for (const y of [2.39, 2.81, 3.25]) p.sq(0.556, y - 0.014, y + 0.014, C.joint);
  p.sq(0.56, 3.5, 3.67, C.dark);
  p.sq(0.65, 3.67, 3.87, C.trim);
  p.put(new THREE.SphereGeometry(0.4, 14, 10).translate(0, 4.25, 0), C.trim);
  for (const f of [S, E, N, W]) { p.medal(f, 0.56, 0.61, 0.8); p.flat(f, -0.065, 0.065, 2.41, 2.79, 0.57, C.slit); }
}

export function lucasGate(ctx) {
  const u = 303.2, vs = [84.95, 95.5];
  return gate(ctx, u, 90.2, vs.map(v => around(u, v, 1.31)), at => {
    const [n, s] = vs.map(v => at(u, v));
    for (const p of [n, s]) tower(ctx.THREE, p, TOWER, 0.16);
    n.text(E, ['SAN JOSE STATE', 'UNIVERSITY'], 2.02, 0.17, 1.12, 1.8);
    n.flat(N, -0.2, 0.2, 1.62, 2.05, 1.12, C.bronze);
    const mid = at(u, 90.2), { BoxGeometry } = ctx.THREE; // the banner on two cables, high above the heads
    mid.put(new BoxGeometry(0.03, 0.8, 6.4).translate(0, 5.65, 0), C.banner);
    for (const y of [5.24, 6.06]) mid.put(new BoxGeometry(0.02, 0.02, 8.4).translate(0, y, 0), C.dark);
  });
}

export function bankGate(ctx) {
  const T = [20.4, 259.1], EAST = [25.2, 259.6], NORTH = [19.9, 254.4], ROW = [254.4, 245.6, 236.8, 228, 214.9].map(v => [15.4, v]);
  // The tower, the two walls with their benches and the two piers block as one outline.
  const block = [[19.2, 253.8], [20.5, 253.8], [20.5, 255], [20.25, 255], [20.25, 257.9], [21.6, 257.9], [21.6, 259.25], [24.6, 259.25], [24.6, 259], [25.8, 259], [25.8, 260.3], [19.2, 260.3]];
  return gate(ctx, 18, 245, [block, ...ROW.map(([u, v]) => around(u, v, 0.63))], at => {
    const { THREE } = ctx, { Shape, Path, Vector2, ExtrudeGeometry, BoxGeometry } = THREE, t = at(...T);
    tower(THREE, t, TOWER);
    t.text(S, ['SAN JOSE STATE', 'UNIVERSITY'], 2.02, 0.17, 1.12, 1.8);
    t.flat(W, -0.2, 0.2, 1.62, 2.05, 1.12, C.bronze);
    for (const [q, f] of [[EAST, S], [NORTH, W]]) { const p = at(...q); pillar(THREE, p); p.text(f, ['SAN JOSE', 'NATIONAL', 'BANK', 'GATE'], 2.12, 0.12, 0.57, 0.8); }
    for (const q of ROW) { const p = at(...q); pillar(THREE, p); p.sq(0.8, -0.6, 0.04, C.concrete); p.flat(W, -0.12, 0.12, 1.75, 2.05, 0.57, C.bronze); }
    // Walls with a flat arch over a bench, 3.2 m long, the bench on the street side.
    for (const [u, v, f] of [[23.05, 259.5, S], [20, 256.45, W]]) {
      const p = at(u, v), L = 1.62, wall = new Shape([[-L, -0.6], [L, -0.6], [L, 2.45], [-L, 2.45]].map(q => new Vector2(...q)));
      const hole = new Path().moveTo(-1.25, 0.8); hole.lineTo(1.25, 0.8); hole.lineTo(1.25, 1.5); hole.absellipse(0, 1.5, 1.25, 0.36, 0, Math.PI, false);
      wall.holes.push(hole);
      p.face(f, new ExtrudeGeometry(wall, { depth: 0.5, bevelEnabled: false, curveSegments: 10 }), -0.25, C.stucco);
      p.face(f, new BoxGeometry(L * 2, 0.12, 0.6).translate(0, 2.5, 0), 0, C.trim);
      p.face(f, new BoxGeometry(L * 2, 0.96, 0.3).translate(0, -0.12, 0), 0.35, C.brick);
      p.face(f, new BoxGeometry(L * 2, 0.1, 0.52).translate(0, 0.41, 0), 0.5, C.trim);
      const back = new Shape([[0, 0.46], [0.26, 0.46], [0, 0.82]].map(q => new Vector2(...q))); // sloped back
      p.face(f, new ExtrudeGeometry(back, { depth: L * 2, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(L, 0, 0), 0.25, C.trim);
    }
  });
}

export function swensonGate(ctx) {
  const u = -314.4, vs = [-21.3, -15.15];
  return gate(ctx, u, -18.2, vs.map(v => around(u, v, 0.92)), at => {
    const [n, s] = vs.map(v => at(u, v));
    for (const p of [n, s]) tower(ctx.THREE, p, PYLON, 0.23);
    n.flat(S, -0.16, 0.16, 1.92, 2.32, 0.73, C.bronze);
  });
}

export function fernandoGate(ctx) { // seen: a street level picture of 2026; the place and the height, 4.8 m, are from the LiDAR
  const u = -89, v = -258;
  return gate(ctx, u, v, [around(u, v, 0.7)], at => { const p = at(u, v); pillar(ctx.THREE, p); p.sq(0.72, -0.6, 0.16, C.concrete); p.flat(N, -0.17, 0.17, 1.75, 2.15, 0.57, C.bronze); });
}

export function boyceGate(ctx) {
  const v = -252.3, us = [209.75, 219.9], side = 3.15, { Shape, Vector2, ExtrudeGeometry, SphereGeometry } = ctx.THREE;
  const T = { half: 0.64, brick: 1.27, sill: 1.43, slits: [2.75, 3.75], off: 0, lantern: 4.6, win: [0.24, 4.9, 5.42], frieze: 5.85, eave: 6.2, over: 0.9, apex: 6.9 };
  return gate(ctx, 214.8, v, us.flatMap((u, i) => [around(u, v, 0.85), around(u + (i ? side : -side), v, 0.68)]), at => {
    us.forEach((u, i) => {
      const t = at(u, v), s = i ? 1 : -1, p = at(u + s * side, v);
      tower(ctx.THREE, t, T, 0.2);
      t.text(N, ['SAN JOSE', 'STATE', 'UNIVERSITY'], 2.3, 0.13, 0.66, 1.1);
      // the side pier with its stone ball
      p.sq(0.67, -0.6, 0.2, C.concrete); p.sq(0.56, 0.2, 1.27, C.brick); p.sq(0.58, 1.27, 1.43, C.trim); p.sq(0.5, 1.43, 3.75, C.stucco);
      for (const y of [2.54, 2.96, 3.54]) p.sq(0.506, y - 0.014, y + 0.014, C.joint);
      p.sq(0.53, 3.75, 3.9, C.dark); p.sq(0.62, 3.9, 4.08, C.trim); p.put(new SphereGeometry(0.4, 14, 10).translate(0, 4.44, 0), C.trim);
      for (const f of [S, E, N, W]) { p.medal(f, 0.73, 0.56, 0.7); p.flat(f, -0.065, 0.065, 2.56, 2.94, 0.52, C.slit); }
      if (i) p.text(N, ['BOYCE', 'GATE'], 2.2, 0.13, 0.52, 0.8);
      // the arch between them, with a top that falls from the tower to the pier
      const a = 0.6, b = side - 0.46, soffit = [], top = [];
      for (let k = 0; k <= 10; k++) {
        const x = a + (b - a) * k / 10, c = (2 * k / 10 - 1) ** 2, y = 4.55 - 0.85 * (k / 10) ** 0.8;
        soffit.push(new Vector2(s * x, 2.92 - 0.36 * c)); top.unshift([s * x, y]);
      }
      const wall = (pts, d, col) => t.put(new ExtrudeGeometry(new Shape(pts), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), col);
      wall([...soffit, ...top.map(q => new Vector2(...q))], 0.7, C.stucco);
      wall([...top.map(q => new Vector2(...q)), ...top.map(([x, y]) => new Vector2(x, y + 0.12)).reverse()], 0.8, C.trim);
    });
    at(us[0], v).flat(E, -0.16, 0.16, 1.95, 2.35, 0.66, C.bronze);
    const mid = at(214.8, v), { BoxGeometry } = ctx.THREE; // the banner on two cables, high above the heads
    mid.put(new BoxGeometry(6.4, 0.85, 0.03).translate(0, 3.95, 0), C.banner);
    for (const y of [3.51, 4.39]) mid.put(new BoxGeometry(9, 0.02, 0.02).translate(0, y, 0), C.dark);
  });
}
