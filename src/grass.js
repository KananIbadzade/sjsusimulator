// grass.js: instanced grass tufts on the lawns near the camera.
//
// One InstancedMesh, refilled when the camera has moved a few metres. Tufts come from 6 m cells around the camera:
// each cell seeds its own clumps (a few clump centres with tufts around them, so lawns read as clumps with ground
// between, never an even carpet), keeps only the tufts that stand on open lawn, and caches them. Tufts shrink to
// nothing toward the edge of the radius, so there is no line where grass starts.
//
// A tuft stands only where the ground is open: not blocked by ground.js (roads, paths, paving, plazas, pitches,
// water, with a 0.7 m margin so no blade pokes through a strip edge), not inside or within 1.1 m of a building (the
// concrete aprons), not under a raised landmark floor, and not where a landmark has low geometry of its own (a
// fountain rim, a planter, a seating circle). That last test uses a 0.5 m mask rasterised once from every landmark
// triangle within 1.2 m of the ground.
//
// Each tuft takes the colour of the lawn paint under it (grass, park, wood or plain ground), so roots blend in.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { palette, solidMaterial } from './look.js';
import { toPts, inside, Grid } from './geom.js';

const BOX = [-560, -440, 560, 560]; // main campus, as in paths_geom.js
const CELL = 6, CLUMPS = 3, PER_CLUMP = 9, MAX = 14000, MASK = 0.5;

// One tuft: five thin blades fanned around the centre, each a double-sided triangle. Normals point up so a tuft is lit
// like the lawn under it; colour runs from a darker root to a lighter tip and is multiplied by the instance colour.
function tuft() {
  const blades = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + 0.3, lean = 0.05 + (i % 3) * 0.035, h = 0.22 + (i % 2) * 0.09, w = 0.035;
    const cx = Math.cos(a), cz = Math.sin(a), px = -cz * w, pz = cx * w;
    const root = [cx * 0.04, 0, cz * 0.04], tip = [cx * (0.04 + lean), h, cz * (0.04 + lean)];
    const pos = [root[0] - px, 0, root[2] - pz, root[0] + px, 0, root[2] + pz, ...tip,
      root[0] + px, 0, root[2] + pz, root[0] - px, 0, root[2] - pz, ...tip];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
    const k = [0.8, 0.8, 1.22, 0.8, 0.8, 1.22];
    g.setAttribute('color', new THREE.Float32BufferAttribute(k.flatMap(v => [v, v, v]), 3));
    g.setAttribute('aTint', new THREE.Float32BufferAttribute(Array(6).fill(1), 1));
    blades.push(g);
  }
  return mergeGeometries(blades);
}

// Mark every 0.5 m cell under landmark geometry that comes within 1.2 m of the ground (pads, rims, planters, benches).
// Every triangle is filled, however large, clamped to the mask grid.
export function lowGeometryMask(group, heightAt) {
  const [x0, z0, x1, z1] = BOX, W = Math.ceil((x1 - x0) / MASK), H = Math.ceil((z1 - z0) / MASK);
  const mask = new Uint8Array(W * H), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const mark = (x, z) => { const i = Math.floor((x - x0) / MASK), j = Math.floor((z - z0) / MASK); if (i >= 0 && j >= 0 && i < W && j < H) mask[j * W + i] = 1; };
  group.updateMatrixWorld(true);
  group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const pos = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : pos.count;
    for (let t = 0; t + 2 < n; t += 3) {
      for (let k = 0; k < 3; k++) v[k].fromArray(pos.array, (idx ? idx.array[t + k] : t + k) * 3).applyMatrix4(o.matrixWorld);
      const [a, b, c] = v, cx = (a.x + b.x + c.x) / 3, cz = (a.z + b.z + c.z) / 3;
      if (Math.max(a.x, b.x, c.x) < x0 || Math.min(a.x, b.x, c.x) > x1 || Math.max(a.z, b.z, c.z) < z0 || Math.min(a.z, b.z, c.z) > z1) continue;
      if (Math.min(a.y, b.y, c.y) > heightAt(cx, cz) + 1.2) continue;
      mark(cx, cz);
      const ia = Math.max(0, Math.floor((Math.min(a.x, b.x, c.x) - x0) / MASK)), ib = Math.min(W - 1, Math.floor((Math.max(a.x, b.x, c.x) - x0) / MASK));
      const ja = Math.max(0, Math.floor((Math.min(a.z, b.z, c.z) - z0) / MASK)), jb = Math.min(H - 1, Math.floor((Math.max(a.z, b.z, c.z) - z0) / MASK));
      const d = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
      if (Math.abs(d) < 1e-6) continue; // vertical faces cover no area
      for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) {
        const px = x0 + (i + 0.5) * MASK, pz = z0 + (j + 0.5) * MASK;
        const u = ((b.x - px) * (c.z - pz) - (c.x - px) * (b.z - pz)) / d, w = ((c.x - px) * (a.z - pz) - (a.x - px) * (c.z - pz)) / d;
        if (u >= -0.05 && w >= -0.05 && u + w <= 1.05) mask[j * W + i] = 1;
      }
    }
  });
  return (x, z) => {
    const i = Math.floor((x - x0) / MASK), j = Math.floor((z - z0) / MASK);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = i + di, b = j + dj;
      if (a >= 0 && b >= 0 && a < W && b < H && mask[b * W + a]) return true;
    }
    return false;
  };
}

