#!/usr/bin/env python3
"""Enrich a baked campus JSON with public-domain USGS 3DEP LiDAR (Entwine Point Tile / EPT).

  scratch/lidar-venv/bin/python tools/lidar_enrich.py --data data/sjsu.json

What it upgrades from USGS 3DEP (CA_SantaClaraCounty_2020, EPSG:3857):
  1. Bare-earth terrain DTM (ASPRS Class 2 ground returns, despiked & gap-filled, re-zeroed at origin).
  2. Real measured building heights (ASPRS Class 6 building returns inside each OSM footprint,
     preserving taller OSM heights on post-2020 buildings such as ISB).
  3. Real tree positions, heights, and crown radii (ASPRS Class 4-5 canopy height model local maxima).

With --core-ground it does only one thing instead: a finer height grid for the main campus and one block around it
(terrain.core), from the cached tiles. Building heights, trees and the coarse grid are not touched.
"""
import argparse, concurrent.futures, io, json, math, os, sys, urllib.request
import laspy
import numpy as np

EPT_BASE = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SantaClaraCounty_2020'
UA = {'User-Agent': 'campus-toolkit/1.0'}
LIDAR_CREDIT = 'LiDAR: USGS 3DEP (CA_SantaClaraCounty_2020, Public Domain)'


def fetch_cached(rel_path, cache_dir):
    local = os.path.join(cache_dir, rel_path.replace('/', '_'))
    if os.path.isfile(local):
        with open(local, 'rb') as f:
            return f.read()
    req = urllib.request.Request(f'{EPT_BASE}/{rel_path}', headers=UA)
    with urllib.request.urlopen(req, timeout=45) as r:
        buf = r.read()
    os.makedirs(cache_dir, exist_ok=True)
    with open(local, 'wb') as f:
        f.write(buf)
    return buf


def latlon_to_3857(lat, lon):
    x = lon * 20037508.34 / 180.0
    y = math.log(math.tan((90.0 + lat) * math.pi / 360.0)) / (math.pi / 180.0) * 20037508.34 / 180.0
    return x, y


def epsg3857_to_local(mx, my, lat0, lon0):
    lon = mx * (180.0 / 20037508.34)
    lat = np.degrees(2.0 * np.arctan(np.exp(my * (math.pi / 20037508.34))) - math.pi / 2.0)
    kx = 111320.0 * math.cos(math.radians(lat0))
    kz = 110574.0
    return (lon - lon0) * kx, -(lat - lat0) * kz


def find_ept_tiles(bbox, core_boxes, max_depth, core_depth, cache_dir):
    ept = json.loads(fetch_cached('ept.json', cache_dir))
    root_bounds = ept['bounds']
    s, w, n, e = bbox
    sx0, sy0 = latlon_to_3857(s, w)
    sx1, sy1 = latlon_to_3857(n, e)
    core_3857 = [(*latlon_to_3857(cs, cw), *latlon_to_3857(cn, ce)) for cs, cw, cn, ce in core_boxes]

    def overlaps(tb, x0, y0, x1, y1):
        return not (tb[3] < x0 or tb[0] > x1 or tb[4] < y0 or tb[1] > y1)

    hier = json.loads(fetch_cached('ept-hierarchy/0-0-0-0.json', cache_dir))
    tiles = []

    def walk(d, x, y, z, tb, hmap):
        key = f'{d}-{x}-{y}-{z}'
        cnt = hmap.get(key)
        if cnt is None or not overlaps(tb, sx0, sy0, sx1, sy1):
            return
        if cnt == -1:
            hmap = json.loads(fetch_cached(f'ept-hierarchy/{key}.json', cache_dir))
            cnt = hmap.get(key, 0)
        in_core = any(overlaps(tb, *cb) for cb in core_3857)
        limit = core_depth if in_core else max_depth
        if cnt > 0 and d >= 5:
            tiles.append(key)
        if d >= limit:
            return
        mx, my, mz = (tb[0] + tb[3]) / 2, (tb[1] + tb[4]) / 2, (tb[2] + tb[5]) / 2
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    cb = [
                        mx if dx else tb[0], my if dy else tb[1], mz if dz else tb[2],
                        tb[3] if dx else mx, tb[4] if dy else my, tb[5] if dz else mz,
                    ]
                    walk(d + 1, x * 2 + dx, y * 2 + dy, z * 2 + dz, cb, hmap)

    walk(0, 0, 0, 0, root_bounds, hier)
    return tiles


