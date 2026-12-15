"""Compress local facade and roof geometry as glTF / Draco inside 3D Tiles."""
from functools import lru_cache
from importlib.util import module_from_spec, spec_from_file_location
from io import BytesIO
import json
import math
from pathlib import Path
import struct

import DracoPy
import mapbox_earcut
import numpy as np
from PIL import Image, ImageEnhance
from shapely.geometry.polygon import orient

# Reuse the New York renderer's materials and its outward-facing wall builder.
spec = spec_from_file_location('nyc', Path(__file__).parents[1] / 'buildings' / 'build.py')
nyc = module_from_spec(spec)
spec.loader.exec_module(nyc)
Mesh = nyc.Mesh
SAMPLER = {'wrapS': 10497, 'wrapT': 10497, 'minFilter': 9987, 'magFilter': 9729}


@lru_cache(maxsize=2)
def windows(glass):
    # Repeated tiny panes shimmer at district scale. Soften the highest
    # contrast features and request trilinear filtering through the mip chain.
    with Image.open(BytesIO(nyc.windows(glass))) as image:
        texture = ImageEnhance.Contrast(image).enhance(.84 if glass else .75)
        return nyc.encode(texture, optimize=True)


def transform(lon, lat):
    """Return the WGS84 tangent-plane frame and metres per degree at the target."""
    lon, lat = np.radians([lon, lat])
    sl, cl, sp, cp = np.sin(lon), np.cos(lon), np.sin(lat), np.cos(lat)
    n = nyc.A / np.sqrt(1 - nyc.E2 * sp**2)
    m = n * (1 - nyc.E2) / (1 - nyc.E2 * sp**2)
    frame = [
        -sl, cl, 0, 0,
        -cl * sp, -sl * sp, cp, 0,
        cl * cp, sl * cp, sp, 0,
        n * cp * cl, n * cp * sl, n * (1 - nyc.E2) * sp, 1,
    ]
    return frame, np.array([n * cp, m]) * math.pi / 180


GLASS = [(142, 165, 186), (152, 175, 188), (123, 150, 166), (123, 151, 160),
         (163, 179, 186), (165, 170, 179), (140, 162, 177)]
STONE = [(202, 193, 175), (185, 178, 164), (210, 202, 188), (175, 163, 144),
         (195, 193, 188), (169, 160, 143), (202, 190, 163), (157, 150, 145)]
BRICK = [(161, 116, 95), (165, 128, 106), (178, 130, 101), (151, 108, 91)]
ROOF = [(145, 140, 135), (128, 130, 132), (165, 164, 156), (182, 182, 176),
        (109, 113, 117), (189, 186, 175), (126, 124, 119)]
TILED = [(151, 98, 79), (156, 103, 84), (154, 108, 97), (173, 136, 105)]
SLATE = [(107, 114, 122), (121, 127, 136), (94, 101, 110), (143, 149, 154)]


def roof(mesh, rings, z, rgb):
    vertices = np.vstack(rings)
    faces = mapbox_earcut.triangulate_float64(vertices, np.cumsum([len(r) for r in rings], dtype=np.uint32))
    if faces.size:
        mesh.add([(x, y, z) for x, y in vertices], [rgb] * len(vertices),
                 [(0, 0)] * len(vertices), [int(i) for i in faces])


