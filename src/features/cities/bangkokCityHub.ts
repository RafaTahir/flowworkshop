import type { CityHubContent, CityHubSource } from './cityHubTypes';

const nso = 'Thailand National Statistical Office';
const bma = 'Bangkok Metropolitan Administration';
const bangkokPopulation: CityHubSource = {
  title: 'Statistical Yearbook Thailand 2026 · 2025 registration, Table 1.6',
  url: 'https://www.nso.go.th/public/e-book/Statistical-Yearbook/SYB-2026_webPage/File_SYB/2026/Full/Statistical_Yearbook_Thailand_2026.pdf#page=80',
  publisher: nso,
};
const bangkokIncome: CityHubSource = {
  title: '2023 household income by province · Table 3',
  url: 'https://www.nso.go.th/public/e-book/Analytical-Reports/Income-2566/45/',
  publisher: nso,
};
const bangkokCensus: CityHubSource = {
  title: '2022 Trade and Service Business Census · Bangkok, Table A',
  url: 'https://www.nso.go.th/public/e-book/Census_Survey/Bangkok_Province/100/',
  publisher: nso,
};
const computingCensus: CityHubSource = {
  title: 'Bangkok census · Computer programming and consultancy, division 62',
  url: 'https://www.nso.go.th/public/e-book/Census_Survey/Bangkok_Province/134-135/',
  publisher: nso,
};
const retailCensus: CityHubSource = {
  title: 'Bangkok census · Retail trade, division 47',
  url: 'https://www.nso.go.th/public/e-book/Census_Survey/Bangkok_Province/124-125/',
  publisher: nso,
};
const foodCensus: CityHubSource = {
  title: 'Bangkok census · Food and beverage services, division 56',
  url: 'https://www.nso.go.th/public/e-book/Census_Survey/Bangkok_Province/130-131/',
  publisher: nso,
};
const tsic: CityHubSource = {
  title: 'Thailand Standard Industrial Classification 2009',
  url: 'https://www.doe.go.th/prd/assets/upload/files/lmia_th/08cb18d970cf23763bc241acd2392ae6.pdf#page=13',
  publisher: 'Thailand Department of Employment',
};
const districtService: CityHubSource = {
  title: 'Bangkok Metropolitan Administration One Stop Service',
  url: 'https://bmaoss.bangkok.go.th/',
  publisher: bma,
};
const foodNotice: CityHubSource = {
  title: 'Bangkok notification certificate for covered food premises up to 200 m²',
  url: 'https://gov.bangkok.go.th/ServiceDetail?id=929784a3-ad8c-495c-84cf-3dec63d380bf',
  publisher: bma,
};
const foodLicence: CityHubSource = {
  title: 'Bangkok food premises licence for locations over 200 m²',
  url: 'https://gov.bangkok.go.th/ServiceDetail?id=8e02a846-0fb9-438a-a35a-60c458937e2b',
  publisher: bma,
};
const foreignBusiness: CityHubSource = {
  title: 'Foreign Business Administration and the Foreign Business Act',
  url: 'https://www.boi.go.th/upload/content/20230615%20EN%20DBD.pdf',
  publisher: 'Department of Business Development',
};
const investmentGuide: CityHubSource = {
  title: 'Thailand Board of Investment investment promotion guide',
  url: 'https://www.boi.go.th/upload/content/BOI_A_Guide_EN.pdf?v=20260607125432',
  publisher: 'Thailand Board of Investment',
};

const bangkokSections = [
  { code: 'A', name: 'Agriculture, forestry and fishing' },
  { code: 'B', name: 'Mining and quarrying' },
  { code: 'C', name: 'Manufacturing' },
  { code: 'D', name: 'Electricity, gas, steam and air conditioning' },
  { code: 'E', name: 'Water, sewerage, waste and remediation' },
  { code: 'F', name: 'Construction' },
  { code: 'G', name: 'Wholesale, retail and motor vehicle repair' },
  { code: 'H', name: 'Transportation and storage' },
  { code: 'I', name: 'Accommodation and food services' },
  { code: 'J', name: 'Information and communication' },
  { code: 'K', name: 'Finance and insurance' },
  { code: 'L', name: 'Real estate' },
  { code: 'M', name: 'Professional, scientific and technical services' },
  { code: 'N', name: 'Administrative and support services' },
  { code: 'O', name: 'Public administration, defence and compulsory social security' },
  { code: 'P', name: 'Education' },
  { code: 'Q', name: 'Health and social work' },
  { code: 'R', name: 'Arts, entertainment and recreation' },
  { code: 'S', name: 'Other services' },
  { code: 'T', name: 'Household employers and production for own use' },
  { code: 'U', name: 'Extraterritorial organisations' },
];

const operatingYear = '2021 operations, published in the 2022 census';

