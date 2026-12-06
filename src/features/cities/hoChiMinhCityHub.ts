import { malaysianIndustrySections } from './asiaIndustrySections.ts';
import type { CityHubContent, CityHubSource } from './cityHubTypes.ts';

const merger: CityHubSource = {
  title: 'Resolution 202/2025/QH15, provincial reorganization, Article 1', publisher: 'National Assembly of Viet Nam',
  url: 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/6/202qh.signed.pdf#page=3',
};
const investmentHub: CityHubSource = {
  title: 'Ho Chi Minh City Investment Hub, expanded city profile', publisher: 'Ho Chi Minh City Investment Hub',
  url: 'https://investhub.hochiminhcity.gov.vn/en/about',
};
const statisticsReport = 'https://thongke.cesti.gov.vn/images/Ket_qua_thong_ke/2026-01-Thong-ke-KTXH-2025/Thong-cao-bao-chi-TPHCM-2025.pdf';
const tradeReport: CityHubSource = {
  title: '2025 city socioeconomic release, trade and services, p. 5', publisher: 'Ho Chi Minh City Statistics Office',
  url: statisticsReport + '#page=5',
};
const invoices: CityHubSource = {
  title: 'Tax authority guidance on Decree 254/2026 and electronic invoices', publisher: 'Viet Nam Government Portal',
  url: 'https://xaydungchinhsach.chinhphu.vn/nhung-diem-moi-cua-nghi-dinh-254-2026-nd-cp-va-thong-tu-91-2026-tt-btc-ve-hoa-don-dien-tu-chung-tu-dien-tu-119260717143502375.htm',
};
const kiotViet: CityHubSource = {
  title: 'Retail software plans and electronic-invoice features', publisher: 'KiotViet',
  url: 'https://www.kiotviet.vn/phi-dich-vu',
};
const wageDecree: CityHubSource = {
  title: 'Decree 293/2025, minimum pay tables and locality appendix', publisher: 'Viet Nam Government Portal',
  url: 'https://xaydungchinhsach.chinhphu.vn/nghi-dinh-so-293-2025-nd-cp-quy-dinh-muc-luong-toi-thieu-doi-voi-nguoi-lao-dong-lam-viec-theo-hop-dong-lao-dong-119251110172808433.htm',
};
const grab: CityHubSource = {
  title: 'GrabFood merchant signup, package fee and service commission', publisher: 'Grab Vietnam',
  url: 'https://www.grab.com/vn/en/merchant/',
};

const localSectionNames: Readonly<Record<string, string>> = {
  G: 'Wholesale and retail trade',
  L: 'Finance, banking and insurance',
  P: 'Public administration, defence and compulsory social security',
  V: 'International and extraterritorial organizations',
};

