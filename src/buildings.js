// buildings.js: every ordinary building, extruded from its OSM footprint.
//
// - Each building stands on a level pad: the median ground height along its outline. Walls start below the lowest
//   ground point so nothing floats on a slope; facade details are measured from the pad so doors and floors line up.
// - Flat roofs get a parapet. roof:shape gabled / hipped / pyramidal get a simple pitched roof over the footprint's
//   minimum-area rectangle (only when the footprint is close to that rectangle; otherwise flat).
// - Everything is batched into ~250 m chunks: one merged geometry and one draw call per chunk, all sharing ONE
//   ShaderMaterial. The shader draws windows, floor lines, a base course and a cornice band from per-vertex attributes
//   (no textures, no extra geometry), and fades the detail out with distance before it can shimmer.
// - Landmark ids (src/landmarks/) are skipped here; they still collide via their footprint.
import * as THREE from 'three';
import { U, LIGHT, FOG, SURFACE, palette } from './look.js';
import { toPts, hash, area, Grid } from './geom.js';
import { CAMPUS_GARAGE, garageHeight } from './campus_garages.js';
import { outsideZone } from './ground.js';

const CHUNK = 250;
const SMALL = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'shed', 'garage', 'hut', 'cabin']);
const OUTBUILDING = new Set(['shed', 'garage', 'hut', 'cabin']);
const NON_RES = new Set(['commercial', 'retail', 'parking', 'industrial', 'warehouse', 'garages', 'apartments', 'civic', 'university', 'college']);

const HERITAGE_RE = /tower hall|washington square|dwight bentel|spartan memorial|music|art building|administration/i;
const BRICK_RE = /hugh gillis|dudley moorhead|sweeney|clark hall|duncan hall|macquarrie|science building|washburn|joe west|industrial studies|faculty offices|uchida|central classroom/i;
const MODERN_RE = /king.*library|engineering|student union|interdisciplinary|recreation|business tower|boccardo|wellness|health center|event center|campus village|athletics center|hammer theatre|city hall|the grad|alquist/i;
const GARAGE_RE = /garage/i;
const BROWNSTONE_RE = /paseo plaza|paseo villas/i;
const DOWNTOWN_GREY_RE = /101 san fernando|colonnade/i;
const CREAM_TILE_RE = /jeanne d.?arc|john xxiii/i;

const pick = (list, t) => list[Math.min(list.length - 1, Math.floor(t * list.length))];

export function archetype(b, small, j, zone = null) {
  const n = b.name || '', k = b.kind || '';
  const j2 = hash(b.id + 'r');
  if (GARAGE_RE.test(n) || k === 'parking') return { wall: palette.wallGarage, roof: palette.roof, roofFlat: palette.roofFlatDark, glassWide: true };
  if (HERITAGE_RE.test(n)) return { wall: palette.wallHeritage, roof: palette.roofPitched, glassWide: false };
  if (BRICK_RE.test(n)) return { wall: palette.wallBrick, roof: palette.roof, glassWide: false };
  if (MODERN_RE.test(n)) return { wall: palette.wallModern, roof: palette.roof, glassWide: true };
  if (BROWNSTONE_RE.test(n)) return { wall: palette.wallDowntown[0], roof: palette.roofPitched, roofFlat: palette.roofFlatDark, glassWide: false };
  if (DOWNTOWN_GREY_RE.test(n)) return { wall: palette.wallDowntown[1], roof: palette.roof, roofFlat: palette.roofFlatDark, glassWide: true };
  if (CREAM_TILE_RE.test(n)) return { wall: palette.wallHeritage, roof: palette.roofPitched, roofFlat: palette.roof, glassWide: false };
  if (k === 'church' || k === 'civic') return { wall: pick(palette.wallCivic, j), roof: j2 < 0.5 ? palette.roofSlate : palette.roofPitched, roofFlat: palette.roofFlatDark, glassWide: false };
  if (k === 'commercial' || k === 'retail') return { wall: pick(palette.wallRetail, j), roof: palette.roofSlate, roofFlat: palette.roofFlatDark, glassWide: true };
  if (zone === 'downtown' && b.h >= 12) return { wall: pick(palette.wallDowntown, j), roof: palette.roof, roofFlat: palette.roofFlatDark, glassWide: true };
  if (b.h >= 24) return { wall: palette.wallModern, roof: palette.roof, roofFlat: palette.roofFlatDark, glassWide: true };
  if (k === 'apartments' || k === 'dormitory') return { wall: pick(b.h >= 14 ? palette.wallDowntown : palette.wallRes, j), roof: pick(palette.roofShingle, j2), roofFlat: palette.roofFlatDark, glassWide: b.h >= 14 };
  if (small || (zone === 'neighborhood' && b.h <= 10.5 && !NON_RES.has(k))) {
    return { wall: pick(palette.wallRes, j), roof: pick(palette.roofShingle, j2), glassWide: false };
  }
  return { wall: j < 0.25 ? palette.wallModern : palette.wall, roof: palette.roofPitched, glassWide: false };
}

