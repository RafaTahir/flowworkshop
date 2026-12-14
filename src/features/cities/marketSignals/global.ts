import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import type { MarketSignals } from './types.ts';
import { basketBenchmark } from './groceryBaskets.ts';

const seoul = {
  title: 'Seoul Metropolitan Government · November 2026 visitor and card-spending brief',
  url: 'https://english.seoul.go.kr/2026-november-vol-128/',
};
const shanghaiYearbook = {
  title: 'Shanghai Municipal Statistics Bureau · 2025 yearbook, inbound visits and international tourism receipts',
  url: 'https://tjj.sh.gov.cn/tjnj/2025tjnj/C0721.htm',
};
const shanghai2025 = {
  title: 'Shanghai Municipal Statistics Bureau · 2025 statistical communiqué',
  url: 'https://tjj.sh.gov.cn/tjgb/20260330/e0772941e8e041eaaad2df850b44ef98.html',
};
const tokyo2024 = {
  title: 'Tokyo Metropolitan Government · 2024 tourism survey, tables 3 and 4',
  url: 'https://www.metro.tokyo.lg.jp/documents/d/tosei/20251015_04_01#page=3',
};
const tokyo2025 = {
  title: 'Tokyo Metropolitan Government · 2025 tourism survey, tables 3 and 4',
  url: 'https://www.sangyo-rodo.metro.tokyo.lg.jp/documents/d/sangyo-rodo/2026-11-24-144403-104#page=3',
};

const castella = {
  title: 'Isetan · CONGALI Bunmeido, 12 castella',
  url: 'https://www.mistore.jp/shopping/product/900000000000000002492559.html',
};
const mooncakes = {
  title: 'Isetan · Enkaten, 12 mooncakes',
  url: 'https://www.mistore.jp/shopping/product/900000000000000000594264.html',
};
const shanghaiBakery = {
  title: 'City of Shanghai · Butterfly cracker prices by bakery, April 2026',
  url: 'https://english.shanghai.gov.cn/en-GlobalTasteinShanghai2026-LocalFlavors/20260416/b2c7838bef6944fba895deb8a17e4698.html',
};

const princeOniru = {
  title: 'Prince Ebeano Supermarket · Oniru store details',
  url: 'https://princeebeano.com/contact-us',
};

const feebeesOniru = {
  title: 'Feebees Supermarket · Oniru store hours',
  url: 'https://feebees.ng/visit-us/',
};

const dubaiDutyFree = {
  title: 'Dubai Airports · Dubai Duty Free directory',
  url: 'https://dubaiairports.ae/experiences/shops/details/dubai-duty-free',
};

const dubaiCarrefour = {
  title: 'Dubai Airports · Carrefour Market directory',
  url: 'https://dubaiairports.ae/experiences/shops/details/carrefour-market',
};

const capeTownMarch = {
  title: 'Cape Town Tourism · March results, pp. 6–8 and definitions, p. 16',
  url: 'https://research.capetown.travel/wp-content/uploads/2026/05/Cape-Town-Tourism-Accommodation-Performance-Review-Forecast-Report-April-2026-Survey.pdf#page=6',
};
const motherCityWalk = {
  title: 'Everlasting Private Tours · The Mother City Walk, private price for one',
  url: 'https://www.everlastingtours.co.za/tours/cape-town-mother-city-walk',
};
const capeCityWalk = {
  title: 'Cape Hikes & Tours · City walk, prices by party size',
  url: 'https://capehikesandtours.co.za/tours/city-walk',
};

const mumbaiAnnual2024 = {
  title: 'The Phoenix Mills · Annual Report 2023–24, Phoenix Marketcity Mumbai',
  url: 'https://nsearchives.nseindia.com/annual_reports/AR_25045_PHOENIXLTD_2023_2024_2108202417458.pdf#page=114',
};
const kurlaMenu = {
  title: 'Theobroma · Kurla pickup menu, Phoenix Marketcity',
  url: 'https://theobroma.in/order/kurla-mumbai',
};
const mumbaiInvestor2026 = {
  title: 'The Phoenix Mills · April 2026 NSE filing, Phoenix Marketcity Mumbai',
  url: 'https://nsearchives.nseindia.com/corporate/PHOENIXLTD_27042026202829_PML_investorpresentation_27042026.pdf#page=55',
};

