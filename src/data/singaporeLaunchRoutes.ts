/**
 * Bounded Singapore launch research, based on official pages read on 2026-11-06.
 * These are research steps, not an assessment of a founder, activity or address.
 * Source read dates are not publication dates, approval dates or freshness promises.
 */
export const SINGAPORE_LAUNCH_REVIEWED_AT = '2026-11-06' as const;

export interface SingaporeLaunchSource {
  readonly title: string;
  readonly agency: string;
  readonly url: string;
  readonly readAt: typeof SINGAPORE_LAUNCH_REVIEWED_AT;
  readonly verification: 'official-page-content-read';
  readonly supports: string;
  readonly scope?: string;
  readonly publishedAt?: string;
  readonly policyDates?: readonly { readonly date: string; readonly meaning: string }[];
}

export const SINGAPORE_LAUNCH_SOURCES = {
  acraActivity: {
    title: 'Business activities and additional licences',
    agency: 'Accounting and Corporate Regulatory Authority (ACRA)',
    url: 'https://www.acra.gov.sg/register/business/choosing-reserving-a-business-name/reserving-bizfile/',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Business activity classification and the official route to GoBusiness licence discovery.',
  },
  acraForeigners: {
    title: 'Registration requirements and rules for foreigners',
    agency: 'ACRA',
    url: 'https://www.acra.gov.sg/register/business/requirements-eligibility/',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Corporate service provider, local-resident roles and separate work-pass questions for foreign founders.',
  },
  momEntrePass: {
    title: 'EntrePass eligibility and excluded businesses',
    agency: 'Ministry of Manpower (MOM)',
    url: 'https://www.mom.gov.sg/passes-and-permits/entrepass/eligibility',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Specialist founder criteria for venture-backed or innovative-technology businesses, including excluded activities.',
  },
  momEmploymentPass: {
    title: 'Employment Pass eligibility',
    agency: 'MOM',
    url: 'https://www.mom.gov.sg/passes-and-permits/employment-pass/eligibility',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Stage 1 age/sector salary requirements and separate COMPASS criteria/exemptions. New-application dates and existing-pass expiry dates have different roles.',
    scope: 'Singapore EP; candidate age and employer sector matter',
    policyDates: [{ date: '2027-01-01', meaning: 'Higher Stage 1 salary schedule for new applications from this date.' }, { date: '2028-01-01', meaning: 'Higher Stage 1 salary schedule for renewals of passes expiring from this date; not the renewal-submission date.' }],
  },
  momFixedSalary: {
    title: "What is a fixed monthly salary?",
    agency: "MOM",
    url: "https://www.mom.gov.sg/faq/employment-pass/what-is-a-fixed-monthly-salary",
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    scope: "Singapore EP salary definition",
    supports: "Basic salary plus fixed monthly allowances; excludes variable pay, dividends, benefits in kind and employer pension/provident contributions.",
  },
  momFinancialSector: {
    title: "Financial-services sector classification",
    agency: "MOM",
    url: "https://www.mom.gov.sg/faq/employment-pass/how-do-i-know-if-my-company-is-considered-part-of-the-financial-services-sector",
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    scope: "Employer activity; not only the candidate job title",
    supports: "Financial-sector classification includes listed finance and related services. A generic software label does not establish the applicable branch.",
  },
  momEp2026Announcement: {
    title: "Partnering businesses and workers to thrive in a changed world",
    agency: "MOM",
    url: "https://www.mom.gov.sg/newsroom/press-releases/2026/0303-partnering-businesses-and-workers-to-thrive-in-a-changed-world",
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    scope: "3 March 2026 announcement; paragraph 14",
    supports: "Announces higher qualifying salary requirements, with separate new-application and renewal timing.",
    publishedAt: '2026-03-03',
  },
  momEp2026Factsheet: {
    title: "Foreign-workforce policy factsheet",
    agency: "MOM",
    url: "https://www.mom.gov.sg/-/media/mom/documents/press-releases/2026/factsheet-on-foreign-workforce-policies-03032026.pdf",
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    scope: "Annex B and FAQ 1; linked from the 3 March 2026 release",
    supports: "Age and sector tables and the renewal-expiry-date trigger. No separate PDF publication timestamp is inferred.",
  },
  momCompassC1: {
    title: "COMPASS C1 salary benchmarks",
    agency: "MOM",
    url: "https://www.mom.gov.sg/passes-and-permits/employment-pass/eligibility/compass-c1-salary-benchmarks",
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    scope: "COMPASS salary points; distinct from Stage 1",
    supports: "August 2026 benchmark release: new applications from January 2027 and renewals of EPs expiring from July 2027.",
    policyDates: [{ date: '2027-01-01', meaning: 'August 2026 C1 benchmarks for new applications from this date.' }, { date: '2027-07-01', meaning: 'August 2026 C1 benchmarks for renewals of EPs expiring from this date.' }],
  },
  momCompassC2Institutions: {
    title: "COMPASS C2 top-tier institution list",
    agency: "MOM",
    url: "https://www.mom.gov.sg/-/media/mom/documents/work-passes-and-permits/compass/compass-c2-list-of-top-tier-institutions-upcoming.pdf",
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    scope: "Released November 2026; no exact release day supplied",
    supports: "List applies to new and renewal applications from January 2027. Individual institutions and qualifications were not exhaustively audited.",
    policyDates: [{ date: '2027-01-01', meaning: 'November 2026 list applies to new and renewal applications from this date, not pass-expiry dates.' }],
  },
  momCompassC2Qualifications: {
    title: "COMPASS C2 degree-equivalent qualification list",
    agency: "MOM",
    url: "https://www.mom.gov.sg/-/media/mom/documents/work-passes-and-permits/compass/compass-c2-list-of-degree-equivalent-qualifications-upcoming.pdf",
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    scope: "Released November 2026; no exact release day supplied",
    supports: "List applies to new and renewal applications from January 2027. Individual qualifications were not assessed.",
    policyDates: [{ date: '2027-01-01', meaning: 'November 2026 list applies to new and renewal applications from this date, not pass-expiry dates.' }],
  },
  momFairConsideration: {
    title: "Consider all candidates fairly before applying for an Employment Pass",
    agency: "MOM",
    url: "https://www.mom.gov.sg/passes-and-permits/employment-pass/consider-all-candidates-fairly",
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    scope: "New EP applications; FCF and stated advertising exemptions",
    supports: "Ordinary 14-consecutive-day advertisement and fair consideration requirement; fewer than 10 employees is an advertising exemption, not a COMPASS exemption.",
  },
  malaysiaEpSalaryDefinition: {
    title: "Malaysia revised expatriate salary policy FAQ",
    agency: "Immigration Department of Malaysia, ESD",
    url: "https://esd.imi.gov.my/portal/pdf/Revised_Expatriate_Salary_Policy_FAQ.pdf",
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    scope: "Malaysia basic-salary definition for comparison only",
    supports: "Basic salary excludes allowances and other payments. This reference does not assess a Malaysian application or complete route eligibility.",
  },
  uraChangeOfUse: {
    title: 'Changing the use of your property',
    agency: 'Urban Redevelopment Authority (URA)',
    url: 'https://www.ura.gov.sg/guidelines/property-and-business-owners/business-owners/change-use-of-property-for-business/',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Address-specific planning checks before lease or renovation commitments; other approvals remain separate.',
  },
  uraApprovedUse: {
    title: 'Enquiry on approved use of premises',
    agency: 'URA',
    url: 'https://eservice.ura.gov.sg/EnquiryOnApprovedUse/',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Start with URA SPACE; a paid approved-use enquiry does not determine whether a proposed change is allowed.',
  },
  uraHomeOffice: {
    title: 'Home Office Scheme',
    agency: 'URA',
    url: 'https://www.ura.gov.sg/guidelines/property-and-business-owners/business-owners/home-business/home-office-scheme/',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Administrative home-office use, registration authority, residential conditions and restrictions on customer visits.',
  },
  cybersecurityLicence: {
    title: 'Cybersecurity service provider licence',
    agency: 'Cybersecurity Services Regulation Office (CSRO)',
    url: 'https://www.csro.gov.sg/how-to/apply-for-licence/',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Penetration testing and managed SOC monitoring licensing, exceptions and current certification conditions.',
  },
  acraAfterRegistration: {
    title: 'Post-registration guide: sole proprietorship or partnership',
    agency: 'ACRA',
    url: 'https://www.acra.gov.sg/register/business/after-registering/sole-proprietorship-or-partnership/',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Post-registration research prompts, including DPO appointment, licences, employer duties and tax.',
  },
  customsProductControls: {
    title: 'Controlled and prohibited goods for imports',
    agency: 'Singapore Customs',
    url: 'https://www.customs.gov.sg/doing-business/import-operations/import-procedures/controlled-and-prohibited-goods-for-imports/',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Product-code checks and competent-authority requirements before importing controlled goods.',
  },
  hsaCosmetics: {
    title: 'Cosmetic product notification',
    agency: 'Health Sciences Authority (HSA)',
    url: 'https://www.hsa.gov.sg/cosmetic-products/cosmetic-product-notification/submit/',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Manufacturer/importer notification requirements and the distinction between notification and product approval.',
  },
  scdfPlanApproval: {
    title: 'Fire safety plan approval',
    agency: 'Singapore Civil Defence Force (SCDF)',
    url: 'https://www.scdf.gov.sg/fire-safety-services-listing/plans-submission-process/plan-approval',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Fire-safety works and relevant changes of use; qualified-person submissions, exemptions and minor works routes.',
  },
  sfaBusinessFormats: {
    title: 'Which food businesses need a licence or permit?',
    agency: 'Singapore Food Agency (SFA)',
    url: 'https://www.sfa.gov.sg/food-retail/licence-permit/businesses-that-need-licence-permit-for-food-retail',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Food Shop, Food Stall, supermarket and hawker distinctions, with format-specific exceptions.',
  },
  sfaApplication: {
    title: 'Food retail application process',
    agency: 'SFA',
    url: 'https://www.sfa.gov.sg/food-retail/licence-permit/application-process-fees-for-licence-permit-for-food-retail',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Layout review, supporting documents, pre-licensing checks and non-transferable licences.',
  },
  spfLiquor: {
    title: 'Liquor licensing',
    agency: 'Singapore Police Force (SPF)',
    url: 'https://www.police.gov.sg/E-Services/Apply-for-Liquor-Licence',
    readAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    verification: 'official-page-content-read',
    supports: 'Separate liquor-supply licensing, exemptions and premises-related supporting documents.',
  },
} as const satisfies Readonly<Record<string, SingaporeLaunchSource>>;

