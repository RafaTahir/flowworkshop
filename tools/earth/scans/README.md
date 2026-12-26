# Artillery Passage

The street view uses David Fletcher’s [June 2024 capture](https://superspl.at/scene/f4897475) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [SOG conversion](https://github.com/willeastcott/splat-walk/tree/8a140e75fb64043b9fa334eae2bc8230727cbdf8/public/scene) is pinned in pack.py. Both output files keep the attribution in public/earth/scans/LICENSE.txt and public/earth/credits.html. Flow serves those files and the walk itself from its own origin.

## Reproduce

Use a clean cache directory outside the project and Python with NumPy 2.3.5 and Pillow 13.0.0 with WebP support. Run from the repository root.

```sh
python tools/earth/scans/pack.py ../flow-artillery --fetch
node --experimental-strip-types --test tests/earth-passage.test.mjs
```

Subsequent runs can omit `--fetch`. Use a new cache directory if the input revision, eye, or initial crop changes. A new published build needs versioned filenames, matching counts and a new earthRev in passageRenderer.ts. Check the desktop and mobile views with tests/earth-street-browser.mjs against a local production build before publishing.

## What the walk shows

The camera moves along a short straight section of the lane in the original coordinate system. Higher spherical harmonics are omitted, so specular highlights and other reflections stay fixed. Fine lettering may soften. The scan cannot establish current shop occupancy, footfall or trading figures.

The packer decodes the [SOG v2](https://developer.playcanvas.com/user-manual/gaussian-splatting/formats/sog-v2/) centres, scales, orientations, base colours and opacities. It groups nearby samples into progressively larger cells beyond the end of the walk. The weighted covariance includes offsets from the new centre to retain sloped surfaces. Sorting by decreasing Z once allows the bounded view to move without per-frame sorting. Free movement around corners would require a different ordering strategy and more capture coverage.

The gzip stream contains 22-byte records in little-endian order. Each record holds three signed 16-bit positions scaled by 1024, 1024 and 512, the six upper-triangular half-float covariance terms multiplied by 256, and four unsigned colour and opacity bytes. The renderer projects and blends these Gaussians in a single instanced WebGL 2 draw. The scan loads only on explicit entry. Nothing in this pipeline changes London's globe imagery or city building meshes.
