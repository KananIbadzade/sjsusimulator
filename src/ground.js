// ground.js: paint land cover into one canvas texture that the terrain shader samples in world space.
//
// Order: lawns first, faint grass variation, then paving and water, then roads and paths on top so the
// variation does not speckle a walk. Foot ways with no OSM width are stroked at least 3.2 m, with a darker edge.
// A coarse mask (1 px per metre) records where trees must not grow: pitches, paving, water, every road and path, and
// the hard plaza paving painted by paintSjsuPlazas (its lawn patches and planting beds stay open). trees.js asks it
// through blocked(x, z).
// paintGround also returns those plaza polygons in paint order, so paths_geom.js can stop walk strips at plaza edges
// and give each plaza a crisp border.
import * as THREE from 'three';
import { palette } from './look.js';
import { toPts, rng } from './geom.js';
import { PAVING } from './places.js';

const NO_TREES = new Set(['pitch', 'paving', 'water']);
const PATH_MIN = 3.2; // metres. Most OSM foot ways have no width and arrive as 2.4, which vanishes at this map scale.
// paintSjsuPlazas colours that are mulch or planting, not paving: trees may stand there.
const PLANTING = new Set(['#c2a47c', '#a99679', '#b4a183', '#c8b392']);
// Campus-grid axes matching streets.json & landmarks (ux, uz = ENE; vx, vz = SSE).
// Main campus is bounded by 4th (u=-332), 10th (u=324), San Fernando (v=-279), San Salvador (v=274).
const UX = 0.8585, UZ = -0.5128, VX = 0.5128, VZ = 0.8585;

// Classify a world point relative to main campus and its one-block-outside ring.
export function outsideZone(x, z) {
  const u = x * UX + z * UZ, v = x * VX + z * VZ;
  if (u > -332 && u < 324 && v > -279 && v < 274) return 'campus';
  // Downtown urban blocks: west of 4th St (Santa Clara to San Salvador) and 4th–5th St north of San Fernando
  // (4th Street Garage, Jeanne d'Arc Manor, John XXIII Center — verified in KING/ground-13.jpg & HT/hammer-theatre.jpg).
  if ((u > -545 && u <= -332 && v > -520 && v < 274) || (u > -332 && u < -222 && v > -520 && v <= -279)) {
    return 'downtown';
  }
  if (u > -545 && u < 520 && v > -520 && v < 480) return 'neighborhood';
  return null;
}

function paintOutsideRect(ctx, field, s, u0, u1, v0, v1, color) {
  const { x0, z0 } = field, X = x => (x - x0) * s, Z = z => (z - z0) * s;
  const pts = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [UX * u + VX * v, UZ * u + VZ * v]);
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
  ctx.closePath();
  ctx.fill();
}

function paintAreas(ctx, data, field, s, kinds, mask) {
  const { x0, z0 } = field, X = x => (x - x0) * s, Z = z => (z - z0) * s;
  const ring = r => { ctx.moveTo(X(r[0][0]), Z(r[0][1])); for (const p of r) ctx.lineTo(X(p[0]), Z(p[1])); ctx.closePath(); };
  for (const k of kinds) {
    if (mask && !NO_TREES.has(k)) continue;
    for (const a of data.areas) if (a.k === k) {
      ctx.fillStyle = mask ? '#fff' : a.lot ? palette.road : palette[k];
      ctx.beginPath(); a.rings.map(toPts).forEach(ring); ctx.fill('evenodd');
    }
  }
}

function strokeOne(ctx, field, s, pts, width) {
  const { x0, z0 } = field, X = x => (x - x0) * s, Z = z => (z - z0) * s;
  ctx.lineWidth = width * s;
  ctx.beginPath(); ctx.moveTo(X(pts[0][0]), Z(pts[0][1]));
  for (const q of pts) ctx.lineTo(X(q[0]), Z(q[1]));
  ctx.stroke();
}

