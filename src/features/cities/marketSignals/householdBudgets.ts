import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import type { SignalSource } from './types.ts';

export type HouseholdBudget = {
  scope: string;
  period: string;
  currency: string;
  unit: 'household' | 'person' | 'family' | 'adult equivalent';
  interval: 'week' | 'month' | 'quarter' | 'year';
  total: number;
  // Values are published amounts in local currency, or published percentage points when flagged.
  sharesOnly?: boolean;
  items: readonly { label: string; value: number }[];
  note: string;
  source: SignalSource;
};

export const budgetBasis = (data: HouseholdBudget) => 'per ' + data.unit + ' per ' + data.interval;
export function budgetAmount(data: HouseholdBudget, value = data.total) {
  const digits = !Number.isInteger(data.total) || (!data.sharesOnly && data.items.some(item => !Number.isInteger(item.value))) ? 2 : 0;
  return value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function budgetShare(data: HouseholdBudget, value: number) {
  return value / (data.sharesOnly ? 100 : data.total);
}

export function budgetShareLabel(data: HouseholdBudget, value: number) {
  return (budgetShare(data, value) * 100).toFixed(1) + '%';
}

export const householdBudgets: Readonly<Record<ReleasedCityId, HouseholdBudget>> = {
  lagos: {
    scope: 'Lagos State · historical survey', period: '2009', currency: 'NGN',
    unit: 'household', interval: 'year', total: 475060.73,
    items: [
      { label: 'Food', value: 259439.53 },
      { label: 'Non-food spending', value: 215621.2 },
    ],
    note: 'Historical prices only. Use this split to study the 2009 budget mix. Collect fresh local quotes before making pricing decisions.',
    source: { title: 'Nigeria NBS · Annual Abstract 2012, Table 491', url: 'https://nigerianstat.gov.ng/pdfuploads/annual_abstract_2012.pdf#page=547' },
  },
  dubai: {
    scope: 'Emirate of Dubai · all residents', period: '2014', currency: 'AED',
    unit: 'person', interval: 'year', total: 35843,
    items: [
      { label: 'Food and drinks', value: 4885 },
      { label: 'Transport', value: 3484 },
      { label: 'Restaurants and hotels', value: 2392 },
      { label: 'Communications', value: 2132 },
    ],
    note: 'Historical benchmark including people in shared accommodation. Categories show cash spending. The total includes imputed rent.',
    source: { title: 'Dubai Statistics Center · Household survey, Table 2', url: 'https://www.dsc.gov.ae/Report/T%2002.pdf#page=1' },
  },
  mumbai: {
    scope: 'Urban Maharashtra', period: '2023–24', currency: 'INR',
    unit: 'person', interval: 'month', total: 7362.56,
    items: [
      { label: 'Food', value: 2660.75 },
      { label: 'Rent', value: 668.24 },
      { label: 'Transport', value: 600.8 },
      { label: 'Education', value: 509.05 },
    ],
    note: 'The survey covers urban areas across the state. It excludes the estimated value of free items from welfare programmes.',
    source: { title: 'MoSPI · Household Consumption Expenditure, 3U', url: 'https://mospi.gov.in/sites/default/files/publication_reports/Final_Report_HCES_2023-24L.pdf#page=91' },
  },
  'ho-chi-minh-city': {
    scope: 'South East region of Viet Nam', period: '2024', currency: 'VND',
    unit: 'person', interval: 'month', total: 3674700,
    items: [
      { label: 'Other living costs', value: 1799900 },
      { label: 'Food, drink and tobacco', value: 1723500 },
      { label: 'Other consumption', value: 151300 },
    ],
    note: 'Regional averages in 2024 prices. The statistics office reports thousands of dong, shown here in full dong.',
    source: { title: 'Viet Nam NSO · Living Standards Survey, 6.2', url: 'https://www.nso.gov.vn/wp-content/uploads/2026/03/Sach-Khao-sat-muc-song-dan-cu-2024.pdf#page=398' },
  },
  auckland: {
    scope: 'Auckland region', period: 'Year to June 2023', currency: 'NZD',
    unit: 'household', interval: 'week', total: 1852.7,
    items: [
      { label: 'Housing and household utilities', value: 467.8 },
      { label: 'Food', value: 338.6 },
      { label: 'Transport', value: 294.8 },
      { label: 'Recreation and culture', value: 141.1 },
    ],
    note: 'Gross spending includes GST. Sales, trade-ins and refunds reduce the net weekly total to NZD 1,822.50.',
    source: { title: 'Stats NZ · Household expenditure, Table 2', url: 'https://www.stats.govt.nz/information-releases/household-expenditure-statistics-year-ended-june-2023/' },
  },
  seoul: {
    scope: 'South Korea · nationwide', period: '2025', currency: 'KRW',
    unit: 'household', interval: 'month', total: 2939000,
    items: [
      { label: 'Restaurants and hotels', value: 465000 },
      { label: 'Food and soft drinks', value: 449000 },
      { label: 'Housing and utilities', value: 361000 },
      { label: 'Transport', value: 337000 },
    ],
    note: 'National monthly consumption includes single-person households. Spending in Seoul may differ from this average.',
    source: { title: 'Korea Ministry of Data and Statistics · 2025, p. 8', url: 'https://www.mods.go.kr/boardDownload.es?bid=11736&list_no=444852&seq=3#page=8' },
  },
  nairobi: {
    scope: 'Nairobi City County', period: '2022', currency: 'KES',
    unit: 'adult equivalent', interval: 'month', total: 17279,
    items: [
      { label: 'Non-food spending', value: 11112 },
      { label: 'Food', value: 6167 },
    ],
    note: 'The survey adjusts for household members’ needs and values food received in kind. Shares here divide each mean by the total mean.',
    source: { title: 'Kenya National Bureau of Statistics · Table 3.2', url: 'https://www.knbs.or.ke/wp-content/uploads/2024/10/The-Kenya-Poverty-Report-2022.pdf#page=37' },
  },
  'cape-town': {
    scope: 'Western Cape province', period: '2022–23', currency: 'ZAR',
    unit: 'household', interval: 'year', total: 229636,
    items: [
      { label: 'Housing and utilities', value: 86486 },
      { label: 'Transport', value: 33487 },
      { label: 'Food and soft drinks', value: 30691 },
      { label: 'Food and drink services', value: 4062 },
    ],
    note: 'These provincial averages include households outside Cape Town. The survey separates food purchases from food service.',
    source: { title: 'Stats SA · Income and Expenditure, 8.2.46–47', url: 'https://www.statssa.gov.za/publications/P0100/P01002022.pdf#page=259' },
  },
  manila: {
    scope: 'Metro Manila · National Capital Region', period: '2025 preliminary', currency: 'PHP',
    unit: 'family', interval: 'year', total: 460500, sharesOnly: true,
    items: [
      { label: 'Housing and utilities', value: 27.3 },
      { label: 'Food and soft drinks', value: 25.7 },
    ],
    note: 'The survey gives category shares of spending across families. Individual families can have a different mix.',
    source: { title: 'Philippine Statistics Authority · FIES, Tables 1 and 7', url: 'https://psa.gov.ph/statistics/income-expenditure/fies/node/1684084086' },
  },
  jakarta: {
    scope: 'DKI Jakarta province', period: 'March 2025', currency: 'IDR',
    unit: 'person', interval: 'month', total: 2962412,
    items: [
      { label: 'Housing and household facilities', value: 956351 },
      { label: 'Prepared food and drinks', value: 503469 },
      { label: 'Durable goods', value: 94975 },
      { label: 'Clothing, footwear and headgear', value: 68430 },
    ],
    note: 'Monthly average per person from the March survey. Prepared food and drinks cover only part of the food budget.',
    source: { title: 'BPS Jakarta · Susenas, 2025 column', url: 'https://jakarta.bps.go.id/en/statistics-table/3/VTJaSFFtWklXVnBYZVdSREwyczJlbm93UWpVM1FUMDkjMw%3D%3D/rata-rata-pengeluaran-per-kapita-sebulan-menurut-kelompok-komoditas-dan-daerah-tempat-tinggal-di-provinsi-dki-jakarta--rupiah---2019.html' },
  },
  bangkok: {
    scope: 'Greater Bangkok · four provinces', period: '2025', currency: 'THB',
    unit: 'household', interval: 'month', total: 30674,
    items: [
      { label: 'Prepared food', value: 6067 },
      { label: 'Food prepared at home', value: 3585 },
    ],
    note: 'The regional survey includes Bangkok, Nonthaburi, Pathum Thani and Samut Prakan. The two rows exclude drinks.',
    source: { title: 'Thailand NSO · Table C.7', url: 'https://www.nso.go.th/nsoweb/downloadFile/survey/fZl/20260505141117_55523.pdf#page=200' },
  },
  'sao-paulo': {
    scope: 'São Paulo municipality · modelled basket', period: '2017–18 at Mar 2022 prices', currency: 'BRL',
    unit: 'household', interval: 'month', total: 5615.61,
    items: [
      { label: 'Housing and household services', value: 1733.92 },
      { label: 'Food at home and away', value: 1023.67 },
      { label: 'Transport', value: 780.66 },
      { label: 'Health', value: 584.79 },
    ],
    note: 'DIEESE repriced a survey basket to March 2022. This estimate excludes vehicle purchases and goods received in kind.',
    source: { title: 'DIEESE · Cost of living index, Table 1', url: 'https://www.dieese.org.br/metodologia/2023/metodologiaICV2023.pdf#page=2' },
  },
  sydney: {
    scope: 'Greater Sydney', period: '2015–16', currency: 'AUD',
    unit: 'household', interval: 'week', total: 1710.1,
    items: [
      { label: 'Current housing costs', value: 364.88 },
      { label: 'Food and soft drinks', value: 275.41 },
      { label: 'Transport', value: 231.67 },
      { label: 'Recreation', value: 200.42 },
    ],
    note: 'Historical weekly spending on goods and services. The survey excludes income tax and mortgage principal.',
    source: { title: 'Australian Bureau of Statistics · HES, Table 13.1', url: 'https://www.abs.gov.au/statistics/economy/finance/household-expenditure-survey-australia-summary-results/2015-16/65300DO013_201516.xls' },
  },
  'san-francisco': {
    scope: 'San Francisco–Oakland–Hayward metro', period: '2023–24', currency: 'USD',
    unit: 'household', interval: 'year', total: 117578,
    items: [
      { label: 'Food at home', value: 7534 },
      { label: 'Food away from home', value: 7143 },
    ],
    note: 'Bay Area households report spending wherever they shop. The figures cover more than San Francisco city.',
    source: { title: 'U.S. Bureau of Labor Statistics · San Francisco', url: 'https://www.bls.gov/regions/west/news-release/2026/consumerexpenditures_sanfrancisco_20260116.htm' },
  },
  toronto: {
    scope: 'Ontario province', period: '2023', currency: 'CAD',
    unit: 'household', interval: 'year', total: 81593,
    items: [
      { label: 'Food from stores', value: 7974 },
      { label: 'Food from restaurants', value: 3686 },
      { label: 'Internet access', value: 1046 },
      { label: 'Digital services', value: 275 },
    ],
    note: 'Ontario current consumption from the revised 2023 survey. Toronto households may have a different mix.',
    source: { title: 'Statistics Canada · 11-10-0222-01, Ontario', url: 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1110022201' },
  },
  'mexico-city': {
    scope: 'Mexico City federal entity', period: '2024', currency: 'MXN',
    unit: 'household', interval: 'quarter', total: 66383,
    items: [
      { label: 'Food and drinks at home', value: 16370 },
      { label: 'Transport and communications', value: 10445 },
      { label: 'Housing and services', value: 7917 },
      { label: 'Food and drinks away', value: 7915 },
    ],
    note: 'Current monetary spending in the capital. The survey separates purchases from goods received in kind.',
    source: { title: 'INEGI · ENIGH, pp. 21–23', url: 'https://www.inegi.org.mx/contenidos/programas/enigh/nc/2024/doc/enigh2024_ns_presentacion_resultados_cdmx.pdf#page=21' },
  },
  london: {
    scope: 'London region', period: 'Apr 2022 – Mar 2025', currency: 'GBP',
    unit: 'household', interval: 'week', total: 695.9,
    items: [
      { label: 'Transport', value: 71.4 },
      { label: 'Food and soft drinks', value: 68.7 },
      { label: 'Recreation and culture', value: 55.6 },
      { label: 'Restaurants and hotels', value: 54 },
    ],
    note: 'Three-year average. Hotels share a category with restaurants, so this figure includes accommodation.',
    source: { title: 'ONS · Family spending, workbook 3, A33', url: 'https://www.ons.gov.uk/peoplepopulationandcommunity/personalandhouseholdfinances/expenditure/datasets/familyspendingworkbook3expenditurebyregion' },
  },
  paris: {
    scope: 'Paris agglomeration', period: '2017', currency: 'EUR',
    unit: 'household', interval: 'year', total: 31772,
    items: [
      { label: 'Food and soft drinks', value: 4687 },
      { label: 'Transport', value: 4351 },
      { label: 'Food services', value: 2520 },
      { label: 'Communications', value: 774 },
    ],
    note: 'Historical household consumption in the Paris urban area. Check current prices before setting a budget.',
    source: { title: 'INSEE · Budget de famille, TM104', url: 'https://www.insee.fr/fr/statistiques/4648319?sommaire=4648339' },
  },
  berlin: {
    scope: 'Berlin city-state', period: '2022', currency: 'EUR',
    unit: 'household', interval: 'month', total: 2450,
    items: [
      { label: 'Housing', value: 831 },
      { label: 'Food and drinks', value: 366 },
      { label: 'Leisure, sport and culture', value: 253 },
    ],
    note: 'Private consumption in the 2022 household accounts. The statistics office published this breakdown in 2025.',
    source: { title: 'Berlin-Brandenburg statistics · LWR 2022', url: 'https://www.statistik-berlin-brandenburg.de/153-2025/' },
  },
  tokyo: {
    scope: 'Tokyo Metropolis · 2+ people', period: '2025', currency: 'JPY',
    unit: 'household', interval: 'month', total: 351556,
    items: [
      { label: 'Food including dining out', value: 104143 },
      { label: 'Housing', value: 27385 },
      { label: 'Utilities and water', value: 21938 },
    ],
    note: 'The diary survey excludes single-person and foreign households. Its food category includes meals out.',
    source: { title: 'Tokyo Metropolitan Government · Table 1-2', url: 'https://www.toukei.metro.tokyo.lg.jp/seikei/2025/sb25qf0002.pdf#page=3' },
  },
  shanghai: {
    scope: 'Shanghai municipality', period: '2024', currency: 'CNY',
    unit: 'person', interval: 'year', total: 52722,
    items: [
      { label: 'Housing', value: 17867 },
      { label: 'Food, tobacco and alcohol', value: 13550 },
      { label: 'Transport and communications', value: 5605 },
      { label: 'Education, culture and leisure', value: 5350 },
    ],
    note: 'Consumption per resident. The city combines food with tobacco and alcohol, so the food market alone is smaller.',
    source: { title: 'Shanghai Statistical Yearbook 2025 · 9.13', url: 'https://tjj.sh.gov.cn/tjnj/2025tjnj/C0913.htm' },
  },
  singapore: {
    scope: 'Singapore · resident households', period: '2023', currency: 'SGD',
    unit: 'household', interval: 'month', total: 5931,
    items: [
      { label: 'Food and drink services', value: 966 },
      { label: 'Food and soft drinks', value: 456 },
    ],
    note: 'Food services include hawker stalls and restaurants. The survey total excludes imputed rent for homeowners.',
    source: { title: 'SingStat · Household Expenditure Survey, A1', url: 'https://www.singstat.gov.sg/files/a8aac6d0-0250-4804-bfb0-3712695cdf24.pdf#page=166' },
  },
  'kuala-lumpur': {
    scope: 'Kuala Lumpur federal territory', period: '2024', currency: 'MYR',
    unit: 'household', interval: 'month', total: 8177.93,
    items: [
      { label: 'Restaurants, cafés and canteens', value: 1266.41 },
      { label: 'Food and beverages', value: 976.32 },
      { label: 'Accommodation services', value: 62.04 },
    ],
    note: 'The total includes imputed rent. Code 1100 covers food service venues, with accommodation listed separately.',
    source: { title: 'DOSM · Household Expenditure Survey, 4.2a', url: 'https://www.dosm.gov.my/uploads/release-content/file_20260312093411.pdf#page=159' },
  },
  'new-york': {
    scope: 'New York–Newark–Jersey City metro', period: '2023–24', currency: 'USD',
    unit: 'household', interval: 'year', total: 91520,
    items: [{ label: 'Food at home', value: 7033 }, { label: 'Food away from home', value: 4679 }],
    note: 'This survey covers households across parts of New York, New Jersey and Pennsylvania. It gives no breakdown by faith.',
    source: { title: 'U.S. Bureau of Labor Statistics · New York', url: 'https://www.bls.gov/regions/northeast/news-release/2026/consumerexpenditures_newyork_20260106.htm' },
  },
};
