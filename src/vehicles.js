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
const wheelGeo = (r, tube) => mergeGeometries([
  paint(norm(new THREE.TorusGeometry(r, tube, 6, 14)).rotateY(Math.PI / 2), TIRE),
  paint(norm(new THREE.CylinderGeometry(r * 0.65, r * 0.65, tube * 0.9, 8)).rotateZ(Math.PI / 2), METAL),
]);

export function createBicycleRig(material) {
  const frame = mergeGeometries([
    cyl(0.032, 0.032, 0.95, 6, BLUE, 0, 0.56, 0.0, 1.38),   // top tube
    cyl(0.032, 0.032, 0.92, 6, BLUE, 0, 0.44, -0.06, 0.98), // down tube
    cyl(0.030, 0.030, 0.62, 6, BLUE, 0, 0.56, 0.24, -0.22), // seat tube
    cyl(0.030, 0.030, 0.72, 6, BLUE, 0, 0.62, -0.45, 0.28), // fork + stem
    cyl(0.024, 0.024, 0.58, 6, DARK, 0, 0.98, -0.42, 0, Math.PI / 2), // handlebars
    box(0.18, 0.07, 0.26, SEAT, 0, 0.88, 0.30),             // saddle
    box(0.28, 0.16, 0.22, GOLD, 0, 0.84, -0.56),            // front basket
  ]);
  const wGeo = wheelGeo(0.32, 0.045);
  const frontWheel = new THREE.Mesh(wGeo, material); frontWheel.position.set(0, 0.34, -0.54);
  const rearWheel = new THREE.Mesh(wGeo, material); rearWheel.position.set(0, 0.34, 0.52);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(frame, material), frontWheel, rearWheel);
  return { group, wheels: [frontWheel, rearWheel], wheelR: 0.34 };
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
  { name: 'Duncan Hall / ISB Dock', x: -100, z: 245, yaw: 0.8, kind: 'scooter' },
  SOUTH_DOCK,
];

export function buildCampusDocks({ heightAt, material }) {
  const bikeStub = () => mergeGeometries([
    cyl(0.03, 0.03, 0.85, 6, BLUE, 0, 0.55, 0, 1.35),
    cyl(0.025, 0.025, 0.52, 6, DARK, 0, 0.94, -0.4, 0, Math.PI / 2),
    box(0.24, 0.14, 0.2, GOLD, 0, 0.82, -0.52),
    paint(norm(new THREE.TorusGeometry(0.3, 0.04, 5, 10)).rotateY(Math.PI / 2).translate(0, 0.32, -0.48), TIRE),
    paint(norm(new THREE.TorusGeometry(0.3, 0.04, 5, 10)).rotateY(Math.PI / 2).translate(0, 0.32, 0.48), TIRE),
  ]);
  const scootStub = () => mergeGeometries([
    box(0.2, 0.05, 0.82, DARK, 0, 0.13, 0),
    box(0.22, 0.02, 0.68, GOLD, 0, 0.13, 0),
    cyl(0.025, 0.03, 0.92, 6, BLUE, 0, 0.58, -0.34, 0.15),
    cyl(0.02, 0.02, 0.44, 6, DARK, 0, 1.03, -0.40, 0, Math.PI / 2),
  ]);
  const rack = [box(3.4, 0.08, 1.5, METAL, 0, 0.04, 0), box(3.2, 0.05, 0.08, BLUE, 0, 0.1, -0.58)];
  for (let i = 0; i < 2; i++) rack.push(bikeStub().translate(-1.05 + i * 0.72, 0.05, 0));
  for (let i = 0; i < 2; i++) rack.push(scootStub().translate(0.45 + i * 0.65, 0.05, 0.05));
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
