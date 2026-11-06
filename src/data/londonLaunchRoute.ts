/** Bounded official-source research; prompts are not approvals or actions performed. */
export const LONDON_LAUNCH_REVIEWED_AT = '2026-11-06' as const;

export interface LondonLaunchSource {
  readonly title: string;
  readonly agency: string;
  readonly url: string;
  readonly scope: string;
  readonly readAt: typeof LONDON_LAUNCH_REVIEWED_AT;
  readonly verification: 'official-page-content-read';
  readonly supports: string;
  readonly publishedAt?: string;
  readonly updatedAt?: string;
  readonly policyDates?: readonly { readonly date: string; readonly meaning: string }[];
}

const source = (entry: Omit<LondonLaunchSource, 'readAt' | 'verification'>): LondonLaunchSource => ({
  ...entry, readAt: LONDON_LAUNCH_REVIEWED_AT, verification: 'official-page-content-read',
});

export const LONDON_LAUNCH_SOURCES = {
  directors: source({
    title: 'Appoint directors and a company secretary', agency: 'GOV.UK / Companies House',
    url: 'https://www.gov.uk/limited-company-formation/appoint-directors-and-company-secretaries',
    scope: 'UK private limited companies',
    supports: 'At least one director; directors need not live in the UK; private limited companies need not appoint a secretary.',
  }),
  shareholders: source({
    title: 'Choose your shareholders for companies limited by shares', agency: 'GOV.UK / Companies House',
    url: 'https://www.gov.uk/limited-company-formation/shareholders', scope: 'UK companies limited by shares',
    supports: 'At least one shareholder, who may also be a director; a sole shareholder owns 100%; share and shareholder information is required.',
  }),
  address: source({
    title: 'Check the rules for registered office addresses and email addresses', agency: 'GOV.UK / Companies House',
    url: 'https://www.gov.uk/limited-company-formation/company-address', scope: 'UK registered offices, not planning permission',
    supports: 'Appropriate physical address in the country of registration; provider addresses must meet delivery requirements; registered address is public; an email address is required.',
  }),
  identity: source({
    title: 'When you need to verify your identity for Companies House', agency: 'Companies House',
    url: 'https://www.gov.uk/guidance/when-you-need-to-verify-your-identity-for-companies-house',
    scope: 'Role-specific UK company identity verification', publishedAt: '2025-03-18', updatedAt: '2026-07-30',
    policyDates: [{ date: '2025-11-18', meaning: 'Page update records identity verification becoming a legal requirement, with role-specific implementation.' }],
    supports: 'New-company registration requires each director’s personal code. PSC verification/reporting is separate, with timing dependent on when the person became a PSC.',
  }),
  licenceFinder: source({
    title: 'Find a licence', agency: 'GOV.UK', url: 'https://www.gov.uk/find-licences',
    scope: 'UK activity discovery; not a complete licence determination',
    supports: 'Search for licences, permits and certifications. The service explicitly warns it may not include every required licence.',
  }),
  fca: source({
    title: 'Authorisation', agency: 'Financial Conduct Authority', url: 'https://www.fca.org.uk/firms/authorisation',
    scope: 'UK financial-services authorisation guidance by business model',
    supports: 'Separate application routes and guidance for financial business models, including payments, investment and cryptoassets; no specific software activity has been classified.',
  }),
  innovator: source({
    title: 'Innovator Founder visa: Overview', agency: 'GOV.UK / Home Office',
    url: 'https://www.gov.uk/innovator-founder-visa', scope: 'Conditional UK immigration route',
    supports: 'Endorsement and a new, innovative, viable and scalable business idea are required, alongside other personal eligibility requirements.',
  }),
  visitor: source({
    title: 'Visit the UK as a Standard Visitor: Visit on business', agency: 'GOV.UK / Home Office',
    url: 'https://www.gov.uk/standard-visitor/visit-on-business', scope: 'Permitted visitor activities, not general permission to work',
    supports: 'Certain meetings and contract negotiations may be permitted under visitor conditions; other paid or unpaid work needs the appropriate work route.',
  }),
  planning: source({
    title: 'When is permission required?', agency: 'Ministry of Housing, Communities and Local Government',
    url: 'https://www.gov.uk/guidance/when-is-permission-required', scope: 'England planning guidance',
    publishedAt: '2014-03-06', updatedAt: '2023-07-26',
    supports: 'Material change of use, same-use-class distinction, existing planning conditions, separate physical works and case-specific homeworking assessment.',
  }),
  westminsterPlanning: source({
    title: 'Application types and checklists: Full planning permission', agency: 'Westminster City Council',
    url: 'https://www.westminster.gov.uk/node/23587', scope: 'Westminster only; illustrative London local-authority route',
    updatedAt: '2026-08-05',
    supports: 'Local application/checklist route for changes to non-residential uses and alterations requiring permission; links to pre-application advice.',
  }),
  rates: source({
    title: 'Business rates: How your rates are calculated', agency: 'GOV.UK / Valuation Office',
    url: 'https://www.gov.uk/introduction-to-business-rates/how-your-rates-are-calculated', scope: 'England business-property valuation and local billing',
    policyDates: [{ date: '2024-04-01', meaning: 'Rental valuation reference date stated by the page read; not the review date or the date a particular bill begins.' }],
    supports: 'Property-specific rateable value, council multiplier and possible relief; valuation is not a current rent quotation.',
  }),
  westminsterRates: source({
    title: 'Questions about business rates: Change of circumstances', agency: 'Westminster City Council',
    url: 'https://www.westminster.gov.uk/businesses/business-rates/questions-about-business-rates/change-circumstances',
    scope: 'Westminster ratepayer reporting only', publishedAt: '2021-01-12', updatedAt: '2021-01-17',
    supports: 'Report address, occupation, valuation and relief changes affecting liability; the council recalculates the bill.',
  }),
  companyDuties: source({
    title: 'Running a limited company: Directors’ responsibilities', agency: 'GOV.UK / Companies House and HMRC',
    url: 'https://www.gov.uk/running-a-limited-company', scope: 'UK corporate records, accounts and tax responsibilities',
    supports: 'Directors retain responsibility for records, annual accounts, Company Tax Return and Corporation Tax even when advisers do the work.',
  }),
  corporationTax: source({
    title: 'Corporation Tax: Overview', agency: 'HM Revenue and Customs', url: 'https://www.gov.uk/corporation-tax',
    scope: 'UK Corporation Tax; residence-dependent tax scope',
    supports: 'UK tax-resident companies are taxed on UK and foreign profits; tax must be worked out, reported and paid rather than awaiting a bill.',
  }),
  vat: source({
    title: 'Register for VAT: When to register for VAT', agency: 'HM Revenue and Customs', url: 'https://www.gov.uk/register-for-vat',
    scope: 'UK VAT registration, including special overseas-business rules',
    supports: 'General taxable-turnover tests are over £90,000 in the previous 12 months or expected in the next 30 days; separate non-established-business rules mean this is not a universal exemption.',
  }),
  payroll: source({
    title: 'Register as an employer', agency: 'HM Revenue and Customs', url: 'https://www.gov.uk/register-employer',
    scope: 'UK employer PAYE registration',
    supports: 'Employer registration normally needed when employing staff, including an employed sole director; register before first payday and no more than two months before paying people.',
  }),
  data: source({
    title: 'Data protection and your business: Overview', agency: 'GOV.UK', url: 'https://www.gov.uk/data-protection-your-business',
    scope: 'UK business use of personal information',
    supports: 'Personal information about customers and staff requires security, accuracy, transparency and handling of individual rights.',
  }),
  dataFee: source({
    title: 'Pay the data protection fee', agency: 'GOV.UK / Information Commissioner’s Office',
    url: 'https://www.gov.uk/data-protection-register-notify-ico-personal-data', scope: 'ICO fee assessment, not full data compliance',
    supports: 'Businesses processing personal data must assess whether an ICO fee or an exemption applies; links to the official assessment.',
  }),
} as const;

