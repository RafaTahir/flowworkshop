# Flow commercial model

## Current offer

Flow serves founders and small advisory teams deciding where to run their first market test. The globe and free city guides help a visitor discover a relevant market. Each guide links to a two-city comparison with a free, downloadable example. The buyer pays for a reusable decision document and planning tools.

| Product | Customer outcome | Price |
| --- | --- | --- |
| City explorer | Read all 24 guides, follow original sources and download a 90-day checklist | Free |
| Market Decision Workbook | Compare two chosen cities in Excel. Set decision weights, follow source links, estimate break-even and assign a local pilot | US$39 per pair, paid once, plus applicable tax |

The unit of sale is a city pair. A repeat download of that purchase is available in the same browser for 90 days, and the downloaded file can be kept. The first product fits an occasional expansion decision. Recurring revenue would require a recurring customer need, such as ongoing evidence updates or team reviews.

**Acquisition.** Send a prospective buyer to a relevant city guide or a direct comparison like `/pricing?city=nairobi&compare=lagos`. The free evidence preview and sample let them assess quality before purchase. The paid workbook's four worksheets are generated from the pair they choose.

**Economics.** At 25 paid pairs, gross product sales before tax and refunds would be US$975. This is an illustration. Track contribution per purchase as the selling price less refunds, payment costs, variable hosting and support. Compare that contribution with acquisition cost before buying traffic. Staff time for maintaining citations and local content is a separate operating cost.

**Validation.** Review sample downloads, completed paid orders, refunds and support requests for the same period when those measurements are available. Ask early buyers whether the scorecard helped them choose a pilot. US$39 is an initial price, with no claim of validated willingness to pay.

**Activation.** The pricing page can operate in sample-only mode. Stripe account onboarding and merchant configuration are needed before it offers live checkout. See [workbook checkout operations](./workbook-checkout.md).

## Earlier research and pricing hypotheses

Research date: 6 November 2026. This is a strategy proposal, not validated demand, revenue, a customer commitment or permission to begin billing.

## Recommended first customer and job

Start with a founder or small expansion team choosing among two to four international cities for a service or digital business. The job is to produce a defensible location decision: setup feasibility, customer access, hiring/operating assumptions, unresolved blockers and next actions. This is narrower than “find the best place to build any business.” Retail catchment analysis and industrial site selection require different local datasets and should be separate later products.

Flow’s wedge should be an approachable decision workflow with a visible evidence trail. The globe is an acquisition and navigation experience. It is not the product’s defensibility. The defensibility must come from useful coverage, source maintenance, saved projects, advisor/team workflow and trustworthy exports.

## What comparable products establish

These are vendor descriptions, not independently verified performance claims. Public pricing was read on the research date; no quotes, subscriptions or trials were requested.

1. **fDi Benchmark** targets investment agencies, corporates and consultants. Its page describes more than 1,000 locations, 2,500 quality/cost data points and 153 sectors, plus account management and training. The inspected page offers a demo rather than a public price. Lesson: serious location selection is sector-specific and data-intensive. Flow cannot credibly claim equivalent breadth from 24 setup guides. https://www.fdibenchmark.com/
2. **Dealroom.co** is startup/company ecosystem intelligence, not a direct incorporation tool. Its USD page shows a 10-seat example of Premium at $288 per seat/month and $34,500/year, with a minimum three seats and annual upfront billing; those rounded displayed figures are not a single-seat quote. API access is separately priced by usage. Lesson: exports, seats and licensed data access are commercial units. It does not establish willingness to pay for Flow. https://dealroom.co/pricing-usd
3. **Smappen** focuses on franchise and multi-unit territory mapping. Its inspected pricing page shows Free/Essential/Pro/Advanced, geographic/data coverage in seven countries and limits around areas, imports, exports and reports. Exact paid amounts were not present in the readable page, so none are inferred. Lesson: tightly specify the buyer, geographic coverage and workflow limits. https://www.smappen.com/pricing/
4. **CARTO** sells spatial analytics with consumption-based and committed tiers. Its current page contains both “no upfront commitment” marketing and a twelve-month contract footnote, so actual commercial terms need a quote. No exact price is asserted here. Lesson: cloud analytics and external location services create metered costs; usage limits must track actual cost drivers. https://www.carto.com/pricing/
5. **Esri ArcGIS Business Analyst** combines demographic, business, lifestyle, spending and census data with mapping and site analysis. Its licensing page separates user types, premium credits and Standard/Advanced/Enterprise offerings; pricing varies by region. Lesson: a sourced geographic map is not equivalent to licensed business/demand data. https://www.esri.com/en-us/arcgis/products/arcgis-business-analyst/buy
6. **Placer.ai** describes site selection based on visitation, trade areas, demographics and competition; its FAQ offers customized subscription quotes. Its US-site coverage and mobility-derived evidence solve a more specific physical-location job than Flow currently can. Lesson: do not claim footfall, vacant-site suitability or sales forecasts from OSM geometry. https://www.placer.ai/site-selection-analytics

