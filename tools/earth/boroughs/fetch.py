"""Freeze the public NYC OTI building layer in bounded 2,000-record pages."""

import argparse
import gzip
import json
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

URL = "https://services6.arcgis.com/yG5s3afENB5iO9fj/arcgis/rest/services/BUILDING_view/FeatureServer/0"
WHERE = "FEATURE_CODE IN (2100,5110) AND HEIGHT_ROOF>0"
PAGE = 2000
GRID = {
    "mode": "view",
    "originPosition": "lowerLeft",
    "tolerance": 0.16,
    "extent": {
        "xmin": -8266300,
        "ymin": 4938600,
        "xmax": -8204100,
        "ymax": 4999900,
        "spatialReference": {"wkid": 3857},
    },
}


def request(fields=None):
    url = URL + "?f=json" if fields is None else URL + "/query?" + urlencode({"f": "json", **fields})
    for attempt in range(6):
        try:
            req = Request(
                url, headers={"User-Agent": "Flow geographic study/1.0", "Accept-Encoding": "gzip"}
            )
            with urlopen(req, timeout=40) as r:
                body = r.read()
            zipped = body[:2] == b"\x1f\x8b"
            data = json.loads(gzip.decompress(body) if zipped else body)
            if "error" in data:
                raise RuntimeError(data["error"])
            return data, body if zipped else gzip.compress(body, compresslevel=2, mtime=0)
        except Exception:
            if attempt == 5:
                raise
            time.sleep(2**attempt)


def fetch(cache: Path, workers: int):
    cache.mkdir(parents=True, exist_ok=True)
    meta = request()[0]
    snapshot = meta["editingInfo"]["lastEditDate"]
    count = request({"where": WHERE, "returnCountOnly": "true"})[0]["count"]
    stat = [
        {"statisticType": "max", "onStatisticField": "OBJECTID", "outStatisticFieldName": "max_oid"}
    ]
    last = request({"where": WHERE, "outStatistics": json.dumps(stat)})[0]["features"][0]["attributes"][
        "max_oid"
    ]
    info = {"snapshot": snapshot, "count": count, "last": last, "grid": GRID, "page": PAGE}
    manifest = cache / "manifest.json"
    if manifest.exists() and json.loads(manifest.read_text()) != info:
        raise ValueError("Source changed. Choose an empty cache.")
    manifest.write_text(json.dumps(info))
    print(f"{count:,} records as of {datetime.fromtimestamp(snapshot / 1000, UTC)}")
    pilot = cache / "pilot.json"
    if not pilot.exists():
        result = request(
            {
                "where": WHERE,
                "geometry": "-74.022,40.697,-73.985,40.7215",
                "geometryType": "esriGeometryEnvelope",
                "inSR": 4326,
                "spatialRel": "esriSpatialRelContains",
                "returnIdsOnly": "true",
            }
        )[0]
        pilot.write_text(json.dumps(sorted(result["objectIds"])))

    def page(first):
        target = cache / f"{first}.json.gz"
        if target.is_file():
            return target.stat().st_size
        data, zipped = request(
            {
                "where": f"{WHERE} AND OBJECTID >= {first} AND OBJECTID < {first + PAGE}",
                "outFields": "OBJECTID,BIN,HEIGHT_ROOF",
                "quantizationParameters": json.dumps(GRID),
                "orderByFields": "OBJECTID",
                "resultRecordCount": PAGE,
            }
        )
        if data.get("exceededTransferLimit") or "features" not in data:
            raise ValueError(f"Incomplete page {first}")
        part = target.with_suffix(".part")
        part.write_bytes(zipped)
        part.replace(target)
        time.sleep(0.15)
        return len(zipped)

    total = 0
    with ThreadPoolExecutor(max_workers=workers) as executor:
        for i, size in enumerate(executor.map(page, range(1, last + 1, PAGE)), 1):
            total += size
            if i % 20 == 0:
                print(f"{i} pages, {total:,} bytes", flush=True)
    if request()[0]["editingInfo"]["lastEditDate"] != snapshot:
        raise ValueError("Source changed during export, fetch a fresh snapshot.")
    print(f"Download complete, {total:,} bytes.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    parser.add_argument("--workers", type=int, choices=range(1, 5), default=3)
    args = parser.parse_args()
    fetch(args.cache, args.workers)
