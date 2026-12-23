import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inside } from './geom.js';
import { keptClear as inPlace } from './places.js';
import { paint, paintLit, palette, solidMaterial, U, LIGHT, FOG } from './look.js';

// Surveyed against the SJSU bake. Local +Z faces out from the bench or banner.
const BENCHES = [
  // Tower Lawn
  [-169, 36, 2.11], [-165, 44, 2.11], [-196, 28, -2.6],
  [-219, 37, -2.6], [-179, 72, 0.54],
  // Student Union and East Paseo
  [24.6, -95.6, 0.54], [32, -100, 0.54], [76, 62, -2.6],
  [119, 36, -2.6],
  // Engineering
  [-61, -127, -1.03],
];
const LAMPS = [
  [-47, -49, 0.54], [-58, -65, 0.54], [60, 113, 0.54],
  [-171, 32, 0.54], [-200, 23, -1.03], [-185, 74, -1.03],
  [22, -95, -1.03], [30, -97, -1.03], [72, 64, -1.03],
  [131, 29, -1.03], [-77, -95, 0.54],
];

// Surveyed Paseo de San Carlos & 7th St Paseo props (aligned with palm colonnades & plaza edges).
function paseoProps() {
  const benches = [], lamps = [];
  const ux = 0.8585, uz = -0.5128, vx = 0.5128, vz = 0.8585; // ENE Paseo de San Carlos, SSE perpendicular
  const u7x = -0.5023, u7z = -0.8647, v7x = 0.8647, v7z = -0.5023; // NNW 7th St Paseo, ENE perpendicular

  // Paseo de San Carlos lamps tucked cleanly in the palm & lawn borders
  for (const s of [18, 38, 58, 78, 106, 138, 168, 198, 228, 255]) {
    const cx = -226.0 + ux * s, cz = 232.6 + uz * s;
    lamps.push([cx + vx * -10.5, cz + vz * -10.5, 0.54]);
    lamps.push([cx + vx * 10.5, cz + vz * 10.5, -2.60]);
  }
  // Paseo de San Carlos benches tucked along the central lawn edges (well clear of Duncan Hall / ISB removal)
  for (const s of [152, 184, 214, 242]) {
    const cx = -226.0 + ux * s, cz = 232.6 + uz * s;
    benches.push([cx + vx * -11.4, cz + vz * -11.4, 0.54]);
    benches.push([cx + vx * 11.4, cz + vz * 11.4, -2.60]);
  }

  // 7th Street Plaza Fountain lamps (matching real photos #9 & #10)
  lamps.push([39.0 + ux * -6.4 + vx * -6.0, 74.3 + uz * -6.4 + vz * -6.0, 2.11]);
  lamps.push([39.0 + ux * 6.4 + vx * 6.0, 74.3 + uz * 6.4 + vz * 6.0, -1.03]);

  // 7th Street Paseo lamps tucked cleanly between the twin California Fan Palm rows
  for (let s = 9.3; s <= 165; s += 21.2) {
    const cx = 31.7 + u7x * s, cz = 57.6 + u7z * s;
    const eastOff = s >= 145 ? 6.6 : 8.6;
    lamps.push([cx + v7x * -8.6, cz + v7z * -8.6, 2.11]);
    lamps.push([cx + v7x * eastOff, cz + v7z * eastOff, -1.03]);
  }
  // 7th Street Paseo benches set just outside the palm borders facing inward
  for (const s of [20, 48, 78, 104, 130, 152]) {
    const cx = 31.7 + u7x * s, cz = 57.6 + u7z * s;
    benches.push([cx + v7x * -10.5, cz + v7z * -10.5, 2.11]);
  }
  for (const s of [20, 78, 104, 130]) {
    const cx = 31.7 + u7x * s, cz = 57.6 + u7z * s;
    benches.push([cx + v7x * 10.5, cz + v7z * 10.5, -1.03]);
  }
  return { benches, lamps };
}

const metal = '#293a43', gold = '#e5a823', wood = '#ab6235';
const box = (color, x, y, z, w, h, d, tilt = 0) =>
  paint(new THREE.BoxGeometry(w, h, d).toNonIndexed().rotateX(tilt).translate(x, y, z), color);
const post = (color, y, top, bottom, h, glow = 0) =>
  paintLit(new THREE.CylinderGeometry(top, bottom, h, 8).toNonIndexed().translate(0, y, 0), color, glow);

function bench() {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    parts.push(box(wood, 0, 0.46, 0.21 - i * 0.14, 1.96, 0.06, 0.122));
  }
  for (let i = 0; i < 3; i++) {
    parts.push(box(wood, 0, 0.615 + i * 0.14, -0.26 - i * 0.025, 1.96, 0.122, 0.06, -0.18));
  }
  for (const x of [-0.8, 0.8]) {
    parts.push(
      box(metal, x, 0.39, 0, 0.085, 0.09, 0.62),
      box(metal, x, 0.29, 0.21, 0.08, 0.76, 0.08),
      box(metal, x, 0.43, -0.275, 0.08, 1.04, 0.08, -0.18),
      box(metal, x, 0.68, -0.01, 0.08, 0.06, 0.54),
    );
  }
  return mergeGeometries(parts);
}

