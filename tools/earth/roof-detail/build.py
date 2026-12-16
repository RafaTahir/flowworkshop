"""Generate linear roof-light multipliers in the model's local tangent plane."""
import argparse
import gzip
import json
from math import ceil, hypot
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

EARTH = Path(__file__).resolve().parents[3] / "public" / "earth"
DATABASE = EARTH / "world-buildings"
OUTPUT = EARTH / "roof-detail"
SIZE = 2048
SCALE = SIZE / 3200.0
NEUTRAL = 128


def project(x, y):
    # Model coordinates are east / north metres and images start at the NW corner.
    return SIZE / 2 + x * SCALE, SIZE / 2 - y * SCALE


def surfaces(rows):
    # Draw in order of elevation so adjacent sections of one building retain
    # distinct roofs. Preserve lower roofs in courtyards and overhangs.
    ids = Image.new("I", (SIZE, SIZE))
    pen = ImageDraw.Draw(ids)
    heights = [0]
    for index, (rings, _, top, *_) in enumerate(rows, 1):
        heights.append(top)
        outer = [project(x, y) for x, y in rings[0]]
        if len(rings) == 1:
            pen.polygon(outer, fill=index)
            continue
        x0 = int(min(x for x, y in outer))
        y0 = int(min(y for x, y in outer))
        w = ceil(max(x for x, y in outer)) - x0 + 1
        h = ceil(max(y for x, y in outer)) - y0 + 1
        part = Image.new("1", (w, h))
        brush = ImageDraw.Draw(part)
        for i, ring in enumerate(rings):
            projected = (project(*p) for p in ring)
            brush.polygon([(x - x0, y - y0) for x, y in projected], fill=int(i == 0))
        ids.paste(index, (x0, y0, x0 + w, y0 + h), part)
    indices = np.asarray(ids)
    return indices, np.array(heights, dtype=np.float32)[indices]


def shade(ids, elevation):
    # The source includes a margin of at least 50 m. Offsets stay inside that
    # margin, including when looking up-sun from the edge of model coverage.
    light = np.full(ids.shape, NEUTRAL, dtype=np.int16)
    delta = np.zeros(ids.shape, dtype=np.int16)
    for dx, dy in ((-1, 0), (0, -1), (1, 0), (0, 1)):
        exposed = elevation - np.roll(elevation, (dy, dx), (0, 1)) > 1.0
        # Highlight narrow parapets and darken their inner returns.
        light[exposed] += 16
        delta[np.roll(exposed, (dy, dx), (0, 1))] -= 16 if dx + dy < 0 else 8
    light += delta
    # Higher structures and equipment shade their neighbours to the NW, with
    # stronger occlusion close to a wall and softer falloff across the block.
    shade = np.zeros(ids.shape, dtype=np.uint8)
    for step, strength in ((14, 12), (8, 16), (4, 24), (2, 32), (1, 40)):
        dx = round(step * .76)
        blocker = np.roll(elevation, (-step, -dx), (0, 1))
        shade[blocker > elevation + step / (SCALE * .55)] = strength
    light -= shade
    light[ids == 0] = NEUTRAL
    return light


def housings(light, ids, rows):
    # Illustrative recessed skylights, mechanical rooms and equipment banks.
    # An installation must fit on a single visible roof, including its shadow.
    # Use the longest facade for orientation, avoiding a citywide grid.
    areas = np.bincount(ids.ravel(), minlength=len(rows) + 1)
    details = Image.new("L", (SIZE, SIZE), NEUTRAL)
    pen = ImageDraw.Draw(details)
    for i, (rings, _, height, seed, *_) in enumerate(rows, 1):
        if areas[i] < 90 or height < 4 or seed % 7 == 0:
            continue
        shell = [project(*p) for p in rings[0][:-1]]
        edges = [(b[0] - a[0], b[1] - a[1]) for a, b in zip(shell, shell[1:] + shell[:1])]
        dx, dy = max(edges, key=lambda d: d[0] ** 2 + d[1] ** 2)
        span = hypot(dx, dy)
        if span < 3:
            continue
        u, v = dx / span, dy / span
        if u < 0:
            u, v = -u, -v
        along = [x * u + y * v for x, y in shell]
        across = [y * u - x * v for x, y in shell]
        x0, x1 = min(along), max(along)
        y0, y1 = min(across), max(across)
        # Reproducible pattern per structure. Units are sized in metres.
        unit = 1.0 + (seed % 4) * .22
        hw, hh = 2.6 * SCALE * unit, 1.8 * SCALE * unit
        if height > 45 and areas[i] > 270:
            hw *= 1.5
            hh *= 1.45
        count = min(3, max(1, int((y1 - y0) / (hh * 4.5))))
        offset = ((seed >> 6) % 5 - 2) * .09
        x = x0 + (x1 - x0) * (.5 + offset)
        for j in range(count):
            y = y0 + (y1 - y0) * (j + 1) / (count + 1)
            cx, cy = x * u - y * v, x * v + y * u
            corners = [(cx + a * u - b * v, cy + a * v + b * u)
                       for a, b in [(-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh)]]
            left, right = int(min(p[0] for p in corners)) - 2, int(max(p[0] for p in corners)) + 2
            top, bottom = int(min(p[1] for p in corners)) - 2, int(max(p[1] for p in corners)) + 2
            if not np.all(ids[top:bottom, left:right] == i):
                continue
            pen.polygon([(px - 1, py - 1) for px, py in corners], fill=80)
            pen.polygon(corners, fill=160, outline=112)
            if seed % 3:
                pen.line([corners[1], corners[2], corners[3]], fill=168, width=1)
            else:
                pen.line([(cx - hw * u, cy - hw * v), (cx + hw * u, cy + hw * v)], fill=80, width=1)
    light += np.asarray(details).astype(np.int16) - NEUTRAL


def build(city, check):
    with gzip.open(DATABASE / city / "outlines.json.gz", "rt", encoding="utf-8") as file:
        data = json.load(file)
    rows = sorted(data["outlines"], key=lambda row: row[2])
    ids, elevation = surfaces(rows)
    path = OUTPUT / (city + ".bin")
    if not check:
        light = shade(ids, elevation)
        housings(light, ids, rows)
        pixels = np.clip(light, 72, 168).astype(np.uint8)
        path.write_bytes(gzip.compress(pixels.tobytes(), compresslevel=7, mtime=0))
    values = np.frombuffer(gzip.decompress(path.read_bytes()), dtype=np.uint8).reshape(SIZE, SIZE)
    assert np.all(values[ids == 0] == NEUTRAL), city
    assert 72 <= values.min() < NEUTRAL < values.max() <= 168, city
    assert np.count_nonzero(values != NEUTRAL) >= len(rows), city
    size = path.stat().st_size
    print(f"{city}: {len(rows)} parts, {size:,} bytes", flush=True)
    return size


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    cities = sorted(d.parent.name for d in DATABASE.glob("*/outlines.json.gz"))
    parser.add_argument("--city", choices=cities)
    parser.add_argument("--check", action="store_true", help="Validate packed fields without writing them")
    args = parser.parse_args()
    if not args.check:
        OUTPUT.mkdir(exist_ok=True)
    if not args.city:
        assert set(cities) == set(json.loads((DATABASE / "stats.json").read_text(encoding="utf-8")))
    total = sum(build(city, args.check) for city in ([args.city] if args.city else cities))
    if not args.city:
        assert {p.stem for p in OUTPUT.glob("*.bin")} == set(cities)
        assert total < 12_000_000
    print(f"Total {total:,} bytes")


if __name__ == "__main__":
    main()
