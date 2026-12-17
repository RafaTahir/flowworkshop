"""Build Flow's Lower Manhattan 3D Tiles from NYC OTI's open BUILDING dataset.

Run from the repo root after preparing the city's aerial imagery. Inputs, version
requirements, attribution and assumptions are documented in README.md.
"""

import argparse
import hashlib
import json
import struct
from collections import defaultdict
from datetime import UTC, datetime
from io import BytesIO
from math import asinh, cos, pi, radians, sin, sqrt, tan
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import mapbox_earcut
import numpy as np
from PIL import Image
from shapely.geometry import shape
from shapely.geometry.polygon import orient

DATA = "https://data.cityofnewyork.us/resource/5zhs-2jue.json"
WEST, SOUTH, EAST, NORTH = (-74.022, 40.697, -73.985, 40.7215)
ROOT = Path(__file__).resolve().parents[3]
IMAGES = ROOT / "public/earth/nyc/aerial"
OUT = ROOT / "public/earth/nyc/buildings"
WTC = "1088469"
FEET = 0.3048

# ENU at the centre of the pilot. Tile vertices are in metres around this
# point, rather than low-precision floats millions of metres from the origin.
ORIGIN = np.array([(WEST + EAST) / 2, (SOUTH + NORTH) / 2])
A, E2 = 6378137.0, 6.6943799901413165e-3
LON, LAT = np.radians(ORIGIN)
SL, CL = sin(LON), cos(LON)
SP, CP = sin(LAT), cos(LAT)
N = A / sqrt(1 - E2 * SP * SP)
M = N * (1 - E2) / (1 - E2 * SP * SP)
SCALE = np.array([N * CP, M]) * pi / 180
TRANSFORM = [
    -SL,
    CL,
    0,
    0,
    -CL * SP,
    -SL * SP,
    CP,
    0,
    CL * CP,
    SL * CP,
    SP,
    0,
    N * CP * CL,
    N * CP * SL,
    N * (1 - E2) * SP,
    1,
]


def fetch(target):
    """Download only the study area. Stable IDs allow a saved snapshot to be rebuilt."""
    result = []
    while True:
        query = urlencode(
            {
                "$where": f"within_box(the_geom,{NORTH},{WEST},{SOUTH},{EAST})",
                "$limit": 500,
                "$offset": len(result),
                "$order": "doitt_id",
            }
        )
        req = Request(DATA + "?" + query, headers={"User-Agent": "Flow-building-pilot/1.0"})
        with urlopen(req, timeout=90) as response:
            page = json.load(response)
        result.extend(page)
        if len(page) < 500:
            break
    if len(result) != len({b["doitt_id"] for b in result}) or len(result) < 1000:
        raise ValueError("Incomplete NYC Open Data response")
    target.write_text(json.dumps(result), encoding="utf8")


def encode(img, fmt="PNG", **kwargs):
    f = BytesIO()
    img.save(f, fmt, **kwargs)
    return f.getvalue()


def xyz(lon, lat, z):
    n = 2**z
    return np.array([(lon + 180) / 360, (1 - asinh(tan(radians(lat))) / pi) / 2]) * n


class Aerial:
    """Crop the same XYZ orthophotos as the ground layer for upward-facing roofs."""

    def __init__(self, z):
        self.zoom = z
        x0, y0 = np.floor(xyz(WEST, NORTH, z)).astype(int)
        x1, y1 = np.floor(xyz(EAST, SOUTH, z)).astype(int)
        self.start = np.array([x0, y0])
        self.image = None
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                path = IMAGES / str(z) / str(x) / f"{y}.jpg"
                with Image.open(path) as tile:
                    if not self.image:
                        self.side = tile.width
                        self.image = Image.new(
                            "RGB", ((x1 - x0 + 1) * self.side, (y1 - y0 + 1) * self.side)
                        )
                    if tile.size != (self.side, self.side):
                        raise ValueError(f"Unexpected tile size at {path}")
                    self.image.paste(tile, ((x - x0) * self.side, (y - y0) * self.side))

    def atlas(self, lonlat, rings, max_edge):
        """Pack isolated roof crops, excluding the river and streets between blocks."""
        n = 2**self.zoom
        lon, lat = lonlat.T
        px = ((lon + 180) / 360 * n - self.start[0]) * self.side
        py = ((1 - np.arcsinh(np.tan(np.radians(lat))) / pi) / 2 * n - self.start[1]) * self.side
        uv = np.column_stack([px, py])
        # Pad edges to keep neighbouring roofs out of the first mip levels.
        boxes = []
        for start, end in rings:
            top_left = np.floor(uv[start:end].min(axis=0)).astype(int) - 4
            w, h = np.ceil(uv[start:end].max(axis=0)).astype(int) + 4 - top_left
            boxes.append((h, w, start, end, top_left))
        width = max(max(b[1] for b in boxes), round(sqrt(sum(w * h for h, w, *_ in boxes))))
        x = y = line = 0
        layout = []
        for h, w, start, end, top_left in sorted(boxes, reverse=True):
            if x + w > width:
                x, y, line = 0, y + line, 0
            layout.append((top_left, (x, y), w, h))
            uv[start:end] += np.array([x, y]) - top_left
            x += w
            line = max(h, line)
        atlas = Image.new("RGB", (width, y + line), (127, 125, 123))
        for top_left, target, w, h in layout:
            atlas.paste(self.image.crop((*top_left, *(top_left + [w, h]))), target)
        uv /= atlas.size
        atlas.thumbnail((max_edge, max_edge), Image.Resampling.LANCZOS)
        return encode(atlas, "JPEG", quality=74, optimize=True), uv


