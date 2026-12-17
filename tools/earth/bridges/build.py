"""Build the two illustrative East River bridge meshes. Run with Python 3.11+ and NumPy.

All distances are in metres. Local X points from Manhattan to Brooklyn, Y points
to the left of the road, and Z is height over the ellipsoid. See credits.txt for
survey sources and the limitations of these visual models.
"""

from __future__ import annotations

import argparse
import itertools
import json
import struct
from collections import defaultdict
from dataclasses import dataclass
from math import cos, radians, sin, sqrt
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parents[3] / "public/earth/nyc/bridges"
A, E2 = 6378137.0, 6.6943799901413165e-3


@dataclass
class Bridge:
    name: str
    piers: tuple
    side_span: float
    ends: tuple
    width: float
    saddle: float

    @property
    def masonry(self):
        return self.name == "brooklyn"


# Approximate centers measured on NYC 2024 orthophotography at zoom 18.
BRIDGES = (
    Bridge("brooklyn", ((-73.998343, 40.707263), (-73.994363, 40.704099)), 284.4, (-860, 753), 26, 81.5),
    Bridge(
        "manhattan", ((-73.991488, 40.708806), (-73.989417, 40.705095)), 221.0, (-880, 851), 36.5, 99
    ),
)

# sRGB, metallic and roughness factors. Painted steel reflects less than bare wire.
MATERIALS = {
    "masonry": ("baab97", 0, 0.9),
    "cornice": ("d5c6ae", 0, 0.88),
    "foundation": ("887e72", 0, 0.9),
    "brown": ("95664d", 0.19, 0.64),
    "blue": ("50728b", 0.22, 0.58),
    "steel": ("75828a", 0.35, 0.56),
    "cable": ("cad1d0", 0.41, 0.53),
    "asphalt": ("66696d", 0, 0.91),
    "line": ("d0cbbc", 0, 0.86),
}


def frame(lon, lat):
    """ENU to WGS84 ECEF, with columns east, north, up and translation."""
    a, b = radians(lon), radians(lat)
    n = A / sqrt(1 - E2 * sin(b) ** 2)
    return np.array(
        [
            [-sin(a), -cos(a) * sin(b), cos(a) * cos(b), n * cos(b) * cos(a)],
            [cos(a), -sin(a) * sin(b), sin(a) * cos(b), n * cos(b) * sin(a)],
            [0, cos(b), sin(b), n * (1 - E2) * sin(b)],
            [0, 0, 0, 1],
        ]
    )


ORIGIN = frame(-73.995, 40.7065)


def local(lon, lat):
    return ORIGIN[:3, :3].T @ (frame(lon, lat)[:3, 3] - ORIGIN[:3, 3])


class Mesh:
    """Emit quadrilaterals grouped by material, triangulated only at export."""

    def __init__(self):
        self.faces = defaultdict(list)

    def loft(self, mat, a, b, caps=True):
        # a and b wind counterclockwise looking back from the end cross section.
        faces = self.faces[mat]
        for i in range(4):
            j = (i + 1) % 4
            faces.append([a[i], a[j], b[j], b[i]])
        if caps:
            faces.extend([a[::-1], b])

    def box(self, mat, x, y, depth, width, low, high):
        def ring(at):
            return [
                (at, y + dy * width / 2, z) for dy, z in ((-1, low), (1, low), (1, high), (-1, high))
            ]

        self.loft(mat, ring(x - depth / 2), ring(x + depth / 2))

    def bar(self, mat, a, b, width, depth=None):
        # The ends of these braces meet solid elements, so only sides are needed.
        d = np.subtract(b, a)
        d = d / np.linalg.norm(d)
        side = np.array([-d[1], d[0], 0.0]) if abs(d[2]) < 0.99999 else np.array([1.0, 0, 0])
        side /= np.linalg.norm(side)
        upper = np.cross(d, side) * ((depth or width) / 2)
        side *= width / 2
        rim = np.array([-side - upper, side - upper, side + upper, upper - side])
        self.loft(mat, rim + a, rim + b, caps=False)

    def slab(self, mat, x0, x1, y, width, z0, z1, thickness):
        def cross(x, z):
            return [
                (x, y + dy * width / 2, h)
                for dy, h in ((-1, z - thickness), (1, z - thickness), (1, z), (-1, z))
            ]

        self.loft(mat, cross(x0, z0), cross(x1, z1), caps=False)


