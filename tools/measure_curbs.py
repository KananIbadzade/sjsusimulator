#!/usr/bin/env python3
"""Measure the street curbs from LiDAR ground points and write them, block by block, into data/streets.json.

  scratch/lidar-venv/bin/python tools/measure_curbs.py

A block is a stretch of one street between two junctions. Its axis is the mapped road line; offsets are metres to the
left (l) and right (r) of the axis, looking from its first end "a" to its second end "b".

How a curb shows: the road is a crowned strip that falls to a gutter on both sides, and the ground steps up 8 to 20 cm
behind each gutter. Curbs are not straight everywhere (bus bays, curb extensions), so each side is followed along the
block: every 8 m, in a window 16 m long, each possible offset is scored by the step up across it, and the best path
through all windows is kept, where a jump costs something. A fit of one crowned road to the whole block (fit) is made
independently and only used to check: "d" is how far the two are apart.
"""
import argparse, glob, json, math, os, re
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
STREETS = os.path.join(ROOT, 'data', 'streets.json')
MAX_COST, STEP = 0.06, (0.08, 0.20)

# (street, from, to): the four edge streets first, then the outer blocks, then the ends inside campus.
ENDS = [('7th', (138.9, 237.8), (80.3, 137.6)), ('8th', (231.9, 183.3), (190.0, 109.0)), ('5th', (-333.3, -126.5), (-395.9, -228.8))]  # dead ends: junction, far end
EDGE = [('4th', 'San Fernando', 'San Carlos'), ('4th', 'San Carlos', 'San Salvador'),
        *[('San Fernando', f'{a}th', f'{a + 1}th') for a in range(4, 10)],
        ('10th', 'San Fernando', 'San Antonio'), ('10th', 'San Antonio', 'San Carlos'), ('10th', 'San Carlos', 'San Salvador'),
        *[('San Salvador', f'{a}th', f'{a + 1}th') for a in range(4, 10)]]
OUTER = [*[(f'{a}th', 'San Fernando', 'Santa Clara') for a in (4, 6, 7, 8, 9, 10)], *[(f'{a}th', 'San Salvador', 'William') for a in range(4, 11)],
         *[(s, '10th', '11th') for s in ('San Fernando', 'San Antonio', 'San Carlos', 'San Salvador')], *[(s, '4th', '3rd') for s in ('San Fernando', 'San Carlos', 'San Salvador')]]


def short(name):
    return re.sub(r'^(North|South|East|West) | Street$', '', name or '')


class Net:
    def __init__(self, streets):
        self.ways = [(short(w.get('t', {}).get('name')), [tuple(w['p'][i:i + 2]) for i in range(0, len(w['p']), 2)], w) for w in streets['ways'] if w['k'] == 'road']
        self.at = {}
        for n, p, _ in self.ways:
            for q in p: self.at.setdefault(q, set()).add(n)

    def node(self, a, b):
        """Where two streets meet; a street with two carriageways meets the other twice, 13 m apart: the middle of them."""
        q = [p for p, n in self.at.items() if a in n and b in n]
        if not q: raise SystemExit(f'no junction of {a} and {b}')
        return tuple(np.mean(q, 0).round(2)), q

    def axis(self, name, a, b, qa, qb):
        """The mapped line from a to b along one street, straightened to 0.6 m."""
        if len(qa) > 1 or len(qb) > 1: return [a, b]
        g = {}
        for n, p, _ in self.ways:
            if n == name:
                for u, v in zip(p, p[1:]): g.setdefault(u, []).append(v); g.setdefault(v, []).append(u)
        dist, prev, todo = {qa[0]: 0}, {}, [qa[0]]
        while todo:
            u = min(todo, key=dist.get); todo.remove(u)
            for v in g.get(u, []):
                d = dist[u] + math.dist(u, v)
                if d < dist.get(v, 1e9): dist[v] = d; prev[v] = u; todo.append(v)
        line = [qb[0]]
        while line[-1] in prev: line.append(prev[line[-1]])
        if line[-1] != qa[0]: raise SystemExit(f'{name}: no way from {a} to {b}')
        from fetch_campus import simplify_line
        return simplify_line(line[::-1], 0.6)