def build_dtm(gx, gz, gy, x0, z0, x1, z1, grid_n):
    dx = (x1 - x0) / (grid_n - 1)
    dz = (z1 - z0) / (grid_n - 1)
    ix = np.clip(np.round((gx - x0) / dx).astype(np.int32), 0, grid_n - 1)
    iz = np.clip(np.round((gz - z0) / dz).astype(np.int32), 0, grid_n - 1)
    bins = [[] for _ in range(grid_n * grid_n)]
    for i, j, v in zip(ix.tolist(), iz.tolist(), gy.tolist()):
        bins[j * grid_n + i].append(v)
    dtm = np.full((grid_n, grid_n), np.nan, dtype=np.float64)
    for idx, vals in enumerate(bins):
        if vals:
            dtm[idx // grid_n, idx % grid_n] = float(np.median(vals))
    # Fill missing cells (under large buildings) via iterative 4-neighbor diffusion
    for _ in range(grid_n):
        mask = np.isnan(dtm)
        if not mask.any():
            break
        padded = np.pad(dtm, 1, mode='edge')
        nbrs = np.stack([padded[:-2, 1:-1], padded[2:, 1:-1], padded[1:-1, :-2], padded[1:-1, 2:]], axis=0)
        valid = ~np.isnan(nbrs)
        cnt = valid.sum(axis=0)
        fill = np.where(cnt > 0, np.nansum(nbrs, axis=0) / np.maximum(cnt, 1), np.nan)
        dtm = np.where(mask & (cnt > 0), fill, dtm)
    # 3x3 median despike + gentle 3x3 smoothing
    padded = np.pad(dtm, 1, mode='edge')
    stack = np.stack([padded[a:a + grid_n, b:b + grid_n] for a in range(3) for b in range(3)], axis=0)
    dtm = np.median(stack, axis=0)
    padded = np.pad(dtm, 1, mode='edge')
    dtm = sum(padded[a:a + grid_n, b:b + grid_n] for a in range(3) for b in range(3)) / 9.0
    return dtm, dx, dz


def sample_dtm(dtm, x, z, x0, z0, dx, dz):
    n = dtm.shape[0]
    fx = np.clip((x - x0) / dx, 0.0, n - 1.0001)
    fz = np.clip((z - z0) / dz, 0.0, n - 1.0001)
    i = fx.astype(np.int32)
    j = fz.astype(np.int32)
    u = fx - i
    v = fz - j
    return (
        (dtm[j, i] * (1 - u) + dtm[j, i + 1] * u) * (1 - v)
        + (dtm[j + 1, i] * (1 - u) + dtm[j + 1, i + 1] * u) * v
    )


def points_in_ring(px, pz, ring):
    inside = np.zeros(len(px), dtype=bool)
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, zi = ring[i]
        xj, zj = ring[j]
        cond = ((zi > pz) != (zj > pz)) & (px < (xj - xi) * (pz - zi) / ((zj - zi) + 1e-12) + xi)
        inside ^= cond
        j = i
    return inside


def enrich(data_path, cache_dir, core_depth=8):
    with open(data_path) as f:
        data = json.load(f)
    lat0, lon0 = data['center']
    bbox = data['bbox']
    t = data['terrain']
    x0, z0 = t['x0'], t['z0']
    x1 = x0 + t['dx'] * (t['nx'] - 1)
    z1 = z0 + t['dz'] * (t['nz'] - 1)

    # Higher-detail depth 8 over Main Campus + South Campus; depth 7 across full 3.2 km bbox
    core_boxes = [
        (37.3305, -121.8880, 37.3400, -121.8755),  # Main Campus + MLK/City Hall edge
        (37.3160, -121.8745, 37.3245, -121.8615),  # South Campus / CEFCU / Athletics
    ]
    print('Querying USGS 3DEP EPT hierarchy (CA_SantaClaraCounty_2020) ...', flush=True)
    tiles = find_ept_tiles(bbox, core_boxes, max_depth=7, core_depth=core_depth, cache_dir=cache_dir)
    print(f'Downloading/reading {len(tiles)} LAZ tiles ...', flush=True)

    g_xs, g_zs, g_ys = [], [], []
    b_xs, b_zs, b_ys = [], [], []
    v_xs, v_zs, v_ys = [], [], []

    def load_tile(key):
        raw = fetch_cached(f'ept-data/{key}.laz', cache_dir)
        las = laspy.read(io.BytesIO(raw))
        cls = np.asarray(las.classification)
        keep = (cls == 2) | (cls == 4) | (cls == 5) | (cls == 6)
        if not np.any(keep):
            return None
        lx, lz = epsg3857_to_local(np.asarray(las.x)[keep], np.asarray(las.y)[keep], lat0, lon0)
        ly = np.asarray(las.z)[keep]
        c = cls[keep]
        in_box = (lx >= x0) & (lx <= x1) & (lz >= z0) & (lz <= z1)
        if not np.any(in_box):
            return None
        return lx[in_box], lz[in_box], ly[in_box], c[in_box]

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        for res in ex.map(load_tile, tiles):
            if res is None:
                continue
            lx, lz, ly, c = res
            mg = c == 2
            mb = c == 6
            mv = (c == 4) | (c == 5)
            if np.any(mg):
                g_xs.append(lx[mg]); g_zs.append(lz[mg]); g_ys.append(ly[mg])
            if np.any(mb):
                b_xs.append(lx[mb]); b_zs.append(lz[mb]); b_ys.append(ly[mb])
            if np.any(mv):
                v_xs.append(lx[mv]); v_zs.append(lz[mv]); v_ys.append(ly[mv])

    gx, gz, gy = np.concatenate(g_xs), np.concatenate(g_zs), np.concatenate(g_ys)
    bx, bz, by = np.concatenate(b_xs), np.concatenate(b_zs), np.concatenate(b_ys)
    vx, vz, vy = np.concatenate(v_xs), np.concatenate(v_zs), np.concatenate(v_ys)
    print(f'Loaded LiDAR points: ground={len(gx):,}, building={len(bx):,}, vegetation={len(vx):,}', flush=True)

    # 1. Bare-earth DTM (96x96 grid, ~33 m spacing, zeroed at origin)
    grid_n = 96
    dtm, dx, dz = build_dtm(gx, gz, gy, x0, z0, x1, z1, grid_n)
    origin_y = float(sample_dtm(dtm, np.array([0.0]), np.array([0.0]), x0, z0, dx, dz)[0])
    dtm_rel = dtm - origin_y
    data['terrain'] = {
        'x0': round(x0, 1), 'z0': round(z0, 1),
        'dx': round(dx, 3), 'dz': round(dz, 3),
        'nx': grid_n, 'nz': grid_n,
        'h': [round(float(v), 2) for v in dtm_rel.ravel()],
    }
    print(f'Updated terrain DTM ({grid_n}x{grid_n}): min={dtm_rel.min():.1f} m, max={dtm_rel.max():.1f} m', flush=True)

    # 2. Measure real building heights from Class 6 returns
    b_ground = sample_dtm(dtm, bx, bz, x0, z0, dx, dz)
    b_h = by - b_ground
    valid_b = (b_h >= 2.2) & (b_h <= 130.0)
    bx, bz, b_h = bx[valid_b], bz[valid_b], b_h[valid_b]
    cell = 20.0
    b_grid = {}
    ci = np.floor(bx / cell).astype(np.int32)
    cj = np.floor(bz / cell).astype(np.int32)
    for k in range(len(bx)):
        key = (int(ci[k]), int(cj[k]))
        b_grid.setdefault(key, []).append(k)
    b_grid = {k: np.array(v, dtype=np.int32) for k, v in b_grid.items()}

    updated_b = 0
    preserved_post2020 = 0
    building_polys = []
    for b in data['buildings']:
        flat = b['rings'][0]
        ring = [(flat[i], flat[i + 1]) for i in range(0, len(flat), 2)]
        xs = [p[0] for p in ring]; zs = [p[1] for p in ring]
        rx0, rx1, rz0, rz1 = min(xs), max(xs), min(zs), max(zs)
        building_polys.append((rx0, rz0, rx1, rz1, ring))
        idxs = []
        for ii in range(int(math.floor(rx0 / cell)), int(math.floor(rx1 / cell)) + 1):
            for jj in range(int(math.floor(rz0 / cell)), int(math.floor(rz1 / cell)) + 1):
                arr = b_grid.get((ii, jj))
                if arr is not None:
                    idxs.append(arr)
        if not idxs:
            continue
        cand = np.concatenate(idxs)
        in_bb = (bx[cand] >= rx0) & (bx[cand] <= rx1) & (bz[cand] >= rz0) & (bz[cand] <= rz1)
        cand = cand[in_bb]
        if len(cand) < 4:
            continue
        in_r = points_in_ring(bx[cand], bz[cand], ring)
        hs = b_h[cand[in_r]]
        if len(hs) < 4:
            continue
        measured = float(np.percentile(hs, 80))
        old_h = float(b['h'])
        # Guard post-2020 buildings (e.g. ISB opened 2023) where OSM has tall explicit height/levels
        if (b.get('lv', 0) >= 5 or old_h >= 20.0) and measured < old_h * 0.65:
            preserved_post2020 += 1
            continue
        b['h'] = round(max(2.8, measured), 1)
        updated_b += 1
    print(f'Updated {updated_b}/{len(data["buildings"])} building heights from LiDAR (preserved {preserved_post2020} newer tall buildings)', flush=True)

    # 3. Extract real tree tops from Class 4-5 Canopy Height Model (2.5 m grid, local maxima)
    v_ground = sample_dtm(dtm, vx, vz, x0, z0, dx, dz)
    v_h = vy - v_ground
    valid_v = (v_h >= 3.2) & (v_h <= 38.0)
    vx, vz, v_h = vx[valid_v], vz[valid_v], v_h[valid_v]
    step = 2.5
    cw = int(math.ceil((x1 - x0) / step))
    ch = int(math.ceil((z1 - z0) / step))
    chm = np.zeros((ch, cw), dtype=np.float32)
    vi = np.clip(((vx - x0) / step).astype(np.int32), 0, cw - 1)
    vj = np.clip(((vz - z0) / step).astype(np.int32), 0, ch - 1)
    np.maximum.at(chm, (vj, vi), v_h.astype(np.float32))

    # Local maxima in 5x5 window (~12.5 m diameter spacing keeps groves crisp and frame budget lean)
    rad = 2
    padded = np.pad(chm, rad, mode='constant', constant_values=0.0)
    max_nbr = np.zeros_like(chm)
    for dy in range(2 * rad + 1):
        for dx_i in range(2 * rad + 1):
            np.maximum(max_nbr, padded[dy:dy + ch, dx_i:dx_i + cw], out=max_nbr)
    # Require >= 4.2 m height (3.6 m inside Main/South campus core)
    py_idx, px_idx = np.where((chm >= 4.2) & (chm == max_nbr))

    # Fast spatial hash of building polygons to reject any tree peak overlapping a building roof
    poly_grid = {}
    for idx_b, (rx0, rz0, rx1, rz1, ring) in enumerate(building_polys):
        for ii in range(int(math.floor(rx0 / 40)), int(math.floor(rx1 / 40)) + 1):
            for jj in range(int(math.floor(rz0 / 40)), int(math.floor(rz1 / 40)) + 1):
                poly_grid.setdefault((ii, jj), []).append((rx0, rz0, rx1, rz1, ring))

    def in_any_building(px, pz):
        for rx0, rz0, rx1, rz1, ring in poly_grid.get((int(math.floor(px / 40)), int(math.floor(pz / 40))), ()):
            if rx0 - 1.5 <= px <= rx1 + 1.5 and rz0 - 1.5 <= pz <= rz1 + 1.5:
                if points_in_ring(np.array([px]), np.array([pz]), ring)[0]:
                    return True
        return False

    tree_specs = []
    for j, i in zip(py_idx.tolist(), px_idx.tolist()):
        px = x0 + (i + 0.5) * step
        pz = z0 + (j + 0.5) * step
        if in_any_building(px, pz):
            continue
        peak_h = float(chm[j, i])
        # Estimate crown radius from 5x5 canopy fill >= 45% of peak height
        patch = chm[max(0, j - 2):min(ch, j + 3), max(0, i - 2):min(cw, i + 3)]
        area_m2 = float(np.sum(patch >= peak_h * 0.45)) * (step * step)
        crown_r = min(5.8, max(2.0, math.sqrt(area_m2 / math.pi)))
        tree_specs.extend([round(px, 1), round(pz, 1), round(peak_h, 1), round(crown_r, 1)])

    data['treeSpecs'] = tree_specs
    credits = data.get('credits', [])
    if LIDAR_CREDIT not in credits:
        credits.append(LIDAR_CREDIT)
    data['credits'] = credits

    with open(data_path, 'w') as f:
        json.dump(data, f, separators=(',', ':'), ensure_ascii=False)
    print(f'Extracted {len(tree_specs) // 4:,} real LiDAR trees; wrote {data_path} ({os.path.getsize(data_path) // 1024} KB)', flush=True)


# --- fine core ground (--core-ground) ---------------------------------------------------------------------------------
# Campus-grid box (u = ENE, v = SSE, metres from the origin) that gets the fine ground, and how far inside its border
# the new heights fade in from the old ones.
CORE_U, CORE_V, CORE_FADE = (-444.0, 432.0), (-516.0, 456.0), 16.0
CORE_SPLIT = 4  # fine cells per side of one terrain lattice cell (src/terrain.js): 12.4 m / 4 = 3.1 m
# Ground returns to leave out: (building id or outline, metres around it, lowest and highest level dropped, in the
# world's zero). The gap is filled from the ground around it.
NOT_GROUND = [
    ('w25774763', 14.0, 2.3, 99.0),    # Duncan Hall: its raised terrace and garden court (2.5 to 3.2); the model has them
    ('w25774691', 8.0, 1.7, 99.0),     # Boccardo Business Center: three returns on an outside stair at its south face
    ('w1078071070', 14.0, -99.0, 0.9),  # Interdisciplinary Science Building: the building pit of April 2020 (0.0 to 0.2)
]

# Retaining walls that a model draws: (x, z) at both ends with the low side on the right, and how far under the high side
# the terrain steps down (m). The step is one cell wide, so this hides all of it behind the wall.
WALLS = [
    ((206.5, 95.7), (267.4, 59.3), 2.3),  # dorm walk above the Dining Commons yard (dorm_plaza.js)
]
# A road or walk that runs beside a drop is level across; its bank starts GRADE_REACH outside its edge, so that no terrain
# cell under it tilts. GRADE_FROM is the height difference across the way (m) from which this applies. Ground within 2 m of a
# building stays as measured.
GRADE_FROM, GRADE_REACH = 0.4, 3.4


def lattice(t):
    """The mesh lattice of src/terrain.js makeHeightField(): x0, z0, cell sizes, cell counts and vertex heights."""
    W, D = t['dx'] * (t['nx'] - 1), t['dz'] * (t['nz'] - 1)
    sx, sz = min(256, math.ceil(W / 6)), min(256, math.ceil(D / 6))
    cx, cz = W / sx, D / sz
    grid = np.array(t['h'], dtype=np.float64).reshape(t['nz'], t['nx'])
    X, Z = np.meshgrid(t['x0'] + np.arange(sx + 1) * cx, t['z0'] + np.arange(sz + 1) * cz)
    return t['x0'], t['z0'], cx, cz, sx, sz, sample_dtm(grid, X, Z, t['x0'], t['z0'], t['dx'], t['dz'])


def lattice_height(lat, x, z):
    x0, z0, cx, cz, sx, sz, h = lat
    fx, fz = np.clip((x - x0) / cx, 0, sx - 1e-4), np.clip((z - z0) / cz, 0, sz - 1e-4)
    i, j = fx.astype(np.int32), fz.astype(np.int32)
    u, v = fx - i, fz - j
    a, b, c, d = h[j, i], h[j, i + 1], h[j + 1, i], h[j + 1, i + 1]
    return np.where(u + v <= 1, a + (b - a) * u + (c - a) * v, d + (c - d) * (1 - u) + (b - d) * (1 - v))


def core_lattice(t):
    """terrain.core as a lattice for lattice_height(), or None."""
    c = t.get('core')
    if not c:
        return None
    lat = lattice(t)
    n, cx, cz = c['n'], lat[2], lat[3]
    x0, z0 = lat[0] + c['i0'] * cx, lat[1] + c['j0'] * cz
    X, Z = np.meshgrid(x0 + np.arange(c['nx'] * n + 1) * cx / n, z0 + np.arange(c['nz'] * n + 1) * cz / n)
    return x0, z0, cx / n, cz / n, c['nx'] * n, c['nz'] * n, lattice_height(lat, X, Z) + np.cumsum(c['d']).reshape(X.shape) / 100


def pads(data):
    """The level pad under each building, as src/buildings.js works it out: median ground along the outline."""
    t = data['terrain']
    lat, core = lattice(t), core_lattice(t)
    out = []
    for b in data['buildings']:
        x, z = [], []
        r = list(zip(b['rings'][0][0::2], b['rings'][0][1::2]))
        for (ax, az), (bx, bz) in zip(r, r[1:] + r[:1]):
            k = np.arange(max(1, math.ceil(math.hypot(bx - ax, bz - az) / 4)))
            x.append(ax + (bx - ax) * k / len(k))
            z.append(az + (bz - az) * k / len(k))
        x, z = np.concatenate(x), np.concatenate(z)
        y = lattice_height(lat, x, z)
        if core:
            cx0, cz0, dx, dz, nx, nz, _ = core
            in_core = (x >= cx0) & (x < cx0 + nx * dx) & (z >= cz0) & (z < cz0 + nz * dz)
            y = np.where(in_core, lattice_height(core, x, z), y)
        out.append(float(np.sort(y)[len(y) >> 1]))
    return out


def outside_buildings(px, pz, py, buildings):
    """Mask of ground points that show the real ground: not under a footprint, not on a raised inner court."""
    keep = np.ones(len(px), dtype=bool)
    for b in buildings:
        rings = [list(zip(r[0::2], r[1::2])) for r in b['rings']]
        xs, zs = b['rings'][0][0::2], b['rings'][0][1::2]
        near = np.where((px > min(xs) - 8) & (px < max(xs) + 8) & (pz > min(zs) - 8) & (pz < max(zs) + 8))[0]
        if not len(near):
            continue
        solid = points_in_ring(px[near], pz[near], rings[0])
        around = near[~solid]
        for hole in rings[1:]:
            court = points_in_ring(px[near], pz[near], hole)
            # an inner court level with the street is ground; one on a podium is a roof deck
            if court.any() and len(around) and np.median(py[near[court]]) - np.median(py[around]) < 0.6:
                solid &= ~court
        keep[near[solid]] = False
    for where, reach, lo, hi in NOT_GROUND:
        ring = where if isinstance(where, list) else next((b['rings'][0] for b in buildings if b['id'] == where), None)
        if ring:
            level = np.where((py >= lo) & (py <= hi))[0]
            keep[level[ring_distance(px[level], pz[level], ring) < reach]] = False
    return keep


def ring_distance(px, pz, flat):
    """Distance from each point to the nearest side of a ring."""
    x, z = np.array(flat[0::2]), np.array(flat[1::2])
    ex, ez = np.roll(x, -1) - x, np.roll(z, -1) - z
    dx, dz = px[:, None] - x, pz[:, None] - z
    k = np.clip((dx * ex + dz * ez) / np.maximum(ex * ex + ez * ez, 1e-9), 0, 1)
    return np.hypot(dx - k * ex, dz - k * ez).min(1)


def fit_ground(vx, vz, px, pz, py, reach=8.0):
    """Ground height at each vertex from the points around it, NaN with no point within `reach`.

    Only points on the same level as the nearest one count, so a retaining wall stays a step one cell wide and a high
    walk is never averaged into a low yard. A weighted plane through them follows slopes."""
    out = np.full(len(vx), np.nan)
    tile = 32.0
    pk = np.floor(px / tile).astype(int) * 100003 + np.floor(pz / tile).astype(int)
    order = np.argsort(pk, kind='stable')
    keys, first = np.unique(pk[order], return_index=True)
    bins = dict(zip(keys.tolist(), np.split(order, first[1:])))
    vi, vj = np.floor(vx / tile).astype(int), np.floor(vz / tile).astype(int)
    for i, j in {*zip(vi.tolist(), vj.tolist())}:
        near = [bins[k] for a in (-1, 0, 1) for b in (-1, 0, 1) if (k := (i + a) * 100003 + j + b) in bins]
        if not near:
            continue
        P, V = np.concatenate(near), np.where((vi == i) & (vj == j))[0]
        dx, dz = px[P][None] - vx[V][:, None], pz[P][None] - vz[V][:, None]
        r = np.hypot(dx, dz)
        n = np.argmin(r, axis=1)
        y, yn = py[P][None], py[P][n][:, None]
        step = np.hypot(px[P][None] - px[P][n][:, None], pz[P][None] - pz[P][n][:, None])
        w = np.exp(-(r / 3.0) ** 2) * (np.abs(y - yn) < 0.3 + 0.08 * step) * (r < 10) + 1e-12
        W = w.sum(1)
        m = lambda a: (w * a).sum(1)
        sy = m(y - yn)
        sx, sz, sxx, szz, sxz, sxy, szy = m(dx), m(dz), m(dx * dx), m(dz * dz), m(dx * dz), m(dx * (y - yn)), m(dz * (y - yn))
        A = np.stack([np.stack([W, sx, sz], 1), np.stack([sx, sxx + 4, sxz], 1), np.stack([sz, sxz, szz + 4], 1)], 1)
        fit = np.linalg.solve(A, np.stack([sy, sxy, szy], 1)[..., None])[:, 0, 0]
        same = w > 1e-3
        lo = np.where(same, y - yn, 0).min(1) - 0.15
        hi = np.where(same, y - yn, 0).max(1) + 0.15
        out[V] = np.where(r[np.arange(len(V)), n] <= reach, yn[:, 0] + np.clip(fit, lo, hi), np.nan)
    return out


def fill_gaps(grid):
    """Fill NaN cells (mostly under buildings) with a smooth surface between the known cells around them."""
    known = ~np.isnan(grid)
    out = np.where(known, grid, 0.0)
    levels = []
    val, wt = out.copy(), known.astype(np.float64)
    while min(val.shape) > 2:  # coarse-to-fine start values, so that the relaxation below converges quickly
        levels.append((val, wt))
        h, w = (val.shape[0] + 1) // 2, (val.shape[1] + 1) // 2
        pv, pw = np.zeros((h * 2, w * 2)), np.zeros((h * 2, w * 2))
        pv[:val.shape[0], :val.shape[1]], pw[:val.shape[0], :val.shape[1]] = val * wt, wt
        s = lambda a: a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]
        W = s(pw)
        val, wt = s(pv) / np.maximum(W, 1e-9), np.minimum(W, 1.0)
    guess = np.full(val.shape, val[wt > 0].mean()) if (wt == 0).any() else val
    for val, wt in reversed(levels):
        up = np.repeat(np.repeat(guess, 2, 0), 2, 1)[:val.shape[0], :val.shape[1]]
        guess = np.where(wt > 0, val, up)
    out = np.where(known, grid, guess)
    for _ in range(400):
        p = np.pad(out, 1, mode='edge')
        out = np.where(known, grid, (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4)
    return out


def grade_ways(grid, x0, z0, dx, dz, paths, buildings, px, pz, py):
    """Level the ground across every road and foot path where it runs beside a drop, at the height of its centre line.

    That height comes from the points, not the grid: a mapped centre line may lie on the slope between two levels, and
    fit_ground() then picks the nearer level."""
    lat = (x0, z0, dx, dz, grid.shape[1] - 1, grid.shape[0] - 1, grid)
    S = []
    for p in paths:
        if p['k'] == 'steps':
            continue
        half = p['w'] / 2 if p['k'] == 'road' else max(p['w'], 3.2) / 2 + 0.68  # as src/paths_geom.js draws them
        q = np.array(p['p'], dtype=np.float64).reshape(-1, 2)
        seg = np.hypot(*np.diff(q, axis=0).T)
        along = np.concatenate([[0], np.cumsum(seg)])
        if along[-1] < 2:
            continue
        d = np.linspace(0, along[-1], int(math.ceil(along[-1])) + 1)
        x, z = np.interp(d, along, q[:, 0]), np.interp(d, along, q[:, 1])
        if x.max() < x0 or x.min() > x0 + dx * lat[4] or z.max() < z0 or z.min() > z0 + dz * lat[5]:
            continue
        tx, tz = np.gradient(x), np.gradient(z)
        L = np.maximum(np.hypot(tx, tz), 1e-9)
        nx, nz = -tz / L, tx / L
        h = lattice_height(lat, x, z)
        drop = np.max([np.abs(lattice_height(lat, x + nx * o, z + nz * o) - h) for o in (-half - 0.4, -half / 2, half / 2, half + 0.4)], axis=0)
        roll = lambda a, f, k: f(np.lib.stride_tricks.sliding_window_view(np.pad(a, k, mode='edge'), 2 * k + 1), axis=1)
        if drop.max() <= GRADE_FROM:
            continue
        fit = fit_ground(x, z, px, pz, py)
        level = roll(roll(np.where(np.isnan(fit), h, fit), np.median, 5), np.mean, 2)
        on = roll((drop > GRADE_FROM).astype(float), np.max, 6) > 0
        S.append(np.stack([x, z, level, np.full(len(x), half)], 1)[on])
    S = np.concatenate(S)
    S = S[(S[:, 0] > x0) & (S[:, 0] < x0 + dx * lat[4]) & (S[:, 1] > z0) & (S[:, 1] < z0 + dz * lat[5])]
    best = np.full(grid.shape, GRADE_REACH)
    out = grid.copy()
    for x, z, y, half in S:
        R = half + GRADE_REACH
        i0, i1 = max(0, math.ceil((x - R - x0) / dx)), min(lat[4], math.floor((x + R - x0) / dx))
        j0, j1 = max(0, math.ceil((z - R - z0) / dz)), min(lat[5], math.floor((z + R - z0) / dz))
        gx, gz = x0 + np.arange(i0, i1 + 1) * dx, z0 + np.arange(j0, j1 + 1) * dz
        e = np.hypot(gx[None] - x, gz[:, None] - z) - half
        near = e < best[j0:j1 + 1, i0:i1 + 1]
        best[j0:j1 + 1, i0:i1 + 1][near] = e[near]
        out[j0:j1 + 1, i0:i1 + 1][near] = y
    j, i = np.where(best < GRADE_REACH)
    gx, gz = x0 + i * dx, z0 + j * dz
    for b in buildings:
        xs, zs = b['rings'][0][0::2], b['rings'][0][1::2]
        k = np.where((gx > min(xs) - 3) & (gx < max(xs) + 3) & (gz > min(zs) - 3) & (gz < max(zs) + 3))[0]
        if len(k):
            k = k[points_in_ring(gx[k], gz[k], list(zip(xs, zs))) | (ring_distance(gx[k], gz[k], b['rings'][0]) < 2)]
            out[j[k], i[k]] = grid[j[k], i[k]]
    print(f'Levelled {(out != grid).sum()} vertices under {len(S)} m of roads and walks beside a drop', flush=True)
    return out


def step_at_walls(grid, X, Z, px, pz, py):
    """Move the terrain's step under the high side of each WALLS entry: the ground there comes from the low side only."""
    out = grid.copy()
    for (ax, az), (bx, bz), under in WALLS:
        L = math.hypot(bx - ax, bz - az)
        tx, tz = (bx - ax) / L, (bz - az) / L
        side = lambda x, z: ((x - ax) * -tz + (z - az) * tx, (x - ax) * tx + (z - az) * tz)  # metres to the right, along
        o, s = side(X, Z)
        here = (o > -under) & (o < 4) & (s > 0) & (s < L)
        po, ps = side(px, pz)
        low = (po > 0) & (po < 14) & (ps > -4) & (ps < L + 4)
        out[here] = fit_ground(X[here], Z[here], px[low], pz[low], py[low], reach=12)
    return out


def core_ground(data_path, cache_dir):
    """Bake terrain.core: the LiDAR ground minus the terrain mesh, in centimetres, on a lattice CORE_SPLIT times finer.

    0 means the mesh is already right, so outside the core box nothing changes. Row by row, each value is stored as the
    difference from the one before it (d), which gzip packs well. The zero level is the one enrich() used.
    A building whose pad moves gets the opposite change in h, so its roof keeps its elevation."""
    with open(data_path) as f:
        data = json.load(f)
    lat0, lon0 = data['center']
    t = data['terrain']
    old_pads = pads(data)
    t.pop('core', None)
    x1, z1 = t['x0'] + t['dx'] * (t['nx'] - 1), t['z0'] + t['dz'] * (t['nz'] - 1)
    pts = []
    for name in sorted(os.listdir(cache_dir)):
        if not name.startswith('ept-data_'):
            continue
        las = laspy.read(os.path.join(cache_dir, name))
        ground = np.asarray(las.classification) == 2
        px, pz = epsg3857_to_local(np.asarray(las.x)[ground], np.asarray(las.y)[ground], lat0, lon0)
        pts.append(np.stack([px, pz, np.asarray(las.z)[ground]]))
    gx, gz, gy = np.concatenate(pts, axis=1)
    box = (gx >= t['x0']) & (gx <= x1) & (gz >= t['z0']) & (gz <= z1)
    gx, gz, gy = gx[box], gz[box], gy[box]

    dtm, dx, dz = build_dtm(gx, gz, gy, t['x0'], t['z0'], x1, z1, t['nx'])
    zero = float(sample_dtm(dtm, np.array([0.0]), np.array([0.0]), t['x0'], t['z0'], dx, dz)[0])
    off = np.abs(dtm - zero - np.array(t['h']).reshape(t['nz'], t['nx'])).max()
    print(f'Vertical zero: LiDAR elevation {zero:.3f} m (coarse grid reproduced within {off:.2f} m)', flush=True)
    if off > 0.3:
        sys.exit('FAIL: the coarse grid does not come from these tiles, so its zero level is unknown')
    gy = gy - zero

    to_uv = lambda x, z: (0.8585 * x - 0.5128 * z, 0.5128 * x + 0.8585 * z)
    gu, gv = to_uv(gx, gz)
    m = 30.0
    near = (gu > CORE_U[0] - m) & (gu < CORE_U[1] + m) & (gv > CORE_V[0] - m) & (gv < CORE_V[1] + m)
    gx, gz, gy = gx[near], gz[near], gy[near]
    keep = outside_buildings(gx, gz, gy, data['buildings'])
    print(f'Ground points in the core: {len(gx):,}, used {keep.sum():,}', flush=True)
    gx, gz, gy = gx[keep], gz[keep], gy[keep]

    lat = lattice(t)
    x0, z0, cx, cz = lat[:4]
    corners = [(0.8585 * u + 0.5128 * v, -0.5128 * u + 0.8585 * v) for u in CORE_U for v in CORE_V]
    i0, i1 = math.floor((min(c[0] for c in corners) - x0) / cx), math.ceil((max(c[0] for c in corners) - x0) / cx)
    j0, j1 = math.floor((min(c[1] for c in corners) - z0) / cz), math.ceil((max(c[1] for c in corners) - z0) / cz)
    n = CORE_SPLIT
    X, Z = np.meshgrid(x0 + (i0 + np.arange((i1 - i0) * n + 1) / n) * cx, z0 + (j0 + np.arange((j1 - j0) * n + 1) / n) * cz)
    U, V = to_uv(X, Z)
    edge = np.minimum.reduce([U - CORE_U[0], CORE_U[1] - U, V - CORE_V[0], CORE_V[1] - V])  # metres inside the box
    old = lattice_height(lat, X, Z)
    new = np.full(X.shape, np.nan)
    inner = edge > 0
    new[inner] = fit_ground(X[inner], Z[inner], gx, gz, gy)
    new[~inner] = old[~inner]
    print(f'Fine cells without a point within 8 m: {np.isnan(new).sum() / inner.sum():.1%}', flush=True)
    fade = np.clip(edge / CORE_FADE, 0, 1)
    new = grade_ways(fill_gaps(new), X[0, 0], Z[0, 0], cx / n, cz / n, data['paths'], data['buildings'], gx, gz, gy)
    new = step_at_walls(new, X, Z, gx, gz, gy)
    delta = (new - old) * fade * fade * (3 - 2 * fade)
    d = np.round(delta * 100).astype(int)
    d[[0, -1], :] = 0
    d[:, [0, -1]] = 0
    t['core'] = {'i0': i0, 'j0': j0, 'nx': i1 - i0, 'nz': j1 - j0, 'n': n,
                 'd': np.diff(d.ravel(), prepend=0).tolist()}
    moved = 0
    for b, was, now in zip(data['buildings'], old_pads, pads(data)):
        if abs(now - was) >= 0.01:
            b['h'] = round(b['h'] + was - now, 2)
            moved += 1
    print(f'Kept the roof elevation of {moved} buildings whose pad moved', flush=True)
    with open(data_path, 'w') as f:
        json.dump(data, f, separators=(',', ':'), ensure_ascii=False)
    print(f'Wrote terrain.core: {d.shape[1]} x {d.shape[0]} heights every {cx / n:.2f} x {cz / n:.2f} m, '
          f'change {d.min() / 100:.2f} to {d.max() / 100:.2f} m', flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--data', default='data/sjsu.json', help='path to baked campus JSON')
    ap.add_argument('--cache', default='scratch/lidar-cache', help='local EPT tile cache folder')
    ap.add_argument('--core-depth', type=int, default=8, help='max EPT octree depth over Main/South campus (default 8)')
    ap.add_argument('--core-ground', action='store_true', help='only bake the fine main-campus ground (terrain.core)')
    args = ap.parse_args()
    if args.core_ground:
        core_ground(args.data, args.cache)
        return
    enrich(args.data, args.cache, args.core_depth)


if __name__ == '__main__':
    main()
