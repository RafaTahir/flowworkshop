"""Build the city-guide stills and silent eight-second photographic camera moves.

Install numpy, Pillow, opencv-python-headless, numba, and onnxruntime offline or
in a build environment. Supply ffmpeg and the Apache-2.0 Depth Anything V2 Small
FP32 ONNX graph. No model or renderer is shipped to the browser.

Pinned model (save as model-fp32.onnx):
https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model.onnx

python scripts/render-city-photography.py --model model-fp32.onnx --ffmpeg ffmpeg \
    --sources ./original-photos --output ./public/cities/flyovers new-york

Save the original referenced by each manifest entry as CITY.jpg. The build
checks its SHA-256. A pinhole camera projects the source pixels as soft,
depth-ordered point splats. The short baseline limits newly exposed surfaces
in these single-view scenes.
"""

import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from time import sleep

import cv2
from numba import njit
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / 'src/features/cities/cityPhotography.json'
MODEL_SHA256 = 'afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c'
FPS, SECONDS = 20, 8
VARIANTS = {
    'desktop': (1152, 720, 200 * 1024, 1536 * 1024, '1330k'),
    'mobile': (640, 500, 120 * 1024, 750 * 1024, '635k'),
}


def crop_reference(image, width, height, framing):
    cx, cy, fraction = framing
    aspect = width / height
    cropped_width = min(image.width, image.height * aspect) * fraction
    cropped_height = cropped_width / aspect
    x = min(max(0, cx * image.width - cropped_width / 2), image.width - cropped_width)
    y = min(max(0, cy * image.height - cropped_height / 2), image.height - cropped_height)
    box = (x, y, x + cropped_width, y + cropped_height)
    return np.asarray(image.resize((width, height), Image.Resampling.LANCZOS, box=box))


def inverse_depth(image, session):
    height, width, _ = image.shape
    # Depth Anything V2 expects RGB, ImageNet normalization and 14-pixel patches.
    model_height = 518
    model_width = round(width / height * model_height / 14) * 14
    small = Image.fromarray(image).resize((model_width, model_height), Image.Resampling.BICUBIC)
    rgb = np.asarray(small, np.float32) / 255.0
    mean = np.array([.485, .456, .406], np.float32)
    std = np.array([.229, .224, .225], np.float32)
    tensor = np.ascontiguousarray(((rgb - mean) / std).transpose(2, 0, 1)[None])
    prediction = session.run(['predicted_depth'], {'pixel_values': tensor})[0][0]
    low, high = np.percentile(prediction, [.5, 98])
    if not np.isfinite(prediction).all() or high <= low:
        raise ValueError('The model returned an invalid relative depth field')
    depth = np.clip((prediction - low) / (high - low), 0, 1).astype(np.float32)
    depth = cv2.resize(depth, (width, height), interpolation=cv2.INTER_LINEAR)
    # Guide the depth edges with the actual picture so thin towers and roofs
    # don't drag the sky when the camera passes them.
    luma = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    window = (9, 9)
    avg = cv2.blur(luma, window)
    avg_depth = cv2.blur(depth, window)
    covariance = cv2.blur(luma * depth, window) - avg * avg_depth
    variance = cv2.blur(luma * luma, window) - avg * avg
    slope = covariance / (variance + .0015)
    refined = cv2.blur(slope, window) * luma + cv2.blur(avg_depth - slope * avg, window)
    return np.clip(refined, 0, 1)


@njit(cache=True)
def project_splats(depth, progress, direction, weights):
    """Return source texture coordinates for the foremost soft splats per pixel."""
    height, width = depth.shape
    cx, cy = (width - 1) / 2, (height - 1) / 2
    grid = np.zeros((height, width, 3), np.float32)
    nearest = np.full((height, width), -1.0, np.float32)
    # An off-axis move, slightly converged on the middle distance. Camera
    # translation varies by inverse depth; the reference-plane shift is common.
    travel_x = width * .030 * progress * direction
    travel_y = height * -.007 * progress
    for y in range(height):
        for x in range(width):
            inverse_z = .14 + .86 * depth[y, x]
            perspective = 1.0 / (1.0 - .043 * progress * inverse_z)
            px = cx + ((x - cx) - travel_x * inverse_z) * perspective + travel_x * .40
            py = cy + ((y - cy) - travel_y * inverse_z) * perspective + travel_y * .40
            x0, y0 = math.floor(px), math.floor(py)
            for yy in (y0, y0 + 1):
                if yy < 0 or yy >= height:
                    continue
                wy = weights[min(255, int(abs(py - yy) * 255))]
                for xx in (x0, x0 + 1):
                    if xx < 0 or xx >= width:
                        continue
                    weight = wy * weights[min(255, int(abs(px - xx) * 255))]
                    if weight <= 0:
                        continue
                    previous = nearest[yy, xx]
                    if inverse_z < previous - .045:
                        continue
                    if inverse_z > previous + .045:
                        grid[yy, xx, :] = 0.0
                    nearest[yy, xx] = max(previous, inverse_z)
                    grid[yy, xx, 0] += weight * x
                    grid[yy, xx, 1] += weight * y
                    grid[yy, xx, 2] += weight
    mapping = np.zeros((height, width, 2), np.float32)
    for y in range(height):
        for x in range(width):
            total = grid[y, x, 2]
            if total > 0:
                mapping[y, x, 0] = grid[y, x, 0] / total
                mapping[y, x, 1] = grid[y, x, 1] / total
    # Newly visible slivers have no corresponding source pixels. Extend the
    # distant surface at their boundary instead of smearing a closer silhouette.
    for y in range(height):
        x = 0
        while x < width:
            if nearest[y, x] >= 0:
                x += 1
                continue
            start = x
            while x < width and nearest[y, x] < 0:
                x += 1
            left, right = start - 1, x
            if left < 0 and right >= width:
                for xx in range(start, x):
                    mapping[y, xx, 0], mapping[y, xx, 1] = xx, y
                continue
            far = left if right >= width or (left >= 0 and nearest[y, left] < nearest[y, right]) else right
            for xx in range(start, x):
                mapping[y, xx] = mapping[y, far]
    return mapping