export type LondonLaunchSourceId = keyof typeof LONDON_LAUNCH_SOURCES;
export type LondonLaunchGate = 'entity' | 'activity' | 'founder' | 'premises' | 'operations';
export interface LondonLaunchStep {
  readonly id: string;
  readonly gate: LondonLaunchGate;
  readonly title: string;
  readonly scope: string;
  readonly action: string;
  readonly finding: string;
  readonly appliesWhen: string;
  /** Suggested due-diligence evidence, not a regulator-prescribed document checklist. */
  readonly evidenceToCollect: string;
  readonly caveat: string;
  readonly sourceIds: readonly LondonLaunchSourceId[];
}
export interface LondonLaunchRoute {
  readonly id: 'london-digital-services';
  readonly title: string;
  readonly summary: string;
  readonly appliesTo: string;
  readonly outsideScope: string;
  readonly decisionGate: string;
  readonly reviewedAt: typeof LONDON_LAUNCH_REVIEWED_AT;
  readonly steps: readonly [LondonLaunchStep, LondonLaunchStep, LondonLaunchStep, LondonLaunchStep, LondonLaunchStep];
}

export const LONDON_LAUNCH_ROUTE: LondonLaunchRoute = {
  id: 'london-digital-services', title: 'B2B software or consultancy',
  summary: 'Separate UK company formation and founder work rights from London’s address-specific operating requirements.',
  appliesTo: 'A non-UK-resident founder considering a UK private company limited by shares for B2B software or consultancy, with London premises.',
  outsideScope: 'Not a branch, sole trader, specific visa assessment or regulated-service clearance. Westminster is a borough example, not a rulebook for all London addresses.',
  decisionGate: 'Can the actual service, company roles, founder’s work rights and exact premises be evidenced before relocation, trading, hiring or a lease commitment?',
  reviewedAt: LONDON_LAUNCH_REVIEWED_AT,
  steps: [
    {
      id: 'london-entity', gate: 'entity', title: 'Resolve ownership, directors and identity', scope: 'UK company law; country-of-registration address rules',
      action: 'Map shareholders, directors and people with significant control (PSCs); check identity-verification timing for each role. Arrange an appropriate registered office and monitored email separately from the workplace.',
      finding: 'A company limited by shares can have one shareholder who is also its director. Directors need not live in the UK. New-company filing requires director personal codes; PSC reporting has a separate route. The registered office must meet physical-address and delivery requirements.',
      appliesWhen: 'Selecting the company structure, including where the founder remains overseas.',
      evidenceToCollect: 'Ownership and control chart, director eligibility checks, role-specific verification plan, registered-office permission/delivery arrangements and statutory-filing owner. Keep identity codes out of public research notes.',
      caveat: 'Neither ownership nor registration grants UK work rights. Do not confuse a correspondence address with operating permission, tax establishment or a banking guarantee; sector-specific ownership restrictions remain a separate review.',
      sourceIds: ['directors', 'shareholders', 'address', 'identity'],
    },
    {
      id: 'london-activity', gate: 'activity', title: 'Classify the service before selling it', scope: 'UK activity regulation; relevant professional or sector authority',
      action: 'Describe deliverables, client interactions, money flows and any advice or decisions the product provides. Use the licence finder and the responsible regulator; follow FCA business-model guidance if the offer includes financial services.',
      finding: 'GOV.UK warns its licence directory is not exhaustive. FCA maintains distinct authorisation guidance by business model, so selling software to a financial firm and performing a regulated financial service require different fact-specific assessments.',
      appliesWhen: 'For each service line, particularly payments, investment tools, regulated advice or a mixed software-and-consultancy offer.',
      evidenceToCollect: 'Service inventory, chosen activity-code rationale, regulator/perimeter questions and dated licence, authorisation or exemption evidence for the actual model.',
      caveat: 'No licence search or regulatory-perimeter determination has been completed for a particular business. “B2B”, “consultancy” and a SIC code do not establish exemption or authorisation.',
      sourceIds: ['licenceFinder', 'fca'],
    },
    {
      id: 'london-founder-work', gate: 'founder', title: 'Check permission for the actual duties', scope: 'UK immigration; individual nationality and existing status matter',
      action: 'Separate remote ownership from UK visits and work. List where the founder will perform each duty, then assess existing work rights or a suitable route before relying on their UK labour.',
      finding: 'Visitor guidance permits certain meetings and contract negotiations under its conditions, not general paid or unpaid work. Innovator Founder requires endorsement and a new, innovative, viable and scalable idea plus personal eligibility.',
      appliesWhen: 'The founder will visit, relocate, manage the company onsite or deliver client work in the UK.',
      evidenceToCollect: 'Duty/location schedule, existing-status conditions and a route-specific eligibility assessment; for Innovator Founder, evidence addressing endorsement and each business criterion.',
      caveat: 'A UK company, software product or startup label establishes no visa eligibility. Innovator Founder is one conditional route, not the default for an ordinary consultancy; alternative work routes and sponsorship have not been assessed.',
      sourceIds: ['visitor', 'innovator'],
    },
    {
      id: 'london-premises', gate: 'premises', title: 'Verify the unit, use and rates bill', scope: 'England planning; exact London planning authority and billing council',
      action: 'Identify the full unit address and responsible authority. Check lawful use, planning conditions, proposed works and occupancy terms. Establish who pays business rates, the current valuation, bill and any evidenced relief before committing.',
      finding: 'England guidance distinguishes material change of use from changes within one use class; works and restrictive conditions need separate review. Westminster provides its own application route and requires relevant ratepayer changes to be reported. Rates depend on the property valuation, council calculation and applicable relief.',
      appliesWhen: 'Choosing a home, coworking, serviced or conventional office, or changing visitor numbers, use or fit-out.',
      evidenceToCollect: 'Address and authority confirmation, planning history/conditions, proposed activity and works, landlord permission, occupancy contract, ratepayer allocation and current council bill or written assessment.',
      caveat: 'Westminster guidance applies only there. “London office”, a registered-office service or an agent’s use-class label does not clear a unit. Homeworking is fact-specific; rates relief and a provider’s inclusive pricing must not be assumed.',
      sourceIds: ['planning', 'westminsterPlanning', 'rates', 'westminsterRates', 'address'],
    },
    {
      id: 'london-operations', gate: 'operations', title: 'Assign tax, payroll and data owners', scope: 'UK company filings, HMRC and data protection; cross-border facts require separate assessment',
      action: 'Create a company filing and tax calendar, establish tax residence and VAT treatment, and check PAYE before the first payroll. Map staff/client personal data, data roles and overseas access; assess privacy notices, security, contracts, rights handling and the ICO fee.',
      finding: 'Directors retain responsibility for records, accounts and tax. UK tax-resident companies are taxed on UK and overseas profits. General VAT registration tests use £90,000 taxable turnover, but overseas-business rules differ. Employer registration can apply to a sole employed director. Personal-data obligations and any ICO fee are separate from company registration.',
      appliesWhen: 'Preparing to trade, invoice, pay directors or staff, or process identifiable customer, user or employee information.',
      evidenceToCollect: 'Named filing/tax/payroll owners, accounting and first-payday dates, VAT establishment/place-of-supply assessment, worker-status and employment checks, data-flow map and fee/exemption rationale.',
      caveat: 'Do not apply the VAT threshold solely from incorporation or founder residence. No treaty, permanent-establishment, payroll exception, pension, international-transfer or full UK GDPR/PECR assessment is completed. Paying a fee is not data-compliance certification.',
      sourceIds: ['companyDuties', 'corporationTax', 'vat', 'payroll', 'data', 'dataFee'],
    },
  ],
};

