"""Recheck local US figures without retaining trip-level data in the repository.

Install duckdb, pyshp, pyproj and shapely outside the app. Pass a private cache
directory. City registers are revised over time. A mismatch requires review,
never automatic replacement of values presented in the guides.
"""
import argparse
import json
import urllib.parse
import urllib.request
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb
import pyproj
import shapefile
import shapely

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "src/features/cities/localMarkets/us.json").read_text(encoding="utf8"))
TLC = "https://d37ci6vzurychx.cloudfront.net"


def query(host, table, **options):
    params = urllib.parse.urlencode({"$" + k: v for k, v in options.items()})
    with urllib.request.urlopen(f"https://{host}/resource/{table}.json?{params}", timeout=120) as page:
        rows = json.load(page)
    if len(rows) >= int(options.get("limit", 1000)):
        raise ValueError("Check pagination")
    return rows


def verify(label, expected, actual):
    if actual != expected:
        raise ValueError(f"{label} now reports {actual}, published {expected}")


def nyc(directory):
    data = DATA["new-york"]
    for url, path in [
        (TLC + "/trip-data/yellow_tripdata_2025-12.parquet", directory / "yellow_dec2025.parquet"),
        (TLC + "/misc/taxi_zones.zip", directory / "zones.zip"),
    ]:
        if not path.exists():
            urllib.request.urlretrieve(url, path)
    inspections = directory / "nyc-food.json"
    if not inspections.exists():
        rows = query("data.cityofnewyork.us", "43nn-pn8j", select="camis,latitude,longitude",
                     where="inspection_date >= '2025-01-01' and inspection_date < '2026-01-01' "
                           "and latitude > 40 and longitude < 0",
                     group="camis,latitude,longitude", limit=50000)
        inspections.write_text(json.dumps(rows))
    records = json.loads(inspections.read_text())
    transform = pyproj.Transformer.from_crs(4326, 2263, always_xy=True)
    x, y = transform.transform([float(row["longitude"]) for row in records],
                               [float(row["latitude"]) for row in records])
    with duckdb.connect(config={"threads": 1}) as con:
        trips = con.execute("""
          SELECT DOLocationID, count(*), round(median(total_amount), 2)
          FROM read_parquet(?)
          WHERE tpep_pickup_datetime >= '2025-12-01' AND tpep_pickup_datetime < '2026-01-01'
            AND payment_type IN (1, 2) AND total_amount > 0 AND trip_distance > 0
          GROUP BY DOLocationID
        """, [str(directory / "yellow_dec2025.parquet")]).fetchall()
    by_zone = {zone: (count, amount) for zone, count, amount in trips}
    with shapefile.Reader(str(directory / "zones.zip")) as shape:
        zones = {row.record.LocationID: row.shape for row in shape.iterShapeRecords()}
    for index, (name, _, _, label) in enumerate(data["places"]):
        zone = int(label.split()[-1])
        area = shapely.geometry.shape(zones[zone].__geo_interface__)
        shapely.prepare(area)
        ids = {row["camis"] for row, inside in zip(records, shapely.contains_xy(area, x, y)) if inside}
        verify(name, tuple(data[k]["values"][index] for k in ("demand", "spending", "competition")),
               (*by_zone[zone], len(ids)))

    counters = directory / "cqsj-cfgu.json"
    if not counters.exists():
        counts = query("data.cityofnewyork.us", "cqsj-cfgu", select="loc,sept26_md,sept26_pm")
        counters.write_text(json.dumps(counts))
    by_id = {int(row["loc"]): row for row in json.loads(counters.read_text())}
    ids = [46, None, None, 53, 34, 14, 40, 28, 38]
    for series, field in zip(data["supplemental"][:2], ["sept26_md", "sept26_pm"]):
        verify(field, series["values"], [int(by_id[n][field]) if n else None for n in ids])


def sf(directory):
    import re
    data = DATA["san-francisco"]
    blocks = ["VALENCIA ST 600", "CHESTNUT ST 2100", "CLEMENT ST 500", "COLUMBUS AVE 500",
              "FILLMORE ST 2200", "CASTRO ST 400", "UNION ST 1900", "HAYES ST 400", "GRANT AVE 800"]
    verify("SF blocks", len(data["places"]), len(blocks))
    snapshot = directory / "sf.json"
    if not snapshot.exists():
        where = ("session_start_dt >= '2025-12-01' and session_start_dt < '2026-01-01' "
                 "and gross_paid_amt > 0 and street_block in ('" + "','".join(blocks) + "')")
        meter = query("data.sf.gov", "imvp-dq3v", select="street_block,meter_event_type,count(*),sum(gross_paid_amt)",
                      where=where, group="street_block,meter_event_type")
        places = query("data.sf.gov", "g8m3-pdis", select="ttxid,full_business_address", limit=50000,
                       where="location_start_date <= '2025-12-31' and (location_end_date IS NULL or "
                             "location_end_date > '2025-12-31') and self_reported_naics_code like '722%' "
                             "and city='San Francisco'")
        snapshot.write_text(json.dumps([places, meter]))
    places, meter = json.loads(snapshot.read_text())
    for index, block in enumerate(blocks):
        street, number = block.rsplit(" ", 1)
        pattern = re.compile(number[:-2] + r"[0-9]{2} " + re.escape(street) + r"\b")
        ids = {row["ttxid"] for row in places if pattern.match(row["full_business_address"].upper())}
        row, = [row for row in meter if row["meter_event_type"] == "NS" and row["street_block"] == block]
        verify(block, (data["demand"]["values"][index], Decimal(str(data["spending"]["values"][index])),
                       data["competition"]["values"][index]),
               (int(row["count"]), Decimal(row["sum_gross_paid_amt"]), len(ids)))

    taxes = directory / "sf-tax-q4-2025.json"
    if not taxes.exists():
        rows = query("data.sf.gov", "w6qv-daq5", select="area,amount", where="quarter='2025Q4'")
        taxes.write_text(json.dumps(rows))
    by_area = {row["area"]: float(row["amount"]) for row in json.loads(taxes.read_text())
               if "amount" in row and "area" in row}
    districts = ["Mission", "Marina", "Inner Richmond", "North Beach", "Pacific Heights",
                 "Castro-Upper Market", "Marina", "Hayes Valley", "Chinatown"]
    verify("Sales tax", data["supplemental"][1]["values"], [by_area[a] for a in districts])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, help="Optional local download cache outside the repo")
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        path = args.cache or Path(temp)
        if path.resolve().is_relative_to(ROOT):
            raise ValueError("Use a cache outside the repository")
        path.mkdir(exist_ok=True, parents=True)
        nyc(path)
        sf(path)
    print("Verified December taxi and parking series, food service counts, NYC pedestrians and SF sales tax.")
