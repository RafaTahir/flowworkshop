"""Encode measured roof heights and triangulated outlines in contiguous 1.4 km cells."""

import argparse
import gzip
import hashlib
import json
from collections import Counter
from itertools import chain
from math import atan, cos, degrees, sin, sinh, sqrt
from pathlib import Path
from struct import pack

import mapbox_earcut
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "public/earth/boroughs"
SIDE = 11264  # In the city's quantized Web Mercator grid, each step is .16 m projected.
R = 6378137
E2 = 6.6943799901413165e-3


def footprints(rings):
    """The OTI service returns clockwise exteriors and counterclockwise holes."""
    polygon = []
    for coords in rings:
        x = y = area = 0
        points = []
        for dx, dy in coords:
            area += x * dy - y * dx
            x += dx
            y += dy
            points.append((x, y))
        if len(points) < 4 or not area:
            continue
        if points[-1] != points[0]:
            raise ValueError("Open footprint ring")
        points.pop()
        points.reverse()
        if area < 0 and polygon:
            yield polygon
            polygon = []
        if polygon or area < 0:
            polygon.append(points)
    if polygon:
        yield polygon


def triangle_indices(polygon, points):
    if len(points) == 4:
        # Most houses have rectangular outlines. Validate the quad's diagonal.
        (x, y), (bx, by), (cx, cy), (dx, dy) = points
        if (bx - x) * (cy - y) > (by - y) * (cx - x) and (cx - x) * (dy - y) > (cy - y) * (dx - x):
            return b"\0\0\1\0\2\0\0\0\2\0\3\0"
    ends = np.cumsum([len(ring) for ring in polygon], dtype=np.uint32)
    indices = mapbox_earcut.triangulate_int32(np.asarray(points, np.int32), ends)
    return indices.astype("<u2").tobytes()


class Cell:
    def __init__(self, center):
        self.x, self.y = center
        self.high = self.extent = self.polys = self.points = self.indices = 0
        self.data = bytearray()

    def add(self, polygon, points, indices, height):
        self.high = max(self.high, height)
        self.polys += 1
        self.points += len(points)
        self.indices += len(indices) // 2
        self.data.extend(pack("<HHH", len(points), len(indices) // 2, height))
        values = []
        for ring in polygon:
            for x, y in ring:
                dx = x - self.x
                dy = y - self.y
                self.extent = max(self.extent, abs(dx), abs(dy))
                values.extend((dx + 16384, dy + 16384))
            values[-2] |= 0x8000
        self.data.extend(pack(f"<{len(values)}H", *values))
        self.data.extend(indices)

    def export(self, grid, dest):
        if self.extent >= 16384:
            raise ValueError("Footprint exceeds 15-bit tile coordinates")
        xmin, ymin = grid["extent"]["xmin"], grid["extent"]["ymin"]
        unit = grid["tolerance"]
        east, north = xmin + self.x * unit, ymin + self.y * unit
        # Use the WGS84 radii of curvature at the cell center. A one-metre
        # skirt in the renderer covers tangent-plane curvature at the edges.
        lat = atan(sinh(north / R))
        den = sqrt(1 - E2 * sin(lat) ** 2)
        sx, sy = unit * cos(lat) / den, unit * cos(lat) * (1 - E2) / den**3
        dest.write_bytes(gzip.compress(self.data, compresslevel=5, mtime=0))
        return {
            "id": dest.stem,
            "lng": round(degrees(east / R), 8),
            "lat": round(degrees(lat), 8),
            "sx": round(sx, 9),
            "sy": round(sy, 9),
            "half": max(384, self.extent + 16),
            "high": self.high / 10,
            "polys": self.polys,
            "points": self.points,
            "indices": self.indices,
            "east": east,
            "north": north,
        }


def build(cache):
    info = json.loads((cache / "manifest.json").read_text())
    pilot = set(json.loads((cache / "pilot.json").read_text()))
    current = json.loads((ROOT / "public/earth/nyc/buildings/tileset.json").read_text())
    if len(pilot) != current["extras"]["buildingCount"]:
        raise ValueError("Refresh the Lower Manhattan pilot from the same source snapshot")
    digest = hashlib.sha256()
    tiles = {}
    counts = Counter()
    skipped = Counter()
    loaded = 0
    previous = 0
    for start in range(1, info["last"] + 1, info["page"]):
        raw = gzip.decompress((cache / f"{start}.json.gz").read_bytes())
        digest.update(raw)
        page = json.loads(raw)
        if page["features"] and page["transform"] != {
            "originPosition": "lowerLeft",
            "scale": [0.16, 0.16],
            "translate": [-8266300, 4938600],
        }:
            raise ValueError("Unexpected projection")
        for feature in page["features"]:
            loaded += 1
            attr = feature["attributes"]
            ident = attr["OBJECTID"]
            if not previous < ident < start + info["page"]:
                raise ValueError("Missing or duplicate object ID")
            previous = ident
            if ident in pilot:
                skipped["pilot"] += 1
                continue
            height = round(attr["HEIGHT_ROOF"] * 3.048)
            valid = False
            for polygon in footprints((feature.get("geometry") or {}).get("rings", [])):
                points = polygon[0] if len(polygon) == 1 else list(chain.from_iterable(polygon))
                indices = triangle_indices(polygon, points)
                if not indices:
                    continue
                xs, ys = zip(*points)
                ix = (max(xs) + min(xs)) // (2 * SIDE)
                iy = (max(ys) + min(ys)) // (2 * SIDE)
                key = (ix, iy)
                if key not in tiles:
                    tiles[key] = Cell((ix * SIDE + SIDE // 2, iy * SIDE + SIDE // 2))
                tiles[key].add(polygon, points, indices, height)
                valid = True
            if valid:
                counts[str(attr.get("BIN"))[0]] += 1
            else:
                skipped["degenerate"] += 1
        if loaded // 100000 != (loaded - len(page["features"])) // 100000:
            print(loaded, "records", len(tiles), "cells", flush=True)
    if loaded != info["count"] or skipped["pilot"] != len(pilot):
        raise ValueError("Incomplete snapshot")
    out = cache / "mesh"
    out.mkdir(exist_ok=True)
    cells = [cell.export(info["grid"], out / f"{i}-{j}.bin") for (i, j), cell in sorted(tiles.items())]
    manifest = {
        "snapshot": info["snapshot"],
        "sourceSHA256": digest.hexdigest(),
        "records": loaded,
        "buildings": sum(counts.values()),
        "boroughs": dict(counts),
        "skipped": dict(skipped),
        "cells": cells,
    }
    (out / "mesh.json").write_text(json.dumps(manifest, indent=2))
    print(
        counts, "skipped", skipped, "cells", len(cells), "max points", max(c["points"] for c in cells)
    )
    print("Total geometry bytes", sum(f.stat().st_size for f in out.glob("*.bin")))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    build(parser.parse_args().cache)
