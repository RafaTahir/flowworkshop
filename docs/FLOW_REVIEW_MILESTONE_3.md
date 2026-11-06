# Flow Workshop milestone 3

Prepared 6 November 2026. Continuing product development, not acceptance or readiness to charge. Original production Flow and its database remain unchanged.

## Decision quality

- Board-style Decision Brief brings the mandate, shortlisted cities, cost assumptions, current-scope user preferences, unresolved research and a complete source register together. Cities remain in shortlist order. It never declares a winning city, compliance approval or validated evidence. The printable report retains limitations and source attribution.
- Changing the model, sector, goal or timing now invalidates prior feasibility support and preference calculations until the user reviews them again. Notes and ratings remain visible. Renaming a project does not invalidate them.
- A date control with an explicit Use today action supports deliberate review without relying on browser-specific date-input behavior.
- Three deeper Singapore research routes: software/consultancy, physical retail and food/beverage. Twelve scoped workstreams cite fifteen official sources, each with applicability, evidence to collect and caveats. Source conflicts and unavailable GoBusiness detail are disclosed. These are not personalized licence or work-permission decisions.

## Protect the user's work

- Currency input parsing is shared by live calculations and backup/restore. Bounded exponent notation is preserved; unsupported numbers and non-finite derived runway do not become invented results.
- The largest supported escaped/multibyte workspace round-trips through the 8MiB validated backup format.
- Failed browser-storage writes keep decision edits in memory across route changes. Conflicting tabs cannot silently overwrite a newer saved decision. The user can keep a private backup before explicitly loading the saved version.
- Malformed or unsupported saved data is retained until explicit recovery. The original unreadable text can be downloaded. Recovery and restore check for intervening changes.
- Restoring a backup does not overwrite a different saved decision after a detected tab conflict.

## Verification and limitations

- Automated tests and TypeScript cover calculations, schema validation, escaped scope strings, concurrent-session protection, corrupt-state recovery, independent city data, feasibility and new brief summaries. Exact check count is recorded with the build output.
- A public review-only page loads the deployed app at 390×844, 320×568, 844×390 and 1024×768 CSS viewports. This is responsive-layout QA, not real touch or device/GPU validation.
- Browser QA is performed on the deployed public Workshop, not a localhost preview or the user's desktop. New milestone visual checks follow deployment and are reported separately.
- Actual WebGL/GPU and physical touch remain unverified in this cloud browser. Software-sphere fallback has been visually verified and is labeled in the product.
- Accounts, team synchronization, billing, licensed live-demand/cost feeds and validated customer demand are not active. The pricing tiers remain clearly marked proposals.
