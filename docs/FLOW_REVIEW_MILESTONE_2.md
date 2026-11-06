# Flow review milestone 2

Prepared 6 November 2026. This is a continuing development checkpoint, not acceptance or readiness to charge.

## Changes after the first review build

- Fifteen quantitative observations for four places: Singapore, W.P. Kuala Lumpur, London region and New York City. Every observation includes its geographic scope, measured period, source-read date, definition and limitations. Sources and data reuse notices appear in both the UI and memo exports. No ranking of incompatible measures is calculated.
- Five feasibility research gates per shortlisted city. A status alone cannot count as documented; a substantive note and valid, non-future review date are required, plus a safe source URL for a confirmed route. This is the user's evidence log, not legal clearance.
- Portable JSON backups with strict validation, bounded import size, independent city state and a visible confirmation before replacing current browser-local decisions. No account or server persistence is implied.
- Researched commercial thesis, six named product precedents, concrete proposed tier capacity and four proposed customer-validation gates visible in the Plans view. Paid plans remain unavailable and demand remains unvalidated.
- Software rendering now avoids unnecessary paused frames, keeps image layers distinct, labels image-load failures and handles worker errors. GPU context loss pauses rendering before compatibility fallback.
- Larger evidence text, form inputs and map controls. A dev-only fixed-iframe fixture is prepared for actual CSS viewport checks.

## Verification

- 83 automated tests pass and TypeScript passes. New cases cover data schema, costs, unknown inputs, preference completeness, sphere pixels, safe stored state, feasibility dates and source URLs, backup round trips and malformed/oversized imports.
- Independent source spot checks confirm London population, workforce jobs, registered enterprises and weekly pay; all four NYC QuickFacts values; Singapore population and URA rental-change definitions. Source workers checked the remaining values and reuse terms.
- Previous milestone's desktop software-globe, city-map and workspace interactions were observed in the cloud browser. New milestone UI changes have not yet been browser verified: cloud-browser preview inspection was denied, and the review hosting service had not yet produced a live URL.
- Actual WebGL/GPU, physical touch/pinch and real mobile-device testing remain unverified. No local desktop was used.

## Hosting and isolation

This separate public Workshop has no production database connection. Source/build configuration forces review mode and a visible development banner. Original production Flow and its database remain unchanged. Hosting status must be verified separately before sharing a URL as live.
