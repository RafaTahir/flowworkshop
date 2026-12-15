# Downtown building tiles

The 23 scenes outside New York use [Overture Maps Buildings](https://docs.overturemaps.org/attribution/) from release 2026-11-18.0. Each scene covers a 3.1 km square centered on its [arrival](../../../src/data/earthDestinations.json). [Public attribution](../../../public/earth/world-buildings/credits.txt) accompanies the tiles and describes the ODbL downloads.

## Verify

Use a Python 3.12 virtual environment. From the repository root, run

```sh
python -m pip install -r tools/earth/world-buildings/requirements.txt
python tools/earth/world-buildings/check.py
```

The check decodes every Draco stream, compares indices and attributes to glTF accessors, checks geographic bounds and confirms inventory totals. Cesium loads the bundled local Draco decoder.

## Rebuild

```sh
python tools/earth/world-buildings/build.py ../flow-overture-2026-11-18 --fetch
python tools/earth/world-buildings/build.py ../flow-overture-2026-11-18 --city london
```

The first invocation uses HTTP byte ranges from Overture's [PMTiles archive](https://docs.overturemaps.org/examples/overture-tiles/). It caches 154 zoom-14 source tiles outside the project and exports independent 3D Tiles. The viewer does not connect to Overture. The second invocation rebuilds one district offline from this cache. Keep the cache for reproducibility. If the pinned archive is retired, use an existing cache or verify a new release's attribution, zoom, properties and geographic coverage before refreshing. Start a new cache for each archive or zoom level.

## What the models represent

The exporter joins neighboring geometry by source identifier. It retains aboveground components, excludes very small polygons and sheds, and skips enclosing footprints where articulated parts are present. Buildings and building parts are counted as records. One structure can contain multiple parts. A multipolygon record can generate more than one mesh feature. Some source heights are estimates. Where height is missing, a recorded level contributes 3.25 m. Without either attribute, area determines one to four floors at 3.15 m per floor. These assumptions are for visualization only.

The mesh generator uses the [New York exporter](../buildings/build.py) for architectural materials, a local WGS84 reference frame, separate skyline and block files and compressed self-contained GLBs. [Landmark profiles](landmarks.py) approximate the Eiffel Tower, Burj Khalifa spire, Petronas spires and skybridge, CN Tower, Sky Tower, The Shard, Tower Bridge deck, Marina Bay Sands SkyPark, Shanghai Tower, Oriental Pearl Tower and Sydney Opera House roof. These shapes replace or supplement selected extrusions. The scenes contain no façade photography.

[Statistics](../../../public/earth/world-buildings/stats.json) record source counts, per-city coverage, height assumptions, model bytes, triangle counts and the SHA-256 of concatenated archived source tiles in x then y order. The gzip files contain simplified outlines in local metres. They are offered separately under ODbL 1.0 and never requested during rendering.
