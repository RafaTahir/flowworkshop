"""Rebuild the Flow Earth downtown and metropolitan satellite layers.

SOURCES records the chosen Copernicus Sentinel-2 L2A items in the Microsoft
Planetary Computer public STAC catalog, primary scene first. Only this local
asset build uses the network. The browser reads WGS84 WebPs on Flow's origin.
"""
from __future__ import annotations

import argparse
import io
import json
import math
import re
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image, ImageChops, ImageFilter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / 'public/earth/world-imagery'
SOURCES = json.loads((HERE / 'sources.json').read_text(encoding='utf8'))
CITIES = json.loads((ROOT / 'src/data/earthDestinations.json').read_text(encoding='utf8'))
SHAPE = 960
BASE = 'https://planetarycomputer.microsoft.com/api/data/v1/item/bbox'
CATALOG = 'https://planetarycomputer.microsoft.com/api/stac/v1/collections/sentinel-2-l2a/items'


def retrieve(cache, item, entry):
    if not re.fullmatch(r'S2[ABC]_MSIL2A_\d{8}T\d{6}_R\d{3}_T\d{2}[A-Z]{3}_\d{8}T\d{6}', item):
        raise ValueError(item)
    suffix = 'png' if entry['tier'] == 'core' else 'webp'
    box = ','.join(map(str, entry['bounds']))
    # Bright sand clips in the provider's default Dubai visual composite.
    # Use the same true-color bands but preserve more of their dynamic range.
    bright = entry['city'] == 'dubai'
    assets = 'B04&assets=B03&assets=B02&rescale=1000,4800' if bright else 'visual'
    path = cache / (item + '-' + box + ('-rgb' if bright else '') + f'-{SHAPE}.' + suffix)
    if not path.exists():
        url = (f'{BASE}/{box}/{SHAPE}x{SHAPE}.{suffix}?collection=sentinel-2-l2a&item={item}'
               f'&assets={assets}&dst_crs=EPSG:4326&resampling=bilinear&reproject=bilinear&return_mask=true')
        for attempt in range(4):
            try:
                with urlopen(Request(url), timeout=35) as response:
                    data = response.read()
                with Image.open(io.BytesIO(data)) as im:
                    im.load()
                    if im.size != (SHAPE, SHAPE):
                        raise ValueError('Wrong dimensions for ' + item)
                path.write_bytes(data)
                break
            except (OSError, ValueError) as exc:
                if attempt == 3 or isinstance(exc, HTTPError) and exc.code in (400, 404):
                    raise
                time.sleep(2 ** attempt)
    with Image.open(path) as source:
        return source.convert('RGBA')


def bounds_for(city, meters):
    center = CITIES[city]
    lat, lon = center['lat'], center['lng']
    dy = SHAPE * meters * .5 / 111132
    dx = dy / math.cos(math.radians(lat))
    return [round(v, 8) for v in (lon - dx, lat - dy, lon + dx, lat + dy)]


def descriptor(city, tier):
    meters = 10 if tier == 'core' else 80
    first = SOURCES[city][0]
    date = first.split('_')[2][:8]
    return dict(id=f'{city}-{tier}', city=city, tier=tier,
                url=f'/earth/world-imagery/{city}/{tier}.webp',
                bounds=bounds_for(city, meters), pixelSize=meters,
                date=f'{date[:4]}-{date[4:6]}-{date[6:]}')


def tile_path(entry):
    return OUT / entry['city'] / (entry['tier'] + '.webp')


def create(cache, entry):
    city = entry['city']
    downtown = entry['tier'] == 'core'
    sources = SOURCES[city][:1] if downtown else SOURCES[city]
    result = Image.new('RGBA', (SHAPE, SHAPE))
    for item in reversed(sources):
        piece = retrieve(cache, item, entry)
        result.alpha_composite(piece)
    valid = result.getchannel('A')
    # Soften both the outside boundary and any partial swath edges.
    mask = valid.filter(ImageFilter.GaussianBlur(18)).point(lambda a: max(0, a * 2 - 255))
    line = np.arange(SHAPE)
    edge = np.minimum(line, line[::-1])
    blend = np.minimum(edge[None, :], edge[:, None])
    alpha = Image.fromarray(np.clip(blend * 3, 0, 255).astype('uint8'))
    result.putalpha(ImageChops.darker(alpha, ImageChops.darker(valid, mask)))
    path = tile_path(entry)
    path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = path.with_suffix('.part')
    result.save(temp_path, 'WEBP', quality=88 if downtown else 82, method=4)
    temp_path.replace(path)
    return round(np.mean(np.array(valid) > 0) * 100, 1)


