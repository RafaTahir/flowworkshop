# Flow Earth transportation

The downtown overlay uses the [Overture transportation theme](https://docs.overturemaps.org/guides/transportation/) under the Open Database License. [Credit and adapted centerlines](../../../public/earth/streets/credits.txt) accompany the map images. This is a visual reference. Some paths are pedestrian or grade separated. Only selected classes are present at zoom 13, so the renderer uses illustrative stroke widths rather than turn-by-turn road information.

From the repository root in a Python 3.12 virtual environment run

```sh
python -m pip install -r tools/earth/world-buildings/requirements.txt
python tools/earth/streets/build_streets.py ../transportation-z13 --fetch
```

The shared archive reader queries byte ranges in the 2026-11-18.0 transportation PMTiles file. Always use an empty or matching cache specific to this theme and zoom level. Omit `--fetch` to reuse a complete local cache. The script draws a 3.9 km square geographic overlay around each arrival and emits GZIP JSON paths. The geographic bounds are west, south, east, north in degrees. Convert each pixel vertex with `longitude = west + x / width * (east - west)` and `latitude = north - y / height * (north - south)`.

The reduced palette deliberately limits opacity. A narrow, stepped fade at the edge keeps the underlying satellite photography visible.
