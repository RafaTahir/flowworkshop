"""Pack David Fletcher's CC BY 4.0 Artillery Passage scan for a short walk.

Read the SOG v2 data buffers at the pinned revision. The two outputs are real
anisotropic Gaussians, not images. No app code, audio or SH palettes are used.
"""
import argparse
import gzip
import json
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image

REV = '8a140e75fb64043b9fa334eae2bc8230727cbdf8'
BASE = f'https://raw.githubusercontent.com/willeastcott/splat-walk/{REV}/public/scene/'
DEST = Path(__file__).resolve().parents[3] / 'public' / 'earth' / 'scans'
EYE = np.array([2.35, -2.38, -9.2], dtype='f')
WALK = 5.5
TRI = np.triu_indices(3)


def load(root, index):
    path = root / ('0_' + str(index))
    meta = json.loads((path / 'meta.json').read_text())
    assert meta['version'] == 2
    count = meta['count']

    def table(name):
        with Image.open(path / (name + '.webp')) as img:
            raw = np.asarray(img)
            return raw.reshape(-1, raw.shape[2])[:count]

    low = table('means_l')[:, :3].astype('f')
    high = table('means_u')[:, :3].astype('f')
    a, b = [np.array(meta['means'][key], 'f') for key in ('mins', 'maxs')]
    log_xyz = a + (low + high * 256) * ((b - a) / 65535)
    xyz = np.sign(log_xyz) * np.expm1(abs(log_xyz)) - EYE
    del low, high, log_xyz
    # In the capture frame +y points down and +z runs along the lane.
    # Exclude outliers and data behind the first camera position.
    x, y, z = xyz.T
    color = table('sh0')
    keep = ((z > .05) & (z < 63) & (abs(x) < np.minimum(26, 1 + 3.7*z))
            & (y > -24) & (y < 4) & (color[:, 3] > 3))
    if not keep.any():
        return
    xyz = xyz[keep]
    sh = color[keep]
    rgb = .5 + .28209479 * np.array(meta['sh0']['codebook'], 'f')[sh[:, :3]]
    opacity = sh[:, 3].astype('f') / 255
    sizes = np.exp(np.array(meta['scales']['codebook'], 'f')[table('scales')[keep, :3]])
    # Reconstruct each quaternion's missing largest component (SOG v2).
    packed = table('quats')[keep]
    unit = (packed[:, :3].astype('f') / 255 - .5) * np.sqrt(np.float32(2))
    largest = np.sqrt(np.maximum(0, 1 - (unit**2).sum(1)))
    q = np.empty((len(xyz), 4), dtype='f')
    assert np.all(packed[:, 3] >= 252)
    for i in range(4):
        rows = packed[:, 3] == 252 + i
        q[rows] = np.insert(unit[rows], i, largest[rows], axis=1)
    w, x, y, z = q.T
    rot = np.array([
        [1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
        [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
        [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]
    ]).transpose(2, 0, 1)
    transform = rot * np.minimum(sizes, 1.5)[:, None, :]
    cov = np.einsum('nij,nkj->nik', transform, transform)
    yield np.column_stack([xyz, cov[:, TRI[0], TRI[1]], rgb.clip(0, 1), opacity])


def area(cov):
    # Square root of the sum of principal 2x2 minors. Rotation invariant.
    a, b, c, d, e, f = cov.T
    return np.sqrt(np.maximum(1e-16, a*d + a*f + d*f - b*b - c*c - e*e))


def compress(source, spacing):
    xyz, cov = source[:, :3], source[:, 3:9]
    depth = np.maximum(0, xyz[:, 2] - WALK)
    # Voxel size grows with distance from the closest point on the route.
    # Log bins beyond the end give far walls more room without flattening
    # the near shop fronts. Store the centres and second moments in 3D.
    near = 2.0
    iz = (np.minimum(xyz[:, 2], WALK + near) / near +
          np.log(np.maximum(1, depth / near))) / spacing
    iz = np.floor(iz).astype('i')
    pitch = (near * spacing) * np.exp(np.maximum(0, (iz + .5)*spacing - (WALK/near + 1)))
    ix = np.floor(xyz[:, 0] / pitch).astype('i')
    iy = np.floor(xyz[:, 1] / pitch).astype('i')
    key = (iz.astype('int64') << 32) + ((ix + 32768).astype('int64') << 16) + iy + 32768
    _, group = np.unique(key, return_inverse=True)
    group = group.reshape(-1)
    # Accumulate moments with integrated opacity as the weight. A centroid
    # alone would erase sloped surfaces and create holes on the shop signs.
    weight = source[:, 12] * area(cov)
    mass = np.bincount(group, weight)

    def average(v):
        return (np.bincount(group, weight*v) / mass).astype('f')

    pos = np.array([average(v) for v in xyz.T]).T
    residual = xyz - pos[group]
    variance = np.array([average(cov[:, k] + residual[:, i]*residual[:, j])
                         for k, (i, j) in enumerate(zip(*TRI))]).T
    rgb = np.array([average(v) for v in source[:, 9:12].T]).T
    opacity = np.minimum(1, mass / area(variance))
    keep = opacity > .025
    order = np.flatnonzero(keep)[np.argsort(-pos[keep, 2])]
    # Each sample has three signed fixed-point positions, six f16 covariance
    # terms and four u8 colour/opacity values. Stride is 22 bytes.
    output = np.empty((len(order), 22), dtype='u1')
    output[:, :6] = np.ascontiguousarray(np.rint(pos[order] * [1024, 1024, 512]), dtype='<i2').view('u1').reshape(-1, 6)
    output[:, 6:18] = np.ascontiguousarray(variance[order]*256, dtype='<f2').view('u1').reshape(-1, 12)
    output[:, 18:] = np.rint(np.column_stack((rgb, opacity))[order] * 255).astype('u1')
    return output.tobytes()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='Directory for SOG source files outside the project')
    parser.add_argument('--fetch', action='store_true')
    parser.add_argument('--output', type=Path, default=DEST)
    args = parser.parse_args()
    if args.fetch:
        # The first chunk lies entirely behind the walking camera.
        for i in range(1, 5):
            for table in ['meta.json', 'means_l.webp', 'means_u.webp', 'quats.webp', 'sh0.webp', 'scales.webp']:
                file = f'0_{i}/{table}'
                path = args.cache / file
                if not path.exists():
                    path.parent.mkdir(exist_ok=True, parents=True)
                    with urlopen(BASE + file, timeout=60) as response:
                        path.write_bytes(response.read())
    cache = args.cache / 'artillery-v1.npy'
    if not cache.exists():
        parts = [rows for i in range(1, 5) for rows in load(args.cache, i)]
        np.save(cache, np.concatenate(parts))
        del parts
    samples = np.load(cache, mmap_mode='r')
    print('Source crop', len(samples), flush=True)
    args.output.mkdir(parents=True, exist_ok=True)
    # Prune exterior outliers. A narrow passage bounds the useful scan.
    # The opposite side of the block cannot be seen from the walking path.
    x, y, z = samples[:, :3].T
    samples = samples[(abs(x) < 5 + z*.14) & (y > -10 - z*.20) & (y < 2.7)]
    for name, step in [('mobile', .030), ('detail', .015)]:
        data = compress(samples, step)
        packed = gzip.compress(data, compresslevel=5, mtime=0)
        (args.output / f'artillery-{name}-v1.bin').write_bytes(packed)
        print(name, len(data)//22, len(packed), flush=True)


if __name__ == '__main__':
    main()
