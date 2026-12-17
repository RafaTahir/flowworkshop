"""Flow Earth raster build. Run locally with Python 3.12 and the accompanying requirements."""
from __future__ import annotations

import argparse
import json
import math
import shutil
import urllib.request
import warnings
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image, ImageChops, ImageFilter
from rasterio.warp import reproject
from rasterio.enums import Resampling
from rasterio.errors import NotGeoreferencedWarning
from rasterio.windows import Window

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / 'public/earth/regional'
WORLD = 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x10800.jpg'
NORTHEAST = 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x21600.B1.jpg'
LANCZOS = Image.Resampling.LANCZOS
warnings.filterwarnings('ignore', category=NotGeoreferencedWarning)


def download(root: Path, name: str, url: str):
    """Use local cached sources if present. Never leave a partial source on a failed request."""
    path = root / name
    if not path.is_file():
        path.parent.mkdir(parents=True, exist_ok=True)
        temp = path.with_suffix('.part')
        with urllib.request.urlopen(url, timeout=120) as src, temp.open('wb') as dst:
            shutil.copyfileobj(src, dst, 1024 * 512)
            if src.headers.get('content-length') and dst.tell() != int(src.headers['content-length']):
                raise RuntimeError('Incomplete download ' + url)
        temp.replace(path)
    return path


def project(level: int, x: int, y: int, geo: bool):
    span = (180 if geo else 360) / (1 << level)
    lat = 90 - y * span if geo else math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / (1 << level)))))
    return -180 + span * x, lat


def area(level: int, west: int, north: int, east: int, south: int, geo: bool):
    w, n = project(level, west, north, geo)
    e, s = project(level, east, south, geo)
    # Keep floating point reprojection inside the exact coverage to avoid adjacent requests.
    return [round(w + 1e-8, 9), round(s + 1e-8, 9), round(e - 1e-8, 9), round(n - 1e-8, 9)]


def descriptor(name, tile, low, high, bounds, geo):
    return dict(id=name, url='/earth/regional/' + name + '/{z}/{x}/{y}.webp', geographic=geo,
                tileSize=tile, min=low, max=high, bounds=bounds)


def image_path(name, level, x, y):
    return OUTPUT / name / str(level) / str(x) / (str(y) + '.webp')


def save_tile(img, name, level, x, y, quality):
    path = image_path(name, level, x, y)
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, 'WEBP', quality=quality, method=4)


