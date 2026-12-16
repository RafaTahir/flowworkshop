# Building photography

Run `python tools/earth/frontages/build.py <originals-directory>` from the repository root with NumPy, Shapely 2 and Pillow 10.1 or newer. The compiler reads the originals locally. No external image service is contacted by the deployed app.

## Sources

The region manifests give Wikimedia Commons file pages, photographers, licences, the corners of each sample in EXIF-oriented pixels, the bay count and the storey count. Save the linked original JPEGs as `<city>.jpg` and the two material sources as `brick.jpg` and `stone.jpg`. Use the original versions shown on those pages, without downsampling. Check the selected region, the author and the licence again if a source changes. Recheck the footprint indices after any update to the Overture outlines. The New York source uses the municipal BIN in the Lower Manhattan compiler.

## Mapping and limits

The compiler solves an inverse perspective transform for one unobstructed section per source. The shader repeats that section across the selected building's wall UVs. Samples are cropped and resampled, with wrapped edges to prevent mip bleed. The right half of each local texture holds a model-space mask of the selected footprint edges or the interior of One World Trade Center's tapered shaft. Geometry quantization and adjacent shared walls can produce small boundary errors. The height gate spans the selected sections. The bearing calculation favors a clear line of sight using nearby building heights and approximate widths.

The shared sheet is a collection of eight separate samples. Each retains the original licence listed in `public/earth/frontages/credits.html`. The app uses the model palette to choose representative materials for other buildings. It does not infer photographs of hidden elevations. Simplified original materials remain available for loading, failed photo requests and distant views.

The browser downloads only the local sheet and shared sheet at district scale. The two RGBA textures take 2.5 MiB before mipmaps. The browser defers readback and upload during mobile gestures. Existing meshes, aerial roofs and bridge materials remain in place.

## Verification

Run `node --experimental-strip-types --test tests/earth-frontages.test.mjs` to check data, attributions, WebP dimensions and bounds. Run the Earth browser tests described in [the Earth guide](../../../docs/flow-earth.md) against the production build for navigation, mobile interaction and missing-photo fallback checks.
