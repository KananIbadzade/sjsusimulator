// terrain.js: the ground mesh and heightAt(x, z), which must agree exactly.
//
// The baked grid (data.terrain) is coarse (~10-30 m). The mesh subdivides each data cell into a finer lattice whose
// vertex heights are bilinear samples of the grid, and splits every lattice quad along the same diagonal. heightAt()
// repeats exactly that: bilinear at the four lattice corners, then the triangle the point falls in. So the player,
// trees and building pads sit on the drawn surface, never floating or sinking.
//
// data.terrain.core (optional, tools/lidar_enrich.py --core-ground) refines a rectangle of lattice cells into n x n fine
// cells each. It holds the height change against the lattice surface in centimetres, so where it is 0 the ground is
// exactly the old one; a lattice cell with no change is drawn as a plain cell.
//
// Close to the camera the ground gets a faint grain from a small value-noise texture (two octaves, read with
// texelFetch and blended by hand, no sin() hash), so lawn and paving are not flat colour up close. It fades out by 70 m.
import * as THREE from 'three';
import { U, LIGHT, FOG, palette } from './look.js';
import { inside } from './geom.js';
import { PITS } from './places.js';

// Height in a cell with corners a b / c d, split into two triangles along b-c.
const split = (a, b, c, d, u, v) => (u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v));

export function makeHeightField(t, pits = t.core ? PITS : []) { // pits: places.js, for the campus bake
  const { x0, z0, dx, dz, nx, nz, h } = t;
  const grid = (x, z) => { // bilinear on the data grid, clamped at the edges
    const fx = Math.min(Math.max((x - x0) / dx, 0), nx - 1.0001), fz = Math.min(Math.max((z - z0) / dz, 0), nz - 1.0001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + nx] * (1 - u) + h[k + nx + 1] * u) * v;
  };
  // lattice: ~6 m cells, at most 256 per side
  const W = dx * (nx - 1), D = dz * (nz - 1);
  const sx = Math.min(256, Math.ceil(W / 6)), sz = Math.min(256, Math.ceil(D / 6)), cx = W / sx, cz = D / sz;
  const heightAt = (x, z) => {
    const fx = Math.min(Math.max((x - x0) / cx, 0), sx - 1e-4), fz = Math.min(Math.max((z - z0) / cz, 0), sz - 1e-4);
    const i = fx | 0, j = fz | 0;
    if (core && i >= core.i0 && i < core.i0 + core.nx && j >= core.j0 && j < core.j0 + core.nz) {
      const gx = (fx - core.i0) * core.n, gz = (fz - core.j0) * core.n, p = gx | 0, q = gz | 0, k = q * core.row + p, H = core.h;
      return split(H[k], H[k + 1], H[k + core.row], H[k + core.row + 1], gx - p, gz - q);
    }
    const X = x0 + i * cx, Z = z0 + j * cz;
    return split(grid(X, Z), grid(X + cx, Z), grid(X, Z + cz), grid(X + cx, Z + cz), fx - i, fz - j);
  };
  let core = null;
  if (t.core) {
    const { i0, j0, nx: cnx, nz: cnz, n, d } = t.core, row = cnx * n + 1, H = new Float64Array(d.length), fine = new Uint8Array(cnx * cnz);
    for (let k = 0, cm = 0; k < d.length; k++) {
      const p = k % row, q = (k - p) / row;
      cm += d[k];
      H[k] = heightAt(x0 + (i0 + p / n) * cx, z0 + (j0 + q / n) * cz) + cm / 100; // core is still null: the lattice surface
      if (cm) for (const a of [Math.ceil(p / n) - 1, Math.floor(p / n)]) for (const b of [Math.ceil(q / n) - 1, Math.floor(q / n)]) {
        if (a >= 0 && b >= 0 && a < cnx && b < cnz) fine[b * cnx + a] = 1;
      }
    }
    core = { i0, j0, nx: cnx, nz: cnz, n, row, h: H, fine };
  }
  const low = pits.map(({ ring, y }) => ({ ring, y, x: Math.min(...ring.map(p => p[0])), X: Math.max(...ring.map(p => p[0])), z: Math.min(...ring.map(p => p[1])), Z: Math.max(...ring.map(p => p[1])) }));
  const withPits = (x, z) => low.find(p => x > p.x && x < p.X && z > p.z && z < p.Z && inside([p.ring], x, z))?.y ?? heightAt(x, z);
  return { heightAt: low.length ? withPits : heightAt, grid, x0, z0, W, D, sx, sz, cx, cz, core, pits };
}

