// vehicles.js: stylized campus bicycle, e-scooter, and SJSU bike/scooter docks (shared solidMaterial).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './look.js';

const BLUE = '#0055a2', GOLD = '#e5a823', TIRE = '#24292e', METAL = '#cfd6de', DARK = '#2e3742', SEAT = '#3d352e';

const norm = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const box = (w, h, d, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const g = norm(new THREE.BoxGeometry(w, h, d));
  if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
  return paint(g.translate(x, y, z), hex);
};
const cyl = (rt, rb, h, seg, hex, x = 0, y = 0, z = 0, rx = 0, rz = 0) => {
  const g = norm(new THREE.CylinderGeometry(rt, rb, h, seg));
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz);
  return paint(g.translate(x, y, z), hex);
};
// A round bar from one point to another, [x, y, z] each.
const bar = (a, b, r, hex, seg = 6) => {
  const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), g = norm(new THREE.CylinderGeometry(r, r, d.length(), seg));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  return paint(g.translate(p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2), hex);
};
const wheelGeo = (r, tube) => mergeGeometries([
  paint(norm(new THREE.TorusGeometry(r, tube, 6, 14)).rotateY(Math.PI / 2), TIRE),
  paint(norm(new THREE.CylinderGeometry(r * 0.65, r * 0.65, tube * 0.9, 8)).rotateZ(Math.PI / 2), METAL),
]);
// A tire, a thin rim, a hub and spokes that one can look through.
const spokedWheel = (r, tube) => mergeGeometries([
  paint(norm(new THREE.TorusGeometry(r, tube, 6, 22)).rotateY(Math.PI / 2), TIRE),
  paint(norm(new THREE.TorusGeometry(r - tube, 0.012, 4, 22)).rotateY(Math.PI / 2), METAL),
  cyl(0.032, 0.032, 0.09, 8, METAL, 0, 0, 0, 0, Math.PI / 2),
  ...[0, 1, 2, 3, 4].map(i => { const a = i * Math.PI / 5, y = Math.cos(a) * (r - tube), z = Math.sin(a) * (r - tube); return bar([0, -y, -z], [0, y, z], 0.005, METAL, 4); }),
]);

export function createBicycleRig(material) {
  const REAR = 0.52, FRONT = -0.54, AXLE = 0.365, crank = [0, 0.35, 0.02], seat = [0, 0.80, 0.23], head = [0, 0.82, -0.39], neck = [0, 0.70, -0.42];
  const frame = mergeGeometries([
    bar(seat, head, 0.028, BLUE), bar(crank, neck, 0.032, BLUE), bar(crank, [0, 0.87, 0.255], 0.028, BLUE), // top, down and seat tube
    bar(neck, [0, 0.985, -0.35], 0.030, BLUE), bar([0, 0.985, -0.35], [0, 0.98, -0.42], 0.022, DARK),      // head and stem
    ...[-1, 1].flatMap(s => [
      bar([s * 0.03, 0.35, 0.05], [s * 0.065, AXLE, REAR], 0.016, BLUE), bar([s * 0.02, 0.77, 0.22], [s * 0.065, AXLE, REAR], 0.014, BLUE), // to the rear axle
      bar([s * 0.03, 0.72, -0.42], [s * 0.065, 0.66, -0.43], 0.018, BLUE), bar([s * 0.065, 0.67, -0.43], [s * 0.065, AXLE, FRONT], 0.018, BLUE), // the fork
    ]),
    cyl(0.085, 0.085, 0.012, 12, METAL, 0.05, crank[1], crank[2], 0, Math.PI / 2),                       // chain wheel, and the chain
    bar([0.05, crank[1] + 0.08, 0.02], [0.05, AXLE + 0.03, REAR], 0.006, DARK, 4), bar([0.05, crank[1] - 0.08, 0.02], [0.05, AXLE - 0.03, REAR], 0.006, DARK, 4),
    cyl(0.024, 0.024, 0.58, 6, DARK, 0, 0.98, -0.42, 0, Math.PI / 2), // handlebars
    box(0.18, 0.07, 0.26, SEAT, 0, 0.88, 0.30),             // saddle
    box(0.28, 0.16, 0.22, GOLD, 0, 0.86, -0.57),            // front basket
  ]);
  const wGeo = spokedWheel(0.325, 0.04);
  const frontWheel = new THREE.Mesh(wGeo, material); frontWheel.position.set(0, AXLE, FRONT);
  const rearWheel = new THREE.Mesh(wGeo, material); rearWheel.position.set(0, AXLE, REAR);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(frame, material), frontWheel, rearWheel);
  return { group, wheels: [frontWheel, rearWheel], wheelR: AXLE };
}

