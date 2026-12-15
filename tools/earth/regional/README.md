# Flow Earth imagery

## Regional approaches outside New York

Run `python tools/earth/regional/approaches.py ../nasa-approach-cache` to regenerate the other 23 Blue Marble regions with the packages below. It streams 1,344px windows from NASA's July 2004 topographic and bathymetric JPEGs and fades the perimeter. Omit the argument to verify existing files offline. The following [metropolitan and downtown satellite layers](../world-imagery/README.md) load as the camera approaches.

## Global and New York

The app reads `public/earth/regional/layers.json` in drawing order. All URLs
resolve to local WebP tiles. The build uses Python 3.12 with GDAL supplied by
rasterio. Run these commands from the repository root in a virtual environment.

```sh
python -m pip install -r tools/earth/regional/requirements.txt
python tools/earth/regional/build.py --check
```

To rebuild, run `python tools/earth/regional/build.py ../flow-earth-cache`.
Use a fresh external cache. Allow 1 GB of local disk and internet access for
two NASA JPEGs and two Sentinel-2C cloud-optimized GeoTIFFs. This is a local
preprocessing step. Vercel only needs the generated assets and credits.

| Layer | Scheme | Levels | Source |
| --- | --- | --- | --- |
| world | Geographic | 0–4 | NASA 21,600 × 10,800 |
| northeast | Geographic | 5–6 | NASA 21,600 × 21,600 tile B1 |
| metro | Web Mercator | 8–10 | Sentinel-2C 18TWL and 18TWK at 80 m |
| manhattan | Web Mercator | 11–13 | Sentinel-2C 18TWL at 10 m |

Each tile is 512 × 512 pixels with a northwest origin. The geographic grid
starts at two columns and one row. The Web Mercator grid starts at one
column and one row. The change of grid accounts for the skipped level 7.
Layer bounds are west, south, east, north in degrees. Regional edges and
gaps in satellite coverage fade to the underlying layers.

The local check decodes every expected tile, verifies dimensions, rejects
extra tiles within a layer and checks Cesium’s four-tile initial limit.
After changing coverage, rerun the check and inspect the transition at the
Hudson and East River waterfronts. Update `public/earth/regional/credits.txt`
when changing source scenes.