def stone_tower(m, x):
    """Tapered granite base, twin pointed openings, mouldings and saddle housings."""
    for low, high, depth, width, material in [
        (-1, 4, 18, 42.7, "foundation"),
        (4, 31, 16, 41.5, "masonry"),
        (31, 32, 17.3, 42.2, "cornice"),
        (32, 34, 16, 41, "masonry"),
        (75, 81, 15.4, 40, "masonry"),
        (81, 82, 16, 41, "cornice"),
        (82, 83, 15, 40, "masonry"),
    ]:
        m.box(material, x, 0, depth, width, low, high)
    # Short projecting courses break up the long untextured side elevations.
    for z in (8, 15, 22, 29):
        m.box("foundation", x, 0, 16.15, 41.65, z, z + 0.23)
    for y in (-16.7, 0, 16.7):
        width = 6.6 if y else 5.8
        m.box("masonry", x, y, 15.4, width, 34, 75)
        m.box("cornice", x, y, 16, width + 0.55, 55, 56)
        m.box("cornice", x, y, 15.9, width + 0.3, 83, 84.3)
    for center in (-8.15, 8.15):
        # Fill the spandrels above a pair of rising Gothic arch curves.
        for sign in (-1, 1):
            line = [
                (center + sign * dy, z)
                for dy, z in ((5.25, 56), (5, 60), (4.25, 64), (3, 67.5), (1.5, 70), (0, 72))
            ]
            for (y0, z0), (y1, z1) in itertools.pairwise(line):
                outline = [(y0, z0), (y1, z1), (y1, 75), (y0, 75)]
                if y1 < y0:
                    outline.reverse()
                m.loft(
                    "masonry",
                    [(x - 7.7, y, z) for y, z in outline],
                    [(x + 7.7, y, z) for y, z in outline],
                )
                for face in (x - 7.8, x + 7.8):
                    m.bar("cornice", (face, y0, z0), (face, y1, z1), 0.65, 0.88)
    m.bar("steel", (x, 0, 84), (x, 0, 92), 0.23)


def steel_tower(m, x):
    """Manhattan Bridge steel bents, portal, lattice trusses and finials."""
    m.box("foundation", x, 0, 12, 44, -1, 6)
    m.box("masonry", x, 0, 11.5, 43, 6, 8)
    for side in (-1, 1):
        y = side * 17.2
        m.box("blue", x, y, 5.3, 3.8, 8, 99)
        for face in (x - 2.6, x + 2.6):
            for edge in (y - 1.8, y + 1.8):
                m.box("steel", face, edge, 0.5, 0.5, 8, 99)
        for z in (28, 46, 73, 87, 98):
            m.box("blue", x, y, 6.4, 4.8, z, z + 1)
        m.box("blue", x, y, 5.8, 4, 99, 101.5)
        m.box("steel", x, y, 3, 2.4, 101.5, 102.4)
        m.bar("steel", (x, y, 102.4), (x, y, 106), 0.4)
    for z in (9, 30, 45, 74, 86, 97.5):
        m.box("blue", x, 0, 4.6, 34, z, z + 1.8)
    for face in (x - 1.9, x + 1.9):
        for bottom, top in ((10, 30), (75, 86), (87, 97.5)):
            for y in (-16, 0):
                for u, v in ((bottom, top), (top, bottom)):
                    m.bar("blue", (face, y, u), (face, y + 16, v), 1, 0.95)
        arc = [(face, y, 74 - 13 * (y / 16) ** 4) for y in range(-16, 17, 2)]
        for a, b in itertools.pairwise(arc):
            m.bar("blue", a, b, 1.2, 1.2)
            if a[2] < 73:
                m.bar("steel", a, (face, a[1], 74), 0.52)


