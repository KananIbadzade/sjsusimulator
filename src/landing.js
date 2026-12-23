// landing.js: where the player arrives after a click on the map: open ground, outside every building and collider, not in
// a pool, under a ramp, on a roof or in a tree, with room for the camera behind.
import { toPts, inside, closest, centroid, Grid } from './geom.js';
import { DOORS } from './sjsu_places.js';

const CLEAR = 0.9;                  // metres to any wall or fence
const VIEW = 4.5, PITCH = -0.18;    // the camera of a walking player
const DECK = 4;                     // a floor higher than this over the ground is a roof or an upper level
const YARD = [[44, 119.5, 151.8, 181.4], [119.5, 156.6, 98, 181.4]]; // the walled SRAC pool yard, campus grid u0, u1, v0, v1
const grid2 = (x, z) => [0.8585 * x - 0.5128 * z, 0.5128 * x + 0.8585 * z];

export function createLanding({ data, field, buildings, floorAt, ceilAt, roofed, resolveCollision, trees, streets, pools }) {
  const { heightAt } = field, water = data.areas.filter(a => a.k === 'water').map(a => a.rings.map(toPts));
  let ways = null; // built at the first click: { a, b, w, road } in 32 m cells
  const waysNear = ([x0, z0, x1, z1], reach) => {
    if (!ways) {
      ways = new Grid(32);
      for (const { k, w, p } of data.paths) if (k !== 'steps') for (let i = 2; i < p.length; i += 2) {
        const [ax, az, bx, bz] = p.slice(i - 2, i + 2);
        ways.add({ s: [ax, az, bx, bz], w, road: k === 'road' }, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz));
      }
    }
    const out = new Set();
    for (let x = x0 - reach; x < x1 + reach + 32; x += 32) for (let z = z0 - reach; z < z1 + reach + 32; z += 32) for (const s of ways.at(x, z)) out.add(s);
    return [...out];
  };
  const onRoad = (x, z) => streets?.find(x, z)?.kind === 'road' || waysNear([x, z, x, z], 16).some(({ s, w, road }) => road && closest(x, z, ...s)[2] < (w / 2 + 0.5) ** 2);
  const inBuilding = (x, z) => buildings.grid.at(x, z).some(b => inside(b.rings, x, z));
  const toWall = (r, x, z) => Math.sqrt(Math.min(...r.map((p, i) => closest(x, z, ...p, ...r[(i + 1) % r.length])[2])));
  const floor = (x, z, y = heightAt(x, z) + 0.5) => Math.max(heightAt(x, z), floorAt?.(x, z, y) ?? -Infinity);

  const inYard = (x, z) => { const [u, v] = grid2(x, z); return YARD.some(([u0, u1, v0, v1]) => u > u0 && u < u1 && v > v0 && v < v1); };

  function open(x, z) {
    if (x < field.x0 + 20 || z < field.z0 + 20 || x > field.x0 + field.W - 20 || z > field.z0 + field.D - 20) return false;
    if (pools?.floorAt(x, z) != null || water.some(r => inside(r, x, z))) return false;
    for (const [a, b] of [[0, 0], [CLEAR, 0], [-CLEAR, 0], [0, CLEAR], [0, -CLEAR]]) for (const rec of buildings.grid.at(x + a, z + b)) {
      for (const rings of [rec.rings, rec.collide || []]) {
        if (inside(rings, x, z) || rings.some(r => toWall(r, x, z) < CLEAR)) return false;
      }
    }
    const y = floor(x, z), pos = { x, y, z };
    if (y > heightAt(x, z) + DECK || (ceilAt?.(x, z, y) ?? Infinity) < y + 2.5 || trees?.nearCount(x, z, 1.2)) return false;
    for (const [a, b] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) if (Math.abs(floor(x + a, z + b) - y) > 0.45) return false; // an edge
    resolveCollision?.(pos, CLEAR);
    return pos.x === x && pos.z === z;
  }

  // Free metres behind the player for a camera that looks along yaw (the same test as in player.js).
  function room(x, y, z, yaw) {
    const dx = Math.sin(yaw) * Math.cos(PITCH), dy = -Math.sin(PITCH), dz = Math.cos(yaw) * Math.cos(PITCH);
    for (let t = 0.3; t <= VIEW; t += 0.25) {
      const px = x + dx * t, py = y + 1.62 + dy * t, pz = z + dz * t;
      if (py < floor(px, pz, py) + 0.25 || roofed?.(px, py, pz)
        || buildings.grid.at(px, pz).some(b => py < b.top + 0.7 && py > b.base - 3 && inside(b.collide || b.rings, px, pz))) return t;
    }
    return VIEW;
  }
  function stand(x, z, yaw) {
    if (!open(x, z)) return null;
    const y = floor(x, z);
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, Math.PI]) if (room(x, y, z, yaw + turn) === VIEW) return { x, y, z, yaw: yaw + turn };
    return null;
  }

  // The nearest good place to a point, on the same side of the pool yard's walls.
  function near(x, z, yaw = 0) {
    x = Math.min(field.x0 + field.W - 21, Math.max(field.x0 + 21, x)); z = Math.min(field.z0 + field.D - 21, Math.max(field.z0 + 21, z));
    const yard = inYard(x, z);
    for (let r = 0; r < 160; r += r < 20 ? 1 : 3) for (let k = 0, n = Math.max(1, Math.round(r * 2)); k < n; k++) {
      const a = k / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      const spot = inYard(px, pz) === yard && stand(px, pz, yaw);
      if (spot) return spot;
    }
    return null;
  }

  // In front of a building, looking at it: beside the outline point that is nearest to a walk (or to a street, where the
  // map has no walk), and off the road where possible.
  function beside(rec) {
    if (DOORS[rec.id]) {
      const [x, z] = DOORS[rec.id], [cx, cz] = centroid(rec.rings[0]);
      return near(x, z, Math.atan2(x - cx, z - cz));
    }
    const ring = rec.rings[0], around = waysNear(rec.box, 40), walks = around.filter(s => !s.road), points = [];
    ring.forEach(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const to = list => list.reduce((d, { s, w }) => Math.min(d, Math.sqrt(closest(x, z, ...s)[2]) - w / 2), Infinity);
        points.push({ x, z, nx: (bz - az) / L, nz: -(bx - ax) / L, d: Math.min(to(walks), 40 + to(around)) });
      }
    });
    points.sort((a, b) => a.d - b.d);
    // First with 6 m free on both sides, so that nobody arrives in a corner; then without; then on the road.
    for (const [wide, road] of [[true, false], [false, false], [false, true]]) for (const { x, z, nx, nz, d } of points) {
      if (wide && d > points[0].d + 12) break;
      for (const out of [8, 6, 4.5, 3, 2]) {
        const px = x + nx * out, pz = z + nz * out;
        if ((wide && (out < 6 || [-6, -3, 3, 6].some(s => inBuilding(px + nz * s, pz - nx * s)))) || (!road && onRoad(px, pz)) || inYard(px, pz)) continue;
        let clear = true;
        for (let t = 0.5; t < out && clear; t++) clear = !inBuilding(x + nx * t, z + nz * t);
        // another named building is nearer: the banner would show the wrong name
        if (wide && [[0, 0], [out, 0], [-out, 0], [0, out], [0, -out]].some(([a, b]) => buildings.grid.at(px + a, pz + b).some(o => o !== rec && o.name && toWall(o.rings[0], px, pz) < out + 1))) continue;
        const spot = clear && stand(px, pz, Math.atan2(nx, nz));
        if (spot) return spot;
      }
    }
    return near(points[0].x, points[0].z);
  }

  return { near, beside, open };
}