def along(axis, x, z):
    """Station and right-hand offset of each point against a polyline."""
    best = np.full(len(x), 1e9); S = np.zeros(len(x)); T = np.zeros(len(x)); at = 0
    for (ax, az), (bx, bz) in zip(axis, axis[1:]):
        L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L
        s = (x - ax) * ux + (z - az) * uz; t = -(x - ax) * uz + (z - az) * ux
        d = np.hypot(s - np.clip(s, 0, L), t); k = d < best - 1e-9
        best[k], S[k], T[k] = d[k], at + s[k], t[k]; at += L
    return S, T, at


def fit(S, T, Y, lo, hi):
    m = (S > lo) & (S < hi) & (np.abs(T) < 16); s, A, Y = S[m], T[m], Y[m]; k = np.abs(A) < 4
    if m.sum() < 50 or k.sum() < 10: return None
    R = Y - np.polyval(np.polyfit(s[k], Y[k], 2 if hi - lo > 120 else 1), s); best = None
    for L in np.arange(-13, -3, .25):
        for Q in np.arange(max(3.25, L + 8), 13.25, .25):
            n = (A > L) & (A < Q); s1 = (A <= L) & (A > L - 3); s2 = (A >= Q) & (A < Q + 3)
            if n.sum() < 25 or s1.sum() < 4 or s2.sum() < 4: continue
            X = np.c_[np.ones(n.sum()), A[n], A[n] ** 2]; w = np.linalg.lstsq(X, R[n], rcond=None)[0]; e = np.abs(R[n] - X @ w)
            edge = lambda q: w[0] + w[1] * q + w[2] * q * q
            j1, j2 = np.median(R[s1]) - edge(L), np.median(R[s2]) - edge(Q)
            cost = np.mean(np.minimum(e, .15)) + .5 * (abs(np.clip(j1, -.1, .4) - .14) + abs(np.clip(j2, -.1, .4) - .14))
            if best is None or cost < best['cost']: best = dict(cost=float(cost), l=float(-L), r=float(Q), jl=float(j1), jr=float(j2), n=int(m.sum()))
    return best


Q = np.arange(3.5, 14.01, .25)


def track(S, T, Y, L, side):
    """Curb offsets along one side: stations, offsets, step height at each. side: -1 left, 1 right."""
    k = (np.abs(T) < 3.5) & (S > 4) & (S < L - 4)
    R = Y - np.polyval(np.polyfit(S[k], Y[k], 3), S); A = T * side
    at = np.arange(18, L - 17, 8.0) if L > 44 else np.array([L / 2]); score = np.zeros((len(at), len(Q)))
    for i, s in enumerate(at):
        m = np.abs(S - s) < 8; a, r = A[m], R[m]
        floor = [np.median(r[(a > b) & (a <= b + 1)]) if ((a > b) & (a <= b + 1)).sum() > 1 else 9 for b in np.arange(1, 14, .5)]
        for j, q in enumerate(Q):
            low, high = r[(a > q - 1.1) & (a <= q)], r[(a > q) & (a < q + 2.2)]
            if len(low) < 2 or len(high) < 3: score[i, j] = -.02; continue
            inner = r[(a > q - 3) & (a <= q - 1.1)]  # the road must fall toward the gutter, not rise
            fall = np.median(inner) - np.median(low) if len(inner) > 1 else 0
            score[i, j] = min(np.median(high) - np.median(low), .16) + .5 * np.clip(fall, -.06, .06)
            deep = min(f for f, b in zip(floor, np.arange(1, 14, .5)) if b + 1 <= q)
            score[i, j] -= max(0, np.median(low) - deep - .015)  # a bank behind the walk is not a curb: the gutter is the lowest point
    move = np.abs(Q[:, None] - Q[None, :]); move = np.where(move > 0, .015 + np.minimum(move * .06, .12), 0)
    best, back = score[0].copy(), []
    for i in range(1, len(at)):
        c = best[:, None] - move; k = c.argmax(0); back.append(k); best = c[k, np.arange(len(Q))] + score[i]
    j = [int(best.argmax())]
    for k in reversed(back): j.append(int(k[j[-1]]))
    q = Q[np.array(j[::-1])]; steps = []
    for s, v in zip(at, q):
        m = np.abs(S - s) < 8; low, high = R[m & (A > v - 1.1) & (A <= v)], R[m & (A > v) & (A < v + 2.2)]
        steps.append(np.median(high) - np.median(low) if len(low) and len(high) else np.nan)
    return at, q, np.array(steps), int((np.abs(A - np.median(q)) < 3).sum())


