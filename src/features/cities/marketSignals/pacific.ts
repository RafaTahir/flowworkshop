import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import type { MarketSignals } from './types.ts';

const singaporeTourism = {
  title: 'Singapore Department of Statistics · Tourism indicators',
  url: 'https://www.singstat.gov.sg/find-data/explore-data-themes/industry/tourism/latest-news-data',
};
const klTourism = [
  { title: 'DOSM · 2023–24 domestic visitors and receipts, charts 3–4', url: 'https://www.dosm.gov.my/uploads/release-content/file_20250918104116.pdf#page=6' },
  { title: 'DOSM · Domestic Tourism by State 2025', url: 'https://www.dosm.gov.my/uploads/release-content/file_20260915163914.pdf#page=11' },
];
const bangkokTourism = {
  title: 'National Statistical Office · Thailand Statistical Yearbook 2026, table 17.2',
  url: 'https://www.nso.go.th/public/e-book/Statistical-Yearbook/SYB-2026_webPage/File_SYB/2026/17/T_17.2_2026.pdf',
};
const sydneyTourism = [
  { title: 'Destination NSW · International visitation time series, page 3', url: 'https://cdn.sanity.io/files/faycjvmy/production/b37941515f12732980f35620260570c072f89670.pdf#page=3' },
  { title: 'Destination NSW · Sydney statistics and reports', url: 'https://www.destinationnsw.com.au/insights/sydney-statistics' },
];

