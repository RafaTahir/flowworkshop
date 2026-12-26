"""Pack percapto's CC BY 4.0 Saint-Jacques Tower from Zenodo 10342309.

The only accepted input is the original self-contained GLB. No network
or model inference at build time. See public/earth/scans/saint-jacques.
"""

import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
import struct
import subprocess

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SOURCE = 'a5976f046fd672fe08fbcfc24d24f0a58803b896eec1e89bd4ce9bed6ae7f287'
# Preserve UV seams and weight texture coordinates during edge collapse.
# meshoptimizer 1.3.0 is already installed in the Flow dependency tree.
SIMPLIFY = """
import { MeshoptSimplifier as mesh } from 'meshoptimizer';
import { readFileSync } from 'node:fs';
await mesh.ready;
const input = readFileSync(0);
const count = input.readUInt32LE(0);
const positions = new Float32Array(input.buffer, input.byteOffset + 4, count * 5);
const indices = new Uint32Array(input.buffer, input.byteOffset + 4 + count*20, (input.length - 4 - count*20)/4);
const uv = new Float32Array(count*2);
for (let i=0; i<count; i++) {
  uv[2*i] = positions[5*i+3];
  uv[2*i+1] = positions[5*i+4];
}
const [result] = mesh.simplifyWithAttributes(indices, positions, 5, uv, 2, [1,1], null, 82000*3, .004, []);
process.stdout.write(Buffer.from(result.buffer, result.byteOffset, result.byteLength));
"""


def extract(data):
    if hashlib.sha256(data).hexdigest() != SOURCE:
        raise ValueError('Expected original Zenodo tower GLB')
    size, = struct.unpack_from('<I', data, 12)
    model = json.loads(data[20:20+size])
    start = 28 + size

    def accessor(index):
        a = model['accessors'][index]
        view = model['bufferViews'][a['bufferView']]
        dtype = {5126: '<f4', 5125: '<u4'}[a['componentType']]
        n = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]
        offset = start + view.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.ndarray((a['count'], n), dtype, data, offset, strides=(view.get('byteStride', n*4), 4))

    parts, faces = [], []
    count = 0
    for mesh in model['meshes']:
        primitive, = mesh['primitives']
        pos = accessor(primitive['attributes']['POSITION'])
        uv = accessor(primitive['attributes']['TEXCOORD_0'])
        faces.append(accessor(primitive['indices']).ravel() + count)
        count += len(pos)
        parts.append(np.hstack([pos, uv]))
    # Share only identical position-UV pairs. Preserve distinct islands.
    points, remap = np.unique(np.vstack(parts), axis=0, return_inverse=True)
    indices = remap.ravel()[np.concatenate(faces)].astype('<u4')
    # Source node flips Y and Z. Convert Y-up glTF to Z-up, recenter for
    # the viewer. These are model units, with no assumed survey scale.
    points[:, :3] = (points[:, :3] + [10, 0, -4.5])[:, [0, 2, 1]] * [1, 1, -1]
    image = model['bufferViews'][model['images'][0]['bufferView']]
    offset = start + image['byteOffset']
    photo = Image.open(io.BytesIO(data[offset:offset+image['byteLength']]))
    return points, indices, photo


def pack(vertices, indices, target):
    used, mapped = np.unique(indices, return_inverse=True)
    payload = np.rint(vertices[used] * [100, 100, 100, 65535, 65535]).astype('<u2').tobytes()
    header = struct.pack('<4sII', b'FTM1', len(used), len(mapped))
    raw = header + payload + bytes(-len(payload) % 4) + mapped.astype('<u4').tobytes()
    target.write_bytes(gzip.compress(raw, compresslevel=7, mtime=0))
    print(target.name, 'vertices', len(used), 'triangles', len(mapped)//3, 'bytes', target.stat().st_size)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--output', type=Path, default=ROOT / 'public/earth/scans/saint-jacques')
    args = parser.parse_args()
    points, indices, photo = extract(args.source.read_bytes())
    stream = struct.pack('<I', len(points)) + points.astype('<f4').tobytes() + indices.tobytes()
    result = subprocess.run(['node', '--input-type=module', '-e', SIMPLIFY], input=stream,
                            stdout=subprocess.PIPE, check=True, cwd=ROOT)
    mobile = np.frombuffer(result.stdout, dtype='<u4')
    if len(mobile) != 245997:
        raise ValueError('Unexpected simplifier output. Use meshoptimizer 1.3.0.')
    args.output.mkdir(exist_ok=True, parents=True)
    pack(points, mobile, args.output / 'mobile-v1.bin')
    pack(points, indices, args.output / 'detail-v1.bin')
    photo.save(args.output / 'tower-v1.webp', 'WEBP', quality=94, method=5)


if __name__ == '__main__':
    main()
