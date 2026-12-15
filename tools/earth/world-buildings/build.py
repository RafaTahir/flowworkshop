"""Read Overture's Buildings archive offline and build independent local 3D Tiles.

Run from the repository root with the packages and steps in README.md.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
import hashlib
import json
import math
import os
from pathlib import Path
import time
import urllib.request

from pmtiles.reader import Reader

RELEASE = '2026-11-18.0'
ARCHIVE = f'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/{RELEASE}/buildings.pmtiles'
DEST = Path('public/earth/world-buildings')
CONFIG = Path('src/data/earthDestinations.json')
ZOOM = 14
EXTENT = 4096
RADIUS = 1550


def cities():
    targets = json.loads(CONFIG.read_text(encoding='utf8'))
    return {slug: targets[slug] for slug in list(targets)[1:24]}


def xy(lon, lat):
    return ((lon + 180) / 360 * 2**ZOOM,
            (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 2**(ZOOM - 1))


def tiles(city):
    x, y = xy(city['lng'], city['lat'])
    d = RADIUS / (40075016.7 / 2**ZOOM * math.cos(math.radians(city['lat'])))
    return [(i, j) for i in range(int(x - d), int(x + d) + 1)
            for j in range(int(y - d), int(y + d) + 1)]


def fetch(cache):
    """Cache byte ranges per archive. Never download a complete PMTiles archive."""
    from threading import get_ident

    def read(offset, length):
        path = cache / f"{offset}-{length}"
        if path.exists() and path.stat().st_size == length:
            return path.read_bytes()
        header = f"bytes={offset}-{offset + length - 1}"
        req = urllib.request.Request(ARCHIVE, headers={'Range': header})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=95) as r:
                    expected = f"bytes {offset}-{offset + length - 1}/"
                    if r.status != 206 or not r.getheader('Content-Range', '').startswith(expected):
                        raise ValueError('Invalid range in Overture response')
                    data = r.read()
                    if len(data) != length:
                        raise ValueError('Truncated Overture range')
                    tmp = path.with_suffix(f'.{get_ident()}.tmp')
                    tmp.write_bytes(data)
                    os.replace(tmp, path)
                    return data
            except Exception:
                if attempt == 3:
                    raise
                time.sleep(2**attempt)

    reader = Reader(read)
    if not reader.header()['min_zoom'] <= ZOOM <= reader.header()['max_zoom']:
        raise ValueError('Unexpected Overture zoom level')
    reader.metadata()

    def download(tile):
        x, y = tile
        path = cache / f"{x}-{y}.pbf.gz"
        if not path.exists():
            data = reader.get(ZOOM, x, y)
            if data:
                gzip.decompress(data)
            path.write_bytes(data or b'')

    with ThreadPoolExecutor(max_workers=4) as pool:
        tasks = {slug: [pool.submit(download, tile) for tile in tiles(city)]
                 for slug, city in cities().items()}
        for slug, jobs in tasks.items():
            for job in jobs:
                job.result()
            print('Downloaded', slug, len(jobs), flush=True)


def records(city, cache):
    """Join neighboring vector tiles by GERS ID before triangulating their polygons."""
    from collections import Counter, defaultdict
    from shapely.geometry import shape, box
    from shapely.ops import unary_union
    import mapbox_vector_tile as mvt
    from mesh import transform, np

    glb_frame, scale = transform(city['lng'], city['lat'])
    perimeter = box(-RADIUS, -RADIUS, RADIUS, RADIUS)
    source_ids, joined = set(), {}
    shapes = defaultdict(list)
    pm_hash = hashlib.sha256()
    for x, y in tiles(city):
        path = cache / f"{x}-{y}.pbf.gz"
        data = path.read_bytes()
        pm_hash.update(data)
        if not data:
            continue
        # Decode directly into local east/north coordinates. MVT y increases
        # southward in the archived source, so request a raw y value.
        def to_local(px, py):
            lon = (x + px / EXTENT) / 2**ZOOM * 360 - 180
            lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y + py / EXTENT) / 2**ZOOM))))
            return ((lon - city['lng']) * scale[0], (lat - city['lat']) * scale[1])

        layers = mvt.decode(gzip.decompress(data), default_options={'y_coord_down': True, 'transformer': to_local})
        for name, layer in layers.items():
            if name not in ('building', 'building_part'):
                continue
            assert layer['extent'] == EXTENT
            for feature in layer['features']:
                props = feature['properties']
                if props.get('is_underground') or props.get('class') in ('shed', 'carport', 'roof'):
                    continue
                shape_id = props['id']
                poly = shape(feature['geometry'])
                if poly.is_empty or not poly.intersects(perimeter):
                    continue
                if not poly.is_valid:
                    poly = poly.buffer(0)
                if poly.area < 12:
                    continue
                if not perimeter.contains(poly):
                    poly = poly.intersection(perimeter)
                if poly.is_empty:
                    continue
                shapes[shape_id].append(poly)
                source_ids.add(props.get('@geometry_source', 'Unknown'))
                joined[shape_id] = (name, props)
        del layers

    # Retain articulated podiums and stepped towers. Skip the enclosing
    # footprint when parts already describe its above-ground mass.
    parents = {props.get('building_id') for name, props in joined.values() if name == 'building_part'}
    result = []
    count = Counter()
    for ident, parts in shapes.items():
        name, props = joined[ident]
        if name == 'building' and ident in parents:
            continue
        merged = parts[0] if len(parts) == 1 else unary_union(parts)
        code = int(hashlib.sha256(ident.encode()).hexdigest()[:8], 16)
        start = props.get('min_height', max(0, props.get('min_floor', 0)) * 3.2)
        if start < .5:
            start = -.6
        height = props.get('height', 0)
        source = 'height'
        if not (max(start, 1) < height < 900):
            levels = props.get('num_floors', 0)
            if levels and 0 < levels <= 180 and levels * 3.25 > start:
                height, source = levels * 3.25, 'floors'
            else:
                floors = 1 + (merged.area >= 75) + (merged.area >= 225) + (merged.area >= 650)
                height, source = max(start, 0) + floors * 3.15, 'estimated'
        if start > 700 or height - start < .5:
            continue
        # Keep irregular facades and interior courtyards. At the edges,
        # clipped polygons may contain stray line fragments.
        tolerance = .45 if height > 45 else .8
        reduced = merged.simplify(tolerance)
        geometries = [reduced] if reduced.geom_type == 'Polygon' else getattr(reduced, 'geoms', ())
        accepted = False
        for poly in geometries:
            if poly.geom_type != 'Polygon' or poly.area < (9 if height > 45 else 35):
                continue
            center = poly.centroid
            result.append((poly, start, height, code, props.get('facade_material'), center.x, center.y, props.get('@name', '')))
            accepted = True
        if accepted:
            count[source] += 1
    return result, glb_frame, scale, dict(count), sorted(source_ids), pm_hash.hexdigest()


def generate(slug, city, cache):
    from collections import defaultdict
    from mesh import Mesh, building, bundle, np
    from landmarks import landmarks, replaced, site_centers

    output = DEST / slug
    output.mkdir(exist_ok=True, parents=True)
    rows, frame, scale, counts, sources, digest = records(city, cache)
    if not rows:
        raise ValueError(f'No geometry available for {slug}')
    bounds = [city['lng'] - RADIUS / scale[0], city['lat'] - RADIUS / scale[1],
              city['lng'] + RADIUS / scale[0], city['lat'] + RADIUS / scale[1]]
    # The modified, simplified source outlines remain available separately
    # under ODbL 1.0. Keep this out of normal app requests.
    with (output / 'outlines.json.gz').open('wb') as stream:
        with gzip.GzipFile(filename='', mode='wb', fileobj=stream, mtime=0, compresslevel=6) as compressed:
            header = {'attribution': '© OpenStreetMap contributors, Overture Maps Foundation. Flow modifications.',
                      'license': 'https://opendatacommons.org/licenses/odbl/1-0/',
                      'credits': '/earth/world-buildings/credits.txt',
                      'originLonLat': [city['lng'], city['lat']], 'metresPerDegree': scale.tolist(),
                      'fields': ['eastNorthMetreRings', 'bottomMetres', 'topMetres', 'colorSeed', 'facadeMaterial']}
            compressed.write((json.dumps(header)[:-1] + ',"outlines":[').encode())
            for i, (poly, lo, hi, color, material, *_rest) in enumerate(rows):
                rings = [[[round(x, 2), round(y, 2)] for x, y in ring.coords] for ring in [poly.exterior, *poly.interiors]]
                if i:
                    compressed.write(b',')
                compressed.write(json.dumps([rings, round(lo, 3), round(hi, 3), color, material], separators=(',', ':')).encode())
            compressed.write(b']}')
    print(slug, len(rows), counts, sources, flush=True)
    print('Towers', [(round(h), round(x), round(y), name) for _, _, h, _, _, x, y, name in
                     sorted(rows, key=lambda r: -r[2])[:6]], flush=True)
    step = 2 if len(rows) < 4200 else 3 if len(rows) < 9500 else 4
    groups = defaultdict(list)
    sites = site_centers(slug, city, scale)
    for row in rows:
        _, _, height, _, _, x, y, _ = row
        if replaced(sites, x, y, height):
            continue
        key = 'skyline' if height >= 52 else f'block-{int((x / RADIUS + 1) * step / 2)}-{int((y / RADIUS + 1) * step / 2)}'
        groups[key].append(row)
    if 'skyline' not in groups:
        # Low-rise districts still get a coarse first render.
        for key, items in list(groups.items()):
            groups['skyline'].extend(items[::8])
            groups[key] = [row for i, row in enumerate(items) if i % 8]

    def volume(w, s, e, n, top):
        return {'region': [math.radians(w), math.radians(s), math.radians(e), math.radians(n), -2., float(top) + 2]}

    children = []
    max_height = 0
    total_bytes = triangles = 0
    for key in sorted(groups):
        if not groups[key]:
            continue
        meshes = [Mesh(), Mesh(), Mesh()]
        if key == 'skyline':
            landmarks(meshes, slug, sites, city, scale)
        for poly, start, height, color, material, _, _, _ in groups[key]:
            building(meshes, poly, start, height, color, material, slug)
        path = output / (key + '.glb')
        faces, lo, hi = bundle(meshes, path)
        triangles += faces
        max_height = max(max_height, hi[2])
        total_bytes += path.stat().st_size
        if key != 'skyline':
            west, south = np.array([city['lng'], city['lat']]) + lo[:2] / scale
            east, north = np.array([city['lng'], city['lat']]) + hi[:2] / scale
            children.append({'boundingVolume': volume(west, south, east, north, hi[2]),
                             'geometricError': 0, 'content': {'uri': path.name}})
        del meshes
    document = {
        'asset': {'version': '1.1'},
        'geometricError': 350,
        'root': {'transform': frame, 'boundingVolume': volume(*bounds, max_height),
                 'geometricError': 125, 'refine': 'ADD',
                 'content': {'uri': 'skyline.glb'}, 'children': children},
    }
    (output / 'tileset.json').write_text(json.dumps(document, indent=2) + '\n', encoding='utf8')
    print('Triangles', triangles, 'GLB bytes', total_bytes, flush=True)
    return {'bounds': bounds, 'buildings': sum(counts.values()), 'triangles': triangles, 'bytes': total_bytes,
            'height': counts.get('height', 0), 'floors': counts.get('floors', 0), 'estimated': counts.get('estimated', 0),
            'geometrySources': sources, 'inputSha256': digest, 'maxHeight': round(max_height, 1)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Local directory for archival source ranges')
    parser.add_argument('--fetch', action='store_true')
    parser.add_argument('--city', action='append', choices=cities())
    args = parser.parse_args()
    if args.fetch:
        args.cache.mkdir(exist_ok=True, parents=True)
        fetch(args.cache)
    totals = {}
    path = DEST / 'stats.json'
    if args.city and path.exists():
        totals = json.loads(path.read_text(encoding='utf8'))
    for slug, city in cities().items():
        if args.city and slug not in args.city:
            continue
        totals[slug] = generate(slug, city, args.cache)
        path.write_text(json.dumps(totals, indent=2, ensure_ascii=False) + '\n', encoding='utf8')


if __name__ == '__main__':
    main()
