// trees.js: instanced trees.
//
// Two low-poly prototypes (a round broadleaf and a conifer), each one merged geometry. Trees are grouped into 250 m
// cells with one InstancedMesh per prototype per cell, so whole cells frustum-cull and far cells switch off. Each
// tree gets its own scale, rotation, hue and value (instanceColor), so a grove never looks stamped.
//
// Where they come from: OSM natural=tree points first. Woods are filled with clustered scatter (a jittered grid
// thinned by low-frequency noise, so you get groves and clearings, never an even grid); parks get a sparser scatter.
// Nothing lands on paths, roads, water, pitches, paving or inside buildings.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { palette, solidMaterial } from './look.js';
import { toPts, inside, rng } from './geom.js';

const CELL = 250;

// color = per-vertex shade; aTint = how much the per-tree colour applies (crown 1, trunk 0)
function part(geo, color, tint, smoothFrom = null) {
  if (geo.index) geo = geo.toNonIndexed();
  const n = geo.attributes.position.count, c = new Float32Array(n * 3), t = new Float32Array(n).fill(tint), p = geo.attributes.position;
  const lo = new THREE.Box3().setFromBufferAttribute(p);
  for (let i = 0; i < n; i++) {
    const k = tint ? 0.78 + 0.3 * (p.getY(i) - lo.min.y) / (lo.max.y - lo.min.y || 1) : 1; // crowns darken toward the bottom
    c.set([color.r * k, color.g * k, color.b * k], i * 3);
  }
  if (smoothFrom) { // soft round shading: normals point out from the crown centre
    const nrm = geo.attributes.normal;
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).sub(smoothFrom).normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  geo.setAttribute('aTint', new THREE.BufferAttribute(t, 1));
  geo.deleteAttribute('uv');
  return geo;
}

function prototypes() {
  const trunk = new THREE.Color(palette.trunk), white = new THREE.Color(1, 1, 1);
  const stem = (h, seg = 6) => part(new THREE.CylinderGeometry(0.14, 0.22, h, seg).translate(0, h / 2, 0), trunk, 0);
  const blob = (r, x, y, z, detail = 1) => part(new THREE.IcosahedronGeometry(r, detail).scale(1, 0.85, 1).translate(x, y, z), white, 1, new THREE.Vector3(0, 4.0, 0));
  const broad = mergeGeometries([stem(3.2), blob(2.5, 0, 4.4, 0), blob(1.7, 1.3, 3.6, 0.6), blob(1.6, -1.1, 3.8, -0.7)]);
  const cone = (r, h, y, seg = 7) => part(new THREE.ConeGeometry(r, h, seg).translate(0, y, 0), white, 1);
  const conifer = mergeGeometries([stem(2), cone(2.2, 3.6, 3.2), cone(1.7, 3.0, 5.0), cone(1.1, 2.4, 6.7)]);
  // Low-poly far LOD prototypes (~70-85% fewer triangles, identical silhouettes & lighting).
  const broadFar = mergeGeometries([stem(3.0, 4), blob(2.7, 0, 4.2, 0, 0)]);
  const coniferFar = mergeGeometries([stem(2.0, 4), cone(2.3, 6.4, 4.8, 5)]);
  return { near: [broad, conifer], far: [broadFar, coniferFar] };
}