export function buildGrass({ data, heightAt, buildings, ground, landmarks, radius = 36 }) {
  const [bx0, bz0, bx1, bz1] = BOX;
  const inBuilding = (x, z) => buildings.grid.at(x, z).some(b => inside(b.rings, x, z));
  const raised = (x, z) => !!landmarks.floorAt && landmarks.floorAt(x, z) > heightAt(x, z) + 0.02;
  const occupied = lowGeometryMask(landmarks.group, heightAt);
  const near = (f, x, z, r) => f(x, z) || f(x + r, z) || f(x - r, z) || f(x, z + r) || f(x, z - r);
  // Lawn colour under a point: the last painted lawn polygon wins (OSM grass, park and wood, then plaza lawn patches).
  const lawns = [], lawnGrid = new Grid(32);
  const addLawn = (ring, hex) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    if (Math.max(...xs) < bx0 || Math.min(...xs) > bx1 || Math.max(...zs) < bz0 || Math.min(...zs) > bz1) return;
    lawnGrid.add(lawns.length, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
    lawns.push({ rings: [ring], col: new THREE.Color(hex) });
  };
  for (const k of ['grass', 'park', 'wood']) for (const a of data.areas) if (a.k === k) addLawn(toPts(a.rings[0]), palette[k]);
  for (const p of ground.plazas || []) if (p.color === palette.grass) addLawn(p.ring, palette.grass);
  const plain = new THREE.Color(palette.ground);
  const yard = new THREE.Color(palette.yardGround);
  const lawnAt = (x, z) => {
    let best = -1;
    for (const i of lawnGrid.at(x, z)) if (i > best && inside(lawns[i].rings, x, z)) best = i;
    return best;
  };
  const open = (x, z) => x > bx0 && x < bx1 && z > bz0 && z < bz1 && !near(ground.blocked, x, z, 0.7) &&
    !near(inBuilding, x, z, 1.1) && !occupied(x, z) && !raised(x, z) &&
    (ground.zone?.(x, z) !== 'downtown' || lawnAt(x, z) >= 0);
  const lawnColour = (x, z) => {
    const best = lawnAt(x, z);
    if (best >= 0) return lawns[best].col;
    return ground.zone?.(x, z) === 'neighborhood' ? yard : plain;
  };

  // Tufts of one cell, seeded by the cell so they never move between visits: [x, y, z, scale, yaw, r, g, b] each.
  const cache = new Map();
  const cellTufts = (i, j) => {
    const key = i * 65536 + j;
    if (cache.has(key)) return cache.get(key);
    let s = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 0;
    const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const out = [], c = new THREE.Color();
    for (let k = 0; k < CLUMPS; k++) {
      const cx = (i + rnd()) * CELL, cz = (j + rnd()) * CELL, spread = 0.6 + rnd() * 1.1, n = Math.floor(PER_CLUMP * (0.4 + rnd()));
      for (let m = 0; m < n; m++) {
        const a = rnd() * Math.PI * 2, r = spread * Math.sqrt(rnd()), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        if (!open(x, z)) continue;
        c.copy(lawnColour(x, z)).offsetHSL((rnd() - 0.5) * 0.03, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.05);
        out.push([x, heightAt(x, z) - 0.02, z, 0.75 + rnd() * 0.6, rnd() * Math.PI * 2, c.r, c.g, c.b]);
      }
    }
    if (cache.size > 1500) cache.delete(cache.keys().next().value);
    cache.set(key, out);
    return out;
  };

  const mesh = new THREE.InstancedMesh(tuft(), solidMaterial(), MAX);
  mesh.name = 'grass-tufts';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, plain); // allocates the instance colour buffer
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.frustumCulled = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius + 2);

  let R = radius, lastX = Infinity, lastZ = Infinity, shown = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const update = cam => {
    const low = cam.y - heightAt(cam.x, cam.z) < 40;
    mesh.visible = low && R > 0;
    if (!mesh.visible || (cam.x - lastX) ** 2 + (cam.z - lastZ) ** 2 < 9) return; // refill every ~3 m of travel
    lastX = cam.x; lastZ = cam.z;
    let n = 0;
    const i0 = Math.floor((cam.x - R) / CELL), i1 = Math.floor((cam.x + R) / CELL), j0 = Math.floor((cam.z - R) / CELL), j1 = Math.floor((cam.z + R) / CELL);
    for (let j = j0; j <= j1 && n < MAX; j++) for (let i = i0; i <= i1 && n < MAX; i++) {
      for (const [x, y, z, s, yaw, r, g, b] of cellTufts(i, j)) {
        const d = Math.hypot(x - cam.x, z - cam.z);
        if (d > R) continue;
        const fade = 1 - THREE.MathUtils.smoothstep(d, R * 0.6, R); // shrink to nothing toward the edge
        if (fade < 0.05) continue;
        q.setFromAxisAngle(up, yaw);
        m4.compose(p.set(x, y, z), q, sc.set(s * fade, s * fade, s * fade));
        mesh.setMatrixAt(n, m4);
        mesh.setColorAt(n, col.setRGB(r, g, b));
        if (++n >= MAX) break;
      }
    }
    mesh.count = shown = n;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.boundingSphere.center.set(cam.x, heightAt(cam.x, cam.z), cam.z);
    mesh.boundingSphere.radius = R + 2;
  };
  const setRadius = r => { R = r; lastX = Infinity; };
  return { mesh, update, setRadius, stats: () => ({ tufts: shown, radius: R, cachedCells: cache.size }) };
}