def generate(cache, city):
    for tier in ['core', 'metro']:
        try:
            entry = descriptor(city, tier)
            valid = create(cache, entry)
            print(city, tier, valid, '% covered', flush=True)
        except Exception as exc:
            print(city, tier, exc, flush=True)
            raise


def credits():
    lines = [
        'Flow Earth | Satellite imagery for 23 destinations',
        'Contains modified Copernicus Sentinel data 2025',
        'https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice',
        '',
        'ESA Sentinel-2 Level-2A, distributed via Microsoft Planetary Computer.',
        'https://planetarycomputer.microsoft.com/dataset/sentinel-2-l2a',
        'Flow selected historical scenes, cropped and reprojected them to WGS84,',
        'combined adjacent swaths, feathered the edges and encoded them as WebPs.',
        'Dubai uses a wider true-color display range to preserve bright sand detail.',
        'Clouds, haze and shadows can remain. Subject to the source limitations.',
        '',
        'The first source listed per city supplies the 10 m downtown layer.',
        'The approximately 80 m regional layer combines all listed items.',
        'Dates in the app manifest identify the primary downtown acquisition.',
        'Ho Chi Minh City uses June and November swaths for its wider view.',
        'Timestamps in the catalog item identifiers are UTC.',
    ]
    for city, items in SOURCES.items():
        lines += ['', city] + [CATALOG + '/' + item for item in items]
    return '\n'.join(lines) + '\n'


def metadata():
    entries = [descriptor(city, tier) for tier in ('metro', 'core') for city in SOURCES]
    (OUT / 'layers.json').write_text(json.dumps(entries, indent=2) + '\n', encoding='utf8')
    (OUT / 'credits.txt').write_text(credits(), encoding='utf8')


def validate():
    entries = json.loads((OUT / 'layers.json').read_text(encoding='utf8'))
    expected = [descriptor(city, tier) for tier in ('metro', 'core') for city in SOURCES]
    if entries != expected or len(SOURCES) != 23:
        raise ValueError('Check the scene list and city center coordinates')
    if (OUT / 'credits.txt').read_text(encoding='utf8') != credits():
        raise ValueError('Attribution and source list differ')
    if set(OUT.rglob('*.webp')) != {tile_path(e) for e in entries}:
        raise ValueError('Missing or extra images')
    size = 0
    for entry in entries:
        path = tile_path(entry)
        with Image.open(path) as img:
            img.load()
            if img.size != (SHAPE, SHAPE) or img.mode != 'RGBA' or img.format != 'WEBP':
                raise ValueError('Invalid format ' + str(path))
            px = np.asarray(img)
            # Retain isolated source no-data pixels so the lower tier can
            # show through. Reject any missing center or substantial hole.
            interior = px[100:-100, 100:-100, 3]
            floor = 254.9 if entry['tier'] == 'core' else 253
            if (interior.mean() < floor or px[SHAPE // 2, SHAPE // 2, 3] < 230
                    or px[0, :, 3].max() > 0):
                raise ValueError('Unexpected transparency ' + str(path))
            if px[150:-150, 150:-150, :3].std() < 8:
                raise ValueError('Low contrast or blank ' + str(path))
        size += path.stat().st_size
    print(f'{len(entries)} verified WebPs | {size:,} bytes | {len(SOURCES)} destinations')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('cache', nargs='?', type=Path, help='Original crops, outside the checkout')
    ap.add_argument('--check', action='store_true', help='Validate local assets without downloads')
    ap.add_argument('--cities', nargs='+', choices=SOURCES)
    ap.add_argument('--jobs', type=int, default=2, choices=(1, 2, 3))
    args = ap.parse_args()
    if not args.check:
        if args.cache is None:
            ap.error('Specify a local cache or --check')
        args.cache.mkdir(parents=True, exist_ok=True)
        with ThreadPoolExecutor(max_workers=args.jobs) as pool:
            list(pool.map(lambda city: generate(args.cache, city), args.cities or SOURCES))
        metadata()
    validate()
