/**
 * Selected official setup guidance read on 2026-11-06.
 * checkedAt is a source-read date, not a law's effective date or a guarantee
 * of completeness. Country rules are not represented as city-only rules.
 * Filing charges are not total launch budgets. Ownership, work permission,
 * sector licences and address-specific approvals need separate assessment.
 */

const CHECKED_AT = '2026-11-06';

const SOURCE = {
  sgEligibility: 'https://www.acra.gov.sg/register/business/requirements-eligibility/',
  sgStructures: 'https://www.acra.gov.sg/register/business/choosing-business-structure/',
  sgOfficers: 'https://www.acra.gov.sg/register/business/registering-different-business-structures/local-company/appointing-company-directors-other-key-officers/',
  sgRegister: 'https://www.acra.gov.sg/register/business/registering-different-business-structures/local-company/registering-via-bizfile/',
  myCompany: 'https://www.ssm.com.my/Pages/Register_Business_Company_LLP/Company/Starting_Company.aspx',
  klLicences: 'https://www.dbkl.gov.my/en/departments/jabatan-pelesenan-dan-pembangunan-perniagaan',
  thForeign: 'https://osos.boi.go.th/TH/how-to/147/Obtaining-Foreign-Business-LicenseCertificate/',
  thDigital: 'https://www.thailand.go.th/public/guide-book-detail/e-foreign-business--',
  thFood: 'https://en.fda.moph.go.th/our-services-new/food-importation',
  idInvestment: 'https://newyork.bkpm.go.id/support/business-guideline',
  idOss: 'https://oss.go.id/en',
  phEntities: 'https://esparc.sec.gov.ph/application/select-regular',
  phRegister: 'https://esparc.sec.gov.ph/application',
  vnLaw: 'https://itpc.hochiminhcity.gov.vn/web/en/investors/how_to_invest/law/-/asset_publisher/Hy1pCW2RfofC/content/law-on-investment-no-143-2025-qh15?inheritRedirect=true',
  vnDecree: 'https://itpc.hochiminhcity.gov.vn/web/en/investors/how_to_invest/law/-/asset_publisher/Hy1pCW2RfofC/content/decree-no-96-2026-nd-cp?inheritRedirect=true',
  jpStructures: 'https://www.jetro.go.jp/en/invest/setting_up/section1/page1.html',
  jpRegister: 'https://www.jetro.go.jp/en/invest/setting_up/section1/page3.html',
  tokyoSupport: 'https://startup-support.metro.tokyo.lg.jp/onestop/en/service.php',
  krStructures: 'https://www.investkorea.org/ik-en/cntnts/i-341/web.do',
  krFdi: 'https://www.investkorea.org/ik-en/cntnts/i-335/web.do',
  krSupport: 'https://www.investkorea.org/ik-en/cntnts/i-448/web.do',
  shRegister: 'https://english.shanghai.gov.cn/en-Business-BusinessSetup-Foreign-investedCompanies/20260818/35d0e7f001214f3585db821e112b7934.html',
  shSolo: 'https://english.shanghai.gov.cn/en-Business-BusinessSetup-One-PersonCompany/20260818/3c77667716a34cecb1bc61a624aed689.html',
  inCompany: 'https://www.pib.gov.in/PressNoteDetails.aspx?ModuleId=3&NoteId=154686&lang=1&reg=1',
  inApprovals: 'https://www.nsws.gov.in/faqs',
  mumbaiTrade: 'https://www.mcgm.gov.in/irj/portal/anonymous/qltradelicES?guest_user=english',
  nswStart: 'https://www.service.nsw.gov.au/guide/start-or-grow-a-business-in-nsw',
  sydneyFood: 'https://www.cityofsydney.nsw.gov.au/business-permits-approvals-tenders/get-approval-for-food-business',
  nzCompany: 'https://companies-register.companiesoffice.govt.nz/help-centre/starting-a-company/incorporating-a-company/',
  nzDirectors: 'https://companies-register.companiesoffice.govt.nz/help-centre/company-directors/who-can-be-a-director/',
  aucklandPlanning: 'https://ourauckland.aucklandcouncil.govt.nz/news/2026/10/rm-reform/',
};

