// world.js: the campus without a browser, for tests and tools that need the drawn geometry. The only stand-in is a small
// canvas that fills and strokes at pixel centres, because the tree mask of ground.js is painted on one.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeHeightField } from '../src/terrain.js';
import { paintGround } from '../src/ground.js';
import { planStreetEdges } from '../src/street_edges.js';
import { planMarkings } from '../src/street_markings.js';
import { buildStreetSigns } from '../src/street_signs.js';
import { buildBuildings } from '../src/buildings.js';
import { buildPathGeometry } from '../src/paths_geom.js';
import { buildTrees } from '../src/trees.js';
import { buildStreetProps } from '../src/street_props.js';
import { dropOldWays } from '../src/places.js';
import { LANDMARKS, buildLandmarks } from '../src/landmarks/index.js';

class Canvas {
  getContext() {
    const { width: W, height: H } = this, px = new Uint8Array(W * H);
    let rings = [], value = 0;
    const paint = style => ({ '#fff': 255, '#000': 0 })[style] ?? null;
    return {
      fillStyle: '', strokeStyle: '', lineWidth: 1,
      beginPath() { rings = []; }, closePath() {}, fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }),
      moveTo(x, y) { rings.push([[x, y]]); }, lineTo(x, y) { if (rings.length) rings.at(-1).push([x, y]); else rings.push([[x, y]]); },
      fill() {
        if ((value = paint(this.fillStyle)) === null) return;
        const ys = rings.flat().map(p => p[1]);
        for (let j = Math.max(0, Math.floor(Math.min(...ys))); j <= Math.min(H - 1, Math.max(...ys)); j++) {
          const y = j + 0.5, cuts = [];
          for (const r of rings) r.forEach(([ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; if ((ay > y) !== (by > y)) cuts.push(ax + (bx - ax) * (y - ay) / (by - ay)); });
          cuts.sort((a, b) => a - b);
          for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = Math.max(0, Math.ceil(cuts[k] - 0.5)); i + 0.5 < cuts[k + 1] && i < W; i++) px[j * W + i] = value;
        }
      },
      stroke() {
        if ((value = paint(this.strokeStyle)) === null) return;
        const r = this.lineWidth / 2;
        for (const line of rings) for (let k = 0; k + 1 < line.length; k++) {
          const [ax, ay] = line[k], [bx, by] = line[k + 1], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
          for (let j = Math.max(0, Math.floor(Math.min(ay, by) - r)); j <= Math.min(H - 1, Math.max(ay, by) + r); j++) for (let i = Math.max(0, Math.floor(Math.min(ax, bx) - r)); i <= Math.min(W - 1, Math.max(ax, bx) + r); i++) {
            const x = i + 0.5 - ax, y = j + 0.5 - ay, t = Math.min(1, Math.max(0, (x * dx + y * dy) / L));
            if ((x - dx * t) ** 2 + (y - dy * t) ** 2 <= r * r) px[j * W + i] = value;
          }
        }
      },
      getImageData: () => ({ data: new Proxy(px, { get: (t, i) => t[i / 4] }) }),
    };
  }
}

export function buildWorld() {
  globalThis.document ??= { createElement: () => new Canvas() };
  const json = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
  const data = json('sjsu'), tagged = json('streets'), marks = json('street_marks');
  dropOldWays(data);
  const streets = planStreetEdges({ data, streets: tagged }), markings = planMarkings(streets, marks, tagged);
  const field = makeHeightField(data.terrain), { heightAt } = field;
  const ground = paintGround(data, field, { capabilities: { getMaxAnisotropy: () => 1 } }, 64, streets);
  const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS)));
  const landmarks = buildLandmarks(buildings.records, heightAt, buildings.grid);
  const trees = buildTrees(data, heightAt, buildings, ground, streets);
  const standing = (x, z) => Math.max(heightAt(x, z), landmarks.floorAt(x, z, heightAt(x, z) + 0.5)); // as in main.js
  const props = buildStreetProps(standing, ground, buildings);
  const signs = buildStreetSigns({ frames: markings.frames, marks, heightAt, streets });
  const floorAt = (x, z, y) => Math.max(heightAt(x, z) + Math.max(0, streets.lift(x, z)), landmarks.floorAt(x, z, y));
  const floor = (x, z) => Math.max(standing(x, z), heightAt(x, z) + streets.lift(x, z)); // where people stand, curbs included
  const paths = () => buildPathGeometry({ data, field, heightAt, buildings, ground, floorAt: landmarks.floorAt, skipIds: new Set(Object.keys(LANDMARKS)), streets, markings }); // slow
  return { paths, data, field, heightAt, standing, floor, floorAt, streets, ground, buildings, landmarks, trees, props, signs };
}

// Every triangle of an object in world space: each(ax, ay, az, bx, ..., cz). Instanced meshes are unrolled.
export function triangles(object, each) {
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], m = new THREE.Matrix4();
  object.updateMatrixWorld(true);
  object.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry, a = g.attributes.position, n = g.index ? g.index.count : a.count;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
      for (let i = 0; i < n; i += 3) {
        for (let j = 0; j < 3; j++) p[j].fromBufferAttribute(a, g.index ? g.index.getX(i + j) : i + j).applyMatrix4(m);
        each(p[0].x, p[0].y, p[0].z, p[1].x, p[1].y, p[1].z, p[2].x, p[2].y, p[2].z);
      }
    }
  });
}
