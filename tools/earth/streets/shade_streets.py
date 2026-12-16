"""Rasterize Overture centerlines and modelled ground shade in one WebP."""
from __future__ import annotations

import argparse
import gzip
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path("public/earth")
STREETS = ROOT / "streets"
# Fixed southeast light shared with the daylight facade material.
WEST, NORTH = .42, .55
MAX_HEIGHT = 110 / math.hypot(WEST, NORTH)


def read(path):
    with gzip.open(path, "rt", encoding="utf8") as stream:
        return json.load(stream)


def roads(data):
    size = data["width"], data["height"]
    image = Image.new("L", size)
    draw = ImageDraw.Draw(image)
    for width, color in ((5, 1), (3, 2)):
        for line in data["lines"]:
            draw.line(line, fill=color, width=width, joint="curve")
    palette = np.array([[0, 0, 0, 0], [40, 44, 45, 9], [169, 165, 155, 16]], dtype="uint8")
    pixels = palette[np.asarray(image)]
    edge = np.arange(size[0], dtype="uint16")
    fade = np.minimum(8, np.minimum(edge, edge[::-1]) // 22).astype("uint8")
    pixels[:, :, 3] *= np.minimum(fade[:, None], fade[None, :])
    return Image.fromarray(pixels)


def stamp(image, draw, rings):
    """Exclude courtyards without erasing shadows from adjacent buildings."""
    if len(rings) == 1:
        draw.polygon(rings[0], fill=255)
        return
    xs, ys = zip(*rings[0])
    x, y = min(xs), min(ys)
    mask = Image.new("1", (max(xs) - x + 1, max(ys) - y + 1))
    local = ImageDraw.Draw(mask)
    for i, ring in enumerate(rings):
        local.polygon([(a - x, b - y) for a, b in ring], fill=int(i == 0))
    image.paste(255, (x, y), mask)


def shade(data, models):
    w, h = data["width"], data["height"]
    west, south, east, north = data["bounds"]
    lon, lat = models["originLonLat"]
    mx, my = models["metresPerDegree"]
    # East and north in metres from the 3D tiles' local origin. Increasing
    # north moves up in a north-up raster, so row indices decrease.
    cx, cy = w * (lon - west) / (east - west), h * (north - lat) / (north - south)
    sx, sy = w / ((east - west) * mx), h / ((north - south) * my)
    if abs(cx - w / 2) > .01 or abs(cy - h / 2) > .01 or not models["outlines"]:
        raise ValueError("Building database and street extent do not match")
    cast, contact = Image.new("L", (w, h)), Image.new("L", (w, h))
    far, near = ImageDraw.Draw(cast), ImageDraw.Draw(contact)

    def project(outlines, z):
        z = min(MAX_HEIGHT, max(0., z))
        return [[(round(cx + (x - WEST * z) * sx), round(cy - (y + NORTH * z) * sy))
                 for x, y in ring] for ring in outlines]

    for outlines, base, height, *_ in models["outlines"]:
        lower = project(outlines, base)
        upper = project(outlines, height)
        if base <= .5:
            stamp(contact, near, lower)
        stamp(cast, far, upper)
        # Project side walls as well, including the inner walls of courtyards.
        for bottom, top in zip(lower, upper):
            for i in range(1, len(top)):
                far.polygon([bottom[i - 1], bottom[i], top[i], top[i - 1]], fill=255)

    # Soft penumbra, with extra shade right at the base. Fade the last 130 m
    # of building coverage into the wider street layer to avoid a square edge.
    far = cast.filter(ImageFilter.GaussianBlur(1.45)).point(lambda p: p * .31)
    near = contact.filter(ImageFilter.GaussianBlur(1.1)).point(lambda p: p * .13)
    alpha = ImageChops.add(far, near)

    def fade(count, center, scale):
        distance = np.abs(np.arange(count, dtype="float32") - center) / scale
        return np.clip((1550 - distance) * (255 / 130), 0, 255).astype("uint8")

    edge = np.minimum(fade(w, cx, sx)[None, :], fade(h, cy, sy)[:, None])
    alpha = ImageChops.multiply(alpha, Image.fromarray(edge))
    # Quantized opacity retains a small lossless palette across the whole layer.
    return alpha.point([min(104, round(value / 26) * 26) for value in range(256)])


def rasterize(slug, data):
    models = read(ROOT / "world-buildings" / slug / "outlines.json.gz")
    overlay = Image.new("RGBA", (data["width"], data["height"]), (13, 27, 46, 0))
    overlay.putalpha(shade(data, models))
    return Image.alpha_composite(roads(data), overlay)


def render(slug, data):
    image = rasterize(slug, data)
    path = STREETS / (slug + ".webp")
    image.save(path, "WEBP", lossless=True, quality=70, method=4)
    print(slug, path.stat().st_size, "bytes", flush=True)


def check(slug, data):
    """Check the decoded RGBA against the projected paths and building records."""
    expected = rasterize(slug, data)
    with Image.open(STREETS / (slug + ".webp")) as actual:
        if actual.size != expected.size or actual.mode != "RGBA":
            raise ValueError("Unexpected dimensions or channels for " + slug)
        # Ignore RGB where fully transparent pixels were optimized away.
        pixels, reference = np.asarray(actual), np.asarray(expected)
        if np.any((pixels != reference).any(axis=2) & ((pixels[:, :, 3] | reference[:, :, 3]) > 0)):
            raise ValueError("Outdated overlay for " + slug)
        del pixels, reference
        road_alpha = roads(data).getchannel("A")
        delta = ImageChops.subtract(actual.getchannel("A"), road_alpha)
        extent = delta.getbbox()
        if (not extent or min(*extent[:2], data["width"] - extent[2], data["height"] - extent[3]) < 170
                or delta.getextrema()[1] > 104):
            raise ValueError("Unexpected shadow coverage or opacity for " + slug)
        print(slug, "OK", extent, flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--city")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    entries = json.loads((STREETS / "layers.json").read_text(encoding="utf8"))
    if args.city and not any(row["city"] == args.city for row in entries):
        parser.error("Unknown street overlay " + args.city)
    for entry in entries:
        slug = entry["city"]
        if args.city and args.city != slug:
            continue
        data = read(STREETS / (slug + ".json.gz"))
        if data["bounds"] != entry["bounds"] or data["width"] != data["height"]:
            raise ValueError("Inconsistent street data for " + slug)
        # PIL expects tuples even though the stored path vertices are JSON arrays.
        data["lines"] = [[tuple(point) for point in line] for line in data["lines"]]
        (check if args.check else render)(slug, data)


if __name__ == "__main__":
    main()
