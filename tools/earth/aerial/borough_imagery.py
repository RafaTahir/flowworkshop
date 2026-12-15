"""Make a local NYC orthophoto pyramid, from 256px sources to 512px WebP.

No network in check mode. Use --fetch CACHE to retain originals outside the app.
"""
from __future__ import annotations
from concurrent.futures import ThreadPoolExecutor
import argparse
import json
import math
from pathlib import Path
import threading
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from PIL import Image, ImageChops, ImageFilter
from shapely import box, prepare, union_all
from shapely.geometry import shape

from tiles import ROOT, SERVICE, positions, request

BOUNDARIES = "https://data.cityofnewyork.us/resource/gthc-hcne.geojson?$limit=5"
OUTPUT = ROOT.parent / "citywide"
ATLAS = json.loads((ROOT.parents[3] / "src/data/earthDestinations.json").read_text(encoding="utf8"))
DISTRICTS = ["midtown", "brooklyn", "bronx", "queens", "staten-island"]
LOCK = threading.Lock()
NEXT = 0


def layer(name, bounds, low, high):
    return dict(id=name, bounds=bounds, min=low, max=high, geographic=False, tileSize=512,
                url="/earth/nyc/citywide/" + name + "/{z}/{x}/{y}.webp")


def layers():
    yield layer("boroughs", [-74.265, 40.487, -73.695, 40.92], 8, 14)
    for name in DISTRICTS:
        x, y = ATLAS[name]["lng"], ATLAS[name]["lat"]
        yield layer(name, [round(x-.017, 6), round(y-.013, 6), round(x+.017, 6), round(y+.013, 6)], 12, 16)


def boundary(z, x, y):
    def lat(row):
        return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * row / 2**z))))
    return box(x / 2**z * 360 - 180, lat(y+1), (x+1) / 2**z * 360 - 180, lat(y))


def file(spec, z, x, y):
    return OUTPUT / spec["id"] / str(z) / str(x) / (str(y) + ".webp")


def acquire(cache):
    global NEXT
    cache.mkdir(exist_ok=True, parents=True)
    source = json.loads(request(SERVICE + "?f=json"))
    if source.get("serviceItemId") != "423f15185bd04f8dad8d99fba736772f" or not source["exportTilesAllowed"]:
        raise RuntimeError("Recheck the NYC source license and export settings")
    boundaries = cache / "borough.geojson"
    if not boundaries.exists():
        boundaries.write_bytes(request(BOUNDARIES))
    features = json.loads(boundaries.read_bytes())["features"]
    assert len(features) == 5
    land = union_all([shape(ft["geometry"]).simplify(.00003) for ft in features])
    prepare(land)
    jobs = {}
    for spec in layers():
        level = spec["max"] + 1
        for t in positions(spec, level):
            if land.intersects(boundary(*t)):
                jobs[t] = cache / ("%d-%d-%d.tile" % t)
    assert len(jobs) <= source["maxExportTilesCount"]
    print(len(jobs), "source tiles across all five boroughs", flush=True)

    def fetch(item):
        global NEXT
        (z, x, y), dest = item
        if dest.exists():
            return
        url = f"{SERVICE}/tile/{z}/{y}/{x}"
        for attempt in range(5):
            with LOCK:
                now = time.monotonic()
                delay = max(0, NEXT - now)
                NEXT = now + delay + .15
            time.sleep(delay)
            try:
                with urlopen(Request(url, headers={"User-Agent": "FlowEarth/1.0 (NYC)"}), timeout=18) as r:
                    data = r.read()
                if data[:2] not in (b"\xff\xd8", b"\x89P"):
                    raise ValueError(f"Unexpected content for {url}")
                dest.write_bytes(data)
                return
            except HTTPError as err:
                if err.code == 404:
                    dest.write_bytes(b"")
                    return
                if err.code not in (429, 408, 500, 502, 503, 504):
                    raise
                with LOCK:
                    NEXT = max(NEXT, time.monotonic() + int(err.headers.get("Retry-After", "8")))
            except (TimeoutError, OSError):
                pass
            time.sleep(2**attempt)
        print("Retry needed", url, flush=True)

    with ThreadPoolExecutor(5) as workers:
        for i, _ in enumerate(workers.map(fetch, jobs.items()), 1):
            if i % 100 == 0:
                print(i, "complete", flush=True)
    missing = [p for p in jobs.values() if not p.exists()]
    if missing:
        raise RuntimeError(f"{len(missing)} downloads pending, rerun with the same cache")
    print("Survey cutline gaps", sum(p.stat().st_size == 0 for p in jobs.values()))
    for spec in layers():
        build(spec, jobs)
    (OUTPUT / "layers.json").write_text(json.dumps(list(layers()), indent=2) + "\n", encoding="utf8")