def lower_levels(layer, box, quality):
    """Downsample 2x2 blocks in memory, with parent bounds determined by the child area."""
    tile, name = layer['tileSize'], layer['id']
    for z in range(layer['max'] - 1, layer['min'] - 1, -1):
        box = [value // 2 for value in box]
        for x in range(box[0], box[2]):
            for y in range(box[1], box[3]):
                canvas = Image.new('RGBA', (tile * 2, tile * 2))
                for u in (0, 1):
                    for v in (0, 1):
                        with Image.open(image_path(name, z + 1, 2*x + u, 2*y + v)) as src:
                            canvas.paste(src, (tile*u, tile*v))
                # The two root hemispheres stay visible throughout the first
                # spin. Keep their native detail within the startup budget.
                if name == 'world' and z == 0:
                    save_tile(canvas, name, z, x, y, 55)
                else:
                    save_tile(canvas.resize((tile, tile), LANCZOS), name, z, x, y, quality)


def geographic(root, name, url, max_level, low, box, lon, north, degrees, quality):
    """Stream a NASA geographic JPEG in scanline order to keep memory bounded."""
    world = name == 'world'
    west, top, east, bottom = box
    bounds = [-180, -90, 180, 90] if world else area(max_level, *box, True)
    layer = descriptor(name, 512, low, max_level, bounds, True)
    with rasterio.open(download(root, 'nasa' if world else 'nasaNorthAmerica', url)) as src:
        span = 180 / (1 << max_level)
        ppd = src.width / degrees
        side = round(span * ppd)
        x0 = round((-180 + west * span - lon) * ppd)
        width = (east - west) * side
        for y in range(top, bottom):
            row = round((north - 90 + span*y)*ppd)
            pixels = src.read(window=Window(x0, row, width, side))
            strip = Image.fromarray(pixels.transpose(1, 2, 0)).resize((512*(east-west), 512), LANCZOS)
            for x in range(west, east):
                left = (x-west)*512
                tile = strip.crop((left, 0, left + 512, 512))
                if not world:
                    col = np.arange(512) + 512*(x-west)
                    line = np.arange(512) + 512*(y-top)
                    tile.putalpha(edge_blend(col, line, (east-west)*512, (bottom-top)*512, 136))
                save_tile(tile, name, max_level, x, y, quality)
    lower_levels(layer, box, quality)
    return layer


def edge_blend(col, line, width, height, distance):
    dx = np.minimum(col, width - col - 1)
    dy = np.minimum(line, height - line - 1)
    alpha = np.minimum(dx[None, :], dy[:, None]).astype('float32')
    return Image.fromarray((255 * np.clip(alpha / distance, 0, 1)).astype('uint8'))


def overview(root):
    return [
        geographic(root, 'world', WORLD, 4, 0, (0, 0, 32, 16), -180, 90, 360, 64),
        geographic(root, 'northeast', NORTHEAST, 6, 5, (36, 16, 40, 20), -90, 90, 90, 76),
    ]


SENTINEL = ('https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/18/T/'
            '{key}/2025/8/S2C_18T{key}_20250822_0_L2A/TCI.tif')


def xyz_position(level, lon, lat):
    x = (lon + 180) / 360
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2
    return x * (1 << level), y * (1 << level)


def imagery_box(level, bounds):
    west, south, east, north = bounds
    left, top = xyz_position(level, west, north)
    right, bottom = xyz_position(level, east, south)
    return math.floor(left), math.floor(top), math.ceil(right), math.ceil(bottom)


def sentinel(root, name, low, high, bounds, windows, overview, quality):
    """Mosaic only the requested UTM windows. Keep missing data and scene edges transparent."""
    tile_size = 512
    layer = descriptor(name, tile_size, low, high, bounds, False)
    x0, y0, x1, y1 = imagery_box(high, bounds)
    width, height = (x1 - x0) * tile_size, (y1 - y0) * tile_size
    half = 6378137 * math.pi
    step = 2 * half / (tile_size * (1 << high))
    transform = rasterio.Affine(step, 0, x0 * tile_size * step - half,
                                0, -step, half - y0 * tile_size * step)
    rgb = np.zeros((3, height, width), dtype='uint8')
    for key, window in windows:
        path = download(root, key + '.tif', SENTINEL.format(key=key))
        with rasterio.open(path, overview_level=overview) as src:
            reproject(src.read(window=window), rgb, src_transform=src.window_transform(window),
                      src_crs=src.crs, dst_transform=transform, dst_crs='EPSG:3857',
                      src_nodata=0, dst_nodata=0, init_dest_nodata=False,
                      resampling=Resampling.bilinear, warp_mem_limit=32)

    west, south, east, north = bounds
    left, top = xyz_position(high, west, north)
    right, bottom = xyz_position(high, east, south)
    dx = np.arange(width) - (left - x0) * tile_size
    dy = np.arange(height) - (top - y0) * tile_size
    edge = edge_blend(dx, dy, (right-left)*tile_size, (bottom-top)*tile_size, 128)
    valid = Image.fromarray(np.max(rgb, axis=0) > 0).convert('L')
    mask = ImageChops.darker(valid, valid.filter(ImageFilter.GaussianBlur(32)))
    mask = mask.point(lambda value: max(0, value * 2 - 255))
    image = Image.fromarray(rgb.transpose(1, 2, 0))
    image.putalpha(ImageChops.darker(edge, mask))
    for z in range(high, low-1, -1):
        box = imagery_box(z, bounds)
        scale = 1 << (high - z)
        for x in range(box[0], box[2]):
            for y in range(box[1], box[3]):
                px = (x * scale - x0) * tile_size
                py = (y * scale - y0) * tile_size
                side = tile_size * scale
                tile = image.crop((px, py, px + side, py + side))
                if scale > 1:
                    tile = tile.resize((tile_size, tile_size), LANCZOS)
                save_tile(tile, name, z, x, y, quality)
    return layer


def metropolitan(root):
    return sentinel(root, 'metro', 8, 10, [-74.97, 40.31, -73.73, 41.49],
                    [('WK', Window(0, 0, 1373, 512)), ('WL', Window(0, 0, 1373, 1373))], 2, 80)


def urban(root):
    return sentinel(root, 'manhattan', 11, 13, [-74.146, 40.633, -73.919, 40.803],
                    [('WL', Window(7168, 8192, 2048, 2048))], 'NONE', 85)


def validate(layers):
    """Check all tiles from the same bounds and schemes the client will request."""
    for layer in layers:
        name = layer['id']
        total = count = 0
        for z in range(layer['min'], layer['max'] + 1):
            if layer['geographic']:
                scale = (1 << z) / 180
                w, s, e, n = layer['bounds']
                x0, x1 = math.floor((180+w)*scale), math.ceil((180+e)*scale)
                y0, y1 = math.floor((90-n)*scale), math.ceil((90-s)*scale)
            else:
                x0, y0, x1, y1 = imagery_box(z, layer['bounds'])
            if z == layer['min'] and (x1 - x0) * (y1 - y0) > 4:
                raise ValueError(f'{name} requests more than four initial tiles')
            for x in range(x0, x1):
                for y in range(y0, y1):
                    path = image_path(name, z, x, y)
                    with Image.open(path) as tile:
                        tile.load()
                        if tile.format != 'WEBP' or tile.size != (layer['tileSize'],) * 2:
                            raise ValueError(f'Invalid tile {path}')
                    total += path.stat().st_size
                    count += 1
        if count != len(list((OUTPUT / name).rglob('*.webp'))):
            raise ValueError(f'Unexpected extra files in {name}')
        print(f'{name}: {count} tiles, {total:,} bytes')


def manifest(layers):
    validate(layers)
    (OUTPUT / 'layers.json').write_text(json.dumps(layers, indent=2) + '\n', encoding='utf8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', nargs='?', type=Path, help='Original source cache outside the checkout')
    parser.add_argument('--check', action='store_true', help='Check published data locally without downloads')
    args = parser.parse_args()
    if args.check:
        validate(json.loads((OUTPUT / 'layers.json').read_text(encoding='utf8')))
    elif args.cache is not None:
        with rasterio.Env(GDAL_CACHEMAX=64_000_000):
            manifest(overview(args.cache) + [metropolitan(args.cache), urban(args.cache)])
    else:
        parser.error('Specify a cache path or --check')