// Infer a pitched roof shape for untagged neighborhood houses (2020 LiDAR shows ~300 pitched homes
// one block outside campus where OSM left roof:shape empty) and rectangular churches / Jeanne d'Arc Manor.
export function inferredRoof(b, outer, rings, zone, j) {
  if (b.roof) return b.roof;
  if (rings.length !== 1 || zone === 'campus') return null;
  const n = b.name || '', k = b.kind || '';
  if (CREAM_TILE_RE.test(n)) return 'hipped';
  if (k === 'church') return 'gabled';
  if (zone === 'downtown' || OUTBUILDING.has(k) || NON_RES.has(k)) return null;
  const a = area(outer);
  const houseLike = SMALL.has(k) || k === 'residential' || (zone === 'neighborhood' && a >= 55 && a <= 320);
  if (!houseLike || b.h < 4.2 || b.h > 10.5 || a < 55 || a > 340) return null;
  return j < 0.55 ? 'hipped' : 'gabled';
}

// Per vertex: position, normal, color, aFac (u along the wall, v above the pad, wall top above the pad, kind),
// aStyle (floor height, window width, bay width, span of whole bays). kind 0 = roof, 1 = facade, 2 = plain wall.
class Batch {
  constructor() { this.P = []; this.N = []; this.C = []; this.F = []; this.S = []; }
  tri(verts, n, col, fac = [], style = NO_STYLE) { // verts: [[x, y, z], [u, v]?]
    for (const [p, uv] of verts) {
      this.P.push(...p); this.N.push(...n); this.C.push(...col);
      this.F.push(uv ? uv[0] : 0, uv ? uv[1] : 0, fac[0] ?? 0, fac[1] ?? 0); this.S.push(...style);
    }
  }
  quad(a, b, c, d, n, col, fac, style) { this.tri([a, b, c, a, c, d], n, col, fac, style); }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('aFac', new THREE.Float32BufferAttribute(this.F, 4));
    g.setAttribute('aStyle', new THREE.Float32BufferAttribute(this.S, 4));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  }
}
const NO_STYLE = [3.6, 0, 1, 0];
const rgb = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

// Outward wall normal of edge a->b (outer rings are counter-clockwise in x/z, holes the other way; fetch_campus.py
// orients them), so this points away from the solid for both.
const outward = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [dz / L, 0, -dx / L]; };

// Miter-offset a ring by d metres toward its solid side.
function inset(r, d) {
  return r.map((p, i) => {
    const n1 = outward(r[(i - 1 + r.length) % r.length], p), n2 = outward(p, r[(i + 1) % r.length]);
    let mx = n1[0] + n2[0], mz = n1[2] + n2[2]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const k = d / Math.max(0.5, mx * n1[0] + mz * n1[2]);
    return [p[0] - mx * k, p[1] - mz * k];
  });
}

