#!/usr/bin/env python3
"""Enrich a baked campus JSON with public-domain USGS 3DEP LiDAR (Entwine Point Tile / EPT).

  scratch/lidar-venv/bin/python tools/lidar_enrich.py --data data/sjsu.json

What it upgrades from USGS 3DEP (CA_SantaClaraCounty_2020, EPSG:3857):
  1. Bare-earth terrain DTM (ASPRS Class 2 ground returns, despiked & gap-filled, re-zeroed at origin).
  2. Real measured building heights (ASPRS Class 6 building returns inside each OSM footprint,
     preserving taller OSM heights on post-2020 buildings such as ISB).
  3. Real tree positions, heights, and crown radii (ASPRS Class 4-5 canopy height model local maxima).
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


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--data', default='data/sjsu.json', help='path to baked campus JSON')
    ap.add_argument('--cache', default='scratch/lidar-cache', help='local EPT tile cache folder')
    ap.add_argument('--core-depth', type=int, default=8, help='max EPT octree depth over Main/South campus (default 8)')
    args = ap.parse_args()
    enrich(args.data, args.cache, args.core_depth)


if __name__ == '__main__':
    main()
