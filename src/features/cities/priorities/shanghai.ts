import type { CityHubPriority } from '../cityHubTypes.ts';

const city = 'Shanghai Municipal Government';
const refunds = {
  publisher: city, title: 'Departure tax refund guide and shop map',
  url: 'https://english.shanghai.gov.cn/en-Individuals-ShoppingandTaxRefund-Departuretaxrefund/20260813/469b30ac4ff348b8ac3a1259f0e12d23.html',
};
const wage = {
  publisher: 'Shanghai Municipal Human Resources and Social Security Bureau', title: 'Part-time hourly minimum',
  url: 'https://rsj.sh.gov.cn/tgzfl_17732/20250714/t0035_1434097.html',
};
const pastries = {
  publisher: city, title: 'Butterfly cracker shops and prices',
  url: 'https://english.shanghai.gov.cn/en-GlobalTasteinShanghai2026-LocalFlavors/20260416/b2c7838bef6944fba895deb8a17e4698.html',
};
const foodRules = {
  publisher: 'Shanghai Municipal Administration for Market Regulation', title: 'Food business licensing and filing rules',
  url: 'https://www.shanghai.gov.cn/202411bmgfxwj/20240612/be911f0c824142288d99719650c3f45e.html',
};
const wagePeriod = 'Rate effective July 1, 2025';
const foodPeriod = 'Issued April 9, 2024';

