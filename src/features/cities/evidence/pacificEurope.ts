import type { CityMarketEvidence } from './types.ts'
import { manilaTours } from '../marketSignals/manilaTours.ts'

export const pacificEuropeEvidence = {
  singapore: {
    demand: [
      {
        title: 'Retail sales rose 2.5% outside motor vehicles',
        detail: 'Retailers outside motor vehicles, parts and accessories sold 2.5% more by value than a year earlier. Mini-marts and convenience stores recorded a 5.6% decline.',
        scope: 'Singapore retail establishments, current prices',
        period: 'September 2026 versus September 2025',
        sources: [
          { title: 'September 2026 retail and foodservice sales', url: 'https://www.singstat.gov.sg/news/monthly-retail-sales-index-and-food-beverage-services-index-sep2026' },
        ],
      },
      {
        title: 'Restaurants and food courts moved in different directions',
        detail: 'Restaurant sales rose 2.6% by value year over year. Sales at food courts and other eating places fell 4.2%.',
        scope: 'Singapore food-service establishments, current prices',
        period: 'September 2026 versus September 2025',
        sources: [
          { title: 'September 2026 retail and foodservice sales', url: 'https://www.singstat.gov.sg/news/monthly-retail-sales-index-and-food-beverage-services-index-sep2026' },
        ],
      },
    ],
    competitors: [
      {
        title: 'JustCo Marina Square',
        detail: 'At 6 Raffles Boulevard, JustCo offers hot desks by the day as well as dedicated desks for recurring use.',
        scope: 'Flexible workspace in Singapore’s Marina area',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'JustCo · Marina Square', url: 'https://www.justcoglobal.com/en-sg/centre/justco-marina-square/' },
        ],
      },
      {
        title: 'The Work Project Asia Square',
        detail: 'This operator offers coworking and offices on levels 10 and 11 of Asia Square Tower 2 at 12 Marina View.',
        scope: 'Flexible workspace in Singapore’s Marina area',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'The Work Project · Asia Square', url: 'https://theworkproject.com/sg/asia-square' },
        ],
      },
    ],
    regulations: [
      {
        title: 'Foreign founders registering a business',
        detail: 'ACRA requires foreigners registering a business to engage a corporate service provider and meet the local-residency requirement for their chosen structure. Working in Singapore also requires the appropriate pass.',
        scope: 'Singapore business registration',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'Requirements and eligibility', url: 'https://www.acra.gov.sg/register/business/requirements-eligibility/' },
        ],
      },
      {
        title: 'Food shops and food stalls have different licences',
        detail: 'A standalone restaurant needs a food shop licence. A food-court stall preparing meals with shared seating generally needs a food stall licence. Stalls with their own dedicated dining area follow the mini-restaurant rules.',
        scope: 'Singapore food retail, subject to format and exemptions',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'Singapore Food Agency · Requirements for food shop, mini-restaurant and food stall licences', url: 'https://www.sfa.gov.sg/food-retail/licence-permit/requirements-for-licence-permit-for-food-retail' },
        ],
      },
    ],
    demographics: [
      {
        title: '6.21 million people in Singapore',
        detail: 'Singapore’s total population was 6.21 million. Citizens and permanent residents accounted for 4.23 million.',
        scope: 'City-state total and resident population',
        period: 'End-June 2026',
        sources: [
          { title: 'Population Trends 2026 · population and planning areas', url: 'https://www.singstat.gov.sg/publication-resources/population-trends-2026' },
        ],
      },
      {
        title: 'Almost one in five residents was aged 65 or older',
        detail: 'Residents aged 65 and over made up 19.5% of the resident population, up from 12.4% in 2016. The median resident age was 43.6 years.',
        scope: 'Singapore citizens and permanent residents',
        period: 'End-June 2026',
        sources: [
          { title: 'Population Trends 2026 · population and planning areas', url: 'https://www.singstat.gov.sg/publication-resources/population-trends-2026' },
        ],
      },
    ],
  },
  'kuala-lumpur': {
    demand: [
      {
        title: 'Households averaged RM141 a month on clothes and shoes',
        detail: 'Clothing and footwear made up 1.7% of average monthly household consumption, or RM141.',
        scope: 'Federal Territory of Kuala Lumpur, MYR per household per month',
        period: '2024 Household Expenditure Survey',
        sources: [
          { title: 'Household Expenditure Survey 2024 · W.P. Kuala Lumpur categories', url: 'https://www.dosm.gov.my/uploads/release-content/file_20260312093411.pdf#page=25' },
        ],
      },
      {
        title: 'Households averaged RM1,346 on dining and lodging',
        detail: 'Restaurants and accommodation together accounted for RM1,346 per household per month, or 16.5% of consumption. The survey groups the two services together.',
        scope: 'Federal Territory of Kuala Lumpur, MYR per household per month',
        period: '2024 Household Expenditure Survey',
        sources: [
          { title: 'Household Expenditure Survey 2024 · W.P. Kuala Lumpur categories', url: 'https://www.dosm.gov.my/uploads/release-content/file_20260312093411.pdf#page=25' },
        ],
      },
    ],
    competitors: [
      {
        title: 'WORQ KL Sentral',
        detail: 'WORQ offers a day pass for shared desks at 1 Sentrum by KL Sentral station, including Wi-Fi and refreshments.',
        scope: 'Flexible workspace in the KL Sentral district',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'WORQ · KL Sentral', url: 'https://worq.space/location/kl-sentral/' },
        ],
      },
      {
        title: 'Common Ground Q Sentral',
        detail: 'On level 39 of Q Sentral, Common Ground offers shared and dedicated desks as well as private offices.',
        scope: 'Flexible workspace in the KL Sentral district',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'Common Ground · Q Sentral', url: 'https://www.commonground.work/malaysia/q-sentral/' },
        ],
      },
    ],
    regulations: [
      {
        title: 'A private company needs a resident director',
        detail: 'The Companies Commission of Malaysia requires at least one director of a private company to ordinarily reside in Malaysia.',
        scope: 'Malaysian companies incorporated as private companies, including those based in Kuala Lumpur',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'Incorporation rules and prescribed fee', url: 'https://www.ssm.com.my/Pages/Register_Business_Company_LLP/Company/Starting_Company.aspx' },
        ],
      },
      {
        title: 'Food handlers need training and vaccination records',
        detail: 'DBKL lists a food-handler course certificate and proof of typhoid vaccination for each handler among the documents for a restaurant, café or other food-selling premises application.',
        scope: 'Kuala Lumpur City Hall food-premises licensing',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'DBKL · Licensing department questions and supporting documents', url: 'https://www.dbkl.gov.my/soalan-lazim-mengikut-jabatan' },
        ],
      },
    ],
    demographics: [
      {
        title: 'About 2.08 million people in Kuala Lumpur',
        detail: 'DOSM estimates 2,082,300 people in the Federal Territory. The larger Klang Valley extends beyond this boundary.',
        scope: 'Federal Territory of Kuala Lumpur',
        period: 'Mid-year 2026',
        sources: [
          { title: 'OpenDOSM state population series · Kuala Lumpur', url: 'https://open.dosm.gov.my/data-catalogue/population_state?state=w-p-kuala-lumpur&visual=table' },
        ],
      },
      {
        title: '3.1 people per household',
        detail: 'DOSM estimates about 666,200 households averaging 3.1 people. The median age of the population was 36.1.',
        scope: 'Federal Territory of Kuala Lumpur',
        period: 'Mid-year 2025 provisional estimates',
        sources: [
          { title: 'DOSM · Current Population Estimates, summary by state', url: 'https://www.dosm.gov.my/uploads/release-content/file_20250821151242.pdf#page=23' },
        ],
      },
    ],
  },
  bangkok: {
    demand: [
      {
        title: 'Retail establishments reported THB705.8 billion',
        detail: 'In the business census, retailers outside motor vehicles and motorcycles reported about THB705.8 billion in operating income for 2021.',
        scope: 'Bangkok fixed-premises retailers covered by the census',
        period: '2021 operations, published in the 2022 census',
        sources: [
          { title: 'Bangkok census · Retail trade, division 47', url: 'https://www.nso.go.th/public/e-book/Census_Survey/Bangkok_Province/124-125/' },
        ],
      },
      {
        title: 'Food and beverage service reported THB127.87 billion',
        detail: 'Food and beverage service establishments reported about THB127.87 billion in 2021 operating income. The historical figure describes business activity before subsequent price and trading changes.',
        scope: 'Bangkok fixed-premises food and beverage service establishments',
        period: '2021 operations, published in the 2022 census',
        sources: [
          { title: 'Bangkok census · Food and beverage services, division 56', url: 'https://www.nso.go.th/public/e-book/Census_Survey/Bangkok_Province/130-131/' },
        ],
      },
    ],
    competitors: [
      {
        title: 'The Hive Thonglor',
        detail: 'The Hive offers hot desks and meeting space at Piman 49 on Sukhumvit Soi 49.',
        scope: 'Coworking in Bangkok, Thonglor location',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'The Hive · Thonglor workspace', url: 'https://thehive.co.th/' },
        ],
      },
      {
        title: 'The Work Loft Silom',
        detail: 'The Work Loft offers shared coworking and private office space in Silom near Sala Daeng BTS station.',
        scope: 'Coworking in Bangkok, Silom location',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'The Work Loft · Silom', url: 'https://www.theworkloft.com/silom' },
        ],
      },
    ],
    regulations: [
      {
        title: 'Foreign retail operators face a capital test',
        detail: 'Thailand’s Board of Investment explains that the retail exception to the foreign business licence requires at least THB100 million in paid-up capital and at least THB20 million for each additional store.',
        scope: 'Retail activity subject to the Foreign Business Act, including Bangkok',
        period: 'Foreign Business Act B.E. 2542 and BOI guidance',
        sources: [
          { title: 'Thailand Board of Investment · Foreign retail and wholesale exceptions', url: 'https://www.boi.go.th/upload/content/A_Business_Guide_to_Thailand.pdf#page=169' },
        ],
      },
      {
        title: 'Food premises cross a licensing threshold at 200 m²',
        detail: 'For covered premises selling or storing food outside a market, notify the district and obtain a certificate up to and including 200 m². Larger premises require a licence.',
        scope: 'Bangkok district offices, under section 38 of the Public Health Act',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'Bangkok notification certificate for covered food premises up to 200 m²', url: 'https://gov.bangkok.go.th/ServiceDetail?id=929784a3-ad8c-495c-84cf-3dec63d380bf' },
          { title: 'Bangkok food premises licence for locations over 200 m²', url: 'https://gov.bangkok.go.th/ServiceDetail?id=8e02a846-0fb9-438a-a35a-60c458937e2b' },
          { title: 'Public Health Act · Section 38', url: 'https://www.tasaton.go.th/datacenter/doc_download/a_060914_090817.pdf#page=45' },
        ],
      },
    ],
    demographics: [
      {
        title: '5.42 million registered residents',
        detail: 'The population register counted 5,422,568 people in Bangkok. People living in the city but registered elsewhere fall outside that count.',
        scope: 'Bangkok province, population register',
        period: '2025 registration records',
        sources: [
          { title: 'Statistical Yearbook Thailand 2026 · 2025 registration, Table 1.6', url: 'https://www.nso.go.th/public/e-book/Statistical-Yearbook/SYB-2026_webPage/File_SYB/2026/Full/Statistical_Yearbook_Thailand_2026.pdf#page=80' },
        ],
      },
      {
        title: 'The register counted 2.90 million female residents',
        detail: 'Bangkok’s register recorded 2,896,296 female and 2,526,272 male residents, a ratio of 87.2 males per 100 females.',
        scope: 'Bangkok province, sex categories in the registration record',
        period: '2025 registration records',
        sources: [
          { title: 'National Statistical Office · Statistical Yearbook 2026, table 1.5', url: 'https://www.nso.go.th/public/e-book/Statistical-Yearbook/SYB-2026_webPage/File_SYB/2026/Full/Statistical_Yearbook_Thailand_2026.pdf#page=77' },
        ],
      },
    ],
  },
  manila: {
    demand: [
      {
        title: 'Budget separately for admission and a guide',
        detail: 'Casa Manila lists PHP 75 for regular entry and PHP 50 with valid proof of eligibility. Children under 18 and students qualify for the discount. Check which admissions the tour includes before adding any ticket fees.',
        scope: 'Casa Manila Museum, Intramuros',
        period: 'Posted admission fees checked 14 December 2026',
        sources: [manilaTours.museum],
      },
      {
        title: 'City families spent PHP 390,200 on average in 2023',
        detail: 'For the same survey year, Metro Manila averaged PHP 385,050 per family. Both figures cover the full family budget. Use the city figure for resident households and test tour prices with visitors separately.',
        scope: 'City of Manila and the wider National Capital Region',
        period: '2023 Family Income and Expenditure Survey',
        sources: [
          { title: 'PSA OpenSTAT · Table 1, average expenditure, City of Manila and NCR', url: 'https://openstat.psa.gov.ph/PXWeb/pxweb/en/DB/DB__1E__IE/0011E3ANIE0.px/' },
        ],
      },
      {
        title: 'Metro Manila food and lodging businesses earned ₱392.58 billion',
        detail: 'The Philippine Statistics Authority estimates ₱392.58 billion in formal accommodation and food-service revenue across the National Capital Region. The City of Manila is one part of that region.',
        scope: 'National Capital Region, formal sector, current pesos',
        period: '2024 survey reference year',
        sources: [
          { title: '2024 accommodation and food service business survey, Table 3', url: 'https://psa.gov.ph/content/2024-annual-survey-philippine-business-and-industry-aspbi-accommodation-and-food-service' },
        ],
      },
      {
        title: 'Casa Manila recorded 135,480 visits',
        detail: 'The Intramuros Administration counted 135,480 admissions to Casa Manila, including 5,557 free entries. This measures visits to one gated attraction in the historic center. A visit can come from a resident or a tourist.',
        scope: 'Casa Manila, Intramuros district, City of Manila',
        period: 'Calendar year 2025',
        sources: [
          { title: 'Intramuros Administration · Tourist arrival statistics by year', url: 'https://intramuros.gov.ph/statistics/' },
          { title: '2025 visitor statistics · Casa Manila, first page', url: 'https://drive.google.com/file/d/17G0--VXd4iUQx4ekzXsQ4r6mQemjSdKE/view' },
        ],
      },
    ],
    competitors: [
      {
        title: 'Compare two weekend walks in Intramuros',
        detail: 'Tour Guide Manila lists a shared four-hour walk at PHP 1,100 per person. Old Manila Walks lists PHP 1,950 per person for a weekend walk lasting 2 to 2.5 hours. Compare stops and entry fees before testing a shorter route.',
        scope: 'Intramuros, daytime walking tours',
        period: 'Operator rates checked 14 December 2026',
        sources: [manilaTours.shared, manilaTours.weekend],
      },
      {
        title: 'Bayview Park Hotel Manila',
        detail: 'This Ermita hotel lists 15 function rooms. It seats up to 300 for meetings in its largest room, the Manila Bay Ballroom.',
        scope: 'Hotel meeting venues in the City of Manila',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'Bayview Park Hotel · Meetings and events', url: 'https://bayviewparkhotel.com/meeting-and-events/' },
        ],
      },
      {
        title: 'The Manila Hotel',
        detail: 'Centennial Hall can host up to 600 guests across 1,020 m². That is the hotel’s maximum guest capacity across event formats.',
        scope: 'Hotel meeting venues in the City of Manila',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'The Manila Hotel · Centennial Hall', url: 'https://www.manila-hotel.com.ph/function-rooms/centennial-hall/' },
        ],
      },
    ],
    regulations: [
      {
        title: 'Check tour accreditation and local clearance',
        detail: 'The Tourism Act requires periodic accreditation for travel and tour services. Confirm the operator’s status with the Department of Tourism. Ask the Intramuros Administration which permits apply before selling or running a walk.',
        scope: 'Philippine tour operators and commercial activity in Intramuros',
        period: 'Tourism Act of 2009 and local guidance checked December 2026',
        sources: [
          { title: 'Tourism Act, sections 4(q) and 39', url: 'https://lawphil.net/statutes/repacts/ra2009/ra_9593_2009.html' },
          { title: 'Department of Tourism · Accreditation portal', url: 'https://accreditation.tourism.gov.ph/' },
          { title: 'Intramuros Administration · Business permits and clearances', url: 'https://intramuros.gov.ph/faq/' },
          { title: 'Intramuros Administration · Accredited guide directory', url: 'https://intramuros.gov.ph/guides/' },
        ],
      },
      {
        title: 'Foreign retailers face a paid-up capital minimum',
        detail: 'Republic Act 11595 requires a qualifying foreign retailer to maintain at least ₱25 million in paid-up capital. Reciprocity and other conditions also apply.',
        scope: 'National retail-trade law, including retailers in the City of Manila',
        period: 'Republic Act 11595, 2021',
        sources: [
          { title: 'Retail Trade Liberalization Act amendment, RA 11595', url: 'https://www.lawphil.net/statutes/repacts/ra2021/ra_11595_2021.html' },
        ],
      },
      {
        title: 'Food establishments need a local sanitary permit',
        detail: 'Chapter III of the Sanitation Code requires a permit from the local health office before a covered food establishment operates.',
        scope: 'City of Manila establishments covered by the national Sanitation Code',
        period: 'Presidential Decree 856, chapter III',
        sources: [
          { title: 'Code on Sanitation, PD 856, sections 14–15', url: 'https://www.lawphil.net/statutes/presdecs/pd1975/pd_856_1975.html' },
        ],
      },
    ],
    demographics: [
      {
        title: '1.90 million people in the City of Manila',
        detail: 'The 2024 census counted 1,902,590 people within the City of Manila. Metro Manila includes other local governments.',
        scope: 'City of Manila municipal boundary',
        period: 'July 1, 2024 census',
        sources: [
          { title: 'National Capital Region population by city, 2024 census', url: 'https://rssoncr.psa.gov.ph/system/files/publication/2026%20Regional%20Social%20Economic%20Trends%20%28RSET%29.pdf#page=14' },
        ],
      },
      {
        title: '478,871 households in Manila',
        detail: 'The census recorded 478,871 households in the city, with an average household size of 3.9 people.',
        scope: 'City of Manila, census households',
        period: 'July 1, 2024 census',
        sources: [
          { title: 'Philippine Statistics Authority NCR · Regional Social Economic Trends, table 1.10', url: 'https://rssoncr.psa.gov.ph/system/files/publication/2026%20Regional%20Social%20Economic%20Trends%20%28RSET%29.pdf#page=27' },
        ],
      },
    ],
  },
  jakarta: {
    demand: [
      {
        title: 'Households accounted for 63.24% of Jakarta’s economy',
        detail: 'BPS reports that household consumption made up 63.24% of nominal regional output by expenditure, covering purchases across goods and services.',
        scope: 'DKI Jakarta province, share of regional expenditure',
        period: 'Q2 2026',
        sources: [
          { title: 'DKI Jakarta economic growth, Q2 2026', url: 'https://jakarta.bps.go.id/id/pressrelease/2026/08/05/1306/pertumbuhan-ekonomi-provinsi-dki-jakarta-triwulan-ii-2026.html' },
        ],
      },
      {
        title: 'Food service and lodging output grew 9.52%',
        detail: 'Real value added in the combined accommodation and food-service industry grew 9.52% year over year. Value added measures sector output after intermediate inputs.',
        scope: 'DKI Jakarta province, inflation-adjusted sector output',
        period: 'Q2 2026 versus Q2 2025',
        sources: [
          { title: 'DKI Jakarta economic growth, Q2 2026', url: 'https://jakarta.bps.go.id/id/pressrelease/2026/08/05/1306/pertumbuhan-ekonomi-provinsi-dki-jakarta-triwulan-ii-2026.html' },
        ],
      },
    ],
    competitors: [
      {
        title: 'Grand Hyatt Jakarta',
        detail: 'The Grand Hyatt advertises 415 rooms and suites at its central Jakarta property, with club access available on selected rooms.',
        scope: 'Upscale hotel rooms around Bundaran HI in central Jakarta',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'Grand Hyatt Jakarta · Rooms and suites', url: 'https://www.hyatt.com/grand-hyatt/en-US/jakgh-grand-hyatt-jakarta/rooms' },
        ],
      },
      {
        title: 'Hotel Indonesia Kempinski Jakarta',
        detail: 'Kempinski lists 289 rooms and suites. Its Executive Grand Deluxe Balcony room overlooks the Bundaran HI roundabout.',
        scope: 'Upscale hotel rooms around Bundaran HI in central Jakarta',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'Hotel Indonesia Kempinski · Rooms and suites', url: 'https://www.kempinski.com/en/hotel-indonesia/rooms-suites' },
          { title: 'Kempinski · 2026 meetings directory, Jakarta row', url: 'https://www.kempinski.com/ar/content/download/13025/file/MICE_FactSheet_2026-02%20update_Screen%26Download.pdf?inline=1&version=18#page=4' },
        ],
      },
    ],
    regulations: [
      {
        title: 'Health-business permits depend on the activity’s risk',
        detail: 'For health-sector activities licensed through OSS, low-risk operations need a business identification number (NIB). High-risk operations also need a permit. Article 13 specifies intermediate requirements.',
        scope: 'Covered Indonesian health subsector activities, including operations in Jakarta',
        period: 'Ministry of Health Regulation 11/2025, article 13',
        sources: [
          { title: 'Indonesian Ministry of Health · Regulation 11/2025, article 13', url: 'https://jdih.kemkes.go.id/storage/documents/pdfs/2025permenkes011.pdf#page=9' },
        ],
      },
      {
        title: 'Processing personal data needs a legal basis',
        detail: 'Article 20 requires controllers to identify a legal basis for processing personal data. Explicit valid consent and performance of a contract are two of the specified bases.',
        scope: 'Indonesia’s personal data law, including covered controllers in Jakarta',
        period: 'Law 27/2022, article 20',
        sources: [
          { title: 'Indonesian Ministry of Finance legal archive · Personal Data Protection Law', url: 'https://jdih.kemenkeu.go.id/api/download/46c17b53-4a45-411c-9b76-c6799e5769fc/UU_Nomor_27_Tahun_2022%20Perlindungan%20Data%20Pribadi.pdf#page=10' },
        ],
      },
    ],
    demographics: [
      {
        title: '10.67 million residents projected for Jakarta',
        detail: 'BPS’s census-based projection puts DKI Jakarta at 10,669,702 people in mid-2026. The metropolitan area extends into other provinces.',
        scope: 'DKI Jakarta province',
        period: 'June 2026 projection based on the 2020 census',
        sources: [
          { title: '2026 population projection by municipality and regency', url: 'https://jakarta.bps.go.id/en/statistics-table/3/V1ZSbFRUY3lTbFpEYTNsVWNGcDZjek53YkhsNFFUMDkjMw%3D%3D/penduduk--laju-pertumbuhan-penduduk--distribusi-persentase-penduduk--kepadatan-penduduk--rasio-jenis-kelamin-penduduk-menurut-kabupaten-kota-di-provinsi-dki-jakarta--2021.html?year=2026' },
        ],
      },
      {
        title: 'Ages 35–39 were the largest five-year age group',
        detail: 'The 2020 BPS table counted 974,357 residents aged 35–39, followed by 913,386 aged 40–44. The counts describe that year’s age structure.',
        scope: 'DKI Jakarta province',
        period: '2020 population by age and sex',
        sources: [
          { title: 'BPS Jakarta · Population by age group and sex, 2020', url: 'https://jakarta.bps.go.id/en/statistics-table/1/MTQyIzE%3D/jumlah-penduduk%20menurut-kelompok-umur-' },
        ],
      },
    ],
  },
  'ho-chi-minh-city': {
    demand: [
      {
        title: 'Retail goods sales reached ₫997.126 trillion',
        detail: 'The city statistics office estimated retail goods sales of ₫997.126 trillion in 2025, 15.8% above its comparison figure for 2024.',
        scope: 'Expanded Ho Chi Minh City, estimated current VND goods sales',
        period: '2025, December 30 statistical release',
        sources: [
          { title: '2025 city socioeconomic release, trade and services, p. 5', url: 'https://thongke.cesti.gov.vn/images/Ket_qua_thong_ke/2026-01-Thong-ke-KTXH-2025/Thong-cao-bao-chi-TPHCM-2025.pdf#page=5' },
        ],
      },
      {
        title: 'Food-service revenue increased 24.6%',
        detail: 'The city statistics office estimated ₫196.776 trillion in food-service revenue for 2025, a 24.6% increase from its 2024 comparison.',
        scope: 'Expanded Ho Chi Minh City, estimated current VND food-service revenue',
        period: '2025, December 30 statistical release',
        sources: [
          { title: '2025 city socioeconomic release, trade and services, p. 5', url: 'https://thongke.cesti.gov.vn/images/Ket_qua_thong_ke/2026-01-Thong-ke-KTXH-2025/Thong-cao-bao-chi-TPHCM-2025.pdf#page=5' },
        ],
      },
    ],
    competitors: [
      {
        title: 'Rex Hotel Saigon',
        detail: 'The Sunflower Ballroom offers 182 m² for meetings and can accommodate up to 180 people, according to the venue.',
        scope: 'Hotel meeting venues in central Ho Chi Minh City',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'Rex Hotel Saigon · Meetings and conferences', url: 'https://www.rexhotelsaigon.com/meeting-and-wedding/meetings-and-conferences/' },
        ],
      },
      {
        title: 'Caravelle Saigon',
        detail: 'The hotel lists ten event spaces. Its 300 m² ballroom can be divided into two rooms, while its Opera Rooms overlook the Opera House.',
        scope: 'Hotel meeting venues in central Ho Chi Minh City',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'Caravelle Saigon · Meeting and event spaces', url: 'https://www.caravellehotel.com/meeting-events/' },
        ],
      },
    ],
    regulations: [
      {
        title: 'A foreign-invested retailer must check two licences',
        detail: 'Decree 09/2018 distinguishes the licence for retail distribution from the licence to establish a retail outlet. The proposed activity and outlet determine which requirements apply.',
        scope: 'Covered foreign-invested economic organizations operating in Viet Nam',
        period: 'Decree 09/2018/NĐ-CP, article 5',
        sources: [
          { title: 'Decree 09/2018, foreign-invested goods trading and retail outlets', url: 'https://congbao.chinhphu.vn/tai-ve-van-ban-so-09-2018-nd-cp-25619-20883?format=pdf#page=5' },
        ],
      },
      {
        title: 'Certain food sites need a food safety eligibility certificate',
        detail: 'City Decision 4697/QĐ-UBND identifies procedure 1.013855 for the food safety eligibility certificate for covered food-service and food-production premises.',
        scope: 'Covered premises in the enlarged Ho Chi Minh City',
        period: 'August 1, 2026 through February 28, 2027',
        sources: [
          { title: 'City Decision 4697/QĐ-UBND, food safety and nutrition procedures', url: 'https://congbao.hochiminhcity.gov.vn/tin-tuc-tong-hop/uy-ban-nhan-dan-thanh-pho-ho-chi-minh-ban-hanh-quyet-%C4%91inh-so-4697-q%C4%91-ubnd-ve-cong-bo-danh-muc-thu-tuc-hanh-chinh-%C4%91uoc-sua-%C4%91oi-bo-sung-linh-vuc-an-toan-thuc-pham-va-dinh-duong' },
        ],
      },
    ],
    demographics: [
      {
        title: '14 million people in the new city boundary',
        detail: 'The 2025 merger resolution specifies a population base of 14,002,598 across 6,772.59 km² for the enlarged city. This is the administrative base used for the merger.',
        scope: 'Expanded Ho Chi Minh City, including the former Bình Dương and Bà Rịa–Vũng Tàu provinces',
        period: 'June 2025 administrative reorganization',
        sources: [
          { title: 'Resolution 202/2025/QH15, provincial reorganization, Article 1', url: 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/6/202qh.signed.pdf#page=3' },
        ],
      },
      {
        title: 'Before the merger, 74.2% of residents were aged 15–64',
        detail: 'The city population office reported 18.2% under 15, 74.2% aged 15–64 and 7.6% aged 65 or over. These shares cover the former city boundary and cannot be applied to the enlarged population.',
        scope: 'Ho Chi Minh City before the June 2025 boundary change',
        period: 'City population office review, April 28, 2025',
        sources: [
          { title: 'Ho Chi Minh City Population Office · Age structure before the merger', url: 'https://dansohcm.gov.vn/tin-chuyen-nganh/17035/50-nam-cong-tac-dan-so-hanh-trinh-cung-su-phat-trien-cua-thanh-pho-ho-chi-minh/' },
        ],
      },
    ],
  },
  sydney: {
    demand: [
      {
        title: 'Domestic visitors stayed 33.8 million nights',
        detail: 'Sydney recorded 33.8 million nights from domestic overnight visitors. Nights can include accommodation with friends or relatives.',
        scope: 'Destination NSW Sydney tourism region, domestic travel',
        period: 'Year ended June 2026',
        sources: [
          { title: 'Destination NSW · Sydney visitor statistics', url: 'https://www.destinationnsw.com.au/insights/sydney-statistics' },
        ],
      },
      {
        title: 'International visitors spent A$13.7 billion',
        detail: 'An estimated 3.8 million international visitors stayed 89.0 million nights and spent A$13.7 billion in Sydney. Spending covers their full visit, including purchases outside hotels.',
        scope: 'Destination NSW Sydney tourism region, international visitors',
        period: 'Year ended June 2026',
        sources: [
          { title: 'Destination NSW · Sydney visitor statistics', url: 'https://www.destinationnsw.com.au/insights/sydney-statistics' },
        ],
      },
    ],
    competitors: [
      {
        title: 'The Ultimo',
        detail: 'This Haymarket hotel offers nine room types, including family rooms and accessible queen rooms. It accepts room-block enquiries for groups.',
        scope: 'Hotel rooms in Haymarket, inner Sydney',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'The Ultimo · Rooms and group stays', url: 'https://www.theultimo.com.au/' },
        ],
      },
      {
        title: 'Furama Darling Harbour',
        detail: 'At 68 Harbour Street in Haymarket, the Deluxe Family Room has two queen beds for a party of four.',
        scope: 'Hotel rooms in Haymarket, inner Sydney',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'Furama Darling Harbour · Deluxe Family Room', url: 'https://www.furama.com/darlingharbour/Rooms/Deluxe-Family-Room' },
        ],
      },
    ],
    regulations: [
      {
        title: 'Food businesses must notify the local council',
        detail: 'The City of Sydney requires operators of covered food premises in its local area to register the business before trading and check the site’s existing development approval.',
        scope: 'City of Sydney local government area, food premises',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'Get approval for a food business', url: 'https://www.cityofsydney.nsw.gov.au/business-permits-approvals-tenders/get-approval-for-food-business' },
        ],
      },
      {
        title: 'Certain food businesses need a food safety supervisor',
        detail: 'NSW requires a supervisor for businesses preparing and serving unpackaged, ready-to-eat food that needs temperature control. Covered formats include cafés, restaurants and takeaways.',
        scope: 'New South Wales food-service businesses meeting the food-handling test',
        period: 'NSW Food Authority guidance, November 2026',
        sources: [
          { title: 'NSW Food Authority · Food safety supervisors', url: 'https://www.foodauthority.nsw.gov.au/sites/default/files/2026-11/Food_Safety_Supervisors.pdf#page=1' },
        ],
      },
    ],
    demographics: [
      {
        title: 'Greater Sydney had 5.64 million residents',
        detail: 'The ABS estimated 5,638,830 residents in Greater Sydney, up 75,230 from a year earlier.',
        scope: 'Greater Sydney capital city statistical area',
        period: 'June 30, 2025',
        sources: [
          { title: 'Regional population, 2024–25 financial year', url: 'https://www.abs.gov.au/statistics/people/population/regional-population/2024-25' },
        ],
      },
      {
        title: 'Greater Sydney’s median age was 37',
        detail: 'The 2021 Census placed Greater Sydney’s median age at 37 years, compared with 39 in New South Wales.',
        scope: 'Greater Sydney capital city statistical area, census population',
        period: '2021 Census',
        sources: [
          { title: 'Australian Bureau of Statistics · Greater Sydney QuickStats', url: 'https://www.abs.gov.au/census/find-census-data/quickstats/2021/1GSYD' },
        ],
      },
    ],
  },
  paris: {
    demand: [
      {
        title: 'Where Paris Centre shoppers came from',
        detail: 'Among 5,182 customers interviewed as they left Paris Centre shops, 55% lived in Paris. The 18% who lived in the surveyed sector are included in that figure.',
        scope: 'Paris Centre shop-exit sample, separate from the survey in the 17th arrondissement',
        period: 'First half of 2024',
        sources: [
          { title: 'Paris Centre shopper travel and residence survey', url: 'https://www.paris.fr/pages/la-zone-a-trafic-limite-dans-le-centre-de-paris-devrait-booster-la-frequentation-des-commerces-28771' },
        ],
      },
      {
        title: 'Hotels inside Paris averaged 89.1% occupancy',
        detail: 'Paris’s tourism observatory reported hotel occupancy of 89.1%, up 2.3 percentage points from the same month a year earlier. This measures occupied hotel capacity directly.',
        scope: 'Hotels in Paris intra-muros, excluding the rest of Greater Paris',
        period: 'September 2026 compared with September 2025',
        sources: [
          { title: 'Paris tourism observatory · October 2026 barometer', url: 'https://files.parisjetaime.com/pro/barometre-paris-je-t-aime-octobre-2026.pdf#page=1' },
        ],
      },
    ],
    competitors: [
      {
        title: 'Morning Sentier',
        detail: 'Morning offers shared and private serviced offices across six floors at 39 rue du Caire.',
        scope: 'Coworking in the Sentier district, Paris 2nd arrondissement',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'Morning · Sentier workspace', url: 'https://www.morning.fr/bureaux-coworking/sentier' },
        ],
      },
      {
        title: 'Willa',
        detail: 'At 6 rue du Sentier, Willa offers shared workstations, meeting rooms and telephone booths for private calls.',
        scope: 'Coworking in the Sentier district, Paris 2nd arrondissement',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'Willa · Coworking space', url: 'https://hellowilla.co/coworking/' },
        ],
      },
    ],
    regulations: [
      {
        title: 'Commercial restaurants need food-hygiene expertise',
        detail: 'French rules require at least one person in a covered commercial restaurant to have the designated food-hygiene training or qualify through a recognized diploma or experience.',
        scope: 'French commercial catering rules, including Paris',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'French food hygiene requirements', url: 'https://entreprendre.service-public.gouv.fr/vosdroits/F32189' },
        ],
      },
      {
        title: 'A pavement terrace needs city authorization',
        detail: 'A restaurant using Paris public space for a terrace must obtain authorization from the city. The authorization is specific to the operator and location.',
        scope: 'Terraces on public space in the City of Paris',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'Paris terraces and displays', url: 'https://www.paris.fr/pages/terrasses-et-etalages-3516/' },
        ],
      },
    ],
    demographics: [
      {
        title: '2.10 million residents inside Paris',
        detail: 'Insee counted 2,103,778 municipal residents. The commune boundary excludes suburban parts of the Paris metropolitan area.',
        scope: 'Paris commune, code 75056',
        period: '2023 reference population, effective January 1, 2026',
        sources: [
          { title: 'Paris 2023 municipal population, Table POPREF T1', url: 'https://www.insee.fr/fr/statistiques/8643952?geo=COM-75056' },
        ],
      },
      {
        title: 'Over half of Paris households contained one person',
        detail: 'Insee recorded 603,884 single-person households, or 53.5% of all households in the commune.',
        scope: 'Paris commune households, census table FAM T1',
        period: '2023 census',
        sources: [
          { title: 'Insee · Paris commune household composition, FAM T1', url: 'https://www.insee.fr/fr/statistiques/2011101?geo=COM-75056' },
        ],
      },
    ],
  },
  berlin: {
    demand: [
      {
        title: 'Friedrichshain-Kreuzberg recorded 2,031,232 overnight stays',
        detail: 'District nights rose 1.0% while Berlin’s total fell 2.7% over the same period. Test a hotel referral near the walk. A guest can contribute several nights, and bookings for tours are unknown.',
        scope: 'Friedrichshain-Kreuzberg district and Berlin city-state · Reporting accommodation',
        period: 'January–June 2026 compared with January–June 2025',
        sources: [
          { title: 'visitBerlin · District accommodation totals, June 2026', url: 'https://about.visitberlin.de/sites/default/files/MAM/asset/2026-09/Bezirke%20Juni%202026.pdf' },
        ],
      },
      {
        title: 'Retail turnover grew 3.8% after inflation',
        detail: 'Berlin retail sales rose 3.8% in real terms compared with 2024, according to the regional statistical office.',
        scope: 'Berlin city-state, annual retail turnover survey',
        period: 'Calendar year 2025 compared with 2024',
        sources: [
          { title: 'Berlin 2025 retail and hospitality turnover survey', url: 'https://www.statistik-berlin-brandenburg.de/presse/2026/21-berlin-umsatzzuwaechse-im-einzelhandel-rueckgaenge-im-gastgewerbe/' },
        ],
      },
      {
        title: 'Restaurant turnover fell 3.1% after inflation',
        detail: 'Restaurants, inns and similar businesses recorded a 3.1% fall in price-adjusted turnover even as turnover in current euros rose 0.6%.',
        scope: 'Berlin city-state, restaurant subgroup of the hospitality survey',
        period: 'Calendar year 2025 compared with 2024',
        sources: [
          { title: 'Berlin 2025 retail and hospitality turnover survey', url: 'https://www.statistik-berlin-brandenburg.de/presse/2026/21-berlin-umsatzzuwaechse-im-einzelhandel-rueckgaenge-im-gastgewerbe/' },
        ],
      },
    ],
    competitors: [
      {
        title: 'betahaus Berlin',
        detail: 'A day pass covers an open workspace on weekdays from 9:00 to 16:30. Members who need evening or weekend access can compare separate plans.',
        scope: 'Berlin coworking operators, published short-term access',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'betahaus · Coworking day pass', url: 'https://www.betahaus.com/coworking/day-pass' },
        ],
      },
      {
        title: 'St. Oberholz Rosenthaler',
        detail: 'The Rosenthaler Platz workspace in Berlin-Mitte offers coworking and meeting space that can be hired by the hour or day.',
        scope: 'Berlin coworking operators, published short-term access',
        period: 'Provider offer checked December 10, 2026',
        sources: [
          { title: 'St. Oberholz · Rosenthaler location', url: 'https://sanktoberholz.de/en/locations-en/st-rosenthaler-en' },
        ],
      },
    ],
    regulations: [
      {
        title: 'Register a covered commercial trade when it starts',
        detail: 'Operators must notify the Berlin trade office when they start a covered trade at a fixed establishment. Listed exceptions include certain independent liberal professions.',
        scope: 'Berlin, activities covered by trade registration',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'Registering a trade in Berlin', url: 'https://service.berlin.de/dienstleistung/121921/en/' },
        ],
      },
      {
        title: 'Serving alcohol on site generally needs a restaurant licence',
        detail: 'Berlin distinguishes serving alcoholic drinks for consumption on site from serving only food or non-alcoholic drinks. The latter are generally exempt from this specific licence.',
        scope: 'Berlin restaurants, pubs and other covered premises',
        period: 'Official guidance checked December 10, 2026',
        sources: [
          { title: 'Berlin restaurant and alcohol licence requirements', url: 'https://service.berlin.de/dienstleistung/327483/' },
        ],
      },
    ],
    demographics: [
      {
        title: '3.70 million residents at the end of 2025',
        detail: 'The official census-based population series placed Berlin at 3,700,577 residents, up 15,312 over the year.',
        scope: 'Berlin city-state, official population estimate',
        period: 'December 31, 2025',
        sources: [
          { title: 'Berlin-Brandenburg Statistics Office · Population update 2025', url: 'https://www.statistik-berlin-brandenburg.de/presse/2026/73-bevoelkerungsfortschreibung-2025-berlin/' },
        ],
      },
      {
        title: 'The average resident age was 42.8 years',
        detail: 'The statistical office reports a citywide mean age of 42.8 years, broadly unchanged over the preceding several years.',
        scope: 'Berlin city-state, official population series',
        period: 'End of 2025',
        sources: [
          { title: 'Berlin-Brandenburg Statistics Office · Population update 2025', url: 'https://www.statistik-berlin-brandenburg.de/presse/2026/73-bevoelkerungsfortschreibung-2025-berlin/' },
        ],
      },
    ],
  },
} satisfies Record<string, CityMarketEvidence>
