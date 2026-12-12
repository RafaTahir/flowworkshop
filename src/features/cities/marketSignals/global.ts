import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import type { MarketSignals } from './types.ts';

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

const capeTownTourism = {
  title: 'Cape Town Tourism · Economic value of tourism, 2024 edition, summary table',
  url: 'https://research.capetown.travel/wp-content/uploads/2025/07/CoCT-EVT-June-2025.pdf#page=3',
};

const mumbaiAnnual2024 = {
  title: 'The Phoenix Mills · Annual Report 2023–24, Phoenix Marketcity Mumbai',
  url: 'https://nsearchives.nseindia.com/annual_reports/AR_25045_PHOENIXLTD_2023_2024_2108202417458.pdf#page=114',
};
const mumbaiInvestor2024 = {
  title: 'The Phoenix Mills · May 2024 investor presentation, Phoenix Marketcity Mumbai',
  url: 'https://www.thephoenixmills.com/InvestorFiles/93872e6c-fa3f-4b68-beee-dd47421b5489.pdf#page=51',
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
      title: 'Lagos household spending by food category',
      unit: 'NGN billion',
      period: '2019 historical baseline, current prices at the time',
      scope: 'Lagos State household survey, selected food categories',
      note: 'The bars compare four reported categories within one survey period. Use this state-level baseline for category context and check current Victoria Island prices in person.',
      points: [
        { label: 'Food away from home', value: 827.218 },
        { label: 'Roots, tubers and plantain', value: 175.796 },
        { label: 'Vegetables', value: 163.458 },
        { label: 'Baked and processed foods', value: 157.405 },
      ],
      sources: [
        { title: 'Nigeria National Bureau of Statistics · 2019 household consumption, Lagos food table', url: 'https://www.nigerianstat.gov.ng/pdfuploads/Consumption%20Expenditure%20Pattern%20in%20Nigeria%202019.pdf#page=120' },
      ],
    },
    competition: {
      title: 'Advertised opening hours at two Oniru grocers',
      unit: 'hours open per day, Monday–Saturday',
      period: 'Operator listings checked December 12, 2026',
      scope: 'Prince Ebeano Oniru and Feebees Oniru, Lagos',
      note: 'Both stores list an 8 a.m. opening. Prince Ebeano lists 9:30 p.m. closing and Feebees 9 p.m. closing. Sunday hours differ. Timing a pickup against these hours can test convenience.',
      points: [{ label: 'Prince Ebeano Oniru', value: 13.5 }, { label: 'Feebees Oniru', value: 13 }],
      sources: [princeOniru, feebeesOniru],
    },
    rivals: [
      { name: 'Prince Ebeano Oniru', offer: 'Supermarket groceries and a late evening closing time', channel: 'Store on T.F. Kuboye Street', scope: 'Oniru, Lagos', source: princeOniru },
      { name: 'Feebees Oniru', offer: 'Fresh food, pantry products and household essentials', channel: 'Store at 28 Chief Yesufu Abiodun Oniru Road', scope: 'Oniru, Victoria Island, Lagos', source: feebeesOniru },
    ],
    opportunity: {
      hypothesis: 'People leaving work around Oniru may pre-order an evening meal kit with vegetables and plantain for a single pickup.',
      test: 'Record current shelf prices at both stores. With one licensed seller, offer a kit and the same ingredients individually across four matched evening windows. Track paid orders per offer, pickups and margin after packaging.',
    },
  },
  nairobi: {
    focus: 'Grocery pickup in Westlands',
    demand: {
      title: 'Where Nairobi households bought fresh fruit',
      unit: '% of surveyed fruit-buying households', scaleMax: 100,
      period: 'July 2015 historical survey',
      scope: 'Nairobi City County, citywide survey of 1,434 households',
      note: 'Fruit buyers could name several usual outlets. These selected responses show which channels to revisit when testing a Westlands pickup point today.',
      points: [{ label: 'Small shops', value: 39.4 }, { label: 'Street traders', value: 26.2 }, { label: 'Kiosks', value: 23.5 }, { label: 'Formal markets', value: 21.4 }, { label: 'Supermarkets', value: 8.6 }],
      sources: [
        { title: 'University of Nairobi and Hungry Cities Partnership · Household food purchases, table 9', url: 'https://hungrycities.net/wp-content/uploads/2018/07/HCP11.pdf#page=40' },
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
    competition: {
      title: 'Retail-space occupancy in Westlands',
      unit: 'percent occupancy', scaleMax: 100,
      period: 'Third quarters of 2025 and 2026',
      scope: 'Westlands retail properties covered by Cytonn Research',
      note: 'The same report publishes both quarters of the Westlands retail submarket. The published occupancy figures give context for finding retail premises. It does not count grocers or measure pickup demand.',
      points: [{ label: 'Q3 2025', value: 82.2 }, { label: 'Q3 2026', value: 84.7 }],
      sources: [
        { title: 'Cytonn Research · Q3 2026 Markets Review, retail submarket table', url: 'https://cytonnreport.com/research/cytonn-q3-2026' },
      ],
    },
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
    focus: 'Weekday hotel stays in central Cape Town',
    demand: {
      title: 'Overseas overnight visits to Cape Town',
      unit: 'overnight visits',
      period: 'Calendar years 2023 and 2024, same report edition',
      scope: 'City of Cape Town, overseas tourists who stay overnight',
      note: 'Cape Town Tourism’s study models city volumes from South African Tourism data and local evidence. The series covers all reasons for travel, including leisure and business.',
      points: [{ label: '2023', value: 1238567 }, { label: '2024', value: 1315663 }],
      sources: [capeTownTourism],
    },
    spending: {
      title: 'Direct overseas tourist spending in Cape Town',
      unit: 'ZAR billion',
      period: 'Calendar years 2023 and 2024, current prices, same report edition',
      scope: 'City of Cape Town, estimated direct spending by overseas overnight tourists',
      note: 'The study models spending across a whole visit. The published city total combines shopping, food, accommodation and other categories.',
      points: [{ label: '2023', value: 17.1 }, { label: '2024', value: 16.4 }],
      sources: [capeTownTourism],
    },
    competition: {
      title: 'Room capacity at two central Cape Town hotels',
      unit: 'hotel rooms',
      period: 'Operator listings checked December 2026',
      scope: 'Two named hotels in the central business district',
      note: 'Published property capacity gives the scale of these two operators. Ask each property about actual room availability and breakfast hours for the test dates.',
      points: [{ label: 'Holiday Inn Express', value: 171 }, { label: 'ONOMO Inn on the Square', value: 165 }],
      sources: [
        { title: 'IHG · Cape Town City Centre property details', url: 'https://www.ihg.com/holidayinnexpress/hotels/us/en/cape-town/cptst/hoteldetail/amenities' },
        { title: 'ONOMO Hotels · Inn on the Square property details', url: 'https://www.onomohotels.com/en/hotel/onomo-hotel-cape-town-inn-on-the-square/' },
      ],
    },
    rivals: [
      { name: 'Holiday Inn Express Cape Town City Centre', offer: 'City-centre rooms, breakfast and meeting rooms', channel: 'Direct hotel booking', scope: 'Cape Town central business district', source: { title: 'IHG · Cape Town City Centre property', url: 'https://www.ihg.com/holidayinnexpress/hotels/us/en/cape-town/cptst/hoteldetail' } },
      { name: 'ONOMO Hotel Inn on the Square', offer: 'Hotel rooms, meeting facilities and an on-site restaurant', channel: 'Direct hotel booking', scope: 'Greenmarket Square, Cape Town', source: { title: 'ONOMO Hotels · Inn on the Square property', url: 'https://www.onomohotels.com/en/hotel/onomo-hotel-cape-town-inn-on-the-square/' } },
    ],
    opportunity: {
      hypothesis: 'Independent weekday travellers leaving before regular breakfast service may pay for a central room with an early takeaway breakfast.',
      test: 'With an existing lodging operator, alternate the normal room and the breakfast bundle over two matched workweeks. Compare paid bookings per qualified inquiry, fulfilled early pickups and contribution margin.',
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
      title: 'Trading occupancy at Phoenix Marketcity Mumbai',
      unit: '% average trading occupancy', scaleMax: 100,
      period: 'Financial years ending March 2023–2026',
      scope: 'Phoenix Marketcity Mumbai, Kurla, whole mall',
      note: 'The owner publishes average trading occupancy as a supply proxy for space in use. The mall’s total covers every retail category.',
      points: [{ label: 'FY 2022–23', value: 88 }, { label: 'FY 2023–24', value: 92 }, { label: 'FY 2024–25', value: 95 }, { label: 'FY 2025–26', value: 92 }],
      sources: [mumbaiInvestor2024, mumbaiInvestor2026],
    },
    rivals: [
      { name: 'Starbucks Phoenix Marketcity', offer: 'Coffee, tea and café snacks', channel: 'Dine-in, takeaway and delivery from unit F44', scope: 'Phoenix Marketcity, Kurla West, Mumbai', source: { title: 'Tata Starbucks · Phoenix Marketcity branch', url: 'https://stores.starbucks.in/store-pages/starbucks-mumbai-24/' } },
      { name: 'Theobroma Phoenix Marketcity', offer: 'Brownies, cakes and other bakery items', channel: 'Mall bakery counter', scope: 'Phoenix Marketcity, Kurla West, Mumbai', source: { title: 'Phoenix Marketcity Mumbai · Theobroma listing', url: 'https://www.phoenixmarketcitymumbai.com/dines/theobroma' } },
    ],
    opportunity: {
      hypothesis: 'Kurla mall shoppers with a short lunch break may pre-order a fixed drink and bakery snack for quick counter pickup.',
      test: 'Through a licensed stall, offer a two-item bundle and an à la carte option in four matched lunch windows. Track paid orders per shopper offered the product, median pickup time and margin after packaging.',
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
      title: 'Dubai Duty Free annual retail sales',
      unit: 'AED billion',
      period: 'Calendar years 2024 and 2025, current prices',
      scope: 'Dubai Duty Free operations across DXB and Dubai World Central (DWC)',
      note: 'This retailer’s turnover covers both airports and its product mix. It is a proxy for airport retail receipts with narrower scope than Dubai visitor spending.',
      points: [{ label: '2024', value: 7.901 }, { label: '2025', value: 8.68 }],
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
    focus: 'Visitor retail on East Nanjing Road',
    demand: {
      title: 'Inbound tourist trips to Shanghai',
      unit: 'million trips',
      period: 'Calendar years 2023–2025',
      scope: 'Shanghai municipality, inbound tourism',
      note: 'Municipal trip counts include repeat visits. District and store footfall require a separate count.',
      points: [{ label: '2023', value: 3.6446 }, { label: '2024', value: 6.7059 }, { label: '2025', value: 9.3602 }],
      sources: [shanghaiYearbook, shanghai2025],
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
      title: 'Registered departure tax-refund stores',
      unit: 'stores, reported lower bounds',
      period: 'December 2025 to September 2026 published milestones',
      scope: 'Retailers registered for departure tax refunds across Shanghai municipality',
      note: 'The tax authority reported more than 1,800, 2,400 and 2,700 stores, respectively. Registration measures coverage of the scheme citywide, and each district has its own mix of participating stores.',
      points: [{ label: 'Dec 2025', value: 1800 }, { label: 'Jun 2026', value: 2400 }, { label: 'Sep 2026', value: 2700 }],
      sources: [
        { title: 'Shanghai Municipal Tax Service · 2025 departure refund release', url: 'https://shanghai.chinatax.gov.cn/xwdt/tpxw/202602/t479280.html' },
        { title: 'Shanghai Municipal Tax Service · First half of 2026 refund release', url: 'https://shanghai.chinatax.gov.cn/tax/xwdt/swxw/202607/t480904.html' },
        { title: 'Shanghai Municipal Tax Service · January–September 2026 refund release', url: 'https://shanghai.chinatax.gov.cn/zzzb/xxgk/202610/t481715.html' },
      ],
    },
    rivals: [
      { name: 'New World Daimaru', offer: 'Department-store shopping and a dedicated departure VAT-refund counter', channel: 'Physical department store at 228 East Nanjing Road', scope: 'Huangpu district, Shanghai', source: { title: 'Shanghai Municipal Tax Service · Designated refund counters', url: 'https://english.shanghai.gov.cn/en-TaxRefundandDutyFree/20261029/072dd12ff3b545dfb530a19fd8ecded5.html' } },
      { name: 'Shanghai No. 1 Department Store', offer: 'Department-store retail with departure tax-refund service', channel: 'Physical department store on East Nanjing Road', scope: 'Huangpu district, Shanghai', source: { title: 'Shanghai Municipal Government · Nanjing Road refund participants', url: 'https://english.shanghai.gov.cn/en-TaxRefundandDutyFree/20250513/733df210f2ab4b728dcdaa5d67babddc.html' } },
    ],
    opportunity: {
      hypothesis: 'Visitors on East Nanjing Road may respond to a small gift assortment with multilingual product information and a clear final price.',
      test: 'Run four matched pop-up windows with a licensed seller. Alternate bilingual and standard product cards at the same prices, then count paid baskets per visitor approached and record checkout questions separately.',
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
      title: 'Store categories in Myeongdong',
      unit: '% of observed tenants', scaleMax: 100,
      period: 'First half of 2025',
      scope: 'Cushman & Wakefield Myeongdong commercial district survey, selected categories',
      note: 'Cosmetics were the largest observed tenant category. Each bar is a share of surveyed tenants in the same district and period.',
      points: [{ label: 'Cosmetics', value: 28 }, { label: 'Fashion', value: 21 }, { label: 'Accessories', value: 16 }, { label: 'Food and drink', value: 11 }],
      sources: [
        { title: 'Cushman & Wakefield · 2025 Seoul High Street Retail, Myeongdong tenant mix', url: 'https://assets.cushmanwakefield.com/-/media/cw/apac/south-korea/insights/research/2025-seoul-high-street-report_eng.pdf?rev=a8ee7bc9bf144bd7992f2e6fb2b0363a#page=11' },
      ],
    },
    rivals: [
      { name: 'Lotte Duty Free Myeongdong', offer: 'Duty-free beauty, fashion and accessories', channel: 'Myeongdong department-store flagship, floors 9–12', scope: 'Jung-gu, Seoul', source: { title: 'Visit Seoul · Lotte Duty Free main store', url: 'https://english.visitseoul.net/area/LotteDutyFreeShop/ENP000217' } },
      { name: 'Olive Young Myeongdong Town', offer: 'Korean skincare, cosmetics and themed beauty sampling', channel: 'Flagship at 53 Myeongdong-gil', scope: 'Jung-gu, Seoul', source: { title: 'Visit Seoul · Olive Young Myeongdong flagship', url: 'https://english.visitseoul.net/attractions/Olive-Young-Lifestyle-Experience-Center/ENP012015' } },
    ],
    opportunity: {
      hypothesis: 'Myeongdong visitors may choose a small, clearly priced Korean beauty gift set that is easy to carry and available for immediate collection.',
      test: 'With an ordinary licensed retailer, alternate a travel-size set and single full-size item in matching street-facing windows. Track paid purchases per shopper offered the item, gross margin and collection time.',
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
      title: 'Department stores covered in the Tokyo survey',
      unit: 'department stores',
      period: 'December 2024 and December 2025',
      scope: 'Japan Department Stores Association reporting district for Tokyo’s 23 special wards',
      note: 'Twelve company groups supplied the association’s survey in both months. Coverage is limited to reporting department stores within the district.',
      points: [{ label: 'Dec 2024', value: 22 }, { label: 'Dec 2025', value: 22 }],
      sources: [
        { title: 'Japan Department Stores Association · December 2024 Tokyo report', url: 'https://www.depart.or.jp/store_sale/files/202412tokyopp.pdf#page=1' },
        { title: 'Japan Department Stores Association · December 2025 Tokyo report', url: 'https://www.depart.or.jp/store_sale/files/202512tokyopp.pdf#page=1' },
        { title: 'Japan Department Stores Association · Reporting district definitions', url: 'https://www.depart.or.jp/classification/district.php' },
      ],
    },
    rivals: [
      { name: 'Isetan Shinjuku', offer: 'Department-store retail with a guide to tax-free shopping', channel: 'Station-connected flagship and visitor information online', scope: 'Shinjuku station east-side catchment, Shinjuku ward', source: { title: 'Isetan Mitsukoshi · Isetan Shinjuku guide', url: 'https://cp.mistore.jp/global/en/shinjuku.html' } },
      { name: 'Shinjuku Takashimaya', offer: 'Department-store shopping and a tax-free service counter', channel: 'Department store near the station’s south side', scope: 'Shinjuku station catchment, Shibuya ward', source: { title: 'Takashimaya · Shinjuku hours and services', url: 'https://www.takashimaya.co.jp/shinjuku/businesshours/' } },
    ],
    opportunity: {
      hypothesis: 'Shinjuku Station visitors may value a compact Japanese gift with a translated ingredient or material card and a clearly stated pickup point.',
      test: 'At one permitted shop near the station, alternate two one-hour windows of ordinary product information and translated cards with prices held fixed. Count paid purchases per shopper approached, time to collect and questions at checkout.',
    },
  },
} satisfies Partial<Record<ReleasedCityId, MarketSignals>>;
