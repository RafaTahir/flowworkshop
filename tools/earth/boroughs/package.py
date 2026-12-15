"""Pack indexed municipal geometry and orthophoto roofs for the on-demand decoder."""

import argparse
import base64
import json
from datetime import UTC, datetime
from functools import lru_cache
from io import BytesIO
from math import floor, pi
from pathlib import Path
from runpy import run_path
from struct import pack

from mesh import OUTPUT, ROOT, R
from PIL import Image

IMAGES = ROOT / "public/earth/nyc/citywide"
TERMS = """Flow Earth | Buildings in the five boroughs

© City of New York, Office of Technology and Innovation (NYC OTI).
Building footprints, BIN borough codes and measured roof heights.
Snapshot {date}. Source layer with the same records as NYC Open Data BUILDING.
https://www.arcgis.com/home/item.html?id=870bf69e8a8044aea4488e564c0b4010
https://data.cityofnewyork.us/City-Government/BUILDING/5zhs-2jue/about_data
https://github.com/CityOfNewYork/nyc-geo-metadata/blob/main/Metadata/Metadata_BuildingFootprints.md
https://www.nyc.gov/content/dam/nycgov/opendata/downloads/open-data-coordinators/NYC_OpenData_TechnicalStandardsManual.pdf#page=6

Flow retained {total:,} building and garage records with positive roof height,
including {pilot:,} records rendered separately in the Lower Manhattan pilot.
Flow quantized and triangulated footprint rings, converted measured heights
from feet to metres and modeled vertical walls. Windows, wall materials and
lighting are illustrative. Ground elevation uses the WGS84 ellipsoid. Buildings
may differ from present conditions or the date of the aerial photograph.

Roofs use cropped, resampled NYC Orthos 2024, © City of New York, NYC OTI.
Creative Commons Attribution 4.0 International (CC BY 4.0).
https://creativecommons.org/licenses/by/4.0/
https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f
Visual gaps in the survey use neutral roof material. No endorsement is implied.
"""


@lru_cache(maxsize=32)
def tile(layer, x, y):
    name, z = layer
    path = IMAGES / name / str(z) / str(x) / f"{y}.webp"
    if not path.is_file():
        return None
    with Image.open(path) as src:
        return src.convert("RGBA")


def photo(cell, layer, width):
    # Pixel-perfect projection from the same ArcGIS World Mercator plane as
    # the source: qx/qy increase east/north, XYZ raster columns/rows east/south.
    scale = 512 * 2 ** layer[1] / (2 * pi * R)
    x = (pi * R + cell["east"]) * scale
    y = (pi * R - cell["north"]) * scale
    pad = cell["half"] * 0.16 * scale
    x0, y0 = floor((x - pad) / 512), floor((y - pad) / 512)
    x1, y1 = floor((x + pad) / 512), floor((y + pad) / 512)
    grid = Image.new("RGBA", ((x1 - x0 + 1) * 512, (y1 - y0 + 1) * 512))
    for i in range(x0, x1 + 1):
        for j in range(y0, y1 + 1):
            patch = tile(layer, i, j)
            if patch:
                grid.paste(patch, ((i - x0) * 512, (j - y0) * 512))
    left, top = x - pad - x0 * 512, y - pad - y0 * 512
    return grid.resize(
        (width, width), Image.Resampling.BILINEAR, box=(left, top, left + 2 * pad, top + 2 * pad)
    )


def encode(cell, layers):
    detailed = [
        (layer["id"], 16)
        for layer in layers
        if layer["max"] == 16
        and layer["bounds"][0] - 0.007 < cell["lng"] < layer["bounds"][2] + 0.007
        and layer["bounds"][1] - 0.005 < cell["lat"] < layer["bounds"][3] + 0.005
    ]
    width = 1024 if detailed else 320
    image = Image.new("RGB", (width, width), (147, 143, 138))
    for layer in [("boroughs", 14), *detailed]:
        rgba = photo(cell, layer, width)
        image.paste(rgba, (0, 0), rgba)
    out = BytesIO()
    image.save(out, "JPEG", quality=65, optimize=True)
    return out.getvalue()


def build(cache):
    layers = json.loads((IMAGES / "layers.json").read_bytes())
    mesh = cache / "mesh"
    info = json.loads((mesh / "mesh.json").read_bytes())
    windows = run_path(str(ROOT / "tools/earth/buildings/build.py"))["windows"]
    info["facades"] = [
        "data:image/png;base64," + base64.b64encode(windows(glass)).decode("ascii")
        for glass in [False, True]
    ]
    size = 0
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for idx, cell in enumerate(info["cells"]):
        path = cell["id"] + ".bin"
        geom = (mesh / path).read_bytes()
        roof = encode(cell, layers)
        del cell["east"], cell["north"]
        data = pack("<I", len(geom)) + geom + roof
        (OUTPUT / path).write_bytes(data)
        size += len(data)
        if idx % 100 == 0:
            print(idx, "cells")
    print("Bytes", size)
    date = datetime.fromtimestamp(info["snapshot"] / 1000, UTC).date()
    credits = TERMS.format(date=date, total=info["records"], pilot=info["skipped"]["pilot"])
    (OUTPUT / "credits.txt").write_text(credits, encoding="utf8", newline="\n")
    (OUTPUT / "index.json").write_text(json.dumps(info, separators=(",", ":")) + "\n", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    build(parser.parse_args().cache)
