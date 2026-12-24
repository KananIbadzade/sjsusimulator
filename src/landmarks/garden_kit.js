// landmarks/garden_kit.js: plants, floors and furniture for an outdoor place, drawn with the tools of place_kit.js. All places are
// given in the metres of the place, on its ground.
//   sheet([a, b, c, d], color, lift, size)    a floor with four corners in pieces of `size` metres, so that it follows the ground
//   dome(u, v, r, h, color, lift)             a round shrub
//   hedge(u0, u1, v0, v1, h, side, top)       clipped, in stretches that follow the ground; people cannot walk through
//   tuft(u, v, r, h, colors, n)               long narrow leaves out of one point
//   bench(u, v, look, colors)                 wood on black iron; look is the way it faces along v, 1 or -1
//   table(u, v, colors, cloth)                a round table with four seats; with `cloth` it has an umbrella
//   armLamp(u, v, du, dv, color)              a square post with a lamp on a short arm
//   post(u, v, r, h, color)                   a bollard
// rnd() and pick(list) draw from the random stream of the place, the same for every visitor.
export const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

export function gardenKit(THREE, { ground, add, quad, solid, block, box, kit }, seed) {
  const UP = [0, 1, 0], rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
  const sheet = ([a, b, c, d], color, lift = 0.082, size = 1.5) => {
    const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), n = Math.ceil(Math.max(len(a, b), len(d, c)) / size), m = Math.ceil(Math.max(len(a, d), len(b, c)) / size), out = [];
    const p = (i, j) => { const s = i / n, t = j / m, q = h => (a[h] + (b[h] - a[h]) * s) * (1 - t) + (d[h] + (c[h] - d[h]) * s) * t; return [q(0), ground(q(0), q(1)) + lift, q(1)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out.push(...quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)));
    add(out, color, UP);
  };
  const dome = (u, v, r, h, color, lift = 0.05) => solid(new THREE.SphereGeometry(r, 7, 2, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, h / r, 1).translate(u, ground(u, v) + lift, v), color);
  const hedge = (u0, u1, v0, v1, h, side, top) => {
    const alongV = v1 - v0 > u1 - u0, L = alongV ? v1 - v0 : u1 - u0, n = Math.ceil(L / 3);
    for (let i = 0; i < n; i++) {
      const a = L * i / n, b = L * (i + 1) / n, r = alongV ? rect(u0, u1, v0 + a, v0 + b) : rect(u0 + a, u0 + b, v0, v1), y = ground((r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2) + h + (rnd() - 0.5) * 0.08;
      block(r, y, side); add(quad(...r.map(([p, q]) => [p, y + 0.012, q])), top, UP);
    }
  };
  const tuft = (u, v, r, h, colors, n = 12, lift = 0) => {
    const y = ground(u, v) + lift, out = colors.map(() => []);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + u, c = Math.cos(a), s = Math.sin(a), w = 0.05, f = 0.6 + 0.4 * rnd(); out[i % colors.length].push([[u - s * w, y, v + c * w], [u + c * r * f, y + h * (1.2 - f * 0.5), v + s * r * f], [u + s * w, y, v - c * w]]); }
    out.forEach((t, i) => { add(t, colors[i], UP); add(t, colors[i], [0, -1, 0]); });
  };
  const bench = (u, v, look, { wood, iron }) => {
    const y = ground(u, v) + 0.05, put = (dv, w, d, p, q, color, du = 0) => box(u + du, v + look * dv, w, d, y + p, y + q, color);
    for (let i = 0; i < 4; i++) put(0.2 - i * 0.13, 1.85, 0.115, 0.4, 0.45, wood);
    for (let i = 0; i < 3; i++) put(-0.28 - i * 0.03, 1.85, 0.045, 0.53 + i * 0.13, 0.645 + i * 0.13, wood);
    for (const e of [-0.86, 0.86]) { put(0.2, 0.06, 0.06, -0.1, 0.64, iron, e); put(-0.33, 0.06, 0.07, -0.1, 0.94, iron, e); put(-0.06, 0.07, 0.6, 0.62, 0.67, iron, e); }
    kit.prism(rect(u - 0.95, u + 0.95, v - 0.4, v + 0.4), y - 0.5, y + 0.47);
  };
  const table = (u, v, { top, seat, leg }, cloth, y = ground(u, v) + 0.05, back = false, turn = 0.5, reach = 0.98) => {
    solid(new THREE.CylinderGeometry(0.61, 0.61, 0.05, 10).translate(u, y + 0.74, v), top); solid(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 6).translate(u, y + 0.37, v), leg);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + turn, c = Math.cos(a), s = Math.sin(a), put = (w, h, d, out, up, col) => solid(new THREE.BoxGeometry(w, h, d).rotateY(-a).translate(u + c * out, y + up, v + s * out), col);
      put(0.42, 0.05, 0.44, reach, 0.435, seat); put(0.05, 0.43, 0.05, reach, 0.21, leg);
      if (back) put(0.04, 0.42, 0.44, reach + 0.22, 0.67, seat); else put(reach, 0.05, 0.05, reach / 2, 0.08, leg);
    }
    if (cloth) { solid(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 5).translate(u, y + 1.53, v), leg); solid(new THREE.ConeGeometry(1.38, 0.44, 8).translate(u, y + 2.32, v), cloth); solid(new THREE.CircleGeometry(1.38, 8).rotateX(Math.PI / 2).translate(u, y + 2.1, v), cloth); }
    kit.wall(u - 0.42, u + 0.42, v - 0.42, v + 0.42, -2, y + 0.76);
  };
  const post = (u, v, r, h, color) => { const y = ground(u, v); solid(new THREE.CylinderGeometry(r, r, h + 0.2, 8).translate(u, y + h / 2 - 0.1, v), color); kit.wall(u - r, u + r, v - r, v + r, -2, y + h); };
  const armLamp = (u, v, du, dv, color) => {
    const y = ground(u, v);
    box(u, v, 0.13, 0.13, y - 0.2, y + 4, color); box(u + du * 0.4, v + dv * 0.4, 0.2 + Math.abs(du) * 0.8, 0.2 + Math.abs(dv) * 0.8, y + 4, y + 4.1, color);
    kit.wall(u - 0.12, u + 0.12, v - 0.12, v + 0.12, -2, y + 4);
  };
  return { rnd, pick, sheet, dome, hedge, tuft, bench, table, post, armLamp };
}