function paintWays(ctx, data, field, s, mask, streets) {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const k of ['road', 'path', 'steps']) {
    for (const p of data.paths) if (p.k === k) {
      const pts = toPts(p.p);
      if (pts.length < 2) continue;
      if (mask) { ctx.strokeStyle = '#fff'; strokeOne(ctx, field, s, pts, p.w + 2); continue; }
      for (const run of streets ? streets.outside(pts) : [pts]) if (k === 'path') {
        const w = Math.max(p.w, PATH_MIN);
        ctx.strokeStyle = palette.pathEdge;
        strokeOne(ctx, field, s, run, w + 0.85);
        ctx.strokeStyle = palette.path;
        strokeOne(ctx, field, s, run, w);
      } else {
        ctx.strokeStyle = palette[k];
        strokeOne(ctx, field, s, run, p.w);
      }
    }
  }
}

// SJSU plaza paving accents painted directly onto the ground canvas (zero extra draw calls):
// Boccardo Gate brick apron, ISB/Duncan plaza concrete, 7th St Paseo stone paver grid & tan palm borders.
function paintSjsuPlazas(ctx, field, s, inlays) {
  const { x0, z0 } = field, X = x => (x - x0) * s, Z = z => (z - z0) * s;
  const poly = pts => {
    ctx.beginPath();
    pts.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
    ctx.closePath();
  };
  const rect = (cx, cz, ux, uz, vx, vz, u0, u1, v0, v1) => [
    [cx + ux * u0 + vx * v0, cz + uz * u0 + vz * v0],
    [cx + ux * u1 + vx * v0, cz + uz * u1 + vz * v0],
    [cx + ux * u1 + vx * v1, cz + uz * u1 + vz * v1],
    [cx + ux * u0 + vx * v1, cz + uz * u0 + vz * v1],
  ];
  const ux = 0.8585, uz = -0.5128, vx = 0.5128, vz = 0.8585; // ENE Paseo de San Carlos, SSE perpendicular
  const u7x = -0.5023, u7z = -0.8647, v7x = 0.8647, v7z = -0.5023; // NNW 7th St Paseo, ENE perpendicular

  // 1. Boccardo Gate red-terracotta brick entry apron on the 4th St side
  ctx.fillStyle = '#a8533b';
  poly(rect(-226.0, 232.6, ux, uz, vx, vz, -5.2, 1.4, -10.2, 10.2));
  ctx.fill();

  // 2. ISB & Duncan Hall light-concrete forecourt plaza (Photo #5)
  ctx.fillStyle = '#ddd7ca';
  poly(rect(-226.0, 232.6, ux, uz, vx, vz, 95, 132, 8, 46));
  ctx.fill();

  // 3. 7th Street Paseo & Fountain plaza concrete slab grid + tan decomposed-granite palm borders
  ctx.fillStyle = '#dcd7cc';
  poly(rect(39.0, 74.3, ux, uz, vx, vz, -14, 15, -13, 13));
  ctx.fill();
  poly(rect(31.7, 57.6, u7x, u7z, v7x, v7z, -4, 178, -10.4, 10.4));
  ctx.fill();

  // The narrow slab joints in details/plants-and-ground/paseo-de-chavez.jpg blur into
  // metre-wide stripes on the canvas. Keep the existing grid, drawn by paths_geom instead.
  if (inlays) {
    const joint = (...bounds) => inlays.push({ ring: rect(31.7, 57.6, u7x, u7z, v7x, v7z, ...bounds), color: palette.joint });
    for (let d = -2; d <= 176; d += 4.5) joint(d - 0.02, d + 0.02, -7.1, d >= 145 ? 5.1 : 7.1);
    for (const off of [-6.4, -2.1, 2.1, 6.4]) joint(-2, off === 6.4 ? 142 : 176, off - 0.02, off + 0.02);
  }

  // Give the palm wells and contrasting pavers clean edges at walking distance.
  const inset = ring => {
    inlays?.push({ ring, color: ctx.fillStyle });
    poly(ring);
    ctx.fill();
  };

  // Tan decomposed-granite palm tree wells around the Fountain and along 7th St Paseo palm rows
  ctx.fillStyle = '#c8b392';
  for (const [lu, lv] of [[-5.4, -5.2], [5.4, -5.2], [-5.4, 5.2], [5.4, 5.2]]) {
    poly(rect(39.0 + ux * lu + vx * lv, 74.3 + uz * lu + vz * lv, ux, uz, vx, vz, -1.7, 1.7, -1.7, 1.7));
    ctx.fill();
  }
  for (let d = 4; d <= 174; d += 10.6) {
    const cx = 31.7 + u7x * d, cz = 57.6 + u7z * d;
    const eastOff = d >= 145 ? 6.6 : 8.6;
    for (const off of [-8.6, eastOff]) {
      inset(rect(cx + v7x * off, cz + v7z * off, u7x, u7z, v7x, v7z, -1.5, 1.5, -1.4, 1.4));
    }
  }

  // 4. Concrete walkway linking Sweeney Hall West tunnel (-4.5, 159.8) directly to MacQuarrie Hall plaza (-35, 178)
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = palette.pathEdge;
  ctx.lineWidth = 5.4 * s;
  ctx.beginPath(); ctx.moveTo(X(-3.0), Z(158.9)); ctx.lineTo(X(-35.5), Z(178.0)); ctx.stroke();
  ctx.strokeStyle = palette.path;
  ctx.lineWidth = 4.5 * s;
  ctx.beginPath(); ctx.moveTo(X(-3.0), Z(158.9)); ctx.lineTo(X(-35.5), Z(178.0)); ctx.stroke();

  // 5. Paseo de San Antonio concrete courtyard around YUH glass entrance & relocated Bike Cage + YUH/SPXC alley
  ctx.fillStyle = '#ddd7ca';
  poly(rect(-228.0, 127.0, ux, uz, vx, vz, -16, 15, -10, 14));
  ctx.fill();
  ctx.strokeStyle = palette.path;
  ctx.lineWidth = 4.2 * s;
  ctx.beginPath(); ctx.moveTo(X(-166.0), Z(167.0)); ctx.lineTo(X(-176.0), Z(149.0)); ctx.stroke();

  // 6. Tower Hall Entry Axis warm brick-paver plaza & walkway (-242.7, 30.9 -> -197.4, 5.5) + Science concrete court
  ctx.fillStyle = '#cfc9be';
  poly(rect(-242.5, 53.5, ux, uz, vx, vz, -7.5, 6.5, -7.0, 8.0));
  ctx.fill();
  ctx.fillStyle = '#9c6352';
  poly(rect(-242.7, 30.9, ux, uz, vx, vz, -6.5, 50.0, -4.4, 4.4));
  ctx.fill();
  poly(rect(-242.7, 30.9, ux, uz, vx, vz, -7.5, 7.5, -12.0, 11.5));
  ctx.fill();

  // 7. MLK Library SE front plaza & east breezeway concrete + MDA north plaza concrete
  ctx.fillStyle = '#dcd7cc';
  poly(rect(-289.0, -10.0, ux, uz, vx, vz, -14.0, 13.0, -15.0, 12.0));
  ctx.fill();
  poly(rect(-182.0, -32.0, ux, uz, vx, vz, -14.0, 14.0, -8.5, 9.5));
  ctx.fill();

  // 7b. Paseo de San Antonio terrace between CCB & SWC + Music Building 7th St Paseo front apron
  ctx.fillStyle = '#dcd7cc';
  poly(rect(-35.0, 12.5, ux, uz, vx, vz, -16.0, 22.0, -9.5, 9.5));
  ctx.fill();
  poly(rect(6.0, -29.0, u7x, u7z, v7x, v7z, -16.0, 18.0, -9.0, 7.0));
  ctx.fill();

  // 8. SRAC & Connected Aquatics Complex: unified pool deck pad, south paver walk, CV2 walkway & Paseo mulch beds
  const sOx = 124.15, sOz = 87.0;
  // Concrete aquatics pad under connected small pools + big 50m Olympic competition pool (eliminates grass bleed)
  ctx.fillStyle = '#d8d4cb';
  poly(rect(sOx, sOz, ux, uz, vx, vz, -18.0, 95.0, 13.5, 43.0));
  ctx.fill();
  poly(rect(sOx, sOz, ux, uz, vx, vz, 57.5, 95.0, -40.5, 43.0));
  ctx.fill();
  // Main entrance concrete plaza & Paseo de San Carlos tan mulch planting bed
  ctx.fillStyle = '#dcd7cc';
  poly(rect(sOx, sOz, ux, uz, vx, vz, -62.0, -41.5, -45.5, -22.5));
  ctx.fill();
  ctx.fillStyle = '#c2a47c';
  poly(rect(sOx, sOz, ux, uz, vx, vz, -44.0, 58.0, -46.2, -40.2));
  ctx.fill();
  // NE Aquatics Pavilion (w1078136776) north planting bed + corner concrete apron
  ctx.fillStyle = '#dcd7cc';
  poly(rect(sOx, sOz, ux, uz, vx, vz, 57.5, 108.5, -51.0, -39.5));
  ctx.fill();
  ctx.fillStyle = '#a99679';
  poly(rect(sOx, sOz, ux, uz, vx, vz, 60.0, 93.5, -46.8, -40.4));
  ctx.fill();
  // CV2 <-> Big Pool pedestrian concrete walkway + flanking landscaped planting strips
  ctx.fillStyle = '#b4a183';
  poly(rect(sOx, sOz, ux, uz, vx, vz, 94.5, 107.0, -40.5, 44.0));
  ctx.fill();
  ctx.fillStyle = '#dcd7cc';
  poly(rect(sOx, sOz, ux, uz, vx, vz, 98.4, 103.6, -47.0, 50.5));
  ctx.fill();
  // South pedestrian stone-paver promenade between SRAC & Washburn Hall / S 8th St
  ctx.fillStyle = '#d1cbc0';
  poly(rect(sOx, sOz, ux, uz, vx, vz, -56.5, 63.0, 42.8, 50.2));
  ctx.fill();
  poly(rect(sOx, sOz, ux, uz, vx, vz, 63.0, 98.5, 42.8, 49.1)); // under the dorm walk slab, clear of the yard below it
  ctx.fill();
  // Subtle paver joints along the south SRAC promenade
  ctx.strokeStyle = 'rgba(92, 86, 76, 0.22)';
  ctx.lineWidth = Math.max(1, 0.20 * s);
  for (let u = -52.5; u < 98.5; u += 4.0) {
    ctx.beginPath();
    ctx.moveTo(X(sOx + ux * u + vx * 43.2), Z(sOz + uz * u + vz * 43.2));
    ctx.lineTo(X(sOx + ux * u + vx * 49.8), Z(sOz + uz * u + vz * 49.8));
    ctx.stroke();
  }
  // Red curb accent along south side of SRAC promenade (facing Washburn Hall lawn)
  ctx.fillStyle = '#b8423a';
  poly(rect(sOx, sOz, ux, uz, vx, vz, -56.0, 42.0, 49.7, 50.25));
  ctx.fill();
  // 9. Campus Village Dorm District & Joe West Hall Plaza
  // Anchored at central quad origin (285.0, 38.0) in campus-grid axes (ux, uz = ENE; vx, vz = SSE)
  const qOx = 285.0, qOz = 38.0;
  // Uphill ramp concrete sidewalk between SRAC south wall & Dining Commons -> CV2 SW corner terrace. The walk is a slab
  // up to v = 9.3 (dorm_plaza.js); the paint stops short of it, so none spills onto the Dining Commons service yard, up to 3.4 m lower.
  ctx.fillStyle = '#dad5ca';
  poly(rect(qOx, qOz, ux, uz, vx, vz, -104.0, -52.0, 4.4, 8.7));
  ctx.fill();
  poly(rect(qOx, qOz, ux, uz, vx, vz, -58.0, -21.0, -5.0, 8.7));
  ctx.fill();
  // Central Campus Village Quad promenade & checkerboard architectural paving
  ctx.fillStyle = '#dbd6cb';
  poly(rect(qOx, qOz, ux, uz, vx, vz, -24.0, 34.0, -18.5, 25.5));
  ctx.fill();
  ctx.fillStyle = '#cfc9bd';
  for (let u = -22; u < 30; u += 4.5) {
    for (let v = -16; v < 22; v += 4.5) {
      if ((Math.floor((u + 22) / 4.5) + Math.floor((v + 16) / 4.5)) % 2 === 0) {
        poly(rect(qOx, qOz, ux, uz, vx, vz, u, u + 4.5, v, v + 4.5));
        ctx.fill();
      }
    }
  }
  // Clean central axial promenade paving straight ENE into CVB's grand entrance portico
  ctx.fillStyle = '#e0dbd0';
  poly(rect(qOx, qOz, ux, uz, vx, vz, -25.0, 34.0, -5.4, 5.4));
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 86, 76, 0.20)';
  ctx.lineWidth = Math.max(1, 0.20 * s);
  for (let u = -24; u <= 32; u += 3.5) {
    ctx.beginPath();
    ctx.moveTo(X(qOx + ux * u + vx * -5.4), Z(qOz + uz * u + vz * -5.4));
    ctx.lineTo(X(qOx + ux * u + vx * 5.4), Z(qOz + uz * u + vz * 5.4));
    ctx.stroke();
  }
  // Symmetrical manicured green grass lawns flanking the central CV axial walk
  ctx.fillStyle = palette.grass;
  poly(rect(qOx, qOz, ux, uz, vx, vz, -16.5, 20.5, -14.8, -6.2));
  ctx.fill();
  poly(rect(qOx, qOz, ux, uz, vx, vz, -16.5, 20.5, 6.2, 19.2));
  ctx.fill();
  // CV2 East Courtyard green lawns & diagonal walkways
  ctx.fillStyle = '#dad5ca';
  poly(rect(qOx, qOz, ux, uz, vx, vz, -24.0, 0.5, -79.0, -16.0));
  ctx.fill();
  ctx.fillStyle = palette.grass;
  poly(rect(qOx, qOz, ux, uz, vx, vz, -21.5, -3.5, -74.0, -52.0));
  ctx.fill();
  poly(rect(qOx, qOz, ux, uz, vx, vz, -21.5, -3.5, -46.0, -22.0));
  ctx.fill();
  ctx.strokeStyle = '#e0dbd0';
  ctx.lineWidth = 3.2 * s;
  ctx.beginPath();
  ctx.moveTo(X(qOx + ux * -22.5 + vx * -20.0), Z(qOz + uz * -22.5 + vz * -20.0));
  ctx.lineTo(X(qOx + ux * -2.5 + vx * -75.0), Z(qOz + uz * -2.5 + vz * -75.0));
  ctx.stroke();
  // CVC inner courtyard paved perimeter + flagstone accent strip
  ctx.fillStyle = '#d7d2c7';
  poly(rect(qOx, qOz, ux, uz, vx, vz, 10.0, 56.0, -58.0, -18.0));
  ctx.fill();
  ctx.fillStyle = '#8b9094';
  poly(rect(qOx, qOz, ux, uz, vx, vz, 16.0, 32.0, -31.0, -25.0));
  ctx.fill();
  // Paseo de San Carlos north promenade + manicured palm lawn strip along CV2 & CVC
  ctx.fillStyle = '#d8d3c8';
  poly(rect(qOx, qOz, ux, uz, vx, vz, -60.0, 64.0, -90.5, -84.0));
  ctx.fill();
  ctx.fillStyle = palette.grass;
  poly(rect(qOx, qOz, ux, uz, vx, vz, -56.0, 62.0, -84.0, -79.2));
  ctx.fill();
  // Joe West Hall East front manicured lawn + curved concrete approach walk
  ctx.fillStyle = palette.grass;
  poly(rect(qOx, qOz, ux, uz, vx, vz, -27.0, -2.5, 22.0, 81.0));
  ctx.fill();
  ctx.fillStyle = '#dad5ca';
  poly(rect(qOx, qOz, ux, uz, vx, vz, -9.0, 1.5, 24.0, 84.0));
  ctx.fill();
  ctx.strokeStyle = '#e0dbd0';
  ctx.lineWidth = 3.8 * s;
  ctx.beginPath();
  ctx.moveTo(X(qOx + ux * -24.5 + vx * 51.0), Z(qOz + uz * -24.5 + vz * 51.0));
  ctx.lineTo(X(qOx + ux * -4.0 + vx * 44.0), Z(qOz + uz * -4.0 + vz * 44.0));
  ctx.stroke();
  // 10. SJSU West Garage 4th St driveway apron, NE terrace apron, WG/Duncan alley, & Duncan plazas/tunnel/courtyard
  ctx.fillStyle = '#cfcac0';
  poly(rect(-178.8, 324.5, ux, uz, vx, vz, -7.5, 4.0, -8.5, 8.5));
  ctx.fill();
  poly(rect(-193.5, 229.8, ux, uz, vx, vz, -7.5, 11.5, -6.0, 5.5));
  ctx.fill();
  ctx.fillStyle = palette.road;
  poly(rect(-160.25, 311.65, ux, uz, vx, vz, 18.5, 27.5, 10.0, 84.0));
  ctx.fill();
  // Duncan Hall South entry plaza, North ISB connector plaza, East dock apron & West courtyard granite walk
  ctx.fillStyle = '#d4cfc4';
  poly(rect(-64.8, 331.8, ux, uz, vx, vz, -34.0, 34.0, -5.8, 4.5));
  ctx.fill();
  poly(rect(-105.0, 260.5, ux, uz, vx, vz, -28.0, 38.0, -5.5, 5.5));
  ctx.fill();
  poly(rect(-52.5, 275.5, ux, uz, vx, vz, -6.5, 14.0, -14.0, 14.0));
  ctx.fill();
  ctx.fillStyle = '#cfc0a5';
  poly(rect(-105.1, 307.2, ux, uz, vx, vz, -18.0, 22.0, -8.0, 8.0));
  ctx.fill();
  // North-South concrete tunnel connector stripe through Duncan Hall Central Courtyard
  ctx.fillStyle = '#d4cfc4';
  poly(rect(-86.5, 295.3, ux, uz, vx, vz, -4.2, 4.2, -13.0, 13.0));
  ctx.fill();

  // Hammer Theatre plaza (HT ground-04, ground-05 and ground-plaza-sculptures).
  // Fit the paving between OSM lot w44877371 and Alquist. The darker diagonal
  // follows the mapped paseo. Its width and the corners are inferred from the overhead.
  const campusPoly = points => poly(points.map(([u, v]) => [ux * u + vx * v, uz * u + vz * v]));
  ctx.fillStyle = '#cfcac0';
  campusPoly([[-540, -138.4], [-450, -137], [-450, -48], [-453.5, -40], [-480, -40.7],
    [-500.5, -61.3], [-502.3, -68.4], [-540, -68.6]]);
  ctx.fill();
  ctx.fillStyle = '#a39d98';
  inset(rect(-509.9, 197.8, 0.9917, -0.1288, 0.1288, 0.9917, 0, 96.3, -5, 5));

  const pad = (u0, u1, v0, v1) => {
    poly(rect(0, 0, ux, uz, vx, vz, u0, u1, v0, v1));
    ctx.fill();
  };

  // Industrial Studies (IS overhead, w25774737). Keep the north planting strip
  // and the pale walks on either side of the south drive.
  ctx.fillStyle = palette.road;
  pad(125, 170.2, -228, -211.2);
  pad(133.2, 170.2, -189.2, -169);
  ctx.fillStyle = palette.path;
  inset(rect(0, 0, ux, uz, vx, vz, 133.2, 141.5, -189.2, -183.5));
  inset(rect(0, 0, ux, uz, vx, vz, 133.2, 141.5, -173.7, -169));

  // University Theatre (HGH overhead, w25774784). The OSM path fork and
  // 2020 USGS LiDAR tree crowns suggest the garden edge beside the entrance.
  ctx.fillStyle = palette.paving;
  campusPoly([[-254.5, -265.5], [-243, -265.5], [-243, -241], [-246, -237], [-246, -235],
    [-243.3, -232.5], [-243.3, -227.1], [-254.5, -227.1]]);
  ctx.fill();

  // Campus Village B (w25774742). Two OSM drives descend from 10th on either
  // side of a walk. Concrete inferred from USGS 2020 LiDAR reflectance.
  ctx.fillStyle = palette.sidewalk;
  pad(286, 311, 170.8, 197);
  ctx.fillStyle = palette.path;
  inset(rect(0, 0, ux, uz, vx, vz, 289.9, 311, 181.5, 185));

  for (const { ring, color } of PAVING) { ctx.fillStyle = color; poly(ring); ctx.fill(); }
}

