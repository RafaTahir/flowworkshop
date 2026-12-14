import type { MetricSeries } from './types.ts';
import type { MarketFinding } from '../evidence/types.ts';

export const mumbaiAnnual2024 = {
  title: 'The Phoenix Mills · Annual Report 2023–24, Phoenix Marketcity Mumbai',
  url: 'https://nsearchives.nseindia.com/annual_reports/AR_25045_PHOENIXLTD_2023_2024_2108202417458.pdf#page=114',
};

export const kurlaFullYears: MarketFinding = {
  title: 'Kurla mall sales reached INR 1,350 crore in the year to March 2026',
  detail: 'Full-year tenant sales rose from INR 1,026 crore in 2022–23 to 1,136 crore in 2023–24, 1,215 crore in 2024–25 and 1,350 crore in 2025–26. Ask the food counter for lunchtime orders by weekday before estimating snack demand.',
  scope: 'Phoenix Marketcity Mumbai, Kurla · All retail categories at current prices',
  period: 'Financial years ending March 2023–2026',
  sources: [mumbaiAnnual2024, {
    title: 'The Phoenix Mills · April 2026 NSE filing, Phoenix Marketcity Mumbai',
    url: 'https://nsearchives.nseindia.com/corporate/PHOENIXLTD_27042026202829_PML_investorpresentation_27042026.pdf#page=55',
  }],
};

// H1 FY27 covers April–September 2026. Use calendar years on the chart.
export const kurlaHalfYears: MetricSeries = {
  title: 'Phoenix Marketcity Mumbai retail sales',
  unit: 'INR crore',
  period: 'April to September each year, current prices',
  scope: 'Phoenix Marketcity Mumbai, Kurla · All mall tenants',
  note: 'The operator reports sales across the mall as consumption. One crore is 10 million rupees. The figures include purchases outside food and exclude the October to March season.',
  points: [
    { label: '2023', value: 540 }, { label: '2024', value: 590 },
    { label: '2025', value: 619 }, { label: '2026', value: 747 },
  ],
  sources: [
    { title: 'The Phoenix Mills · October 2024, Mumbai H1 results', url: 'https://bsmedia.business-standard.com/_media/bs/data/announcements/bse/25102024/2bad466b-8c0b-4c4d-a15b-bdb2fad04170.pdf#page=51' },
    { title: 'The Phoenix Mills · October 2026, Mumbai H1 results', url: 'https://nsearchives.nseindia.com/corporate/PHOENIXLTD_30102026205016_PMLInvestorpresentation30102026_sd.pdf#page=60' },
  ],
};
