// landmarks/walk_kit.js: walkable stairs, ramps, landings and the walls beside them, for any landmark.
// List the parts in the landmark's own (u, v, y) frame, then call install(mesh): it sets the player hooks in mesh.userData
// and returns the function from (u, v) to world [x, z].
//   box(u0, u1, v0, v1, yb, yt)          solid block; the player can stand on its top
//   wall(u0, u1, v0, v1, yb, yt)         solid block that nobody stands on (walls, railings)
//   prism([[u, v], ...], yb, yt)         box with any outline
//   ramp(u0, u1, v0, v1, ya, yd, axis, { rise, deep })   floor from ya at the low u (or v) to yd at the high one.
//        rise: riser height, for stairs: the player then follows the middle of the steps.
//        deep: thickness of a flight or deck that is open underneath. Without it, the part is solid down to the ground.
// A part blocks the player when its top is out of reach: more than STEP above the feet, or REACH on a ramp or stair.
import { inside, closest } from '../geom.js';

const STEP = 0.6, REACH = 0.9, HEAD = 1.8, DOWN = -50;

export function walkKit() {
  const parts = [];
  const add = (u0, u1, v0, v1, yb, ya, yd, more) =>
    parts.push({ u0: Math.min(u0, u1), u1: Math.max(u0, u1), v0: Math.min(v0, v1), v1: Math.max(v0, v1), yb, ya, yd, lift: 0, reach: STEP, floor: true, ...more });
  const kit = {
    box: (u0, u1, v0, v1, yb, yt) => add(u0, u1, v0, v1, yb, yt, yt),
    wall: (u0, u1, v0, v1, yb, yt) => add(u0, u1, v0, v1, yb, yt, yt, { floor: false }),
    prism(ring, yb, yt) {
      const U = ring.map(p => p[0]), V = ring.map(p => p[1]);
      add(Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V), yb, yt, yt, { ring });
    },
    ramp: (u0, u1, v0, v1, ya, yd, axis = 'u', { rise = 0, deep = 0 } = {}) =>
      add(u0, u1, v0, v1, DOWN, ya, yd, { alongV: axis === 'v', lift: rise / 2, deep, reach: REACH }),
    install,
  };
  const over = (s, u, v) => u >= s.u0 && u <= s.u1 && v >= s.v0 && v <= s.v1 && (!s.ring || inside([s.ring], u, v));
  const topAt = (s, u, v) => {
    if (s.ya === s.yd) return s.ya;
    const t = s.alongV ? (v - s.v0) / (s.v1 - s.v0) : (u - s.u0) / (s.u1 - s.u0);
    return Math.min(Math.max(s.ya, s.yd), s.ya + (s.yd - s.ya) * t + s.lift);
  };
  const underAt = (s, u, v) => (s.deep ? topAt(s, u, v) - s.lift - s.deep : s.yb);

  // The part of a block that stops a player with feet at y: all of it, or the stretch of a slope that is too high to
  // step on and too low to walk under. Null when nothing does.
  function blocking(s, y) {
    if (s.ya === s.yd) return y < s.ya - s.reach && y + HEAD > (s.deep ? s.ya - s.deep : s.yb) ? s : null;
    const at = h => (h - s.ya) / (s.yd - s.ya), end = s.yd > s.ya ? 1 : 0;
    const a = at(y + s.reach), b = s.deep ? at(y + HEAD + s.deep) : end;
    const t0 = Math.max(0, Math.min(a, b)), t1 = Math.min(1, Math.max(a, b));
    if (t0 >= t1 || (end ? a > b : a < b)) return null;
    return s.alongV ? { u0: s.u0, u1: s.u1, v0: s.v0 + (s.v1 - s.v0) * t0, v1: s.v0 + (s.v1 - s.v0) * t1 }
      : { u0: s.u0 + (s.u1 - s.u0) * t0, u1: s.u0 + (s.u1 - s.u0) * t1, v0: s.v0, v1: s.v1 };
  }
  function push(p, y, r) { // moves p = [u, v] out of every block, each time by the shortest way
    for (const s of parts) {
      if (p[0] < s.u0 - r || p[0] > s.u1 + r || p[1] < s.v0 - r || p[1] > s.v1 + r) continue;
      const b = blocking(s, y);
      if (!b) continue;
      let q, within;
      if (s.ring) {
        within = inside([s.ring], ...p);
        s.ring.forEach((a, i) => { const c = closest(...p, ...a, ...s.ring[(i + 1) % s.ring.length]); if (!q || c[2] < q[2]) q = c; });
      } else {
        q = [Math.min(b.u1, Math.max(b.u0, p[0])), Math.min(b.v1, Math.max(b.v0, p[1]))];
        within = q[0] === p[0] && q[1] === p[1];
        if (within) {
          const d = [p[0] - b.u0, b.u1 - p[0], p[1] - b.v0, b.v1 - p[1]], k = d.indexOf(Math.min(...d));
          q[k >> 1] = [b.u0, b.u1, b.v0, b.v1][k];
          p[k >> 1] = q[k >> 1] + (k % 2 ? r : -r);
          continue;
        }
      }
      const du = p[0] - q[0], dv = p[1] - q[1], d = Math.hypot(du, dv);
      if ((!within && d >= r) || !d) continue;
      const k = (within ? -r : r) / d;
      p[0] = q[0] + du * k; p[1] = q[1] + dv * k;
    }
  }

  // uv, xz: the frame, world to local and back. Without them the mesh's own position and turn are used.
  function install(mesh, { uv, xz, y0 = mesh.position.y } = {}) {
    const c = Math.cos(mesh.rotation.y), n = Math.sin(mesh.rotation.y), { x: ox, z: oz } = mesh.position;
    uv ??= (x, z) => [(x - ox) * c - (z - oz) * n, (x - ox) * n + (z - oz) * c];
    xz ??= (u, v) => [ox + u * c + v * n, oz - u * n + v * c];
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const s of parts) for (const u of [s.u0, s.u1]) for (const v of [s.v0, s.v1]) {
      const [x, z] = xz(u, v);
      x0 = Math.min(x0, x - 1); x1 = Math.max(x1, x + 1); z0 = Math.min(z0, z - 1); z1 = Math.max(z1, z + 1);
    }
    const far = (x, z) => x < x0 || x > x1 || z < z0 || z > z1; // most calls end here
    const old = { ...mesh.userData };                          // hooks the builder set itself stay in use
    let last = null;
    mesh.userData.floorAt = (x, z, y) => {
      let h = old.floorAt ? old.floorAt(x, z, y) : -Infinity;
      if (far(x, z)) return h;
      const [u, v] = uv(x, z);
      for (const s of parts) {
        if (!s.floor || !over(s, u, v)) continue;
        const t = topAt(s, u, v);
        if (y === undefined ? !s.deep : t <= y - y0 + s.reach) h = Math.max(h, y0 + t);
      }
      return h;
    };
    mesh.userData.ceilAt = (x, z, y) => {
      let h = old.ceilAt ? old.ceilAt(x, z, y) : Infinity;
      if (far(x, z)) return h;
      const [u, v] = uv(x, z);
      for (const s of parts) if (over(s, u, v)) { const t = y0 + underAt(s, u, v); if (t > y + STEP) h = Math.min(h, t); }
      return h;
    };
    mesh.userData.roofed = (x, y, z) => {
      if (old.roofed?.(x, y, z)) return true;
      if (far(x, z)) return false;
      const [u, v] = uv(x, z);
      return parts.some(s => s.u1 - s.u0 > 0.35 && s.v1 - s.v0 > 0.35 && over(s, u, v) && y - y0 < topAt(s, u, v) && y - y0 > underAt(s, u, v));
    };
    mesh.userData.resolveCollision = (pos, r) => {
      old.resolveCollision?.(pos, r);
      if (far(pos.x, pos.z)) { last = null; return; }
      const to = uv(pos.x, pos.z), gone = last ? Math.hypot(to[0] - last[0], to[1] - last[1]) : 0;
      // Short sub-steps from the last place, so that a fast rider cannot jump through a railing.
      const k = gone > 0.3 && gone < 2.5 ? Math.ceil(gone / 0.3) : 1, p = k > 1 ? last : [...to];
      const du = (to[0] - p[0]) / k, dv = (to[1] - p[1]) / k;
      for (let i = 0; i < k; i++) { p[0] += du; p[1] += dv; push(p, pos.y - y0, r); }
      last = p;
      if (p[0] !== to[0] || p[1] !== to[1]) [pos.x, pos.z] = xz(...p);
    };
    return xz;
  }
  return kit;
}