def tidy(at, q):
    """The tracked offsets as a short profile [[s, offset], ...]: straight unless the curb jumps by 1.6 m or more for at
    least three windows, or drifts steadily against the mapped line by more than 0.8 m."""
    runs = [[0]]
    for i in range(1, len(q)):
        if abs(q[i] - np.median(q[runs[-1]])) >= 1.6: runs.append([i])
        else: runs[-1].append(i)
    keep = [r for r in runs if len(r) >= 3] or [max(runs, key=len)]
    merged = [keep[0]]
    for r in keep[1:]:
        if abs(np.median(q[r]) - np.median(q[merged[-1]])) < 1.6: merged[-1] = merged[-1] + r
        else: merged.append(r)
    out = []
    for r in merged:
        x, y = at[r], q[r]; med = float(np.median(y)); a, b = (np.polyfit(x, y, 1) if len(r) > 5 else (0, med))
        lin = lambda v: float(a * v + b) if abs(a * (x[-1] - x[0])) > .8 else med
        out += [[float(x[0]) - (3 if out else 0), lin(x[0])], [float(x[-1]) + 3, lin(x[-1])]]
    if len(out) == 2 and abs(out[0][1] - out[1][1]) < 1e-6: return [[0, round(out[0][1], 2)]]
    return [[round(u, 1), round(v, 2)] for u, v in out]


