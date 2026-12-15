"""Check every local 3D tile offline, including its compressed Draco streams."""
import gzip
import json
import struct

import DracoPy
import numpy as np

from build import DEST, cities


def inspect(path):
    glb = path.read_bytes()
    magic, version, length, meta_length, kind = struct.unpack_from('<4sIIII', glb)
    assert (magic, version, length, kind) == (b'glTF', 2, len(glb), 0x4E4F534A)
    obj = json.loads(glb[20:20 + meta_length])
    if obj.get('images'):
        assert all(sampler.get('minFilter') == 9987 for sampler in obj['samplers'])
    binary = glb[28 + meta_length:]
    assert len(binary) == obj['buffers'][0]['byteLength']
    triangles = 0
    for item in obj['meshes'][0]['primitives']:
        draco = item['extensions']['KHR_draco_mesh_compression']
        view = obj['bufferViews'][draco['bufferView']]
        start = view['byteOffset']
        decoded = DracoPy.decode(binary[start:start + view['byteLength']])
        assert decoded.faces.size == obj['accessors'][item['indices']]['count']
        assert decoded.faces.max() < len(decoded.points)
        assert np.isfinite(decoded.points).all()
        assert decoded.points[:, 1].min() >= -2
        assert decoded.points[:, 1].max() < 900
        assert np.abs(decoded.points[:, [0, 2]]).max() <= 1551
        triangles += len(decoded.faces)
        available = {a['unique_id']: a for a in decoded.attributes}
        for semantic, accessor in item['attributes'].items():
            stream = available[draco['attributes'][semantic]]
            assert stream['attribute_type'] == {'POSITION': 0, 'COLOR_0': 2, 'TEXCOORD_0': 3}[semantic]
            assert len(stream['data']) == obj['accessors'][accessor]['count']
    return triangles


def main():
    stats = json.loads((DEST / 'stats.json').read_text(encoding='utf8'))
    assert stats.keys() == cities().keys()
    count = 0
    for slug, city in cities().items():
        folder = DEST / slug
        entry = stats[slug]
        w, s, e, n = entry['bounds']
        assert w < city['lng'] < e and s < city['lat'] < n
        assert sum(entry[k] for k in ('height', 'floors', 'estimated')) == entry['buildings']
        with gzip.open(folder / 'outlines.json.gz', 'rt', encoding='utf8') as stream:
            outlines = json.load(stream)
        assert len(outlines['outlines']) >= entry['buildings'] > 0
        assert outlines['originLonLat'] == [city['lng'], city['lat']]
        del outlines
        root = json.loads((folder / 'tileset.json').read_text(encoding='utf8'))['root']
        paths = [folder / t['content']['uri'] for t in [root, *root['children']]]
        assert set(paths) == set(folder.glob('*.glb'))
        assert sum(p.stat().st_size for p in paths) == entry['bytes']
        assert sum(inspect(path) for path in paths) == entry['triangles']
        count += len(paths)
    print('Checked', count, 'GLB tiles in', len(stats), 'downtown scenes.')


if __name__ == '__main__':
    main()
