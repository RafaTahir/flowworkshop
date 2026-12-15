"""Render a muted transportation overlay over 10 m Sentinel city imagery."""
from __future__ import annotations
import argparse
import gzip
import json
import math
from pathlib import Path
import sys

import mapbox_vector_tile
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "world-buildings"))
import build as archive

archive.ZOOM = 13
archive.RADIUS = 1950
archive.ARCHIVE = archive.ARCHIVE.replace("buildings.pmtiles", "transportation.pmtiles")
OUTPUT = Path("public/earth/streets")
SIZE = 2048


def project(x, y):
    n = 2 ** archive.ZOOM
    return (360 * x / n - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2*y/n)))))


def render(slug, point, cache):
    lat, lng = point["lat"], point["lng"]
    dy = archive.RADIUS / 111320
    dx = dy / math.cos(math.radians(lat))
    segments = []
    seen = set()
    for i, j in archive.tiles(point):
        payload = (cache / f"{i}-{j}.pbf.gz").read_bytes()
        if not payload:
            continue
        data = mapbox_vector_tile.decode(gzip.decompress(payload), default_options={"y_coord_down": True})
        layer = data["segment"]
        extent = layer["extent"]
        for feature in layer["features"]:
            props = feature["properties"]
            if props.get("class") in {"subway", "light_rail", "tram", "rail", "ferry"}:
                continue
            geometry = feature["geometry"]
            lines = geometry["coordinates"] if geometry["type"] == "MultiLineString" else [geometry["coordinates"]]
            for line in lines:
                coords = []
                for x, y in line:
                    east, north = project(i+x/extent, j+y/extent)
                    coords.append((round((1+(east-lng)/dx)*SIZE/2), round((1-(north-lat)/dy)*SIZE/2)))
                xs, ys = zip(*coords)
                if max(xs) < 0 or max(ys) < 0 or min(xs) > SIZE or min(ys) > SIZE or tuple(coords) in seen:
                    continue
                seen.add(tuple(coords))
                segments.append(coords)
    if not segments:
        raise RuntimeError("No transport segments for " + slug)
    image = Image.new("L", (SIZE, SIZE))
    draw = ImageDraw.Draw(image)
    for width, color in ((5, 1), (3, 2)):
        for line in segments:
            draw.line(line, fill=color, width=width, joint="curve")
    edge = np.minimum(np.arange(SIZE), np.arange(SIZE)[::-1])
    fade = np.minimum(8, np.minimum(edge[None, :], edge[:, None]) // 22).astype('uint8')
    palette = np.array([[0,0,0,0], [40,44,45,9], [169,165,155,16]], dtype='uint8')
    pixels = palette[np.asarray(image)]
    pixels[:,:,3] *= fade
    Image.fromarray(pixels).save(OUTPUT / (slug + ".webp"), "WEBP", lossless=True, quality=70, method=4)
    bounds = [lng - dx, lat - dy, lng + dx, lat + dy]
    # Offer the underlying adapted paths in the same coordinate space as the raster.
    raw = dict(bounds=bounds, width=SIZE, height=SIZE, lines=segments, license="ODbL-1.0")
    (OUTPUT / (slug + ".json.gz")).write_bytes(gzip.compress(json.dumps(raw, separators=(",", ":")).encode(), mtime=0))
    print(slug, len(segments), "segments", flush=True)
    return dict(city=slug, tier="streets", url="/earth/streets/" + slug + ".webp", bounds=bounds)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch", action="store_true")
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    if args.fetch:
        archive.fetch(args.cache)
    entries = [render(slug, city, args.cache) for slug, city in archive.cities().items()]
    (OUTPUT / "layers.json").write_text(json.dumps(entries, indent=2) + "\n", encoding="utf8")
    credits = [
        "Flow Earth · Transportation",
        "© OpenStreetMap contributors · Overture Maps Foundation, " + archive.RELEASE,
        "https://www.openstreetmap.org/copyright",
        "https://docs.overturemaps.org/attribution/",
        archive.ARCHIVE,
        "",
        "Open Database License 1.0 · https://opendatacommons.org/licenses/odbl/1-0/",
        "Indicative transportation centerlines are derived from zoom 13, including",
        "paths and other crossings. Some routes may be elevated or underground.",
        "Line widths are illustrative. This layer is unsuitable for navigation.",
        "",
        "Adapted data under ODbL 1.0, pixel paths relative to the top left of each",
        "geographic bounding box, x east and y south. Download from this host.",
        *["/earth/streets/" + entry["city"] + ".json.gz" for entry in entries],
    ]
    (OUTPUT / "credits.txt").write_text("\n".join(credits) + "\n", encoding="utf8")


if __name__ == "__main__":
    main()
