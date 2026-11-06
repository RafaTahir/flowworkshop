# Flow Workshop milestone 16: city discovery

Prepared 6 November 2026. This is a bounded navigation fix following a reproduced failure on deployed v15, not a new data or commercial-readiness claim.

## Reproduced defect

On the public globe homepage, selecting Asia and typing London produced “No cities match.” Search inherited the globe/directory region. Opening a city guide hid the region controls but retained that restriction, making the global search unexpectedly incomplete.

## Correction

- Global city search now matches across all 24 guides, independently of directory filters.
- Enter on a single global match opens that guide. An ambiguous search opens its full results with the directory reset to all regions.
- Searches matching more than eight cities expose a “See all results” action.
- Directory filtering stays explicit. An empty combination has a clear reset action, returning focus to the directory without changing saved cities or business research.
- Search normalizes accents, casing and repeated spaces, so “Sao Paulo” can find “São Paulo.” No external geocoder, personal-data transmission or inferred city alias was introduced.

## Checks

Pure matching tests cover independent regions, accents, whitespace, unknown inputs and non-mutation. Component harness tests exercise the real GlobeHome callbacks for hidden-region London search, ambiguous results, and empty-directory recovery while preserving an existing synthetic Singapore shortlist. This does not replace deployed browser checks or physical-device verification.

Original Flow, its data and the Workshop's audience remain unchanged. The latest prior public milestone already includes five source-backed context packs, 113 setup/context facts and the qualified Sydney evidence.