// A 2D context stand-in for the tree mask: paintSjsuPlazas draws through it at 1 px per metre. Hard paving and solid
// walk strokes become blocked (white), lawn patches clear the plaza paint under them (black), planting beds and faint
// joint lines leave the mask as it was. Roads and paths are drawn into the mask after this, so a lawn patch never
// reopens a walk. Every filled polygon is recorded in world metres, in paint order, with its colour and whether it is
// hard paving.
function plazaRecorder(ctx, field) {
  const polys = [];
  let path = [], fill = '', stroke = '';
  const solid = c => typeof c === 'string' && !c.startsWith('rgba');
  const recorder = new Proxy(ctx, {
    set(target, key, value) {
      if (key === 'fillStyle') {
        fill = value;
        target.fillStyle = value === palette.grass ? '#000' : PLANTING.has(value) ? 'rgba(0,0,0,0)' : '#fff';
        return true;
      }
      if (key === 'strokeStyle') { stroke = value; target.strokeStyle = '#fff'; return true; }
      target[key] = value;
      return true;
    },
    get(target, key) {
      if (key === 'fillStyle') return fill;
      if (key === 'beginPath') return () => { path = []; target.beginPath(); };
      if (key === 'moveTo' || key === 'lineTo') return (x, y) => { path.push([x + field.x0, y + field.z0]); target[key](x, y); };
      if (key === 'fill') return () => { polys.push({ ring: path.slice(), color: fill, hard: fill !== palette.grass && !PLANTING.has(fill) }); target.fill(); };
      if (key === 'stroke') return () => { if (solid(stroke)) target.stroke(); };
      const v = target[key];
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
  return { recorder, polys };
}

export function paintGround(data, field, renderer, maxSide = 4096, streets = null) {
  // Budget the color texture before allocation; keep placement tests at 1 px/m.
  const s = Math.min(2, maxSide / Math.max(field.W, field.D)); // pixels per metre
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(field.W * s); canvas.height = Math.ceil(field.D * s);
  const ctx = canvas.getContext('2d');
  const sjsu = Boolean(data.treeSpecs && data.treeSpecs.length);
  ctx.fillStyle = palette.ground; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (sjsu) {
    // Quieter residential lot tone one block outside campus; main campus keeps palette.ground.
    paintOutsideRect(ctx, field, s, -545, 520, -520, 480, palette.yardGround);
    paintOutsideRect(ctx, field, s, -332, 324, -279, 274, palette.ground);
  }
  paintAreas(ctx, data, field, s, ['grass', 'park', 'wood', 'pitch'], false);
  // Lawn variation stays under the hard surfaces, so paths and paving are not speckled.
  const r = rng(1);
  for (let i = 0; i < canvas.width * canvas.height / 9000; i++) {
    const x = r() * canvas.width, y = r() * canvas.height, rad = (8 + r() * 30) * s;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,240,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < canvas.width * canvas.height / 120; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.035)';
    ctx.fillRect(r() * canvas.width, r() * canvas.height, 1 + r() * 2 * s, 1 + r() * 2 * s);
  }
  if (sjsu) {
    // Urban stone/concrete block ground west of 4th St and on 4th–5th St north of San Fernando (unspeckled).
    paintOutsideRect(ctx, field, s, -545, -332, -520, 274, palette.urbanGround);
    paintOutsideRect(ctx, field, s, -332, -222, -520, -279, palette.urbanGround);
    // Re-paint mapped green areas (parks, courtyards, lawns) that sit inside the downtown urban blocks.
    const dtAreas = data.areas.filter(a => {
      if (a.k !== 'grass' && a.k !== 'park' && a.k !== 'wood') return false;
      const pts = toPts(a.rings[0]);
      return pts.some(([x, z]) => outsideZone(x, z) === 'downtown');
    });
    if (dtAreas.length) paintAreas(ctx, { areas: dtAreas }, field, s, ['grass', 'park', 'wood'], false);
  }
  paintAreas(ctx, data, field, s, ['paving', 'water'], false);
  paintWays(ctx, data, field, s, false, streets);
  if (sjsu) paintSjsuPlazas(ctx, field, s);
  ctx.lineJoin = 'round';
  for (const { ring, color, seam } of streets?.paint || []) { // colour only: the tree mask below keeps the old ways
    ctx.fillStyle = ctx.strokeStyle = color; ctx.beginPath();
    for (const [x, z] of ring) ctx.lineTo((x - field.x0) * s, (z - field.z0) * s);
    ctx.fill();
    if (seam) { ctx.lineWidth = 0.4 * s; ctx.closePath(); ctx.stroke(); } // closes the hairline between two road pieces
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.onUpdate = () => { canvas.width = canvas.height = 0; }; // the graphics chip has it now; the page's copy is up to 150 MB

  // tree mask, 1 px per metre
  const m = document.createElement('canvas');
  m.width = Math.ceil(field.W); m.height = Math.ceil(field.D);
  const mc = m.getContext('2d', { willReadFrequently: true });
  paintAreas(mc, data, field, 1, ['pitch', 'paving', 'water'], true);
  const inlays = [];
  let plazas = [];
  if (data.treeSpecs && data.treeSpecs.length) {
    const { recorder, polys } = plazaRecorder(mc, field);
    paintSjsuPlazas(recorder, field, 1, inlays);
    plazas = polys;
  }
  paintWays(mc, data, field, 1, true); // last, so a plaza lawn patch never reopens a road or path
  const { width, height } = m, px = mc.getImageData(0, 0, width, height).data, mask = new Uint8Array(Math.ceil(width * height / 8)); // one bit per metre
  for (let i = 0; i < width * height; i++) if (px[i * 4] > 127) mask[i >> 3] |= 1 << (i & 7);
  const at = i => (mask[i >> 3] >> (i & 7) & 1) === 1;
  const blocked = (x, z) => {
    const i = Math.floor(x - field.x0), j = Math.floor(z - field.z0);
    return i < 0 || j < 0 || i >= width || j >= height || at(j * width + i);
  };
  return { texture: tex, blocked, plazas, inlays, zone: sjsu ? outsideZone : () => null };
}