export const LONDON_LAUNCH_RESEARCH_LIMITS = [
  'Research starting point, not legal, immigration, tax, licensing or planning advice or approval. Read on 6 November 2026; a read date is neither a policy commencement date nor a continuing-freshness guarantee.',
  'No founder, exact unit, licence exemption, bank account, customer demand, rent, salary, launch budget or processing time has been verified. National requirements are not London cost or market-demand measurements.',
  'The detailed ICO small-business principles page returned HTTP 403. GOV.UK overview and fee pages were readable; detailed controller/processor, transfer, marketing and current statutory-transition analysis remains open.',
  'The old GOV.UK licence-finder URL redirected to /find-licences, and FCA’s /authorisation/when-required redirected to its authorisation hub. Canonical destinations are recorded; no claim of a completed interactive assessment is made.',
  'Westminster’s rates-change page is dated January 2021. Its reporting prompt is not evidence of current multipliers or relief entitlement. Check the exact billing authority and current bill; other boroughs and the City of London have their own local routes.',
  'England planning guidance and Westminster’s application checklist serve different purposes: the latter is not a statement that every office move requires an application. Existing conditions, associated works and homeworking facts must be assessed separately.',
  'These are attributed paraphrases, not copied datasets or official endorsements. GOV.UK states Open Government Licence v3.0 except where otherwise stated; do not assume that licence covers FCA, council or other third-party material, logos or linked documents.',
] as const;