export const hoChiMinhCityHub: CityHubContent = {
  id: 'ho-chi-minh-city',
  name: 'Ho Chi Minh City',
  heading: 'Ho Chi Minh City market-entry guide',
  description: 'Compare invoice software for shops, neighborhood groceries and a weekday meal service. Pick one offer to test in the expanded city.',
  boundary: 'Ho Chi Minh City was expanded in 2025 to include the former Bình Dương and Bà Rịa–Vũng Tàu provinces. Citywide figures span the expanded municipality. Check the current ward, commune or special zone for your actual address.',
  overview: [
    {
      title: 'The expanded city boundary',
      reading: 'The merger resolution records 6,772.59 km² and a population base of 14,002,598 people for the enlarged city.',
      scope: 'Ho Chi Minh City after the provincial merger', period: 'June 2025 administrative reorganization',
      limit: 'These are the reorganization figures. Estimate the people you can actually serve around the selected address.',
      sources: [merger, investmentHub],
    },
    {
      title: 'Output and real growth after the merger',
      reading: 'The Investment Hub reports more than US$123 billion in 2025 GRDP. The City Statistics Office reports estimated all-sector real growth of 7.53%, or 8.03% when oil and gas are excluded.',
      scope: 'Expanded Ho Chi Minh City, published USD output and annual real growth', period: '2025',
      limit: 'Read the published currency value and each growth series on their own terms. City output measures production across the municipality.',
      sources: [investmentHub, {
        title: '2025 city socioeconomic release, GRDP, p. 2', publisher: 'Ho Chi Minh City Statistics Office',
        url: statisticsReport + '#page=2',
      }],
    },
  ],
  industries: {
    heading: 'Viet Nam industry directory', classification: 'VSIC 2025 · 22 top-level sections',
    scope: 'These shortened labels follow Decision 36/2025/QĐ-TTg, effective November 15, 2025. Use the official appendix for the specific activity code and check the industry definitions in historical statistics.',
    categories: malaysianIndustrySections.map(({ code, name }) => ({ code, name: localSectionNames[code] ?? name })),
    source: {
      title: 'Decision 36/2025/QĐ-TTg and VSIC 2025 appendices', publisher: 'Government of Viet Nam',
      url: 'https://chinhphu.vn/?classid=1&docid=215475&pageid=27160&typegroupid=5',
    },
    directory: {
      title: 'Open the official VSIC 2025 activity codes',
      url: 'https://www.nso.gov.vn/wp-content/uploads/2025/12/36_2025_qd-ttg_29092025_1-signed-1.pdf',
    },
  },
  priorities: [
    {
      id: 'digital-services',
      title: 'Invoice tools for small shops',
      scope: 'Help owners of one- or two-outlet retailers reconcile a shift and prepare an invoice handoff.',
      demand: {
        title: 'Find shops with an invoicing workflow problem',
        reading: 'Official July 2026 guidance says individual and household businesses above ₫1 billion in annual revenue must use an applicable tax-authority-coded or connected cash-register e-invoice route. Ask store owners where that process still takes manual work.',
        scope: 'Viet Nam, specified individual and household businesses', period: 'Decree 254/2026 and July 2026 tax authority guidance',
        limit: 'Revenue is one trigger and other cases apply. Verify each business type and its current invoicing route before treating it as a likely buyer.',
        sources: [invoices],
      },
      competition: {
        title: 'Compare the existing point of sale',
        reading: 'KiotViet already offers retail checkout with electronic invoices and VietQR in its plan material. Ask buyers whether their current tool covers invoice corrections and end-of-day reconciliation.',
        scope: 'Viet Nam, one vendor’s available retail product', period: 'Provider page checked December 2026',
        limit: 'The feature list shows an available alternative. Compare its actual workflow with the buyer’s spreadsheet, accountant and current cash register.',
        sources: [kiotViet],
      },
      cost: {
        title: 'Benchmark the shop’s software spend',
        reading: 'KiotViet’s retail support plan is listed at ₫270,000 per branch per month. Quote integration, onboarding and ongoing support for your pilot separately.',
        scope: 'Viet Nam, provider list price in VND per branch per month', period: 'Provider page checked December 2026',
        limit: 'Check the billing term, included invoices, equipment and provider charges on the actual quote.',
        sources: [kiotViet],
      },
      rules: {
        title: 'Test with sample data first',
        reading: 'Start with synthetic orders and invoice records. Check the merchant’s tax workflow and obligations under Viet Nam’s Personal Data Protection Law before receiving actual customer records.',
        scope: 'Viet Nam, invoicing and personal data requirements', period: 'Law 91/2025/QH15 effective January 1, 2026; 2026 invoicing guidance',
        limit: 'Before a live pilot, confirm processing roles, the purpose of each field and the applicable registration or permissions for your service.',
        sources: [invoices, {
          title: 'Personal Data Protection Law 91/2025/QH15', publisher: 'Government of Viet Nam',
          url: 'https://chinhphu.vn/?docid=214590&pageid=27160',
        }],
      },
      test: 'Time two shift closes and an invoice correction in a demo with synthetic transactions. Compare manual steps and unresolved errors, then offer one priced onboarding pilot to the shop owner.',
      links: [{ title: 'Check the foreign-invested services launch route', url: '/#/city/ho-chi-minh-city/launch-path' }],
    },
    {
      id: 'retail',
      title: 'Neighborhood groceries',
      scope: 'Test a small essentials basket for residents in one ward before committing to a shop.',
      demand: {
        title: 'Retail goods sales were higher',
        reading: 'The City Statistics Office estimates 2025 retail goods sales at ₫997.126 trillion, up 15.8% from 2024.',
        scope: 'Expanded Ho Chi Minh City, estimated current VND goods sales', period: '2025, December 30 statistical release',
        limit: 'This broad nominal sales figure covers many goods. Compare actual prices, stockouts and repeat purchases for the selected basket and ward.',
        sources: [tradeReport],
      },
      competition: {
        title: 'Check a grocery chain and nearby independents',
        reading: 'Saigon Co.op’s May 2026 launch included its updated Co.op Food format in Ho Chi Minh City. Its announcement names activity in Thủ Đức and Tân Thới Hiệp wards.',
        scope: 'Named retailer and Ho Chi Minh City ward examples', period: 'May 2026 provider announcement',
        limit: 'The chain’s announcement describes its own stores. Compare the exact basket, prices and hours at shops within your pickup area.',
        sources: [{
          title: 'Co.op Food announces its updated store format', publisher: 'Saigon Co.op',
          url: 'https://saigonco-op.com.vn/tin-tuc/tin-he-thong/co-op-food/co-op-food-buoc-vao-cuoc-dua-trai-nghiem-trong-thi-truong-ban-le-tien-loi',
        }],
      },
      cost: {
        title: 'Budget wages using the worksite',
        reading: 'Monthly floors are ₫5,310,000 in Region I, ₫4,730,000 in Region II and ₫4,140,000 in Region III. Sài Gòn ward is Region I and Cần Giờ commune is Region II.',
        scope: 'Expanded Ho Chi Minh City, VND per month for covered employment contracts', period: 'Decree 293/2025, effective January 1, 2026',
        limit: 'Find the worksite in the decree’s appendix and check the hourly floor for hourly pay. Budget statutory charges, actual wages, rent and spoilage separately.',
        sources: [wageDecree],
      },
      rules: {
        title: 'Verify the retail operator and site',
        reading: 'Confirm the current ward and permitted use of the shop. A foreign-invested retailer should check the business-license and outlet-license requirements under Decree 09/2018.',
        scope: 'Ho Chi Minh City premises and Viet Nam foreign-invested retail licensing', period: 'Post-merger administration and Decree 09/2018',
        limit: 'The licensing result depends on the operator, activity and outlet. Confirm the current route before signing a lease or holding stock.',
        sources: [merger, {
          title: 'Decree 09/2018, foreign-invested goods trading and retail outlets', publisher: 'Viet Nam Official Gazette',
          url: 'https://congbao.chinhphu.vn/tai-ve-van-ban-so-09-2018-nd-cp-25619-20883?format=pdf#page=5',
        }],
      },
      test: 'Price the same staples at three nearby sellers. Once the format is cleared, sell a capped basket in two pickup windows. Track first and repeat orders, refunds, shrinkage and contribution before buying more inventory.',
    },
    {
      id: 'food-service',
      title: 'Weekday meals',
      scope: 'Test one lunchtime menu in a single pickup or delivery zone using a compliant kitchen.',
      demand: {
        title: 'Food-service revenue is reported separately',
        reading: 'The City Statistics Office estimates ₫196.776 trillion in 2025 food-service revenue, up 24.6% from 2024.',
        scope: 'Expanded Ho Chi Minh City, estimated current VND food-service revenue', period: '2025, December 30 statistical release',
        limit: 'This line excludes accommodation revenue and includes many types of meals and venues. Check paid demand for your own lunchtime window.',
        sources: [tradeReport],
      },
      competition: {
        title: 'Compare meals available to one address',
        reading: 'GrabFood offers a delivery marketplace for participating merchants. Compare the pickup and delivered totals for three similar meals during lunch in the intended ward.',
        scope: 'One delivery channel operating in Ho Chi Minh City', period: 'Provider page checked December 2026',
        limit: 'Menus, availability, delivery costs and promotions can differ by address and time. Record when and where each offer was checked.',
        sources: [grab],
      },
      cost: {
        title: 'Price the channel and the portions separately',
        reading: 'Grab’s public signup page lists a ₫1.2 million New Merchant Package for new GrabFood merchants in Ho Chi Minh City and Hanoi. Check the applicable service commission in the merchant agreement.',
        scope: 'Provider signup fee in VND for the stated markets', period: 'Provider page checked December 2026',
        limit: 'Confirm that the package applies to the exact address. Add kitchen time, ingredients, packaging, waste and channel charges to the menu budget.',
        sources: [grab, {
          title: 'Grab merchant terms and conditions', publisher: 'Grab Vietnam',
          url: 'https://www.grab.com/vn/en/terms-policies/merchant-terms-and-conditions/',
        }],
      },
      rules: {
        title: 'Check the city’s food safety certificate procedure',
        reading: 'City Decision 4697/QĐ-UBND lists procedure 1.013855 for a food safety eligibility certificate for covered food-service and food-production premises.',
        scope: 'Ho Chi Minh City, covered food premises under the published procedure', period: 'August 1, 2026 through February 28, 2027',
        limit: 'Confirm the procedure in effect on your launch date and whether the specific operator and kitchen need certification. Verify how a shared-kitchen arrangement is covered.',
        sources: [{
          title: 'City Decision 4697/QĐ-UBND, food safety and nutrition procedures', publisher: 'Ho Chi Minh City Official Gazette',
          url: 'https://congbao.hochiminhcity.gov.vn/tin-tuc-tong-hop/uy-ban-nhan-dan-thanh-pho-ho-chi-minh-ban-hanh-quyet-%C4%91inh-so-4697-q%C4%91-ubnd-ve-cong-bo-danh-muc-thu-tuc-hanh-chinh-%C4%91uoc-sua-%C4%91oi-bo-sung-linh-vuc-an-toan-thuc-pham-va-dinh-duong',
        }],
      },
      test: 'Once the kitchen and operator are cleared, run two small prepaid lunch batches at the same location. Record paid portions, pickup timing, repeat orders and waste. Compare actual contribution with your starting margin target.',
    },
  ],
  phases: [
    { day: 30, title: 'Choose the exact market and buyer', action: 'Pick a current ward or commune, one customer and one offer. Compare three priced alternatives and note the times and addresses where buyers can reach them.', outcome: 'One bounded test area and three comparable buyer choices.' },
    { day: 60, title: 'Check the operating rules and run one small test', action: 'Confirm the activity, site and approvals. Get written operating quotes, record the rules that apply to the address and collect paid or written pilot commitments.', outcome: 'One appropriately scoped pilot with a cost ceiling and dated results.' },
    { day: 90, title: 'Decide from repeat buyers and margin', action: 'Compare observed conversion, repeat orders and contribution with the thresholds you set. Repeat, revise or stop before extending a lease or adding staff.', outcome: 'A documented decision supported by a measured result and an explicit next cost.' },
  ],
  links: [
    { title: 'Check the detailed Ho Chi Minh City launch route', url: '/#/city/ho-chi-minh-city/launch-path' },
    { title: 'Open Ho Chi Minh City’s globe guide', url: '/#/city/ho-chi-minh-city' },
    { title: 'Explore Ho Chi Minh City Investment Hub', url: 'https://investhub.hochiminhcity.gov.vn/en/about' },
  ],
};
