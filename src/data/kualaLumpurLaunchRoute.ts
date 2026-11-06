/**
 * Bounded public-source research for a Malaysia-incorporated digital-services company.
 * A read date is not a publication date, an approval or a continuing-freshness promise.
 * Steps and evidence are research prompts, not actions performed or legal advice.
 */
export const KUALA_LUMPUR_LAUNCH_REVIEWED_AT = '2026-11-06' as const;

export interface KualaLumpurLaunchSource {
  readonly title: string;
  readonly agency: string;
  readonly url: string;
  readonly scope: string;
  readonly readAt: typeof KUALA_LUMPUR_LAUNCH_REVIEWED_AT;
  readonly verification: 'official-page-content-read';
  readonly supports: string;
  readonly publishedAt?: string;
  readonly updatedAt?: string;
  /** Only dates stated by the source; the meaning distinguishes different policy stages. */
  readonly policyDates?: readonly { readonly date: string; readonly meaning: string }[];
}

const source = (
  entry: Omit<KualaLumpurLaunchSource, 'readAt' | 'verification'>,
): KualaLumpurLaunchSource => ({
  ...entry,
  readAt: KUALA_LUMPUR_LAUNCH_REVIEWED_AT,
  verification: 'official-page-content-read',
});

export const KUALA_LUMPUR_LAUNCH_SOURCES = {
  ssmIncorporation: source({
    title: 'Incorporation of Company under the Companies Act 2016',
    agency: 'Companies Commission of Malaysia (SSM)',
    url: 'https://www.ssm.com.my/Pages/Register_Business_Company_LLP/Company/Starting_Company.aspx',
    scope: 'Malaysia company incorporation',
    supports: 'Private-company resident director, incorporation particulars and secretary appointment within 30 days of incorporation.',
  }),
  ssmForeignOwnership: source({
    title: 'Companies Act 2016 FAQ, Part C, questions 3 and 5',
    agency: 'SSM',
    url: 'https://www.ssm.com.my/bm/Pages/Legal_Framework/FAQS-ON-COMPANIES-ACT-2016-AND-TRANSITIONAL-ISSUES/part_c.pdf#page=1',
    scope: 'Malaysia company-law ownership and directorship',
    supports: 'Foreign sole shareholder permitted; the minimum required director must ordinarily reside in Malaysia. This is not sector or immigration clearance.',
  }),
  ssmParticulars: source({
    title: 'Submitting Incorporation Particulars for a Company',
    agency: 'SSM',
    url: 'https://www.ssm.com.my/Pages/Register_Business_Company_LLP/Company/Submitting-Incorporation-Company.aspx',
    scope: 'Malaysia company registration and registered office',
    supports: 'Registered office in Malaysia for records and communications; current submission text names CRS while other page labels still mention MyCoID.',
  }),
  malaysiaBizLicensing: source({
    title: 'Business Licensing Search',
    agency: 'MalaysiaBiz, Government of Malaysia',
    url: 'https://malaysiabiz.gov.my/en/services/business-licensing',
    scope: 'Malaysia discovery by activity, state and city/district',
    supports: 'Activity-and-location search for licences, registrations, permits and approvals. No completed search for a particular company is claimed.',
  }),
  immigrationEmploymentPass: source({
    title: 'Employment Pass (EP)',
    agency: 'Immigration Department of Malaysia, Expatriate Services Division (ESD)',
    url: 'https://esd.imi.gov.my/portal/expatriates/myxpats/key-services/employment-pass/',
    scope: 'Peninsular Malaysia Employment Pass',
    supports: 'Employer eligibility and position approval precede pass issuance; work is restricted to the company named in the pass.',
  }),
  immigrationSalaryPolicy: source({
    title: 'Revised Employment Pass Salary Policy Effective 1 June 2026',
    agency: 'Immigration Department of Malaysia, ESD',
    url: 'https://esd.imi.gov.my/portal/latest-news/announcement/announcement-266-ep-salary-policy-2026/',
    scope: 'Malaysia national Employment Pass salary policy',
    publishedAt: '2026-01-15',
    policyDates: [{ date: '2026-06-01', meaning: 'Revised EP salary and employment-duration framework takes effect.' }],
    supports: 'General revised EP salary bands: Category I RM20,000+, II RM10,000–19,999, III RM5,000–9,999; succession-plan framework for II and III.',
  }),
  immigrationPolicyFaq: source({
    title: 'Frequently Asked Questions: Revised Expatriate Salary Policy',
    agency: 'Immigration Department of Malaysia, ESD',
    url: 'https://esd.imi.gov.my/portal/pdf/Revised_Expatriate_Salary_Policy_FAQ.pdf#page=1',
    scope: 'Malaysia national Employment Pass policy interpretation',
    policyDates: [{ date: '2026-06-01', meaning: 'Revised policy applies to applications received on or after this date, subject to stated transition provisions.' }],
    supports: 'Salary means basic salary, excluding allowances; transition rules and the distinction between maximum employment period and an application of up to 60 months.',
  }),
  mdecNonMd: source({
    title: 'Pre-Application Process for Non MD Company',
    agency: 'Malaysia Digital Economy Corporation (MDEC)',
    url: 'https://www.mdec.my/expats/pre-application-process-for-non-md-company',
    scope: 'MDEC non-MD ICT-company expatriate route, not all Malaysian companies',
    supports: 'Active Malaysian ICT company, physical office and equity-specific paid-up capital; qualifying and non-qualifying activities; separate worker/position assessment.',
  }),
  mdecHeadcount: source({
    title: 'FKW Declaration Headcount New Process and Additional Requirements',
    agency: 'MDEC',
    url: 'https://www.mdec.my/expats/announcement/fkw-declaration-headcount-new-process-and-additional-requirements-for-fkw-individual-application-effective-1-june-2026',
    scope: 'Companies using the MDEC foreign-knowledge-worker route',
    policyDates: [
      { date: '2026-06-03', meaning: 'Body text: new/additional FKW projection requests required before individual applications.' },
      { date: '2027-01-01', meaning: 'Body text: annual succession-plan declaration requirement begins; this was future-dated when read.' },
    ],
    supports: 'Approved projection headcount is needed before individual applications. The title mentions 1 June, but the headcount-process body specifies 3 June 2026.',
  }),
  mdecPolicyTransition: source({
    title: 'Revised Expatriate Salary and Employment Pass Policy FAQ and Briefing Deck',
    agency: 'MDEC',
    url: 'https://www.mdec.my/expats/announcement/revised-expatriate-salary-and-employment-pass-policy-faq-and-briefing-deck',
    scope: 'MDEC implementation and limited GBS transition',
    policyDates: [
      { date: '2026-06-01', meaning: 'Revised salary policy implementation.' },
      { date: '2027-06-01', meaning: 'Stated transition endpoint for eligible GBS EP III native/near-native-language roles, subject to MDEC assessment.' },
    ],
    supports: 'Narrow GBS language-role transition prevents treating the general salary bands as an unconditional rule for every application.',
  }),
  dbklLicensing: source({
    title: 'Department FAQs: Premises and Advertisement Licensing',
    agency: 'Kuala Lumpur City Hall (DBKL)',
    url: 'https://www.dbkl.gov.my/soalan-lazim-mengikut-jabatan',
    scope: 'Premises within DBKL administrative jurisdiction only',
    supports: 'Assessment-tax record for jurisdiction; premises/signage licensing, non-citizen support documents and exclusions, address-specific licensing and listed evidence.',
  }),
  dbklChangeOfUse: source({
    title: 'Enforcement Department FAQ, question 9',
    agency: 'DBKL',
    url: 'https://www.dbkl.gov.my/jabatan/jabatan-penguatkuasaan',
    scope: 'Land/building use within DBKL jurisdiction only',
    supports: 'Residential commercial uses, including offices: change of land/building use needs mayoral permission through a development order.',
  }),
  hasilCompanyRegistration: source({
    title: 'Pendaftaran Fail Cukai (Company Tax-File Registration)',
    agency: 'Inland Revenue Board of Malaysia (HASiL)',
    url: 'https://www.hasil.gov.my/syarikat/pendaftaran-fail-cukai/',
    scope: 'Malaysia company C TIN and employer E file',
    policyDates: [{ date: '2024-01-01', meaning: 'New company TIN applications use e-Daftar through MyTax.' }],
    supports: 'Automatic C TIN statement specifically names MyCoID; employer E registration is separately required after company-file registration, including dormant companies.',
  }),
  hasilEmployer: source({
    title: 'Employer’s Responsibility',
    agency: 'HASiL',
    url: 'https://www.hasil.gov.my/en/majikan/tanggungjawab-majikan/',
    scope: 'Malaysia employer tax and payroll obligations',
    updatedAt: '2026-06-18',
    policyDates: [{ date: '2024-09-01', meaning: 'Applicable new-employee CP22 notifications must use e-CP22 on MyTax.' }],
    supports: 'Employer number, applicable employee notifications, monthly tax deductions and annual employer/employee reporting.',
  }),
  kwspEmployer: source({
    title: 'Employer Registration',
    agency: 'Employees Provident Fund (KWSP/EPF)',
    url: 'https://www.kwsp.gov.my/en/employer/responsibilities/registration',
    scope: 'Malaysia EPF employer registration',
    supports: 'Register within 7 days of becoming liable to contribute; registration evidence and i-Akaun access are separate checks. Registration alone does not establish the applicable contribution schedule.',
  }),
  kwspForeignAnnouncement: source({
    title: 'Mandatory EPF contributions for non-Malaysian citizen employees',
    agency: 'KWSP/EPF',
    url: 'https://www.kwsp.gov.my/en/w/news/epf-begins-mandatory-contributions-for-non-malaysian-citizen-employees-effective-october-2025',
    scope: 'Malaysia: qualifying non-Malaysian employees; domestic servants excluded',
    publishedAt: '2025-10-01',
    policyDates: [{ date: '2025-10-01', meaning: 'Mandatory contribution implementation starts with October 2025 wages; November 2025 is the contribution month.' }],
    supports: 'Mandatory foreign-employee contributions begin with October 2025 wages. The 2% employer and 2% employee category is subject to the detailed eligibility and membership exceptions in the guide.',
  }),
  kwspForeignGuide: source({
    title: 'Non-Malaysian Citizen Employees: employer responsibilities and FAQs',
    agency: 'KWSP/EPF',
    url: 'https://www.kwsp.gov.my/en/employer/responsibilities/non-malaysian-citizen-employees',
    scope: 'Malaysia employer and eligible foreign employee; contract, wage, age, work-permission and membership conditions',
    policyDates: [{ date: '2025-11-15', meaning: 'First payment deadline for October 2025 wages; subsequent contributions are due by the following month’s 15th.' }],
    supports: 'Applicable foreign-employee category: 2% each share; employer remits both. PR and pre-1-August-1998 membership categories differ. Employment Pass holders are included; valid work permission, contract, wages and under-75 conditions apply; mandatory domestic-worker coverage is excluded.',
  }),
  kwspThirdSchedule: source({
    title: 'Third Schedule effective October 2025, Part F',
    agency: 'KWSP/EPF',
    url: 'https://www.kwsp.gov.my/documents/d/guest/third_schedule_from_-1-october-2025',
    scope: 'Malaysia: applicable Part F employee category, not every EPF member',
    policyDates: [{ date: '2025-10-01', meaning: 'Effective month of this Third Schedule; confirm the applicable employee category and rounding rules.' }],
    supports: 'Part F lists 2% of monthly wages for each share with rounding rules. Other parts apply to different employee categories; the applicable wage definition needs confirmation.',
  }),
  perkesoLindung24: source({
    title: 'LINDUNG 24 JAM: Non-Employment Injury Scheme',
    agency: 'PERKESO/SOCSO',
    url: 'https://www.perkeso.gov.my/en/skim-kemalangan-bukan-bencana-kerja-lindung-24-jam.html',
    scope: 'Malaysia non-employment injury protection; foreign-worker participation and employer remittance',
    supports: 'Current page states participation remains mandatory for foreign workers. This scheme’s phased contributions are employee-borne, with employers remitting while employed. This read does not establish the implementation start date or all worker-category rules.',
  }),
  perkesoLindungSchedule: source({
    title: 'New contribution schedule including SKBBK',
    agency: 'PERKESO/SOCSO',
    url: 'https://www.perkeso.gov.my/images/lindung/lindung-24-jam/NewContributionRateIncludingSKBBK.pdf',
    scope: 'Malaysia: distinct first/second contribution categories and wage bands',
    supports: 'Separate employer/employee columns and contribution categories use wage bands. Individual category assessment and the current schedule are required; no universal percentage or implementation date is inferred from this PDF.',
  }),
  perkesoEmployer: source({
    title: 'Employer Eligibility / Employers and Employees Registration',
    agency: 'Social Security Organisation (PERKESO/SOCSO)',
    url: 'https://www.perkeso.gov.my/uncategorised/774-employer-eligibility.html',
    scope: 'Malaysia social-security and employment-insurance registration',
    supports: 'Employer and employee registration via ASSIST; different forms/treatment for foreign workers. No uniform EIS coverage or contribution rate is inferred.',
  }),
} as const;