def generate(bridge, compact=False):
    m = Mesh()
    a, b = np.array([local(*p) for p in bridge.piers])
    midpoint = (a + b) / 2
    half = np.linalg.norm(b[:2] - a[:2]) / 2
    axis = (b[:2] - a[:2]) / (2 * half)
    basis = np.array([[axis[0], axis[1], 0], [-axis[1], axis[0], 0], [0, 0, 1]])
    anchor = half + bridge.side_span
    end_a, end_b = bridge.ends
    stone = bridge.masonry
    edge = bridge.width / 2
    paint = "brown" if stone else "blue"
    for x in (-half, half):
        (stone_tower if stone else steel_tower)(m, x)

    def elevation(x):
        # Smooth crown, declining side spans and two approaches meeting the map.
        d = abs(x)
        if d <= half:
            return 43.6 - 7.6 * (d / half) ** 2
        if d <= anchor:
            return 36 - 15 * (d - half) / bridge.side_span
        return 21 - 20.96 * (d - anchor) / (abs(end_a if x < 0 else end_b) - anchor)

    # Continuous road, separate promenade / upper decks, guardrails and trusses.
    knots = np.r_[end_a, -anchor, -half, np.linspace(-half, half, 11 if compact else 21)[1:], anchor, end_b]
    for x0, x1 in itertools.pairwise(knots):
        z0, z1 = elevation(x0), elevation(x1)
        m.slab("asphalt", x0, x1, 0, bridge.width, z0, z1, 2.45)
        approach = abs((x0 + x1) / 2) > anchor
        # The elevated tracks and promenade taper into the approach rather than
        # ending above the lower roadway. Their edges support the upper levels.
        h0 = (3.1 if stone else 7) if abs(x0) <= anchor else 0
        h1 = (3.1 if stone else 7) if abs(x1) <= anchor else 0
        for side in (-1, 1):
            y = side * (edge - 0.3)
            m.slab(paint, x0, x1, y, 0.6, z0 + 0.85, z1 + 0.85, 3.6)
            if not compact:
                m.slab("line", x0, x1, side * 3.5, 0.17, z0 + 0.045, z1 + 0.045, 0.055)
            if not stone:
                m.slab("asphalt", x0, x1, side * 10.6, 8, z0 + h0, z1 + h1, 1.1)
                m.slab(paint, x0, x1, side * 14.5, 0.6, z0 + h0 + 1, z1 + h1 + 1, 2.3)
                if not compact:
                    m.slab("line", x0, x1, side * 10.6, 0.16, z0 + h0 + 0.045, z1 + h1 + 0.045, 0.055)
            if not approach:
                height = 3.1 if stone else 6.4
                y = side * (12.6 if stone else 14.4)
                m.slab(paint, x0, x1, y, 0.5, z0 + height, z1 + height, 0.54)
                bays = np.linspace(x0, x1, round((x1 - x0) / (23 if compact else 10)) + 1)
                for j, (u, v) in enumerate(itertools.pairwise(bays)):
                    z_u = elevation(u) + (height if j % 2 else -0.7)
                    z_v = elevation(v) + (-0.7 if j % 2 else height)
                    m.bar(paint, (u, y, z_u), (v, y, z_v), 0.35)
        if stone:
            m.slab("masonry", x0, x1, 0, 4.5, z0 + h0, z1 + h1, 0.76)
            for y in (-2.1, 2.1):
                m.slab("brown", x0, x1, y, 0.25, z0 + h0 + 0.9, z1 + h1 + 0.9, 1.2)

    for end in bridge.ends:
        x = np.sign(end) * anchor
        m.box("foundation", x, 0, 40, bridge.width + 6, -0.8, 17)
        m.box("masonry", x, 0, 42, bridge.width + 7, 17, 18.7)
        for sign in (-1, 1):
            m.box("masonry", x, sign * edge, 40, 4.8, 18.7, 25)
        for u in np.linspace(x, end, round(abs(end - x) / 60) + 1)[1:-1]:
            if elevation(u) > 3:
                for y in (-edge * 0.65, edge * 0.65):
                    m.box("foundation", u, y, 4.5, 3, -0.8, elevation(u) - 2.4)
                height = (3.1 if stone else 7) * (end - u) / (end - x)
                for y in [0] if stone else [-10.6, 10.6]:
                    m.box(paint, u, y, 1, 1.35, elevation(u) - 0.1, elevation(u) + height - 0.04)

    # Four parabolic suspension cables, suspenders and Brooklyn's diagonal stays.
    # Use heavier-than-scale wires so their silhouette survives phone-sized views.
    cables = (-12.6, -2.5, 2.5, 12.6) if stone else (-15.7, -6.2, 6.2, 15.7)
    for y in cables[::3] if compact else cables:
        low = 48.7 if stone else 54.6
        high = bridge.saddle
        support = 2.9 if stone else 0
        for sign in (-1, 1):
            central = [(sign * half * t, y, low + (high - low) * t * t) for t in np.linspace(0, 1, 13 if compact else 24)]
            outer = [
                (sign * (half + t * bridge.side_span), y, high + (24 - high) * t - 34 * t * (1 - t))
                for t in np.linspace(0, 1, 13 if compact else 24)
            ]
            for span in (central, outer):
                for start, stop in itertools.pairwise(span):
                    m.bar("cable", start, stop, 0.70 if stone else 0.93)
                for top in span[1:-1]:
                    x = top[0]
                    m.bar("steel", (x, y, elevation(x) + support), top, 0.22)
            if stone and abs(y) > 10:
                for d in range(-140, 141, 28):
                    if d:
                        x = sign * (half + d)
                        m.bar("cable", (sign * half, y, 78), (x, y, elevation(x) + 3), 0.29)
        m.bar("steel", (0, y, elevation(0) + support), (0, y, low), 0.22)
    return m, midpoint, basis


