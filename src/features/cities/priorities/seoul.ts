import type { CityHubPriority } from '../cityHubTypes.ts';

const visitorSpending = {
  title: 'International visitor spending by industry', publisher: 'Seoul Metropolitan Government',
  url: 'https://english.seoul.go.kr/2026-november-vol-128/',
};

export const seoulPriorities = [
  {
    id: 'digital-services', title: 'Multilingual hotel check-in help',
    scope: 'Seoul · One small hotel and its five most common questions',
    demand: {
      title: 'A reason to ask hotel managers', reading: 'Seoul estimated 13.14 million international visits in nine months. Accommodation accounted for 10.4% of international visitor credit card spending in the city.',
      scope: 'Seoul, international visits and credit card spending', period: 'January to September 2026',
      limit: 'Ask the hotel how often guests need language help and what that costs in staff time.',
      sources: [visitorSpending],
    },
    competition: {
      title: 'Live translation at the front desk', reading: 'Seoul’s 2025 program offered one- to three-star hotels real-time translation devices supporting more than 40 languages. Ask what the hotel already uses for unusual questions.',
      scope: 'Seoul, small and medium-sized tourist hotels', period: 'Program announced June 19, 2025',
      limit: 'The announcement gives no installation count or current funding commitment.',
      sources: [{ title: 'Smart accommodation support program', publisher: 'Seoul Metropolitan Government', url: 'https://english.seoul.go.kr/seoul-launches-smart-accommodation-support-program-for-small-tourist-hotels-to-enhance-services-for-independent-travelers/' }],
    },
    cost: {
      title: 'Allow for the first translation bill', reading: 'NAVER Cloud rounds monthly Papago text translation up to blocks of one million input characters. Its calculator estimates KRW 20,000 before VAT for 500,000 characters.',
      scope: 'South Korea, Papago Text Translation API', period: 'Rates checked December 2026',
      limit: 'Compare that minimum with a one-time translation and human review of five fixed answers.',
      sources: [{ title: 'Korea pricing calculator · AI Services · Papago Translation', publisher: 'NAVER Cloud', url: 'https://www.ncloud.com/charge/calc/ko?category=aiService' }],
    },
    rules: {
      title: 'Keep guest details out of the trial', reading: 'Use anonymous totals. If collecting personal data by consent, explain the purpose, data collected, retention and use period, right to refuse and any consequences of refusal.',
      scope: 'South Korea, consent under the Personal Information Protection Act', period: 'Act in force September 11, 2026',
      limit: 'Check what the hotel and its service providers log automatically.',
      sources: [{ title: 'Personal Information Protection Act, Article 15', publisher: 'Korean Ministry of Government Legislation', url: 'https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1029334879' }],
    },
    test: 'Across four matched shifts, alternate usual check-in and a page where guests choose a language and tap a question. Compare repeat questions and staff minutes per 100 arrivals. Ask the manager to buy a second month.',
  },
  {
    id: 'retail', title: 'Two bottle sizes for one skincare product',
    scope: 'Myeongdong · A skincare counter offering 55 mL and 100 mL bottles',
    demand: {
      title: 'Visitor traffic in Myeongdong', reading: 'Seoul estimated 100,910 foreign visitor movements a day in the area on average. They accounted for 47.1% of measured foot traffic.',
      scope: 'Myeongdong area, Seoul, mobile network estimates', period: '2025, published July 2026',
      limit: 'People can visit repeatedly. Count actual shoppers who see each offer.',
      sources: [{ title: 'Foot traffic at 16 Seoul attractions', publisher: 'Seoul Metropolitan Government', url: 'https://english.seoul.go.kr/from-k-culture-to-k-hiking-foreign-tourists-venture-beyond-seouls-top-attractions/' }],
    },
    competition: {
      title: 'Try before buying', reading: 'Olive Young’s Myeongdong flagship lets shoppers try products across 14 themed zones. Compare how quickly someone can find the same product in two sizes.',
      scope: 'Olive Young flagship, Myeongdong, Seoul', period: 'Listing updated November 24, 2026',
      limit: 'The listing gives no purchase rate after sampling.',
      sources: [{ title: 'Olive Young Myeongdong flagship', publisher: 'Visit Seoul', url: 'https://english.visitseoul.net/attractions/Olive-Young-Lifestyle-Experience-Center/ENP012015' }],
    },
    cost: {
      title: 'Two sample bottles for KRW 44,000', reading: 'SKIN1004 lists its Madagascar Centella Ampoule at KRW 18,000 for 55 mL and KRW 26,000 for 100 mL. The smaller bottle saves KRW 8,000 upfront.',
      scope: 'South Korea, brand website prices for one of each size', period: 'Checked December 2026',
      limit: 'Confirm local stock, shelf prices and the retailer’s unit costs before comparing margins.',
      sources: [
        { title: 'Centella Ampoule, 55 mL', publisher: 'SKIN1004 Korea', url: 'https://skin1004korea.com/product/%EB%A7%88%EB%8B%A4%EA%B0%80%EC%8A%A4%EC%B9%B4%EB%A5%B4-%EC%84%BC%ED%85%94%EB%9D%BC-%EC%95%B0%ED%94%8C-55ml/276' },
        { title: 'Centella Ampoule, 100 mL', publisher: 'SKIN1004 Korea', url: 'https://www.skin1004korea.com/product/detail.html?product_no=275' },
      ],
    },
    rules: {
      title: 'Show the actual selling price', reading: 'South Korea requires the direct cosmetics seller to display the selling price. Keep the full price visible for both bottles when adding a price per mL.',
      scope: 'South Korea, retail cosmetics sales in Seoul', period: 'Cosmetics Act checked December 2026',
      limit: 'Check the displayed price against the till after promotions change.',
      sources: [{ title: 'Cosmetics Act, Article 11', publisher: 'Korean Ministry of Government Legislation', url: 'https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1032813643' }],
    },
    test: 'Feature one size per window over four matched hours. Show both prices and costs per mL. Compare purchases and margin per shopper by the size offered. Record switches separately.',
  },
  {
    id: 'food-service', title: 'A gimbap lunch with two sides',
    scope: 'Myeongdong, Jung-gu · Weekday service at one restaurant',
    demand: {
      title: 'Food and drink spending', reading: 'Food and beverage services took 13.3% of the KRW 8.8435 trillion Seoul estimated in international visitor credit card spending.',
      scope: 'Seoul, international visitor credit card spending across the city', period: 'January to September 2026',
      limit: 'Measure lunchtime orders at the restaurant separately from this citywide share.',
      sources: [visitorSpending],
    },
    competition: {
      title: 'A nearby set at KRW 11,000', reading: 'Visit Seoul lists Chungmu Gimbap’s signature dish at KRW 11,000. It pairs rice rolls with seasoned squid and radish kimchi.',
      scope: '16 Myeongdong 10-gil, Jung-gu, Seoul', period: 'Listing updated November 18, 2026',
      limit: 'Confirm the current menu and portion sizes in person.',
      sources: [{ title: 'Chungmu Gimbap, signature dish', publisher: 'Visit Seoul', url: 'https://english.visitseoul.net/City-Hall-Area/Chungmu-Gimbap/ENP006052' }],
    },
    cost: {
      title: 'Count preparation and cleanup', reading: 'South Korea’s minimum wage is KRW 10,320 an hour in 2026. Two extra staff hours at that rate add KRW 20,640 in base pay.',
      scope: 'South Korea, national hourly minimum applicable in Seoul', period: 'January to December 2026',
      limit: 'Use actual payroll costs and subtract ingredients and unsold portions.',
      sources: [{ title: 'Minimum wage by year', publisher: 'Korean Ministry of Employment and Labor', url: 'https://labor.moel.go.kr/minwonSysInfo/minwagesys.do' }],
    },
    rules: {
      title: 'Confirm the restaurant filing', reading: 'General restaurant operators must file a business notification. Ask Jung-gu to confirm the operator and location are covered before serving the set.',
      scope: 'Jung-gu, Seoul, general restaurant operations under the Food Sanitation Act', period: 'Checked December 2026',
      limit: 'A separate kitchen or operator needs its own check.',
      sources: [
        { title: 'Restaurant business notifications, Article 37', publisher: 'Korean Ministry of Government Legislation', url: 'https://www.easylaw.go.kr/CSA/template/hwp/csm/840/6-1-1-10/parsed/content.view.html?v=20261127' },
        { title: 'Documents for a food business notification', publisher: 'Jung-gu Public Health Center', url: 'https://www.junggu.seoul.kr/health/content.do?cid=99582&cmsid=15752&mode=view&page=16' },
      ],
    },
    test: 'Alternate the fixed set and the same items sold separately over four weekday lunches. Compare paid orders per 100 diners, median service time and margin after food and labor.',
  },
] satisfies readonly CityHubPriority[];