export type KualaLumpurLaunchSourceId = keyof typeof KUALA_LUMPUR_LAUNCH_SOURCES;
export type KualaLumpurLaunchGate = 'entity' | 'activity' | 'founder' | 'premises' | 'operations';

export interface KualaLumpurLaunchStep {
  readonly id: string;
  readonly gate: KualaLumpurLaunchGate;
  readonly title: string;
  readonly scope: string;
  readonly action: string;
  readonly finding: string;
  readonly appliesWhen: string;
  /** Suggested due-diligence evidence, not a complete regulator-prescribed checklist. */
  readonly evidenceToCollect: string;
  readonly caveat: string;
  readonly sourceIds: readonly KualaLumpurLaunchSourceId[];
}

export interface KualaLumpurLaunchRoute {
  readonly id: 'kuala-lumpur-digital-services';
  readonly title: string;
  readonly summary: string;
  readonly appliesTo: string;
  readonly outsideScope: string;
  readonly decisionGate: string;
  readonly reviewedAt: typeof KUALA_LUMPUR_LAUNCH_REVIEWED_AT;
  readonly steps: readonly [KualaLumpurLaunchStep, KualaLumpurLaunchStep, KualaLumpurLaunchStep, KualaLumpurLaunchStep, KualaLumpurLaunchStep, KualaLumpurLaunchStep];
}

