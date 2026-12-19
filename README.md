# Flow Workshop

Flow opens on an interactive globe with 24 market guides and 90-day plans. Zoom manually or choose a destination to explore 3D buildings across New York’s five boroughs and in 23 other city centers. Public briefs can be downloaded and bookmarked on the current device. The NYC research covers all 20 NAICS sectors, the five boroughs, and local evidence about Muslim markets and halal investing.

## Local development

The [Customer reach guide](docs/customer-reach.md) covers city footprint trends, digital access benchmarks, sourcing, channel tests and report exports.

The [Flow Earth guide](docs/flow-earth.md) covers the 24-city globe, New York boroughs, imagery licenses, camera controls, fallback settings and renderer tests.

Build and edit the app directly in this Git repository. Use Vercel exclusively for hosted previews and production. Production runs at [flowworkshop.vercel.app](https://flowworkshop.vercel.app). The Vercel project `flowworkshop` is connected to `RafaTahir/flowworkshop`. Its production branch is `main`. Feature branches receive preview deployments. Verify the Git commit on Vercel before reporting a production update.

Use Node 22. Run `npm ci`, then `npm run dev`. Run `npm test`, `npm run lint` and `npm run build` to check the release. The build includes the app and tooling type checks. The public market guide works in the default isolated review configuration.

The globe is at `/`. Examples of shareable city guides are `/cities/new-york`, `/cities/singapore`, and `/cities/london`. New York’s original planning overview is at `#/nyc`, and sector-specific action plans can be shared, for example `#/entry/new-york?industry=52`. The [borough map](https://flowworkshop.vercel.app/nyc/muslim-markets), [investing guide](https://flowworkshop.vercel.app/nyc/investing) and [industry directory](https://flowworkshop.vercel.app/nyc/industries) have public web addresses with readable summaries and source links. For a specific comparison, share the filtered address, for example `/nyc/investing?filter=selfDirected`. Existing hash links open the corresponding guide. `#/saved` reopens bookmarks, decision workspaces and notebooks.

In the investing guide, choose Products, NYC demand or Launch checks and copy the address to share that section. The link keeps the selected product category. For example, `/nyc/investing?filter=screening#fi-checks` opens the launch checklist with screening tools selected.

Under **NYC demand**, open city, state or wider market evidence to see the original sources and their limits. The [complete research notes](https://flowworkshop.vercel.app/nyc/investing/flow-nyc-halal-investing-research.txt) include every group and the default $10,000 fee example and can be saved without JavaScript.

Choose **Compare annual costs** and tap or speak an example balance. The comparison and research downloads keep that balance. A [fund comparison at $25,000](https://flowworkshop.vercel.app/nyc/investing?filter=fund&balance=25000#fi-costs) shows the annual fund expense alongside the proposed screening subscription.

In **Products**, tap a service or say “pick my own stocks” to see the [self-directed accounts](https://flowworkshop.vercel.app/nyc/investing?filter=selfDirected#fi-products). Each comparison explains who selects the investments, which firm handles trades and what the fees cover. The provider disclosures and their sources also open with JavaScript disabled.

Before choosing an option in the screening pilot, volunteers can open **See what each option includes** to compare a free status with a sample $5 report and alert for the same fictional company. The printed field card includes the example. If a tab already contains answers from the earlier version, the tally download shows separate counts for each version. The [full sample report](https://flowworkshop.vercel.app/nyc/investing#fi-example-report) and [sample change alert](https://flowworkshop.vercel.app/nyc/investing#fi-example-alert) can also be downloaded as text.

The New York planning overview links to each milestone, including `#/entry/new-york?day=60`. Compare two industries at `#/nyc/compare`. The atlas URL remembers the selected borough and measure, for example `/nyc/muslim-markets?borough=queens&layer=households`. Each borough profile offers notes with the chosen measure, its source and a question to investigate locally. The header download covers the whole city. The source library at `#/nyc/sources` includes household banking estimates and a City buyers topic with procurement records and award notices.

The [Muslim affiliation map](https://flowworkshop.vercel.app/nyc/muslim-markets?layer=affiliation) compares each borough’s published 2023 estimate with PRRI’s citywide estimate. Borough notes link to PRRI’s figures and explain the difference between adult affiliation and congregational membership.

The [City buyers brief](https://flowworkshop.vercel.app/nyc/city-buyers) shows FY 2026 transaction counts and contract values for six NYC purchasing categories. Open it from day 30 of the all-industry plan or the industry directory. The page and native text download include the agency workbook, a comparison of two goods buyers, and a school halal-food extension request that illustrates the distributor’s role.

In an industry brief, choose **Openings and closings** to compare employer locations across the five boroughs from March 2022 to March 2023. Share the selected measure or download it with the rest of the brief. The [food services example](https://flowworkshop.vercel.app/nyc/industries/72?measure=openings) shows each borough’s counts. The tables retain Census disclosure flags, industry exclusions and the period measured.

Choose **Change in jobs** or say “change in jobs for finance” to see where payroll employment grew or fell between June 2025 and June 2026. The [finance and insurance brief](https://flowworkshop.vercel.app/nyc/industries/52?measure=jobsTrend) shows both counts, the change and each original county file. Each sector reports private employment except public administration, which combines federal, state and local government. A citywide change requires both counts in all five boroughs. June 2026 figures are preliminary.

`#/client` uses its own Supabase project, one-time access links and server-enforced workspace membership. Client records, credentials and invitation files belong outside this public repository. Keep development overrides in the ignored `.env.development.local`. Public build inputs may contain a publishable database key and HTTPS service URLs only. Keep the private database seed and service-role key on the server or administering machine.

Voice answers support on-device English recognition and an optional consent-based transcription service. A transcript is applied only after confirmation. The microphone is optional on the public planning path.

The [halal investing launch plans](https://flowworkshop.vercel.app/nyc/investing/launch-plans) let a researcher choose a borough by tile or voice, download a six-task plan, and open that borough’s volunteer screening test. Each borough keeps a separate tally in the current tab. The [citywide screening test](https://flowworkshop.vercel.app/nyc/investing/pilot) keeps the collection borough unspecified. Up to ten volunteers per tally can tap or speak their answer to one question. The download records their stated preferences.

Once customers have actually paid, use [Compare paid pilots](https://flowworkshop.vercel.app/nyc/investing/paid-pilots) to compare first payments, acquisition cost and eligible renewals across two cohorts. Each borough launch plan opens its own comparison. Change collection location by tile or voice. Earlier results remain under **Borough unspecified**. After saving, tap the suggested next observation or open the comparison. The download names the collection location, preserves the counts behind each result and flags differences in the recorded prices and observation dates. The blank worksheet includes New York’s recurring-subscription signup and cancellation checklist for offline use.

Volunteers can start in English, বাংলা or العربية and switch before confirming. The downloadable tally groups answers by the language shown at confirmation and includes the translated wording used. Earlier answers without a recorded language stay in their own group.

For a visit with unreliable internet, open the pilot before leaving and keep its tab open to count answers. Save the one-question field card for offline reading or print it with a private tally area. [English field card](https://flowworkshop.vercel.app/nyc/investing/pilot/field-card.html) · [বাংলা field card](https://flowworkshop.vercel.app/nyc/investing/pilot/field-card-bn.html) · [بطاقة المقابلة بالعربية](https://flowworkshop.vercel.app/nyc/investing/pilot/field-card-ar.html)

### Public source audit

Run `node scripts/audit-nyc-sources.mjs --list` to list public NYC research citations without contacting publishers. Run `node scripts/audit-nyc-sources.mjs --check` to opt in to network checks and print a JSON report with UTC timestamps, HTTP statuses, redirect destinations, and access failures. The checker contacts only fixed catalog URLs and stops checking a host that asks it to retry later. Review the publisher’s content, date, scope, and reuse terms before treating a citation as verified.

Reproduce the June employment snapshot with `node --experimental-strip-types scripts/extract-nyc-qcew-trends.mjs --download`. It reads ten county CSVs and prints the snapshot after validating them. To check previously saved files, pass their directory in place of `--download`. Set `FLOW_QCEW_TREND_CSV_DIR` to the same directory to include the raw-file comparison in `npm test`.

## Implementation and research plan

1. Open with the outcome. Give visitors the New York 30/60/90-day plan in one tap and show the download on the first results screen.
2. Let visitors tailor the plan by selecting a city and industry. Use tiles and confirmed voice answers for longer workflows. Keep existing city guides and saved work accessible.
3. Build the NYC baseline for all 20 NAICS sectors. Show demand evidence, establishments, applicable public rules, demographic context, source dates and missing values.
4. Give Muslim markets a dedicated borough map and investing research page. Identify what each layer measures and link to the original estimates. Keep observed local activity separate from forecasts of paid demand.
5. Compare the client's monthly subscription with self-directed investing, screening subscriptions, managed portfolios and funds. Record the proposed Shariah review process, product boundaries and unresolved legal questions in the private workspace.
6. Validate distribution and paid demand with two voluntary pilots. Record each cohort’s channel, price, acquisition spend, conversions and renewals. Review the result at days 30, 60 and 90 before expanding.
7. Keep building the NYC Muslim-market work during active sessions until the owner explicitly says to stop. Use the next unresolved decision to select, verify and deliver each increment.

## Ongoing NYC research

Record each verified improvement and the next research action between sessions. No unattended schedule is configured.

The next commercial evidence comes from customers who choose to pay for a screening subscription. A facilitator can compare two opt-in cohorts in one browser tab and download the results. The private workspace additionally supports saved client comparisons and targets when configured. Keep unknowns blank until the client has observations. Continue checking provider prices, borough-level evidence and subscription regulations against dated sources.
# Pricing and the Market Decision Workbook

The public [pricing and comparison page](https://flowworkshop.vercel.app/pricing) includes a free example and lets visitors compare two of the 24 cities. The paid product is a four-sheet editable workbook for one city pair at US$39 before applicable tax. The site shows the sample while checkout is unavailable.

The [commercial model](docs/FLOW_COMMERCIAL_PLAN.md) explains the customer, offer and unit economics. The [merchant setup guide](docs/workbook-checkout.md) covers Stripe onboarding, Vercel settings, verified delivery and recovery. Regenerate the downloadable example after changing its source findings with `node --experimental-strip-types scripts/write-workbook-sample.mjs`.
