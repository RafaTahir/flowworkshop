# Downtown roof lighting

Flow computes a grayscale lighting field for each of the 23 international city models. The inputs are the [adapted Overture building outlines](../world-buildings/README.md) checked in with the tiles. [Source credits](../../../public/earth/roof-detail/credits.txt) apply. New York has separate aerial roof imagery.

## Reproduce and verify

Run from the repository root using Python 3.12, NumPy 2.3.5 and Pillow 13.0.0. All steps run locally. The generator processes one city at a time.

```sh
python tools/earth/roof-detail/build.py
python tools/earth/roof-detail/build.py --check
```

Add `--city tokyo` to either command to work on a single market. The read-only check decompresses each field, verifies the dimensions and value range, and checks that all non-neutral cells fall on the original projected roofs. The full check also compares the market inventory against the tiles and checks the 12 MB storage budget.

## Format and assumptions

Each `public/earth/roof-detail/<city>.bin` contains gzip-compressed, row-major unsigned bytes. The uncompressed field has 2,048 rows and columns with one byte per sample. Its square extends 1,600 m each way from the model's geographic origin. The west edge is column zero. The north edge is row zero. Each pixel spans 1.5625 m. With the model's east, altitude, south axes, the texture coordinates before any vertical flip are `positionMC.xz / 3200.0 + 0.5`. Divide the decoded byte by 128 for a linear light multiplier. Empty cells stay at 128.

The generator keeps the highest roof surface at each sample and respects inner courtyards. It shades exposed edges and approximates contact shadows from taller structures to the southeast. Mechanical rooms and recessed skylights follow the longest facade. The generator adds them only when their entire bounding rectangle, including the shadow, fits within one visible roof. These details are illustrative and should never be used as evidence of a building's equipment or condition.