// 64 x 64 random bytes, read with texelFetch and interpolated in the shader (value noise). Made once and shared by every
// terrain built in this page.
let grain = null;
function grainTexture() {
  if (grain) return grain;
  const n = 64, a = new Uint8Array(n * n);
  let s = 0x9e3779b9;
  for (let i = 0; i < a.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; a[i] = (s >>> 0) & 255; }
  const t = new THREE.DataTexture(a, n, n, THREE.RedFormat, THREE.UnsignedByteType);
  t.needsUpdate = true;
  return (grain = t);
}

// The terrain mesh, textured with the painted ground canvas (ground.js) in world space, plus an apron out to the
// horizon so the edge of the data never shows as a cliff against the sky. A swimming pool lies lower than the ground, so
// triangles that touch one of the `pools` outlines are left out; the deck around the pool covers the gap. The same goes
// for the pits of places.js.
export function buildTerrain(field, groundTex, pools = []) {
  const { grid, x0, z0, W, D, sx, sz, cx, cz, core } = field;
  pools = [...pools, ...field.pits.map(p => p.ring)];
  const pos = [], idx = [];
  for (let j = 0; j <= sz; j++) for (let i = 0; i <= sx; i++) {
    const x = x0 + i * cx, z = z0 + j * cz;
    pos.push(x, grid(x, z), z);
  }
  const row = sx + 1;
  // Fine core: a refined cell is n x n small cells. A plain cell beside one is a fan around its centre that picks up the
  // small vertices on the shared side, so there is no T-junction and no crack. The centre lies on the diagonal, so the
  // fan is the same surface as the two triangles.
  const n = core ? core.n : 1, extra = new Map();
  const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0;
  const crosses = (a, b, c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
  const boxes = pools.map(r => [0, 1].flatMap(k => [Math.min(...r.map(p => p[k])), Math.max(...r.map(p => p[k]))]));
  const apart = ([x0, x1, z0, z1], s) => s.every(p => p[0] < x0) || s.every(p => p[0] > x1) || s.every(p => p[1] < z0) || s.every(p => p[1] > z1);
  const inPool = shape => pools.some((r, n) => !apart(boxes[n], shape) && (inside([r], ...shape[0]) || inside([shape], ...r[0])
    || r.some((a, i) => shape.some((c, k) => crosses(a, r[(i + 1) % r.length], c, shape[(k + 1) % shape.length])))));
  if (core) for (let k = 0; k < core.fine.length; k++) { // small cells around a pool, so that the gap stays under the deck
    const x = x0 + (core.i0 + k % core.nx) * cx, z = z0 + (core.j0 + Math.floor(k / core.nx)) * cz;
    if (inPool([[x, z], [x + cx, z], [x + cx, z + cz], [x, z + cz]])) core.fine[k] = 1;
  }
  const isFine = (i, j) => !!core && i >= core.i0 && j >= core.j0 && i < core.i0 + core.nx && j < core.j0 + core.nz && core.fine[(j - core.j0) * core.nx + i - core.i0] === 1;
  const vertex = (p, q) => { // p, q in small cells from the lattice corner
    if (p % n === 0 && q % n === 0) return (q / n) * row + p / n;
    const key = q * (sx * n + 1) + p;
    let v = extra.get(key);
    if (v === undefined) {
      extra.set(key, v = pos.length / 3);
      pos.push(x0 + p / n * cx, core.h[(q - core.j0 * n) * core.row + p - core.i0 * n], z0 + q / n * cz);
    }
    return v;
  };
  if (core) for (let q = 0; q <= core.nz; q++) for (let p = 0; p <= core.nx; p++) {
    pos[((core.j0 + q) * row + core.i0 + p) * 3 + 1] = core.h[q * n * core.row + p * n];
  }
  for (let j = 0; j < sz; j++) for (let i = 0; i < sx; i++) {
    if (isFine(i, j)) {
      for (let q = j * n; q < (j + 1) * n; q++) for (let p = i * n; p < (i + 1) * n; p++) {
        const a = vertex(p, q), b = vertex(p + 1, q), c = vertex(p, q + 1), d = vertex(p + 1, q + 1);
        idx.push(a, c, b, c, d, b);
      }
      continue;
    }
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    const sides = [isFine(i - 1, j), isFine(i, j + 1), isFine(i + 1, j), isFine(i, j - 1)];
    if (sides.some(Boolean)) {
      const P = i * n, Q = j * n, rim = [];
      [[0, 0, 0, 1], [0, n, 1, 0], [n, n, 0, -1], [n, 0, -1, 0]].forEach(([p, q, dp, dq], s) => { // down, right, up, left
        for (let k = 0; k < n; k += sides[s] ? 1 : n) rim.push(vertex(P + p + dp * k, Q + q + dq * k));
      });
      const mid = pos.length / 3;
      pos.push(x0 + (i + 0.5) * cx, (pos[b * 3 + 1] + pos[c * 3 + 1]) / 2, z0 + (j + 0.5) * cz);
      rim.forEach((v, k) => idx.push(mid, v, rim[(k + 1) % rim.length]));
      continue;
    }
    idx.push(a, c, b, c, d, b); // diagonal c-b: heightAt() splits the same way
  }
  if (pools.length) {
    const at = v => [pos[v * 3], pos[v * 3 + 2]], all = idx.splice(0);
    for (let k = 0; k < all.length; k += 3) { const t = all.slice(k, k + 3); if (!inPool(t.map(at))) idx.push(...t); }
  }
  // apron: every border vertex is pushed 8 km straight out at its own height, so the ground runs on to the horizon
  // with no seam or gap (outside the data it takes the plain ground colour)
  const ring = [];
  for (let i = 0; i <= sx; i++) ring.push(i);
  for (let j = 1; j <= sz; j++) ring.push(j * row + sx);
  for (let i = sx - 1; i >= 0; i--) ring.push(sz * row + i);
  for (let j = sz - 1; j >= 1; j--) ring.push(j * row);
  const base = pos.length / 3, mx = x0 + W / 2, mz = z0 + D / 2;
  ring.forEach(v => {
    const x = pos[v * 3], z = pos[v * 3 + 2];
    const ox = Math.abs(x - mx) > W / 2 - 0.01 ? Math.sign(x - mx) : 0, oz = Math.abs(z - mz) > D / 2 - 0.01 ? Math.sign(z - mz) : 0;
    pos.push(x + ox * 8000, pos[v * 3 + 1], z + oz * 8000);
  });
  ring.forEach((v, k) => { const w = ring[(k + 1) % ring.length], s0 = base + k, s1 = base + (k + 1) % ring.length; idx.push(v, w, s0, w, s1, s0); });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uMap: { value: groundTex }, uGrain: { value: grainTexture() }, uRect: { value: new THREE.Vector4(x0, z0, W, D) }, uEdge: { value: new THREE.Color(palette.ground) } },
    vertexShader: /* glsl */`
      varying vec3 vWorld, vN;
      void main() { vWorld = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      uniform sampler2D uMap, uGrain; uniform vec4 uRect; uniform vec3 uEdge;
      varying vec3 vWorld, vN;
      float grain(vec2 p) { // value noise: bilinear blend of four texelFetch lattice values, wrapped at 64
        vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
        ivec2 c = ivec2(i) & 63, d = (c + 1) & 63;
        float a = texelFetch(uGrain, c, 0).r, b = texelFetch(uGrain, ivec2(d.x, c.y), 0).r;
        float e = texelFetch(uGrain, ivec2(c.x, d.y), 0).r, g = texelFetch(uGrain, d, 0).r;
        return mix(mix(a, b, f.x), mix(e, g, f.x), f.y);
      }
      void main() {
        vec2 uv = (vWorld.xz - uRect.xy) / uRect.zw;
        bool off = any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)));
        vec3 albedo = off ? uEdge : texture2D(uMap, vec2(uv.x, 1.0 - uv.y)).rgb;
        float near = 1.0 - smoothstep(25.0, 70.0, distance(cameraPosition, vWorld));
        if (near > 0.0) albedo *= 1.0 + near * 0.08 * (grain(vWorld.xz * 0.4) * 0.6 + grain(vWorld.xz * 1.7) * 0.4 - 0.5);
        vec3 n = normalize(vN);
        gl_FragColor = vec4(fog(twoTone(albedo, n, sunShadow(vWorld, n)), vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