# ---- choices from pictures ------------------------------------------------------------------------------------------
# Key: street, from, to, side. "walk": how the ground behind the curb is laid out:
#   curb: the walk starts at the curb; strip: a planted strip first; full: paved from the curb to the building;
#   apron: pavement slopes down to a stair; none: no walk. A list splits the block: [(from metre, walk), ...].
WALKS = {
    ('4th', 'San Fernando', 'San Carlos', 'l'): ([(0, 'full'), (56, 'curb'), (338, 'curb', 14.2)], 'KING ground-14, Mapillary 2025-01; SCI, WSQ, YUH overheads'),
    ('4th', 'San Fernando', 'San Carlos', 'r'): ([(0, 'full'), (97, None)], 'Mapillary 2025-01, 2020-01 (Paseo Villas)'),
    ('4th', 'San Carlos', 'San Salvador', 'l'): ([(0, 'curb', 14.2), (24, 'curb')], 'WPG overhead: paved up to the Boccardo Gate bricks'),
    ('4th', 'San Fernando', 'Santa Clara', 'r'): ([(0, 'full'), (95, None)], 'KING ground-13 (4th Street garage)'),
    ('4th', 'San Fernando', 'Santa Clara', 'l'): ([(0, 'full'), (150, None)], 'Mapillary 2025-01 (101 San Fernando)'),
    ('San Fernando', '4th', '5th', 'l'): ([(0, 'full'), (62, None)], 'KING ground-13 (4th Street garage)'),
    ('San Fernando', '4th', '5th', 'r'): ([(0, 'full'), (56, 'curb')], 'KING ground-13, HGH overhead'),
    ('San Fernando', '4th', '3rd', 'r'): ('full', 'Mapillary 2025-01 (101 San Fernando)'),
    ('San Fernando', '4th', '3rd', 'l'): ('full', 'Mapillary 2025-01 (Paseo Villas)'),
    ('San Fernando', '7th', '8th', 'r'): ('curb', 'ENG overhead'),
    ('San Fernando', '8th', '9th', 'r'): ('curb', 'IS overhead'),
    ('San Fernando', '9th', '10th', 'l'): ('full', 'NPG overhead'),
    ('9th', 'San Fernando', 'Santa Clara', 'r'): ([(0, 'full'), (172, None)], 'NPG overhead, spiral-entrance'),
    ('10th', 'San Antonio', 'San Carlos', 'r'): ('strip', 'BBC overhead'),
    ('San Salvador', '4th', '5th', 'l'): ('curb', 'DH overhead'),
    ('San Salvador', '6th', '7th', 'l'): ('curb', 'SPG overhead'),
    ('San Salvador', '7th', '8th', 'l'): ('curb', 'gates/sj-national-bank-gate'),
    ('San Salvador', '9th', '10th', 'l'): ('curb', 'CVA, CVB overheads'),
    ('7th', 'San Salvador', 'end', 'l'): ('none', 'UPD overhead'),
    ('7th', 'San Salvador', 'end', 'r'): ('strip', 'UPD overhead, gates/sj-national-bank-gate'),
    ('8th', 'San Salvador', 'end', 'r'): ([(0, 'curb'), (39, 'apron', 13.2), (56, 'curb')], 'DC overhead: paving up to the lift beside the stairs'),
}
# Crossings with no crossing:markings tag whose stripes were seen in a picture: way id -> (marking, source). The newest
# clear picture counts. 834049057 and 834049058 (8th and San Salvador, north and west) were not seen: ramps only.
MARKS = {i: ('zebra', src) for src, ids in {
    'WPG overhead': (623237455, 623237456), 'NPG overhead': (547322515, 547322516, 547322519, 547322521, 547322523, 547322525),
    'BT overhead': (547322527, 547322528), 'CVB overhead': (547336928, 547336930), 'UPD overhead': (547336892, 547336894, 547336899),
    'Mapillary 2026-02-06': (547322510, 547322511, 547322512, 547322522, 547322524), 'Mapillary 2026-10-19': (547336938, 547336940),
    'Mapillary 2023-04-15': (547336925,), 'Mapillary 2023-01-18': (547336935,), 'Mapillary 2022-12-01': (544199338, 623237458, 547322529),
    'Mapillary 2021-01-18': (547336897, 547336902, 834049055, 547336933),
}.items() for i in ids}
# Curb offsets that replace a bad fit, with the reason. A window of the tracker is 16 m long, so it cannot place a short
# curb extension or a jump to better than that.
OVERRIDES = {
    ('San Fernando', '9th', '10th', 'l'): ([[0, 8.9], [17.5, 8.9], [19.5, 13.27], [93, 12.31]], 'Mapillary 2026-02-06: the curb extension at 9th ends at the garage driveway'),
    ('San Salvador', '4th', '5th', 'l'): ([[18, 6.15], [61, 6.15], [63, 11.5], [93, 11.5]], 'bus bay: gutter 9 to 11 m out in the LiDAR, mapped bike lane at 10.2, Mapillary 2026-02-07'),
    ('San Salvador', '5th', '6th', 'l'): ([[18, 11.4], [35, 11.4], [39, 6.65], [93, 6.65]], 'bus bay: lowest LiDAR ground 11 m out, mapped bike lane at 10.6, Mapillary 2026-02-07'),
    # The DC stairs start 5.6 m right of the axis, 44.4 to 50.4 m along (2020 USGS LiDAR, dining_commons.js).
    # Gutter returns at 7.94 m right just south and 6.94 m north. Infer the short tapers and leave 2 m at the foot.
    ('8th', 'San Salvador', 'end', 'r'): ([[39, 8], [41, 3.5], [42, 3.5], [53, 3.5], [54, 3.5], [56, 7], [64, 8]], 'DC/dining-commons.jpg, USGS LiDAR 2020'),
}
# Driveways given by hand for one block side: [[metre, width], ...]. The garage door in the model is 18 to 25.4 m along,
# the mapped way enters at 27 m and the NPG overhead shows the drop at 24 to 30 m: one drop that serves them all.
DRIVES = {('San Fernando', '9th', '10th', 'l'): [[25, 9]]}
# Driveways that no map way shows: x, z, width, source.
SEEN_DRIVEWAYS = [(-418.4, -35.5, 5, 'Paseo Villas garage gate, Mapillary 2025-01 and 2020-01; position good to 2 m')]
# Raised islands in the road: x, z of both ends, width, 1 if paved (else planted), source. Ends are good to 1 to 3 m, so
# they stop short of the crosswalks; only the corner island at 10th and San Fernando is where crossings end.
ISLANDS = [
    (90.8, 157.2, 84.7, 146.6, 3.0, 0, 'UPD overhead: one long bed inside the S 7th Street U-turn'),
    (127.6, -394.4, 130.6, -395.6, 3.2, 1, '10th and San Fernando, corner island: mapped traffic island, NPG overhead, Mapillary 2026-02-06'),
    (113.9, -388.5, 123.4, -393.9, 0.8, 1, 'San Fernando west of 10th, strip beside the bike lane: Mapillary 2026-02-06'),
    (-68.5, 353.6, -45.3, 340.2, 2.2, 1, 'Duncan Hall bus boarding island: DH overhead, Mapillary 2026-02-07'),
    (-40.1, 337.3, -29.0, 331.5, 1.8, 1, 'Duncan Hall bus bay, island east of the crossing: Mapillary 2026-02-07'),
    (420.2, 83.8, 428.4, 97.5, 2.0, 1, '10th south of San Salvador, bus boarding island: Mapillary 2023-04-15; length inferred'),
    (-177.0, -227.0, -160.1, -236.8, 2.0, 1, 'San Fernando west of 7th, bus boarding island: Mapillary 2026-02-06; ends inferred'),
    (-256.4, 251.2, -319.5, 287.4, 5.0, 0, 'San Carlos west of 4th, median with trees: Mapillary 2022-12-01, LiDAR step 2 to 3 m out, two mapped carriageways'),
    (381.2, 19.0, 393.4, 39.7, 0.45, 1, '10th north of San Salvador, bike lane separator: Mapillary 2023-04-15'),
    (395.0, 42.3, 406.7, 62.0, 0.45, 1, '10th north of San Salvador, bike lane separator: Mapillary 2023-04-15'),
]
# Paving that runs on into a building, four corners x, z: a driveway up to its door.
PADS = [[43.96, -374.53, 51.0, -378.74, 49.2, -381.74, 42.16, -377.54]]  # North Parking Garage, the 3 m deep car entry on San Fernando
# Corners whose curve is clearly not the usual 5 m: x, z of the corner of the straight curbs, radius, source.
RADII = [(120.8, -414.0, 10, '10th and San Fernando, north-west: NPG overhead, Mapillary 2026-02-06, mapped curb point 5.5 m inside the corner')]
HALF_WALK = 1.3