export const CITY_BUSINESS_ASIA: Record<string, {
  summary: string;
  facts: Array<{
    label: string;
    value: string;
    detail: string;
    scope: 'city' | 'country' | 'regional';
    sourceLabel: string;
    sourceUrl: string;
    checkedAt: string;
  }>;
  launchSteps: Array<{ title: string; detail: string; sourceUrl: string }>;
}> = {
  singapore: {
    summary: 'A company can be registered through Bizfile, but resident officers, a compliant Singapore office and post-incorporation duties belong in the launch plan.',
    facts: [
      { label: 'Company filing fees', value: 'S$315', detail: 'ACRA lists S$15 for the name application and S$300 for incorporation. This excludes professional services, premises and operating permits.', scope: 'country', sourceLabel: 'ACRA · Business structures', sourceUrl: SOURCE.sgStructures, checkedAt: CHECKED_AT },
      { label: 'Resident director', value: 'At least one', detail: 'At incorporation, at least one director must meet local residency rules. Officer and shareholder particulars are supplied in the Bizfile application.', scope: 'country', sourceLabel: 'ACRA · Register via Bizfile', sourceUrl: SOURCE.sgRegister, checkedAt: CHECKED_AT },
      { label: 'Company secretary', value: 'Appoint within six months', detail: 'ACRA requires a company secretary after successful registration. FIN holders should check role eligibility with their pass issuer.', scope: 'country', sourceLabel: 'ACRA · Directors and officers', sourceUrl: SOURCE.sgOfficers, checkedAt: CHECKED_AT },
      { label: 'Registered office', value: 'Singapore address required', detail: 'The registered office can differ from the operating location. ACRA requires public access for at least three hours each business day.', scope: 'country', sourceLabel: 'ACRA · Register via Bizfile', sourceUrl: SOURCE.sgRegister, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Choose the filing channel', detail: 'Foreign founders must engage a corporate service provider for name reservation and registration; moving to run the business also requires appropriate work permission.', sourceUrl: SOURCE.sgEligibility },
      { title: 'Confirm officers and office', detail: 'Verify the resident director, officer eligibility and registered-office arrangements before filing.', sourceUrl: SOURCE.sgRegister },
      { title: 'Prepare the Bizfile dossier', detail: 'Compile share allocations, controller or nominee information where applicable, the constitution and financial year-end.', sourceUrl: SOURCE.sgRegister },
    ],
  },
  'kuala-lumpur': {
    summary: 'SSM incorporation and Kuala Lumpur operating licences are separate workstreams. Confirm the company structure before committing to premises.',
    facts: [
      { label: 'Private-company director', value: 'One Malaysia-resident director', detail: 'SSM requires at least one director with a principal residence in Malaysia and at least one promoter.', scope: 'country', sourceLabel: 'SSM · Starting a company', sourceUrl: SOURCE.myCompany, checkedAt: CHECKED_AT },
      { label: 'Company registration fee', value: 'RM1,000', detail: 'This is SSM’s listed registration charge for a company limited by shares, not the full cost of opening a business.', scope: 'country', sourceLabel: 'SSM · Starting a company', sourceUrl: SOURCE.myCompany, checkedAt: CHECKED_AT },
      { label: 'Company secretary', value: 'Appoint within 30 days', detail: 'SSM sets this deadline after incorporation. A registration notice is issued; an incorporation certificate requires a separate application and fee.', scope: 'country', sourceLabel: 'SSM · Starting a company', sourceUrl: SOURCE.myCompany, checkedAt: CHECKED_AT },
      { label: 'Local operating licences', value: 'DBKL is the city authority', detail: 'Within Kuala Lumpur, DBKL handles premises, advertising, entertainment and other activity licences. SSM registration does not replace this assessment.', scope: 'city', sourceLabel: 'DBKL · Licensing department', sourceUrl: SOURCE.klLicences, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Select the SSM filing route', detail: 'Use direct incorporation or reserve the name first. The normal name-reservation filing window is 30 days.', sourceUrl: SOURCE.myCompany },
      { title: 'Complete company particulars', detail: 'Prepare business activities, office and business addresses, director and promoter details; schedule the secretary appointment.', sourceUrl: SOURCE.myCompany },
      { title: 'Check DBKL requirements', detail: 'Match the intended premises, signage and activity to the relevant city licensing categories before opening.', sourceUrl: SOURCE.klLicences },
    ],
  },
  bangkok: {
    summary: 'Start with the activity and ownership structure. Thailand’s foreign-business rules and sector permits can apply in addition to company registration.',
    facts: [
      { label: 'Foreign-business classification', value: 'Ownership affects the route', detail: 'BOI guidance includes Thai-registered companies with half or more of their capital held by specified foreign persons within the FBA definition of a foreigner.', scope: 'country', sourceLabel: 'BOI OSOS · Foreign business rules', sourceUrl: SOURCE.thForeign, checkedAt: CHECKED_AT },
      { label: 'Restricted activities', value: 'Check FBA Lists 1–3', detail: 'List 1 prohibits foreign participation; List 3 generally requires a Foreign Business Licence before trading. BOI or treaty routes can change the applicable procedure.', scope: 'country', sourceLabel: 'BOI OSOS · Foreign business rules', sourceUrl: SOURCE.thForeign, checkedAt: CHECKED_AT },
      { label: 'Foreign-licence filing', value: 'e-Foreign Business available', detail: 'The government’s March 2025 guidance describes online applications, electronic payment and digital signatures for this DBD service.', scope: 'country', sourceLabel: 'Thailand.go.th · e-Foreign Business', sourceUrl: SOURCE.thDigital, checkedAt: CHECKED_AT },
      { label: 'Food import example', value: 'FDA licence before importing for sale', detail: 'Importers need commercial registration and a Thailand business location, plus compliant import and storage premises. This is a food-import rule, not a general restaurant permit.', scope: 'country', sourceLabel: 'Thai FDA · Food importation', sourceUrl: SOURCE.thFood, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Classify ownership and activity', detail: 'Check the precise activity against FBA restrictions and whether BOI promotion or a treaty changes eligibility.', sourceUrl: SOURCE.thForeign },
      { title: 'Prepare the foreign-business filing', detail: 'Where required, use DBD’s e-Foreign Business process for the relevant licence or certificate.', sourceUrl: SOURCE.thDigital },
      { title: 'Validate sector premises', detail: 'For food imports, review FDA product, import-site and storage requirements before ordering stock.', sourceUrl: SOURCE.thFood },
    ],
  },
  jakarta: {
    summary: 'Indonesia’s OSS route links activity classification, investment structure and location approvals. Incorporation alone is not permission to begin every operation.',
    facts: [
      { label: 'Business identity', value: 'NIB through OSS', detail: 'The Business Identification Number is the national identity for starting or operating a business; OSS is the official licensing entry point.', scope: 'country', sourceLabel: 'OSS · Official licensing portal', sourceUrl: SOURCE.idOss, checkedAt: CHECKED_AT },
      { label: 'Permit requirements', value: 'Four risk levels', detail: 'OSS groups businesses by risk to determine the permits and obligations they must fulfil. An NIB is not a universal substitute for further approvals.', scope: 'country', sourceLabel: 'OSS · Official licensing portal', sourceUrl: SOURCE.idOss, checkedAt: CHECKED_AT },
      { label: 'Foreign-investment capital', value: 'PT PMA thresholds apply', detail: 'BKPM’s 2025-rule guide states a general investment requirement above IDR10bn, excluding land/buildings, per five-digit KBLI and project location, plus IDR2.5bn paid-up capital. Sector exceptions and capital-retention conditions apply.', scope: 'country', sourceLabel: 'BKPM · Regulation 5/2025 guide', sourceUrl: SOURCE.idInvestment, checkedAt: CHECKED_AT },
      { label: 'Site approvals', value: 'Land, environment and buildings', detail: 'Applicable checks include KKPR land-use approval, environmental approval, PBG building approval and an SLF building-worthiness certificate.', scope: 'country', sourceLabel: 'BKPM · Regulation 5/2025 guide', sourceUrl: SOURCE.idInvestment, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Define each project activity', detail: 'Confirm the KBLI classification, location and applicable PT PMA investment conditions before budgeting.', sourceUrl: SOURCE.idInvestment },
      { title: 'Map the OSS permissions', detail: 'Obtain the NIB and identify the additional obligations assigned to the activity’s risk level.', sourceUrl: SOURCE.idOss },
      { title: 'Clear the location requirements', detail: 'Assess land-use, environmental and building approvals before commercial operation at the selected Jakarta site.', sourceUrl: SOURCE.idInvestment },
    ],
  },
  manila: {
    summary: 'The national corporate-registration route is outlined below. The launch research adds City of Manila, tax and staffing checks; exact local-permit requirements and current sector-specific foreign-ownership limits still need case-specific confirmation.',
    facts: [
      { label: 'Corporate setup route', value: 'SEC eSPARC', detail: 'The SEC lists one-person corporations, domestic corporations with 2–15 incorporators, partnerships and licences for foreign corporations among supported applications.', scope: 'country', sourceLabel: 'SEC · eSPARC entity routes', sourceUrl: SOURCE.phEntities, checkedAt: CHECKED_AT },
      { label: 'Digital incorporation', value: 'ZERO processing', detail: 'eSPARC offers a digitally authenticated route through eSECURE and eSAP, replacing physical signing and submission for applications using that process.', scope: 'country', sourceLabel: 'SEC · Current eSPARC services', sourceUrl: SOURCE.phRegister, checkedAt: CHECKED_AT },
      { label: 'Tax and employer follow-through', value: 'Philippine Business Hub integration', detail: 'After eSPARC registration, companies can apply for their TIN and employer numbers for SSS, PAG-IBIG and PhilHealth through the integrated hub.', scope: 'country', sourceLabel: 'SEC · Current eSPARC services', sourceUrl: SOURCE.phRegister, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Choose the SEC entity route', detail: 'Select the supported corporate or partnership form; prepare the proposed name and incorporation particulars.', sourceUrl: SOURCE.phEntities },
      { title: 'Prepare digital authentication', detail: 'For ZERO processing, arrange eSECURE accounts for the incorporators, partners or resident agents who will authenticate documents.', sourceUrl: SOURCE.phRegister },
      { title: 'Complete linked registrations', detail: 'After incorporation, use the Philippine Business Hub for tax and employer registrations. Obtain a separate city-permit assessment before trading.', sourceUrl: SOURCE.phRegister },
    ],
  },
  'ho-chi-minh-city': {
    summary: 'Vietnam’s 2026 framework allows entity-first setup, with a subsequent IRC deadline and a restriction on starting the project before IRC completion. Check project-specific conditions.',
    facts: [
      { label: 'Setup sequencing', value: 'Entity may precede IRC', detail: 'Article 19 allows foreign investors to establish an economic organization before investment-registration-certificate procedures, while meeting market-access conditions. The law generally took effect on 1 March 2026.', scope: 'country', sourceLabel: 'HCMC ITPC · Investment Law 143/2025', sourceUrl: SOURCE.vnLaw, checkedAt: CHECKED_AT },
      { label: 'Entity-first follow-through', value: 'IRC within 12 months', detail: 'Decree 96/2026 Article 72 requires this route to complete the IRC within 12 months of establishment. The investment project may start only after IRC issuance or adjustment procedures are complete.', scope: 'country', sourceLabel: 'HCMC ITPC · Decree 96/2026, Article 72', sourceUrl: SOURCE.vnDecree, checkedAt: CHECKED_AT },
      { label: 'Foreign ownership', value: 'Activity-specific market access', detail: 'Article 8 provides for prohibited/restricted business lines. Conditions can cover ownership, investment form, operational scope and investor or partner capacity.', scope: 'country', sourceLabel: 'HCMC ITPC · Investment Law 143/2025', sourceUrl: SOURCE.vnLaw, checkedAt: CHECKED_AT },
      { label: 'Operating conditions', value: 'Separate from market access', detail: 'Article 7 and Appendix IV cover conditional business lines, effective 1 July 2026. Permission to establish an entity does not remove activity-specific conditions.', scope: 'country', sourceLabel: 'HCMC ITPC · Investment Law 143/2025', sourceUrl: SOURCE.vnLaw, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Classify the intended activity', detail: 'Check market-access restrictions, ownership conditions and applicable treaties for the proposed business.', sourceUrl: SOURCE.vnLaw },
      { title: 'Choose and calendar the sequence', detail: 'For entity-first setup, prepare the market-access commitment, schedule the 12-month IRC deadline and do not start the project prematurely.', sourceUrl: SOURCE.vnDecree },
      { title: 'List operating conditions', detail: 'Identify licences, certificates and other conditions for the selected business line before launch.', sourceUrl: SOURCE.vnLaw },
    ],
  },
  tokyo: {
    summary: 'Choose a research presence, branch or separate Japanese company first. Tokyo’s one-stop support can help with the resulting filings and language requirements.',
    facts: [
      { label: 'Research-only presence', value: 'Representative office', detail: 'JETRO says representative offices need no establishment registration but cannot conduct sales. They ordinarily cannot lease property or open accounts in their own name.', scope: 'country', sourceLabel: 'JETRO · Types of operation', sourceUrl: SOURCE.jpStructures, checkedAt: CHECKED_AT },
      { label: 'Branch liability', value: 'Foreign parent remains responsible', detail: 'A branch is not a separate corporation. It can open accounts and lease premises in its own name after the required establishment steps.', scope: 'country', sourceLabel: 'JETRO · Types of operation', sourceUrl: SOURCE.jpStructures, checkedAt: CHECKED_AT },
      { label: 'Subsidiary options', value: 'KK or GK', detail: 'A Kabushiki-Kaisha or Godo-Kaisha is a separate Japanese corporation, unlike a branch. The appropriate form depends on the intended governance and business.', scope: 'country', sourceLabel: 'JETRO · Types of operation', sourceUrl: SOURCE.jpStructures, checkedAt: CHECKED_AT },
      { label: 'Tokyo establishment support', value: 'TOSBEC one-stop service', detail: 'The metropolitan service supports company, tax, immigration and social-insurance filings, with interpretation. Its English preparation tool has Tokyo-head-office and simplified-structure eligibility conditions.', scope: 'regional', sourceLabel: 'Tokyo government · TOSBEC services', sourceUrl: SOURCE.tokyoSupport, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Choose the operating form', detail: 'Use a representative office only for permitted preparatory work; compare branch and subsidiary liability for sales operations.', sourceUrl: SOURCE.jpStructures },
      { title: 'Prepare registration evidence', detail: 'For a foreign-company branch, gather certified home-country documents and the Japanese translations required by the Legal Affairs Bureau.', sourceUrl: SOURCE.jpRegister },
      { title: 'Arrange Tokyo filing support', detail: 'Check TOSBEC eligibility and book a consultation to coordinate company, tax and employment-related procedures.', sourceUrl: SOURCE.tokyoSupport },
    ],
  },
  seoul: {
    summary: 'Distinguish Korean incorporation from foreign-invested-company status. A branch, liaison office and local corporation have different permitted activities and liabilities.',
    facts: [
      { label: 'Common FDI qualification route', value: 'KRW100m and 10% voting equity', detail: 'This is a common FDI-status route, not a minimum for every incorporation. Investment of at least KRW100m with under 10% equity can also qualify when an executive is appointed.', scope: 'country', sourceLabel: 'Invest KOREA · Forms of FDI', sourceUrl: SOURCE.krFdi, checkedAt: CHECKED_AT },
      { label: 'Smaller investment', value: 'Incorporation can still be possible', detail: 'Invest KOREA notes that investment below KRW100m can establish a corporation but is not recognized as FDI and follows foreign-exchange stock-acquisition notification rules.', scope: 'country', sourceLabel: 'Invest KOREA · Setup routes', sourceUrl: SOURCE.krStructures, checkedAt: CHECKED_AT },
      { label: 'Branch versus liaison', value: 'Sales versus non-profit presence', detail: 'A branch performs permitted headquarters activities. A liaison office cannot make profits; both remain subordinate to the overseas headquarters.', scope: 'country', sourceLabel: 'Invest KOREA · Setup routes', sourceUrl: SOURCE.krStructures, checkedAt: CHECKED_AT },
      { label: 'Investor consultation', value: 'Free multilingual support', detail: 'Invest KOREA’s Seoul-based consulting centre assists with investment, tax, employment, location and visa questions in English, Chinese, Japanese and Korean.', scope: 'country', sourceLabel: 'Invest KOREA · Consulting centre', sourceUrl: SOURCE.krSupport, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Choose the presence', detail: 'Decide whether the project needs local-corporation status, a branch or a non-profit liaison office.', sourceUrl: SOURCE.krStructures },
      { title: 'Map the FDI sequence', detail: 'For the FDI route, plan notification, funds remittance, corporation registration, business registration and foreign-invested-company registration.', sourceUrl: SOURCE.krStructures },
      { title: 'Validate practical eligibility', detail: 'Use the consulting centre to check investment classification, site requirements, taxes and the founder’s immigration position.', sourceUrl: SOURCE.krSupport },
    ],
  },
  shanghai: {
    summary: 'Choose an eligible entity and business scope, then validate the registered address. Shanghai’s official guides separate company registration from restricted-activity approvals.',
    facts: [
      { label: 'Overseas solo founders', value: 'Not every one-person form is available', detail: 'Shanghai’s guide says overseas investors cannot operate as individually-owned businesses, sole-proprietorship investors or members of farmers’ cooperatives.', scope: 'country', sourceLabel: 'Shanghai government · One-person company FAQ', sourceUrl: SOURCE.shSolo, checkedAt: CHECKED_AT },
      { label: 'Incorporation dossier', value: 'Articles, identities and appointments', detail: 'The registration guide requires articles, shareholder qualification/identity evidence and appointment/identity documents for relevant company officers.', scope: 'city', sourceLabel: 'Shanghai government · Foreign-company registration', sourceUrl: SOURCE.shRegister, checkedAt: CHECKED_AT },
      { label: 'Registered premises', value: 'Lawful-use evidence required', detail: 'The registration dossier requires evidence of lawful use of the business domicile. An available mailing address alone is not that evidence.', scope: 'city', sourceLabel: 'Shanghai government · Foreign-company registration', sourceUrl: SOURCE.shRegister, checkedAt: CHECKED_AT },
      { label: 'Residential address', value: 'Change-of-use checks apply', detail: 'For an urban residence used as an office, the municipal FAQ requires lawful construction and the applicable procedures to change permitted use.', scope: 'city', sourceLabel: 'Shanghai government · One-person company FAQ', sourceUrl: SOURCE.shSolo, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Set the company particulars', detail: 'Decide the name, shareholders, business scope, capital and legal representative before using online registration.', sourceUrl: SOURCE.shSolo },
      { title: 'Validate the proposed office', detail: 'Obtain lawful-use evidence and confirm any residential change-of-use requirements before committing to the address.', sourceUrl: SOURCE.shSolo },
      { title: 'Assemble the filing and approvals', detail: 'Prepare the registration dossier and identify any approvals or licences required for the selected business scope.', sourceUrl: SOURCE.shRegister },
    ],
  },
  mumbai: {
    summary: 'Company incorporation, central/state approvals and Mumbai trade licensing are different layers. Build the checklist around the actual activity and premises.',
    facts: [
      { label: 'Company incorporation', value: 'SPICe+ integrated form', detail: 'The Government of India describes SPICe+ as mandatory for new company incorporations, combining services across ministries and Maharashtra. Other entity types need their own route.', scope: 'country', sourceLabel: 'PIB · Business reforms overview', sourceUrl: SOURCE.inCompany, checkedAt: CHECKED_AT },
      { label: 'Approval discovery', value: 'NSWS Know Your Approvals', detail: 'The questionnaire produces an indicative central/state approval list from the business inputs. NSWS explicitly says it is guidance, not a final compliance determination.', scope: 'country', sourceLabel: 'NSWS · Official FAQ', sourceUrl: SOURCE.inApprovals, checkedAt: CHECKED_AT },
      { label: 'Municipal trade licensing', value: 'Section 394 trade-licence route', detail: 'BMC’s licensing guidance calls for advance licensing for covered manufacturing, storage or trade activities, with technical input from departments such as fire and health.', scope: 'city', sourceLabel: 'BMC · Trade licensing', sourceUrl: SOURCE.mumbaiTrade, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Select the incorporation route', detail: 'For a company, prepare the SPICe+ filing and linked services; do not treat incorporation as all operating approvals.', sourceUrl: SOURCE.inCompany },
      { title: 'Build the central/state checklist', detail: 'Run NSWS KYA using the actual sector, location and project details, then independently validate the suggested approvals.', sourceUrl: SOURCE.inApprovals },
      { title: 'Check the BMC trade category', detail: 'Confirm with the licence department whether the proposed activity and premises require the Section 394 application and associated technical clearances.', sourceUrl: SOURCE.mumbaiTrade },
    ],
  },
  sydney: {
    summary: 'National registration and tax decisions sit alongside NSW industry licences and council premises approvals. City of Sydney guidance covers that council area, not all Greater Sydney.',
    facts: [
      { label: 'Common structures', value: 'Sole trader, company, partnership or trust', detail: 'Service NSW distinguishes these choices. A company is registered with the Australian Government; a limited partnership uses NSW Fair Trading.', scope: 'regional', sourceLabel: 'Service NSW · Starting a business', sourceUrl: SOURCE.nswStart, checkedAt: CHECKED_AT },
      { label: 'Business-name filing', value: 'ABN or application number needed', detail: 'Service NSW says an Australian Business Number or ABN application number is needed to register a business name.', scope: 'country', sourceLabel: 'Service NSW · Starting a business', sourceUrl: SOURCE.nswStart, checkedAt: CHECKED_AT },
      { label: 'GST registration', value: 'A$75,000 turnover trigger', detail: 'Service NSW states registration is required at GST turnover of A$75,000 or more. Confirm the rules and exceptions for the chosen activity.', scope: 'country', sourceLabel: 'Service NSW · Starting a business', sourceUrl: SOURCE.nswStart, checkedAt: CHECKED_AT },
      { label: 'Food-business premises', value: 'Check existing development consent', detail: 'City of Sydney says a food or drink business must check appropriate consent when taking over, renovating or converting premises; existing use must not be assumed.', scope: 'city', sourceLabel: 'City of Sydney · Food-business approval', sourceUrl: SOURCE.sydneyFood, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Register the chosen structure', detail: 'Set up the appropriate entity, business name and tax identifiers for the selected structure.', sourceUrl: SOURCE.nswStart },
      { title: 'Map tax and industry duties', detail: 'Check GST, PAYG withholding when applicable, and the licences needed before the business opens.', sourceUrl: SOURCE.nswStart },
      { title: 'Verify the premises consent', detail: 'For a City of Sydney food site, check existing consent and consult duty planners if suitability or a change of use is unclear.', sourceUrl: SOURCE.sydneyFood },
    ],
  },
  auckland: {
    summary: 'A New Zealand company requires director-residency checks and timely consent forms. Auckland planning approval is a separate, address-specific decision.',
    facts: [
      { label: 'Resident director', value: 'NZ resident or qualifying Australian resident', detail: 'At least one director must live in New Zealand, or live in Australia and currently direct an Australian-incorporated company.', scope: 'country', sourceLabel: 'Companies Office · Director eligibility', sourceUrl: SOURCE.nzDirectors, checkedAt: CHECKED_AT },
      { label: 'Incorporation window', value: '20 working days after name reservation', detail: 'Companies Office says incorporation, including signed director and shareholder consent forms, must be completed within this window.', scope: 'country', sourceLabel: 'Companies Office · Incorporation', sourceUrl: SOURCE.nzCompany, checkedAt: CHECKED_AT },
      { label: 'Online setup', value: 'RealMe and Companies Office account', detail: 'The incorporation process starts with these accounts and a reserved name. Applicants can also choose tax and employer registrations during setup.', scope: 'country', sourceLabel: 'Companies Office · Incorporation', sourceUrl: SOURCE.nzCompany, checkedAt: CHECKED_AT },
      { label: 'Planning permission', value: 'Check the applicable Auckland plan', detail: 'Council says resource consent is needed where the Unitary Plan or Hauraki Gulf Islands District Plan requires it, or the activity does not meet planning rules.', scope: 'regional', sourceLabel: 'Auckland Council · October 2026 planning guidance', sourceUrl: SOURCE.aucklandPlanning, checkedAt: CHECKED_AT },
    ],
    launchSteps: [
      { title: 'Check director eligibility', detail: 'Confirm a director meets the residence requirement; an Australian-resident qualifying director needs the Australian company’s ACN.', sourceUrl: SOURCE.nzDirectors },
      { title: 'Reserve and complete incorporation', detail: 'Prepare company addresses and shareholder details, then collect all signed consent forms within the 20-working-day window.', sourceUrl: SOURCE.nzCompany },
      { title: 'Assess the address and activity', detail: 'Check current Auckland planning rules and obtain any required resource consent before carrying out the activity.', sourceUrl: SOURCE.aucklandPlanning },
    ],
  },
};