def windows(curtain_wall):
    """A repeatable glass or masonry bay. No street or facade photos are inferred."""
    rng = np.random.default_rng(718 if curtain_wall else 212)
    pane = 16
    out = np.zeros((128, 128, 3), dtype=np.uint8)
    for row in range(8):
        for col in range(8):
            cell = out[row * pane : (row + 1) * pane, col * pane : (col + 1) * pane]
            brightness = rng.uniform(0.82, 1.05)
            if curtain_wall:
                cell[:] = [140, 152, 162]
                cell[:13, :15] = np.minimum(np.array([218, 235, 246]) * brightness, 255)
                cell[12, :15] = [251, 255, 255]
                cell[15, :] = [221, 226, 228]
            else:
                cell[:] = [247, 242, 238]
                cell[2:13, 4:12] = np.array([70, 94, 119]) * brightness
                cell[2, 4:12] = [52, 57, 61]
                cell[8, 4:12] = [113, 122, 134]
                cell[13, 3:13] = [181, 180, 173]
                cell[15, :] = [201, 200, 198]
    return encode(Image.fromarray(out), optimize=True)


def shade(rgb, light):
    return tuple(int(min(255, max(0, x * light))) for x in rgb)


class Mesh:
    def __init__(self):
        self.positions, self.colors, self.uv, self.indices = [], [], [], []
        self.rings = []

    def add(self, points, colors, uv, indices):
        start = len(self.positions)
        self.positions.extend(points)
        self.colors.extend(colors)
        self.uv.extend(uv)
        self.indices.extend(i + start for i in indices)

    def face(self, a, b, c, d, lo, hi, color, glass, plain=False):
        # Counterclockwise footprint exteriors make the right-hand normal point out.
        dx = (b[0] - a[0] + c[0] - d[0]) / 2
        dy = (b[1] - a[1] + c[1] - d[1]) / 2
        length = max(sqrt(dx * dx + dy * dy), 0.001)
        direct = (dx * 0.78 + dy * 0.63) / length
        tint = 0.84 + 0.13 * direct + 0.07 * max(0, direct)
        # More reflected sky at upper storeys, contact shade in street canyons.
        base = shade(color, tint * (0.66 if glass else 0.78))
        top = shade(color, tint * 1.18)
        u = max(1, round(length / (1.7 if glass else 2.65))) / 8
        v = max(1, round((hi - lo) / 3.65)) / 8
        self.add(
            [(a[0], a[1], lo), (b[0], b[1], lo), (c[0], c[1], hi), (d[0], d[1], hi)],
            [base, base, top, top],
            [(0, v), (u, v), (u, 0), (0, 0)] if not plain else [(0, 0)] * 4,
            [0, 1, 2, 0, 2, 3],
        )

    def band(self, ring, lo, hi, rgb, glass, *, upper=None, plain=False):
        if upper is None:
            upper = ring
        for i in range(len(ring)):
            self.face(ring[i - 1], ring[i], upper[i], upper[i - 1], lo, hi, rgb, glass, plain)