export const pacificSignals = {
  singapore: {
    focus: 'Ticketed nature attractions in Singapore',
    demand: {
      title: 'International visitor arrivals', unit: 'million arrivals', period: 'Calendar years 2024–2025',
      scope: 'Visitors entering Singapore, city-state',
      note: 'Immigration records count arrivals. The same traveller can arrive more than once.',
      points: [{ label: '2024', value: 16.53 }, { label: '2025', value: 16.91 }], sources: [singaporeTourism],
    },
    spending: {
      title: 'Mandai admissions and paid experiences', unit: 'SGD million', period: 'Years ended March 2025 and 2026',
      scope: 'Mandai Wildlife Group, Singapore',
      note: 'Group revenue includes tickets and paid add-ons. New attractions opened in the second period. The figures cannot show whether demand grew at an individual park.',
      points: [{ label: 'Mar 2025', value: 134.5 }, { label: 'Mar 2026', value: 144 }],
      sources: [
        { title: 'Mandai yearbook · 2024/25, pp. 134–135', url: 'https://www.mandai.com/content/dam/mandai/about-mandai/yearbooks/Mandai_Wildlife_Group_Yearbook_2024_2025.pdf#page=68' },
        { title: 'Mandai yearbook · 2025/26, pp. 152–153', url: 'https://www.mandai.com/content/dam/mandai/about-mandai/yearbooks/Mandai_Wildlife_Group_Yearbook_2025_2026.pdf#page=77' },
      ],
    },
    competition: {
      title: 'Daily opening window at two attractions', unit: 'scheduled hours per day', period: 'Operator schedules checked December 2026',
      scope: 'Cloud Forest and Bird Paradise on a regular operating day',
      note: 'Cloud Forest lists 9 am–9 pm and Bird Paradise 9 am–6 pm. Last admission is earlier. Check maintenance closures before planning a visit.',
      points: [{ label: 'Cloud Forest', value: 12 }, { label: 'Bird Paradise', value: 9 }],
      sources: [{ title: 'Gardens by the Bay · Opening hours and closures', url: 'https://www.gardensbythebay.com.sg/en/plan-your-visit/opening-hours.html' }, { title: 'Mandai · Bird Paradise operating hours', url: 'https://www.mandai.com/en/bird-paradise.html' }],
    },
    rivals: [
      { name: 'Cloud Forest', offer: 'Ticketed visits to a cooled conservatory with elevated walkways.', channel: 'Gardens by the Bay ticket site', scope: 'Marina Bay, Singapore', source: { title: 'Gardens by the Bay · Cloud Forest', url: 'https://www.gardensbythebay.com.sg/en/things-to-do/attractions/cloud-forest.html' } },
      { name: 'Bird Paradise', offer: 'Ticketed access to walk-through aviaries.', channel: 'Mandai Wildlife Reserve ticket site', scope: 'Mandai, Singapore', source: { title: 'Mandai · Bird Paradise', url: 'https://www.mandai.com/en/bird-paradise.html' } },
    ],
    opportunity: {
      hypothesis: 'Visitors choosing between ticketed nature attractions may value a shorter guided nature activity they can fit between bookings.',
      test: 'Offer two fixed-length sessions through one visitor accommodation. Record referred visitors, paid bookings and completed visits for each session.',
    },
  },
  'kuala-lumpur': {
    focus: 'Skyline attractions in Kuala Lumpur',
    demand: {
      title: 'Domestic visitors to Kuala Lumpur', unit: 'million visitors', period: 'Calendar years 2023–2025',
      scope: 'Federal Territory of Kuala Lumpur, Malaysian domestic tourism survey',
      note: 'Counts include day visitors and overnight tourists. The survey measures visits across the territory.',
      points: [{ label: '2023', value: 22.2 }, { label: '2024', value: 27 }, { label: '2025', value: 35.1 }], sources: klTourism,
    },
    spending: {
      title: 'Domestic tourism receipts', unit: 'MYR billion', period: 'Calendar years 2023–2025',
      scope: 'Spending by domestic visitors in the Federal Territory of Kuala Lumpur',
      note: 'Amounts include goods and services bought during visits. A ticketed attraction competes for a portion of that budget.',
      points: [{ label: '2023', value: 11 }, { label: '2024', value: 14 }, { label: '2025', value: 16.9 }], sources: klTourism,
    },
    competition: {
      title: 'Tuesday opening window at two towers', unit: 'scheduled hours', period: 'Regular Tuesday schedules checked December 2026',
      scope: 'Two publicly ticketed Kuala Lumpur viewpoints',
      note: 'PETRONAS lists 9 am–10:30 pm and Kuala Lumpur Tower 9 am–10 pm. These are opening windows. A timed tower visit lasts less.',
      points: [{ label: 'PETRONAS Twin Towers', value: 13.5 }, { label: 'Kuala Lumpur Tower', value: 13 }],
      sources: [{ title: 'PETRONAS Twin Towers · Admission and hours', url: 'https://www.petronastwintowers.com.my/plan-your-visit/admission-ticketing/' }, { title: 'Kuala Lumpur Tower · Operating hours', url: 'https://kltower.com/faq' }],
    },
    rivals: [
      { name: 'PETRONAS Twin Towers', offer: 'A timed visit to the Skybridge and observation deck.', channel: 'Official attraction ticketing', scope: 'Kuala Lumpur City Centre', source: { title: 'Suria KLCC · PETRONAS Twin Towers visitor experience', url: 'https://www.suriaklcc.com.my/attractions/petronas-twin-towers' } },
      { name: 'Kuala Lumpur Tower', offer: 'City views from the tower’s observation areas.', channel: 'Official tower website and ticketing', scope: 'Bukit Nanas, Kuala Lumpur', source: { title: 'Kuala Lumpur Tower · Visitor experiences', url: 'https://kltower.com/' } },
    ],
    opportunity: {
      hypothesis: 'Domestic day visitors with limited time may book a short skyline walk that fits around a tower visit.',
      test: 'Offer the walk at two departure times on matched weekends. Compare paid bookings per invitation and attendance by departure time.',
    },
  },
  bangkok: {
    focus: 'Riverside dinner experiences in Bangkok',
    demand: {
      title: 'Visitor arrivals in Bangkok', unit: 'million visitor arrivals', period: 'Calendar years 2024–2025',
      scope: 'Bangkok province, Thai Ministry of Tourism and Sports series',
      note: 'The yearbook counts visitors to the destination across domestic and international travel. Repeat trips can count again.',
      points: [{ label: '2024', value: 58.80 }, { label: '2025', value: 56.92 }], sources: [bangkokTourism],
    },
    spending: {
      title: 'Receipts from visitors', unit: 'THB billion', period: 'Calendar years 2024–2025',
      scope: 'Visitor spending across Bangkok province',
      note: 'The provincial total covers many kinds of visitor purchases. It cannot identify the amount spent on river excursions.',
      points: [{ label: '2024', value: 942.19 }, { label: '2025', value: 899.37 }], sources: [bangkokTourism],
    },
    competition: {
      title: 'Time guests commit to a dinner cruise', unit: 'scheduled hours', period: 'Dinner schedules checked December 2026',
      scope: 'Two evening dinner cruises serving the Chao Phraya River',
      note: 'Chao Phraya Princess lists 7:30–9:30 pm for its international buffet. Saffron lists dinner from 7–10 pm. Both require arrival before departure.',
      points: [{ label: 'Chao Phraya Princess', value: 2 }, { label: 'Saffron Cruise', value: 3 }],
      sources: [{ title: 'Chao Phraya Princess · Dinner programme', url: 'https://www.chaophrayaprincess.com/reservations.php' }, { title: 'Banyan Tree · Saffron dinner schedule', url: 'https://www.banyantree.com/thailand/bangkok/dining/saffron-cruise' }],
    },
    rivals: [
      { name: 'Chao Phraya Princess', offer: 'Evening river cruise with dinner and live music.', channel: 'Direct online reservations', scope: 'Chao Phraya River, Bangkok', source: { title: 'Chao Phraya Princess · Dinner cruises', url: 'https://www.chaophrayaprincess.com/' } },
      { name: 'Banyan Tree Saffron Cruise', offer: 'Thai dining aboard a river cruise.', channel: 'Banyan Tree Bangkok reservations', scope: 'Chao Phraya River, Bangkok', source: { title: 'Banyan Tree · Saffron Cruise', url: 'https://www.banyantree.com/thailand/bangkok/dining/saffron-cruise' } },
    ],
    opportunity: {
      hypothesis: 'A short riverside tasting could appeal to visitors who want an evening food experience without committing to an entire dinner cruise.',
      test: 'Offer a fixed-price tasting on two evenings through a riverside venue. Track offers, paid covers and net receipts after venue costs.',
    },
  },
  manila: {
    focus: 'Heritage walking tours in Intramuros',
    demand: {
      title: 'Quarterly admissions to Casa Manila', unit: 'museum entries', period: 'Calendar year 2025',
      scope: 'Casa Manila Museum, Intramuros, City of Manila',
      note: 'The museum recorded 135,480 entries across the year, including 5,557 complimentary entries. People can visit more than once.',
      points: [{ label: 'Jan–Mar', value: 43596 }, { label: 'Apr–Jun', value: 30832 }, { label: 'Jul–Sep', value: 28138 }, { label: 'Oct–Dec', value: 32914 }],
      sources: [{ title: 'Intramuros Administration · 2025 tourist arrivals, Casa Manila totals on page 1', url: 'https://drive.google.com/file/d/17G0--VXd4iUQx4ekzXsQ4r6mQemjSdKE/view' }, { title: 'Administration’s annual visitor statistics', url: 'https://intramuros.gov.ph/statistics/' }],
    },
    spending: {
      title: 'Average annual family expenditure', unit: 'PHP thousand per family', period: 'Survey years 2018, 2021 and 2023',
      scope: 'Families in the National Capital Region, which includes the City of Manila',
      note: 'The Family Income and Expenditure Survey includes personal consumption in cash and in kind at each year’s prices. Museum visitors can also come from outside the region.',
      points: [{ label: '2018', value: 368.68 }, { label: '2021', value: 321.59 }, { label: '2023', value: 385.05 }],
      sources: [{ title: 'Philippine Statistics Authority · Family expenditure by region, table 2 (2023 preliminary)', url: 'https://psa.gov.ph/statistics/income-expenditure/fies/node/1684064928' }],
    },
    competition: {
      title: 'Time needed for a guided heritage walk', unit: 'scheduled hours', period: 'Tour descriptions checked December 2026',
      scope: 'Two guided walking tours in Intramuros, City of Manila',
      note: 'Bambike includes food on its three-hour walk. Tour Guide Manila describes its shared Past & Present walk as approximately four hours. Transfers are excluded.',
      points: [{ label: 'Bambike heritage food walk', value: 3 }, { label: 'Past & Present shared walk', value: 4 }],
      sources: [{ title: 'Bambike · Heritage Walking Food Tour itinerary', url: 'https://www.bambike.com/service-page/experience-intramuros-walk-food-tour' }, { title: 'Tour Guide Manila · Past & Present shared walk', url: 'https://tourguidemanila.com/intramuros-past-present-walking-tour' }],
    },
    rivals: [
      { name: 'Bambike', offer: 'An Intramuros walking tour with history, snacks and refreshments.', channel: 'Online tour booking', scope: 'Intramuros, Manila', source: { title: 'Bambike · Heritage Walking Food Tour', url: 'https://www.bambike.com/service-page/experience-intramuros-walk-food-tour' } },
      { name: 'Tour Guide Manila', offer: 'Guided heritage walks including Intramuros Past & Present.', channel: 'Direct tour packages and inquiries', scope: 'Intramuros, Manila', source: { title: 'Tour Guide Manila · Intramuros tours', url: 'https://tourguidemanila.com/' } },
    ],
    opportunity: {
      hypothesis: 'Families visiting Casa Manila may pay for a short heritage walk that fits after their museum visit.',
      test: 'Offer the same family walk in two weekend time slots near the museum. Count invitations, paying groups and attendees, recording local and visiting groups separately.',
    },
  },
  jakarta: {
    focus: 'Central Jakarta hotel stays',
    demand: {
      title: 'Hotel room occupancy by class', unit: '% of available room nights', scaleMax: 100, period: 'November 2025',
      scope: 'Classified and non-classified hotels in DKI Jakarta province',
      note: 'BPS measures how much available room capacity each group sold during the month. The survey covers domestic and visiting guests.',
      points: [{ label: 'Classified hotels', value: 62.03 }, { label: 'Non-classified hotels', value: 44.9 }],
      sources: [{ title: 'BPS Jakarta · November 2025 tourism and hotel occupancy', url: 'https://jakarta.bps.go.id/en/pressrelease/2026/01/05/1255/growth-of-tourism-in-dki-jakarta-province-november-2025.html' }],
    },
    spending: {
      title: 'Monthly consumption per resident', unit: 'IDR million per person', period: 'March 2025 and March 2026',
      scope: 'Residents of DKI Jakarta, national socioeconomic survey (Susenas)',
      note: 'The average combines food and non-food consumption at current prices. It does not give a hotel budget or measure spending by non-resident guests.',
      points: [{ label: 'Mar 2025', value: 2.96 }, { label: 'Mar 2026', value: 3.08 }],
      sources: [{ title: 'BPS · March consumption survey, table 2.6, province totals', url: 'https://barat.jakarta.go.id/kelurahan/storage/files/images/foto/publikasi-statistik-file/5fd80ff6c397aacb66f4e2235bf5fe96.pdf#page=46' }],
    },
    competition: {
      title: 'Rooms and suites at two central hotels', unit: 'guest rooms including suites', period: 'Hotel inventories checked December 2026',
      scope: 'Two named Central Jakarta hotel properties',
      note: 'Kempinski includes its suites in the room total. Actual bookable rooms depend on dates and inventory released for sale.',
      points: [{ label: 'Grand Hyatt Jakarta', value: 415 }, { label: 'Hotel Indonesia Kempinski', value: 289 }],
      sources: [{ title: 'Grand Hyatt Jakarta · Room inventory', url: 'https://www.hyatt.com/grand-hyatt/en-US/jakgh-grand-hyatt-jakarta/rooms' }, { title: 'Kempinski · 2026 hotel meetings directory, Jakarta row', url: 'https://www.kempinski.com/ar/content/download/13025/file/MICE_FactSheet_2026-02%20update_Screen%26Download.pdf?inline=1&version=18#page=4' }],
    },
    rivals: [
      { name: 'Grand Hyatt Jakarta', offer: 'Rooms and suites, with club access on selected room categories.', channel: 'Hotel website and room reservations', scope: 'Central Jakarta', source: { title: 'Grand Hyatt Jakarta · Rooms', url: 'https://www.hyatt.com/grand-hyatt/en-US/jakgh-grand-hyatt-jakarta/rooms' } },
      { name: 'Hotel Indonesia Kempinski', offer: 'Central Jakarta rooms and suites, including rooms overlooking Bundaran HI.', channel: 'Hotel website and room reservations', scope: 'Central Jakarta', source: { title: 'Hotel Indonesia Kempinski · Rooms and suites', url: 'https://www.kempinski.com/en/hotel-indonesia/rooms-suites' } },
    ],
    opportunity: {
      hypothesis: 'A short local stay package may attract a different audience from the business and leisure guests already using central hotels.',
      test: 'Offer one weekend package through a partner property. Count local and out-of-town inquiries, paid room nights and net room revenue separately.',
    },
  },
  'ho-chi-minh-city': {
    focus: 'Hotel meeting venues in central Ho Chi Minh City',
    demand: {
      title: 'Domestic and international tourist arrivals', unit: 'million arrivals, reported lower bounds', period: 'January–September 2025',
      scope: 'Ho Chi Minh City, as reported by its tourism department for the nine-month period',
      note: 'The department reported over 29 million domestic and over 5.8 million international arrivals. Figures are rounded lower bounds. The city expanded in July 2025.',
      points: [{ label: 'Domestic', value: 29 }, { label: 'International', value: 5.8 }],
      sources: [{ title: 'City People’s Council · Tourism Department’s nine-month visitor figures', url: 'https://hdnd.hochiminhcity.gov.vn/tin-tuc/tin-tong-hop/sau-9-thang-du-khach-den-tp-hcm-tieu-gan-185-000-ti-dong' }],
    },
    spending: {
      title: 'Revenue from food service and accommodation', unit: 'VND trillion', period: 'Calendar year 2025, estimates',
      scope: 'Ho Chi Minh City, 2025 city statistical-office reporting boundary',
      note: 'These are businesses’ receipts from all customers. The food-service figure includes local diners, and neither figure isolates event bookings.',
      points: [{ label: 'Food service', value: 196.78 }, { label: 'Accommodation', value: 31.98 }],
      sources: [{ title: 'City statistics office · 2025 trade and services, section 8', url: 'https://thongke.cesti.gov.vn/images/Ket_qua_thong_ke/2026-01-Thong-ke-KTXH-2025/Thong-cao-bao-chi-TPHCM-2025.pdf#page=5' }],
    },
    competition: {
      title: 'Floor area of two hotel ballrooms', unit: 'square metres', period: 'Venue specifications checked December 2026',
      scope: 'One named event room in each of two central hotels',
      note: 'Floor area allows a comparison across room layouts. Seating, staging and catering change the number of guests a room can serve.',
      points: [{ label: 'Rex Sunflower Ballroom', value: 182 }, { label: 'Caravelle Ballroom', value: 300 }],
      sources: [{ title: 'Rex · Sunflower Ballroom specifications', url: 'https://www.rexhotelsaigon.com/meeting-and-wedding/meetings-and-conferences/' }, { title: 'Caravelle · Ballroom specifications', url: 'https://www.caravellehotel.com/meeting-events/' }],
    },
    rivals: [
      { name: 'Rex Hotel Saigon', offer: 'Meeting spaces including the Sunflower Ballroom.', channel: 'Direct venue inquiries', scope: 'Central Ho Chi Minh City', source: { title: 'Rex Hotel · Meetings and conferences', url: 'https://www.rexhotelsaigon.com/meeting-and-wedding/meetings-and-conferences/' } },
      { name: 'Caravelle Saigon', offer: 'Divisible ballroom and smaller Opera Rooms for meetings.', channel: 'Direct hotel event inquiries', scope: 'Central Ho Chi Minh City', source: { title: 'Caravelle Saigon · Meeting venues', url: 'https://www.caravellehotel.com/meeting-events/' } },
    ],
    opportunity: {
      hypothesis: 'A small meeting with a local meal could suit groups that need less space than a city-centre hotel ballroom.',
      test: 'Quote a fixed-price lunch meeting to visiting group organizers for two dates. Track qualified inquiries, paid deposits, covers and venue cost.',
    },
  },
  sydney: {
    focus: 'Family hotel rooms in Haymarket',
    demand: {
      title: 'Nights stayed by international visitors', unit: 'million visitor nights', period: 'Years ended June 2024–2026',
      scope: 'Sydney tourism region, Tourism Research Australia International Visitor Survey',
      note: 'Nights include stays with friends and relatives as well as paid accommodation.',
      points: [{ label: '2024', value: 81.98 }, { label: '2025', value: 84.57 }, { label: '2026', value: 89.00 }], sources: sydneyTourism,
    },
    spending: {
      title: 'International visitor expenditure', unit: 'AUD billion', period: 'Years ended June 2024–2026',
      scope: 'International visitors to the Sydney tourism region',
      note: 'The survey covers spending during the visit across hotels, food, shopping and other purchases. The series uses the same international survey each year.',
      points: [{ label: '2024', value: 10.92 }, { label: '2025', value: 12.03 }, { label: '2026', value: 13.74 }], sources: sydneyTourism,
    },
    competition: {
      title: 'Space in family rooms for four', unit: 'square metres per room', period: 'Room specifications checked December 2026',
      scope: 'Two named four-person family room categories in Haymarket',
      note: 'Both room categories sleep four. Compare the quoted price and bedding configuration for the same dates and party size.',
      points: [{ label: 'Ultimo Family', value: 24 }, { label: 'Furama Deluxe Family', value: 33 }],
      sources: [{ title: 'Rydges · The Ultimo family room specifications', url: 'https://www.rydges.com/accommodation/sydney-nsw/the-ultimo-hotel/room/ultimo-family/' }, { title: 'Furama · Deluxe Family Room specifications', url: 'https://www.furama.com/darlingharbour/Rooms/Deluxe-Family-Room' }],
    },
    rivals: [
      { name: 'The Ultimo', offer: 'Haymarket hotel with family rooms and group room-block inquiries.', channel: 'Direct hotel reservations', scope: 'Haymarket, Sydney', source: { title: 'The Ultimo · Rooms and groups', url: 'https://www.theultimo.com.au/' } },
      { name: 'Furama Darling Harbour', offer: 'Deluxe family rooms with two queen beds for four guests.', channel: 'Direct hotel reservations', scope: 'Haymarket, Sydney', source: { title: 'Furama · Deluxe Family Room', url: 'https://www.furama.com/darlingharbour/Rooms/Deluxe-Family-Room' } },
    ],
    opportunity: {
      hypothesis: 'International families comparing central rooms may value a multi-night offer priced for the whole party.',
      test: 'Run the same room inventory with a family package and a room-only offer on matched dates. Compare paid bookings per quote, occupied nights and net revenue per stay.',
    },
  },
  auckland: {
    focus: 'City-centre grocery and meal pickup in Auckland',
    demand: {
      title: 'Airport passenger movements', unit: 'million movements', period: 'Year ended June 2026',
      scope: 'Auckland Airport, domestic and international traffic',
      note: 'The operator includes transits in international movements. Arrivals and departures both count, and some passengers never visit central Auckland.',
      points: [{ label: 'Domestic', value: 8.6 }, { label: 'International', value: 10.5 }],
      sources: [{ title: 'Auckland Airport · FY2026 passenger movements in its NZX filing', url: 'https://www.nzx.com/announcements/478150' }],
    },
    spending: {
      title: 'Auckland regional retail sales', unit: 'NZD million', period: 'Years ended June 2025 and 2026',
      scope: 'Auckland region, all retail industries, excluding GST',
      note: 'Flow summed four rounded quarterly sales figures for each year at current prices. Regional totals cannot isolate city-centre grocery pickup orders.',
      points: [
        { label: 'Jun 2025', value: 10_788 + 12_356 + 11_280 + 11_105 },
        { label: 'Jun 2026', value: 11_265 + 12_956 + 11_931 + 11_861 },
      ],
      sources: [{ title: 'Stats NZ · September 2026, table 7, Auckland (Excel)', url: 'https://www.stats.govt.nz/assets/Uploads/Retail-trade-survey/Retail-trade-survey-September-2026-quarter/Download-data/retail-trade-survey-september-2026-quarter.xlsx' }],
    },
    competition: {
      title: 'Regulated grocers’ combined Auckland share', unit: '% of grocery sales', scaleMax: 100, period: '2024 and 2025 annual grocery reports',
      scope: 'Auckland region, New Zealand Commerce Commission grocery market measure',
      note: 'The regulator groups Woolworths and the Foodstuffs businesses together. These shares describe the region as a whole and do not identify any single store’s sales.',
      points: [{ label: '2024', value: 71 }, { label: '2025', value: 71 }],
      sources: [{ title: 'Commerce Commission · Annual Grocery Report 2025, Auckland comparison', url: 'https://www.comcom.govt.nz/assets/Uploads/Annual-Grocery-Report-2025-2-June-2026.pdf#page=22' }],
    },
    rivals: [
      { name: 'Woolworths Metro Albert Street', offer: 'City-centre Metro grocery store for small shopping trips.', channel: 'Albert Street store', scope: 'Central Auckland', source: { title: 'Woolworths NZ · Metro locations', url: 'https://www.woolworths.co.nz/stores/metro' } },
      { name: 'New World Metro Queen Street', offer: 'City-centre groceries at 125 Queen Street.', channel: 'Queen Street store', scope: 'Central Auckland', source: { title: 'New World Metro · Queen Street', url: 'https://www.newworld.co.nz/upper-north-island/auckland/metro-queen-street' } },
    ],
    opportunity: {
      hypothesis: 'People arriving in the city centre may buy a ready-to-eat meal near their accommodation, where Metro supermarkets already offer groceries.',
      test: 'Offer a fixed-price pickup meal through one central hostel. Record guests shown the offer, paid pickups and ingredient cost across two arrival windows.',
    },
  },
} satisfies Partial<Record<ReleasedCityId, MarketSignals>>;