export function createScooterRig(material) {
  const body = mergeGeometries([
    box(0.22, 0.06, 0.92, DARK, 0, 0.14, 0.0),              // standing deck
    box(0.24, 0.025, 0.76, GOLD, 0, 0.135, 0.02),           // Spartan gold side trim
    cyl(0.028, 0.034, 0.96, 6, BLUE, 0, 0.60, -0.38, 0.16), // upright stem
    cyl(0.022, 0.022, 0.48, 6, DARK, 0, 1.08, -0.45, 0, Math.PI / 2), // handlebars
    box(0.08, 0.06, 0.08, GOLD, 0, 1.04, -0.50),            // headlight housing
  ]);
  const wGeo = wheelGeo(0.12, 0.038);
  const frontWheel = new THREE.Mesh(wGeo, material); frontWheel.position.set(0, 0.14, -0.44);
  const rearWheel = new THREE.Mesh(wGeo, material); rearWheel.position.set(0, 0.14, 0.42);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(body, material), frontWheel, rearWheel);
  return { group, wheels: [frontWheel, rearWheel], wheelR: 0.14 };
}

// Each mixed rack fits within 2 m of its center, clear of walls and path edges.
export const SOUTH_DOCK = { name: 'South Campus / CEFCU Dock', x: 1124, z: 1611, yaw: -0.5, kind: 'bike' };
export const DOCKS = [
  { name: '7th St Plaza Dock', x: 10, z: -8, yaw: 0.2, kind: 'scooter' },
  { name: 'Tower Lawn Dock', x: -158, z: 22, yaw: 1.5, kind: 'bike' },
  { name: 'MLK Library Dock', x: -283, z: -16, yaw: -0.4, kind: 'scooter' },
  { name: 'Engineering Dock', x: -61, z: -132, yaw: 0.0, kind: 'bike' },
  SOUTH_DOCK,
];

export function buildCampusDocks({ heightAt, material }) {
  // The same bicycle and scooter that people ride, standing still.
  const parked = ({ group }) => mergeGeometries(group.children.map(o => o.geometry.clone().translate(...o.position)));
  const bike = parked(createBicycleRig(material)), scooter = parked(createScooterRig(material));
  const rack = [box(3.4, 0.08, 1.5, METAL, 0, 0.04, 0), box(3.2, 0.05, 0.08, BLUE, 0, 0.1, -0.58)];
  for (let i = 0; i < 2; i++) rack.push(bike.clone().translate(-1.05 + i * 0.72, 0.05, 0));
  for (let i = 0; i < 2; i++) rack.push(scooter.clone().translate(0.45 + i * 0.65, 0.05, 0.05));
  const mesh = new THREE.InstancedMesh(mergeGeometries(rack), material, DOCKS.length);
  const matrix = new THREE.Matrix4();
  DOCKS.forEach(({ x, z, yaw }, i) => {
    mesh.setMatrixAt(i, matrix.makeRotationY(yaw).setPosition(x, heightAt(x, z), z));
  });
  mesh.name = 'campus-docks';
  const nearest = (x, z, maxD = 8) => {
    let best = null, bestD2 = maxD * maxD;
    for (const d of DOCKS) {
      const d2 = (x - d.x) ** 2 + (z - d.z) ** 2;
      if (d2 < bestD2) { bestD2 = d2; best = d; }
    }
    return best;
  };
  return { mesh, nearest };
}
