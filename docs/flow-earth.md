# Flow Earth · 24 markets

Flow uses one Cesium camera to reach 24 city centers, with six starting points across the five boroughs of New York. Open **24 cities in 3D** for all destinations, including the **New York boroughs** tab. The NYC shortcut opens the Lower Manhattan view. **Browse cities** and ordinary spoken city names still lead directly to research.

## Run and release

Use Node 22.17 or later, install the locked packages and run `npm run dev`. Flow Earth is on by default, including on [production](https://flowworkshop.vercel.app/). Set `VITE_FLOW_EARTH=false` at build time to restore the original globe. A missing WebGL2 context, unavailable engine or render failure also falls back to the old globe with a Canvas path.

Vite serves the pinned Cesium module, its assets and workers from the app origin. All imagery, models, adapted databases and credits are checked in. Map rendering needs no mapping account, access token or external requests. The existing Vercel Git project deploys `main` to production. Keep normal cache revalidation for changing asset paths. Check the deployed commit and the production homepage, including manual zoom and building loads. Measure frame rates on physical devices separately from emulation and monitor transfer against the existing Vercel allowance.

On an explicit flight, the viewer requests the destination model index immediately. For NYC it prepares the nearest two blocks on a phone, or three on a desktop. An interrupted flight releases unused work. During manual exploration, only the camera selects detail. The camera combines the latest two finger positions each frame and filters small variations in separation and rotation. Holding either zoom button moves the camera at a continuous rate until release. Phones simplify fine surface shading during movement. WebKit keeps its canvas size stable. Other mobile browsers reduce resolution during movement, with a second reduction after sustained slow frames. Full detail returns after about 260 ms of rest.

Every city card offers a close-up flight to a photographed building or group. In NYC, choose Lower Manhattan to see One World Trade Center. The other borough stops stay local. Each location uses a perspective-corrected, repeated section from the featured building's own photograph. A mask in model coordinates limits the sample to selected walls and elevations. The surrounding blocks use eight shared architectural samples. See [photographers and licences](../public/earth/frontages/credits.html) and [texture build](../tools/earth/frontages/README.md). The photos describe materials and windows, with no claim of complete coverage of individual walls.

New York retains aerial roof textures. The other 23 centers use one compressed roof lighting map per location with a 4 MiB base texture in GPU memory. The source polygons control its extent. Parapets and roof fittings are illustrative. The street overlay includes fixed shadows based on modeled heights. Leaving a district releases its model and lighting map.

## Try the journey

1. Without clicking a dot, use the wheel over a city and follow the area of interest as details emerge. Drag to reframe. A pinch tracks its midpoint. Hold + or − to follow the center. The camera does not automatically snap to a nearby market.
2. Tap a dot or a destination. Interrupt a flight with Escape on the globe, a drag, the wheel or another camera control. The guide is available throughout. Browser Back restores the point, range, orbit, overview mode and selected district.
3. Choose the district under the city name to switch destinations. Inside New York this opens the boroughs. Try Lower Manhattan, Midtown, Downtown Brooklyn, Long Island City, Yankee Stadium and St. George. Zooming manually also reveals a shortcut to the boroughs.
4. At building scale try 2D and 3D, the arrow buttons, Shift-drag, right-drag or a two-finger twist. On the focused globe use +, −, the arrow keys and Home.
5. Try “Zoom into Queens”, “Fly to Tokyo” or “Zoom into Manhattan”. Saying “Tokyo” still opens the market guide. Night lights apply at planetary scale. Close photography was captured in daylight.

## Coverage and downloads

| Layer | Source and regeneration | Stored size |
| --- | --- | ---: |
| Globe and New York region | [NASA and Sentinel-2](../tools/earth/regional/README.md) | 9.55 MB |
| Other regional approaches | [NASA Blue Marble windows](../tools/earth/regional/approaches.py) | 2.23 MB |
| New York photography and pilot geometry | [NYC Orthos 2024](../tools/earth/aerial/README.md), [downtown buildings](../tools/earth/buildings/README.md), [bridges](../tools/earth/bridges/README.md) | 66.70 MB |
| New York borough geometry | [NYC OTI footprints and roof heights](../tools/earth/boroughs/README.md) | 58.00 MB |
| Satellite views of 23 other cities | [2025 Copernicus Sentinel-2](../tools/earth/world-imagery/README.md) | 12.60 MB |
| Downtown buildings in those cities | [Overture Buildings](../tools/earth/world-buildings/README.md) | 36.02 MB |
| Street overlays with ground shadows | [Overture Transportation and Buildings](../tools/earth/streets/README.md) | 6.68 MB |
| Roof lighting | [Overture building footprints and heights](../tools/earth/roof-detail/README.md) | 8.54 MB |

The map files under `public/earth` total about 200 MB. The pinned Cesium build assets add about 10.07 MB. These numbers exclude the existing NASA day and night textures. Only a subset transfers during each visit. The 23 non-NYC downtown sets contain about 27.46 MB of compressed glTF in total. The remaining storage includes adapted ODbL databases that browsers do not request while exploring. To measure traffic, use a cold browser cache and record one specific route. The earlier Lower Manhattan pilot on desktop fetched about 13.7 MB of map data before additional exploration. The borough layer adds data on demand.

- NYC has 1,081,300 positive-height building and garage records. The downtown 3D Tiles retain the original 4,171. A worker expands nearby cells of the other 1,077,129 from 530 compressed blocks. The viewer releases distant models and cancels inactive requests. Ground sampling is about 3.6 m citywide, 0.9 m at five additional stops and 45 cm in the original core at maximum desktop detail.
- Each other city has a 76.8 km square approach at 80 m and a 9.6 km square center at 10 m, plus a transport overlay and a 3.1 km square downtown model. The 171,689 building and building-part records include 33,967 source heights, 31,867 heights from floor counts and 105,855 footprint-based estimates. Parts can belong to the same structure. See [per-city statistics](../public/earth/world-buildings/stats.json).
- The WGS84 ellipsoid supplies the ground. Roof details, walls, lighting and landmark shapes vary by source. These are historical images with modeled buildings, with visible changes in resolution, weather and capture dates in some areas. No continuous photographic façades or pedestrian imagery are supplied. [Credits, licenses and adapted records](../public/earth/credits.html) accompany the assets.

## Checks

Run `npm run typecheck`, `npm test` and `npm run build`. With Playwright installed, point `FLOW_TEST_URL` to a running preview. Optionally set `FLOW_PLAYWRIGHT` to a Playwright installation and `FLOW_BROWSER_CHANNEL` to your browser channel.

```sh
node --experimental-strip-types tests/earth-browser.mjs
node --experimental-strip-types tests/earth-markets-browser.mjs
node --experimental-strip-types tests/earth-phone-browser.mjs
node --experimental-strip-types tests/globe-imagery-browser.mjs
node --experimental-strip-types tests/globe-labels-browser.mjs
node --experimental-strip-types tests/globe-landing-browser.mjs
node --experimental-strip-types tests/globe-quick-voice-browser.mjs
```

The market test checks actual model visibility on the same canvas, guide routes and image requests. It supports `FLOW_DEVICE=desktop`, comma-separated `FLOW_EARTH_STOPS` and a preexisting screenshot directory in `FLOW_EARTH_SHOTS`. The phone check measures the first model request, arrival, and time to visible buildings using a 375 px touch viewport. Use `FLOW_ENGINE=webkit` to repeat it in WebKit and `FLOW_EXPECT_EARLY=1` to verify requests start in flight. The older label checks simulate an unavailable Cesium bundle. Emulated mobile checks do not establish performance on physical hardware.