// Walls of one ring from y0 to y1. Window bays are centred on each wall, so corners never cut a window in half.
function walls(B, r, y0, y1, base, top, col, kind, style) {
  const bay = style[2];
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.05) continue;
    const count = Math.max(0, Math.floor((L - 1) / bay)), o = (L - count * bay) / 2, st = [style[0], style[1], bay, count * bay];
    const v0 = y0 - base, v1 = y1 - base;
    B.quad([[a[0], y0, a[1]], [-o, v0]], [[b[0], y0, b[1]], [L - o, v0]], [[b[0], y1, b[1]], [L - o, v1]], [[a[0], y1, a[1]], [-o, v1]],
      outward(a, b), col, [top, kind], st);
  }
}

function cap(B, rings, y, col) {
  const V = THREE.Vector2, contour = rings[0].map(p => new V(p[0], p[1])), holes = rings.slice(1).map(r => r.map(p => new V(p[0], p[1])));
  const all = [contour, ...holes].flat();
  for (const f of THREE.ShapeUtils.triangulateShape(contour, holes)) B.tri(f.map(i => [[all[i].x, y, all[i].y]]), [0, 1, 0], col);
}

// Minimum-area rectangle over the convex hull edges: [cx, cz, ux, uz (long axis), L, W].
function obb(r) {
  let best = null;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.5) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
    for (const p of r) { const s = p[0] * ux + p[1] * uz, t = -p[0] * uz + p[1] * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    if (!best || (s1 - s0) * (t1 - t0) < best.A) best = { A: (s1 - s0) * (t1 - t0), ux, uz, s: (s0 + s1) / 2, t: (t0 + t1) / 2, L: s1 - s0, W: t1 - t0 };
  }
  const { ux, uz, s, t } = best, cx = s * ux - t * uz, cz = s * uz + t * ux;
  return best.L >= best.W ? [cx, cz, ux, uz, best.L, best.W, best.A] : [cx, cz, -uz, ux, best.W, best.L, best.A];
}

// Gabled, hipped or pyramidal roof over the rectangle, ridge along the long axis, 0.4 m overhang.
function pitchedRoof(B, box, shape, eave, rise, wallCol, roofCol, base) {
  const [cx, cz, ux, uz, L0, W0] = box, ov = 0.4, L = L0 / 2 + ov, W = W0 / 2 + ov;
  const at = (s, t, y) => [cx + ux * s - uz * t, eave + y, cz + uz * s + ux * t];
  const half = shape === 'gabled' ? L : shape === 'pyramidal' ? 0 : Math.max(0, L - W);
  const ridge = rise * (W / (W0 / 2)); // the overhang continues the slope down past the eave line
  const yE = rise - ridge;
  const face = (a, b, c, d) => { // planar quad (or triangle when c == d), normal from its corners
    const e1 = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), e2 = new THREE.Vector3(...c).sub(new THREE.Vector3(...a));
    let n = e1.cross(e2).normalize(); if (n.y < 0) n.negate();
    B.tri([[a], [b], [c]], n.toArray(), roofCol);
    if (c !== d) B.tri([[a], [c], [d]], n.toArray(), roofCol);
  };
  const r0 = at(-half, 0, rise), r1 = at(half, 0, rise);
  face(at(-L, -W, yE), at(L, -W, yE), r1, r0);
  face(at(L, W, yE), at(-L, W, yE), r0, r1);
  if (shape === 'gabled') { // gable end walls, on the wall plane
    for (const sgn of [-1, 1]) {
      const a = at(sgn * L0 / 2, -W0 / 2, 0), b = at(sgn * L0 / 2, W0 / 2, 0), c = at(sgn * L0 / 2, 0, rise);
      B.tri([[a, [0, a[1] - base]], [b, [0, b[1] - base]], [c, [0, c[1] - base]]], [ux * sgn, 0, uz * sgn], wallCol, [0, 2]);
    }
  } else {
    face(at(L, -W, yE), at(L, W, yE), r1, r1);
    face(at(-L, W, yE), at(-L, -W, yE), r0, r0);
  }
}

