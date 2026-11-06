/**
 * Official-source launch facts read on 2026-11-06.
 * checkedAt is a research date, not a policy effective date or legal certification.
 * Fees are the named filing/service only, never an all-in launch budget.
 * Country and regional rules do not replace address- or activity-specific approvals.
 * English summaries of Spanish, Portuguese and French sources are editorial translations.
 */
export interface CityBusinessGlobalEntry {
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
}

const checkedAt = '2026-11-06';
const sources = {
  nyLLC: 'https://dos.ny.gov/forming-limited-liability-company-new-york',
  nyBuilding: 'https://www.nyc.gov/site/buildings/property-or-business-owner/info-for-business-owners.page',
  nyWizard: 'https://nyc-business.nyc.gov/nycbusiness/wizard',
  caEntities: 'https://www.sos.ca.gov/business-programs/business-entities/starting-business/types',
  caLLCTax: 'https://www.ftb.ca.gov/file/business/types/limited-liability-company/index.html',
  sfPlanning: 'https://sfplanning.org/small-businesses',
  sfRegistrationBrief: 'https://media.api.sf.gov/documents/RFP_235_Spring_26_TA_Conference_Deck_02.2026_FINAL.pdf',
  torontoRules: 'https://www.toronto.ca/business-economy/new-businesses-startups/business-regulations/',
  mexicoSAS: 'https://wwwmat.sat.gob.mx/consultas/27517/consulta-los-requisitos-para-realizar-tu-inscripiocon-de-sociedades-por-acciones-simplificadas.',
  mexicoPremises: 'https://paot.org.mx/micrositios/sabias_que/USO_SUELO/tema_7.html',
  spSetup: 'https://empreendafacil.prefeitura.sp.gov.br/',
  spPremises: 'https://e-licenca.prefeitura.sp.gov.br/ConsultaPublica',
  ukRegistration: 'https://www.gov.uk/limited-company-formation/register-your-company',
  ukFees: 'https://changestoukcompanylaw.campaign.gov.uk/changes-to-companies-house-fees/',
  ukDirectors: 'https://www.gov.uk/limited-company-formation/appoint-directors-and-company-secretaries',
  ukLicences: 'https://www.gov.uk/find-licences',
  franceRegistration: 'https://entreprendre.service-public.gouv.fr/vosdroits/F24023',
  franceAddress: 'https://entreprendre.service-public.gouv.fr/vosdroits/F2160',
  parisPremises: 'https://www.paris.fr/pages/exercer-une-activite-dans-un-logement-172',
  berlinTrade: 'https://service.berlin.de/dienstleistung/121921/en/',
  dubaiSetup: 'https://www.dubai.ae/web/dubai.ae/investing/starting-a-business/business-set-up-options',
  kenyaRegistration: 'https://brs.go.ke/fee-schedule-companies-registry/',
  kenyaCounty: 'https://eprocedures.investkenya.go.ke/objective/448?includeSearch=false&l=en',
  nigeriaCompany: 'https://www.cac.gov.ng/services/company-registration',
  nigeriaBusinessName: 'https://cac.gov.ng/services/business-name',
  nigeriaForeign: 'https://nipc.gov.ng/faq',
  lagosSigns: 'https://www.lasaa.lg.gov.ng/regulations/regulations-and-rules',
  saRegistration: 'https://www.cipc.co.za/?page_id=10462',
  capeLicences: 'https://www.capetown.gov.za/work-and-business/doing-business-in-the-city/business-compliance-permits-and-licences/business-licences-and-permits/',
  capePremises: 'https://www.capetown.gov.za/work-and-business/doing-business-in-the-city/start-a-business/legal-trading-and-business-premises/',
} as const;

function fact(
  label: string,
  value: string,
  detail: string,
  scope: 'city' | 'country' | 'regional',
  sourceLabel: string,
  sourceUrl: string,
): CityBusinessGlobalEntry['facts'][number] {
  return { label, value, detail, scope, sourceLabel, sourceUrl, checkedAt };
}

