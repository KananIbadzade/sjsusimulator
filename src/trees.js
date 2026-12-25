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
import { toPts, inside, closest, rng } from './geom.js';
import { keptClear, PLANTED } from './places.js';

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

function palmFrond(len, width, lift, droop, seg = 2) {
  // Arched low-poly palm blade along +Z from origin, folded slightly down the spine for crisp two-tone shading.
  const pts = [], n = seg + 1;
  for (let i = 0; i < n; i++) {
    const t = i / seg;
    const z = len * t;
    const y = lift * t - droop * t * t;
    const w = width * Math.sin(Math.min(1, t * 1.12) * Math.PI) + (i === 0 ? 0.08 : 0);
    pts.push([z, y, w]);
  }
  const pos = [];
  const tri = (a, b, c) => { pos.push(...a, ...b, ...c); };
  for (let i = 0; i < seg; i++) {
    const [z0, y0, w0] = pts[i], [z1, y1, w1] = pts[i + 1];
    const c0 = [0, y0 + 0.08, z0], l0 = [-w0, y0 - 0.12, z0], r0 = [w0, y0 - 0.12, z0];
    const c1 = [0, y1 + 0.06, z1], l1 = [-w1, y1 - 0.14, z1], r1 = [w1, y1 - 0.14, z1];
    if (i === seg - 1) {
      const tip = [0, y1 - 0.08, z1];
      tri(c0, l0, tip); tri(c0, tip, r0);
      tri(c0, tip, l0); tri(c0, r0, tip); // double-sided so underside is visible from ground level
    } else {
      tri(c0, l0, l1); tri(c0, l1, c1);
      tri(c0, c1, r1); tri(c0, r1, r0);
      tri(c0, l1, l0); tri(c0, c1, l1);
      tri(c0, r1, c1); tri(c0, r0, r1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function prototypes() {
  const trunk = new THREE.Color(palette.trunk), white = new THREE.Color(1, 1, 1);
  const palmBark = new THREE.Color('#806d59'), palmSkirt = new THREE.Color('#b69567'), dateBark = new THREE.Color('#825f3f');
  const stem = (h, seg = 6) => part(new THREE.CylinderGeometry(0.14, 0.22, h, seg).translate(0, h / 2, 0), trunk, 0);
  const blob = (r, x, y, z, detail = 1) => part(new THREE.IcosahedronGeometry(r, detail).scale(1, 0.85, 1).translate(x, y, z), white, 1, new THREE.Vector3(0, 4.0, 0));
  const broad = mergeGeometries([stem(3.2), blob(2.5, 0, 4.4, 0), blob(1.7, 1.3, 3.6, 0.6), blob(1.6, -1.1, 3.8, -0.7)]);
  const cone = (r, h, y, seg = 7) => part(new THREE.ConeGeometry(r, h, seg).translate(0, y, 0), white, 1);
  const conifer = mergeGeometries([stem(2), cone(2.2, 3.6, 3.2), cone(1.7, 3.0, 5.0), cone(1.1, 2.4, 6.7)]);

  // California Fan Palm (tall ringed trunk, dry golden-tan frond skirt, radiating fan crown).
  const fanParts = [
    part(new THREE.CylinderGeometry(0.20, 0.34, 10.2, 7).translate(0, 5.1, 0), palmBark, 0),
    part(new THREE.CylinderGeometry(0.42, 0.56, 2.3, 7).translate(0, 8.9, 0), palmSkirt, 0),
    part(new THREE.IcosahedronGeometry(0.55, 0).scale(1, 0.75, 1).translate(0, 10.25, 0), white, 1),
  ];
  for (let i = 0; i < 6; i++) fanParts.push(part(palmFrond(2.5, 0.68, 0.45, 1.25).rotateY(i * Math.PI / 3).translate(0, 10.15, 0), white, 1));
  for (let i = 0; i < 5; i++) fanParts.push(part(palmFrond(2.2, 0.60, 1.35, 1.05).rotateY(i * Math.PI * 2 / 5 + 0.35).translate(0, 10.35, 0), white, 1));
  const fanPalm = mergeGeometries(fanParts);

  // Canary Island Date Palm (thick pineapple trunk, wide arching feather crown — 7th St Plaza Fountain).
  const dateParts = [
    part(new THREE.CylinderGeometry(0.38, 0.50, 5.6, 8).translate(0, 2.8, 0), dateBark, 0),
    part(new THREE.CylinderGeometry(0.64, 0.44, 1.1, 8).translate(0, 5.9, 0), palmSkirt, 0),
    part(new THREE.IcosahedronGeometry(0.75, 0).scale(1, 0.7, 1).translate(0, 6.5, 0), white, 1),
  ];
  for (let i = 0; i < 7; i++) dateParts.push(part(palmFrond(3.7, 0.72, 0.55, 1.75).rotateY(i * Math.PI * 2 / 7).translate(0, 6.35, 0), white, 1));
  for (let i = 0; i < 7; i++) dateParts.push(part(palmFrond(3.2, 0.64, 1.75, 1.45).rotateY(i * Math.PI * 2 / 7 + 0.45).translate(0, 6.6, 0), white, 1));
  const datePalm = mergeGeometries(dateParts);

  // Low-poly far LOD prototypes (~70-85% fewer triangles, identical silhouettes & lighting).
  const broadFar = mergeGeometries([stem(3.0, 4), blob(2.7, 0, 4.2, 0, 0)]);
  const coniferFar = mergeGeometries([stem(2.0, 4), cone(2.3, 6.4, 4.8, 5)]);
  const fanFar = mergeGeometries([
    part(new THREE.CylinderGeometry(0.20, 0.32, 10.2, 5).translate(0, 5.1, 0), palmBark, 0),
    part(new THREE.CylinderGeometry(0.45, 0.55, 2.2, 5).translate(0, 8.9, 0), palmSkirt, 0),
    part(new THREE.IcosahedronGeometry(2.1, 0).scale(1, 0.55, 1).translate(0, 10.4, 0), white, 1),
  ]);
  const dateFar = mergeGeometries([
    part(new THREE.CylinderGeometry(0.38, 0.48, 5.8, 5).translate(0, 2.9, 0), dateBark, 0),
    part(new THREE.IcosahedronGeometry(3.1, 0).scale(1, 0.55, 1).translate(0, 6.9, 0), white, 1),
  ]);
  return { near: [broad, conifer, fanPalm, datePalm], far: [broadFar, coniferFar, fanFar, dateFar] };
}

// Surveyed SJSU palm rows (Paseo de San Carlos west colonnade, 7th St Plaza Fountain, and 7th St Paseo).
function campusPalms() {
  const out = []; // [x, z, kind (2=fan, 3=date), height_m, rad_m]
  // 1. Paseo de San Carlos: a California Fan Palm row beside each of the two walks behind Boccardo Gate. The 2020 LiDAR shows
  //    ten tops in each row, 7.1 m apart, 11 to 13 m high with the same narrow crowns on both sides. A street level photo of
  //    the West Garage gives the south row its distance from the walk.
  const ux = 0.8585, uz = -0.5128, vx = 0.5128, vz = 0.8585;
  for (let k = 0; k < 10; k++) for (const side of [-5.5, 14.1]) {
    const s = 14 + 7.1 * k;
    out.push([-226.0 + ux * s + vx * side, 232.6 + uz * s + vz * side, 2, 11.9, 2.4]);
  }
  // 2. 7th Street Plaza Fountain — 4 Canary Island Date Palms framing the fountain corners
  for (const [lu, lv] of [[-5.4, -5.2], [5.4, -5.2], [-5.4, 5.2], [5.4, 5.2]]) {
    out.push([39.0 + ux * lu + vx * lv, 74.3 + uz * lu + vz * lv, 3, 8.6, 3.6]);
  }
  // 3. 7th Street Paseo twin California Fan Palm rows (from Fountain NNW past SWC, Event Center, CCB, Music, SU)
  const u7x = -0.5023, u7z = -0.8647, v7x = 0.8647, v7z = -0.5023;
  for (let s = 4; s <= 174; s += 10.6) {
    const cx = 31.7 + u7x * s, cz = 57.6 + u7z * s;
    const eastOff = s >= 145 ? 6.6 : 8.6; // clear Student Union west edge
    out.push([cx + v7x * -8.6, cz + v7z * -8.6, 2, 12.6, 2.5]);
    out.push([cx + v7x * eastOff, cz + v7z * eastOff, 2, 12.6, 2.5]);
  }
  // 4. Tower Hall Entry Axis — twin towering California Fan Palms flanking the brick walk (exact LiDAR heights)
  out.push([-231.7, 18.8, 2, 19.2, 2.8]);
  out.push([-221.7, 28.8, 2, 19.0, 2.8]);
  out.push([-225.2, 15.0, 2, 8.6, 2.1]);
  out.push([-215.5, 25.0, 2, 8.4, 2.1]);
  // 5. SRAC Aquatics Complex — California Fan Palm row along east Big Pool / CV2 wall + south gate palms
  const sOx = 124.15, sOz = 87.0;
  for (const pv of [-18, -8, 2, 12, 22]) {
    out.push([sOx + ux * 95.8 + vx * pv, sOz + uz * 95.8 + vz * pv, 2, 12.6, 2.5]);
  }
  for (const [pu, pv] of [[20.5, 40.6], [53.2, 40.6]]) {
    out.push([sOx + ux * pu + vx * pv, sOz + uz * pu + vz * pv, 2, 8.8, 2.1]);
  }
  // 6. Campus Village Quad, CVB Front Portico, Paseo de San Carlos (CVC north) & Joe West Hall Palm Rows
  const qOx = 285.0, qOz = 38.0;
  for (const qu of [-9.5, -1.5, 6.5, 14.5, 22.0]) {
    out.push([qOx + ux * qu + vx * -16.0, qOz + uz * qu + vz * -16.0, 2, 13.8, 2.5]);
    out.push([qOx + ux * qu + vx * 20.6, qOz + uz * qu + vz * 20.6, 2, 13.8, 2.5]);
  }
  for (const qv of [-11.5, -5.8, 0.0, 5.8, 11.5]) {
    out.push([qOx + ux * 28.2 + vx * qv, qOz + uz * 28.2 + vz * qv, 2, 11.8, 2.3]);
  }
  for (const qu of [-16.0, -6.5, 3.0, 12.5, 22.0, 31.5, 41.0, 50.5]) {
    out.push([qOx + ux * qu + vx * -84.2, qOz + uz * qu + vz * -84.2, 2, 15.2, 2.6]);
  }
  for (const [qu, qv, ph] of [[-14.5, -49.0, 13.5], [-14.5, -35.0, 12.8], [-15.5, 29.0, 13.2], [-15.5, 73.0, 13.4]]) {
    out.push([qOx + ux * qu + vx * qv, qOz + uz * qu + vz * qv, 2, ph, 2.5]);
  }
  // 7. West Garage 4th St palm row south of central stair tower
  for (const [px, pz] of [[-169.1, 342.6], [-164.0, 351.2], [-158.9, 359.8], [-153.7, 368.3], [-148.6, 376.9], [-143.5, 385.5]]) {
    out.push([px, pz, 2, 16.5, 2.6]);
  }
  return out;
}

export function buildTrees(data, heightAt, buildings, ground, streets = null) {
  const r = rng(42), pts = [];
  const inBuilding = (x, z) => buildings.grid.at(x, z).some(b => inside(b.rings, x, z));
  const street = { back: 0, shifted: 0, removed: 0, out: {} };
  const free = (x, z) => !ground.blocked(x, z) && ![[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].some(([a, b]) => inBuilding(x + a, z + b));
  // A palm row is laid out by its spacing, so a trunk can land on a walk that crosses the row: it goes to the edge of the walk.
  const hard = (x, z) => ground.plazas?.findLast(p => inside([p.ring], x, z))?.hard;
  const walks = data.treeSpecs?.length ? data.paths.filter(p => p.k === 'path').map(p => {
    const pts = toPts(p.p), clear = Math.max(p.w, 3.2) / 2 + 0.8, box = [0, 1].flatMap(k => [Math.min(...pts.map(q => q[k])) - clear, Math.max(...pts.map(q => q[k])) + clear]);
    return { pts, clear, box };
  }) : [];
  const offWalk = ([x, z, ...palm]) => {
    let to = [x, z];
    for (let turn = 0; turn < 3; turn++) for (const { pts, clear, box } of walks) if (to[0] >= box[0] && to[0] <= box[1] && to[1] >= box[2] && to[1] <= box[3]) for (let i = 0; i + 1 < pts.length; i++) {
      const [px, pz, d2] = closest(...to, ...pts[i], ...pts[i + 1]), d = Math.sqrt(d2);
      if (d < clear && !hard(...to)) to = d > 0.01 ? [px + (to[0] - px) / d * clear, pz + (to[1] - pz) / d * clear] : to;
    }
    return Math.hypot(to[0] - x, to[1] - z) < 3 && !inBuilding(...to) ? [...to, ...palm] : [x, z, ...palm];
  };
  const palms = data.treeSpecs && data.treeSpecs.length ? campusPalms().filter(([x, z]) => !inBuilding(x, z)).map(offWalk) : [];
  // Places where a landmark stands on open ground that ground.blocked() does not know about. Zones that the painted
  // plazas now block completely (7th St Plaza Fountain, Science bench planter, MLK east breezeway, MDA magnolia
  // planter, the two SRAC pool decks, CVC courtyard) were dropped: blocked() already keeps trees out of them.
  const clearZone = (x, z) => {
    if ((x + 226.0) ** 2 + (z - 232.6) ** 2 < 144) return false; // Boccardo Gate
    if ((x - 5.0) ** 2 + (z - 113.0) ** 2 < 36) return false;    // Sweeney North tunnel mouth
    if ((x + 12.0) ** 2 + (z - 164.0) ** 2 < 81) return false;   // Sweeney West tunnel mouth
    if ((x + 22.0) ** 2 + (z - 170.0) ** 2 < 81) return false;   // Sweeney -> MacQuarrie walkway
    if ((x + 151.9) ** 2 + (z - 164.4) ** 2 < 49) return false;  // SPXC South tunnel mouth
    if ((x + 166.7) ** 2 + (z - 138.9) ** 2 < 49) return false;  // SPXC North tunnel mouth
    if ((x + 170.4) ** 2 + (z - 158.8) ** 2 < 25) return false;  // YUH / SPXC alley passage
    if ((x + 218.5) ** 2 + (z - 121.0) ** 2 < 56.25) return false; // Uchida Bike Cage enclosure
    if ((x + 191.0) ** 2 + (z - 60.2) ** 2 < 81) return false;     // Tower Lawn circular fountain
    if ((x + 238.5) ** 2 + (z - 22.8) ** 2 < 12.25) return false;  // Tower Axis north bench planter
    if ((x + 229.5) ** 2 + (z - 35.5) ** 2 < 12.25) return false;  // Tower Axis south bench planter
    if ((x + 300.0) ** 2 + (z - 10.0) ** 2 < 49) return false;     // MLK Library south bamboo walkway
    if ((x + 175.0) ** 2 + (z + 60.0) ** 2 < 144) return false;    // Spartan Rose Garden beds & bell
    if ((x + 120.7) ** 2 + (z + 52.5) ** 2 < 56.25) return false;  // Smith & Carlos terracotta seating circle
    if ((x + 120.0) ** 2 + (z + 33.2) ** 2 < 25) return false;     // Smith & Carlos statue podium
    if ((x + 35.0) ** 2 + (z - 12.5) ** 2 < 121) return false;     // Paseo de San Antonio cafe plaza (south of CCB)
    if ((x - 6.3) ** 2 + (z + 29.2) ** 2 < 36) return false;       // Music Concert Hall front stairs
    // SRAC connected Aquatics Complex (CV2 concrete walk + south promenade)
    const srx = x - 124.15, srz = z - 87.0;
    const su = srx * 0.8585 - srz * 0.5128, sv = srx * 0.5128 + srz * 0.8585;
    if (su > 97.6 && su < 104.4 && sv > -46.5 && sv < 48.0) return false;   // CV2 <-> Big Pool concrete walk
    if (su > -56.5 && su < 96.0 && sv > 42.5 && sv < 50.8) return false;    // south SRAC paver promenade
    // Campus Village uphill ramp corridor, central quad axial promenade and CV2 SW corner terrace
    const qrx = x - 285.0, qrz = z - 38.0;
    const qu = qrx * 0.8585 - qrz * 0.5128, qv = qrx * 0.5128 + qrz * 0.8585;
    if (qu > -102.0 && qu < -20.0 && qv > -4.5 && qv < 18.5) return false;
    if (qu > -24.5 && qu < 34.5 && qv > -17.5 && qv < 22.5) return false;
    if (qu > -23.0 && qu < -2.0 && qv > -76.0 && qv < -16.0) return false;
    if ((x + 178.8) ** 2 + (z - 324.5) ** 2 < 100) return false;   // West Garage 4th St entrance portal
    if ((x + 105.4) ** 2 + (z - 367.2) ** 2 < 81) return false;    // West Garage SE stair tower & wall sign
    if ((x + 193.5) ** 2 + (z - 229.8) ** 2 < 81) return false;    // West Garage NE stair entry steps
    if ((x + 64.8) ** 2 + (z - 331.8) ** 2 < 144) return false;    // Duncan Hall South San Salvador plaza & globe lamps
    if ((x + 81.3) ** 2 + (z - 341.2) ** 2 < 49) return false;     // Duncan Hall South blue shuttle shelter
    if ((x + 73.1) ** 2 + (z - 332.7) ** 2 < 64) return false;     // Duncan Hall South tunnel mouth
    if ((x + 93.1) ** 2 + (z - 299.2) ** 2 < 121) return false;    // Duncan Hall Central Courtyard walk
    if ((x + 107.2) ** 2 + (z - 307.7) ** 2 < 100) return false;   // Duncan Hall Central Courtyard west lawn
    if ((x + 113.1) ** 2 + (z - 265.8) ** 2 < 81) return false;    // Duncan Hall North tunnel mouth (ISB side)
    if ((x + 73.9) ** 2 + (z - 242.4) ** 2 < 64) return false;     // Duncan Hall NE corner wrap-around steps
    if ((x + 61.6) ** 2 + (z - 251.3) ** 2 < 49) return false;     // Duncan Hall East switchback ADA ramp
    return true;
  };
  if (data.treeSpecs && data.treeSpecs.length) {
    // Real LiDAR trees: [x, z, height_m, crownRadius_m, ...]
    // On the streets of street_edges.js a tree stands behind the curb instead of being dropped by the old path mask.
    const back = [];
    for (let i = 0; i < data.treeSpecs.length; i += 4) {
      const x = data.treeSpecs[i], z = data.treeSpecs[i + 1], h = data.treeSpecs[i + 2], rad = data.treeSpecs[i + 3];
      const clear = clearZone(x, z), old = free(x, z) && clear, t = streets ? streets.tree(x, z, inBuilding) : null;
      if (t) {
        if (t.why || !clear) { const why = t.why || 'kept clear for a landmark'; street.out[why] = (street.out[why] || 0) + 1; if (old) street.removed++; }
        else { if (!old) street.back++; if (t.move > 0.01) street.shifted++; }
      }
      const cut = keptClear(x, z) || palms.some(([px, pz]) => (x - px) ** 2 + (z - pz) ** 2 < 25); // it still draws its random numbers below, so all other trees stay the same
      if (!old) {
        if (t && !t.why && clear) back.push([t.x, t.z, h >= 13 && h / Math.max(rad, 1.5) > 4.2 ? 1 : 0, h, rad, { back: true, gone: cut, x: t.x, z: t.z }]);
        continue;
      }
      const conifer = h >= 13 && h / Math.max(rad, 1.5) > 4.2 ? 1 : (r() < 0.08 ? 1 : 0);
      pts.push([t?.x ?? x, t?.z ?? z, conifer, h, rad, t || cut ? { x, z, gone: cut || !!t?.why } : undefined]);
    }
    for (const [x, z, ...p] of palms) pts.push([x, z, ...p, { x, z, gone: keptClear(x, z) }]); // `clear` of a place takes a surveyed palm away too
    pts.push(...back);
    for (const [x, z, kind, h, rad, color] of PLANTED) pts.push([x, z, kind, h, rad, { x, z, planted: true, color }]);
  } else {
    // the landmark clear zones apply here too, so a campus without LiDAR canopy data keeps the same plazas and steps open
    for (let i = 0; i < data.trees.length; i += 2) if (!inBuilding(data.trees[i], data.trees[i + 1]) && clearZone(data.trees[i], data.trees[i + 1])) pts.push([data.trees[i], data.trees[i + 1], r() < 0.15 ? 1 : 0, 0, 0]);
    // clustered scatter fallback when no LiDAR canopy data exists
    const ph = [r() * 6.3, r() * 6.3, r() * 6.3];
    const grove = (x, z) => (Math.sin(x / 37 + ph[0]) + Math.sin(z / 29 + ph[1]) + Math.sin((x + z) / 53 + ph[2])) / 3;
    const scatter = (ring, step, keep, conifers) => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [x, z] of ring[0]) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
      for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
        const px = x + r() * step, pz = z + r() * step;
        if (grove(px, pz) + r() * 0.5 < keep || !inside(ring, px, pz) || !free(px, pz) || !clearZone(px, pz)) continue;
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
  const protos = prototypes(), material = solidMaterial(false, true), cells = new Map();
  for (const p of pts) {
    const o = p[5] || { x: p[0], z: p[1] }, k = `${Math.floor(o.x / CELL)},${Math.floor(o.z / CELL)}`; // the cell of the unmoved tree
    if (!cells.has(k)) cells.set(k, [[], [], [], []]);
    cells.get(k)[p[2]].push(p);
  }
  const group = new THREE.Group(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const crowns = palette.crowns.map(c => new THREE.Color(c)), conifer = new THREE.Color(palette.conifer);
  const fanGreen = new THREE.Color('#5a8642'), dateGreen = new THREE.Color('#477836');
  const entries = [], r1 = r, r2 = rng(4), r3 = rng(9);
  let triangles = 0;
  for (const lists of cells.values()) lists.forEach((list, kind) => {
    if (!list.length) return;
    const nearMesh = new THREE.InstancedMesh(protos.near[kind], material, list.filter(p => !p[5]?.gone).length);
    let i = 0;
    // Returned street trees draw from their own random stream, and a removed one still draws, so all others stay the same.
    list.forEach(([x, z, , h, rad, note]) => {
      const r = note?.planted ? r3 : note?.back ? r2 : r1;
      let sx, sy;
      if (kind === 2) {
        sy = (h ? h / 11.4 : 1) * (0.94 + r() * 0.14);
        sx = (rad ? rad / 2.5 : 1) * (0.94 + r() * 0.12);
      } else if (kind === 3) {
        sy = (h ? h / 8.0 : 1) * (0.95 + r() * 0.10);
        sx = (rad ? rad / 3.6 : 1) * (0.95 + r() * 0.10);
      } else {
        sy = h ? Math.min(3.0, Math.max(0.65, h / (kind ? 7.8 : 6.6))) : (0.75 + r() * 0.55) * (0.9 + r() * 0.25);
        sx = rad ? Math.min(2.3, Math.max(0.65, rad / (kind ? 2.4 : 2.8))) : (0.75 + r() * 0.55);
      }
      q.setFromAxisAngle(up, r() * Math.PI * 2);
      m4.compose(new THREE.Vector3(x, heightAt(x, z) - 0.15, z), q, new THREE.Vector3(sx, sy, sx));
      const base = note?.color ? new THREE.Color(note.color) : kind === 2 ? fanGreen : kind === 3 ? dateGreen : kind ? conifer : crowns[Math.floor(r() * crowns.length)];
      col.copy(base).offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.08, (r() - 0.5) * 0.06);
      if (note?.gone) return;
      nearMesh.setMatrixAt(i, m4);
      nearMesh.setColorAt(i++, col);
    });
    if (!nearMesh.count) return;
    nearMesh.computeBoundingSphere();
    const farMesh = new THREE.InstancedMesh(protos.far[kind], material, nearMesh.count);
    farMesh.instanceMatrix = nearMesh.instanceMatrix;
    farMesh.instanceColor = nearMesh.instanceColor;
    farMesh.boundingSphere = nearMesh.boundingSphere;
    farMesh.visible = false;
    triangles += nearMesh.count * protos.near[kind].attributes.position.count / 3;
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
  const treeGrid = new Map();
  const GCELL = 32;
  for (const p of pts) {
    if (p[5]?.gone) continue;
    const k = `${Math.floor(p[0] / GCELL)},${Math.floor(p[1] / GCELL)}`;
    let bucket = treeGrid.get(k);
    if (!bucket) treeGrid.set(k, bucket = []);
    bucket.push(p[0], p[1]);
  }
  const nearCount = (x, z, r = 24) => {
    const r2 = r * r, cx = Math.floor(x / GCELL), cz = Math.floor(z / GCELL);
    let n = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const bucket = treeGrid.get(`${cx + dx},${cz + dz}`);
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i += 2) {
        const ax = bucket[i] - x, az = bucket[i + 1] - z;
        if (ax * ax + az * az <= r2) n++;
      }
    }
    return n;
  };
  // Any tree within r metres, as [x, z], or null: for a bird that sings or a leaf that falls.
  const oneNear = (x, z, r) => {
    let found = null, n = 0;
    const cx = Math.floor(x / GCELL), cz = Math.floor(z / GCELL);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const bucket = treeGrid.get(`${cx + dx},${cz + dz}`) || [];
      for (let i = 0; i < bucket.length; i += 2) if (Math.hypot(bucket[i] - x, bucket[i + 1] - z) < r && Math.random() * ++n < 1) found = [bucket[i], bucket[i + 1]];
    }
    return found;
  };
  return { group, update, setQuality, nearCount, oneNear, stats: { trees: pts.filter(p => !p[5]?.gone).length, street, drawCalls: entries.length, triangles } };
}
