# Buildings across New York's five boroughs

This layer fills the city around [the Lower Manhattan pilot](../buildings/README.md). No remote service, API key or Python runtime is required by the browser.

## Rebuild

From the repo root use Python 3.12+ in a virtual environment and Node 22.13+. First [prepare the NYC citywide aerial tiles](../aerial/README.md), including zoom 14 for the five boroughs and zoom 16 for each of the five added district stops. Then run

```sh
python -m pip install numpy==2.3.5 mapbox-earcut==2.1.0 pillow==13.0.0 shapely==2.2.0
python tools/earth/boroughs/fetch.py ../flow-nyc-cache
python tools/earth/boroughs/mesh.py ../flow-nyc-cache
python tools/earth/boroughs/package.py ../flow-nyc-cache
node --experimental-strip-types tools/earth/boroughs/check.mjs
```

Set `FLOW_GLTF_VALIDATOR` to an installed Khronos `gltf-validator` package path to add glTF validation for each arrival cell and the tallest and densest cells. The default verifier expands **every** cell through the production decoder, checks its glTF structure, indices, maximum roof height and destination coverage, and enforces the 75 MB budget.

The fetcher requests OTI's published [BUILDING layer](https://www.arcgis.com/home/item.html?id=870bf69e8a8044aea4488e564c0b4010) in 2,000-object-ID intervals, respects the service's record ceiling and checks the source edit date before and after the export. The cache contains the original responses and a list of the IDs contained entirely in the pilot boundary. Reuse this cache for offline builds by starting with `mesh.py`. For a new snapshot, build with a fresh external cache, refresh the pilot from the same edition, and replace stale cell files when updating the checked-in dataset. The compiler checks the total records, ordered and unique object IDs, origin and scale, and reserved pilot count. A digest of the source page contents is in the public manifest.

## How the cells work

- The December 13, 2026 source edition has 1,081,300 building and garage records with positive roof heights. A spatial query checks which 4,171 are already rendered by the pilot. The remaining 1,077,129 records are assigned once by geographic location. Borough counts in the index use the first digit of the source BIN. Buildings straddling the pilot perimeter stay in the new layer.
- ArcGIS returns delta-encoded projected coordinates at 0.16 m Web Mercator spacing, approximately 12 cm on the ground. The exporter restores the outlines, normalizes winding, triangulates roofs including courtyard holes and converts OTI roof heights from feet to decimetres. Each local cell spans about 1.36 km. Tangent-frame scaling uses WGS84 at the cell center. A one-metre skirt covers small curvature differences. Ground altitude is approximate.
- Each binary cell starts with a four-byte little-endian compressed length, followed by gzip geometry and a JPEG crop of NYC Orthos 2024. The geometry uses unsigned little-endian 16-bit words. Per polygon it stores vertex count, roof index count and height, followed by projected x/y pairs relative to the cell center with a bias of 16,384. The high bit of x closes a ring. Roof indices are local to that polygon. The same Web Mercator coordinates drive roof texture sampling.
- [The loader](../../../src/components/boroughBuildings.ts) selects nearby visible blocks, caps simultaneous requests and vertex memory, cancels stale fetches and releases distant models. A [worker](../../../src/components/boroughBlocks.worker.ts) expands each visible cell into an unlit glTF model with repeated masonry or glass textures. The walls, windows, shading and roof geometry are visual approximations. Survey gaps use neutral roof material.
- [The credits](../../../public/earth/boroughs/credits.txt) include the data sources, NYC Open Data release guidance, photography attribution and reuse terms.