def interp(profile, s):
    return np.interp(s, [p[0] for p in profile], [p[1] for p in profile])


def pts(w):
    return np.array(w['p']).reshape(-1, 2)


def fronts(rings, ax, L, side, c, a, b):
    """How far the paving must reach to meet the buildings between stations a and b: past nine in ten of the fronts."""
    hit = []; box = np.array(ax); lo, hi = box.min(0) - 25, box.max(0) + 25
    rings = [r for r in rings if (r.max(0) > lo).all() and (r.min(0) < hi).all()]
    for s in np.arange(max(a, 12), min(b, L - 12), 4.0):
        i, at = 0, 0
        while i + 2 < len(ax) and at + math.dist(ax[i], ax[i + 1]) < s: at += math.dist(ax[i], ax[i + 1]); i += 1
        u = (np.array(ax[i + 1]) - ax[i]) / math.dist(ax[i], ax[i + 1]); n = np.array([-u[1], u[0]]) * side; o = np.array(ax[i]) + u * (s - at)
        for t in np.arange(interp(c, s) + 1, interp(c, s) + 21, .5):
            if any(inside(r, *(o + n * t)) for r in rings): hit.append(t); break
    return round(float(np.percentile(hit, 90)) + .6, 1) if hit else None


def inside(r, x, z):
    a, b = r, np.roll(r, 1, 0); k = (a[:, 1] > z) != (b[:, 1] > z)
    return bool(np.count_nonzero(x < (b[k, 0] - a[k, 0]) * (z - a[k, 1]) / (b[k, 1] - a[k, 1]) + a[k, 0]) % 2)


def dense(p, step=1.0):
    out = []
    for a, b in zip(p, p[1:]):
        n = max(1, math.ceil(math.dist(a, b) / step)); out += [a + (b - a) * i / n for i in range(n)]
    return np.array(out + [p[-1]])