def one_world_trade_center(square, meshes):
    """Purpose-built silhouette with opposing tapering triangles and a steel spire."""
    glass, _stone, trim, _roof = meshes
    center = square.mean(axis=0)
    mids = (square + np.roll(square, -1, axis=0)) / 2
    # The chamfered corners grow along the entire shaft. At the crown the
    # tower has a square plan turned 45 degrees relative to its podium.
    # Each lower corner should meet the two midpoints of adjacent sides.
    # Use two independent triangles per side to retain the diagonal facets.
    h = 1368 * FEET
    glass.band(square, -1, 57, (160, 172, 188), True)
    trim.band(square, 57, 60, (209, 222, 229), True, plain=True)
    for i in range(4):
        a, b, p, q = square[i - 1], square[i], mids[i - 1], mids[i]
        u, v = 4.75, 13
        for vertices, uv, color in [
            ([(a, 60), (b, 60), (p, h)], [(0, v), (u, v), (u / 2, 0)], (139, 181, 211)),
            ([(b, 60), (q, h), (p, h)], [(u * 0.36, v), (u * 0.72, 0), (0, 0)], (178, 213, 234)),
        ]:
            light = 0.98 if i in (0, 3) else 0.76
            glass.add(
                [(v[0], v[1], z) for v, z in vertices],
                [shade(color, light * (0.66 if z == 60 else 1.15)) for _, z in vertices],
                uv,
                [0, 1, 2],
            )
    trim.band(mids, h, h + 1.2, (187, 210, 226), True, plain=True)
    trim.add([(x, y, h + 1.2) for x, y in mids], [(164, 173, 183)] * 4, [(0, 0)] * 4, [0, 1, 2, 0, 2, 3])

    def circle(radius):
        t = np.arange(12) * pi / 6
        return center + np.stack([np.cos(t), np.sin(t)], axis=1) * radius

    for lo, hi, r0, r1 in [
        (h, h + 6, 11, 10),
        (h + 6, h + 10, 13, 13),
        (h + 10, h + 16, 10, 10),
        (h + 16, 490, 2.35, 1.5),
        (490, 1776 * FEET, 1.5, 0.5),
    ]:
        trim.band(circle(r0), lo, hi, (182, 191, 199), False, upper=circle(r1), plain=True)


def structure(row, polygon, meshes):
    height = float(row["height_roof"]) * FEET
    ident = int(row["doitt_id"])
    year = int(row.get("construction_year") or 0)
    is_glass = (year >= 1965 and height > 40) or height > 258
    outer = orient(polygon, sign=1)
    rings = [(np.array(r.coords[:-1]) - ORIGIN) * SCALE for r in [outer.exterior, *outer.interiors]]
    if row.get("bin") == WTC and len(rings[0]) == 4:
        one_world_trade_center(rings[0], meshes)
        return
    glass, stone, _trim, roof = meshes
    if is_glass:
        color = [
            (121, 158, 184),
            (130, 168, 190),
            (143, 167, 179),
            (168, 188, 207),
            (101, 133, 152),
            (133, 153, 178),
        ][ident % 6]
    else:
        colors = [
            (185, 170, 149),
            (178, 164, 146),
            (210, 200, 183),
            (175, 163, 144),
            (204, 199, 189),
            (169, 160, 143),
            (202, 190, 163),
            (153, 148, 138),
        ]
        if height < 45 and ident % 3:
            colors = [(151, 99, 77), (155, 113, 90), (177, 126, 99), (139, 105, 85), (147, 120, 101)]
        color = colors[(ident * 1091) % len(colors)]
    for ring in rings:
        (glass if is_glass else stone).band(ring, -1, height, color, is_glass)
    vertices = np.vstack(rings)
    indices = mapbox_earcut.triangulate_float64(
        vertices, np.cumsum([len(r) for r in rings], dtype=np.uint32)
    )
    if indices.size:
        roof.rings.append((len(roof.positions), len(roof.positions) + len(vertices)))
        roof.add(
            [(x, y, height) for x, y in vertices],
            [(255, 255, 255)] * len(vertices),
            [(0, 0)] * len(vertices),
            [int(v) for v in indices],
        )


def gltf_position(lonlat, altitude):
    """WGS84 geographic -> ECEF -> local ENU -> glTF right-handed Y-up."""
    lon, lat = np.radians(lonlat).T
    n = A / np.sqrt(1 - E2 * np.sin(lat) ** 2)
    ecef = np.column_stack(
        [
            (n + altitude) * np.cos(lat) * np.cos(lon),
            (n + altitude) * np.cos(lat) * np.sin(lon),
            (n * (1 - E2) + altitude) * np.sin(lat),
        ]
    )
    local = (ecef - TRANSFORM[12:15]) @ np.array(TRANSFORM).reshape(4, 4)[:3, :3].T
    return (local[:, [0, 2, 1]] * [1, 1, -1]).astype("<f4")