export function buildBuildings(data, heightAt, skip = new Set()) {
  const chunks = new Map(), grid = new Grid(16), records = [];
  let extruded = 0;
  const hsl = {};
  for (const b of data.buildings) {
    const rings = b.rings.map(toPts), outer = rings[0];
    // level pad: median ground along the outline (sampled every ~4 m)
    const g = [];
    for (let i = 0; i < outer.length; i++) {
      const p = outer[i], q = outer[(i + 1) % outer.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4));
      for (let k = 0; k < n; k++) g.push(heightAt(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n));
    }
    g.sort((x, y) => x - y);
    const base = g[g.length >> 1], foot = g[0] - 0.6;
    const campusGarage = CAMPUS_GARAGE.has(b.id);
    const h = garageHeight(b);
    const top = base + h;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of outer) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    const rec = { id: b.id, name: b.name, rings, base, top, h, box: [x0, z0, x1, z1] };
    records.push(rec);
    grid.add(rec, x0, z0, x1, z1);
    if (skip.has(b.id)) continue;
    extruded++;

    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const key = `${Math.floor(cx / CHUNK)},${Math.floor(cz / CHUNK)}`;
    if (!chunks.has(key)) chunks.set(key, new Batch());
    const B = chunks.get(key), j = hash(b.id), small = SMALL.has(b.kind);
    const zone = data.treeSpecs && data.treeSpecs.length ? outsideZone(cx, cz) : null;
    const arch = archetype(b, small, j, zone);
    new THREE.Color(arch.wall).getHSL(hsl);
    const wall = new THREE.Color().setHSL(hsl.h, hsl.s, Math.min(0.95, Math.max(0.18, hsl.l + (j - 0.5) * 2 * palette.wallJitter))).toArray();
    // facade grammar: floor height from levels, window size and rhythm varied per archetype
    const openGarage = campusGarage || b.kind === 'parking';
    const fh = openGarage ? 3.15 : b.lv ? Math.min(5, Math.max(2.8, (h - 1.5) / b.lv)) : small ? 2.9 : 3.6;
    const ww = small ? 1.0 : arch.glassWide ? 1.8 + hash(b.id + 'w') * 0.9 : 1.2 + hash(b.id + 'w') * 0.7;
    const gap = small ? 1.8 : arch.glassWide ? 0.65 + hash(b.id + 'b') * 0.55 : 1.1 + hash(b.id + 'b') * 1.2;
    const style = [fh, ww, ww + gap, 0];
    const wallKind = openGarage ? 3 : 1; // 3 = open parking decks in the shared facade shader

    const roofShape = inferredRoof(b, outer, rings, zone, j);
    const box = roofShape ? obb(outer) : null;
    const minFill = b.roof ? 0.72 : 0.78;
    const pitched = box && rings.length === 1 && area(outer) / box[6] > minFill && (b.roof || (box[5] >= 5 && box[5] <= 22));
    const flatRoof = arch.roofFlat || palette.roof;
    if (pitched) {
      const rise = Math.min(box[5] / 2 * Math.tan(THREE.MathUtils.degToRad(small ? 35 : 28)), b.h * 0.45), eave = top - rise;
      for (const r of rings) walls(B, r, foot, eave, base, eave - base, wall, wallKind, style);
      pitchedRoof(B, box, roofShape, eave, rise, wall, rgb(arch.roof, 0.92 + j * 0.16), base);
    } else if (area(outer) > 80) { // flat roof with a 0.7 m parapet
      const par = top + 0.7, trim = rgb(palette.trim), ins = rings.map(r => inset(r, 0.3));
      for (const r of rings) walls(B, r, foot, par, base, par - base, wall, wallKind, style);
      for (const r of ins) walls(B, [...r].reverse(), top, par, base, 0, trim, 2, NO_STYLE); // inner face, facing the roof
      rings.forEach((r, k) => { const s = ins[k]; // parapet top
        for (let i = 0; i < r.length; i++) { const n = (i + 1) % r.length;
          B.quad([[r[i][0], par, r[i][1]]], [[r[n][0], par, r[n][1]]], [[s[n][0], par, s[n][1]]], [[s[i][0], par, s[i][1]]], [0, 1, 0], trim); } });
      cap(B, ins, top, rgb(flatRoof, 0.94 + j * 0.12));
    } else {
      for (const r of rings) walls(B, r, foot, top, base, top - base, wall, wallKind, style);
      cap(B, rings, top, rgb(flatRoof));
    }
  }

  const material = buildingMaterial(), group = new THREE.Group();
  let triangles = 0;
  for (const B of chunks.values()) { const m = B.mesh(material); triangles += B.P.length / 9; group.add(m); }
  return { group, grid, records, material, stats: { buildings: extruded, chunks: chunks.size, drawCalls: chunks.size, triangles } };
}