def render_variant(photo, entry, variant, output, name, session, ffmpeg):
    width, height, poster_budget, video_budget, bitrate = VARIANTS[variant]
    padding = round(width * .018)
    pad_y = round(height * .018)
    image = crop_reference(photo, width + 2 * padding, height + 2 * pad_y, entry['framing'][variant])
    depth = inverse_depth(image, session)
    # Single-view depth can separate a thin cable from the sky inconsistently.
    # A broader depth field keeps the camera displacement continuous there;
    # image colors still come from the full-resolution original photograph.
    smooth = entry.get('smoothDepth', 0) * width
    if smooth:
        depth = cv2.GaussianBlur(depth, (0, 0), sigmaX=smooth)
    # Very fine spires against the sky cannot support a wide baseline from one
    # exposure. Compress depth around the convergence plane for those views.
    relief = entry.get('relief', 1.0)
    depth = .34 + (depth - .34) * relief
    crop = np.s_[pad_y:pad_y + height, padding:padding + width]
    poster = Image.fromarray(image[crop])
    poster_file = output / f'{name}-{variant}.webp'
    for quality in range(88, 46, -3):
        poster.save(poster_file, quality=quality, method=6)
        if poster_file.stat().st_size <= poster_budget:
            break
    if poster_file.stat().st_size > poster_budget:
        raise ValueError(f'Poster exceeds its budget: {poster_file}')
    video_file = output / f'{name}-{variant}.mp4'
    command = [ffmpeg, '-hide_banner', '-loglevel', 'error', '-y',
               '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s:v', f'{width}x{height}',
               '-r', str(FPS), '-i', 'pipe:0', '-an', '-c:v', 'libx264',
               '-threads', '2', '-preset', 'medium', '-crf', '20', '-maxrate', bitrate,
               '-bufsize', bitrate, '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
               str(video_file)]
    weights = np.exp(-.5 * (np.linspace(0, 1, 256) / .48) ** 2).astype(np.float32)
    weights -= weights[-1]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as writer:
        for frame in range(FPS * SECONDS):
            if frame == 0:
                rgb = image
            else:
                t = frame / (FPS * SECONDS - 1)
                eased = t * t * (3 - 2 * t)
                uv = project_splats(depth, eased, entry['direction'], weights)
                rgb = cv2.remap(image, uv, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            writer.stdin.write(np.ascontiguousarray(rgb[crop]).tobytes())
        writer.stdin.close()
        if writer.wait():
            raise RuntimeError(f'FFmpeg failed for {video_file}')
    if video_file.stat().st_size > video_budget:
        raise ValueError(f'Clip exceeds its budget: {video_file}')
    print(f'{name} {variant}: {poster_file.stat().st_size:,} B poster, {video_file.stat().st_size:,} B clip', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cities', nargs='+')
    parser.add_argument('--model', type=Path, required=True)
    parser.add_argument('--sources', type=Path, required=True)
    parser.add_argument('--output', type=Path, default=ROOT / 'public/cities/flyovers')
    parser.add_argument('--ffmpeg', default='ffmpeg')
    args = parser.parse_args()
    if sha256(args.model.read_bytes()).hexdigest() != MODEL_SHA256:
        parser.error('Expected Depth Anything V2 Small FP32 at revision 4472b7362082ad9968fee890ca0f1e5aca36b93d')
    entries = json.loads(MANIFEST.read_text(encoding='utf-8'))
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(args.model), options, providers=['CPUExecutionProvider'])
    cv2.setNumThreads(2)
    args.output.mkdir(parents=True, exist_ok=True)
    for city in args.cities:
        entry = entries[city]
        original = args.sources / f'{city}.jpg'
        if sha256(original.read_bytes()).hexdigest() != entry['sha256']:
            raise ValueError(f'Unexpected reference photograph for {city}')
        with Image.open(original) as source:
            photo = ImageOps.exif_transpose(source).convert('RGB')
        with TemporaryDirectory(dir=args.output) as staging:
            staged = Path(staging)
            for variant in VARIANTS:
                render_variant(photo, entry, variant, staged, city, session, args.ffmpeg)
            for asset in staged.iterdir():
                # Windows file indexing and local preview reads may momentarily
                # hold a destination open without delete sharing.
                for attempt in range(12):
                    try:
                        asset.replace(args.output / asset.name)
                        break
                    except PermissionError:
                        if attempt == 11:
                            raise
                        sleep(.5)


if __name__ == '__main__':
    main()
