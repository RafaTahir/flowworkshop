# Flow Workshop checkpoint 19: Singapore work-route timing

The three Singapore launch routes now share a read-only, source-linked comparison section. It separates:

- Singapore fixed monthly salary (including fixed monthly allowances) from Malaysia EP basic salary (excluding allowances and other payments). No FX conversion, hiring-cost estimate or country ranking is supplied.
- Stage 1 qualifying salary: higher schedule for new applications from 1 January 2027; renewals of passes expiring from 1 January 2028.
- COMPASS C1 benchmarks: August 2026 release for new applications from 1 January 2027; renewals of passes expiring from 1 July 2027.
- COMPASS C2 qualification lists: November 2026 releases for new and renewal applications from 1 January 2027. Individual qualifications have not been assessed.
- FCF advertising requirements/exemptions from COMPASS requirements. The fewer-than-10 employee advertising exemption and fewer-than-25 PMET default-score treatment are different rules and populations.

Nine official-source records were added (eight MOM references and one Malaysian ESD comparison reference), taking the Singapore register from 15 to 24. Read/publication/effective dates remain distinct; exact publication days are not invented for release-month-only lists. The same notes, sources, scope and policy-date meanings are included in each Singapore route export. The route UI and exports for other cities do not receive these Singapore-specific notes.

The underlying independent audit is retained outside the checkout as flow-singapore-pass-date-audit.md. The separate experimental date-routing prototype was not integrated. This checkpoint adds no personal fields, eligibility decisions, automatic confirmations, stored user data or backup-schema changes. It does not assess a founder, work role, salary, qualifications or exception.

Validation: 229 tests, TypeScript, zero-warning ESLint and production build. Three new tests exercise actual React route rendering, source resolution, policy distinctions, all three Singapore route exports, date metadata and absence of note leakage into other cities. The old source-count assertion was updated for the nine traceable new records. Post-publication browser verification remains necessary. Original Flow production/database/access and existing Workshop workspace data are unchanged.
