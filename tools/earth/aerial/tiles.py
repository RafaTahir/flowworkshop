"""Prepare and verify the two bounded NYC 2024 orthophoto layers used in Flow Earth.

Requires Python 3.11+ and Pillow with WebP support. Default mode is offline verification.
The only remote reads during --fetch are from the city's published, CC BY licensed
map service. Cache hits never require network access. The viewer uses static files only.
"""

from __future__ import annotations

import argparse
import json
import math
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from PIL import Image

ROOT = Path(__file__).resolve().parents[3] / "public/earth/nyc/aerial"
SERVICE = (
    "https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_2024/MapServer"
)
BASE = "/earth/nyc/aerial/{z}/{x}/{y}."
# Rectangles in longitude/latitude degrees. Keep the outer layer below the detailed
# imagery so that the NYC cutline can reveal the underlying regional geography.
CONTEXT = {
    "id": "nyc-context",
    "url": BASE + "webp",
    "geographic": False,
    "tileSize": 256,
    "min": 11,
    "max": 15,
    "bounds": [-74.047, 40.664, -73.935, 40.781],
}
DETAIL = {
    "id": "nyc-core",
    "url": BASE + "jpg",
    "geographic": False,
    "tileSize": 256,
    "min": 13,
    "max": 18,
    "bounds": [-74.022, 40.697, -73.985, 40.7215],
}
LAYERS = [CONTEXT, DETAIL]


def xy(lng: float, lat: float, level: int) -> tuple[int, int]:
    n = 2**level
    x = math.floor((lng + 180) * n / 360)
    y = math.floor((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * n / 2)
    return x, y


def positions(layer: dict, z: int):
    west, south, east, north = layer["bounds"]
    left, top = xy(west, north, z)
    right, bottom = xy(east, south, z)
    for x in range(left, right + 1):
        for y in range(top, bottom + 1):
            yield z, x, y


def path(layer: dict, tile: tuple[int, int, int]) -> Path:
    z, x, y = tile
    return ROOT / str(z) / str(x) / (str(y) + "." + layer["url"].rsplit(".", 1)[1])


lock = threading.Lock()
next_request = 0.0


def request(url: str) -> bytes:
    global next_request
    for attempt in range(4):
        with lock:
            time.sleep(max(0, next_request - time.monotonic()))
            next_request = time.monotonic() + 0.22
        try:
            with urlopen(
                Request(url, headers={"User-Agent": "FlowEarth/1.0 (NYC pilot)"}), timeout=18
            ) as result:
                return result.read()
        except (TimeoutError, URLError) as error:
            if isinstance(error, HTTPError) and error.code not in (408, 429, 500, 502, 503, 504):
                raise
            if attempt == 3:
                raise
            retry = error.headers.get("Retry-After", "") if isinstance(error, HTTPError) else ""
            delay = int(retry) if retry.isdigit() else 5
            with lock:
                next_request = max(next_request, time.monotonic() + max(delay, 2**attempt))
    raise RuntimeError("Unreachable")


def fetch(tile: tuple[int, int, int], layers: list[dict]):
    missing = [path(layer, tile) for layer in layers if not path(layer, tile).exists()]
    if not missing:
        return
    z, x, y = tile
    raw = request(f"{SERVICE}/tile/{z}/{y}/{x}")
    with Image.open(BytesIO(raw)) as source:
        if source.size != (256, 256) or source.format not in ("JPEG", "PNG"):
            raise ValueError(f"Unexpected raster type for {tile}")
        source.load()
        for dest in missing:
            dest.parent.mkdir(parents=True, exist_ok=True)
            encoded = BytesIO()
            if dest.suffix == ".webp":
                # The source mixes RGB and RGBA tiles. Preserve NoData alpha coverage.
                source.save(encoded, "WEBP", quality=88, method=4)
            elif source.format == "JPEG":
                encoded.write(raw)
            else:
                source.convert("RGB").save(encoded, "JPEG", quality=93, subsampling=0)
            # Avoid treating a partial file as a hit if a build is interrupted.
            pending = dest.with_suffix(dest.suffix + ".part")
            pending.write_bytes(encoded.getvalue())
            pending.replace(dest)


def verify():
    total = 0
    count = 0
    for layer in LAYERS:
        if len(list(positions(layer, layer["min"]))) > 4:
            raise ValueError(f"{layer['id']} needs too many root tiles")
        for level in range(layer["min"], layer["max"] + 1):
            files = [path(layer, tile) for tile in positions(layer, level)]
            for file in files:
                with Image.open(file) as image:
                    image.load()
                    expected = "JPEG" if file.suffix == ".jpg" else "WEBP"
                    if image.size != (256, 256) or image.format != expected:
                        raise ValueError(f"Bad tile {file}")
                    if layer is DETAIL:
                        low, high = image.convert("L").getextrema()
                        if high < 10 or low > 245 or low == high:
                            raise ValueError(f"Empty core tile {file}")
            size = sum(f.stat().st_size for f in files)
            count += len(files)
            total += size
            print(layer["id"], level, len(files), size, "bytes")
    print("Verified", count, "map tiles,", total, "bytes")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true", help="Populate only missing city tiles")
    args = parser.parse_args()
    manifest = ROOT / "layers.json"
    if args.fetch:
        spec = json.loads(request(SERVICE + "?f=json"))
        if (
            spec.get("exportTilesAllowed") is not True
            or spec.get("serviceItemId") != "423f15185bd04f8dad8d99fba736772f"
            or spec["tileInfo"]["spatialReference"]["latestWkid"] != 3857
            or spec["tileInfo"]["rows"] != 256
            or spec["tileInfo"]["cols"] != 256
        ):
            raise ValueError("Review source permissions, item ID and projection before proceeding")
        jobs = {}
        for layer in [DETAIL, CONTEXT]:
            for level in range(layer["min"], layer["max"] + 1):
                for tile in positions(layer, level):
                    jobs.setdefault(tile, []).append(layer)
        if len(jobs) > min(spec["maxExportTilesCount"], 1500):
            raise ValueError("Outside the bounded NYC pilot")
        print("Unique tiles:", len(jobs))
        with ThreadPoolExecutor(3) as workers:
            for level in sorted({tile[0] for tile in jobs}):
                selected = [tile for tile in jobs if tile[0] == level]
                for i, _ in enumerate(workers.map(lambda t: fetch(t, jobs[t]), selected), start=1):
                    if i % 50 == 0 or i == len(selected):
                        print(f"z{level}: {i}/{len(selected)}")
        verify()
        manifest.write_text(json.dumps(LAYERS, indent=2) + "\n", encoding="utf8")
    else:
        if json.loads(manifest.read_text(encoding="utf8")) != LAYERS:
            raise ValueError("Manifest does not match the bounded source data")
        verify()


if __name__ == "__main__":
    main()
