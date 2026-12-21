# Neighbourhood maps

Open `/cities/new-york#market-map`, choose **Neighbourhood map** in a city guide, or say “Open neighbourhood map in Tokyo”. Switch between demand, spending and competition, then select a numbered point or a chart row. In **Competition**, change the measure to see counts for one business category. US studies have additional measures under **Demand** and **Spending**.

Choose **Compare locations** to keep the current place on the left. Tap either name to change that column, or use the middle button to swap sides. Returning to the map keeps the left location and the selected measure. Both bars use the full study scale so changing one column never changes the scale for the other. **All figures and sources** also works in static HTML. A place link opens a larger OpenStreetMap view of its approximate location.

## Keeping a pair

**Save pair** keeps the selected locations in **Saved work** in this browser. Removing a pair there offers one-step undo. Swapping the columns of an existing bookmark does not create a duplicate. Bookmarks store public location keys locally and resolve the latest guide data when opened.

**Copy link** copies a public URL such as [SoHo and Chinatown](https://flowworkshop.vercel.app/cities/new-york?areas=soho--chinatown#market-map). If clipboard access is blocked, select the displayed link. Each key comes from a label in the selected city. Keep these keys unique. Invalid, repeated or retired locations fall back to the map. The address reflects the open pair without adding history entries for each swap. Copying a link never includes other bookmarks.

Run `node --experimental-strip-types --test tests/neighbourhoodPairs.test.mjs` to check all pair combinations. The browser test `tests/neighbourhood-pairs-browser.mjs` exercises the production build with the environment described below.

## Exporting the selected pair

Choose **Export** under the two location names. File generation runs in the browser. Each download uses the current order and carries a production link to reopen the selection. A downloaded file retains its figures when the live guide changes. Changing the pair closes the export options and removes the old retry link.

* **PDF brief** includes dated measures, matching chart scales, published caveats, nearby businesses and linked references. The tests check text bounds, missing figures, attribution links and column order in every city.
* **Excel workbook** includes the observations, source links and an editable **Field test**. Use the same offer and price during equivalent periods. Count people reached and people who bought at each location. The summary pools buyers and people reached across valid matched rows. Both sides need positive reach. A blank means unrecorded, while zero buyers is a valid outcome. The workbook cannot check whether the two groups were otherwise comparable.

Run `node --experimental-strip-types --test tests/comparisonPdf.test.mjs tests/neighbourhoodWorkbook.test.mjs` and `node --experimental-strip-types tests/neighbourhood-downloads-browser.mjs`. The browser test checks actual downloads and verifies that opening the panel alone does not request the PDF or spreadsheet generators.

## How to use the comparisons

Flow's 24 studies cover 152 selected sites, districts, streets and neighbourhoods. Each location has at least two of three primary observations. Blank figures mean no published figure in the study. Figures marked as lower bounds stay at the reported threshold. Each sample covers a limited set of locations. The city guide above the map retains its own geography and dates. Avoid adding up rows to infer a city total.

* **Demand** can mean observed activity such as visits or paid rides. For markets such as Jakarta and Ho Chi Minh City the figures describe potential local customers. A resident count or a workforce cannot establish purchase intent.
* **Spending** is specific to each study. Examples include ticket sales, average checks, spending by residents, charges for a trip and estimated changes in sales. Compare only the stated measure. Tenant turnover and household expenditure use different populations. District and site figures can cover different periods. The Kuala Lumpur promotions ran for different lengths of time. Berlin's operator profiles disagree with their accompanying copy.
* **Competition** covers establishment counts where available. In capacity studies it describes supply, including cinema screens, hotel rooms, student beds or available space. Use it to investigate local options. It cannot establish a particular operator's market share.
* Each series has its own sources and units in `src/features/cities/localMarkets/{asia,east,us,west}.json`. Locations and values share the same index. The bars use one linear scale per series, including zero. Negative changes extend left. The proposed field tests are editorial suggestions in `localTests.ts`. The figures and links are also in the plain-text guide. The combined city PDF and workbook keep their existing section structure.

The data is a December 2026 research snapshot. Individual observation dates are displayed. The actual observation period takes precedence over the date a link was checked. Some primary publications require a browser, and the historic yearbook and investor materials include identified mirrors. Review original and archived pages before refreshing. Update the field test and any scope qualification when changing periods or sites.

## Reproducing the US observations

Run `python scripts/verify-local-us.py` with Python 3.11+, DuckDB, pyproj, pyshp and Shapely 2. Pass `--cache ABSOLUTE_PATH` outside the repository to reuse downloads. Rolling municipal registers may change. Review differences and never commit the raw downloads.

* **New York City.** December 2025 yellow cab pickups with positive distance and total, payment codes 1 or 2. Group by drop-off zone. Count rides and take the median recorded total. The city includes card tips. Cash tips are unrecorded. The competition series counts distinct active restaurant identifiers with a 2025 inspection and a geocoded point in the TLC polygon, transformed to New York Long Island State Plane coordinates. See [NYC TLC records and polygons](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page) and [NYC Health inspection results](https://data.cityofnewyork.us/Health/DOHMH-New-York-City-Restaurant-Inspection-Results/43nn-pn8j/about_data).
* **San Francisco.** Count and sum positive new-session payments by street block in December 2025. Exclude extensions. Count distinct registered location IDs open on 31 December by numbered block with a self-reported NAICS prefix of 722. The meter inventory provides a representative coordinate per block. See [SFMTA payments](https://data.sf.gov/Transportation/SFMTA-Parking-Meter-Detailed-Revenue-Transactions/imvp-dq3v), [meter inventory](https://data.sf.gov/Transportation/Parking-Meters/8vzz-qzz9) and [DataSF registrations](https://data.sf.gov/Economy-and-Community/Registered-Business-Locations-San-Francisco/g8m3-pdis).

[NYC DOT](https://data.cityofnewyork.us/Transportation/Bi-Annual-Pedestrian-Counts/cqsj-cfgu/about_data) counts use one street screenline per location in September 2026. Counter 46 on Forsyth falls outside the Chinatown TLC boundary. The historical business sales amounts are from the [Chinatown study, p. 13](https://www.nyc.gov/assets/sbs/downloads/pdf/neighborhoods/avenyc-cdna-chinatown.pdf#page=13) and [East Village study, p. 10](https://www.nyc.gov/assets/sbs/downloads/pdf/neighborhoods/avenyc-cdna-eastvillage.pdf#page=10). San Francisco uses SFMTA's [2014 intersection tables E–H](https://www.sfmta.com/media/9119/download#page=15) for historical context. [Sales taxes](https://data.sf.gov/Economy-and-Community/Sales-Tax-by-Analysis-Neighborhood/w6qv-daq5/about_data) cover wider analysis neighbourhoods. The two Marina-area pins use the same tax total.

## Nearby businesses

Run `python scripts/build-local-competition.py CACHE_DIR` with the same dependencies as the map generator after changing any pin. Keep the cache outside the repository. The script computes four counts per location from [Overture Places](https://docs.overturemaps.org/guides/places/) release 2026-11-18.0. The archive includes contributions from Meta, Microsoft, BrightQuery, Foursquare, AllThePlaces, PinMeTo and other [Overture providers](https://docs.overturemaps.org/attribution/). Only aggregate counts and the study coordinates ship in `nearby.json`.

The script reads all zoom-14 tiles intersecting each search envelope, decodes quantised point geometry and applies a 350 m great-circle distance cutoff around the pin. It deduplicates by place ID within each circle, includes records with confidence ≥ 0.5 and an open or unspecified operating status, and requires a classified taxonomy. Counts use food_and_drink, shopping and lodging at the top level, and financial_service within services_and_business. A circle with no qualifying records in any category is marked unavailable. A zero in one sector only means the archive has no matching record. Mapped supply can include duplicate, missing, closed or unrelated businesses. Use the measures to screen locations before a field visit. Never sum overlapping circles.

## Map generation and credits

The maps are rendered locally from [Overture Maps PMTiles](https://docs.overturemaps.org/examples/overture-tiles/) release 2026-11-18.0, base and transportation. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Overture Maps Foundation and contributors](https://docs.overturemaps.org/attribution/). Includes ESA WorldCover land cover. See [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The script specifies the exact source archive URLs, projected extent, scale, linework and rendering transformations.

Run `python scripts/build-neighbourhood-maps.py CACHE_DIR` outside the app build using Python 3.11+, Pillow, pmtiles and mapbox-vector-tile. Optionally append city IDs for a partial refresh. Point the cache at a directory outside the repository. Commit the 960 × 720 WebP outputs and the matching positions file together. Leaders keep the underlying coordinates intact when touch targets would overlap. A street or venue pin is a representative location. No addresses, survey responses or customer identities are required from a visitor.

The browser loads a single local image on approach to the map. The measures, the marker layout and local references are bundled with the guide. The globe does not need to load the map tiles, a map SDK or an external service.

## Field tests

Open **Neighbourhoods → Field test** in any city. Choose two locations, then start a count at one. Count everyone crossing the same line once. Tap Buyer once for each counted person who buys, even if they buy several items. Use the same offer, time of day and test length at both locations. The timer continues while the screen is locked. Finish the count before leaving. A refresh or closing the panel preserves the draft in Saved work when browser storage is available.

The time filters use the local start date in the city. Seven days includes today and six prior calendar dates. Conversion divides total buyers by total passersby. No traffic gives an undefined rate. A sale with a missing total leaves aggregate revenue incomplete until the user supplies that amount. Each measure uses one scale across both locations. Counts cover the sessions shown. Unequal durations can distort comparisons.

One record per test lives in local browser storage, available to people using that browser profile. Clearing site data removes the records. If storage fails, a warning appears and work stays in memory until the page closes or reloads. The private Excel export contains the selected period and both locations. Shared links contain the locations only. No counter values go to a server, a shared report or a public feed. Flow does not connect to a merchant checkout.

## Public context in the field panel

Each fixed Vercel route accepts GET or HEAD without parameters. The panel requests only the current city's feed. An unavailable reading stays unavailable, and no public measure enters the field results.

* **Auckland** uses the last complete common hour from three [Heart of the City](https://www.hotcity.co.nz/node/445) pedestrian counters, selected under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Allow 15 minutes for publication and reject readings over four hours old. The provider's reporting day starts at 6 a.m.
* **Berlin** uses the most recent common noon hour within 72 hours from three [Berlin zählt Mobilität (Telraam)](https://daten.berlin.de/datensaetze/berlin-zaehlt-mobilitaet) street segments under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). These estimates require 90% sensor uptime. Both cities show the actual sensor streets independently of the selected test sites.
* **New York** sums [MTA subway ridership](https://data.ny.gov/d/5wq4-mkjj) over fare products, requiring 24 reported hours at all nine [station complexes](https://data.ny.gov/d/5f5g-n3cz). The feed updates weekly. The panel pairs each map pin with the closest sampled complex within 750 m. Entries cannot establish shopping intent.
* **San Francisco** aggregates [SFMTA meter transactions](https://data.sf.gov/d/imvp-dq3v) for positive new-session payments by block. Exclude extensions, Sundays and today. Prefer the day with the most reporting blocks in the last ten days and choose the newest on ties. Both US feeds have a 45-day maximum lookback. Meter revenue belongs to the parking system.

For browser checks run `node --experimental-strip-types tests/field-tests-browser.mjs` with the same Playwright setup as below. The default test simulates unavailable data and retries. Set `FLOW_FIELD_LIVE=1` for the deployed routes.

## Neighbourhood updates

In the 20 other guides, **Neighbourhood updates** opens beside the map or inside Field test. Both views use the same on-demand requests. Choose two locations on the comparison screen to change the pair. Data outside the selected areas is labelled with its actual coverage. A missing reading is never counted as zero. When no recent study is available, the screen labels the guide's original figures separately. These are public observations and do not change private tests or the downloadable research.

* `/api/market-competition?city=paris` reads the date-stamped [OpenFreeMap](https://openfreemap.org/) edition. The server reads every zoom 14 tile intersecting a 350 m search envelope and uses the [OpenMapTiles POI schema](https://openmaptiles.org/docs/schema/#poi). It counts feature IDs once per pin within the straight-line radius, then selects up to three nearby names per category. A missing tile suppresses its whole affected result. Names can repeat across branches. Map editions are normally weekly, individual features may be older and these are not verified trading locations. The four category groups differ from the historical Overture categories, so changes between them cannot measure openings or closures. Aggregates are available at the same public URL under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) with credit to OpenFreeMap, © OpenMapTiles and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
* `/api/market-activity?city=toronto` retrieves additional local studies. The server selects a fixed adapter by city. Checks normally repeat after six hours of edge caching and after 15 minutes for Seoul. Publication periods vary independently. In Toronto, intersection crossing dates differ by site. Sydney's sample-day pedestrian figures use [extrapolated hourly counts](https://www.cityofsydney.nsw.gov.au/public-health-safety-programs/walking-counts). Seoul card bands use one provider and an attributed public archive. Their lower limits set bar lengths. Mobile presence is a population estimate. Station exits, bicycle returns and ticket sales cannot measure street traffic.
* `/api/market-receipts?city=paris` and the Singapore equivalent check [Open Prices](https://prices.openfoodfacts.org/api/docs) separately when Spending opens. Within the first 100 nearby locations, match stores within 2 km to one nearest pin. Keep up to 100 recent receipt proofs in local currency over the last 365 days. Require at least three positive, dated totals per area after removing repeated proofs. Voluntary uploads are a convenience sample. The median is the observed basket value, unrelated to footfall or conversion. These separate aggregates are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © Open Prices / Open Food Facts. No receipt images, identities, addresses or individual purchase records reach the browser.

The adapters, attributed publishers and reporting limits are in `server/marketFeeds`. Run `node --experimental-strip-types --test tests/marketUpdates.test.mjs tests/*Feeds.test.mjs` to check calculations and source failures. With the browser setup below, run `node --experimental-strip-types tests/market-updates-browser.mjs`. Set `FLOW_FEED_LIVE=1` to request actual Vercel endpoints.

## Checks

Run `node --experimental-strip-types --test tests/localMarkets.test.mjs tests/cityGuideSections.test.mjs`. Against a production build, set `FLOW_TEST_URL` and run `node --experimental-strip-types tests/local-markets-browser.mjs` with Playwright available. Repeat with `FLOW_ENGINE=webkit` for touch samples. The tests cover numerical alignment, signed chart scales, geographic projection, touch target spacing, keyboard selection, side-by-side values, chart switching, swapping locations, navigation, a missing basemap and image request counts.
