#!/usr/bin/env python3
"""Bake the street and foot-way tags that fetch_campus.py drops into a separate file, data/streets.json.

  python3 tools/fetch_streets.py           # reads scratch/ground2/osm_streets.json; asks Overpass only if it is missing
  python3 tools/fetch_streets.py --report  # also prints how complete the tags are and how far OSM has moved on

data/sjsu.json is never written: buildings, terrain and the old ways stay where they are. The projection and origin are
Proj and the baked centre from fetch_campus.py, so both files share the same local metres.

data/streets.json:
  ways:  [{"id": osm way id, "k": kind, "w": metres, "p": [x0, z0, x1, z1, ...], "t": {tag: value}}, ...]
  nodes: [[x, z, {tag: value}], ...]     crossings, kerbs, signals and stops on those ways
  kinds: road, service, sidewalk, crossing, bike, foot, steps
"w" comes from a width tag, or from ROAD_W when there is none (then "g": 1, a guess). Points shared by two ways are kept
through the simplification, so ways still meet.
"blocks" (measured curbs, sidewalks and planted strips) and "m" (a crossing's marking seen in a picture) come
from tools/measure_curbs.py and are kept on a new bake.

Standard library only. It sends a generic User-Agent and nothing about you.
"""
import argparse, collections, json, math, os, sys, time, urllib.error, urllib.parse, urllib.request

from fetch_campus import OUT, OVERPASS, Proj, ROAD_W, UA, num, simplify_line

BBOX = '37.3145,-121.8940,37.3430,-121.8580'  # south, west, north, east: the box of data/sjsu.json
RAW = os.path.join(OUT, '..', 'scratch', 'ground2', 'osm_streets.json')
QUERY = f'[out:json][timeout:90];way["highway"]({BBOX});(._;>;);out body;'


def fetch():
    """One request. A busy server is asked again at most twice, after the pause it names."""
    body = urllib.parse.urlencode({'data': QUERY}).encode()
    for attempt in range(3):
        try:
            req = urllib.request.Request(OVERPASS, data=body, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=150) as r: raw = r.read()
            osm = json.loads(raw)
            if not osm.get('elements'): sys.exit(f'Overpass sent no elements: {osm.get("remark")}')
            break
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503, 504) or attempt == 2: raise
            wait = int(e.headers.get('Retry-After') or 60)
            print(f'  Overpass is busy ({e.code}); waiting {wait} s', file=sys.stderr, flush=True); time.sleep(wait)
    os.makedirs(os.path.dirname(RAW), exist_ok=True)
    with open(RAW, 'wb') as f: f.write(raw)
    print(f'saved {os.path.relpath(RAW)}: {len(raw) // 1024} KB')



# ---- baking -------------------------------------------------------------------------------------------------------
WAY_TAGS = ('name', 'surface', 'crossing', 'crossing:markings', 'crossing:signals', 'crossing:island', 'oneway', 'lanes',
            'lanes:forward', 'lanes:backward', 'turn:lanes', 'turn:lanes:forward', 'turn:lanes:backward', 'cycleway',
            'cycleway:left', 'cycleway:right', 'cycleway:both', 'sidewalk', 'sidewalk:left', 'sidewalk:right', 'sidewalk:both',
            'parking:left', 'parking:right', 'parking:both', 'service', 'incline', 'tunnel', 'bridge', 'layer', 'indoor')
NODE_TAGS = ('highway', 'crossing', 'crossing:markings', 'crossing:island', 'kerb', 'tactile_paving', 'direction',
             'traffic_signals:direction', 'traffic_calming')
NODE_KEEP = {'crossing', 'traffic_signals', 'stop', 'give_way'}  # highway=... nodes worth a sign, signal or marking
NEAR = (-640, -640, 640, 720)  # only ways that touch this box are written: main campus and one block around it

def near(p):
    return any(NEAR[0] < p[i] < NEAR[2] and NEAR[1] < p[i + 1] < NEAR[3] for i in range(0, len(p), 2))


def kind(t):
    hw = t.get('highway')
    if hw == 'steps': return 'steps'
    if 'crossing' in (t.get('footway'), t.get('cycleway'), t.get('path')): return 'crossing' if hw != 'cycleway' else 'bike'
    if hw == 'cycleway': return 'bike'
    if t.get('footway') == 'sidewalk': return 'sidewalk'
    if hw == 'service': return 'service'
    if hw in ('footway', 'path', 'pedestrian', 'corridor', 'bridleway'): return 'foot'
    return 'road' if ROAD_W.get(hw, 0) >= 4.5 else None


def width(tag):
    """Metres from "3", "3 m" or feet and inches as in 10'0"."""
    if tag and "'" in tag:
        ft, _, inch = tag.partition("'")
        return (num(ft) or 0) * 0.3048 + (num(inch) or 0) * 0.0254
    return num(tag)


