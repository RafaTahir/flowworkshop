# Flow Earth streets and building shadows

The downtown overlay uses the [Overture transportation theme](https://docs.overturemaps.org/guides/transportation/) under the Open Database License. [Credit and adapted centerlines](../../../public/earth/streets/credits.txt) accompany the map images. This is a visual reference. Some paths are pedestrian or grade separated. Only selected classes are present at zoom 13, so the renderer uses illustrative stroke widths rather than turn-by-turn road information.

The same overlay carries soft shadows for 23 downtown districts. The renderer projects the [adapted building outlines and heights](../../../public/earth/world-buildings/credits.txt) into the street image using each model's local origin and metres per degree. It projects roof and wall surfaces northwest with an offset of 0.42 m west and 0.55 m north per metre of height, capped at 110 m. A separate mask adds shade at the base of buildings that reach ground level. The fixed southeast light is illustrative. The overlays do not depict the time of day or the exact shadows at the date of photography.

## Offline regeneration

Run these commands from the repository root with Python 3.12, NumPy and Pillow. This path uses checked-in GZIP data only. Add `--city tokyo` to rebuild or verify one district.

```sh
python -m pip install numpy==2.3.5 pillow==13.0.0
python tools/earth/streets/shade_streets.py
python tools/earth/streets/shade_streets.py --check
```

The check compares the decoded WebP to a fresh projection, verifies its size and alignment, and checks the shade footprint and maximum opacity.

## Updating the centerlines

Generate the [building outlines](../world-buildings/README.md) first if updating the underlying data. To refresh the streets, run

```sh
python -m pip install -r tools/earth/world-buildings/requirements.txt
python tools/earth/streets/build_streets.py ../transportation-z13 --fetch
```

The shared archive reader queries byte ranges in the 2026-11-18.0 transportation PMTiles file. Always use an empty or matching cache specific to this theme and zoom level. Omit `--fetch` to reuse a complete local cache. The script draws a 3.9 km square geographic overlay around each arrival and emits GZIP JSON paths. The geographic bounds are west, south, east, north in degrees. Convert each pixel vertex with `longitude = west + x / width * (east - west)` and `latitude = north - y / height * (north - south)`.

The street layer retains its original fade at the edge of the image. The shadow mask fades over the outer 130 m of the smaller building extent. A reduced opacity palette keeps each overlay compact and lets the satellite layer remain visible. The browser loads one street image per district without generating shadows during camera movement.