def cutline(spec, jobs):
    """Soften the boundary of the aerial survey over the satellite layer.

    Work on a low-resolution copy of the source alpha. A single mask across
    all four children keeps the fade continuous at Web Mercator tile seams.
    """
    z = spec["max"]
    keys = list(positions(spec, z))
    _, x0, y0 = keys[0]
    _, x1, y1 = keys[-1]
    step, pad = 64, 18
    width, height = (1+x1-x0)*step, (1+y1-y0)*step
    alpha = Image.new("L", (width+2*pad, height+2*pad))
    for _, x, y in keys:
        for i, j in ((0,0), (0,1), (1,0), (1,1)):
            path = jobs.get((z+1, x*2+i, y*2+j))
            if not path or not path.exists() or not path.stat().st_size:
                continue
            with Image.open(path) as src:
                data = src.convert("RGBA").getchannel("A").resize((step//2, step//2))
                alpha.paste(data, (pad+(x-x0)*step + i*step//2, pad+(y-y0)*step + j*step//2))
    w, s, e, n = spec["bounds"]
    def local(lon, lat):
        u = (lon + 180) / 360 * 2**z
        v = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 2**(z-1)
        return round(pad + (u-x0)*step), round(pad + (v-y0)*step)
    l, t = local(w, n)
    r, b = local(e, s)
    clipped = Image.new("L", alpha.size)
    clipped.paste(alpha.crop((l,t,r,b)), (l,t))
    smooth = clipped.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(3))

    def mask(x, y):
        x, y = pad+(x-x0)*step, pad+(y-y0)*step
        part = smooth.crop((x-1,y-1,x+step+1,y+step+1))
        if part.getextrema()[0] == 255:
            return None
        return part.resize((512,512), Image.Resampling.BILINEAR, box=(1,1,step+1,step+1))
    return mask


def build(spec, jobs):
    shoreline = cutline(spec, jobs)
    for z in reversed(range(spec["min"], spec["max"] + 1)):
        for _, x, y in positions(spec, z):
            tile = Image.new("RGBA", (512, 512))
            for dx, dy in ((0, 0), (0, 1), (1, 0), (1, 1)):
                key = z + 1, 2*x + dx, 2*y + dy
                path = jobs.get(key) if z == spec["max"] else file(spec, *key)
                if path and path.exists() and path.stat().st_size:
                    with Image.open(path) as src:
                        patch = src.convert("RGBA")
                        if z != spec["max"]:
                            patch = patch.resize((256, 256), Image.Resampling.LANCZOS)
                        assert patch.size == (256, 256)
                        tile.paste(patch, (dx * 256, dy * 256))
            if z == spec["max"]:
                opacity = shoreline(x, y)
                if opacity is not None:
                    tile.putalpha(ImageChops.darker(tile.getchannel("A"), opacity))
            dest = file(spec, z, x, y)
            dest.parent.mkdir(parents=True, exist_ok=True)
            tile.save(dest, "WEBP", method=3, quality=77 if z >= 15 else 69)
    print("Built", spec["id"], flush=True)


def verify():
    assert json.loads((OUTPUT / "layers.json").read_bytes()) == list(layers())
    for spec in layers():
        assert len(list(positions(spec, spec["min"]))) <= 4
        count = size = 0
        for z in range(spec["min"], spec["max"] + 1):
            for key in positions(spec, z):
                path = file(spec, *key)
                size += path.stat().st_size
                with Image.open(path) as src:
                    src.load()
                    assert src.format == "WEBP" and src.size == (512, 512)
                    count += bool(src.getbbox())
        assert count > 10
        print(spec["id"], count, "nonempty tiles", size, "bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--fetch", type=Path)
    args = parser.parse_args()
    if args.fetch:
        acquire(args.fetch)
    verify()
