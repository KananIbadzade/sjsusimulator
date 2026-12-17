import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildTrees } from '../src/trees.js';

// A campus with no LiDAR canopy data: one OSM tree and a wood that both cover the Duncan Hall central courtyard
// clear zone (centre -93.1, 299.2, radius 11 m).
const square = (cx, cz, h) => [cx - h, cz - h, cx + h, cz - h, cx + h, cz + h, cx - h, cz + h];
const data = { treeSpecs: [], trees: [-93.1, 299.2, -60, 380], areas: [{ k: 'wood', rings: [square(-93.1, 299.2, 40)] }] };
const buildings = { grid: { at: () => [] } };
const ground = { blocked: () => false };

const treePositions = group => {
  const out = [], m = new THREE.Matrix4(), p = new THREE.Vector3();
  group.traverse(o => { if (o.isInstancedMesh && o.visible !== undefined) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m); out.push([p.x, p.z]); } });
  return out;
};

test('without LiDAR data, no tree stands inside a landmark clear zone', () => {
  const { group } = buildTrees(data, () => 0, buildings, ground);
  const pts = treePositions(group);
  assert.ok(pts.length > 10, `scatter placed ${pts.length} trees`);
  const inside = pts.filter(([x, z]) => (x + 93.1) ** 2 + (z - 299.2) ** 2 < 121);
  assert.equal(inside.length, 0, `${inside.length} trees inside the Duncan courtyard zone`);
});
