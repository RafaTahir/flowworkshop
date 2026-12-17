# East River bridges

[Source credits and model limits](../../../public/earth/nyc/bridges/credits.txt)
accompany the [3D Tiles 1.1 manifest](../../../public/earth/nyc/bridges/tileset.json).
The two self-contained GLBs use an east-north-up transform centered between
the crossings. The renderer applies the glTF Y-up to 3D Tiles Z-up rotation.
The root and both child bounding boxes use local meters.

## Rebuild offline

From the repository root in a Python 3.12 environment, run

```sh
python -m pip install numpy==2.3.5 pillow==13.0.0
python tools/earth/bridges/build.py
python tools/earth/bridges/build.py --compact
```

The compact export in `public/earth/nyc/bridges/compact` uses fewer road and suspension segments and bakes directional lighting into vertex colors. Each crossing uses one draw call with the same attributes as the downtown building tiles.

The model generator measures the span between the two tower centers and
slopes the approaches toward the surface. The points below were read on
[NYC Orthos 2024](../aerial/README.md) at zoom 18. The first point is on the
Manhattan side and the second is on the Brooklyn side. Positions are
approximate and intended for visual alignment only.

| Bridge | Longitude, latitude | Longitude, latitude | Triangles | GLB bytes |
| --- | --- | --- | ---: | ---: |
| Brooklyn | −73.998343, 40.707263 | −73.994363, 40.704099 | 11,536 | 629,228 |
| Manhattan | −73.991488, 40.708806 | −73.989417, 40.705095 | 12,192 | 663,928 |

The checked-in meshes passed Khronos glTF Validator. For changes to the cable
or deck equations, inspect each span from directly overhead and from river
height as well. The shore ends should meet the road in the photograph, the
decks should cross both piers, and each skyline should retain its profile.