def mapped_walk(walks, ax, L, side, c):
    """Offset of the mapped sidewalk line along one side: a profile, or None where there is none."""
    S, O = [], []
    for w in walks:
        q = dense(pts(w)); s, t, _ = along(ax, q[:, 0], q[:, 1]); t = t * side
        d = np.abs(np.gradient(t)) < .5 if len(t) > 2 else np.zeros(len(t), bool)  # along the street, not across
        m = d & (s > 12) & (s < L - 12) & (t > interp(c, s) - 1) & (t < interp(c, s) + 11); S += list(s[m]); O += list(t[m])
    if len(S) < L * .3: return None
    S, O = np.array(S), np.array(O); at = np.arange(16, L - 12, 12.0); q = [np.median(O[np.abs(S - v) < 9]) if (np.abs(S - v) < 9).any() else np.nan for v in at]
    q = np.array(q); ok = ~np.isnan(q); q = np.interp(at, at[ok], q[ok])
    from fetch_campus import simplify_line
    return [[round(float(u), 1), round(float(v), 2)] for u, v in simplify_line([tuple(p) for p in np.c_[at, q]], .5)]


def points(path, cache):
    """LiDAR points near campus in world metres, from the tiles lidar_enrich.py cached; kept in `path` for the next run."""
    if not os.path.isfile(path):
        import laspy
        from lidar_enrich import epsg3857_to_local
        tiles = sorted(glob.glob(os.path.join(cache, 'ept-data_*.laz')))
        if not tiles: raise SystemExit(f'no LiDAR tiles in {cache}: run tools/lidar_enrich.py first')
        with open(os.path.join(ROOT, 'data', 'sjsu.json')) as f: lat0, lon0 = json.load(f)['center']
        out = []
        for t in tiles:
            las = laspy.read(t); x, z = epsg3857_to_local(np.array(las.x), np.array(las.y), lat0, lon0); m = (np.abs(x) < 700) & (np.abs(z) < 700)
            out.append(np.c_[x, z, np.array(las.z) - 25.876, np.array(las.classification)][m])  # the zero of heightAt
        os.makedirs(os.path.dirname(path), exist_ok=True); np.savez(path, **dict(zip('xzyc', np.concatenate(out).T)))
    return np.load(path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--points', default=os.path.join(ROOT, 'scratch', 'ground2', 'pts.npz'), help='LiDAR points; built from --cache if missing')
    ap.add_argument('--cache', default=os.path.join(ROOT, 'scratch', 'lidar-cache'), help='tiles cached by lidar_enrich.py')
    a = ap.parse_args()
    with open(STREETS) as f: streets = json.load(f)
    P = points(a.points, a.cache); g = P['c'] == 2; x, z, y = P['x'][g], P['z'][g], P['y'][g]
    net = Net(streets); walks = [w for w in streets['ways'] if w['k'] == 'sidewalk']; service = [w for w in streets['ways'] if w['k'] == 'service' and w.get('t', {}).get('layer', '0') == '0' and not w.get('t', {}).get('indoor')]
    jobs = []
    for name, p, to in EDGE + OUTER:
        (na, qa), (nb, qb) = net.node(name, p), net.node(name, to); jobs.append((name, p, to, net.axis(name, na, nb, qa, qb)))
    jobs += [(n, 'San Salvador' if n != '5th' else 'San Fernando', 'end', [p, q]) for n, p, q in ENDS]
    with open(os.path.join(ROOT, 'data', 'sjsu.json')) as f: rings = [np.array(b['rings'][0]).reshape(-1, 2) for b in json.load(f)['buildings']]
    rings = [r for r in rings if np.abs(r).max() < 900]; blocks, rows = [], []
    for name, p, to, ax in jobs:
        box = np.array(ax); m = (x > box[:, 0].min() - 20) & (x < box[:, 0].max() + 20) & (z > box[:, 1].min() - 20) & (z < box[:, 1].max() + 20)
        S, T, L = along(ax, x[m], z[m]); Y = y[m]; lo = 14 if L > 60 else 8; f = fit(S, T, Y, lo, L - lo)
        b = {'n': name, 'a': p, 'b': to, 'x': [round(float(v), 2) for q in ax for v in q], 'w': 10 if name == 'San Fernando' or name == '10th' else 8 if name in ('4th', 'San Salvador', 'San Carlos') else 7}
        for side, key in ((-1, 'l'), (1, 'r')):
            at, q, st, n = track(S, T, Y, L, side); med = float(np.median(q)); step = float(np.nanmedian(st)); cost = f['cost'] if f else 1
            bend = cost > .04; prof = tidy(at, q) if bend else [[0, med]]
            if not bend: v = f[key] if abs(f[key] - med) > 1 else (f[key] + med) / 2; prof, how = [[0, round(v, 2)]], 'fit' if abs(f[key] - med) > 1 else 'fit+track'
            else: prof, how = [[u, round(v - .1, 2)] for u, v in prof], 'track'
            ov = OVERRIDES.get((name, p, to, key))
            if ov: prof, how = [list(v) for v in ov[0]] if isinstance(ov[0], list) else [[0, ov[0]]], 'override: ' + ov[1]
            line = mapped_walk(walks, ax, L, side, prof); choice, src = WALKS.get((name, p, to, key), (None, None))
            gap = float(np.median([interp(line, s) - HALF_WALK - interp(prof, s) for s in np.arange(16, L - 15, 5)])) if line else None
            auto = 'none' if line is None else 'strip' if gap > 1.4 else 'curb'
            zones = [[z0, k or auto, *more] for z0, k, *more in (choice if isinstance(choice, list) else [(0, choice)])]  # a third value is a back line given by hand
            for i, zn in enumerate(zones):  # paved to the building: how deep
                if zn[1] == 'full': zn.append(fronts(rings, ax, L, side, prof, zn[0], zones[i + 1][0] if i + 1 < len(zones) else L))
            drive = []
            for w in service:
                d = dense(pts(w), .5); s, t, _ = along(ax, d[:, 0], d[:, 1]); e = t * side - interp(prof, s); m = (s > 9) & (s < L - 6)
                for i in np.nonzero(m[1:] & m[:-1] & (e[1:] * e[:-1] < 0))[0]: drive.append([round(float(s[i]), 1), round(max(w['w'], 4) + 1, 1)])
            for dx, dz, dw, _ in SEEN_DRIVEWAYS:
                s, t, _ = along(ax, np.array([dx]), np.array([dz]))
                if 5 < s[0] < L - 5 and abs(t[0] * side - interp(prof, s[0])) < 2: drive.append([round(float(s[0]), 1), dw])
            drive = DRIVES.get((name, p, to, key), drive)
            b[key] = {'c': prof, 'z': zones, 'd': sorted(drive), 'q': [round(step * 100), round(cost, 3), n]}
            if line: b[key]['o'] = line
            rows.append((name, p, to, key, L, prof, f[key] if f else None, med, step, cost, n, how, zones, line, gap, src or 'map', drive))
        blocks.append(b)
    for w in streets['ways']:
        w.pop('m', None)
        if w['id'] in MARKS: w['m'] = MARKS[w['id']][0]
    streets['blocks'], streets['islands'], streets['radii'], streets['pads'] = blocks, [[*v[:5], 1] if v[5] else v[:5] for v in ISLANDS], [v[:3] for v in RADII], PADS
    with open(STREETS, 'w') as f: json.dump(streets, f, separators=(',', ':'), ensure_ascii=False)
    prof = lambda v: ' '.join(f'{b:.2f}@{a:.0f}' for a, b in v) if len(v) > 1 else f'{v[0][1]:.2f}'
    print('| Block | Side | Curb offset (m, @ metres along) | Whole-block fit | Step cm | Cost | Points | How | Behind the curb | Walk line - 1.3 - curb | Source | Driveways |'); print('|' + '---|' * 12)
    for n, p, to, k, L, pr, ft, med, st, co, cnt, how, zn, ln, gap, src, dr in rows:
        print(f"| {n}, {p} to {to} | {'left' if k == 'l' else 'right'} | {prof(pr)} | {ft if ft is None else round(ft, 2)} | {st * 100:.0f} | {co:.3f} | {cnt} | {how} | {', '.join(f'{v[1]}@{v[0]}' if len(zn) > 1 else v[1] for v in zn)} | {'' if gap is None else round(gap, 1)} | {src} | {', '.join(f'{a:.0f} ({b} m)' for a, b in dr)} |")


if __name__ == '__main__':
    main()
