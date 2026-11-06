# Flow Workshop milestone 13

6 November 2026. Continued Workshop improvement; not a commercial launch.

## City map rendering

The central Singapore pilot now projects its 24,186 geographic features once at load, retains browser-native vector paths, and culls features outside the visible geographic bounds on redraw. Roads and rail keep screen-space stroke weights; polygon holes use even-odd fill; labels and station dots use normal screen orientation. Layer choices, keyboard controls, pointer-anchored wheel/pinch navigation, area selection and reset are retained.

A deterministic 800 × 600 view centered on Marina Bay intersects 18,694 features at zoom 1 and 3,943 at zoom 3. These are geometry counts, not a frame-rate or physical-device benchmark. The bounded geographic dataset, extraction date, ODbL attribution and download remain unchanged. It is still not demand, zoning, live traffic or commercial-property data.

## Verification

Five new geometry tests cover point/line projection, holes and multipart paths, inclusive bounds culling, invalid inputs and every actual pilot feature. Total 172 tests; TypeScript and build checked before publication. Public cloud-browser QA follows publication for the map orientation, zoom, layers, labels and responsive layout. Physical touch, mobile GPU and frame-rate claims are not verified.
