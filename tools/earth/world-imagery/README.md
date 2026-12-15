# Flow Earth · city satellite layers

The 23 destinations outside New York each have two local WebPs. Each is a
transparent, geographic WGS84 rectangle for the Cesium single-image provider.
The order in [layers.json](../../../public/earth/world-imagery/layers.json)
puts the metropolitan imagery below the downtown detail.

| Layer | Approximate sampling | Approximate area | Dimensions |
| --- | --- | --- | --- |
| Metropolitan | 80 m | 76.8 × 76.8 km | 960 × 960 px |
| Downtown | 10 m | 9.6 × 9.6 km | 960 × 960 px |

[Source IDs](sources.json) identify the 2025 Copernicus Sentinel-2 Level-2A
items in the [Planetary Computer catalog](https://planetarycomputer.microsoft.com/dataset/sentinel-2-l2a).
The first source supplies the downtown layer. Adjacent swaths complete the
wider view, with the first scene having priority in overlaps. Ho Chi Minh
City uses June and November scenes because the city straddles two orbits.
The imagery includes some clouds, shadows and different acquisition dates.
It does not resolve individual façades. New York uses its separate imagery
and building pipelines.

The local build retrieves only the necessary crops through the catalog's
public data API. It requests true-color pixels in EPSG:4326 with bilinear
reprojection. Dubai uses the visible B04, B03 and B02 bands over a wider
display range to retain detail in bright sand. The build preserves source
no-data transparency and feathers the edges to blend with the layer below.
No browser API key or off-origin runtime tile request is required.

## Verify offline or rebuild

Python 3.12 with NumPy 2.3.5 and Pillow 13.0.0 with WebP support is sufficient.
Run these commands from the repository root in an isolated environment.

```sh
python -m pip install numpy==2.3.5 pillow==13.0.0
python tools/earth/world-imagery/build.py --check
```

The offline check decodes every image, tests the footprint metadata and
credits, checks interior coverage and edge transparency, and rejects blank
layers. To regenerate the assets, specify a source cache outside the repo.
Each missing source crop will be downloaded once. A partial refresh assumes
the remaining images already exist.

```sh
python tools/earth/world-imagery/build.py ../flow-world-cache
python tools/earth/world-imagery/build.py ../flow-world-cache --cities paris tokyo --jobs 1
```

When updating the selected scenes, review both tiers for cloud cover,
swath seams and the position of known features. Keep the generated
[attribution](../../../public/earth/world-imagery/credits.txt) and the
[Copernicus legal notice](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice)
accessible from the globe. If the acquisition year changes, update the
notice and dates in the generator as well.