def bake(osm, proj):
    nodes = {e['id']: e for e in osm['elements'] if e['type'] == 'node'}
    ways = [e for e in osm['elements'] if e['type'] == 'way']
    use = collections.Counter(n for w in ways for n in set(w['nodes']))
    xz = lambda n: proj(nodes[n]['lat'], nodes[n]['lon'])
    out, used = [], set()
    for w in sorted(ways, key=lambda w: w['id']):
        t = w['tags']; k = kind(t)
        if not k or t.get('area') == 'yes': continue
        pts, run = [], []  # simplify between shared points only
        for i, n in enumerate(w['nodes']):
            run.append(xz(n))
            if i and (use[n] > 1 or i == len(w['nodes']) - 1): pts += simplify_line(run, 0.3)[1 if pts else 0:]; run = run[-1:]
        o = {'id': w['id'], 'k': k}
        real = width(t.get('width'))
        o['w'] = round(real or ROAD_W.get(t['highway'], 2.4), 1)
        if not real: o['g'] = 1
        o['p'] = [round(v, 1) for p in pts for v in p]
        if not near(o['p']): continue
        used.update(w['nodes'])
        tags = {a: t[a] for a in WAY_TAGS if a in t}
        if tags: o['t'] = tags
        out.append(o)
    pins = []
    for i in sorted(used):
        t = nodes[i].get('tags', {})
        if t.get('highway') in NODE_KEEP or 'kerb' in t:
            pins.append([*(round(v, 1) for v in xz(i)), {a: t[a] for a in NODE_TAGS if a in t}])
    return {'v': 1, 'osm': osm['osm3s']['timestamp_osm_base'], 'center': [proj.lat0, proj.lon0], 'ways': out, 'nodes': pins}


# ---- report -------------------------------------------------------------------------------------------------------
def report(streets, old):
    W = streets['ways']; km = collections.Counter(); n = collections.Counter()
    for w in W:
        p = w['p']; n[w['k']] += 1
        km[w['k']] += sum(math.dist(p[i:i + 2], p[i + 2:i + 4]) for i in range(0, len(p) - 2, 2)) / 1000
    print('near campus:', ', '.join(f'{k} {n[k]} ({km[k]:.1f} km)' for k in n))
    foot = [w for w in W if w['k'] in ('sidewalk', 'crossing', 'foot')]
    tagged = [w for w in foot if w['k'] != 'foot']
    X = [w for w in foot if w['k'] == 'crossing']; m = collections.Counter(w.get('t', {}).get('crossing:markings', 'not said') for w in X)
    print(f'foot ways marked sidewalk or crossing: {len(tagged)} of {len(foot)} ({100 * len(tagged) / len(foot):.0f}%)')
    print(f'crossings that say how they are marked: {len(X) - m["not said"]} of {len(X)}:', dict(m))
    R = [w for w in W if w['k'] == 'road']
    print(f'roads with a width tag: {sum("g" not in w for w in R)} of {len(R)}; with lanes: {sum("lanes" in w.get("t", {}) for w in R)}')
    # The old bake has no ids. A way is the same if its two ends and its length agree to 0.5 m.
    def key(p): return [*min((tuple(p[:2]), tuple(p[-2:])), (tuple(p[-2:]), tuple(p[:2]))), sum(math.dist(p[i:i + 2], p[i + 2:i + 4]) for i in range(0, len(p) - 2, 2))]
    A = [key(q['p']) for q in old['paths'] if near(q['p'])]; B = [key(w['p']) for w in W]
    same = lambda a, b: math.dist(a[0], b[0]) < 0.5 and math.dist(a[1], b[1]) < 0.5 and abs(a[2] - b[2]) < max(0.5, 0.02 * a[2])
    gone = sum(not any(same(a, b) for b in B) for a in A); new = sum(not any(same(a, b) for a in A) for b in B)
    print(f'against data/sjsu.json near campus: {len(A)} old ways, {len(B)} now; {gone} old ways gone or changed, {new} new or changed')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--report', action='store_true', help='print tag completeness and the change against data/sjsu.json')
    a = ap.parse_args()
    if not os.path.isfile(RAW): fetch()
    with open(RAW) as f: osm = json.load(f)
    with open(os.path.join(OUT, 'sjsu.json')) as f: old = json.load(f)
    streets = bake(osm, Proj(*old['center']))
    path = os.path.join(OUT, 'streets.json')
    if os.path.isfile(path):
        with open(path) as f: before = json.load(f)
        streets.update({k: before[k] for k in ('blocks', 'islands', 'radii', 'pads') if k in before})
        marks = {w['id']: w['m'] for w in before['ways'] if 'm' in w}
        for w in streets['ways']:
            if w['id'] in marks: w['m'] = marks[w['id']]
    with open(path, 'w') as f: json.dump(streets, f, separators=(',', ':'), ensure_ascii=False)
    print(f'wrote {os.path.relpath(path)}: {len(streets["ways"])} ways, {len(streets["nodes"])} nodes, {os.path.getsize(path) // 1024} KB')
    if a.report: report(streets, old)


if __name__ == '__main__':
    main()