def encode(bridge, folder, compact):
    mesh, center, basis = generate(bridge, compact)
    blob = bytearray()
    views, attrs, primitives, materials = [], [], [], []
    bounds = []

    def attribute(data, shape, kind, **extra):
        size = data.nbytes
        views.append(
            {
                "buffer": 0,
                "byteOffset": len(blob),
                "byteLength": size,
                "target": 34963 if shape == "SCALAR" else 34962,
            }
        )
        attrs.append(
            dict(bufferView=len(views) - 1, count=len(data), componentType=kind, type=shape, **extra)
        )
        blob.extend(data.tobytes())
        blob.extend(bytes(-size % 4))
        return len(attrs) - 1

    positions, colors = [], []
    for name, faces in mesh.faces.items():
        # Convert the right-handed local frame to glTF Y-up and compute flat normals.
        points = np.asarray(faces) @ basis + center
        bounds.append(points.reshape(-1, 3))
        pos = (points[:, :, [0, 2, 1]] * [1, 1, -1]).astype("<f4")
        normals = np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0])
        lengths = np.linalg.norm(normals, axis=1, keepdims=True)
        if np.min(lengths) < 1e-5:
            raise ValueError("Degenerate geometry")
        normals = np.repeat(normals / lengths, 4, axis=0)
        vertices = pos.reshape(-1, 3)
        if compact:
            # Bake diffuse daylight into vertex colors. The neutral sampler and
            # zero UVs match the photographed tiles' steelwork shader exactly.
            base = (np.array(list(bytes.fromhex(MATERIALS[name][0]))) / 255) ** 2.2
            sun = np.clip(normals @ [0.45, 0.72, 0.52], 0, 1)
            rgb = base * (0.54 + 0.63 * sun[:, None])
            colors.append(np.column_stack([np.clip(rgb, 0, 1), np.ones(len(rgb))]))
            positions.append(vertices)
            continue
        idx = (4 * np.arange(len(faces))[:, None] + [0, 1, 2, 0, 2, 3]).ravel()
        if len(vertices) >= 65535:
            raise ValueError("Bridge primitive exceeds 16 bit vertex budget")
        coords = attribute(
            vertices, "VEC3", 5126, min=vertices.min(0).tolist(), max=vertices.max(0).tolist()
        )
        normal = attribute(normals, "VEC3", 5126)
        indices = attribute(idx.astype("<u2"), "SCALAR", 5123)
        primitives.append(
            {
                "attributes": {"POSITION": coords, "NORMAL": normal},
                "indices": indices,
                "material": len(materials),
            }
        )
        color, metal, rough = MATERIALS[name]
        rgb = [(c / 255) ** 2.2 for c in bytes.fromhex(color)]
        materials.append(
            {
                "name": name,
                "pbrMetallicRoughness": {
                    "baseColorFactor": rgb + [1],
                    "metallicFactor": metal,
                    "roughnessFactor": rough,
                },
            }
        )
    if compact:
        vertices = np.vstack(positions)
        count = len(vertices)
        if count >= 65535:
            raise ValueError("Compact bridge must fit in one draw")
        xyz = attribute(vertices, "VEC3", 5126, min=vertices.min(0).tolist(), max=vertices.max(0).tolist())
        rgba = attribute(np.rint(np.vstack(colors) * 255).astype("u1"), "VEC4", 5121, normalized=True)
        uv = attribute(np.zeros((count, 2), dtype="<f4"), "VEC2", 5126)
        idx = (4 * np.arange(count // 4)[:, None] + [0, 1, 2, 0, 2, 3]).ravel()
        primitives.append({
            "attributes": {"POSITION": xyz, "COLOR_0": rgba, "TEXCOORD_0": uv},
            "indices": attribute(idx.astype("<u2"), "SCALAR", 5123), "material": 0,
        })
        materials.append({
            "name": "Bridge", "extensions": {"KHR_materials_unlit": {}},
            "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0},
        })
        from io import BytesIO
        from PIL import Image
        white = BytesIO()
        Image.new("RGB", (1, 1), "white").save(white, "PNG")
        data = white.getvalue()
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)})
        blob.extend(data)
        blob.extend(bytes(-len(blob) % 4))
    doc = {
        "asset": {"version": "2.0", "generator": "Flow Earth"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": bridge.name.title() + " Bridge"}],
        "meshes": [{"primitives": primitives}],
        "materials": materials,
        "buffers": [{"byteLength": len(blob)}],
        "bufferViews": views,
        "accessors": attrs,
    }
    if compact:
        doc.update(extensionsUsed=["KHR_materials_unlit"], textures=[{"source": 0}],
                   images=[{"bufferView": len(views)-1, "mimeType": "image/png"}])
    header = json.dumps(doc, separators=(",", ":")).encode("utf8")
    header += b" " * (-len(header) % 4)
    path = folder / (bridge.name + ".glb")
    with path.open("wb") as out:
        out.write(struct.pack("<4sII", b"glTF", 2, 28 + len(header) + len(blob)))
        out.write(struct.pack("<I4s", len(header), b"JSON") + header)
        out.write(struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    print(
        path.name,
        "triangles",
        sum(len(f) for f in mesh.faces.values()) * 2,
        "bytes",
        path.stat().st_size,
    )
    return np.vstack(bounds)


def volume(points):
    low, high = points.min(0) - 1, points.max(0) + 1
    return {"box": [*((low + high) / 2).tolist(), *np.diag((high - low) / 2).flatten().tolist()]}


def build(compact=False):
    folder = OUT / "compact" if compact else OUT
    folder.mkdir(exist_ok=True, parents=True)
    vertices = [encode(b, folder, compact) for b in BRIDGES]
    children = [
        {"boundingVolume": volume(points), "geometricError": 0, "content": {"uri": b.name + ".glb"}}
        for b, points in zip(BRIDGES, vertices)
    ]
    manifest = {
        "asset": {"version": "1.1"},
        "geometricError": 200,
        "root": {
            "boundingVolume": volume(np.vstack(vertices)),
            "geometricError": 200,
            "transform": ORIGIN.T.flatten().tolist(),
            "refine": "ADD",
            "children": children,
        },
    }
    (folder / "tileset.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compact", action="store_true")
    build(parser.parse_args().compact)