export type SingaporeLaunchSourceId = keyof typeof SINGAPORE_LAUNCH_SOURCES;
export type SingaporeLaunchRouteId = 'digital-services' | 'physical-retail' | 'food-beverage';
export type SingaporeLaunchGate = 'activity' | 'premises' | 'founder' | 'operations';

export interface SingaporeLaunchStep {
  readonly id: string;
  readonly gate: SingaporeLaunchGate;
  readonly title: string;
  /** A research action for the user, not an action Flow has performed. */
  readonly action: string;
  readonly finding: string;
  readonly appliesWhen: string;
  /** Suggested evidence to obtain, not a regulator-mandated document list. */
  readonly evidenceToCollect: string;
  readonly caveat: string;
  readonly sourceIds: readonly SingaporeLaunchSourceId[];
}

export interface SingaporeLaunchRoute {
  readonly id: SingaporeLaunchRouteId;
  readonly title: string;
  readonly summary: string;
  readonly appliesTo: string;
  readonly outsideScope: string;
  readonly decisionGate: string;
  readonly reviewedAt: typeof SINGAPORE_LAUNCH_REVIEWED_AT;
  readonly steps: readonly [SingaporeLaunchStep, SingaporeLaunchStep, SingaporeLaunchStep, SingaporeLaunchStep];
}

