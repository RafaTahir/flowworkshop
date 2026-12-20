"""Count nearby listings in Overture Places, without shipping point records.

Use the same external cache and dependencies as build-neighbourhood-maps.py.
Refresh all cities together after changing a pin or the Overture release.
"""
import argparse
import gzip
import importlib
import json
import math
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

import mapbox_vector_tile

maps = importlib.import_module("build-neighbourhood-maps")
RADIUS = 350
EARTH = 6371008.8
Z = 14
N = 2 ** Z


def tile_keys(lat, lon):
    # Include every tile touched by the search envelope, including the opposite
    # side of an edge. Exact radius and repeated IDs are handled at point level.
    d = math.degrees((RADIUS + 2) / EARTH)
    dl = d / math.cos(math.radians(abs(lat) + d))
    x0, y0 = maps.mercator(lat + d, lon - dl)
    x1, y1 = maps.mercator(lat - d, lon + dl)
    return [(tx, ty) for tx in range(int(x0*N), int(x1*N) + 1)
            for ty in range(int(y0*N), int(y1*N) + 1)]


def locations():
    data = {}
    for group in ("us", "west", "east", "asia"):
        data.update(json.loads((maps.SOURCE / (group + ".json")).read_text(encoding="utf-8")))
    return {city: row["places"] for city, row in data.items()}


def in_radius(lat, lon, y, x):
    a = math.sin(math.radians(y - lat) / 2) ** 2
    b = math.sin(math.radians(x - lon) / 2) ** 2
    return a + math.cos(math.radians(lat)) * math.cos(math.radians(y)) * b <= math.sin(RADIUS / (2 * EARTH)) ** 2


def listings(raw, tx, ty):
    if not raw:
        return
    tile = mapbox_vector_tile.decode(gzip.decompress(raw) if raw[:2] == b"\x1f\x8b" else raw,
                                    default_options={"y_coord_down": True})["place"]
    for point in tile["features"]:
        props = point["properties"]
        if props.get("operating_status") not in (None, "open") or props.get("confidence", 0) < .5:
            continue
        hierarchy = json.loads(props.get("taxonomy") or "{}").get("hierarchy")
        if not hierarchy:
            continue
        category = "financial_service" if "financial_service" in hierarchy else hierarchy[0]
        px, py = point["geometry"]["coordinates"]
        x = (tx + px / tile["extent"]) / N
        y = (ty + py / tile["extent"]) / N
        yield (props["id"], category, math.degrees(math.atan(math.sinh(math.pi * (1 - 2*y)))), x*360-180)


def build(cache):
    places = locations()
    destinations = {}
    records = {city: [{} for _ in rows] for city, rows in places.items()}
    for city, rows in places.items():
        for i, (_, lat, lon, _) in enumerate(rows):
            for tile in tile_keys(lat, lon):
                destinations.setdefault(tile, []).append((lat, lon, records[city][i]))
    archive = maps.tiles(cache, "places")

    def fetch(tile):
        tx, ty = tile
        return archive.get(Z, tx, ty)

    # Bound queued downloads. Decode only one tile at a time.
    keys = sorted(destinations)
    with ThreadPoolExecutor(6) as pool:
        for start in range(0, len(keys), 12):
            group = keys[start:start+12]
            for tile, raw in zip(group, pool.map(fetch, group)):
                for uid, category, y, x in listings(raw, *tile):
                    for lat, lon, seen in destinations[tile]:
                        if in_radius(lat, lon, y, x):
                            seen[uid] = category
            print(min(start+12, len(keys)), "/", len(keys), flush=True)

    categories = ("food_and_drink", "shopping", "lodging", "financial_service")
    # No classified listings at all is a coverage gap, never a count of zero.
    result = {}
    for city, series in records.items():
        rows = []
        for (_, lat, lon, _), seen in zip(places[city], series):
            values = list(seen.values())
            rows.append([lat, lon, *[values.count(k) if seen else None for k in categories]])
        result[city] = rows
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    args = parser.parse_args()
    if args.cache.resolve().is_relative_to(maps.ROOT):
        raise ValueError("Use a cache outside the repository")
    cache = args.cache / maps.RELEASE
    cache.mkdir(exist_ok=True, parents=True)
    data = build(cache)
    rows = [f'  "{key}": ' + json.dumps(data[key], separators=(",", ":")) for key in sorted(data)]
    (maps.SOURCE / "nearby.json").write_text("{\n" + ",\n".join(rows) + "\n}\n", encoding="utf8")
