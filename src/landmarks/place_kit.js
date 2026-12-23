// landmarks/place_kit.js: drawing tools for an outdoor place (places.js) that lies on uneven ground.
// Everything is given in the place's own metres: u and v along the ground, y up from y0, the ground at the origin.
//   add(triangles, color, out)                 triangles of [u, y, v], each turned so that it faces `out`
//   solid(geometry, color, glow)               any three.js geometry
//   lay(ring, color, lift)                     a flat shape that follows the ground, `lift` above it
//   line(a, b, width, color, lift, skip)       a strip that follows the ground, left out where skip(u, v) is true
//   block(ring, top, color, { walk, foot })    a solid with a flat top; people stand on it, or walk through if walk is false
//   box(u, v, du, dv, y0, y1, color)           a box around (u, v), with nothing to bump into
//   lamp(u, v, height)                         a lamp post that shines at night
// Layers on the ground need lifts at least 1 cm apart. paths_geom.js draws the edge of a paving 4.5 cm above the ground, so
// lines near an edge lie higher than that. `kit` is the walk_kit of the place; finish() returns the group.
import { walkKit } from './walk_kit.js';

export function placeKit({ THREE, heightAt, paint, mergeGeometries, material }, at, turn) {
  const [ox, oz] = at(0, 0), y0 = heightAt(ox, oz), parts = [], kit = walkKit();
  const ground = (u, v) => heightAt(...at(u, v)) - y0;
  const V = p => new THREE.Vector3(...p), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), UP = [0, 1, 0];
  const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];

  function add(triangles, color, out, glow = 0) {
    if (!triangles.length) return;
    const pos = [];
    for (let [a, b, c] of triangles) {
      if (e1.subVectors(V(b), V(a)).cross(e2.subVectors(V(c), V(a))).dot(V(out)) < 0) [b, c] = [c, b];
      pos.push(...a, ...b, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    parts.push(paint(g, color, glow));
  }
  function solid(geometry, color, glow = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    parts.push(paint(g, color, glow));
  }
  function fill(ring, holes = []) { // triangles of a flat outline, as pairs
    const all = [ring, ...holes].flat(), flat = r => r.map(p => new THREE.Vector2(...p));
    return THREE.ShapeUtils.triangulateShape(flat(ring), holes.map(flat)).map(t => t.map(i => all[i]));
  }
  function lay(ring, color, lift) { // cut until no side is longer than 1.5 m, so that it follows the ground
    const over = typeof lift === 'function' ? lift : () => lift, out = [];
    const cut = t => {
      const k = t.map((p, i) => Math.hypot(p[0] - t[(i + 1) % 3][0], p[1] - t[(i + 1) % 3][1])), i = k.indexOf(Math.max(...k));
      if (k[i] < 1.5) return out.push(t.map(([u, v]) => [u, ground(u, v) + over(u, v), v]));
      const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      cut([a, m, c]); cut([m, b, c]);
    };
    fill(ring).forEach(cut);
    add(out, color, UP);
  }
  function line(a, b, width, color, lift, skip) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.7), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L, w = width / 2, out = [];
    const p = (t, s) => { const u = a[0] + du * L * t - dv * s, v = a[1] + dv * L * t + du * s; return [u, ground(u, v) + lift, v]; };
    for (let k = 0; k < n; k++) if (!skip?.(a[0] + du * L * (k + 0.5) / n, a[1] + dv * L * (k + 0.5) / n)) out.push(...quad(p(k / n, -w), p((k + 1) / n, -w), p((k + 1) / n, w), p(k / n, w)));
    add(out, color, UP);
  }
  function block(ring, top, color, { walk = true, foot = -0.7 } = {}) {
    const turnOf = Math.sign(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0));
    add(fill(ring).map(t => t.map(([u, v]) => [u, top, v])), color, UP);
    ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; add(quad([a, foot, b], [c, foot, d], [c, top, d], [a, top, b]), color, [(d - b) * turnOf, 0, (a - c) * turnOf]); });
    if (walk) kit.prism(ring, foot, top);
  }
  const box = (u, v, du, dv, yb, yt, color) => solid(new THREE.BoxGeometry(du, yt - yb, dv).translate(u, (yb + yt) / 2, v), color);
  function lamp(u, v, height = 4.5) {
    const y = ground(u, v), tube = (from, r1, r0, h, color, glow) => solid(new THREE.CylinderGeometry(r1, r0, h, 8).translate(u, y + from + h / 2, v), color, glow);
    tube(-0.1, 0.14, 0.2, 0.6, '#2f373b'); tube(0.5, 0.05, 0.08, height - 0.9, '#2f373b'); tube(height - 0.4, 0.25, 0.16, 0.4, '#fff2ca', 1); tube(height, 0.05, 0.33, 0.2, '#2f373b');
    kit.wall(u - 0.14, u + 0.14, v - 0.14, v + 0.14, -1, y + height);
  }
  function finish(floorAt) {
    const group = new THREE.Group();
    group.position.set(ox, y0, oz);
    group.rotation.y = turn;
    group.add(new THREE.Mesh(mergeGeometries(parts), material));
    if (floorAt) group.userData.floorAt = floorAt;
    kit.install(group);
    return group;
  }
  return { y0, ground, add, quad, solid, fill, lay, line, block, box, lamp, kit, finish };
}
export const circle = (u, v, r, n, from = 0, to = Math.PI * 2) => Array.from({ length: n }, (_, k) => { const a = from + (to - from) * k / (to - from > 6.28 ? n : n - 1); return [u + r * Math.cos(a), v + r * Math.sin(a)]; });
