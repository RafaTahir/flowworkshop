"""Draw the neighbourhood basemaps offline. No map or tile service is used by clients.

Python 3.11+, Pillow, pmtiles, mapbox-vector-tile. Run with a temporary cache
directory outside the checkout and optionally pass city IDs to refresh just those.
Only the rendered WebP maps and pin positions ship. ODbL source links and
attribution are visible beside each map. See docs/local-markets.md.
"""
import argparse
import gzip
import json
import math
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

import mapbox_vector_tile
from PIL import Image, ImageDraw
from pmtiles.reader import Reader

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src/features/cities/localMarkets"
DEST = ROOT / "public/market-maps"
RELEASE = "2026-11-18.0"
ARCHIVE = "https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/" + RELEASE
WIDTH, HEIGHT = 960, 720


def mercator(lat, lon):
    return (lon + 180) / 360, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2


def view(places):
    points = [mercator(lat, lon) for _, lat, lon, _ in places]
    x, y = zip(*points)
    lat = sum(p[1] for p in places) / len(points)
    metres = 40075016.686 * math.cos(math.radians(lat))
    width = max((max(x)-min(x)) / .73, (max(y)-min(y)) / .49, 1800 / metres)
    left = (min(x)+max(x)-width) / 2
    top = (min(y)+max(y)) / 2 - width * .36
    screen = [((x-left)/width*300, (y-top)/width*300) for x, y in points]
    # Keep minimum 44px hit areas separate even at a 288px viewport for the map.
    # Short leaders retain exact anchors when several destinations share a block.
    pins = []
    for ax, ay in screen:
        choices = [(ax, ay)] + [(x, y) for x in range(26, 275, 4) for y in range(26, 188, 4)]
        def cost(point):
            x, y = point
            if x < 26 or x > 274 or y < 26 or y > 187:
                return math.inf
            if any(max(abs(x-u), abs(y-v)) < 50 for _, _, u, v in pins):
                return math.inf
            d = math.hypot(x-ax, y-ay)
            return d + (36 if 0 < d < 27 else 0) + sum(
                20 for u, v in screen if (u, v) != (ax, ay) and math.hypot(x-u, y-v) < 22)
        best = min(choices, key=cost)
        assert math.isfinite(cost(best))
        pins.append(tuple(round(v, 3) for v in (ax, ay, *best)))
    # Width represented by a round scale length at the centre latitude.
    km = width * metres / 1000
    scale = max(s for s in [.2, .5, 1, 2, 5, 10, 20, 50, 100] if s < km * .25)
    return left, top, width, dict(pins=pins, km=scale, units=round(300*scale/km, 2))


def tiles(cache, name):
    @lru_cache(maxsize=24)
    def read(offset, length):
        file = cache / f"{name}{offset}-{length}"
        if file.is_file() and file.stat().st_size == length:
            return file.read_bytes()
        # Keep range reads small enough for low-bandwidth connections.
        buf = bytearray()
        while len(buf) < length:
            start = offset + len(buf)
            end = min(offset + length, start + 192 * 1024)
            req = urllib.request.Request(f"{ARCHIVE}/{name}.pmtiles",
                headers={"Range": f"bytes={start}-{end-1}"})
            for attempt in range(4):
                try:
                    with urllib.request.urlopen(req, timeout=25) as res:
                        data = res.read(end-start+1)
                        if (res.status != 206 or len(data) != end-start or
                                not res.headers.get("Content-Range", "").startswith(f"bytes {start}-{end-1}/")):
                            raise IOError("Incorrect tile range")
                    buf.extend(data)
                    break
                except OSError:
                    if attempt == 3:
                        raise
                    time.sleep(2**attempt)
        file.write_bytes(buf)
        return bytes(buf)
    return Reader(read)