export const shanghaiPriorities = [
  {
    id: 'digital-services', title: 'A mobile shopping guide for hotel guests', scope: 'Jing’an · Hotels near West Nanjing Road',
    demand: {
      title: 'Visitors are asking for tax refunds',
      reading: 'Jing’an shops issued over 90,000 departure tax refund application forms through July. Related sales exceeded CNY 1.6 billion, up 45% year over year.',
      scope: 'Jing’an district · Departure tax refunds', period: 'January–July 2026',
      limit: 'One visitor can receive multiple forms. Check how often hotel guests ask for help.',
      sources: [{
        publisher: 'Shanghai Municipal Tax Service', title: 'Jing’an refund activity and service points',
        url: 'https://www.shanghai.gov.cn/nw31406/20260908/5a88c1fc77fd46d5851610a61c9fc99b.html',
      }],
    },
    competition: {
      title: 'Start with the official shop map',
      reading: 'Shanghai’s visitor guide already links to a map of participating stores. Test whether adding a walking route from one hotel makes the map easier to use.',
      scope: 'Shanghai · Visitor information', period: 'Updated November 17, 2026',
      limit: 'Recheck store participation before recommending a route.',
      sources: [refunds],
    },
    cost: {
      title: 'Price a two-hour route check',
      reading: 'Shanghai’s published hourly minimum for covered part-time workers is CNY 25. Two hours checking directions would cost at least CNY 50 in wages at that rate.',
      scope: 'Shanghai · Illustrative part-time fieldwork', period: wagePeriod,
      limit: 'The minimum excludes statutory social insurance. Quote translation and upkeep separately.',
      sources: [wage],
    },
    rules: {
      title: 'Explain the conditions before a guest shops',
      reading: 'Refund conditions include spending at least CNY 200 at one participating shop on one day and leaving mainland China within 90 days of purchase.',
      scope: 'Shanghai · Departure tax refunds for overseas visitors', period: 'Updated November 17, 2026',
      limit: 'Link to the full visitor and goods criteria. Leave eligibility decisions to officials.',
      sources: [refunds],
    },
    test: 'Offer the map alone or the map with hotel directions on alternate shifts. Count repeat questions per 20 enquiries and ask the hotel to pay for a month of updates.',
  },
  {
    id: 'retail', title: 'Bilingual pastry displays for gift shoppers', scope: 'East Nanjing Road · One gift shop',
    demand: {
      title: 'Test a holiday gift display',
      reading: 'Shanghai’s commerce commission reported 30% year-over-year sales growth at selected East Nanjing Road shopping centres during the Spring Festival holiday.',
      scope: 'East Nanjing Road · Selected shopping centres', period: 'Spring Festival 2026 · February 15–22',
      limit: 'Holiday promotions and other categories affect the result. Check ordinary weeks separately.',
      sources: [{
        publisher: 'Shanghai Municipal Commission of Commerce', title: 'Spring Festival spending by shopping area',
        url: 'https://www.shanghai.gov.cn/nw31406/20260225/677d6541d35d4cc0a4a11995473418f3.html',
      }],
    },
    competition: {
      title: 'Compare two familiar pastry bags',
      reading: 'The city guide lists butterfly crackers at about CNY 50 per bag at Harbin Food Factory on East Nanjing Road and CNY 30 at Park Hotel on West Nanjing Road.',
      scope: 'Two Shanghai bakeries · Retail prices', period: 'April 16, 2026',
      limit: 'Weigh each bag before comparing prices per gram.',
      sources: [pastries],
    },
    cost: {
      title: 'Allow about CNY 80 for samples',
      reading: 'One bag from each bakery would cost about CNY 80 at the listed prices. Compare the packaging, then quote sealed stock and bilingual shelf cards with the shop.',
      scope: 'Nanjing Road · Two retail samples', period: 'April 16, 2026',
      limit: 'Get a wholesale quote before estimating resale margins.',
      sources: [pastries],
    },
    rules: {
      title: 'Check who sells the sealed bags',
      reading: 'Shanghai generally requires sellers dealing only in prepacked food to file with the district regulator. A shop with a food business licence can add prepacked sales without a separate filing.',
      scope: 'Shanghai · Food business rules, article 5', period: foodPeriod,
      limit: 'Keep the original packs sealed. Check separate requirements before offering tastings.',
      sources: [foodRules],
    },
    test: 'Alternate bilingual and standard pastry cards at the same price. Compare paid baskets per 100 visitors approached and record questions about the contents for each display.',
  },
  {
    id: 'food-service', title: 'Timed lunch pickup for scallion noodles', scope: 'Weihai Road · One noodle shop',
    demand: {
      title: 'Meal revenue barely changed',
      reading: 'Shanghai businesses above the reporting threshold recorded CNY 116.583 billion in meal revenue, up 0.1% year over year. Check the lunch queue at one counter.',
      scope: 'Shanghai · Businesses above the statistical threshold', period: 'January–October 2026',
      limit: 'The figures exclude smaller operators and do not identify pickup orders.',
      sources: [{
        publisher: 'Shanghai Municipal Statistics Bureau', title: 'Retail sales and meal revenue through October',
        url: 'https://tjj.sh.gov.cn/sjxx/20261116/5e807b77b15d45bf978743bc8a86aeda.html',
      }],
    },
    competition: {
      title: 'Check the price of a quick lunch',
      reading: 'The city guide lists scallion oil noodles at CNY 8 a serving at Longtang Wonton House on Weihai Road and CNY 7 at Huxi Laolongtang on Dingxi Road.',
      scope: 'Two Shanghai noodle shops', period: 'April 24, 2026',
      limit: 'Check current portions, toppings and takeaway charges at each counter.',
      sources: [{
        publisher: city, title: 'Scallion oil noodle shops and prices',
        url: 'https://english.shanghai.gov.cn/en-GlobalTasteinShanghai2026-LocalFlavors/20260424/5996b2b3de77425f9166f59f2f30833c.html',
      }],
    },
    cost: {
      title: 'How much does a pickup shift add per bowl?',
      reading: 'At the published CNY 25 hourly minimum for covered part-time work, a three-hour shift costs CNY 75 in wages. At 30 pickups of one bowl each, that adds CNY 2.50 per bowl.',
      scope: 'Shanghai · Illustrative lunch shift', period: wagePeriod,
      limit: 'Replace 30 with actual orders and add insurance, packaging and any higher wages.',
      sources: [wage],
    },
    rules: {
      title: 'Confirm the kitchen can prepare hot food',
      reading: 'Shanghai’s food business rules list hot food preparation and sale as a catering activity. Check that the partner’s licence covers cooking the noodles at that address.',
      scope: 'Shanghai · Food business rules, articles 4 and 14', period: foodPeriod,
      limit: 'Ask the district regulator before extending service to a second site.',
      sources: [foodRules],
    },
    test: 'Offer timed pickup or the regular queue on comparable weekdays at the same price. Track paid bowls per lunch, median wait and margin after food, packaging and extra staff.',
  },
] satisfies readonly CityHubPriority[];
