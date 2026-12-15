# Flow Earth · New York review

The review build covers the globe, the New York approach, Lower Manhattan and the adjoining Brooklyn waterfront. The other 23 cities have regional arrivals and guide links. Expansion, a public release and any extra hosting spend are deferred until the New York review.

## Run

With Node 22.13 or newer, install the locked packages and use `npm run dev`. Local development and loopback preview builds enable the new camera by default. `VITE_FLOW_EARTH=false` forces the original globe. A hosted Vercel build requires `VITE_FLOW_EARTH=true` at build time to opt in. The original renderer and its Canvas path are retained if WebGL2, the module or the scene fails.

Vite serves the pinned Cesium browser module, its assets and workers from the app origin. All tiles and credits are checked in. The prototype uses no access token, hosted imagery service or database and no Vercel Blob storage. Static files deploy together with the application. Before public release, measure real Vercel transfer and cache behavior, and give tile sets immutable versioned paths before enabling long-lived caching.

## Try the journey

1. Without clicking, put the pointer over the New York dot. Scroll in, keeping the pointer on the area you want to explore as details resolve. Drag to reframe. The wheel tracks the ground under the pointer and a pinch tracks the midpoint. Holding + or − follows the center. No camera snapping is applied.
2. Try the New York dot or **Fly to New York**. Use Escape, a drag, a wheel gesture or another camera control to interrupt the flight. Open the guide at any time. Browser Back should restore the camera.
3. At building scale, try 2D and 3D, the arrows, Shift-drag, a secondary-button drag or a two-finger twist. On the focused globe, use +, −, the arrow keys and Home. Reset restores the world view.
4. Say “Zoom into New York” to fly. Say “New York” or choose a directory link to go straight to research.
5. Check another continent, the nearest-guide suggestion, night lights, reduced motion, poor connectivity and graphics fallback. The night layer applies at planetary scale. Local photography was captured in daylight.

## Map data

| Coverage | Source and regeneration | Approximate static size |
| --- | --- | ---: |
| Globe and New York region | [NASA and Copernicus Sentinel-2C](../tools/earth/regional/README.md) | 9.55 MB |
| Central New York and lower Manhattan | [NYC Orthos 2024](../tools/earth/aerial/README.md) | 17.19 MB |
| 4,171 buildings | [NYC OTI outlines, roof heights and aerial textures](../tools/earth/buildings/README.md) | 8.84 MB |
| East River bridges | [Two modeled spans](../tools/earth/bridges/README.md) | 1.30 MB |

The static map files total about 36.87 MB, excluding the prebuilt Cesium runtime and the existing NASA day and night textures. Only a subset transfers on initial load. Use the Network panel and an empty cache to measure a particular route. A local desktop run that flew to New York requested roughly 13.4 MB of map data plus the runtime and workers before further exploration. Device, viewport, load time, route and cache all affect this figure.

[Attribution and modifications](../public/earth/credits.html) link to the source records. The regional elevation effect comes from the NASA image. Ground geometry uses the WGS84 ellipsoid. At the pilot's finest desktop level the local orthophoto sampling is about 45 cm per pixel. Smaller devices cap one level earlier. Facades, bridges, the One World Trade Center crown and missing heights are modeled. Overhead imagery includes shadows and some parallax. These are historical data layers, not current street photographs or a photogrammetric reconstruction.

## Regression checks

Run `npm run typecheck`, `npm test` and `npm run build`. With a preview listening at the origin in `FLOW_TEST_URL`, run the following with Playwright installed. `FLOW_PLAYWRIGHT` can point to an existing Playwright installation and `FLOW_BROWSER_CHANNEL` selects a browser channel.

```sh
node --experimental-strip-types tests/earth-browser.mjs
node --experimental-strip-types tests/globe-imagery-browser.mjs
node --experimental-strip-types tests/globe-labels-browser.mjs
node --experimental-strip-types tests/globe-landing-browser.mjs
node --experimental-strip-types tests/globe-quick-voice-browser.mjs
```

The Earth test covers wheel-only descent, held zoom, pinch, keyboard, orbit, interruption and guide return. The older label tests simulate an unavailable Cesium bundle to exercise both emergency renderers. Physical phone and desktop GPU frame rates, battery use, real microphones and production CDN behavior need separate checks before release.