export const SINGAPORE_LAUNCH_RESEARCH_LIMITS = [
  'A research starting point, not legal, immigration, planning or licensing approval. Recheck the current official pages for the actual activity, founder and unit.',
  'No founder eligibility, address suitability, rent, launch cost or approval timeline has been established. These pathways are not exhaustive compliance checklists.',
  'GoBusiness licence-adviser content could not be retrieved in this research pass. The verified ACRA page links to the adviser; no completed licence search is claimed.',
  'For EntrePass details, use MOM as the specialist source. ACRA and MOM differed on incorporation timing when read, so no application-window claim is reproduced here.',
] as const;

export const SINGAPORE_LAUNCH_ROUTES: readonly SingaporeLaunchRoute[] = [
  {
    id: 'digital-services',
    title: 'Software or consultancy',
    summary: 'Separate the service being sold, the work location and the founder’s permission to work.',
    appliesTo: 'Software development, digital products and business or IT consulting being considered for a Singapore base.',
    outsideScope: 'This is not a finding that every software or consulting activity is unlicensed. Regulated professional, financial, telecoms or other services need their own activity review.',
    decisionGate: 'Can the actual service and founder operate from the proposed address, with a documented licence and work-route assessment?',
    reviewedAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    steps: [
      {
        id: 'digital-activity',
        gate: 'activity',
        title: 'Describe the service, then check licences',
        action: 'List the deliverables and customer-facing activities, select the relevant SSIC activity and follow ACRA’s link to the GoBusiness licence adviser. Check the responsible regulator for any specialised service.',
        finding: 'ACRA says licence needs depend on the activity. For example, CSRO licenses penetration testing and managed SOC monitoring, including advertising those licensable services.',
        appliesWhen: 'For every model; the CSRO example applies only if the offer falls within those cybersecurity service definitions.',
        evidenceToCollect: 'A service inventory with the matching regulator, licence result and unresolved classification questions for each activity.',
        caveat: 'An “IT consultancy” label is not a licensing decision. Check CSRO exceptions and current certification conditions rather than applying its rule to all software work.',
        sourceIds: ['acraActivity', 'cybersecurityLicence'],
      },
      {
        id: 'digital-founder',
        gate: 'founder',
        title: 'Resolve the founder’s operating route',
        action: 'Separate ownership and incorporation from who will work in Singapore. Review the entity’s local-resident role, filing arrangements and each founder’s existing pass or proposed work route.',
        finding: 'ACRA directs foreign founders to a corporate service provider and requires a work pass for relocation to run the business. EntrePass has specific venture/technology and founder criteria; EP has a separate assessment.',
        appliesWhen: 'A founder is foreign, already holds a Singapore pass, or intends to relocate and work for the venture.',
        evidenceToCollect: 'An entity/role outline plus a pass-specific assessment of the founder, proposed duties and business model.',
        caveat: 'Neither incorporation nor calling the business a startup establishes work eligibility. Check MOM’s current requirements, exact age/sector salary table and the correct new-application or renewal-expiry date; Stage 1 and COMPASS do not share every date trigger.',
        sourceIds: ['acraForeigners', 'momEntrePass', 'momEmploymentPass'],
      },
      {
        id: 'digital-premises',
        gate: 'premises',
        title: 'Choose a workable office arrangement',
        action: 'Identify the exact home or commercial unit. For a home office, check URA/HDB registration and conditions. For commercial space, verify approved use and any proposed change before committing.',
        finding: 'URA’s Home Office Scheme is for administrative activities, keeps the home residential and does not permit customer visits. Commercial premises need their own use check.',
        appliesWhen: 'Choosing a registered operating base, planning client meetings or deciding whether staff can work at the premises.',
        evidenceToCollect: 'The address, intended onsite activities, customer-visit plan, occupancy details and applicable permission or registration route.',
        caveat: 'A residential address or serviced-office offer is not evidence that the proposed onsite activity is allowed. Apply the conditions for the actual property type.',
        sourceIds: ['uraHomeOffice', 'uraChangeOfUse'],
      },
      {
        id: 'digital-operations',
        gate: 'operations',
        title: 'Assign post-registration responsibilities',
        action: 'Name the person responsible for data protection and list the client/user data the service will handle. Use the entity-appropriate official guidance to assign licensing, hiring and tax follow-up.',
        finding: 'ACRA’s post-registration guide identifies DPO appointment and separate operational duties; registration is not the last setup step.',
        appliesWhen: 'Preparing to serve clients, collect user information or hire people.',
        evidenceToCollect: 'A named compliance owner and an open-questions list for the actual data flows, workforce and chosen entity.',
        caveat: 'The linked ACRA guide is for sole proprietorships and partnerships. Its general prompts do not establish company-specific tax or filing requirements, or complete PDPA compliance.',
        sourceIds: ['acraAfterRegistration'],
      },
    ],
  },
  {
    id: 'physical-retail',
    title: 'Physical retail',
    summary: 'Test the product mix and unit before treating a shop lease as a viable launch plan.',
    appliesTo: 'A permanent customer-facing shop, with a defined product range and sourcing model.',
    outsideScope: 'Temporary fairs, food preparation, manufacturing and specialised goods may need different or additional pathways. The cosmetics example is not a rule for all retail.',
    decisionGate: 'Can this product mix be sourced and sold from this unit, and can the intended operator lawfully work there?',
    reviewedAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    steps: [
      {
        id: 'retail-products',
        gate: 'activity',
        title: 'Screen products and import responsibilities',
        action: 'Build a product list and identify who imports each item. Check activity licences via ACRA’s GoBusiness link and, for imports, Customs’ HS/CA checker and the responsible product regulator.',
        finding: 'Controlled imports need the relevant authority’s authorisation. As a specific example, HSA requires cosmetic manufacturers/importers to notify products before supply, subject to stated exceptions.',
        appliesWhen: 'For all retail product ranges; import checks apply when the business imports goods, and the HSA example applies to cosmetics.',
        evidenceToCollect: 'A product-by-product record of supplier, importer, classification, regulator and outstanding licence or notification checks.',
        caveat: 'A supplier’s notification does not automatically cover a different cosmetic importer. HSA notification is not product approval. Domestic sourcing still needs an appropriate product review.',
        sourceIds: ['acraActivity', 'customsProductControls', 'hsaCosmetics'],
      },
      {
        id: 'retail-unit',
        gate: 'premises',
        title: 'Verify the exact shop unit’s use',
        action: 'Check the unit in URA SPACE using the linked official guidance. If records are unavailable, investigate the approved-use enquiry and the relevant landowner route before a lease decision.',
        finding: 'URA recommends checking planning permission before committing to tenancy or renovation. Its approved-use enquiry reports existing use, not permission for a proposed conversion.',
        appliesWhen: 'Shortlisting a unit, taking over a shop or adding a different activity at an existing location.',
        evidenceToCollect: 'The full unit address, existing use, proposed retail activities and the applicable change-of-use or authorised-use basis.',
        caveat: 'A listing described as “commercial” is insufficient. The enquiry is a paid service, not a free approval or a guarantee that conversion is possible.',
        sourceIds: ['uraChangeOfUse', 'uraApprovedUse'],
      },
      {
        id: 'retail-fitout',
        gate: 'premises',
        title: 'Check the fit-out’s fire-safety route',
        action: 'Compare the planned layout, storage and alterations with SCDF’s triggers. Obtain qualified-person advice where necessary before finalising works and a fit-out budget.',
        finding: 'Fire-safety works and changes of use affecting fire requirements can require SCDF plan approval, with plans submitted by a Qualified Person.',
        appliesWhen: 'Changing partitions, escape routes, fire systems, ventilation or uses in ways covered by SCDF’s guidance.',
        evidenceToCollect: 'A proposed layout and a scoped assessment of approval, minor-works or exemption routes, with site-specific quotations obtained separately.',
        caveat: 'Not every alteration follows the same route. SCDF lists exemptions and a minor alterations/additions process; planning permission does not resolve this assessment.',
        sourceIds: ['scdfPlanApproval'],
      },
      {
        id: 'retail-founder',
        gate: 'founder',
        title: 'Confirm who can operate the shop',
        action: 'Identify who owns the entity, fills its required local-resident role and physically manages or works in the shop. Check each foreign founder’s pass position before relying on their labour.',
        finding: 'Foreign-founder registration and working in Singapore are separate questions. EntrePass is a criteria-based route for qualifying venture/technology businesses, not a general retail-shop pass.',
        appliesWhen: 'A foreign owner plans to relocate, manage the premises or personally serve customers.',
        evidenceToCollect: 'A role-by-role staffing plan and a specific assessment of any founder work route.',
        caveat: 'Do not assume an Employment Pass or EntrePass is available from ownership alone. EP assessment includes age/sector-specific qualifying salary and normally COMPASS, with stated exemptions. Check the separate new-application, renewal-expiry and qualification-list date triggers.',
        sourceIds: ['acraForeigners', 'momEntrePass', 'momEmploymentPass'],
      },
    ],
  },
  {
    id: 'food-beverage',
    title: 'Food and beverage premises',
    summary: 'Match the operating format, premises and layout to the relevant food and work approvals.',
    appliesTo: 'A restaurant, café, takeaway kiosk or stall preparing or serving food from commercial premises.',
    outsideScope: 'Home-based food, temporary fairs, central kitchens, food manufacturing and imports require separate review. A hawker tenancy is not covered by a generic restaurant checklist.',
    decisionGate: 'Is the correct operator/licence format established, and can the address, layout and founder work route support it?',
    reviewedAt: SINGAPORE_LAUNCH_REVIEWED_AT,
    steps: [
      {
        id: 'food-format',
        gate: 'activity',
        title: 'Identify the food format and licensee',
        action: 'Describe food preparation, service, seating and who controls the refreshment area. Compare the model with SFA’s Food Shop, Food Stall and other categories; identify the intended licensee.',
        finding: 'SFA distinguishes standalone food shops, including takeaway kiosks, from stalls inside multi-unit food shops. Responsibility for a stall’s own refreshment area can change its licence category.',
        appliesWhen: 'Selecting the concept, deciding between a standalone site and stall, or taking over an existing outlet.',
        evidenceToCollect: 'A menu/service description, unit format, seating responsibility and proposed licence category and entity.',
        caveat: 'SFA licences are not transferable. Do not assume the previous operator’s licence transfers with the premises; hawker and low-risk pre-packed-food exceptions need their own check.',
        sourceIds: ['sfaBusinessFormats', 'sfaApplication'],
      },
      {
        id: 'food-address',
        gate: 'premises',
        title: 'Screen the address before committing',
        action: 'Check the exact unit’s allowed and approved use. Establish the required planning and landowner route before a tenancy commitment or renovation.',
        finding: 'URA’s planning assessment is address-specific. An approved use does not replace separate food licensing or fire-safety requirements.',
        appliesWhen: 'Comparing sites, changing a shop to food use or altering an existing food operation.',
        evidenceToCollect: 'Unit-level use evidence, landlord/landowner constraints and the identified planning and fire-safety questions.',
        caveat: 'Neither an existing restaurant listing nor a previous food tenant proves the new concept and works are approved.',
        sourceIds: ['uraChangeOfUse', 'uraApprovedUse', 'scdfPlanApproval'],
      },
      {
        id: 'food-layout',
        gate: 'operations',
        title: 'Map layout, inspection and extra licences',
        action: 'Use SFA’s process to prepare a scaled layout showing equipment, exhausts, sinks and the refreshment area. Map supporting documents, pre-licensing checks and any additional liquor-supply review.',
        finding: 'SFA separates application/layout review from licence issuance and pre-licensing checks. Its process identifies premises approvals, tenancy documents, cleaning and pest-control information. Liquor supply has a separate SPF route.',
        appliesWhen: 'Assessing whether the concept fits the unit and planning the opening dependencies; liquor review applies only if liquor will be supplied.',
        evidenceToCollect: 'A layout, outstanding-document list and approval sequence, with named responsibility for each dependency.',
        caveat: 'Layout/application approval is not the issued food licence. Check actual licence conditions and applicable liquor exemptions. Do not budget or promise opening from an indicative processing period.',
        sourceIds: ['sfaApplication', 'spfLiquor', 'scdfPlanApproval'],
      },
      {
        id: 'food-founder',
        gate: 'founder',
        title: 'Test the founder’s work route early',
        action: 'Separate entity registration and food licensing from the foreign founder’s proposed onsite duties. Check the current MOM route before committing to an owner-operated staffing model.',
        finding: 'MOM explicitly excludes coffee shops, hawker centres, food courts, bars, nightclubs and karaoke lounges from EntrePass. Other food concepts are not automatically eligible.',
        appliesWhen: 'A foreign founder expects to relocate, run the outlet or work in the operation.',
        evidenceToCollect: 'A precise business-format and founder-duty description, followed by a pass-specific assessment.',
        caveat: 'A food licence or company registration does not grant work permission. Exclusion from one pass is not a blanket finding about every possible route; assess the person and role with MOM.',
        sourceIds: ['acraForeigners', 'momEntrePass', 'momEmploymentPass'],
      },
    ],
  },
];
