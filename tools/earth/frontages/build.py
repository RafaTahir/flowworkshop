"""Compile licensed architectural samples and metre-scale footprint masks for Flow."""
import argparse
import gzip
from html import escape
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from shapely import Polygon, contains_xy, union_all

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
EARTH = ROOT / "public/earth"
OUT = EARTH / "frontages"
# Each individual tile retains its own licence. Order matches the shader.
SAMPLES = ["san-francisco", "toronto", "sydney", "auckland",
           "brick", "stone", "sao-paulo", "tokyo"]


def swatch(source, row):
    """Inverse project a photographed plane. Wrap 16 texels of each edge for mips."""
    name = row.get("city", row.get("file"))
    quad = np.asarray(row["quad"], dtype=float)
    equations = []
    for (s, t), (x, y) in zip([(0, 0), (224, 0), (224, 224), (0, 224)], quad):
        equations.extend([[s, t, 1, 0, 0, 0, -s*x, -t*x], [0, 0, 0, s, t, 1, -s*y, -t*y]])
    coefficients = np.linalg.solve(equations, quad.ravel())
    with Image.open(source / (name + ".jpg")) as image:
        ImageOps.exif_transpose(image, in_place=True)
        assert np.all((0 <= quad) & (quad < image.size)), name
        tile = image.convert("RGB").transform((224, 224), Image.Transform.PERSPECTIVE,
                                             coefficients, Image.Resampling.BICUBIC)
    return np.pad(np.asarray(tile), ((16, 16), (16, 16), (0, 0)), mode="wrap")


def clear_bearing(target, rows, indices, height):
    """Score sight lines at three offsets across the elevation, in local ENU."""
    center = np.array(target.centroid.coords[0])
    radius = max(8., np.sqrt(target.area) * .4)
    neighbors = []
    for i, (rings, _, high, *_) in enumerate(rows):
        if i in indices or high < height * .08:
            continue
        if max(abs(rings[0][0][j] - center[j]) for j in (0, 1)) > 700:
            continue
        building = Polygon(rings[0])
        if building.is_empty:
            continue
        x, y = building.centroid.coords[0]
        neighbors.append([x, y, high, max(4, np.sqrt(building.area) * .6)])
    if not neighbors:
        return 25
    points = np.array(neighbors)
    delta = points[:, :2] - center
    # Estimate the elevation at which a taller foreground structure begins
    # hiding the wall. Favor front lighting when several paths are clear.
    def score(bearing):
        s, c = np.sin(np.radians(bearing)), np.cos(np.radians(bearing))
        along = delta @ [-s, -c]
        across = delta @ [c, -s]
        hidden = (points[:, 2] - np.maximum(0, along - points[:, 3]) * .88) / height
        visible = 0
        for offset in [-radius, 0., radius]:
            overlap = (along > radius * .5) & (np.abs(across - offset) < points[:, 3])
            visible += 1. - np.clip(hidden[overlap].max(initial=0), 0, 1)
        return visible + .13 * (c * .8 - s * .6) + .04 * abs(np.sin(4 * np.radians(bearing)))
    return max(range(-180, 180, 5), key=score)


def district(row):
    if row["city"] == "new-york":
        # Same local axes as tools/earth/buildings/build.py. Only the glass shaft.
        origin = np.array([-74.0035, 40.70925])
        scale = np.array([84552., 111048.])
        poly = Polygon((np.array(row["outline"]) - origin) * scale)
        # The sloping corner panels sit inside the podium boundary. Cover
        # its edge too, including the sub-metre difference from ECEF projection.
        return origin, scale, poly, 60, 417, poly.buffer(.9), 62
    path = EARTH / "world-buildings" / row["city"] / "outlines.json.gz"
    with gzip.open(path) as file:
        data = json.load(file)
    entries = [data["outlines"][i] for i in row["indices"]]
    sections = [Polygon(rings[0], rings[1:]).buffer(0) for rings, *_ in entries]
    # Outline bands distinguish stepped walls and adjoining buildings. Allow for
    # Draco quantization, the rounded outline coordinates and the curved Earth.
    walls = union_all([p.boundary.buffer(.72) for p in sections])
    building = union_all(sections)
    top = max(e[2] for e in entries)
    direction = clear_bearing(building, data["outlines"], set(row["indices"]), top)
    if row["city"] == "kuala-lumpur":
        direction = -48  # Face across the skybridge so both towers are visible.
    return (data["originLonLat"], data["metresPerDegree"], building,
            min(e[1] for e in entries), top, walls, direction)


def compile_city(row, image):
    origin, scale, building, bottom, top, walls, bearing = district(row)
    west, south, east, north = building.buffer(3).bounds
    width, height = east - west, north - south
    sample = (np.arange(256) + .5) / 256
    inside = contains_xy(walls, west + sample * width, north - sample[:, None] * height)
    assert inside.any() and top > bottom
    mask = np.repeat(inside[:, :, None].astype(np.uint8) * 255, 3, axis=2)
    # Separate halves keep the mask addressable at mip zero, even if the
    # photographed windows to its left are viewed at a very shallow angle.
    save(row["city"], np.hstack([image, mask]))
    lng, lat = origin + np.array(building.centroid.coords[0]) / scale
    return dict(name=row["building"], lat=round(lat, 7), lng=round(lng, 7), bearing=bearing,
                rect=[round(x, 3) for x in [west, -north, width, height]],
                panel=[row["columns"], row["floors"], round(bottom, 1), round(top, 1)])


def save(key, pixels):
    Image.fromarray(pixels).save(OUT / (key + ".webp"), quality=92, method=6)


def credit(row):
    name = escape(row["building"])
    city = row.get("city")
    title = (escape(city.replace("-", " ").title()) + " · " if city else "") + name
    return (f'<article><h2>{title}</h2><a href="{escape(row["source"])}">Original photograph</a> · '
            f'{escape(row["author"])} · <a href="{escape(row["licenseUrl"])}">{escape(row["license"])}</a>'
            f'<p>{escape(row.get("note", "Shared architectural sample."))}</p></article>')


def build(source):
    OUT.mkdir(exist_ok=True)
    rows = [r for path in sorted(HERE.glob("*.json")) for r in json.loads(path.read_text("utf-8-sig"))]
    samples, catalog = {}, {}
    for row in rows:
        key = row.get("city", row.get("file"))
        pixels = swatch(source, row)
        if key in SAMPLES:
            samples[key] = (pixels, [row["columns"], row["floors"]])
        if "city" in row:
            catalog[key] = compile_city(row, pixels)
        print(key, flush=True)
    save("district", np.vstack([np.hstack([samples[key][0] for key in group])
                               for group in (SAMPLES[:4], SAMPLES[4:])]))
    data = {"materials": [samples[key][1] for key in SAMPLES], "cities": dict(sorted(catalog.items()))}
    (ROOT / "src/data/earthFrontages.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + "\n", "utf-8")
    html = (HERE / "credits.html").read_text("utf-8")
    credits = "\n".join(credit(r) for r in sorted(rows, key=lambda r: r.get("city", "~")))
    (OUT / "credits.html").write_text(html.replace("<!-- list -->", credits)
                                     .replace("<!-- samples -->", ", ".join(SAMPLES)), "utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("originals", type=Path, help="Directory of original Wikimedia Commons files named <city>.jpg")
    build(parser.parse_args().originals)