export const KUALA_LUMPUR_LAUNCH_ROUTE: KualaLumpurLaunchRoute = {
  id: 'kuala-lumpur-digital-services',
  title: 'Software, design or consultancy',
  summary: 'Separate national company and work requirements from the exact Kuala Lumpur premises and activity.',
  appliesTo: 'A non-resident founder considering a Malaysia-incorporated private company for B2B software, digital design or consultancy, with proposed premises inside DBKL jurisdiction.',
  outsideScope: 'Not a branch, Labuan entity or assessment of a particular founder. Regulated professions, financial/telecom services, retail, manufacturing and locations outside DBKL need their own review.',
  decisionGate: 'Can the actual service, ownership, founder’s work route and exact unit be supported by evidence before incorporation, relocation, hiring or a lease commitment?',
  reviewedAt: KUALA_LUMPUR_LAUNCH_REVIEWED_AT,
  steps: [
    {
      id: 'kl-entity',
      gate: 'entity',
      title: 'Separate ownership from resident roles',
      scope: 'Malaysia: SSM',
      action: 'Document shareholders and directors, identify the qualifying resident director, arrange the company secretary and distinguish the registered office from the operating address. Use SSM’s current filing instructions.',
      finding: 'SSM permits a foreign sole shareholder. A private company needs at least one director ordinarily resident in Malaysia with a principal residence there, a Malaysian registered office, and a secretary appointed within 30 days of incorporation.',
      appliesWhen: 'Choosing a Malaysian private-company structure, including when the founder will remain abroad.',
      evidenceToCollect: 'Ownership and director-role outline, residence basis, secretary arrangements, registered-office agreement and proposed business address.',
      caveat: 'Ownership is not permission to work. Company-law incorporation does not settle activity-specific foreign-equity or licence conditions. A mailing address is not evidence of director residence.',
      sourceIds: ['ssmIncorporation', 'ssmForeignOwnership', 'ssmParticulars'],
    },
    {
      id: 'kl-activity',
      gate: 'activity',
      title: 'Classify what clients actually buy',
      scope: 'Malaysia regulators; DBKL only for its local licences',
      action: 'List actual deliverables and select matching business activities. Search MalaysiaBiz using the activity and exact locality, then verify the responsible regulator’s requirements, including foreign participation and any DBKL non-citizen conditions.',
      finding: 'MalaysiaBiz searches by activity and location across licences, registrations, permits and approvals. DBKL’s FAQ calls for additional supporting evidence for non-citizen ownership and identifies excluded activities/locations.',
      appliesWhen: 'For each service line, especially a mix of software development, design, consulting, advertising, training or resale.',
      evidenceToCollect: 'Service inventory, activity-code rationale, dated authority/licence findings and unresolved classification or ownership questions.',
      caveat: 'No activity-specific licence search has been completed. A “B2B” or “IT consultancy” label does not establish an exemption; the linked DBKL exclusion lists were not readable in this research pass.',
      sourceIds: ['malaysiaBizLicensing', 'dbklLicensing'],
    },
    {
      id: 'kl-founder-work',
      gate: 'founder',
      title: 'Test the founder’s actual work route',
      scope: 'National immigration; relevant sector authority; Peninsular Malaysia EP',
      action: 'Separate passive ownership from work in Malaysia. Match duties and business activities to the appropriate approving agency. For MDEC, check company qualification and approved headcount before an individual application; assess basic salary and current policy exceptions.',
      finding: 'An EP permits work for the named employer, not ownership alone. MDEC’s non-MD ICT route requires an active Malaysian company and physical office; its 100% foreign-owned category lists RM500,000 paid-up capital. Software development can qualify, while training/consultancy, advertising and software resale appear on its non-qualifying list. General revised monthly basic-salary bands from 1 June 2026 are EP I RM20,000+, II RM10,000–19,999 and III RM5,000–9,999.',
      appliesWhen: 'The founder or another foreign employee intends to work for the company in Malaysia.',
      evidenceToCollect: 'Role and qualifications, proposed contract/basic salary, ownership/capital record, actual service contracts, office evidence and the applicable agency, headcount, labour/job-advertising and pass checklists.',
      caveat: 'MDEC capital is a route-specific condition, not a universal incorporation minimum. Company and individual eligibility remain unassessed. MDEC documents a narrow GBS language-role salary transition; succession-plan and application-date rules also need review. No approval or pass duration is promised.',
      sourceIds: ['immigrationEmploymentPass', 'mdecNonMd', 'mdecHeadcount', 'immigrationSalaryPolicy', 'immigrationPolicyFaq', 'mdecPolicyTransition'],
    },
    {
      id: 'kl-premises',
      gate: 'premises',
      title: 'Verify the unit and its permitted use',
      scope: 'DBKL jurisdiction; separate SSM and immigration address purposes',
      action: 'Check the assessment-tax record to confirm DBKL jurisdiction. Verify the exact unit’s approved use and the applicable premises/signage licence or exemption before a lease, fit-out or client-facing operation.',
      finding: 'DBKL licensing is address-specific. Its enforcement guidance says residential commercial uses, including offices, require the relevant change-of-use development order. SSM’s registered office serves statutory records and communications; that alone does not establish operating permission.',
      appliesWhen: 'Considering a home, coworking desk, serviced office or conventional office, with or without signage or customer visits.',
      evidenceToCollect: 'Full unit address, assessment record, permitted-use/development-order evidence, occupancy agreement, activity and visitor plan, photos and applicable signage documents.',
      caveat: '“Kuala Lumpur” marketing does not establish DBKL jurisdiction. Coworking or virtual-office acceptance was not verified; neither a provider’s address nor its licence proves this company meets DBKL or MDEC conditions.',
      sourceIds: ['dbklLicensing', 'dbklChangeOfUse', 'ssmParticulars', 'mdecNonMd'],
    },
    {
      id: 'kl-tax-employer',
      gate: 'operations',
      title: 'Verify tax and employer readiness',
      scope: 'Malaysia: HASiL, KWSP/EPF and PERKESO/SOCSO',
      action: 'Check existing C TIN and employer E records before applying again. Assign tax and payroll owners; separately verify EPF and PERKESO employer/worker registrations, system access and worker-specific coverage before the first payroll.',
      finding: 'HASiL’s automatic C TIN statement names MyCoID; it separately requires an E file after company-file registration, even if dormant. EPF requires employer registration within 7 days of becoming liable to contribute. PERKESO uses separate employer/employee registration and worker-specific forms. Applicable PCB deductions and employee notifications require their own payroll calendar.',
      appliesWhen: 'After incorporation for tax-file checks; workforce obligations depend on actual hiring and worker status.',
      evidenceToCollect: 'C/E confirmations, SSM profile, commencement/first-hire dates, payroll roster and categories, EPF/PERKESO references, authorised access and filing calendar.',
      caveat: 'SSM now names CRS, while HASiL still names MyCoID: verify the actual tax record rather than assume integration. No tax rate, SST/e-Invoice exemption or complete corporate-filing assessment has been established. Assess employee contributions separately, rather than assume registration resolves them.',
      sourceIds: ['hasilCompanyRegistration', 'hasilEmployer', 'kwspEmployer', 'perkesoEmployer', 'ssmParticulars'],
    },
    {
      id: 'kl-employee-contributions',
      gate: 'operations',
      title: 'Separate employer costs from employee deductions',
      scope: 'Malaysia national payroll rules; not a DBKL licence or an individual worker classification',
      action: 'Before budgeting a hire, check citizenship/PR status, age, employment status, work permission and EPF membership history. Identify the applicable EPF and PERKESO categories, assessable wage definitions and current schedules; assign responsibility for registration and remittance.',
      finding: 'Mandatory foreign-employee EPF contributions began with October 2025 wages. The applicable category uses 2% employer and 2% employee shares, with the employer remitting both by the following month’s 15th. PR and pre-August-1998 membership categories differ. PERKESO’s current LINDUNG 24 JAM page says foreign-worker participation remains mandatory; that scheme is employee-funded, with employers remitting it. The linked contribution schedule distinguishes categories and wage bands.',
      appliesWhen: 'A Malaysia-registered/incorporated employer proposes eligible employees working in Malaysia. The EPF foreign-employee guide includes Employment Pass holders and requires a valid passport and work permission, a contract of service/apprenticeship, monetary wages and age below 75; domestic workers are excluded from mandatory EPF coverage.',
      evidenceToCollect: 'A worker-category checklist, relevant membership history, applicable contribution schedules and wage definitions, first-payroll date, remittance calendar and a payroll adviser’s confirmation. Keep identity documents private; record the conclusion and source rather than uploading them here.',
      caveat: 'The 2% shares are not universal. Do not count the statutory employee share as an additional statutory employer share; actual remuneration arrangements need separate review. Ownership does not prove employment; contractors and unpaid owners need separate classification. Full SOCSO category eligibility, EIS treatment and exact LINDUNG 24 JAM phase dates remain unverified in this research. Do not use a single hiring-cost multiplier.',
      sourceIds: ['kwspForeignAnnouncement', 'kwspForeignGuide', 'kwspThirdSchedule', 'perkesoLindung24', 'perkesoLindungSchedule'],
    },
  ],
};

