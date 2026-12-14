import { malaysianIndustrySections } from './asiaIndustrySections.ts';
import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const territory = 'Federal Territory of Kuala Lumpur';
const dosm = 'Department of Statistics Malaysia';
const services: CityHubSource = {
  title: 'Economic Census 2023 · W.P. Kuala Lumpur services, table 2.14', publisher: dosm,
  url: 'https://economiccensus.dosm.gov.my/ec2/images/2023/PUBLICATION/BE%202023/PENERBITAN%20BANCI%20EKONOMI%202023%20SEKTOR%20PERKHIDMATAN.pdf#page=188',
};
const expenditure: CityHubSource = { title: 'Household Expenditure Survey 2024 · W.P. Kuala Lumpur categories', publisher: dosm, url: 'https://www.dosm.gov.my/uploads/release-content/file_20260312093411.pdf#page=25' };
const dbkl: CityHubSource = { title: 'Kuala Lumpur business licensing department', publisher: 'Kuala Lumpur City Hall (DBKL)', url: 'https://www.dbkl.gov.my/jabatan/jabatan-pelesenan-dan-pembangunan-perniagaan' };
const elesen: CityHubSource = { title: 'DBKL e-Lesen applications and renewals', publisher: 'Kuala Lumpur City Hall (DBKL)', url: 'https://www.dbkl.gov.my/perkhidmatan-dalam-talian/e-lesen' };
const ssm: CityHubSource = { title: 'Incorporation rules and prescribed fee', publisher: 'Companies Commission of Malaysia (SSM)', url: 'https://www.ssm.com.my/Pages/Register_Business_Company_LLP/Company/Starting_Company.aspx' };