// The ONE material for every extruded building. Restyle the facade here (window shapes, bands, glass) or add more
// window types keyed on an extra attribute; keep it a single shared material.
function buildingMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    uniforms: { ...U, uTrim: { value: new THREE.Color(palette.trim) }, uBase: { value: new THREE.Color(palette.base) }, uGlass: { value: new THREE.Color(palette.glass) } },
    vertexShader: /* glsl */`
      attribute vec4 aFac, aStyle;
      varying vec3 vWorld, vN, vCol; varying vec4 vFac, vStyle;
      void main() {
        vWorld = position; vN = normal; vCol = color; vFac = aFac; vStyle = aStyle;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}${SURFACE}
      uniform vec3 uTrim, uBase, uGlass;
      varying vec3 vWorld, vN, vCol; varying vec4 vFac, vStyle;
      void main() {
        vec3 n = normalize(vN), col = surface(vCol, n, vWorld);
        float u = vFac.x, v = vFac.y, top = vFac.z, kind = vFac.w, light = 0.0, pane = 0.0;
        if (kind > 0.5) {
          float fw = max(fwidth(u), fwidth(v)) + 1e-4;
          float detail = 1.0 - smoothstep(0.12, 0.5, fw);                 // fade fine lines out with distance
          col = mix(col, uBase, 1.0 - smoothstep(0.55 - fw, 0.55 + fw, v)); // base course
          if (kind > 2.5) { // open parking deck: a dark slit on each level, concrete band between
            float fh = vStyle.x, fy = v - floor(v / fh) * fh;
            float open = smoothstep(0.10, 0.18, fy) * (1.0 - smoothstep(fh * 0.62, fh * 0.74, fy));
            col = mix(col, mix(uGlass, vec3(0.15, 0.17, 0.19), 0.55), open * detail);
            float rail = 1.0 - smoothstep(fw, fw * 3.0, abs(fy - fh * 0.68));
            col = mix(col, uTrim, rail * detail * 0.85);
          } else if (kind < 1.5) {
            col = mix(col, uTrim, smoothstep(top - 0.5 - fw, top - 0.5 + fw, v)); // cornice band
            float fh = vStyle.x, ww = vStyle.y, bay = vStyle.z, span = vStyle.w;
            float fl = floor(v / fh), fy = v - fl * fh;
            col *= 1.0 - 0.08 * detail * step(0.5, fl) * (1.0 - smoothstep(0.05, 0.05 + fw, abs(fy - 0.06))); // floor lines
            float wh = fh * 0.52, cx = (fract(u / bay) - 0.5) * bay;
            vec2 q = abs(vec2(cx, fy - fh * 0.3 - wh * 0.5)) - vec2(ww, wh) * 0.5;
            float d = max(q.x, q.y), on = step(0.0, u) * step(u, span) * step(0.6, v) * step(v, top - 0.9);
            float glass = (1.0 - smoothstep(-fw, fw, d)) * on, frame = (1.0 - smoothstep(-fw, fw, d - 0.1)) * on - glass;
            vec3 near = mix(mix(col, uTrim, frame), uGlass, glass);
            vec3 far = mix(col, uGlass, on * ww * wh / (bay * fh) * 0.8);  // the average a distant facade reads as
            col = mix(far, near, detail);
            // Fixed floor/bay pattern: rooms don't flicker when the camera moves.
            float room = fract(floor(u / bay) * 0.618 + fl * 0.381 + span * 0.17);
            pane = detail * glass;
            light = uNight * detail * glass * step(0.45, room) * room;
          }
        }
        vec3 lit = lightOn(col, n, vWorld);
        if (pane > 0.0) lit = reflection(lit, n, vWorld, pane);
        lit += light * vec3(1.15, 0.6, 0.2);
        gl_FragColor = vec4(fog(lit, vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
