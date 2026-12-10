"""Build the city-guide stills and silent eight-second photographic camera loops.

Install numpy, Pillow, opencv-python-headless, and onnxruntime offline or
in a build environment. Supply ffmpeg and the Apache-2.0 Depth Anything V2 Small
FP32 ONNX graph. No model or renderer is shipped to the browser.

Pinned model (save as model-fp32.onnx):
https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model.onnx

python scripts/render-city-photography.py --model model-fp32.onnx --ffmpeg ffmpeg \
    --sources ./original-photos --output ./public/cities/flyovers new-york

Save the original referenced by each manifest entry as CITY.jpg. The build
checks its SHA-256. The camera travels around a short, closed orbit through
a smoothed depth field. A backward warp samples the original photograph on
every frame so thin structures retain their edges throughout the orbit.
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
    cropped_height = min(image.height, cropped_width / aspect)
    x = min(max(0, cx * image.width - cropped_width / 2), image.width - cropped_width)
    y = min(max(0, cy * image.height - cropped_height / 2), image.height - cropped_height)
    box = (x, y, min(image.width, x + cropped_width), min(image.height, y + cropped_height))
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


def camera_pose(frame, width, height, direction, pan_arc=0, rise=.018):
    # Sample one period without a duplicate end frame. The sine component
    # gives frame zero a nonzero velocity and the same tangent after wrapping.
    angle = math.tau * (frame % (FPS * SECONDS)) / (FPS * SECONDS)
    sweep = math.sin(angle)
    arc = 1 - math.cos(angle)
    # An off-center landmark can sweep toward the open part of the picture.
    lateral_sweep = .025 if pan_arc else .044
    pan_x = width * (lateral_sweep * sweep + pan_arc * arc) * direction
    pan_y = height * (.012 * sweep - rise * arc)
    zoom = 1 + .024 * arc + .009 * sweep
    travel_x = width * .068 * sweep * direction
    travel_y = height * .026 * arc
    travel_z = .06 * arc
    return pan_x, pan_y, zoom, travel_x, travel_y, travel_z


def project_photo(image, depth, coordinates, pose):
    """Invert the pinhole projection on a continuous relative-depth surface."""
    x, y = coordinates
    height, width = image.shape[:2]
    cx, cy = (width - 1) / 2, (height - 1) / 2
    pan_x, pan_y, zoom, travel_x, travel_y, travel_z = pose
    plane_x = (x - cx - pan_x) / zoom
    plane_y = (y - cy - pan_y) / zoom
    base_x, base_y = cx + plane_x, cy + plane_y
    shift_x, shift_y = travel_x - plane_x * travel_z, travel_y - plane_y * travel_z
    map_x, map_y = base_x, base_y
    # The bounded, smoothed depth varies slowly over each move. Iterate in
    # source coordinates to keep the projection free of holes and edge fills.
    for _ in range(4):
        local_depth = cv2.remap(depth, map_x, map_y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        map_x = base_x + shift_x * local_depth
        map_y = base_y + shift_y * local_depth
    if map_x.min() < 1 or map_x.max() >= width - 2 or map_y.min() < 1 or map_y.max() >= height - 2:
        raise ValueError('Camera moved beyond the source photo overscan')
    return cv2.remap(image, map_x, map_y, cv2.INTER_CUBIC)


def render_variant(photo, entry, variant, output, name, session, ffmpeg):
    width, height, poster_budget, video_budget, bitrate = VARIANTS[variant]
    pan_arc = entry.get('panArc', 0)
    padding = round(width * (.082 + pan_arc * .35))
    pad_y = round(height * .066)
    image = crop_reference(photo, width + 2 * padding, height + 2 * pad_y, entry['framing'][variant])
    depth = inverse_depth(image, session)
    # Single-view depth can separate a thin cable from the sky inconsistently.
    # A broader depth field keeps the camera displacement continuous there;
    # image colors still come from the full-resolution original photograph.
    smooth = max(.018, entry.get('smoothDepth', 0)) * width
    depth = cv2.GaussianBlur(depth, (0, 0), sigmaX=smooth)
    # Very fine spires against the sky cannot support a wide baseline from one
    # exposure. Compress depth around the convergence plane for those views.
    relief = entry.get('relief', .4)
    depth = (depth - .34) * relief
    # The main arc rises. A tighter photo can use some of its spare top
    # margin to retain a landmark’s tip while keeping the bottom protected.
    left = padding - round(width * pan_arc * .32 * entry['direction'])
    top = pad_y - round(height * entry.get('headroom', 0))
    if top < 1 or top + height >= image.shape[0] or left < 1 or left + width >= image.shape[1]:
        raise ValueError(f'Camera headroom exceeds the source crop for {name}')
    crop = np.s_[top:top + height, left:left + width]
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
    coordinates = np.meshgrid(
        np.arange(left, left + width, dtype=np.float32),
        np.arange(top, top + height, dtype=np.float32),
    )
    rise = entry.get('rise', .018)
    with subprocess.Popen(command, stdin=subprocess.PIPE) as writer:
        for frame in range(FPS * SECONDS):
            if frame == 0:
                rgb = image[crop]
            else:
                pose = camera_pose(frame, width, height, entry['direction'], pan_arc, rise)
                rgb = project_photo(image, depth, coordinates, pose)
            writer.stdin.write(np.ascontiguousarray(rgb).tobytes())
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
    parser.add_argument('--manifest', type=Path, default=MANIFEST)
    parser.add_argument('--output', type=Path, default=ROOT / 'public/cities/flyovers')
    parser.add_argument('--ffmpeg', default='ffmpeg')
    args = parser.parse_args()
    if sha256(args.model.read_bytes()).hexdigest() != MODEL_SHA256:
        parser.error('Expected Depth Anything V2 Small FP32 at revision 4472b7362082ad9968fee890ca0f1e5aca36b93d')
    entries = json.loads(args.manifest.read_text(encoding='utf-8'))
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(args.model), options, providers=['CPUExecutionProvider'])
    cv2.setNumThreads(1)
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