export const CITY_BUSINESS_GLOBAL: Record<string, CityBusinessGlobalEntry> = {
  'new-york': {
    summary: 'A New York LLC has state filing and publication obligations; a New York City opening also needs activity and building checks.',
    facts: [
      fact('LLC formation', 'US$200 state filing', 'File Articles of Organization with the New York Department of State. This is the LLC filing fee only; publication, permits and professional help are separate.', 'regional', 'New York Department of State · LLC formation', sources.nyLLC),
      fact('After incorporation', 'Publication within 120 days', 'Most LLCs must publish in two county-clerk-designated newspapers for six consecutive weeks and file a Certificate of Publication. The certificate filing fee is US$50, plus newspaper charges.', 'regional', 'New York Department of State · publication requirement', sources.nyLLC),
      fact('Premises', 'Legal use and zoning matter', 'A Certificate of Occupancy records permitted building use and occupancy. NYC Buildings directs owners to check zoning and says most construction requires a DOB permit.', 'city', 'NYC Buildings · information for business owners', sources.nyBuilding),
      fact('Operating approvals', 'City, state and federal checklist', 'MyCity Business has an activity-specific wizard that produces a tailored list of licences and permits. It is guidance, not a guarantee that every requirement is covered.', 'city', 'MyCity Business · step-by-step wizard', sources.nyWizard),
    ],
    launchSteps: [
      { title: 'Choose and form the entity', detail: 'If using a New York LLC, prepare the Articles and written operating agreement; budget for the separate publication requirement.', sourceUrl: sources.nyLLC },
      { title: 'Check the exact premises', detail: 'Review zoning, occupancy, building history and planned construction with a licensed professional before committing to a fit-out.', sourceUrl: sources.nyBuilding },
      { title: 'Build the permit list', detail: 'Run the MyCity wizard for the actual activity and address, then verify each required approval with its issuing agency.', sourceUrl: sources.nyWizard },
    ],
  },
  'san-francisco': {
    summary: 'California entity formation, San Francisco business registration and site approvals are separate. An LLC also brings recurring California tax obligations.',
    facts: [
      fact('LLC formation', 'California bizfile Online', 'California LLC formation uses Articles of Organization through the Secretary of State. An operating agreement is also required, but is an internal document.', 'regional', 'California Secretary of State · entity types', sources.caEntities),
      fact('LLC recurring cost', 'US$800 annual state tax', 'FTB lists an annual US$800 tax for LLCs organized or doing business in California, generally continuing until cancellation. Exceptions and additional income-based fees can apply; this is not the entire tax bill.', 'regional', 'California Franchise Tax Board · LLCs', sources.caLLCTax),
      fact('City business registration', 'Register within 30 days of starting', 'The city’s March 2026 business-tax briefing specifies registration within 30 days and annual renewal by the end of February. Confirm exemptions and the applicable fee with the Treasurer; this is separate from state formation.', 'city', 'SF OEWD · March 2026 briefing, page 54', sources.sfRegistrationBrief),
      fact('Premises', 'Use and district drive approval', 'Starting, renovating, expanding or changing a business use may need a permit. SF Planning asks applicants to establish the address, zoning and permitted use; some proposals require conditional-use review.', 'city', 'SF Planning · small businesses', sources.sfPlanning),
    ],
    launchSteps: [
      { title: 'Select the legal structure', detail: 'Compare the LLC and sole-proprietor routes, then prepare the appropriate state or county filing.', sourceUrl: sources.caEntities },
      { title: 'Complete city registration', detail: 'Check the Treasurer’s registration requirements and exemptions, obtain the business account and calendar its renewal.', sourceUrl: sources.sfRegistrationBrief },
      { title: 'Confirm the site before fit-out', detail: 'Use the Property Information Map linked by SF Planning and discuss the planned use with its Planning Counter.', sourceUrl: sources.sfPlanning },
    ],
  },
  toronto: {
    summary: 'Ontario business-name registration and Toronto operating approvals are separate. The city’s requirements vary by activity and property.',
    facts: [
      fact('Business name', 'Register through Ontario', 'Toronto directs businesses trading under a name other than the owner’s to ServiceOntario and the Ontario Business Registry.', 'regional', 'City of Toronto · business regulations', sources.torontoRules),
      fact('Operating permissions', 'Obtain applicable approvals before opening', 'The city requires the relevant licences, permits and inspections before operation. Its directory separates municipal, provincial and federal requirements by business type.', 'city', 'City of Toronto · business regulations', sources.torontoRules),
      fact('Premises and fit-out', 'Zoning, signs and building permits', 'Toronto Building handles property-use enquiries. Construction, demolition, additions and renovations have a building-permit process; signs have a separate application route.', 'city', 'City of Toronto · premises requirements', sources.torontoRules),
      fact('Food businesses', 'DineSafe inspection applies', 'Toronto’s guide says food premises need a Public Health PASS status to operate, alongside the Ontario food-premises rules and Toronto licensing requirements.', 'city', 'City of Toronto · food-business requirements', sources.torontoRules),
    ],
    launchSteps: [
      { title: 'Register the business name', detail: 'Use the Ontario route appropriate to the legal structure and trading name.', sourceUrl: sources.torontoRules },
      { title: 'Check the proposed property', detail: 'Confirm the intended use with Toronto Building and identify fit-out and sign applications.', sourceUrl: sources.torontoRules },
      { title: 'Complete activity approvals', detail: 'Use the business-type directory to assemble licences and inspections before opening.', sourceUrl: sources.torontoRules },
    ],
  },
  'mexico-city': {
    summary: 'For eligible SAS founders, national formation and RFC registration can be digital. Mexico City premises still need land-use and SIAPEM checks.',
    facts: [
      fact('SAS prerequisites', 'Active RFC and e.firma', 'SAT’s SAS guidance requires shareholders and the legal representative to have active RFC registrations and e.firma certificates. One shareholder needs Economy Ministry name authorization; assess SAS eligibility before choosing this route.', 'country', 'SAT · SAS registration requirements (Spanish)', sources.mexicoSAS),
      fact('Digital company route', 'Tuempresa formation and RFC', 'SAT describes electronic SAS constitution and RFC registration through Tuempresa. This is a specific company route, not a universal route for every founder or legal form.', 'country', 'SAT · SAS registration requirements (Spanish)', sources.mexicoSAS),
      fact('Premises', 'Activity must match permitted land use', 'PAOT says a commercial establishment’s activity must be allowed at the property and supported by a corresponding land-use certificate. The urban-development rules depend on the alcaldía.', 'city', 'CDMX PAOT · commercial establishments (Spanish)', sources.mexicoPremises),
      fact('Operating notice or permit', 'SIAPEM depends on the activity', 'PAOT identifies a SIAPEM notice or permit among basic requirements, with the route depending on impact category and zoning. Civil-protection obligations can also depend on occupancy.', 'city', 'CDMX PAOT · commercial establishments (Spanish)', sources.mexicoPremises),
    ],
    launchSteps: [
      { title: 'Test the SAS route', detail: 'Check the shareholders’ eligibility, active RFC and e.firma, and name authorization before attempting digital formation.', sourceUrl: sources.mexicoSAS },
      { title: 'Verify land use', detail: 'Match the precise activity to the property’s land-use certificate and alcaldía rules before leasing.', sourceUrl: sources.mexicoPremises },
      { title: 'Prepare operating approvals', detail: 'Identify the SIAPEM category and applicable civil-protection and environmental requirements for the premises.', sourceUrl: sources.mexicoPremises },
    ],
  },
  'sao-paulo': {
    summary: 'São Paulo’s Empreenda Fácil connects location viability, federal and state registration, municipal registration and licensing. MEI uses a separate route.',
    facts: [
      fact('Setup route', 'VRE REDESIM integration', 'Empreenda Fácil integrates municipal, state and federal opening procedures through VRE REDESIM. The city explicitly excludes MEI formation from this programme.', 'regional', 'São Paulo City · Empreenda Fácil (Portuguese)', sources.spSetup),
      fact('Location screening', 'Free preliminary viability check', 'The public tool uses the property’s IPTU/SQL number to screen the proposed activity. Its result is advisory, has no legal validity and is separate from the formal VRE process.', 'city', 'São Paulo City · public viability tool (Portuguese)', sources.spPremises),
      fact('Registration sequence', 'DBE, registry, then municipal CCM', 'The city’s flow moves from approved viability to the federal Coletor Nacional/DBE, the appropriate registry, and activation of the municipal CCM taxpayer registration.', 'regional', 'São Paulo City · opening steps (Portuguese)', sources.spSetup),
      fact('Operating licence', 'ALF and integrated licensing', 'The final licensing stage provides the municipal ALF and state integrated licensing certificate. The city describes an online authorization route for low-risk businesses.', 'city', 'São Paulo City · licensing stage (Portuguese)', sources.spSetup),
    ],
    launchSteps: [
      { title: 'Screen the property', detail: 'Obtain the IPTU/SQL reference and run the advisory activity-and-location check.', sourceUrl: sources.spPremises },
      { title: 'Complete formal registration', detail: 'Follow definitive viability, DBE and registry steps in VRE REDESIM; use the separate MEI route if applicable.', sourceUrl: sources.spSetup },
      { title: 'Activate and license', detail: 'Complete municipal CCM and resolve licensing requirements before starting the activity.', sourceUrl: sources.spSetup },
    ],
  },
  london: {
    summary: 'A UK private limited company can be formed online, but formation does not settle the licences or premises permissions for a London business.',
    facts: [
      fact('Online incorporation', '£100 Companies House filing', 'Companies House’s fee schedule sets digital incorporation at £100 from 1 February 2026. This is the company filing fee, not a total launch budget; paper and same-day software filings have different fees.', 'country', 'Companies House · February 2026 fee changes', sources.ukFees),
      fact('Director eligibility', 'Non-resident directors are allowed', 'A private company needs at least one director aged 16 or over. Directors do not have to live in the UK, but the company needs a UK registered office; disqualification restrictions apply.', 'country', 'GOV.UK · appoint directors', sources.ukDirectors),
      fact('Ownership disclosure', 'Identify people with significant control', 'Registration includes PSC information, such as someone with more than 25% of shares or voting rights. The service also explains director identity verification and personal-code requirements.', 'country', 'GOV.UK · registration and identity checks', sources.ukRegistration),
      fact('Activity permissions', 'Search licences separately', 'GOV.UK’s licence finder filters by activity and UK nation. It warns its results may not contain every licence, so relevant local permissions still need confirmation.', 'country', 'GOV.UK · find a licence', sources.ukLicences),
    ],
    launchSteps: [
      { title: 'Prepare company details', detail: 'Choose the directors, shareholders, registered office and company name; document who controls the business.', sourceUrl: sources.ukDirectors },
      { title: 'Complete incorporation', detail: 'Gather required identity codes, submit the Companies House application and check the linked Corporation Tax steps.', sourceUrl: sources.ukRegistration },
      { title: 'Check operating permissions', detail: 'Search the licence finder for the actual activity in England and confirm the issuing authority for the London premises.', sourceUrl: sources.ukLicences },
    ],
  },
  paris: {
    summary: 'French business formalities run through the national guichet unique. In Paris, a registered address and permission to operate in a dwelling are different issues.',
    facts: [
      fact('National filing route', 'Mandatory online guichet unique', 'Since 1 January 2023, business creation, changes and cessation are filed through the national formalities portal. The guidance covers French businesses and foreign businesses seeking to operate in France.', 'country', 'Service Public Entreprendre · formalities (French)', sources.franceRegistration),
      fact('Sole-trader address', 'Domiciliation before registration', 'An EI or micro-enterprise must have an administrative address before registration. The French page, reviewed 2 July 2026, distinguishes this from a company’s siège social.', 'country', 'Service Public Entreprendre · domiciliation (French)', sources.franceAddress),
      fact('Working from a dwelling', 'Paris change-of-use rules', 'Paris has a separate authorization regime for professional or commercial use of residential premises. Requirements vary by location and whether the use is mixed, personal or a permanent conversion.', 'city', 'City of Paris · business use of housing (French)', sources.parisPremises),
      fact('Premises approvals', 'One permission does not cover everything', 'Paris states that change-of-use authorization does not determine planning permission or compliance with co-ownership rules. Its guidance was updated 9 January 2026 following 2025 municipal changes.', 'city', 'City of Paris · limits of change-of-use approval (French)', sources.parisPremises),
    ],
    launchSteps: [
      { title: 'Choose the legal form and address', detail: 'For an EI or micro-enterprise, secure suitable domiciliation before registering.', sourceUrl: sources.franceAddress },
      { title: 'Check use of the premises', detail: 'If the address is residential, review the Paris use category and required permissions before operating there.', sourceUrl: sources.parisPremises },
      { title: 'Submit business formalities', detail: 'Prepare supporting documents for the guichet unique and track the application through its dashboard.', sourceUrl: sources.franceRegistration },
    ],
  },
  berlin: {
    summary: 'Berlin trade registration is activity-dependent: commercial trades register, while listed liberal professions are exempt from this particular notification.',
    facts: [
      fact('Trade notification', 'Register when operations begin', 'A commercial business with a fixed place of business must notify the authority when it starts. Berlin offers online or Public Order Office filing.', 'city', 'ServicePortal Berlin · register a trade', sources.berlinTrade),
      fact('Professional exception', 'Not every self-employed activity is a trade', 'The portal exempts listed liberal professions, including scientific, artistic and literary activities, from this trade notification. Other obligations may still apply.', 'country', 'ServicePortal Berlin · trade-notification exemptions', sources.berlinTrade),
      fact('Online fee', '€15 trade registration', 'Berlin lists €15 for electronic trade registration. In-person fees differ by legal form and representatives; this is not a company-incorporation or operating-licence fee.', 'city', 'ServicePortal Berlin · fees', sources.berlinTrade),
      fact('Founder and activity checks', 'Residence document and possible licence', 'The checklist asks non-EU applicants for a residence permit. Certain trades need additional licences or supervision; registration alone does not resolve those requirements.', 'city', 'ServicePortal Berlin · requirements', sources.berlinTrade),
    ],
    launchSteps: [
      { title: 'Classify the activity', detail: 'Establish whether it is a commercial trade, exempt profession or licensed activity.', sourceUrl: sources.berlinTrade },
      { title: 'Prepare the documents', detail: 'Check identity, residence status and entity-register documents for the chosen structure.', sourceUrl: sources.berlinTrade },
      { title: 'File the trade notification', detail: 'Use the appropriate online route or district Public Order Office when operations begin.', sourceUrl: sources.berlinTrade },
    ],
  },
  dubai: {
    summary: 'Choose the Dubai jurisdiction and licensed activity first. Mainland and free-zone formation have different authorities and conditions.',
    facts: [
      fact('Jurisdiction', 'Mainland or a specific free zone', 'Dubai DET handles mainland registration and licensing. Each free zone has its own authority, rules and application process.', 'regional', 'Dubai Government · business setup options', sources.dubaiSetup),
      fact('Foreign ownership', 'Full ownership for most activities', 'The Dubai portal says most mainland activities permit 100% foreign ownership. Strategic-sector and activity exceptions can require an Emirati partner.', 'regional', 'Dubai Government · ownership eligibility', sources.dubaiSetup),
      fact('Operating authority', 'Mainland licence required', 'Mainland companies need a licence matching their activity. Additional departmental approvals may apply to the sector or company type.', 'regional', 'Dubai Government · licences and approvals', sources.dubaiSetup),
      fact('Free-zone budget', 'Premises and visas change costs', 'The official guide ties setup costs to requirements including office space and visa numbers, and directs founders to the chosen zone’s process and timeline.', 'regional', 'Dubai Government · free-zone setup costs', sources.dubaiSetup),
    ],
    launchSteps: [
      { title: 'Choose jurisdiction and activity', detail: 'Compare DET mainland licensing with the relevant free-zone authority.', sourceUrl: sources.dubaiSetup },
      { title: 'Resolve eligibility and approvals', detail: 'Check ownership restrictions, legal form and sector approvals before applying.', sourceUrl: sources.dubaiSetup },
      { title: 'Prepare the licence application', detail: 'Gather documents, obtain initial approval, reserve the trade name and complete the licensing steps.', sourceUrl: sources.dubaiSetup },
    ],
  },
  nairobi: {
    summary: 'Kenyan entity registration uses eCitizen; Nairobi City County’s business permit and construction approvals are separate local workstreams.',
    facts: [
      fact('Company formation', 'BRS through eCitizen', 'The national Business Registration Service says company registration is online through eCitizen. Its private-company checklist lists CR1, CR2, CR8 and a statement of nominal capital.', 'country', 'Kenya BRS · Companies Registry fee schedule', sources.kenyaRegistration),
      fact('Published filing fee', 'KES 10,650 private company', 'BRS lists KES 10,650 for private limited-company registration and a 3–5-day service estimate. This is the registry service only, excluding county permits and other launch expenses.', 'country', 'Kenya BRS · private limited-company schedule', sources.kenyaRegistration),
      fact('County operating permit', 'Unified Business Permit', 'KenInvest’s official county guide says Nairobi’s UBP combines multiple business licences and permits. This county route is distinct from national incorporation.', 'regional', 'KenInvest · Nairobi County procedures', sources.kenyaCounty),
      fact('Premises work', 'County construction approval', 'KenInvest identifies a Nairobi County construction permit for construction or renovation projects. The business permit is not a substitute for building approval.', 'regional', 'KenInvest · Nairobi County construction permit', sources.kenyaCounty),
    ],
    launchSteps: [
      { title: 'Register the chosen entity', detail: 'Use BRS’s eCitizen route and the current document list and fee for that legal form.', sourceUrl: sources.kenyaRegistration },
      { title: 'Assess county permits', detail: 'Follow the Nairobi UBP procedure and obtain an assessment for the actual activity and premises.', sourceUrl: sources.kenyaCounty },
      { title: 'Clear the premises work', detail: 'Confirm whether construction or renovation needs county approval before starting works.', sourceUrl: sources.kenyaCounty },
    ],
  },
  lagos: {
    summary: 'CAC handles national registration. Foreign equity adds investment and business-permit steps, while outdoor signage has a Lagos State approval route.',
    facts: [
      fact('Company formation', 'CAC’s digital registration portal', 'CAC describes name search and reservation, digital pre-registration, supporting documents, filing and stamp-duty payments, then an electronic certificate and certified extract.', 'country', 'Corporate Affairs Commission · company registration', sources.nigeriaCompany),
      fact('Business-name alternative', 'Proprietors can file directly', 'CAC allows individuals and proprietors to register a business name without hiring a lawyer, chartered accountant or chartered secretary. The route uses its online registration portal.', 'country', 'Corporate Affairs Commission · business names', sources.nigeriaBusinessName),
      fact('Foreign participation', 'NIPC registration and Business Permit', 'NIPC says enterprises with foreign equity must register with it. It separately identifies a Ministry of Interior Business Permit for foreign participation and expatriate-quota approval for employing foreign nationals.', 'country', 'Nigerian Investment Promotion Commission · FAQ', sources.nigeriaForeign),
      fact('Outdoor signage', 'Lagos State LASAA approval', 'LASAA regulates outdoor signage structures, including wall, temporary and freestanding signs. Its rules describe owner registration, structure permits and annual permit renewal.', 'regional', 'Lagos State LASAA · regulations and rules', sources.lagosSigns),
    ],
    launchSteps: [
      { title: 'Select and register the entity', detail: 'Choose the appropriate CAC structure, check the name, and prepare the digital application and supporting documents.', sourceUrl: sources.nigeriaCompany },
      { title: 'Map foreign-founder approvals', detail: 'Where foreign equity or foreign employees are involved, confirm the NIPC, Interior and sector-specific requirements before trading.', sourceUrl: sources.nigeriaForeign },
      { title: 'Check signs before installation', detail: 'Match planned outdoor branding to the LASAA permit category and registration requirements.', sourceUrl: sources.lagosSigns },
    ],
  },
  'cape-town': {
    summary: 'Company registration is national, while Cape Town’s trading licences and premises checks depend on the activity. Liquor licensing has a provincial authority.',
    facts: [
      fact('Company filing cost', 'ZAR 125 standard private company', 'CIPC’s fee table lists ZAR 125 for a private company with a standard memorandum of incorporation, and ZAR 50 for name reservation. Custom documents and other services can have different fees.', 'country', 'CIPC · registering a business and fee table', sources.saRegistration),
      fact('Recurring company obligations', 'Annual returns continue', 'CIPC warns that registration brings annual-return and annual-fee obligations even when a business is not trading. Sole proprietorships are not the same as CIPC-registered companies.', 'country', 'CIPC · registering a business', sources.saRegistration),
      fact('City trading licence', 'Activity-specific, not universal', 'Cape Town identifies meals, food hawking, and specified health or entertainment services as licensed activities. Liquor licences are handled by the Western Cape Liquor Authority.', 'city', 'City of Cape Town · business licences and permits', sources.capeLicences),
      fact('Premises clearance', 'Zoning and building documents', 'For fixed licensed premises, the city lists land-use clearance, fire clearance, an approved interior building plan and applicable food acceptability documentation among its checks.', 'city', 'City of Cape Town · legal trading and premises', sources.capePremises),
    ],
    launchSteps: [
      { title: 'Choose and register the structure', detail: 'If using a company, follow CIPC registration and budget for the selected memorandum, name and annual compliance.', sourceUrl: sources.saRegistration },
      { title: 'Validate the premises', detail: 'Check permitted use and assemble the relevant building, land-use, fire and food documentation.', sourceUrl: sources.capePremises },
      { title: 'Obtain activity permissions', detail: 'Apply for the appropriate city licence or informal-trading permit; use the provincial route for liquor licensing.', sourceUrl: sources.capeLicences },
    ],
  },
};