## Proposed packaging to test

- **Explorer: free.** Public city orientation, official links, globe, a browser-local shortlist and limited local decision workflow. This is available in the current review. Measure whether it leads to a completed decision, not just map engagement.
- **Builder: $39 USD/month hypothesis.** One user, three active location projects, structured evidence, version history and useful exports. A $99 per-project alternative should be tested because many founders have episodic rather than recurring needs. Neither price is validated or enabled.
- **Team: $149 USD/month hypothesis, five seats.** Ten active projects, shared criteria, comments, assignments and decision approval history. Additional-seat pricing should wait for actual collaboration use and costs. Do not promise collaboration until identity and authorization are implemented and tested.
- **Enterprise: scoped quote.** Private datasets, licensed APIs, SSO, agreed coverage/refresh cadence, access logs and support obligations. Do not offer an SLA or unlimited premium data before supplier and operating costs are known.

A tier should buy capacity, collaboration and workflow, not a different level of truth. All tiers must expose sources, dates, coverage limitations and missing values.

## Validation sequence and decision gates

These are proposed experiments and thresholds, not completed work:

1. Interview 12–15 people who have made or are actively making a cross-border location decision. Ask about the last decision, evidence collected, spend, delays and their actual decision document. Do not lead with the globe or ask only whether they like the idea.
2. Run five concierge studies for the narrow customer segment using their real two-to-four-city shortlist. Track research time, missing inputs and where the generated memo changes the decision. Obtain permission before collecting confidential documents.
3. Test subscription versus one-project pricing with explicit, non-binding offers. A useful gate is at least three customers choosing a paid pilot with a defined deliverable, not survey enthusiasm. Do not charge until the product, terms and fulfillment process support the promise.
4. Track activation as a sourced comparison plus a saved decision memo. Proposed quality gate: four of five pilot users complete the key workflow without assistance and can correctly explain what is sourced, assumed and missing.
5. Record support and research hours per project. Keep an internal cost model for licensed data, analyst review, hosting, payment processing, support and refunds. Do not use an invented gross-margin estimate.
6. Choose a narrower market if customers repeatedly need datasets Flow cannot license or maintain economically. Add depth in the chosen corridor before expanding city count.

## Six paid-readiness gates

1. **Evidence operations:** each fact has geography, source, source-read date, effective date when known, language, applicable entity/activity, next review date and conflict status. Remove stale/conflicting claims from defaults rather than presenting them as current.
2. **Commercial data rights:** inventory every dataset and package, document commercial display/export/cache rights, and keep ODbL-derived geometry separate from proprietary evidence. Do not use community tile endpoints as an unrestricted production backend.
3. **Security and durable projects:** authenticated ownership, server-side authorization, tenant-isolation tests, backups/restore, deletion/export, secrets handling and incident response. Browser-local storage alone is not a paid team workspace.
4. **Billing and terms:** clear seller, currency, total/recurrence, cancellation/refund terms, privacy policy and support contact. Use a verified payment flow; never simulate checkout success.
5. **Decision quality:** missing inputs remain missing; country and city data are not conflated; data observation dates are distinct from retrieval; user preference scores are not forecasts. Test the formulas and exports against adverse inputs.
6. **Operational support:** named support process, monitoring, accessibility/device QA, performance budgets, coverage-change handling and service expectations that match resources.

## Constraints at the November research date

The current preview is a local-first, source-backed prototype. It has no billing, shared accounts, server-persisted global projects, paid data feed or validated customer demand. It has 24 setup guides and one city-scale geographic pilot. Those are real improvements, but they do not establish a viable business by themselves. The next valuable work is testing the decision workflow with the right buyers and deepening licensed evidence for their specific use case.

## Decision-research coverage, 6 November 2026

Four focused city pilots now have deeper launch research: Singapore (three activities), Kuala Lumpur, London and New York (software/consultancy examples). These are six routes and 28 workstreams, not universal launch clearances. New York adds 16 official sources and explicitly separates foreign ownership, formation jurisdiction, tax information returns and beneficial-ownership reporting. Expanding this editorial layer is not a substitute for live cost/demand data, independent specialist review, customer validation, accounts, durable global projects or paid subscriptions.
