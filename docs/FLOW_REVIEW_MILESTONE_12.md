# Flow Workshop milestone 12

6 November 2026. Continued Workshop improvement; not a commercial launch.

## A clearer next research move

The decision workspace now gives an at-a-glance research path and a context-sensitive next action. Four stages distinguish business-scope fields, dated feasibility records, whole-budget reviews and current-scope preference ratings. Counts are presence/review indicators, not a percentage of legal compliance or launch readiness.

The suggested navigation responds to missing scope, explicit specialist questions, stale evidence, unsupported cash needs, incomplete costs, budget provenance, ratings and reasoning notes. It does not fill inputs, rank cities, recommend a launch, send questions to advisers or infer that all requirements have been met. Even a populated record ends with a critical human review prompt.

Buttons lead to the actual business brief or appropriate workspace panel with keyboard focus and immediate scrolling. Existing free navigation stays available. A route can be researched with one city; up to four can be compared. No local record schema or persistence behavior changes.

## Verification

Five new deterministic tests cover blank state, scope invalidation without data loss, specialist/cash priorities, incomplete provenance/weights, and the final non-approval language. Total 167 tests; TypeScript/build before publication. Post-publication checks cover the navigation actions, focus targets and responsive card layout. Recovery from milestone 11 is tested by synthetic component fixtures; no production crash is induced.
