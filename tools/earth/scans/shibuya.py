"""Convert PASCO's Shibuya aerial photogrammetry to indexed, textured WebGL data.

Input is the CC BY 4.0 Size M archive from https://3dcel.com/opendata/.
Attribution and changes are described in public/earth/credits.html#shibuya.
No image-derived height estimates are used.
"""

import argparse
import gzip
import hashlib
from pathlib import Path
import struct
from zipfile import ZipFile

import numpy as np
from PIL import Image

SOURCE = '14b05f10a0035393388376f5fb96be58a9b2cf353b36360f594a6e3e7a175d5e'
DEST = Path(__file__).resolve().parents[3] / 'public/earth/scans/shibuya'
# Projected easting, northing and height in metres, Japan Plane Rectangular IX.
# Subtract the local street datum and retain the original relative elevations.
CENTRE = np.array([-12021.38, -37768.57, 15.20])
RADIUS = 186


def decode(z, tile):
    obj = 'SizeM/Tile_173078_LD_' + tile + '_L18'
    lines = z.read(obj + '.obj').splitlines()

    def rows(prefix, width):
        values = b' '.join(s[len(prefix):] for s in lines if s.startswith(prefix))
        return np.fromstring(values, sep=' ').reshape(-1, width)

    xyz = rows(b'v ', 3) - CENTRE
    uv = rows(b'vt ', 2)
    faces = b' '.join(s[2:] for s in lines if s.startswith(b'f '))
    corners = np.fromstring(faces.replace(b'/', b' '), sep=' ', dtype='i').reshape(-1, 3, 3) - 1
    if not np.array_equal(corners[:, :, 0], corners[:, :, 1]) or len(xyz) != len(uv):
        raise ValueError('Unexpected PASCO vertex layout')
    faces = corners[:, :, 0]
    inside = np.linalg.norm(xyz[faces, :2].mean(axis=1), axis=1) < RADIUS
    selection, indices = np.unique(faces[inside].ravel(), return_inverse=True)
    return xyz[selection], uv[selection], indices.ravel(), obj + '_0.jpg'


def overview(vertices, faces, texture, output):
    """Orthographic projection of the same mesh into a small globe tile."""
    edge = 768
    # Use pixel centres and a top-down z buffer. No interpolated surface
    # outside the mesh. The transparent fringe lets the existing map show.
    points = vertices[:, :3].view('<i2').astype(float) / 100
    points[:, :2] = (points[:, :2] * [1, -1] / 360 + .5) * edge - .5
    uv = vertices[:, 3:].astype(float) * (texture.width - 1) / 65535
    depth = np.full((edge, edge), -np.inf)
    atlas = np.asarray(texture)
    pixels = np.zeros((edge, edge, 4), dtype='uint8')
    for tri in faces.reshape(-1, 3):
        p = points[tri]
        (x, y, _), (bx, by, _), (cx, cy, _) = p
        left, top = np.maximum(0, np.ceil(p[:, :2].min(axis=0)).astype(int))
        right, bottom = np.minimum(edge - 1, np.floor(p[:, :2].max(axis=0)).astype(int))
        area = (bx-x)*(cy-y) - (by-y)*(cx-x)
        if left > right or top > bottom or abs(area) < 1e-8:
            continue
        rows, cols = np.ogrid[top:bottom+1, left:right+1]
        b = ((cols-x)*(cy-y) - (rows-y)*(cx-x)) / area
        c = ((rows-y)*(bx-x) - (cols-x)*(by-y)) / area
        a = 1 - b - c
        z = a*p[0, 2] + b*p[1, 2] + c*p[2, 2]
        r, s = np.nonzero((a >= 0) & (b >= 0) & (c >= 0) & (z > depth[rows, cols]))
        if not len(r):
            continue
        weights = np.column_stack((a[r, s], b[r, s], c[r, s]))
        u, v = np.rint(weights @ uv[tri]).astype(int).T
        depth[r+top, s+left] = z[r, s]
        pixels[r+top, s+left, :3] = atlas[v, u]
    axis = ((np.arange(edge) + .5) / edge - .5) * 360
    fade = np.clip((178 - np.hypot(axis, axis[:, None])) / 38, 0, 1)
    pixels[:, :, 3] = np.rint(255 * np.isfinite(depth) * fade)
    Image.fromarray(pixels).save(output / 'approach-v1.webp', 'WEBP', quality=81)


def compile_scene(archive, output):
    with archive.open('rb') as handle:
        if hashlib.file_digest(handle, 'sha256').hexdigest() != SOURCE:
            raise ValueError('Expected the original PASCO Size M archive')
    vertices, indices, names = [], [], []
    count = 0
    output.mkdir(exist_ok=True, parents=True)
    with ZipFile(archive) as z:
        for i, tile in enumerate(['011_017', '011_018', '012_017', '012_018']):
            xyz, uv, faces, name = decode(z, tile)
            names.append(name)
            # OBJ has a bottom-left origin. Browser-decoded WebP uses top-left.
            uv[:, 1] = 1 - uv[:, 1]
            uv = (uv + [i % 2, i // 2]) / 2
            if abs(xyz).max() >= 327 or np.any((uv < 0) | (uv > 1)):
                raise ValueError('Position or UV outside storage range')
            data = np.empty((len(xyz), 5), dtype='<u2')
            data[:, :3] = np.rint(xyz * 100).astype('<i2').view('<u2')
            data[:, 3:] = np.rint(uv * 65535).astype('<u2')
            vertices.append(data)
            indices.append(faces + count)
            count += len(xyz)
        faces = np.concatenate(indices).astype('<u4')
        head = struct.pack('<4sII', b'FTM1', count, len(faces))
        packed = np.concatenate(vertices)
        positions = packed.tobytes()
        raw = head + positions + bytes(-len(positions) % 4) + faces.tobytes()
        size = gzip.compress(raw, compresslevel=7, mtime=0)
        (output / 'crossing-v1.bin').write_bytes(size)
        print('Vertices', count, 'triangles', len(faces) // 3, 'geometry bytes', len(size), flush=True)
        for name, edge, quality in [('mobile', 2048, 82), ('detail', 4096, 84)]:
            half = edge // 2
            atlas = Image.new('RGB', (edge, edge))
            for i, tile in enumerate(names):
                with Image.open(z.open(tile)) as texture:
                    atlas.paste(texture.resize((half, half), Image.Resampling.LANCZOS),
                                (i % 2 * half, i // 2 * half))
            target = output / (name + '-v1.webp')
            atlas.save(target, 'WEBP', quality=quality, method=4)
            print(name, target.stat().st_size, flush=True)
            if name == 'detail':
                overview(packed, faces, atlas, output)
            del atlas


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('--output', type=Path, default=DEST)
    args = parser.parse_args()
    compile_scene(args.archive, args.output)
