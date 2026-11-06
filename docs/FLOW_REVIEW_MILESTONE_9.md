# Flow Workshop milestone 9

6 November 2026. Continued public Workshop refinement; no original-production or database changes.

## Interaction integrity

The Singapore geographic pilot now anchors wheel and two-pointer zoom to the pointer/centroid, combines pinch with two-pointer pan, ignores secondary buttons and third touches, and releases state on lost capture. Pixel, line and page wheel units are normalized. No geometry rendering is scheduled for an unrelated pointer move. Six deterministic gesture tests cover anchoring, handoff, bounds and units. These are not substitutes for physical touch testing.

## Evidence review integrity

Changing a feasibility finding, source or assessment now requires another explicit date review before that record counts as documented. Date updates still validate the actual calendar and reject future dates. The guidance and brief explain that both evidence edits and business scope changes require review.

## Budget and reading polish

Budget fields use a deliberate full-width layout, provide an explicit clear-date action, and retain keyboard focus when a review is recorded. Native date input events are handled as well as changes. Wider-guide controls remain compact, and phone guide tabs fit their panel. The wider guide and budget provenance were verified live in milestone 8; this pass refines the issues observed there.

## Verification

152 automated tests and TypeScript pass before packaging. Deployed focus, date, mobile-layout and map-control checks follow publication. Hardware WebGL, physical touch, native PDF output and paid-product readiness are not claimed.