export const kualaLumpurCityHub: CityHubContent = {
  id: 'kuala-lumpur',
  name: 'Kuala Lumpur',
  heading: 'Kuala Lumpur market-entry guide',
  description: 'Compare digital services, retail and food service in Kuala Lumpur. Check the local market and decide what to test in 90 days.',
  boundary: 'Local figures refer to W.P. Kuala Lumpur, the Federal Territory. Greater Kuala Lumpur and the Klang Valley include other jurisdictions. Confirm the actual address before applying DBKL guidance.',
  overview: [
    {
      title: 'Federal Territory population', reading: 'DOSM estimates approximately 2,082,300 people in W.P. Kuala Lumpur.',
      scope: `${territory}, people`, period: 'Mid-year 2026',
      limit: 'The published value is in thousands of people. Residents are one part of the customer catchment for an individual address.',
      sources: [{ title: 'OpenDOSM state population series · Kuala Lumpur', publisher: dosm, url: 'https://open.dosm.gov.my/data-catalogue/population_state?state=w-p-kuala-lumpur&visual=table' }],
    },
    {
      title: 'Household spending', reading: 'Average monthly household consumption expenditure was RM8,178. The survey includes spending on housing, food, transport and other categories.',
      scope: `${territory}, MYR per household per month`, period: '2024 Household Expenditure Survey',
      limit: 'This is an average across households. It is useful for choosing categories to research and cannot establish sales for a particular offer.', sources: [expenditure],
    },
  ],
  industries: {
    heading: 'Kuala Lumpur industry directory', classification: 'MSIC 2025 · 22 broad sections',
    scope: 'Malaysia’s classification applies nationally. These are shortened labels. Historical Kuala Lumpur statistics may use a different MSIC edition, geography or subsector coverage. Check the tables before comparing codes.',
    categories: malaysianIndustrySections,
    source: { title: 'Malaysia Standard Industrial Classification 2025, structure', publisher: dosm, url: 'https://www.dosm.gov.my/uploads/content-downloads/file_20260522153539.pdf#page=7' },
    directory: { title: 'Browse the state and district establishment tables', url: 'https://www.dosm.gov.my/portal-main/release-content/economic-census--statistics-by-state-and-administrative-district-2022' },
  },
  priorities: [
    {
      id: 'digital-services', title: 'Test a faster way to send invoices', scope: 'Try software for one business task such as invoicing, bookings or stock checks. Local and foreign-owned providers should check whether the activity is regulated.',
      demand: {
        title: 'Local information and communication output', reading: 'The Economic Census records RM124,248 million in gross output for information and communication establishments in Kuala Lumpur.',
        scope: `${territory}, MYR gross output`, period: '2022 Economic Census reference year',
        limit: 'The category includes telecom and other activities beyond B2B software. Gross output measures activity at establishments and does not count local purchases of a new product.', sources: [services],
      },
      competition: {
        title: 'Existing information and communication establishments', reading: 'DOSM counted 7,092 information and communication establishments in the Federal Territory.',
        scope: `${territory}, establishment locations`, period: '2022 Economic Census reference year',
        limit: 'The broad group is historical. Identify which software vendors and manual alternatives your intended buyers actually use.', sources: [services],
      },
      cost: {
        title: 'Company incorporation fee', reading: 'SSM lists RM1,000 for incorporation of a company limited by shares.',
        scope: 'Malaysia, MYR per incorporation', period: 'Official fee checked December 6, 2026',
        limit: 'Budget separately for company secretarial services, premises, hiring and any conditional capital requirement.', sources: [ssm],
      },
      rules: {
        title: 'Separate registration, the address and the right to work', reading: 'A private company needs at least one director ordinarily resident in Malaysia. Check whether the actual address and activity need a DBKL licence, and verify the work route separately for anyone relocating.',
        scope: 'Malaysia company registration, DBKL local licensing and founders working in Malaysia', period: 'Official guidance checked December 6, 2026',
        limit: 'The right route depends on ownership, activity and individual status. Confirm whether a specialist regulator or sector domain applies.',
        sources: [ssm, dbkl, { title: 'Employment Pass eligibility and process', publisher: 'Expatriate Services Division, Immigration Department of Malaysia', url: 'https://esd.imi.gov.my/portal/expatriates/myxpats/key-services/employment-pass/' }],
      },
      test: 'Ask businesses in one Kuala Lumpur trade area to show how they complete one invoicing, booking or stock task. Offer a short paid pilot and track time saved and repeat use.',
      links: [{ title: 'Read the detailed Kuala Lumpur digital-services route', url: '/#/city/kuala-lumpur/launch-path' }],
    },
    {
      id: 'retail', title: 'Take preorders for clothing or shoes', scope: 'Test one range in a single shopping area before opening a shop or pop-up.',
      demand: {
        title: 'Household spending on clothing and footwear', reading: 'Kuala Lumpur households spent an average of RM141 per month on clothing and footwear, 1.7% of total household expenditure.',
        scope: `${territory}, MYR per household per month`, period: '2024 Household Expenditure Survey',
        limit: 'The average includes all surveyed households. Compare the actual transaction prices and purchase frequency for your assortment.', sources: [expenditure],
      },
      competition: {
        title: 'Wholesale and retail establishment base', reading: 'DOSM counted 61,201 establishments in the combined wholesale and retail group in Kuala Lumpur.',
        scope: `${territory}, establishment locations in the combined group`, period: '2022 Economic Census reference year',
        limit: 'This includes wholesalers and other retail activities. Walk the intended trading area and compare shops selling the same products.', sources: [services],
      },
      cost: {
        title: 'Local payroll context', reading: 'Median monthly wages for Malaysian citizen formal-sector employees at Kuala Lumpur employers were RM4,245.',
        scope: `${territory} employer location, MYR per month`, period: 'June 2026',
        limit: 'This all-industry benchmark includes some variable pay. Get a targeted staffing quote and two comparable all-in offers for rent and service charges.',
        sources: [{ title: 'Employee Wages Statistics, Formal Sector, Q2 2026', publisher: dosm, url: 'https://www.dosm.gov.my/portal-main/release-content/employee-wages-statistics-formal-sector-q22026' }],
      },
      rules: {
        title: 'Local premises and foreign participation checks', reading: 'Confirm the exact address and premises or signage requirements with DBKL. If the retailer is foreign-owned, check KPDN’s distributive trade guidance for the specific format before signing a lease.',
        scope: 'DBKL address and activity, plus Malaysian distributive trade rules for relevant foreign operators', period: '2022 KPDN guidance · Authorities checked December 6, 2026',
        limit: 'Obligations vary with the format and owners. Startup and renewal are separate processes.',
        sources: [dbkl, { title: 'Foreign participation in distributive trade guidelines', publisher: 'Ministry of Domestic Trade and Cost of Living (KPDN)', url: 'https://www.kpdn.gov.my/images/2024/awam/peraturan/gp-2022.pdf#page=7' }],
      },
      test: 'Compare three local alternatives, then test paid orders for one range in an approved short-format venue or via preorders. Track returns, fulfilment costs and margin before committing to a shop.',
    },
    {
      id: 'food-service', title: 'Test a menu before committing to rent', scope: 'Choose a meal service, restaurant or catering offer. Confirm the format and venue before the first paid sale.',
      demand: {
        title: 'Spending on restaurants and accommodation', reading: 'Kuala Lumpur households spent an average of RM1,346 per month on restaurants and accommodation services combined, 16.5% of total household expenditure.',
        scope: `${territory}, MYR per household per month`, period: '2024 Household Expenditure Survey',
        limit: 'Accommodation is included. Validate the meal occasion, price and number of likely repeat buyers separately.', sources: [expenditure],
      },
      competition: {
        title: 'Food and beverage service establishments', reading: 'DOSM counted 13,849 food and beverage service establishments in Kuala Lumpur, including food service, event catering and beverage service.',
        scope: `${territory}, establishment locations`, period: '2022 Economic Census reference year',
        limit: 'The count covers several service formats and describes the historical base. Compare nearby outlets in the same price and serving window.', sources: [services],
      },
      cost: {
        title: 'Minimum basic wage for covered staff', reading: 'Malaysia’s minimum wage order sets RM1,700 per month for covered employees. Full implementation began August 1, 2025.',
        scope: 'Malaysia, MYR in basic pay per month', period: 'Minimum Wage Order 2024, fully effective August 1, 2025',
        limit: 'Actual labour costs also depend on staffing, hours, contributions and other applicable employment rules.',
        sources: [{ title: 'Minimum wage order FAQ, questions 1–3', publisher: 'Ministry of Human Resources (KESUMA)', url: 'https://www.mohr.gov.my/images/mpgn/FAQ%202024.pdf#page=3' }],
      },
      rules: {
        title: 'Identify the premises licence and food controls', reading: 'Use DBKL’s licensing department and e-Lesen to confirm which premises and activity requirements apply to the planned food service. Ask which food-handler, hygiene and supporting documents apply to the actual venue.',
        scope: 'Food premises within DBKL jurisdiction', period: 'Official guidance checked December 6, 2026',
        limit: 'An approval for another operator, activity or address does not establish eligibility for the pilot.', sources: [dbkl, elesen],
      },
      test: 'Through a venue that can lawfully host the pilot, sell one menu in one time window. Record portions prepared, paid orders, waste and repeat orders before agreeing to rent.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose one Kuala Lumpur trading area', action: 'Confirm where buyers and premises sit relative to the Federal Territory boundary. Check three alternatives and record the actual prices paid for the chosen offer.', outcome: 'One customer group, one activity and a documented starting price.' },
    { day: 60, title: 'Confirm the venue and budget', action: 'Check SSM and founder work status as applicable. Verify DBKL’s jurisdiction and any format-specific permit. Obtain local venue or service quotes and itemise staffing and transaction costs.', outcome: 'A pilot with a verified operating location, budget and permission checks.' },
    { day: 90, title: 'Decide after measuring paid results', action: 'Compare paid orders, repeat orders and margin with your threshold. Repeat, revise or stop before committing to a permanent site or larger team.', outcome: 'One decision for this trading area backed by observed unit economics.' },
  ],
  links: [
    { title: 'Open Kuala Lumpur’s globe guide', url: '/#/city/kuala-lumpur' },
    { title: 'Read the Kuala Lumpur digital-services launch route', url: '/#/city/kuala-lumpur/launch-path' },
    { title: 'OpenDOSM population data · CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  ],
};
