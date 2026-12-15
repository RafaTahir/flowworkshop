"""Intermediate Blue Marble approach views before Sentinel detail takes over."""
import json
from pathlib import Path
import sys

import numpy as np
import rasterio
from PIL import Image
from rasterio.windows import Window

from build import NORTHEAST, ROOT, download, edge_blend

OUTPUT = ROOT / "public/earth/approaches"
SIZE = 1344
PPD = 240  # 21,600 source pixels cover 90 degrees
TARGETS = json.loads((ROOT / "src/data/earthDestinations.json").read_text(encoding="utf8"))
CITIES = [name for name in TARGETS if name not in {
    "new-york", "midtown", "bronx", "queens", "brooklyn", "staten-island"
}]


def generate(cache):
    OUTPUT.mkdir(parents=True, exist_ok=True)
    chips, manifest = {}, []
    for city in CITIES:
        point = TARGETS[city]
        x = round((180 + point["lng"]) * PPD) - SIZE // 2
        y = round((90 - point["lat"]) * PPD) - SIZE // 2
        chips[city] = (x, y, Image.new("RGB", (SIZE, SIZE)))
        bounds = [x / PPD - 180, 90 - (y+SIZE) / PPD, (x+SIZE) / PPD - 180, 90 - y / PPD]
        manifest.append(dict(city=city, id="approach-" + city, bounds=bounds,
                             tier="approach", url="/earth/approaches/" + city + ".webp"))
    for row in range(2):
        for col, name in enumerate("ABCD"):
            left, top = col * 21600, row * 21600
            regions = []
            for x, y, chip in chips.values():
                l, t = max(x, left), max(y, top)
                w, h = min(x+SIZE, left+21600) - l, min(y+SIZE, top+21600) - t
                if w > 0 and h > 0:
                    regions.append((t-top, l-left, w, h, chip, (l-x, t-y)))
            if not regions:
                continue
            key = name + str(row + 1)
            print("Reading", key, len(regions), "windows", flush=True)
            src = download(cache, key + ".jpg", NORTHEAST.replace("B1.jpg", key + ".jpg"))
            with rasterio.Env(GDAL_CACHEMAX=60000000), rasterio.open(src) as ds:
                assert ds.shape == (21600, 21600)
                for t, l, w, h, chip, offset in sorted(regions, key=lambda r: r[0]):
                    data = ds.read(window=Window(l, t, w, h))
                    chip.paste(Image.fromarray(data.transpose(1, 2, 0)), offset)
    alpha = edge_blend(np.arange(SIZE), np.arange(SIZE), SIZE, SIZE, 144)
    for name, (_, _, image) in chips.items():
        assert image.getbbox() == (0, 0, SIZE, SIZE)
        image.putalpha(alpha)
        image.save(OUTPUT / (name + ".webp"), "WEBP", quality=72, method=4)
    (OUTPUT / "layers.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        generate(Path(sys.argv[1]))
    assert len(json.loads((OUTPUT / "layers.json").read_bytes())) == len(CITIES)
    for city in CITIES:
        with Image.open(OUTPUT / (city + ".webp")) as img:
            img.load()
            assert img.size == (SIZE, SIZE) and img.getpixel((SIZE // 2, SIZE // 2))[3] == 255
    print("Verified", len(CITIES), "regional approaches.")