export const globalSignals = {
  lagos: {
    focus: 'Grocery pickup in Oniru',
    demand: {
      title: 'How often Lagos households shop for food',
      unit: '% of surveyed households', scaleMax: 100,
      period: 'February 2023 household survey',
      scope: '1,110 households across ten Lagos State local government areas',
      note: 'Selected responses to a question about food shopping. The largest group bought food as needed, a useful starting point for testing same-day pickup on Victoria Island.',
      points: [{ label: 'As needed', value: 57 }, { label: 'Once a week', value: 25 }, { label: 'Twice a week', value: 12.4 }],
      sources: [
        { title: 'World Bank · Lagos State household survey, box 1.3', url: 'https://documents1.worldbank.org/curated/en/099101824172020522/pdf/P1761781eb744507f184b01f525451f4014.pdf#page=58' },
      ],
    },
    spending: {
      title: 'What households spent on food each month',
      unit: 'NGN per household per month',
      period: '2022–23 survey, prices at the time',
      scope: '2,492 households across four local government areas in Lagos State',
      note: 'The middle half of households spent NGN 15,000 to 30,000 on all food. Price a single pickup basket at today’s Oniru stores before choosing a fee.',
      points: [
        { label: '25th percentile', value: 15000 },
        { label: 'Median', value: 25000 },
        { label: '75th percentile', value: 30000 },
      ],
      sources: [
        { title: 'Wright et al. · PLOS ONE, household spending, table 3', url: 'https://journals.plos.org/plosone/article/file?id=10.1371%2Fjournal.pone.0316814&type=printable#page=7' },
      ],
    },
    competition: basketBenchmark('lagos'),
    rivals: [
      { name: 'Prince Ebeano Oniru', offer: 'Groceries from 8 am to 9:30 pm Monday through Saturday. Sunday hours differ.', channel: 'Store on T.F. Kuboye Street', scope: 'Oniru, Lagos', source: princeOniru },
      { name: 'Feebees Oniru', offer: 'Groceries from 8 am to 9 pm Monday through Saturday. Sunday hours differ.', channel: 'Store at 28 Chief Yesufu Abiodun Oniru Road', scope: 'Oniru, Victoria Island, Lagos', source: feebeesOniru },
      { name: 'Karis Supermarket', offer: 'Karis lists same-day delivery to Victoria Island for orders before noon. Check the exact fee for your address.', channel: 'Store pickup or delivery', scope: 'Lekki Phase II, Lagos', source: { title: 'Karis · Delivery areas and cutoffs', url: 'https://www.karismart.com/help/delivery' } },
    ],
    opportunity: {
      hypothesis: 'People leaving work around Oniru may pre-order an evening meal kit with vegetables and plantain for a single pickup.',
      test: 'Check shelf prices at Prince Ebeano and Feebees in Oniru. With one licensed seller, offer a kit and the same ingredients separately across four matched evenings. Track paid orders per offer, pickups and margin after packaging.',
    },
  },
  nairobi: {
    focus: 'Grocery pickup in Westlands',
    demand: {
      title: 'Where nine Westlands residents bought food',
      unit: 'People out of 9', scaleMax: 9,
      period: 'August 2023 to January 2024',
      scope: 'Westlands participants in a study of three Nairobi neighbourhoods',
      note: 'Each person could name several sources. These counts from a small, deliberately selected group suggest where to test pickup. They cannot establish market share.',
      points: [
        { label: 'Supermarkets and hypermarkets', value: 8 },
        { label: 'Tabletop vendors and stalls', value: 5 },
        { label: 'Online delivery', value: 3 },
        { label: 'Wet markets', value: 2 },
      ],
      sources: [
        { title: 'Journal of Urban Health · Beyond Proximity, figure 2', url: 'https://link.springer.com/article/10.1007/s11524-026-01149-0#Fig2' },
      ],
    },
    spending: {
      title: 'Nairobi household food expenditure',
      unit: 'KSh per adult equivalent per month',
      period: '2021 and 2022 historical survey estimates, current prices at the time',
      scope: 'Nairobi City County, mean monthly food component of household consumption',
      note: 'Adult-equivalent weights adjust for household composition. The estimates include the value of food from sources such as home production. Check current Westlands basket prices separately.',
      points: [{ label: '2021', value: 4663 }, { label: '2022', value: 6167 }],
      sources: [
        { title: 'Kenya National Bureau of Statistics · 2021 Poverty Report, table 3.2', url: 'https://www.knbs.or.ke/wp-content/uploads/2023/09/The-Kenya-Poverty-Report-2021.pdf#page=46' },
        { title: 'Kenya National Bureau of Statistics · 2022 Poverty Report, table 3.2', url: 'https://www.knbs.or.ke/wp-content/uploads/2024/10/The-Kenya-Poverty-Report-2022.pdf#page=37' },
      ],
    },
    competition: basketBenchmark('nairobi'),
    rivals: [
      { name: 'Naivas Westlands', offer: 'Fresh produce, bakery items and prepared café food', channel: 'Foodmarket on Waiyaki Way', scope: 'Westlands, Nairobi', source: { title: 'Naivas · Westlands Foodmarket', url: 'https://naivas.info/naivas-westlands/' } },
      { name: 'Cilantro Sprouts', offer: 'Fresh fruit, vegetables, juices and weekly essentials', channel: 'Sarit Centre store and Nairobi delivery', scope: 'Westlands, Nairobi', source: { title: 'Cilantro Sprouts · Westlands shop and catalogue', url: 'https://cilantrosprouts.ke/' } },
    ],
    opportunity: {
      hypothesis: 'Westlands workers may buy a convenient fixed fruit-and-snack basket for pickup twice in the same working week.',
      test: 'With a licensed food shop, offer a prepaid basket or the same items separately on matched weekdays. Record paid baskets per person offered, repeat pickups within seven days and margin after spoilage.',
    },
  },
  'cape-town': {
    focus: 'Weekday city walks booked through Cape Town hotels',
    demand: {
      title: 'Share of available room nights sold',
      unit: '% occupancy', scaleMax: 100,
      period: 'March 2024–2026, actual results',
      scope: 'Cape Town Tourism accommodation survey · All days',
      note: 'The 2026 survey covered 27 participants across the metro. The sample changes each year and can include the Winelands. Ask a hotel how many guests it could reach on weekdays.',
      points: [{ label: 'Mar 2024', value: 72.6 }, { label: 'Mar 2025', value: 72.7 }, { label: 'Mar 2026', value: 73.5 }],
      sources: [capeTownMarch],
    },
    spending: {
      title: 'Average rate per room night sold',
      unit: 'ZAR per room night',
      period: 'March 2024–2026, actual results',
      scope: 'Cape Town Tourism accommodation survey · Changing sample',
      note: 'Properties report net room revenue after discounts, excluding meals and extras. A guest’s budget for a walk still needs a separate test.',
      points: [{ label: 'Mar 2024', value: 2404 }, { label: 'Mar 2025', value: 2694 }, { label: 'Mar 2026', value: 2659 }],
      sources: [capeTownMarch],
    },
    competition: {
      title: 'A private city walk for one guest',
      unit: 'ZAR per booking',
      period: 'Listed December 14, 2026',
      scope: 'Central Cape Town · Three hours, one adult',
      note: 'These are advertised prices. The meeting point, transport and entrance fees differ. Check taxes, extras and the final price for your date.',
      points: [{ label: 'Everlasting Private Tours', value: 948 }, { label: 'Cape Hikes & Tours', value: 1400 }],
      sources: [motherCityWalk, capeCityWalk],
    },
    rivals: [
      { name: 'Everlasting Private Tours', offer: 'The Mother City Walk lists ZAR 948 for one private guest. The shared option lists ZAR 790 for one guest.', channel: 'Select private or shared online', scope: 'Castle of Good Hope meeting point', source: motherCityWalk },
      { name: 'Cape Hikes & Tours', offer: 'Includes hotel pickup and Castle entry. For two guests the price falls to ZAR 950 each.', channel: 'Direct enquiry for a private walk', scope: 'Cape Town city centre', source: capeCityWalk },
    ],
    opportunity: {
      hypothesis: 'A hotel lobby meeting point could make a guided walk easier for weekday guests to book.',
      test: 'With a hotel and registered guide, alternate lobby and city meeting points on matched weekdays. Keep the price and route fixed. Compare paid bookings per referral, attendance and margin after guide and hotel fees.',
    },
  },
  mumbai: {
    focus: 'Snack pickup at a Kurla mall',
    demand: {
      title: 'Visits to Phoenix Marketcity Mumbai',
      unit: 'mall visits',
      period: 'Financial years ending March 2023 and 2024',
      scope: 'Phoenix Marketcity Mumbai, Kurla, entire shopping centre',
      note: 'The operator’s footfall count includes repeat trips and every reason to visit the mall. Count food shoppers separately during the test windows.',
      points: [{ label: 'FY 2022–23', value: 11654454 }, { label: 'FY 2023–24', value: 16075428 }],
      sources: [mumbaiAnnual2024],
    },
    spending: {
      title: 'Phoenix Marketcity Mumbai retail consumption',
      unit: 'INR crore',
      period: 'Financial years ending March 2023–2026, current prices',
      scope: 'Phoenix Marketcity Mumbai, Kurla, tenant sales across the mall',
      note: 'The mall owner’s investor presentation labels this proxy Mall Consumption. The figures cover the mall’s retail mix, including food. One crore is 10 million rupees.',
      points: [{ label: 'FY 2022–23', value: 1026 }, { label: 'FY 2023–24', value: 1136 }, { label: 'FY 2024–25', value: 1215 }, { label: 'FY 2025–26', value: 1350 }],
      sources: [mumbaiAnnual2024, mumbaiInvestor2026],
    },
    competition: {
      title: 'Two snack and coffee deals in Kurla',
      unit: 'INR per combination',
      period: 'Menu checked December 14, 2026',
      scope: 'Theobroma, Phoenix Marketcity. One food item and one coffee per order.',
      note: 'The pastry comes with 200 mL of cold coffee. The spinach, corn and cheese sandwich comes with a 250 mL cappuccino. Check coupons, tax and packaging before setting a pickup price.',
      points: [{ label: 'Pastry + cold coffee', value: 230 }, { label: 'Sandwich + cappuccino', value: 280 }],
      sources: [
        kurlaMenu,
        { title: 'Theobroma · Pain au chocolat and cold coffee', url: 'https://theobroma.in/products/pain-au-chocolat-1-pc-cold-coffee' },
        { title: 'Theobroma · Sandwich and cappuccino', url: 'https://theobroma.in/products/spinach-corn-cheese-sandwich-single-cappuccino' },
      ],
    },
    rivals: [
      { name: 'Starbucks Phoenix Marketcity', offer: 'Coffee, tea and café snacks', channel: 'Dine-in, takeaway and delivery from unit F44', scope: 'Phoenix Marketcity, Kurla West, Mumbai', source: { title: 'Tata Starbucks · Phoenix Marketcity branch', url: 'https://stores.starbucks.in/store-pages/starbucks-mumbai-24/' } },
      { name: 'Theobroma Phoenix Marketcity', offer: 'Coffee with a pain au chocolat or sandwich.', channel: 'Pickup at UG 52', scope: 'Kurla West, Mumbai', source: kurlaMenu },
    ],
    opportunity: {
      hypothesis: 'Kurla mall shoppers with a short lunch break may pre-order a fixed drink and bakery snack for quick counter pickup.',
      test: 'With one licensed stall, alternate a snack and coffee bundle with the same items à la carte over four matched lunch periods. Keep the combined price fixed. Track paid orders per shopper approached, pickup time and margin after packaging.',
    },
  },
  dubai: {
    focus: 'Airport retail in Dubai',
    demand: {
      title: 'Dubai International passenger traffic',
      unit: 'million passenger movements',
      period: 'Calendar years 2024 and 2025',
      scope: 'Dubai International Airport (DXB), all terminals',
      note: 'Airport traffic includes connecting travellers and return journeys. Count passers-by separately for a shop trial.',
      points: [{ label: '2024', value: 92.3 }, { label: '2025', value: 95.2 }],
      sources: [
        { title: 'Dubai Airports · 2024 passenger traffic', url: 'https://media.dubaiairports.ae/dxb-records-highest-annual-traffic-in-2024-celebrating-a-decade-as-the-worlds-busiest-international-airport' },
        { title: 'Dubai Airports · 2025 passenger traffic', url: 'https://media.dubaiairports.ae/dxb-sets-global-benchmark-as-record-traffic-become-the-norm/' },
      ],
    },
    spending: {
      title: 'Dubai Duty Free sales to arriving passengers',
      unit: 'AED million',
      period: 'Calendar years 2024 and 2025, current prices',
      scope: 'Arrivals stores across Dubai Duty Free operations, all product categories',
      note: 'Arrivals contributed 6.8% of AED 7.901 billion in 2024 and 6.35% of AED 8.680 billion in 2025. These figures cover the retailer across airports. Sales of arrival bundles at DXB alone are unknown.',
      points: [{ label: '2024', value: 537 }, { label: '2025', value: 550.859 }],
      sources: [
        { title: 'Emirates News Agency · Dubai Duty Free 2024 turnover', url: 'https://www.wam.ae/en/article/bhgynz3-dubai-duty-free-posts-all-time-annual-sales-high' },
        { title: 'Dubai Media Office · Dubai Duty Free 2025 annual sales', url: 'https://mediaoffice.ae/en/news/2026/january/01-01/dubai-duty-free-annual-sales' },
      ],
    },
    competition: {
      title: 'DXB terminals with retailer listings',
      unit: 'terminals with a listed location',
      period: 'Airport directory checked December 12, 2026',
      scope: 'Dubai International Airport (DXB), two named retailers',
      note: 'The airport directory lists Dubai Duty Free in Terminals 1, 2 and 3, and Carrefour Market in Terminal 3 arrivals. Each terminal counts once, regardless of how many outlets it contains.',
      points: [{ label: 'Dubai Duty Free', value: 3 }, { label: 'Carrefour Market', value: 1 }],
      sources: [dubaiDutyFree, dubaiCarrefour],
    },
    rivals: [
      { name: 'Dubai Duty Free', offer: 'Confectionery, electronics, beauty and travel-retail gifts', channel: 'Airport shops and counters in all three DXB terminals', scope: 'Dubai International Airport', source: dubaiDutyFree },
      { name: 'Carrefour Market', offer: 'Fresh groceries and travel essentials', channel: 'Terminal 3 arrivals shop', scope: 'Dubai International Airport, Terminal 3 arrivals', source: dubaiCarrefour },
    ],
    opportunity: {
      hypothesis: 'Recently arrived travellers may pre-order a small snack and arrival-essentials bundle for quick collection near their accommodation.',
      test: 'With a licensed hotel or shop near DXB, offer one fixed bundle alongside individually priced items in four matched arrival windows. Compare paid orders per offer, collection time and margin after staffing.',
    },
  },
  shanghai: {
    focus: 'Visitor gifts on Nanjing Road',
    demand: {
      title: 'Inbound tourist trips to Shanghai',
      unit: 'million trips',
      period: 'Calendar years 2023–2025',
      scope: 'Shanghai municipality, inbound tourism',
      note: 'Trips include repeat visits. Separately, Huangpu’s 2025 budget estimated 300,000–400,000 daily passes on the Nanjing Road pedestrian street. People can pass twice. Count potential buyers at one shop.',
      points: [{ label: '2023', value: 3.6446 }, { label: '2024', value: 6.7059 }, { label: '2025', value: 9.3602 }],
      sources: [shanghaiYearbook, shanghai2025,
        { title: 'Huangpu Commerce Commission · 2025 pedestrian street estimate, p. 27', url: 'https://www.shhuangpu.gov.cn/uploadfile/376a6c21-90fb-41d9-9669-73d25ba581a0/%E4%B8%8A%E6%B5%B7%E5%B8%82%E9%BB%84%E6%B5%A6%E5%8C%BA%E5%95%86%E5%8A%A1%E5%A7%94%E5%91%98%E4%BC%9A2025%E5%B9%B4%E5%BA%A6%E9%83%A8%E9%97%A8%E9%A2%84%E7%AE%97%E5%85%AC%E5%BC%80.pdf#page=27' },
      ],
    },
    spending: {
      title: 'Shanghai international tourism receipts',
      unit: 'US$ billion',
      period: 'Calendar years 2023–2025, current prices',
      scope: 'Shanghai municipality, published international tourism receipts',
      note: 'Receipts include services such as accommodation and dining as well as retail. Exchange rates and visitors’ mix can affect the US-dollar totals.',
      points: [{ label: '2023', value: 6.187 }, { label: '2024', value: 11.092 }, { label: '2025', value: 14.835 }],
      sources: [shanghaiYearbook, shanghai2025],
    },
    competition: {
      title: 'Butterfly crackers on Nanjing Road',
      unit: 'CNY per bag, approximate',
      period: 'Shanghai city guide, April 16, 2026',
      scope: 'Two bakeries on East and West Nanjing Road. Bag weights were not published.',
      note: 'Check weight and price in person before comparing value. Shanghai had over 2,700 registered tax-refund shops by September 2026. Bakery participation is unconfirmed.',
      points: [{ label: 'Park Hotel', value: 30 }, { label: 'Harbin Food Factory', value: 50 }],
      sources: [
        shanghaiBakery,
        { title: 'Shanghai Municipal Tax Service · January–September 2026 refund release', url: 'https://shanghai.chinatax.gov.cn/zzzb/xxgk/202610/t481715.html' },
      ],
    },
    rivals: [
      { name: 'Park Hotel', offer: 'Butterfly crackers by the bag.', channel: '170 West Nanjing Road', scope: 'Shanghai', source: shanghaiBakery },
      { name: 'Harbin Food Factory', offer: 'Butterfly crackers by the bag.', channel: '536 East Nanjing Road', scope: 'Shanghai', source: shanghaiBakery },
      { name: 'Lao Xiang Zhai', offer: 'About CNY 110–130 per 500 g, sold by weight.', channel: '720 East Nanjing Road', scope: 'Shanghai', source: shanghaiBakery },
      { name: 'New World Daimaru', offer: 'Department store with a VAT refund counter.', channel: '228 East Nanjing Road', scope: 'Huangpu', source: { title: 'Shanghai Municipal Tax Service · Designated refund counters', url: 'https://english.shanghai.gov.cn/en-TaxRefundandDutyFree/20261029/072dd12ff3b545dfb530a19fd8ecded5.html' } },
      { name: 'Shanghai No. 1 Department Store', offer: 'Departure tax-refund service.', channel: 'East Nanjing Road', scope: 'Huangpu', source: { title: 'Shanghai Municipal Government · Nanjing Road refund participants', url: 'https://english.shanghai.gov.cn/en-TaxRefundandDutyFree/20250513/733df210f2ab4b728dcdaa5d67babddc.html' } },
    ],
    opportunity: {
      hypothesis: 'A bilingual card may help visitors choose a bag of butterfly crackers on East Nanjing Road.',
      test: 'At one licensed shop, alternate bilingual and standard cards in four matched sales windows. Keep the bag, weight and final price fixed. Count paid baskets per visitor approached and checkout questions.',
    },
  },
  seoul: {
    focus: 'Beauty retail in Myeongdong',
    demand: {
      title: 'Estimated international visits to Seoul',
      unit: 'million visits',
      period: 'January–September 2025 and 2026',
      scope: 'Seoul Metropolitan Government estimate based on Korea Tourism Organization arrivals and the 2025 International Visitor Survey',
      note: 'The city applies a Seoul visit rate of 76.8% to arrival figures. Measure footfall separately at individual shops.',
      points: [{ label: 'Jan–Sep 2025', value: 10.82 }, { label: 'Jan–Sep 2026', value: 13.14 }],
      sources: [seoul],
    },
    spending: {
      title: 'International visitor credit card spending in Seoul',
      unit: 'KRW trillion',
      period: 'January–September 2025 and 2026, current prices',
      scope: 'Spending classified to Seoul by Korea Tourism Data Lab, based on Shinhan Card data',
      note: 'This card-based estimate covers multiple spending categories. Check cash and store-level sales separately in Myeongdong.',
      points: [{ label: 'Jan–Sep 2025', value: 5.6071 }, { label: 'Jan–Sep 2026', value: 8.8435 }],
      sources: [seoul],
    },
    competition: {
      title: 'One skincare product, two bottle sizes',
      unit: 'KRW per bottle',
      period: 'Korean online prices checked December 14, 2026',
      scope: 'SKIN1004 Madagascar Centella Ampoule. Confirm price, stock and pickup at the Myeongdong shop.',
      note: 'The 55 mL bottle costs KRW 8,000 less upfront. The 100 mL bottle costs 20.6% less per mL (KRW 260 vs 327). Cosmetics made up 28% of surveyed Myeongdong tenants in early 2025.',
      points: [{ label: '55 mL bottle', value: 18_000 }, { label: '100 mL bottle', value: 26_000 }],
      sources: [
        { title: 'SKIN1004 Korea · 55 mL ampoule', url: 'https://www.skin1004korea.com/product/detail.html?product_no=276' },
        { title: 'SKIN1004 Korea · 100 mL ampoule', url: 'https://www.skin1004korea.com/product/detail.html?product_no=275' },
        { title: 'Cushman & Wakefield · 2025 Seoul High Street Retail, Myeongdong tenant mix', url: 'https://assets.cushmanwakefield.com/-/media/cw/apac/south-korea/insights/research/2025-seoul-high-street-report_eng.pdf?rev=a8ee7bc9bf144bd7992f2e6fb2b0363a#page=11' },
      ],
    },
    rivals: [
      { name: 'SKIN1004 Myeongdong', offer: 'Skincare brand flagship.', channel: '29 Myeongdong 6-gil', scope: 'Jung-gu, Seoul', source: { title: 'SKIN1004 · Myeongdong flagship', url: 'https://www.skin1004.com/pages/flagship-store' } },
      { name: 'Lotte Duty Free Myeongdong', offer: 'Duty-free beauty, fashion and accessories', channel: 'Myeongdong department-store flagship, floors 9–12', scope: 'Jung-gu, Seoul', source: { title: 'Visit Seoul · Lotte Duty Free main store', url: 'https://english.visitseoul.net/area/LotteDutyFreeShop/ENP000217' } },
      { name: 'Olive Young Myeongdong Town', offer: 'Korean skincare, cosmetics and themed beauty sampling', channel: 'Flagship at 53 Myeongdong-gil', scope: 'Jung-gu, Seoul', source: { title: 'Visit Seoul · Olive Young Myeongdong flagship', url: 'https://english.visitseoul.net/attractions/Olive-Young-Lifestyle-Experience-Center/ENP012015' } },
    ],
    opportunity: {
      hypothesis: 'Myeongdong shoppers may prefer the smaller bottle for its lower upfront cost.',
      test: 'At one shop, alternate 55 mL and 100 mL offers in four matched windows. Show the shelf price and cost per mL for each. Compare paid purchases and margin per shopper offered each size.',
    },
  },
  tokyo: {
    focus: 'Visitor gifts near Shinjuku Station',
    demand: {
      title: 'International visitor trips to Tokyo',
      unit: 'million trips',
      period: 'Calendar years 2024 and 2025',
      scope: 'Tokyo Metropolis, visitors residing outside Japan',
      note: 'These are survey-based metropolitan trip estimates. They include different reasons for visiting. Measure footfall separately at Shinjuku Station.',
      points: [{ label: '2024', value: 24.786 }, { label: '2025', value: 28.654 }],
      sources: [tokyo2024, tokyo2025],
    },
    spending: {
      title: 'International visitor spending in Tokyo',
      unit: 'JPY billion',
      period: 'Calendar years 2024 and 2025, current prices',
      scope: 'Spending within Tokyo Metropolis by visitors residing outside Japan',
      note: 'The Tokyo survey estimates visitor spending across shopping and other categories such as accommodation and transport. This is metropolitan spending with no store-level breakdown.',
      points: [{ label: '2024', value: 3962.487 }, { label: '2025', value: 4553.389 }],
      sources: [tokyo2024, tokyo2025],
    },
    competition: {
      title: 'Shinjuku confectionery gift boxes',
      unit: 'JPY per 12-piece box',
      period: 'Online prices checked December 14, 2026',
      scope: 'Two brands in the Isetan Shinjuku gift guide, tax included, delivery excluded',
      note: 'The April guide listed Enkaten at JPY 4,212. The online listing now shows JPY 4,472. Confirm stock, price and remaining shelf life at the counter. Box weights may differ.',
      points: [{ label: 'CONGALI Bunmeido', value: 3_240 }, { label: 'Enkaten', value: 4_472 }],
      sources: [
        castella, mooncakes,
        { title: 'Isetan Shinjuku · Local gift guide, April 22, 2026', url: 'https://www.mistore.jp/shopping/feature/foods_f2/teppanmiyage_wagashi_f.html' },
      ],
    },
    rivals: [
      { name: 'CONGALI Bunmeido', offer: '12 mini castella cakes, six honey and six maple.', channel: 'Isetan online and B1', scope: 'Shinjuku', source: castella },
      { name: 'Enkaten', offer: '12 small mooncakes with six fillings.', channel: 'Isetan online and B1', scope: 'Shinjuku', source: mooncakes },
      { name: 'Isetan Shinjuku', offer: 'Food hall and visitor services.', channel: 'Main building', scope: 'Shinjuku ward', source: { title: 'Isetan Mitsukoshi · Isetan Shinjuku guide', url: 'https://cp.mistore.jp/global/en/shinjuku.html' } },
      { name: 'Shinjuku Takashimaya', offer: 'Department store with a tax-free counter.', channel: 'South of the station', scope: 'Shibuya ward', source: { title: 'Takashimaya · Shinjuku hours and services', url: 'https://www.takashimaya.co.jp/shinjuku/businesshours/' } },
    ],
    opportunity: {
      hypothesis: 'A translated ingredient card may help visitors choose a boxed gift near Shinjuku Station.',
      test: 'Show the same box with standard information or an added translation. Alternate four one-hour slots at one shop. Keep price and pickup fixed. Count purchases per shopper and questions at checkout.',
    },
  },
} satisfies Partial<Record<ReleasedCityId, MarketSignals>>;
