# Flow Workshop milestone 4

Prepared 6 November 2026. Continued product development, not customer validation or readiness to charge. Original Flow production and database remain unchanged.

## More useful launch research

- Kuala Lumpur now has a five-workstream digital-services route, supported by 16 official sources. It separates foreign ownership from resident roles and permission to work; distinguishes SSM, DBKL, MDEC, HASiL, EPF and PERKESO responsibilities; and preserves address, activity and founder-specific uncertainty.
- Conditional capital and salary thresholds are not presented as incorporation fees or universal rules. Sources retain specific 2026/2027 policy dates rather than conflating them with the read date. Unreadable DBKL appendices and CRS/MyCoID inconsistencies remain explicit.
- The shared route renderer retains all three Singapore pathways. Each downloadable research text retains source links, applicability, evidence prompts and caveats. Requesting a browser download does not assert that it succeeded.
- Overview cards now lead directly to deeper launch research, so visitors do not need to discover it by chance. The Sources tab points to the additional sector-specific sources.

## Readability and recovery

- Mobile city dossiers now use the page's normal scroll instead of a second constrained scroll area. Key research text and source links are larger. Tabs stay visible within the guide while scrolling.
- Prepared print mode has an explicit Return to reading view action. Original disclosure states are restored, including repeated print events and silent unsupported browsers. The UI does not claim a PDF was created.
- Review fixtures use the requested content-box iframe dimensions, disclose scrollbar width and add Kuala Lumpur for direct layout inspection.

## Globe interaction corrections

- Interrupted flights now start from the visible camera pose; WebGL direct interaction cancels the pending camera tween. Selecting the same city again explicitly recenters it.
- Software imagery and city markers use one returned worker-camera pose. Generation tokens reject responses requested before a user interrupts a flight. Resized or different-layer imagery cannot supply mismatched geography.
- Motion-preference changes are observed while the app is open. Rotation, camera transitions, damping and directory scrolling respect reduced motion. Directory navigation moves keyboard focus into the destination.
- Context-loss fallback releases the inactive GPU renderer and avoids loading textures into it. Ordinary renderer disposal is no longer duplicated.

## Verification

- All 115 automated tests and TypeScript pass before packaging. Full production build and deployed visual checks are recorded separately.
- New tests cover all 17 launch workstreams, official-source references, policy-date preservation, complete text exports and KL eligibility boundaries. Print tests cover repeat/cancel/silent browser behavior and unmount.
- Live v3 checks verified current-brief invalidation, two-tab conflict protection, explicit conflict cancellation/recovery and narrow layouts. PDF dialog/output, physical touch and hardware WebGL were not verified.
- Pricing remains proposed. Accounts, team synchronization, live commercial feeds and billing are not active. This release remains a public, isolated browser-local Workshop.