def building(meshes, polygon, lo, hi, color_id, material, slug):
    poly = orient(polygon, sign=1)
    rings = [np.array(r.coords[:-1]) for r in [poly.exterior, *poly.interiors]]
    glass = material == 'glass' or hi > 75 and material not in ('brick', 'stone')
    brick = material == 'brick' or slug in ('london', 'berlin', 'toronto', 'sydney') and hi < 40 and color_id % 3
    palette = GLASS if glass else BRICK if brick else STONE
    color = palette[color_id % len(palette)]
    for ring in rings:
        meshes[0 if glass else 1].band(ring, lo, hi, color, glass)
    palette = ROOF
    if hi < 40 and slug in ('paris', 'london', 'berlin'):
        palette = SLATE
    elif hi < 25 and slug in ('ho-chi-minh-city', 'jakarta', 'sao-paulo', 'manila', 'mexico-city') and color_id % 3:
        palette = TILED
    roof(meshes[2], rings, hi, palette[color_id // 19 % len(palette)])


def bundle(meshes, output):
    """Write quantized triangles with indexed UVs, unlit materials and baked shading."""
    data = bytearray()
    primitives, buffers, accessors, images, textures, materials = [], [], [], [], [], []
    triangles = 0

    def append(buffer):
        buffers.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(buffer)})
        data.extend(buffer)
        data.extend(bytes(-len(data) % 4))
        return len(buffers) - 1

    def accessor(dtype, kind, count, **kw):
        accessors.append({'componentType': dtype, 'type': kind, 'count': count, **kw})
        return len(accessors) - 1

    lo, hi = np.array([np.inf] * 3), np.array([-np.inf] * 3)
    for i, mesh in enumerate(meshes):
        if not mesh.indices:
            continue
        enu = np.asarray(mesh.positions, dtype=float)
        lo, hi = np.minimum(lo, enu.min(axis=0)), np.maximum(hi, enu.max(axis=0))
        # Correct for the curvature of the ellipsoid on the small tangent plane.
        enu[:, 2] -= (enu[:, 0]**2 + enu[:, 1]**2) / (2 * nyc.A)
        positions = enu[:, [0, 2, 1]] * [1, 1, -1]
        rgb = np.rint(np.power(np.asarray(mesh.colors) / 255., 2.2) * 255)
        rgba = np.column_stack((rgb, np.full(len(rgb), 255))).astype('u1')
        indices = np.asarray(mesh.indices, dtype='<u4').reshape(-1, 3)
        uv = np.asarray(mesh.uv, dtype=float) if i < 2 else None
        draco = DracoPy.encode(positions, indices, quantization_bits=16, compression_level=7,
                               colors=rgba, tex_coord=uv, tex_coord_quantization_bits=14)
        # Draco may reorder or split vertices. Derive accessor counts, bounds
        # and unique IDs from the decoded stream rather than assuming them.
        decoded = DracoPy.decode(draco)
        verts = decoded.points
        ids = {a['attribute_type']: a['unique_id'] for a in decoded.attributes}
        attrs = {
            'POSITION': accessor(5126, 'VEC3', len(verts), min=verts.min(axis=0).tolist(), max=verts.max(axis=0).tolist()),
            'COLOR_0': accessor(5121, 'VEC4', len(verts), normalized=True),
        }
        bindings = {'POSITION': ids[0], 'COLOR_0': ids[2]}
        pbr = {'metallicFactor': 0, 'roughnessFactor': 1}
        if i < 2:
            attrs['TEXCOORD_0'] = accessor(5126, 'VEC2', len(verts))
            bindings['TEXCOORD_0'] = ids[3]
            textures.append({'source': len(images), 'sampler': 0})
            images.append({'bufferView': append(windows(i == 0)), 'mimeType': 'image/png'})
            pbr['baseColorTexture'] = {'index': len(textures) - 1}
        materials.append({'name': ('Glazing', 'Masonry', 'Roof and trim')[i], 'pbrMetallicRoughness': pbr,
                          'extensions': {'KHR_materials_unlit': {}}})
        faces = decoded.faces
        triangles += len(faces)
        primitives.append({
            'attributes': attrs, 'indices': accessor(5123 if len(verts) < 65536 else 5125, 'SCALAR', faces.size),
            'material': len(materials) - 1,
            'extensions': {'KHR_draco_mesh_compression': {'bufferView': append(draco), 'attributes': bindings}},
        })

    model = {
        'asset': {'version': '2.0', 'generator': 'Flow Earth',
                  'copyright': '© OpenStreetMap contributors, Overture Maps Foundation (ODbL 1.0)'},
        'extensionsUsed': ['KHR_draco_mesh_compression', 'KHR_materials_unlit'],
        'extensionsRequired': ['KHR_draco_mesh_compression'],
        'buffers': [{'byteLength': len(data)}], 'bufferViews': buffers, 'accessors': accessors,
        'materials': materials, 'meshes': [{'primitives': primitives}], 'nodes': [{'mesh': 0}],
        'scenes': [{'nodes': [0]}], 'scene': 0,
    }
    if images:
        model.update({'textures': textures, 'images': images, 'samplers': [SAMPLER]})
    doc = json.dumps(model, separators=(',', ':')).encode('utf8')
    doc += b' ' * (-len(doc) % 4)
    length = 28 + len(data) + len(doc)
    with output.open('wb') as file:
        file.write(struct.pack('<4sIIII', b'glTF', 2, length, len(doc), 0x4E4F534A))
        file.write(doc)
        file.write(struct.pack('<II', len(data), 0x004E4942))
        file.write(data)
    return triangles, lo, hi