def render(city, boundaries, layers):
    left, top, width, meta = boundaries
    z = min(12, max(8, round(-math.log2(width))))
    count = 2**z
    x0, y0, span = left*count, top*count, width*count
    def load(spec):
        layer, tx, ty = spec
        return spec, layers[layer].get(z, tx, ty)
    specs = [(name, tx, ty) for name in layers
             for tx in range(int(x0), math.ceil(x0+span))
             for ty in range(int(y0), math.ceil(y0+span*HEIGHT/WIDTH))]
    with ThreadPoolExecutor(4) as pool:
        chunks = list(pool.map(load, specs))
    factor = 2
    w, h = WIDTH*factor, HEIGHT*factor
    canvas = Image.new("RGB", (w, h), "#254e4c")
    brush = ImageDraw.Draw(canvas)
    paths = []
    seen = set()
    for (layer, tx, ty), raw in chunks:
        if not raw:
            continue
        seen.add(layer)
        tileset = mapbox_vector_tile.decode(gzip.decompress(raw) if raw[:2] == b"\x1f\x8b" else raw,
                                           default_options={"y_coord_down": True})
        for key in ("land_cover", "water", "segment"):
            if key not in tileset:
                continue
            ext = tileset[key]["extent"]
            def coordinates(line):
                return [(round((tx + x / ext - x0)*w/span), round((ty + y / ext - y0)*w/span))
                        for x, y in line]
            for feature in tileset[key]["features"]:
                props, geo = feature["properties"], feature["geometry"]
                kind = props.get("class")
                if key == "water" and kind in ("swimming_pool", "wastewater"):
                    continue
                if key == "land_cover" and props.get("subtype") not in ("forest", "grass", "shrub"):
                    continue
                shape = geo["type"].replace("Multi", "")
                geoms = geo["coordinates"] if geo["type"].startswith("Multi") else [geo["coordinates"]]
                for item in geoms:
                    if shape == "Polygon":
                        color = "#0b2631" if key == "water" else "#32634e"
                        for i, ring in enumerate(item):
                            if len(ring) >= 3:
                                brush.polygon(coordinates(ring), fill=color if i == 0 else "#254e4c")
                    elif shape == "LineString" and len(item) >= 2:
                        if key == "water":
                            brush.line(coordinates(item), fill="#0b2631", width=4)
                        elif props.get("subtype") != "rail":
                            grade = 2 if kind in ("motorway", "trunk", "primary") else 1 if kind in ("secondary", "tertiary") else 0
                            paths.append((grade, coordinates(item)))
    if seen != set(layers) or not paths:
        raise ValueError(f"{city} has incomplete map layers")
    for grade, line in sorted(paths, key=lambda v: v[0]):
        brush.line(line, fill=("#56817a", "#7f9c85", "#b4ad81")[grade], width=(2, 3, 5)[grade], joint="curve")
    output = DEST / f"{city}.webp"
    canvas.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS).save(output, quality=84, method=5)
    print(city, z, output.stat().st_size, flush=True)
    return meta


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    parser.add_argument("cities", nargs="*")
    args = parser.parse_args()
    cache = args.cache / RELEASE
    cache.mkdir(parents=True, exist_ok=True)
    DEST.mkdir(exist_ok=True, parents=True)
    layers = {name: tiles(cache, name) for name in ("base", "transportation")}
    path = SOURCE / "positions.json"
    meta = json.loads(path.read_text()) if args.cities and path.exists() else {}
    data = {}
    for filename in ("us", "west", "east", "asia"):
        file = SOURCE / (filename+".json")
        if args.cities and not file.exists():
            continue
        data.update(json.loads(file.read_text(encoding="utf8")))
    for city in args.cities or sorted(data):
        meta[city] = render(city, view(data[city]["places"]), layers)
        path.write_text("{\n" + ",\n".join(f'  "{key}": ' + json.dumps(meta[key], separators=(",", ":"))
                        for key in sorted(meta)) + "\n}\n", encoding="utf8")


if __name__ == "__main__":
    main()
