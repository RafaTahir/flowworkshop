# Flow review milestone 1

Prepared 6 November 2026. This is an inspectable development milestone, not a release acceptance or a claim that the business is ready to charge.

## Implemented

- Real NASA day and night imagery on the global sphere, with imagery dates and commercial-use provenance. WebGL is used when available; the software renderer performs inverse sphere projection in a worker for devices without WebGL.
- 24 city guides with 94 official-source setup facts and 72 practical launch steps. Facts carry jurisdiction scope, exact source links and read dates. They do not constitute comprehensive legal advice or guarantee eligibility.
- A central-Singapore map pilot using locally hosted OSM-derived road, park, water, railway and building geometry. Visible ODbL attribution, source date, coverage limits and downloadable geographic data. No runtime community tile server.
- A global decision workspace: shortlist comparison, business brief, user-weighted preference ratings, user-entered cost scenarios, evidence notes and downloadable source-rich decision memos.
- Four clearly proposed pricing tiers. No payment or paid-account claim is active.
- Existing six-market research and entry-planning routes preserved. The new review deployment is isolated from the live database and production audience.

## Validation observed

- Desktop cloud-browser checks: textured day/night Earth, Singapore selection and regional zoom, sourced dossier, Singapore street-detail map, neighbourhood jump, building layer toggle, saved shortlist, two-city comparison, cost arithmetic, incomplete-state behavior, preference scoring, reload persistence, memo download, launch checklist and existing SEA entry-planner handoff.
- Narrow 388 CSS px browser-zoom checks: no horizontal page overflow on the globe, city guide or pricing page; city search and dossier tabs operate. This is a responsive layout check, not a physical mobile/pinch test.
- 77 automated tests pass at this checkpoint, including 6 new tests covering dossier schema, missing-data arithmetic, preference completeness, sphere projection and corrupted persisted state. TypeScript passes.
- The cloud browser cannot create WebGL. The software sphere is visually verified; actual GPU rendering is not visually verified. No local desktop was used.

## Remaining material work

- Product-market fit, paid data rights/coverage, secure accounts, durable project storage, permissions, team workflow, payments, commercial terms, backups and support are not completed.
- City-scale map coverage is central Singapore only. Other city zooms show regional globe context.
- Data review needs an ongoing maintenance process with source/effective-date distinctions and resolved conflicts. Country rules are not city-only observations.
- A wider physical-device matrix and actual WebGL-capable QA are still needed.
