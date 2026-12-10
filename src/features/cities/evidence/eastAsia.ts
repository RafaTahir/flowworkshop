import type { CityMarketEvidence, MarketFinding } from './types.ts'

function finding(title: string, detail: string, scope: string, period: string, ...sources: MarketFinding['sources']): MarketFinding {
  return { title, detail, scope, period, sources }
}

const shanghaiPopulation = { title: 'Shanghai Municipal Statistics Bureau · Resident population', url: 'https://english.shanghai.gov.cn/en-Overview/20231207/a0323b4c7b034212b00dc4171ea90915.html' }
const shanghaiDepartmentStores = { title: 'Shanghai municipal government · Huangpu shopping route', url: 'https://english.shanghai.gov.cn/en-TrendyStores/20250208/9aa24e1de1e340b6b627bb75b0a07b60.html' }
const seoulTourism = { title: 'Seoul Metropolitan Government · November 2026 tourism and spending brief', url: 'https://english.seoul.go.kr/2026-november-vol-128/' }
const tokyoProfile = { title: 'Tokyo Metropolitan Government · Geography and population', url: 'https://www.english.metro.tokyo.lg.jp/w/000-101-007591' }

export const eastAsiaEvidence = {
  shanghai: {
    demand: [
      finding('Consumer-goods retail reached CNY 1.66 trillion',
        'Shanghai’s consumer-goods retail sales rose 4.6% from 2024. Use the citywide total as a retail benchmark, then check your product category and actual sales catchment.',
        'Shanghai municipality, total retail sales of consumer goods', 'Calendar 2025',
        { title: 'Shanghai municipal government · 2025 economic results', url: 'https://english.shanghai.gov.cn/en-Latest-WhatsNew/20260121/67219589ee06440fabcfcbde30f6749f.html' }),
      finding('9.36 million inbound visitor arrivals',
        'The municipal overview reports 9.36 million inbound visitors in 2025. That provides context for visitor-facing shopping, while footfall and checkouts at a particular store need separate measurement.',
        'Shanghai municipality, inbound visitor statistic', 'Calendar 2025',
        { title: 'Shanghai municipal government · City overview and visitor figures', url: 'https://english.shanghai.gov.cn/en-Overview/20231212/c9aa0f22df154557bbbbb30d996eb2b2.html' }),
    ],
    competitors: [
      finding('New World Daimaru on East Nanjing Road',
        'The department store at No. 228 has a dedicated departure-refund service. Compare it on visitor service, brand mix and checkout convenience before testing a visitor-facing retail offer nearby.',
        'Huangpu district, tourist-facing department stores', '2025 district guide and September 2026 tax-counter listing',
        { title: 'Shanghai Municipal Tax Service · Mall-specific refund counters', url: 'https://english.shanghai.gov.cn/en-TaxRefundandDutyFree/20261029/072dd12ff3b545dfb530a19fd8ecded5.html' }, shanghaiDepartmentStores),
      finding('Shanghai No. 1 Department Store on the same shopping street',
        'The municipal guide places this established department store on East Nanjing Road and lists it as a departure-refund participant. Compare visitor service and product mix alongside Daimaru.',
        'Huangpu district, tourist-facing department stores', '2025 district guides',
        shanghaiDepartmentStores,
        { title: 'Shanghai municipal government · Nanjing Road refund participants', url: 'https://english.shanghai.gov.cn/en-TaxRefundandDutyFree/20250513/733df210f2ab4b728dcdaa5d67babddc.html' }),
    ],
    regulations: [
      finding('Foreign-invested companies need lawful premises evidence',
        'The Shanghai registration checklist asks for evidence of lawful use of the business domicile. Confirm the premises and whether the proposed activity needs additional approval before committing to the lease.',
        'Shanghai foreign-invested company registration', '2026 municipal checklist',
        { title: 'Shanghai municipal government · Foreign-invested company registration', url: 'https://english.shanghai.gov.cn/en-Business-BusinessSetup-Foreign-investedCompanies/20260818/35d0e7f001214f3585db821e112b7934.html' }),
      finding('Departure refunds apply at designated shops',
        'Eligible overseas visitors must spend at least CNY 200 on the same day at the same designated store and export eligible unused goods within 90 days of purchase. Confirm participation before promising a refund at checkout.',
        'Designated Shanghai retail shops under mainland Chinese departure-refund rules', 'Official guidance updated November 17, 2026',
        { title: 'Shanghai Municipal Tax Service · Departure VAT-refund guide', url: 'https://english.shanghai.gov.cn/en-Individuals-ShoppingandTaxRefund-Departuretaxrefund/20260813/469b30ac4ff348b8ac3a1259f0e12d23.html' }),
    ],
    demographics: [
      finding('24.85 million municipality residents', 'The municipality recorded 24,854,100 residents. Define a district-level catchment before estimating addressable customers.',
        'Shanghai municipality, resident population', 'Year-end 2025', shanghaiPopulation),
      finding('9.75 million residents lacked a local hukou',
        'The same count included 9,745,000 people without local household registration and 15,109,100 with it. Household registration and nationality are separate measures.',
        'Shanghai municipality, residents by local household registration', 'Year-end 2025', shanghaiPopulation),
    ],
  },
  seoul: {
    demand: [
      finding('International visitor card spending was KRW 8.84 trillion',
        'The city estimated KRW 8.8435 trillion in international visitor credit-card spending, up 57.7% from the same nine months of 2025. Shopping accounted for 46.0% of the measured total. Check actual spend in your category and district.',
        'Seoul Special City, international visitor credit-card spending', 'January–September 2026',
        seoulTourism),
      finding('About 101,000 daily foreign-visitor movements in Myeong-dong',
        'Seoul’s analysis estimated 100,910 daily foreign-visitor movements around Myeong-dong, or 47.1% of foot traffic in the measured area. This is area footfall and can include repeat visits.',
        'Myeong-dong area in Seoul, one of 16 destinations in the analysis', 'Calendar 2025, published July 2026',
        { title: 'Seoul Metropolitan Government · Destination foot-traffic table', url: 'https://english.seoul.go.kr/from-k-culture-to-k-hiking-foreign-tourists-venture-beyond-seouls-top-attractions/' }),
    ],
    competitors: [
      finding('Lotte Duty Free Myeongdong',
        'Lotte’s downtown travel-retail store occupies floors 9–12 of the Myeongdong flagship at 81 Namdaemun-ro. Compare its product range, visitor service and collection process against alternative outlets.',
        'Jung-gu, downtown duty-free retail', 'Store information checked December 2026',
        { title: 'Visit Seoul · Lotte Duty Free main store', url: 'https://english.visitseoul.net/area/LotteDutyFreeShop/ENP000217' },
        { title: 'Lotte Hotel · 2024 report on duty-free operations', url: 'https://www.lotte.co.kr/upload/report/hotel/lottehotell_SR_eng_2024.pdf#page=8' }),
      finding('Shinsegae Duty Free Myeongdong',
        'Shinsegae runs a downtown duty-free branch at 77 Toegye-ro near Hoehyeon Station. It provides another local benchmark for how travelers compare access, assortment and eligibility at checkout.',
        'Jung-gu, downtown duty-free retail', 'Store information checked December 2026',
        { title: 'Shinsegae Duty Free · Myeongdong store', url: 'https://www.shinsegaedf.com/store/en/mdStore' }),
    ],
    regulations: [
      finding('Bonded duty-free stores require a customs licence',
        'The Customs Act puts bonded-store licensing with customs authorities. Confirm the applicable licence and collection arrangements before operating as duty-free. Ordinary retail has a different checkout model.',
        'South Korea national Customs Act, applicable to bonded duty-free retail in Seoul', 'Current statute checked December 2026',
        { title: 'Korean Ministry of Government Legislation · Customs Act Article 176-2', url: 'https://www.law.go.kr/법령/관세법/제176조의2' }),
      finding('A liaison office can research, while a trading entity can sell',
        'Invest KOREA distinguishes liaison offices, which cannot earn profits, from branches that can carry out permitted headquarters activities. An overseas founder should settle the entity before accepting local orders.',
        'South Korean foreign-business rules, including Seoul', 'Invest KOREA guidance checked December 2026',
        { title: 'Invest KOREA · Establishing a Korean business presence', url: 'https://www.investkorea.org/ik-en/cntnts/i-341/web.do' }),
    ],
    demographics: [
      finding('About 9.55 million people in Seoul Special City',
        'Seoul reported 9,552,617 residents. The figure covers the city’s 25 districts. The wider capital region has a separate population series.',
        'Seoul Special City, citywide resident count', 'Q3 2026',
        { title: 'Seoul Metropolitan Government · City population', url: 'https://english.seoul.go.kr/seoul-views/meaning-of-seoul/4-population/' }),
      finding('Four in ten households were single-person',
        'Single-person households accounted for 39.9% of all Seoul households. This supports testing a single-portion offer alongside family-sized options, with local orders as the decision measure.',
        'Seoul Special City, share of households', '2024 household data',
        { title: 'Seoul Metropolitan Government · Single-person household statistic', url: 'https://english.seoul.go.kr/seoul-to-build-a-more-robust-loneliness-prevention-and-care-system-under-the-seoul-no-more-loneliness-initiative-season-2/' }),
    ],
  },
  tokyo: {
    demand: [
      finding('Tourism spending reached about ¥10.13 trillion',
        'The metropolitan survey estimated ¥10.13 trillion in visitor spending, including ¥4.55 trillion from travelers living abroad. The broad total spans multiple industries and trips.',
        'Tokyo Metropolis, all surveyed visitor spending', 'Calendar 2025',
        { title: 'Tokyo Metropolitan Government · Tourism survey, spending table', url: 'https://www.sangyo-rodo.metro.tokyo.lg.jp/documents/d/sangyo-rodo/2026-11-24-144403-104#page=3' }),
      finding('Domestic visitor spend differed between wards and Tama',
        'Tokyo’s survey estimated ¥16,117 per domestic traveler in the 23 wards and ¥7,657 in Tama. Those averages cover all measured expenses and traveler types, so test the actual basket at the proposed location.',
        'Tokyo’s 23 special wards and Tama area, domestic traveler spending per person', 'Calendar 2025',
        { title: 'Tokyo Tourism Data Catalog · Spending by area and traveler', url: 'https://data.tourism.metro.tokyo.lg.jp/en/data/case-04/' }),
    ],
    competitors: [
      finding('Isetan Shinjuku near the east side of the station',
        'Isetan’s location at 3-14-1 Shinjuku lists a tax-free shopping guide and underground station access. Use it to compare service for visitors and destination shopping.',
        'Shinjuku station retail catchment, Shinjuku ward', 'Store information checked December 2026',
        { title: 'Isetan Mitsukoshi · Isetan Shinjuku official guide', url: 'https://cp.mistore.jp/global/en/shinjuku.html' }),
      finding('Shinjuku Takashimaya at the south side',
        'Takashimaya’s Shinjuku-branded store operates in Sendagaya, Shibuya ward. Its current service hours list a tax-free counter on floor 11. Compare the two station exits and visitor checkout experience.',
        'Shinjuku station retail catchment, Shibuya ward', 'Store information checked December 2026',
        { title: 'Takashimaya · Store access and address', url: 'https://www.takashimaya.co.jp/shinjuku/access/' },
        { title: 'Takashimaya · Operating hours and services', url: 'https://www.takashimaya.co.jp/shinjuku/businesshours/' }),
    ],
    regulations: [
      finding('Japan moved tourist tax-free sales to a refund method',
        'From November 1, participating stores charge consumption tax at purchase and refund it after customs confirms the eligible goods leave Japan within 90 days. Retailers need a tax-free store permit and must retain the required records.',
        'Japan national consumption tax, including qualifying Tokyo retailers', 'Effective November 1, 2026',
        { title: 'Japan Tourism Agency · English refund-method guide', url: 'https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00028.html' },
        { title: 'Japan Tourism Agency · How to apply for tax-free store permits (Japanese)', url: 'https://www.mlit.go.jp/kankocho/tax-free/howto.html' }),
      finding('Tokyo’s one-stop centre coordinates launch filings',
        'Tokyo’s centre supports company registration, tax, immigration and employment-related procedures. Its online document preparation has eligibility conditions including a Tokyo head office. Check your structure before relying on it.',
        'Tokyo Metropolitan Government one-stop support', 'Service guidance checked December 2026',
        { title: 'Tokyo Metropolitan Government · One-stop business establishment services', url: 'https://startup-support.metro.tokyo.lg.jp/onestop/en/service.php' }),
    ],
    demographics: [
      finding('14.27 million residents in Tokyo Metropolis',
        'The metropolis estimated 14.273 million residents, of whom 9.948 million lived in the special wards. Use ward counts for a compact local launch.',
        'Tokyo Metropolis and its 23 special wards', 'October 1, 2025', tokyoProfile),
      finding('7.67 million households averaged 1.86 people',
        'The metropolitan profile reports 7.665 million households and 1.86 persons per household. That aggregate helps frame a small-basket test while each station catchment can differ.',
        'Tokyo Metropolis, household count and average household size', 'October 1, 2025', tokyoProfile),
    ],
  },
} satisfies Record<'shanghai' | 'seoul' | 'tokyo', CityMarketEvidence>
