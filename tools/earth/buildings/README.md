# NYC pilot · 3D building tiles

The homepage can load [the checked-in 3D Tiles 1.1 manifest](../../../public/earth/nyc/buildings/tileset.json)
directly from the application origin. No API key or Python runtime is needed for deployment.

## Refresh the pilot

Prepare the [NYC aerial tiles](../../../public/earth/nyc/aerial/credits.txt) first.
The exporter reads XYZ JPEGs at zoom 18 from `public/earth/nyc/aerial/`.
Use Python 3.12 or newer in an isolated environment. From the repository root, run

```sh
python -m pip install numpy==2.3.5 shapely==2.2.0 mapbox-earcut==2.1.0 pillow==13.0.0
python tools/earth/buildings/build.py ../flow-nyc-buildings.json
python tools/earth/buildings/build.py ../flow-nyc-buildings.json --compact
node --experimental-strip-types --test tests/nycBuildingTiles.test.mjs
```

Use the same snapshot for both profiles. The compact export uses an eight-by-eight district grid, 896 px skyline and 512 px district roof atlas limits, and matching attribute layouts on all surfaces. It writes a second manifest in `public/earth/nyc/buildings/compact` with the same input digest and building count.

The JSON argument identifies a local cache. A missing file triggers a paginated
request to [NYC OTI's BUILDING dataset](https://data.cityofnewyork.us/resource/5zhs-2jue).
Use a new filename for a fresh snapshot. The manifest records its SHA-256 digest.
Keep the cache's modification time intact because the exporter uses its UTC date
in [the public credits](../../../public/earth/nyc/buildings/credits.txt).
Run the export offline with an existing cache. Review updated dates, geometry,
file sizes and usage terms before shipping.

## Model limits

- The query selects footprints contained in the pilot bounds from 74.022° W to 73.985° W and 40.697° N to 40.7215° N. Buildings that cross the perimeter may be omitted.
- The December 15, 2026 snapshot contains 4,205 records. Retaining buildings and garages with a positive measured roof height leaves 4,171. See [NYC's field definitions](https://github.com/CityOfNewYork/nyc-geo-metadata/blob/main/Metadata/Metadata_BuildingFootprints.md) and [open data release guidance](https://www.nyc.gov/content/dam/nycgov/opendata/downloads/open-data-coordinators/NYC_OpenData_TechnicalStandardsManual.pdf#page=6).
- The exporter simplifies outlines at 0.000002° tolerance, triangulates courtyards and roofs, and maps packed crops of the 2024 aerial survey onto the roofs. Building footprints represent exterior outlines. Upper-level setbacks, façade materials and window positions are approximate. Ground elevation is zero on WGS84 with a one-metre skirt to hide seams.
- [One World Trade Center](https://www.som.com/projects/one-world-trade-center/) has a custom faceted model, metal crown and 1,776-foot spire tip. The other buildings use extruded outlines. Street façades are procedural. The pilot uses no historic municipal 3D meshes.
- The root GLB includes structures at least 95 metres tall. Sixteen additive tiles group the smaller structures by centroid so the renderer can discard distant blocks. glTF vertices use Y-up local metres and an east-north-up to ECEF transform in the manifest. Geographic bounding regions are in radians.
- A full export occupies approximately 8.84 MB, including 0.91 MB for the initial skyline. The checked-in export passed the Khronos glTF Validator for all 17 GLBs. The Node tests check the aggregate file budget, self-contained meshes, texture coordinates and WGS84 placement of the spire.
