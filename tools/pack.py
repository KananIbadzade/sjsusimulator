#!/usr/bin/env python3
"""Compress baked campus datasets into deterministic gzip packs + manifest.json.

  python3 tools/pack.py             # packs data/*.json into data/pack/*.json.gz + manifest.json
  python3 tools/pack.py --verify    # packs, then inflates every pack and checks byte equality
"""
import argparse, gzip, hashlib, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
PACK = os.path.join(DATA, 'pack')
DATASETS = ('sjsu', 'streets', 'street_marks', 'walk_floor', 'sample')


def sha256(buf):
    return hashlib.sha256(buf).hexdigest()


def pack_all():
    os.makedirs(PACK, exist_ok=True)
    manifest = {'v': 1, 'datasets': {}}
    for name in DATASETS:
        src = os.path.join(DATA, f'{name}.json')
        if not os.path.isfile(src):
            continue
        with open(src, 'rb') as f:
            raw = f.read()
        gz_name = f'{name}.json.gz'
        dst = os.path.join(PACK, gz_name)
        compressed = gzip.compress(raw, compresslevel=9, mtime=0)
        with open(dst, 'wb') as f:
            f.write(compressed)
        manifest['datasets'][name] = {
            'file': gz_name,
            'bytes': len(compressed),
            'rawBytes': len(raw),
            'sha256': sha256(raw),
        }
        ratio = 100.0 * len(compressed) / max(len(raw), 1)
        print(f'packed {gz_name}: {len(raw) // 1024} KB -> {len(compressed) // 1024} KB ({ratio:.1f}%)')
    manifest_path = os.path.join(PACK, 'manifest.json')
    with open(manifest_path, 'w') as f:
        json.dump(manifest, f, separators=(',', ':'))
        f.write('\n')
    print(f'wrote {os.path.relpath(manifest_path, ROOT)}')
    return manifest


def verify_all(manifest):
    for name, meta in manifest['datasets'].items():
        raw_path = os.path.join(DATA, f'{name}.json')
        gz_path = os.path.join(PACK, meta['file'])
        with open(raw_path, 'rb') as f:
            raw = f.read()
        with open(gz_path, 'rb') as f:
            gz = f.read()
        inflated = gzip.decompress(gz)
        if len(gz) != meta['bytes']:
            sys.exit(f'FAIL {name}: compressed byte count mismatch ({len(gz)} vs {meta["bytes"]})')
        if inflated != raw or sha256(inflated) != meta['sha256']:
            sys.exit(f'FAIL {name}: inflated payload differs from {raw_path}')
        json.loads(inflated)
        print(f'verified {name}: {len(gz)} bytes gz == {len(raw)} bytes raw ({meta["sha256"][:12]})')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--verify', action='store_true', help='inflate packs and verify exact match with raw JSON')
    args = ap.parse_args()
    manifest = pack_all()
    if args.verify:
        verify_all(manifest)


if __name__ == '__main__':
    main()
