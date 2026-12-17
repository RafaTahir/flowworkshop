# Flow Earth · 24 markets

Flow uses one Cesium camera to reach 24 city centers, with six starting points across the five boroughs of New York. Open **24 cities in 3D** for all destinations, including the **New York boroughs** tab. The NYC shortcut opens the Lower Manhattan view. **Browse cities** and ordinary spoken city names still lead directly to research.

## Run and release

Use Node 22.17 or later, install the locked packages and run `npm run dev`. Flow Earth is on by default, including on [production](https://flowworkshop.vercel.app/). Set `VITE_FLOW_EARTH=false` at build time to restore the original globe. A missing WebGL2 context, unavailable engine or render failure also falls back to the old globe with a Canvas path.

Vite serves the pinned Cesium module, its assets and workers from the app origin. All imagery, models, adapted databases and credits are checked in. Map rendering needs no mapping account, access token or external requests. The existing Vercel Git project deploys `main` to production. Change the revision in `src/lib/earthAssets.ts` alongside any replaced engine or map files. Vercel caches versioned assets and hashed chunks immutably. Changing URLs without a revision retain normal revalidation. Check the deployed commit and the production homepage, including manual zoom and building loads. Measure frame rates on physical devices separately from emulation and monitor transfer against the existing Vercel allowance.

## Interaction and rendering cost

The homepage preloads the pinned Cesium subset and two 1,024-pixel hemisphere tiles (93,888 bytes combined). The poster stays visible until the renderer has imagery. A drag that begins during engine loading transfers to the camera. Inputs are combined just before a rendered frame. The controls respond on press, and flights stop within 2.2 seconds of animation time.

An explicit flight preloads the destination at two scales. If the view straddles a tile boundary and a request slot is available, it also warms one adjacent tile. That keeps both sides of the East River in view as the skyline appears. All 24 centers fetch the skyline once per visit, independently of nearby street blocks. The compact New York tiles retain all 4,171 building records, the One World Trade Center spire, roof photography and both bridges. Outside the pilot the nearest borough blocks expand in a worker. Leaving a city retires its unused models, uploads and requests.

The lazy compositor includes the six survey indexes generated alongside the imagery. A moving camera can request images immediately. Low-rise blocks use 3D Tiles viewer request volumes on efficient and balanced hardware. Each volume includes the block's half diagonal plus 1,180 m or 2,350 m respectively. These limits apply to the camera position in 3D and leave distant towers and bridges visible.

One geographic imagery provider composes the surveys, satellite layers and street overlays. The worker fills transparent edges from coarser coverage and returns a single image for each geographic tile. A second worker prepares architectural samples and reduces roof relief to 1,024 pixels per side on constrained devices. New textures reach the GPU one frame at a time after motion stops. Photographic samples and directional shading work with static lighting. In Cesium 1.148.1 the local lighting adapter avoids the otherwise unconditional BRDF lookup. Where supported, the parallel shader extension warms only new material programs while Earth continues drawing.

| Automatic profile | Starting resolution | Total cache target | Concurrent imagery jobs |
| --- | --- | --- | --- |
| Efficient | 78% | 144 MiB | 3 |
| Balanced | 88% | 246 MiB | 4 |
| High | 100% | 400 MiB | 6 |

These are cache targets. Engine working memory, currently visible content and frame buffers add to actual device use. Small touch devices, iPhones and four-thread laptops start efficient. Sustained slow frames lower detail. Quality rises only with sustained headroom, and stays below the original device ceiling. WebKit keeps the drawing buffer stable during gestures.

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
| Globe and New York region | [NASA and Sentinel-2](../tools/earth/regional/README.md) | 9.60 MB |
| Other regional approaches | [NASA Blue Marble windows](../tools/earth/regional/approaches.py) | 2.23 MB |
| New York photography and pilot geometry | [NYC Orthos 2024](../tools/earth/aerial/README.md), [downtown buildings](../tools/earth/buildings/README.md), [bridges](../tools/earth/bridges/README.md) | 73.98 MB |
| New York borough geometry | [NYC OTI footprints and roof heights](../tools/earth/boroughs/README.md) | 58.00 MB |
| Satellite views of 23 other cities | [2025 Copernicus Sentinel-2](../tools/earth/world-imagery/README.md) | 12.60 MB |
| Downtown buildings in those cities | [Overture Buildings](../tools/earth/world-buildings/README.md) | 36.02 MB |
| Street overlays with ground shadows | [Overture Transportation and Buildings](../tools/earth/streets/README.md) | 6.68 MB |
| Roof lighting | [Overture building footprints and heights](../tools/earth/roof-detail/README.md) | 8.54 MB |

The map files under `public/earth` total about 208.4 MB. The pinned Cesium subset, workers and supporting assets add about 9.1 MB. These numbers exclude the existing NASA day and night textures. Only a subset transfers during each visit. The 23 non-NYC downtown sets contain about 27.46 MB of compressed glTF in total. The remaining storage includes adapted ODbL databases that browsers do not request while exploring. To measure traffic, use a cold browser cache and record one specific route. The earlier Lower Manhattan pilot on desktop fetched about 13.7 MB of map data before additional exploration. The borough layer adds data on demand.

- NYC has 1,081,300 positive-height building and garage records. The downtown 3D Tiles retain the original 4,171. A worker expands nearby cells of the other 1,077,129 from 530 compressed blocks. The viewer releases distant models and cancels inactive requests. Ground sampling is about 3.6 m citywide, 0.9 m at five additional stops and 45 cm in the original core at maximum desktop detail.
- Each other city has a 76.8 km square approach at 80 m and a 9.6 km square center at 10 m, plus a transport overlay and a 3.1 km square downtown model. The 171,689 building and building-part records include 33,967 source heights, 31,867 heights from floor counts and 105,855 footprint-based estimates. Parts can belong to the same structure. See [per-city statistics](../public/earth/world-buildings/stats.json).
- The WGS84 ellipsoid supplies the ground. Roof details, walls, lighting and landmark shapes vary by source. These are historical images with modeled buildings, with visible changes in resolution, weather and capture dates in some areas. No continuous photographic façades or pedestrian imagery are supplied. [Credits, licenses and adapted records](../public/earth/credits.html) accompany the assets.

## Checks

Run `npm run typecheck`, `npm test` and `npm run build`. With Playwright installed, point `FLOW_TEST_URL` to the local production build. Optionally set `FLOW_PLAYWRIGHT` to a Playwright installation and `FLOW_BROWSER_CHANNEL` to your browser channel.

```sh
node --experimental-strip-types tests/earth-browser.mjs
node --experimental-strip-types tests/earth-performance-browser.mjs
node --experimental-strip-types tests/earth-motion-browser.mjs
node --experimental-strip-types tests/earth-resilience-browser.mjs
node --experimental-strip-types tests/earth-markets-browser.mjs
node --experimental-strip-types tests/earth-phone-browser.mjs
node --experimental-strip-types tests/globe-imagery-browser.mjs
node --experimental-strip-types tests/globe-labels-browser.mjs
node --experimental-strip-types tests/globe-landing-browser.mjs
node --experimental-strip-types tests/globe-quick-voice-browser.mjs
```

The market test checks actual model visibility on the same canvas, guide routes and image requests. It supports `FLOW_DEVICE=desktop`, comma-separated `FLOW_EARTH_STOPS` and a preexisting screenshot directory in `FLOW_EARTH_SHOTS`. The phone check measures the first model request, arrival, and time to visible buildings using a 375 px touch viewport. Use `FLOW_ENGINE=webkit` to repeat it in WebKit and `FLOW_EXPECT_EARLY=1` to verify requests start in flight. The older label checks simulate an unavailable Cesium bundle. Emulated mobile checks do not establish performance on physical hardware.

Use `FLOW_ENFORCE_TIMING=1` with the performance and motion checks on a hardware-accelerated Dell. Run them separately from builds. The performance check samples active animation frames, the time between input and camera movement, and lighting shader source. Repeat with `FLOW_PERF_WHEEL=1` for an uninterrupted manual descent over the New York dot. Use `FLOW_PERF_TOUCH=1` in a separate run to exercise multi-touch pinches and verify a stable drawing buffer in mobile Chrome emulation. The motion check counts camera positions accompanied by WebGL draws during sustained drags at planetary, waterfront and tower scale. It also accepts `FLOW_PERF_TOUCH=1` for the narrow viewport.

For a retention check, set `FLOW_EARTH_STOPS=new-york,midtown,paris,sydney` and `FLOW_EARTH_CYCLES=5` on the market check. The test records live WebGL objects, page workers, DOM nodes and JavaScript heap after collection. The resilience check delays the engine, disables optional browser features and injects imagery failures.

## Lower Manhattan reference run

The 17 December 2026 local production build ran in headless Chrome on a Latitude 7280 with 8 GB of RAM and hardware-accelerated Intel HD 620 graphics (D3D11). The efficient profile drew at 1,065 × 507 pixels inside a 1,366 × 650 viewport. The wheel run kept the cursor over the New York marker without clicking it and reached 320 m. It then reset Earth, flew to Lower Manhattan and repeatedly changed zoom near One World Trade Center.

| Stage | Average FPS | 95th percentile frame | Longest frame |
| --- | ---: | ---: | ---: |
| First spin | 60.2 | 17.4 ms | 18.2 ms |
| Wheel descent | 58.5 | 24.0 ms | 47.8 ms |
| Lower Manhattan flight | 60.6 | 20.5 ms | 33.9 ms |
| Zoom into blocks | 60.2 | 17.5 ms | 18.4 ms |
| Tower zoom reversals | 60.2 | 17.2 ms | 20.5 ms |

Frame intervals here come from browser animation callbacks during motion. The separate sustained drag test counted actual WebGL draws with changed camera positions and recorded 59.2–60.2 FPS across the three wide-screen views. Both tests ran on the laptop. Phone emulation checks input handling and canvas stability. Measure iPhone frame rates on the device.

The first two hemisphere images and poster totaled 136,630 bytes, excluding scripts. The skyline and two bridges were the only building and bridge files requested at the 4,100 m arrival. After five cycles of the retention check the page still had four workers, 117 graphics buffers, 41 textures and ten programs, matching cycle two. The collected JavaScript heap measured 28.3 MiB in cycle two and 29.2 MiB in cycle five.