function lamp() {
  return mergeGeometries([
    post(metal, 0.06, 0.2, 0.24, 0.32),
    post(metal, 0.47, 0.1, 0.17, 0.55),
    post(metal, 2.45, 0.055, 0.093, 3.5),
    post(gold, 0.77, 0.108, 0.108, 0.065),
    post(metal, 4.18, 0.21, 0.09, 0.2),
    post('#fff2ca', 4.5, 0.29, 0.19, 0.45, 1.2),
    post(metal, 4.78, 0.1, 0.35, 0.17),
    post(gold, 4.92, 0.03, 0.08, 0.12),
  ]);
}

function banner() {
  // Double-sided geometric bands, no texture or university seal.
  return mergeGeometries([
    box(metal, 0.5, 3.99, 0, 1, 0.05, 0.05),
    box(metal, 0.5, 2.41, 0, 1, 0.05, 0.05),
    box(palette.accent, 0.54, 3.2, 0, 0.77, 1.55, 0.025),
    box(gold, 0.54, 2.6, 0, 0.77, 0.16, 0.04),
    box(gold, 0.54, 2.77, 0, 0.77, 0.045, 0.04),
    paint(new THREE.BoxGeometry(0.35, 0.35, 0.04).toNonIndexed()
      .rotateZ(Math.PI / 4).translate(0.54, 3.4, 0), gold),
  ]);
}

// Camera-facing quads at the lanterns avoid a fullscreen bloom pass.
function haloMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vDisc; varying vec3 vWorld;
      void main() {
        vDisc = uv * 2.0 - 1.0;
        vec4 center = modelMatrix * instanceMatrix * vec4(0.0, 4.5, 0.0, 1.0);
        vWorld = center.xyz;
        gl_Position = projectionMatrix * (viewMatrix * center + vec4(position.xy, 0.0, 0.0));
      }`,
    fragmentShader: `${LIGHT}${FOG}
      varying vec2 vDisc; varying vec3 vWorld;
      void main() {
        float a = 1.0 - smoothstep(0.0, 1.0, length(vDisc));
        float fade = 1.0 - smoothstep(50.0, 140.0, distance(cameraPosition, vWorld));
        gl_FragColor = vec4(fog(vec3(1.0, 0.48, 0.13), vWorld), a * a * uNight * fade * 0.45);
        #include <colorspace_fragment>
      }`,
  });
}

export function buildStreetProps(heightAt, ground, buildings) {
  const group = new THREE.Group(), material = solidMaterial(), matrix = new THREE.Matrix4();
  const inBldg = (x, z) => buildings.grid.at(x, z).some(r => inside(r.rings, x, z));
  const keptClear = (x, z) => (x + 103.8) ** 2 + (z - 255.8) ** 2 > 625 && !inPlace(x, z); // keep Duncan Hall / ISB removal
  // Check the footprint, not just the anchor, if the map is rebaked.
  function clear([x, z]) {
    if (!keptClear(x, z)) return false;
    for (let dx = -1; dx <= 1; dx += 0.5) for (let dz = -1; dz <= 1; dz += 0.5) {
      const a = x + dx, b = z + dz;
      if (ground.blocked(a, b) || inBldg(a, b)) return false;
    }
    return true;
  }
  function clearPlaza([x, z]) {
    if (!keptClear(x, z)) return false;
    for (let dx = -1.2; dx <= 1.2; dx += 0.6) for (let dz = -1.2; dz <= 1.2; dz += 0.6) {
      if (inBldg(x + dx, z + dz)) return false;
    }
    return true;
  }
  function add(name, geometry, sites, surface = material) {
    if (!sites.length) return;
    const mesh = new THREE.InstancedMesh(geometry, surface, sites.length);
    mesh.name = name;
    sites.forEach(([x, z, yaw], i) => {
      mesh.setMatrixAt(i, matrix.makeRotationY(yaw).setPosition(x, heightAt(x, z), z));
    });
    group.add(mesh);
    return mesh;
  }
  const paseo = paseoProps();
  const poles = [...LAMPS.filter(clear), ...paseo.lamps.filter(clearPlaza)];
  const seats = [...BENCHES.filter(clear), ...paseo.benches.filter(clearPlaza)];
  add('benches', bench(), seats);
  add('lamps', lamp(), poles, solidMaterial(true));
  add('banners', banner(), poles);
  const halos = add('lamp-halos', new THREE.PlaneGeometry(2.6, 2.6), poles, haloMaterial());
  if (halos) halos.frustumCulled = false;
  return { group, benches: seats, lamps: poles.map(([x, z]) => [x, heightAt(x, z), z]), update() { if (halos) halos.visible = U.uNight.value > 0; } };
}
