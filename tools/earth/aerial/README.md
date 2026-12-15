# New York aerial layers

## Five boroughs

The citywide export uses the same 2024 source as the pilot. The [City Planning land boundaries](https://data.cityofnewyork.us/City-Government/Borough-Boundaries/gthc-hcne) select the required tiles. Install Pillow 13.0.0 and Shapely 2.2.0 in a Python 3.12 environment. Then run from the repository root

```sh
python tools/earth/aerial/borough_imagery.py --fetch ../nyc-ortho-cache
python tools/earth/aerial/borough_imagery.py
```

The second command verifies the committed imagery offline. The first validates the service identity and export permission before requesting any uncached photography. The initial export used 1,979 positions. Each 512px Web Mercator tile at level z combines four 256px sources at z+1. The loader blends the 3.6 m layer with 0.9 m district insets, the pilot and distant Sentinel coverage. The generator reduces source opacity at survey seams. For the 3D rooftop atlas, follow [the five-borough build](../boroughs/README.md).

## Lower Manhattan pilot

The [NYC 2024 imagery](../../../public/earth/nyc/aerial/credits.txt) is a static,
bounded sample from NYC OTI. The viewer requests only local imagery from the app
origin. Production deployments need no Python, map service or external keys.

## Verify or rebuild

Run these commands from the repository root in a Python 3.12 environment with
Pillow's WebP codec enabled.

```sh
python -m pip install pillow==13.0.0
python tools/earth/aerial/tiles.py
```

The default check decodes every tile, compares the [manifest](../../../public/earth/nyc/aerial/layers.json)
to the generator, and tests type, dimensions, coverage, blank core imagery and
the four-tile limit at the lowest level of each layer.

Use `python tools/earth/aerial/tiles.py --fetch` to restore missing files from the
[published NYC service](https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f).
Only the build step uses the network. It checks item ID, projection, tile size,
export permission and source limits. There are 1,176 distinct source positions
because both layers share a portion of levels 13–15. A changed or corrupted
local file should be moved out of the tile tree before refetching.

## Data budget

Both layers use 256 px Web Mercator XYZ tiles. Longitude and latitude bounds
are in degrees. Draw the context first so transparent pixels outside the NYC
survey reveal the regional layer. The core at level 18 resolves approximately
45 cm per pixel on the ground. The original survey is finer than these tiles.

| Layer | Levels | Format | Files | Bytes |
| --- | --- | --- | ---: | ---: |
| Wider NYC context | 11–15 | WebP | 238 | 5,136,242 |
| Lower Manhattan and Brooklyn waterfront | 13–18 | JPEG | 964 | 12,048,212 |
| Total | | | 1,202 | 17,184,454 |

The table measures the checked-in map tiles. Request volume per visit depends
on the path and camera altitude. If changing the area, review redistribution
rights and hosting costs and rebuild the [roof textures](../buildings/README.md).