export const KUALA_LUMPUR_LAUNCH_RESEARCH_LIMITS = [
  'This is a research pathway, not legal, tax, immigration, planning or licensing advice or approval. Recheck the actual founder, activity, workforce and unit with the responsible authority.',
  'No demand, revenue, rent, total launch cost, eligibility score or processing-time estimate has been established. Paid-up capital and salary conditions are not fees or evidence of commercial viability.',
  'DBKL requirements are local, not Malaysia-wide or automatically applicable across Greater Kuala Lumpur. No specific premises, local licence exemption or foreign-ownership permission has been cleared.',
  'DBKL’s linked excluded-activity, excluded-location and premises-exemption appendices returned the FAQ rather than readable list content. Its page also retains older form/agency names; confirm the current checklist.',
  'MDEC non-MD is one conditional ICT hiring route, not the route for every design or consulting company. No assessment of alternative founder passes, Malaysia Digital status, labour approval or job-advertising exemptions was completed.',
  'The 2026 EP framework’s maximum employment periods are not guaranteed individual pass validity or processing times. MDEC’s headcount announcement has different dates in its title and body; the source record preserves the specific body dates.',
  'Selected foreign-employee EPF rules and PERKESO source pointers are included, not a full payroll assessment. LINDUNG 24 JAM phase start dates, EIS coverage, all contribution wage definitions and individual classifications require further verification.',
  'SSM’s CRS/MyCoID naming and HASiL’s older automatic-registration wording require checking current records and channels. Corporate tax residency, SST, e-Invoice, cross-border taxes, data protection, beneficial ownership and ongoing corporate filings remain separate research tasks.',
] as const;
