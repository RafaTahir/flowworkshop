# Flow Workshop milestone 6

Prepared 6 November 2026. Continued product development, not acceptance or readiness to charge. Original Flow production and database remain untouched.

## Recovery beyond the decision record

Shortlist and city-guide checklist storage now use guarded retained sessions as well as the decision record. Stale tab snapshots cannot silently replace a newer saved record through the ordinary save path. Malformed JSON or unsupported checklist values preserve the original text; explicit replacement, original download and separate current-draft download are available. Saved sessions refresh on route remount, while session-only/conflicted work survives visits to the SEA workspace.

Backup restore preflights both decision and shortlist records. These are still independent localStorage writes, not an atomic transaction. A failed first write prevents a second persistent write; selective second-write failure retains visible drafts and the pending backup, reports partial persistence accurately, and offers a guarded retry. Checklist content remains separate from decision backups.

## Decision-useful sensitivity

Cost scenarios now include an explicitly hypothetical 10/20/30/50% increase in monthly spending. It compares base and higher-spend monthly cost, first-year cost, runway and 12-month funding gap. Setup remains unchanged; missing values remain unknown. There is no revenue, tax, financing, FX or probability assumption. The temporary percentage is not persisted or exported, and this is stated visibly and in the methodology.

## Inspectable progress

A public What’s new page explains actual coverage, ways to try the product and remaining limits, with direct links into the globe, decision workspace and city guides. Pricing remains proposed and commercial readiness is not asserted.

## Verification

TypeScript and the complete automated suite run before packaging. New regressions cover shortlist/checklist conflicts, malformed record retention, safe remount refresh, selective restore failures and cost sensitivity mathematics. Final exact test count is retained in the build output. Deployed multi-tab and responsive QA follows publication. Hardware WebGL, physical touch and native PDF output remain unverified in this cloud environment.