export const bangkokCityHub = {
  id: 'bangkok',
  name: 'Bangkok',
  heading: 'Bangkok market-entry guide',
  description: 'Choose a Bangkok district and plan a 90-day demand test for digital services, retail or food service.',
  boundary: 'Bangkok Metropolitan Administration covers 50 districts. Adjacent provinces in Greater Bangkok have their own authorities. Verify which district or municipality handles the actual address.',
  overview: [
    {
      title: 'Bangkok’s registered population',
      reading: 'Bangkok had 5,422,568 people on the population register in 2025.',
      scope: 'Bangkok administrative area, based on Department of Provincial Administration records compiled by NSO.',
      period: '2025 registration records',
      limit: 'Registration counts omit people living locally while registered elsewhere and do not measure commuters or tourists.',
      sources: [bangkokPopulation],
    },
    {
      title: 'Household income context',
      reading: 'Median total monthly household income in Bangkok was THB 28,789 in 2023.',
      scope: 'Bangkok households in the NSO survey, city row separate from the surrounding provinces. The measure includes recurring and occasional income.',
      period: '2023 household survey, monthly Thai baht',
      limit: 'This is income for a household. Check actual customer budgets and current prices within the catchment.',
      sources: [bangkokIncome],
    },
  ],
  industries: {
    heading: 'Explore Bangkok industries',
    classification: 'Thailand Standard Industrial Classification 2009',
    scope: 'These 21 TSIC sections cover the broad classification. The linked Bangkok census details trade and service operations within its survey scope. Use activity-specific sources for industries outside that coverage.',
    categories: bangkokSections,
    source: tsic,
    directory: { title: 'Open the Bangkok trade and services census tables', url: bangkokCensus.url },
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Show how software handles one routine task',
      scope: 'Offer a Bangkok business a paid trial in Thai or English. Agree on one task and what the trial covers.',
      demand: {
        title: 'Historical software and consultancy operating income',
        reading: 'Bangkok establishments in computer programming, consultancy and related activities recorded about THB 30.64 billion in operating income for 2021.',
        scope: 'Bangkok fixed-premises establishments in TSIC division 62. The source reports thousands of Thai baht.',
        period: operatingYear,
        limit: 'This pandemic-era operating income can include sales outside Bangkok. Check what present-day buyers are paying for the proposed service.',
        sources: [computingCensus],
      },
      competition: {
        title: 'Local computer programming and consultancy establishments',
        reading: 'The census counted 786 Bangkok establishments in division 62, including 126 in the software consultancy subclass.',
        scope: 'Bangkok fixed-premises establishments in TSIC division 62 and subclass 62022.',
        period: operatingYear,
        limit: 'An establishment is an operating site. The count leaves out operators outside census coverage and gives no current provider roster.',
        sources: [bangkokCensus, computingCensus],
      },
      cost: {
        title: 'Historical labour-cost benchmark',
        reading: 'Bangkok division 62 establishments reported remuneration equivalent to about THB 281,867 per employee for 2021.',
        scope: 'THB 2.678 billion in employee remuneration divided by 9,500 employees at covered Bangkok establishments.',
        period: operatingYear,
        limit: 'The division-wide average mixes roles and skills. Obtain current local quotes for the actual delivery team and its full costs.',
        sources: [computingCensus],
      },
      rules: {
        title: 'Check ownership, activity and work permission',
        reading: 'Check the proposed services and ownership with the Department of Business Development. The Board of Investment publishes separate conditions for activities that may qualify for promotion.',
        scope: 'Thailand-wide company and foreign-business rules for a Bangkok operation.',
        period: 'Foreign Business Act B.E. 2542 and the 2026 BOI promotion guide',
        limit: 'An eligible project or company registration alone gives no individual right to work. Confirm work permission for each role.',
        sources: [
          foreignBusiness,
          investmentGuide,
          { title: 'Non-immigrant B visa for business and work', url: 'https://www.mfa.go.th/en/publicservice/non-immigrant-visa-b-for-business-and-work?cate=5d5bcb4e15e39c30600068d3', publisher: 'Thailand Ministry of Foreign Affairs' },
        ],
      },
      test: 'Pick one recurring task for a Bangkok buyer group and demonstrate it in Thai or English as the buyer prefers. Quote a fixed-scope paid trial and measure delivery hours and interest in another engagement.',
    },
    {
      id: 'retail',
      title: 'Compare two locations for a shop',
      scope: 'Check prices and foot traffic in two Bangkok neighbourhoods before ordering stock. Exclude motor vehicle and motorcycle sales.',
      demand: {
        title: 'Historical retail operating income',
        reading: 'Bangkok retail establishments outside motor vehicles and motorcycles recorded about THB 705.80 billion in 2021 operating income.',
        scope: 'Bangkok fixed-premises establishments in TSIC division 47, with operating income reported in thousands of Thai baht.',
        period: operatingYear,
        limit: 'The broad pandemic-era total covers many products, store formats and price points. It gives no spending or footfall estimate for a specific district.',
        sources: [retailCensus],
      },
      competition: {
        title: 'Retail sites and nearby substitutes',
        reading: 'The census counted 83,147 Bangkok establishments in division 47. Its detailed rows separate formats such as convenience stores, supermarkets and specialist outlets.',
        scope: 'Bangkok fixed-premises retail establishments covered by the NSO census.',
        period: operatingYear,
        limit: 'This is a site count across the city. Compare today’s shops and alternatives within walking distance of the intended pitch.',
        sources: [bangkokCensus, retailCensus],
      },
      cost: {
        title: 'Bangkok’s statutory wage floor',
        reading: 'The Ministry of Labour lists THB 400 per day for covered employment in Bangkok under Wage Committee Notification No. 14.',
        scope: 'Bangkok minimum daily wage. Other provinces have separate rate entries.',
        period: 'Effective July 1, 2025 under Notification No. 14',
        limit: 'Budget actual labour, rent, market fees, stock and payment costs separately.',
        sources: [{
          title: 'Minimum wage rates effective July 1, 2025',
          url: 'https://www.mol.go.th/en/news/starting-july-1-ministry-of-labour-revises-minimum-wage-to-align-with-economy-and-improve-workers-quality-of-life',
          publisher: 'Thailand Ministry of Labour',
        }],
      },
      rules: {
        title: 'Check retail ownership and the trading address',
        reading: 'Thailand’s foreign-business rules identify retail as a restricted activity in defined cases. Confirm the ownership and proposed activity with DBD, then ask the applicable Bangkok district what approvals the address and goods require.',
        scope: 'Thailand company and foreign-business rules, plus Bangkok district requirements for the actual premises.',
        period: 'Foreign Business Act and BMA service guidance',
        limit: 'Capital, ownership, goods and trading format can change which authorisation or exemption applies.',
        sources: [foreignBusiness, districtService],
      },
      test: 'Compare two possible catchments on the same days. Audit prices and footfall, then test one permitted small assortment or pre-order offer before committing to rent or inventory.',
    },
    {
      id: 'food-service',
      title: 'Try one menu at a small venue',
      scope: 'Choose a Bangkok food or drink venue and check how its floor area affects the approvals needed before serving.',
      demand: {
        title: 'Historical food and beverage operating income',
        reading: 'Bangkok food and beverage establishments recorded about THB 127.87 billion in operating income in 2021.',
        scope: 'Bangkok fixed-premises establishments covered by TSIC division 56. The source reports thousands of Thai baht.',
        period: operatingYear,
        limit: 'This pandemic-era total includes several food and drink formats. It gives no order size, dietary preference or demand forecast for a district.',
        sources: [foodCensus],
      },
      competition: {
        title: 'Food and beverage establishments',
        reading: 'The census counted 51,012 Bangkok establishments in division 56. The food-service rows separate restaurant activity from catering and beverage service.',
        scope: 'Bangkok fixed-premises food and beverage establishments covered by the NSO.',
        period: operatingYear,
        limit: 'The survey is historical and fixed-premises coverage leaves out some sellers. Check menu, price, hours and channels around the trial location.',
        sources: [bangkokCensus, foodCensus],
      },
      cost: {
        title: 'Small-premises notification fee',
        reading: 'BMA lists an annual fee of THB 200 for covered food premises of 10 m² or less, plus THB 10 for each additional whole square metre, capped at THB 1,500 per year under the notification route.',
        scope: 'BMA notification-certificate fee schedule for eligible food-selling or food-storage premises up to 200 m².',
        period: 'BMA notification service schedule',
        limit: 'Larger premises have a separate licensing route. Include rent, fit-out, waste, ingredient and labour quotes separately.',
        sources: [foodNotice, foodLicence],
      },
      rules: {
        title: 'Notification or licence depends on floor area',
        reading: 'BMA directs covered food-selling or food-storage premises of 200 m² or less to a notification certificate and locations over 200 m² to a licence. Confirm the route and documents with the district office for the premises.',
        scope: 'Bangkok Metropolitan Administration fixed-premises procedures.',
        period: 'Current BMA service guidance',
        limit: 'Food handling, suitability of premises and public-space vending can require separate checks.',
        sources: [foodNotice, foodLicence, districtService],
      },
      test: 'Test one menu and service time through a suitable compliant venue. Track paid orders, cost per meal and repeat purchases before choosing a larger location.',
    },
  ],
  phases: [
    { day: 30, title: 'Pick a district and buyer', action: 'Choose one Bangkok district and offer. Compare current alternatives and identify the authority for each candidate address.', outcome: 'One target customer, one offer and an address checklist.' },
    { day: 60, title: 'Get costs and run a paid test', action: 'Collect current THB quotes, confirm the applicable ownership and premises checks, and test a real price in an eligible format.', outcome: 'Paid results and measured delivery cost.' },
    { day: 90, title: 'Choose whether to expand', action: 'Review repeat orders, unit costs and permission status before committing to premises, staff or a bigger launch.', outcome: 'A decision to continue, revise or pause.' },
  ],
  links: [
    { title: 'Open Bangkok’s founder launch path', url: '/#/city/bangkok/launch-path' },
    {
      title: 'Check the Bangkok census coverage and operating year',
      url: 'https://www.nso.go.th/nsoweb/storage/title_presentation/2023/20231213113926_80616.pdf#page=77',
    },
    districtService,
    investmentGuide,
  ],
} satisfies CityHubContent;
