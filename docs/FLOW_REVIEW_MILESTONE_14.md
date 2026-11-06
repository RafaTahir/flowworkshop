# Flow Workshop milestone 14

Prepared 6 November 2026. Continued work, not a commercial launch. Native version and deployment records establish publication status.

## Budget integrity

A floating-point remainder from decimal arithmetic could incorrectly send an exactly funded scenario to a cash-gap action, while the visible gap rounded to zero. The sensitivity calculation now suppresses only scale-aware binary arithmetic noise. It does not round user inputs, convert currencies, hide a cent-sized shortfall within the supported input range, or model financing/revenue. Tests exercise the calculation, decision brief and guided next action.

A second audit found that the complete budget-evidence signature could exceed its original 8,192-character import bound when notes and scope contained JSON-escaped characters. The bounded full match now allows 65,536 characters, sufficient for all supported fields. Long notes retain their current-review status across reload and backup without dropping their source content. Existing older records whose signature was already truncated remain in need of explicit review; the app does not manufacture their earlier approval.

## Verification and publication state

211 automated tests, TypeScript, zero-warning ESLint and an isolated-review production build pass. Independent code review checked the tolerance near the 1-trillion input ceiling and the worst-case escaping bound. The preceding milestone's missing deployment result was reconciled through read-only version history, then its exact saved version was published once under renewed authorization. Version 13 is verified live, including Singapore map zoom, layer and reset controls. This candidate consolidates the subsequent improvements; it uses the same isolated Workshop identity and public audience. Original Flow and its database remain untouched.

## Preserving the existing SEA workspace

The inherited SEA shortlist no longer writes default selections on page load. Only explicit selection changes or recovery actions persist the existing version-one envelope. Unsupported saved records remain intact; failed drafts and newer saved copies are not silently merged. Recovery offers original/draft downloads, confirmed load/replace and retry. StrictMode replay and cross-tab races are tested at the session/hook boundary; localStorage still has no atomic compare-and-swap.

Export notices are now React text, not raw HTML. A provider/library error cannot insert markup through that notice. Duplicate requests are guarded, settlement after unmount does not update the discarded UI, and the success state says download requested rather than claiming delivery. Three focused tests exercise these controls. Reference-template labels no longer imply a paid or independently verified report.

## Deferred report loading

The two report-tool components now load only when the user opens the relevant opted-in reference view. In the measured local build, the main SEA research chunk fell from roughly 650 KB gzip to 226 KB gzip. This is a bundle-size observation, not a measured mobile speed or Core Web Vitals claim. PDF/XLSX/PPT functionality stays available behind the same explicit reference-mode boundaries. Cloud-browser verification of the unpublished version remains pending.

The globe's delayed renderer initialization now uses the most recently selected imagery layer. No GPU behavior is claimed as physically verified. Unnecessary collection-attempt narration was removed from the map credits; dataset origins, license, boundaries, limitations and file download remain intact.

## Historical hiring context, with explicit limits

Two BLS OEWS observations add role-specific context for New York research: software developers (SOC 15-1252), published annual mean US$152,100, and management analysts (SOC 13-1111), US$131,980. Both describe May 2023 and the historical New York–Newark–Jersey City, NY–NJ–PA metro, not NYC alone, a current offer, total compensation or a contractor rate. The cards state the 2,080-hour annualisation and employee-population limitations. Methodology, exclusions, boundaries and public-domain reuse links appear with the data and travel into text/print exports. The observations never populate a user budget.

Source table: https://www.bls.gov/oes/2023/may/oes_35620.htm
Definitions: https://www.bls.gov/oes/oes_ques.htm
Vintage methodology: https://www.bls.gov/oes/2023/may/oes_tec.htm
Vintage boundaries: https://www.bls.gov/oes/2023/may/msa_def.htm
Reuse: https://www.bls.gov/bls/linksite.htm

No new Singapore occupation value was verified, so none was added. Research date is not an observation date, and neither BLS figure is described as the latest available. This brings the pending setup/context inventory to 111 facts; the preceding version-13 checkpoint has 109 before this candidate is published and verified.

## Exported amounts and currency recovery

The text memo applies the same numeric validity rules as the visible brief. An invalid draft amount remains unknown and is identified as excluded, rather than being printed as an ordinary cost. Unsupported or missing currencies attached to financial amounts now reject parsing/restoration instead of silently relabeling those amounts as USD. Browser recovery preserves the original bytes, prevents automatic overwrite, retains any current draft and guards an explicit replacement against concurrent edits. Empty legacy cost records remain readable.

## Runway interpretation

A shared state description now distinguishes incomplete inputs, setup that is not funded, deliberate zero monthly spending, a finite estimate and an out-of-range calculation. The costs view, sensitivity table, printed brief and text memo use the same interpretation. Component-harness tests exercise the actual three views; this is not a substitute for deployed layout and real-device verification.

## Hiring comparison remains bounded

Further official-source research found the ONS regional occupation table, but no London occupation cell was verified. UK and US software classifications differ, and actual annual earnings must not be compared with a 2,080-hour annualised wage as if they were equivalent. No London salary, labor-cost ratio or automated ranking was added.