export function buildTrees(data, heightAt, buildings, ground) {
  const r = rng(42), pts = [];
  const inBuilding = (x, z) => buildings.grid.at(x, z).some(b => inside(b.rings, x, z));
  const free = (x, z) => !ground.blocked(x, z) && ![[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].some(([a, b]) => inBuilding(x + a, z + b));
  if (data.treeSpecs && data.treeSpecs.length) {
    // Real LiDAR trees: [x, z, height_m, crownRadius_m, ...]
    for (let i = 0; i < data.treeSpecs.length; i += 4) {
      const x = data.treeSpecs[i], z = data.treeSpecs[i + 1], h = data.treeSpecs[i + 2], rad = data.treeSpecs[i + 3];
      if (!free(x, z)) continue;
      const conifer = h >= 13 && h / Math.max(rad, 1.5) > 4.2 ? 1 : (r() < 0.08 ? 1 : 0);
      pts.push([x, z, conifer, h, rad]);
    }
  } else {
    for (let i = 0; i < data.trees.length; i += 2) if (!inBuilding(data.trees[i], data.trees[i + 1])) pts.push([data.trees[i], data.trees[i + 1], r() < 0.15 ? 1 : 0, 0, 0]);
    // clustered scatter fallback when no LiDAR canopy data exists
    const ph = [r() * 6.3, r() * 6.3, r() * 6.3];
    const grove = (x, z) => (Math.sin(x / 37 + ph[0]) + Math.sin(z / 29 + ph[1]) + Math.sin((x + z) / 53 + ph[2])) / 3;
    const scatter = (ring, step, keep, conifers) => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [x, z] of ring[0]) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
      for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
        const px = x + r() * step, pz = z + r() * step;
        if (grove(px, pz) + r() * 0.5 < keep || !inside(ring, px, pz) || !free(px, pz)) continue;
        pts.push([px, pz, r() < conifers ? 1 : 0, 0, 0]);
      }
    };
    for (const a of data.areas) {
      if (a.k === 'wood') scatter(a.rings.map(toPts), 6, -0.35, 0.35);
      else if (a.k === 'park') scatter(a.rings.map(toPts), 13, 0.2, 0.15);
      else if (a.k === 'grass') scatter(a.rings.map(toPts), 15, 0.28, 0.12);
    }
  }

  // two LOD tiers per prototype per cell sharing the same instance matrices & colors
  const protos = prototypes(), material = solidMaterial(), cells = new Map();
  for (const p of pts) {
    const k = `${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`;
    if (!cells.has(k)) cells.set(k, [[], []]);
    cells.get(k)[p[2]].push(p);
  }
  const group = new THREE.Group(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const crowns = palette.crowns.map(c => new THREE.Color(c)), conifer = new THREE.Color(palette.conifer);
  const entries = [];
  let triangles = 0;
  for (const lists of cells.values()) lists.forEach((list, kind) => {
    if (!list.length) return;
    const nearMesh = new THREE.InstancedMesh(protos.near[kind], material, list.length);
    list.forEach(([x, z, , h, rad], i) => {
      const sy = h ? Math.min(3.0, Math.max(0.65, h / (kind ? 7.8 : 6.6))) : (0.75 + r() * 0.55) * (0.9 + r() * 0.25);
      const sx = rad ? Math.min(2.3, Math.max(0.65, rad / (kind ? 2.4 : 2.8))) : (0.75 + r() * 0.55);
      q.setFromAxisAngle(up, r() * Math.PI * 2);
      m4.compose(new THREE.Vector3(x, heightAt(x, z) - 0.15, z), q, new THREE.Vector3(sx, sy, sx));
      nearMesh.setMatrixAt(i, m4);
      col.copy(kind ? conifer : crowns[Math.floor(r() * crowns.length)]).offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.08, (r() - 0.5) * 0.06);
      nearMesh.setColorAt(i, col);
    });
    nearMesh.computeBoundingSphere();
    const farMesh = new THREE.InstancedMesh(protos.far[kind], material, list.length);
    farMesh.instanceMatrix = nearMesh.instanceMatrix;
    farMesh.instanceColor = nearMesh.instanceColor;
    farMesh.boundingSphere = nearMesh.boundingSphere;
    farMesh.visible = false;
    triangles += list.length * protos.near[kind].attributes.position.count / 3;
    group.add(nearMesh, farMesh);
    entries.push({ near: nearMesh, far: farMesh, sphere: nearMesh.boundingSphere });
  });
  let farDist = 1600, lodNear = 240, dirty = true;
  const lastCam = new THREE.Vector3(Infinity, Infinity, Infinity);
  const setQuality = ({ treeFar = 1600, lodNear: near = 240 } = {}) => { farDist = treeFar; lodNear = near; dirty = true; };
  const update = cam => {
    if (!dirty && cam.distanceToSquared(lastCam) < 400) return; // re-evaluate every ~20 m of travel
    lastCam.copy(cam);
    dirty = false;
    for (const e of entries) {
      const d = e.sphere.center.distanceTo(cam) - e.sphere.radius;
      const inRange = d < farDist;
      const useNear = inRange && d < lodNear;
      e.near.visible = useNear;
      e.far.visible = inRange && !useNear;
    }
  };
  return { group, update, setQuality, stats: { trees: pts.length, drawCalls: entries.length, triangles } };
}
