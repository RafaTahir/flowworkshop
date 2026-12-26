"""Create compact landmark Gaussian grids from licensed photography and relative depth."""
import argparse
import gzip
import hashlib
from io import BytesIO
import json
import math
from pathlib import Path
import struct

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[3]
MODEL = 'afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c'
DEST = ROOT / 'public/earth/scans/landmarks'
MANIFEST = Path(__file__).with_name('sources.json')


def depth(rgb, session):
    w, h = rgb.size
    # Keep both dimensions aligned to the ViT patch grid.
    fit = math.sqrt(145000 / (w * h))
    size = tuple(round(side * fit / 14) * 14 for side in (w, h))
    small = np.asarray(rgb.resize(size, Image.Resampling.BICUBIC), dtype='f') / 255
    value = (small - np.array([.485, .456, .406], 'f')) / np.array([.229, .224, .225], 'f')
    tensor = np.ascontiguousarray(value.transpose(2, 0, 1)[None])
    inverse = session.run(['predicted_depth'], {'pixel_values': tensor})[0][0]
    near, far = np.percentile(inverse, [99, 1])
    if not np.isfinite(inverse).all() or near <= far:
        raise ValueError('Degenerate depth estimate')
    field = Image.fromarray(((inverse - far) / (near - far)).astype('f')).resize((w, h), Image.Resampling.BILINEAR)
    return np.rint(np.clip(np.asarray(field), 0, 1) * 255).astype('u1')


def encode(path, session):
    with Image.open(path) as raw:
        raw.draft('RGB', (1100, 1100))
        rgb = ImageOps.exif_transpose(raw).convert('RGB')
    scale = min(1, math.sqrt(510000 / (rgb.width * rgb.height)))
    w, h = [max(2, round(s * scale / 2) * 2) for s in rgb.size]
    rgb = rgb.resize((w, h), Image.Resampling.LANCZOS)
    # A regular perspective lattice encodes X/Y and the two tangent radii
    # implicitly. The same grid supports a half-resolution level on phones.
    disparity = depth(rgb, session)
    colour = BytesIO()
    rgb.save(colour, 'WEBP', quality=89, method=4)
    webp = colour.getvalue()
    header = struct.pack('<4sHHI', b'FGS1', w, h, len(webp))
    return header + webp + gzip.compress(disparity.tobytes(), compresslevel=5, mtime=0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('--output', type=Path, default=DEST)
    parser.add_argument('--ids', nargs='+')
    parser.add_argument('--skip-existing', action='store_true')
    args = parser.parse_args()
    model = args.work / 'depth.onnx'
    if hashlib.sha256(model.read_bytes()).hexdigest() != MODEL:
        raise ValueError('Wrong depth model')
    settings = ort.SessionOptions()
    settings.intra_op_num_threads = 2
    settings.inter_op_num_threads = 1
    session = ort.InferenceSession(str(model), settings, providers=['CPUExecutionProvider'])
    args.output.mkdir(exist_ok=True, parents=True)
    sources = json.loads(MANIFEST.read_text(encoding='utf-8'))
    for key in (args.ids or sources):
        sample = sources[key]
        folder = 'london' if sample['city'] == 'london' and key != 'london' else 'originals'
        source = ROOT / sample['file'] if 'file' in sample else args.work / folder / (key + '.jpg')
        target = args.output / (key + '.bin')
        if args.skip_existing and target.exists():
            continue
        if hashlib.sha256(source.read_bytes()).hexdigest() != sample['sha256']:
            raise ValueError('Unexpected source for ' + key)
        data = encode(source, session)
        target.write_bytes(data)
        print(key, len(data), flush=True)


if __name__ == '__main__':
    main()