def glb(meshes, aerial, name, max_edge, compact=False):
    """Write a self-contained glTF 2.0 mesh per district (3D Tiles 1.1)."""
    blob = bytearray()
    primitives, views, accessors, images, textures, materials = [], [], [], [], [], []

    def append(data, **options):
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data), **options})
        blob.extend(data)
        blob.extend(b"\0" * (-len(blob) % 4))
        return len(views) - 1

    def attribute(arr, shape, kind, target=34962, **options):
        view = append(arr.tobytes(), target=target)
        accessors.append(
            {"bufferView": view, "type": shape, "count": len(arr), "componentType": kind, **options}
        )
        return len(accessors) - 1

    region = [180.0, 90.0, -180.0, -90.0, -2.0, 0.0]
    for i, mesh in enumerate(meshes):
        if not mesh.indices:
            continue
        coords = np.array(mesh.positions)
        lonlat = coords[:, :2] / SCALE + ORIGIN
        west, south = lonlat.min(axis=0)
        east, north = lonlat.max(axis=0)
        region = [
            min(west, region[0]),
            min(south, region[1]),
            max(east, region[2]),
            max(north, region[3]),
            -2.0,
            max(coords[:, 2].max() + 1, region[5]),
        ]
        pos = gltf_position(lonlat, coords[:, 2])
        attrs = {
            "POSITION": attribute(
                pos, "VEC3", 5126, min=pos.min(axis=0).tolist(), max=pos.max(axis=0).tolist()
            )
        }
        # A consistent vertex layout and sampler lets Cesium reuse a single
        # compiled program for walls, rooftop photography and untextured trim.
        if i != 3 or compact:
            # Vertex colors are linear in glTF. Facade swatches above are sRGB.
            rgb = np.rint((np.array(mesh.colors) / 255) ** 2.2 * 255)
            rgba = np.column_stack([rgb, np.full(len(pos), 255)]).astype("u1")
            attrs["COLOR_0"] = attribute(rgba, "VEC4", 5121, normalized=True)
        pbr = {"metallicFactor": 0, "roughnessFactor": 1}
        if i != 2 or compact:
            if i == 3:
                img, uv = aerial.atlas(lonlat, mesh.rings, max_edge)
                mime = "image/jpeg"
            elif i == 2:
                img, uv = encode(Image.new("RGB", (1, 1), "white")), [(0, 0)] * len(pos)
                mime = "image/png"
            else:
                img, uv = windows(i == 0), mesh.uv
                mime = "image/png"
            attrs["TEXCOORD_0"] = attribute(np.array(uv, dtype="<f4"), "VEC2", 5126)
            textures.append({"source": len(images), "sampler": 0})
            images.append({"bufferView": append(img), "mimeType": mime})
            pbr["baseColorTexture"] = {"index": len(textures) - 1}
        materials.append(
            {
                "name": ["Glass", "Masonry", "Steel", "NYC 2024 roofs"][i],
                "pbrMetallicRoughness": pbr,
                "extensions": {"KHR_materials_unlit": {}},
            }
        )
        # glTF reserves the maximum unsigned index for primitive restart.
        small = len(pos) < 65536
        idx = attribute(
            np.array(mesh.indices, dtype="<u2" if small else "<u4"),
            "SCALAR",
            5123 if small else 5125,
            34963,
        )
        primitives.append({"attributes": attrs, "indices": idx, "material": len(materials) - 1})

    doc = {
        "asset": {
            "version": "2.0",
            "generator": "Flow Earth",
            "copyright": "NYC OTI building footprints. Roofs adapted from City of New York "
            "2024 aerial imagery (CC BY 4.0).",
        },
        "extensionsUsed": ["KHR_materials_unlit"],
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0}],
        "meshes": [{"name": name, "primitives": primitives}],
        "images": images,
        "textures": textures,
        "materials": materials,
        "samplers": [{"minFilter": 9987, "magFilter": 9729, "wrapS": 10497, "wrapT": 10497}],
        "buffers": [{"byteLength": len(blob)}],
        "bufferViews": views,
        "accessors": accessors,
    }
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    folder = OUT / "compact" if compact else OUT
    with (folder / f"{name}.glb").open("wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(header) + len(blob)))
        f.write(struct.pack("<I4s", len(header), b"JSON"))
        f.write(header)
        f.write(struct.pack("<I4s", len(blob), b"BIN\0"))
        f.write(blob)
    return {
        "boundingVolume": {"region": [*map(radians, region[:4]), *region[4:]]},
        "content": {"uri": f"{name}.glb"},
        "geometricError": 0,
    }


def credits(snapshot, count):
    """Keep the publicly linked attribution synchronized with the tile export."""
    return f"""Flow Earth | Lower Manhattan and Brooklyn waterfront

NYC building footprints and recorded roof heights
© City of New York, Office of Technology and Innovation (NYC OTI)
NYC Open Data BUILDING, snapshot dated {snapshot}
https://data.cityofnewyork.us/resource/5zhs-2jue
https://github.com/CityOfNewYork/nyc-geo-metadata/blob/main/Metadata/Metadata_BuildingFootprints.md

Flow simplified the footprints and converted heights above ground from
feet to metres to model {count:,} buildings and garages. The geometry uses
a level ellipsoid. Walls, windows and lighting are illustrative.

NYC Orthos 2024
© City of New York, Office of Technology and Innovation (NYC OTI)
Creative Commons Attribution 4.0 International (CC BY 4.0)
https://creativecommons.org/licenses/by/4.0/
https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f
https://github.com/CityOfNewYork/nyc-geo-metadata/blob/main/Metadata/Metadata_AerialImagery.md

Flow cropped, resampled and projected March 2024 aerial photographs
onto roof surfaces. Building outlines and imagery may differ in date.

One World Trade Center
Flow modeled the tower and spire using the municipal outline and the
architectural description by Skidmore, Owings & Merrill.
https://www.som.com/projects/one-world-trade-center/

This is an independent visualization. The City of New York and the
architects have not reviewed or endorsed it.
"""


def build(source, zoom, compact=False):
    folder = OUT / "compact" if compact else OUT
    grid = 8 if compact else 4
    if not source.exists():
        fetch(source)
    data = json.loads(source.read_text(encoding="utf8"))
    aerial = Aerial(zoom)
    tiles = defaultdict(list)
    for row in data:
        if row.get("feature_code") not in ("2100", "5110") or float(row.get("height_roof", 0)) <= 0:
            continue
        geom = shape(row["the_geom"])
        x, y = geom.centroid.coords[0]
        ix, iy = int(grid * (x - WEST) / (EAST - WEST)), int(grid * (y - SOUTH) / (NORTH - SOUTH))
        name = "skyline" if float(row["height_roof"]) * FEET >= 95 else f"district-{ix}-{iy}"
        tiles[name].append((row, geom))
    folder.mkdir(parents=True, exist_ok=True)
    layers = {}
    triangles = 0
    for name, rows in sorted(tiles.items()):
        meshes = [Mesh() for _ in range(4)]
        for row, geom in rows:
            aligned = geom if geom.is_valid else geom.buffer(0)
            for polygon in getattr(aligned, "geoms", [aligned]):
                if not polygon.is_empty:
                    tolerance = 0.000006 if compact else 0.000002
                    structure(row, polygon.simplify(tolerance, preserve_topology=True), meshes)
        triangles += sum(len(m.indices) // 3 for m in meshes)
        edge = (896 if compact else 1792) if name == "skyline" else (512 if compact else 1408)
        layers[name] = glb(meshes, aerial, name, edge, compact)
    # ADD keeps the skyline visible while the street blocks are downloaded.
    main = layers.pop("skyline")
    main["boundingVolume"]["region"][:4] = list(map(radians, [WEST, SOUTH, EAST, NORTH]))
    main.update(transform=TRANSFORM, geometricError=120 if compact else 205, refine="ADD", children=list(layers.values()))
    count = sum(map(len, tiles.values()))
    manifest = {
        "asset": {"version": "1.1"},
        "geometricError": 540,
        "root": main,
        "extras": {
            "buildingCount": count,
            "triangles": triangles,
            "imageryZoom": zoom,
            "inputSHA256": hashlib.sha256(source.read_bytes()).hexdigest(),
        },
    }
    (folder / "tileset.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf8")
    snapshot = datetime.fromtimestamp(source.stat().st_mtime, UTC).date()
    if not compact:
        (OUT / "credits.txt").write_text(credits(snapshot, count), encoding="utf8")
    print(
        f"{count} buildings, {triangles} triangles, {len(tiles)} files, "
        f"{sum(p.stat().st_size for p in folder.glob("*.glb")) / 1e6:.2f} MB"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="NYC JSON snapshot path. Downloaded if absent.")
    parser.add_argument("--zoom", type=int, default=18)
    parser.add_argument("--compact", action="store_true", help="Smaller district tiles and roof atlases")
    args = parser.parse_args()
    build(args.cache, args.zoom, args.compact)
