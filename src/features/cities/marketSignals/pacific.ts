import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import type { MarketSignals } from './types.ts';
import { aucklandLunch } from './aucklandLunch.ts';
import { jakartaHotels } from './jakartaHotels.ts';
import { manilaTours } from './manilaTours.ts';

const singaporeTourism = {
  title: 'Singapore Department of Statistics · Tourism indicators',
  url: 'https://www.singstat.gov.sg/find-data/explore-data-themes/industry/tourism/latest-news-data',
};
const klTourism = [
  { title: 'DOSM · 2023–24 domestic visitors and receipts, charts 3–4', url: 'https://www.dosm.gov.my/uploads/release-content/file_20250918104116.pdf#page=6' },
  { title: 'DOSM · Domestic Tourism by State 2025', url: 'https://www.dosm.gov.my/uploads/release-content/file_20260915163914.pdf#page=11' },
];
const petronasTickets = { title: 'PETRONAS Twin Towers · Weekend prices and entry times', url: 'https://www.petronastwintowers.com.my/plan-your-visit/admission-ticketing/' };
const klTowerTickets = { title: 'KL Tower · Choose a date and deck for Malaysian rates', url: 'https://ticket.kltower.com/' };
const bangkokTourism = {
  title: 'National Statistical Office · Thailand Statistical Yearbook 2026, table 17.2',
  url: 'https://www.nso.go.th/public/e-book/Statistical-Yearbook/SYB-2026_webPage/File_SYB/2026/17/T_17.2_2026.pdf',
};
const sydneyTourism = [
  { title: 'Destination NSW · International visitation time series, page 3', url: 'https://cdn.sanity.io/files/faycjvmy/production/b37941515f12732980f35620260570c072f89670.pdf#page=3' },
  { title: 'Destination NSW · Sydney statistics and reports', url: 'https://www.destinationnsw.com.au/insights/sydney-statistics' },
];

const libertyMeeting = { title: 'Liberty Central Saigon Centre · Four-hour lunch package', url: 'https://www.libertycentralsaigoncentre.com/en/meetings-and-events/' };
const lachateauMeeting = { title: 'Lachateau Hotel · Half-day meeting with lunch', url: 'https://mice.lachateauhotel.com/en/' };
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
      title: 'Nature attraction tickets', unit: 'SGD per adult', period: 'Ticket listings checked December 14, 2026',
      scope: 'Non-resident adult admission in Singapore, including GST',
      note: 'The Gardens ticket covers two conservatories, including Jurassic World at Cloud Forest. Bird Paradise covers one park and its shuttle. Neither price measures demand for a guided walk.',
      points: [{ label: 'Flower Dome + Cloud Forest', value: 46 }, { label: 'Bird Paradise', value: 49 }],
      sources: [
        { title: 'Gardens by the Bay · Two-conservatory ticket', url: 'https://www.gardensbythebay.com.sg/en/things-to-do/attractions/cloud-forest.html' },
        { title: 'Mandai · Bird Paradise non-resident admission', url: 'https://www.mandai.com/en/tickets-and-passes/single-attractions/bird-paradise.html' },
      ],
    },
    rivals: [
      { name: 'Flower Dome + Cloud Forest', offer: 'Last entry at 8 pm for Cloud Forest and 8:30 pm for Flower Dome. Check monthly closures.', channel: 'Gardens by the Bay', scope: 'Marina Bay, Singapore', source: { title: 'Gardens by the Bay · Hours and closures', url: 'https://www.gardensbythebay.com.sg/en/plan-your-visit/opening-hours.html' } },
      { name: 'Bird Paradise', offer: 'Walk-through aviaries open from 9 am to 6 pm. Last entry at 5 pm.', channel: 'Mandai Wildlife Reserve', scope: 'Mandai, Singapore', source: { title: 'Mandai · Bird Paradise operating hours', url: 'https://www.mandai.com/en/bird-paradise.html' } },
    ],
    opportunity: {
      hypothesis: 'Visitors choosing between ticketed nature attractions may value a shorter guided nature activity they can fit between bookings.',
      test: 'Ask one hotel to offer a 30-minute or 60-minute guided walk from its lobby at the same price. Alternate which option guests see first. Track referred visitors, paid bookings and completed visits.',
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
      title: 'What a weekend tower visit costs', unit: 'MYR per adult', period: 'Checked December 14, 2026',
      scope: 'Malaysian visitors aged 13–59 with MyKad · Kuala Lumpur',
      note: 'KL Tower prices are for December 19. PETRONAS lists its normal weekend rate. These are three separate tickets. Check the date and eligibility before quoting a price.',
      points: [{ label: 'KL Tower Observation Deck', value: 30 }, { label: 'PETRONAS Twin Towers', value: 45 }, { label: 'KL Tower Sky Terrace', value: 50 }],
      sources: [
        klTowerTickets, petronasTickets,
        { title: 'KL Tower · Age bands and dated admission', url: 'https://kltower.com/terms-and-conditions' },
        { title: 'KL Tower · Hours and weather policy', url: 'https://kltower.com/faq' },
      ],
    },
    rivals: [
      { name: 'PETRONAS Twin Towers', offer: 'Weekend hours run from 9 am to 10:30 pm. Arrive 15 minutes before the booked slot. Last admission is 9:30 pm.', channel: 'Timed tickets online', scope: 'Kuala Lumpur City Centre', source: petronasTickets },
      { name: 'Kuala Lumpur Tower', offer: 'Open daily from 9 am to 10 pm. The Sky Terrace depends on weather. The Observation Deck has its own ticket.', channel: 'Online, kiosk or ticket counter', scope: 'Bukit Nanas, Kuala Lumpur', source: klTowerTickets },
    ],
    opportunity: {
      hypothesis: 'Domestic day visitors with limited time may book a short skyline walk that fits around a tower visit.',
      test: 'Try the same walk at 10 am and 3 pm on matched weekends. Keep the price fixed and tower tickets separate. Compare paid bookings per 100 invitations, attendance and missed connections.',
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
      title: 'Chao Phraya dinner cruise fares', unit: 'THB per adult', period: 'Fares checked December 14, 2026',
      scope: 'International buffet cruises departing at 7:30 pm in Bangkok',
      note: 'These are advertised adult fares. Princess lists a promotion. Confirm eligibility, sailing date and final charges before booking. Saffron serves a set menu and is separate from this comparison.',
      points: [{ label: 'Chao Phraya Princess', value: 1_200 }, { label: 'Bangkok Chaophraya Cruise 2', value: 1_850 }],
      sources: [{ title: 'Bangkok Chaophraya · Adult fares, piers and departure times', url: 'https://www.bangkokchaophraya.com/bookingCheckAll-en.jsp' }],
    },
    rivals: [
      { name: 'Chao Phraya Princess', offer: 'International buffet from 7:30 to 9:30 pm.', channel: 'Direct reservations', scope: 'ICONSIAM Pier', source: { title: 'Chao Phraya Princess · Promotional dinner fares', url: 'https://www.chaophrayaprincess.com/reservations.php' } },
      { name: 'Bangkok Chaophraya Cruise 2', offer: 'International buffet at 7:30 pm. Confirm the return time when booking.', channel: 'Online reservations', scope: 'Yodpiman River Walk', source: { title: 'Bangkok Chaophraya · Cruise 2 from Yodpiman', url: 'https://www.bangkokchaophrayacruise.com/viewProduct.do?clubId=38216&productId=913793&shopCategoryId=182282' } },
      { name: 'Banyan Tree Saffron Cruise', offer: 'Four-course Thai dinner from 7 to 10 pm.', channel: 'Banyan Tree Bangkok', scope: 'ICONSIAM Pier 2', source: { title: 'Banyan Tree · Saffron Cruise', url: 'https://www.banyantree.com/thailand/bangkok/dining/saffron-cruise' } },
    ],
    opportunity: {
      hypothesis: 'A short riverside tasting could appeal to visitors who want an evening food experience without committing to an entire dinner cruise.',
      test: 'Offer a 45-minute tasting on shore at 6 pm and 8 pm on both evenings. Keep the venue, menu and price fixed. Compare paid covers and contribution per offer after food and venue costs.',
    },
  },
  manila: {
    focus: 'Heritage walking tours in Intramuros',
    demand: {
      title: 'Quarterly admissions to Casa Manila', unit: 'museum entries', period: 'Calendar year 2025',
      scope: 'Casa Manila Museum, Intramuros, City of Manila',
      note: 'Casa Manila recorded 135,480 entries, including 5,557 free visits. The museum classified 84,358 entries as domestic and 45,565 as foreign. Visitors can return.',
      points: [{ label: 'Jan–Mar', value: 43596 }, { label: 'Apr–Jun', value: 30832 }, { label: 'Jul–Sep', value: 28138 }, { label: 'Oct–Dec', value: 32914 }],
      sources: [{ title: 'Intramuros Administration · 2025 tourist arrivals, Casa Manila totals on page 1', url: 'https://drive.google.com/file/d/17G0--VXd4iUQx4ekzXsQ4r6mQemjSdKE/view' }, { title: 'Administration’s annual visitor statistics', url: 'https://intramuros.gov.ph/statistics/' }],
    },
    spending: {
      title: 'Annual family spending in Metro Manila', unit: 'PHP thousand per family', period: '2018–2025 surveys, 2025 preliminary',
      scope: 'Families in the National Capital Region, which includes the City of Manila',
      note: 'Families spent an estimated PHP 460,500 on average in 2025. The survey counts consumption in cash and in kind at each year’s prices. It does not isolate tours or visitor spending.',
      points: [{ label: '2018', value: 368.68 }, { label: '2021', value: 321.59 }, { label: '2023', value: 385.05 }, { label: '2025', value: 460.5 }],
      sources: [
        { title: 'Philippine Statistics Authority · Family expenditure, 2018–2023, table 2', url: 'https://psa.gov.ph/statistics/income-expenditure/fies/node/1684064928' },
        { title: 'Philippine Statistics Authority · 2025 survey, release 2026-275, table 1', url: 'https://psa.gov.ph/statistics/income-expenditure/fies' },
      ],
    },
    competition: {
      title: 'Weekend walking tour prices', unit: 'PHP per person', period: 'Rates checked 14 December 2026',
      scope: 'Daytime tours in Intramuros, City of Manila',
      note: 'Tour Guide Manila’s shared walk lasts about four hours. Old Manila Walks lists 2 to 2.5 hours. The routes and inclusions differ. Posted prices cannot tell us how many tickets sold.',
      points: [{ label: 'Tour Guide Manila', value: 1100 }, { label: 'Old Manila Walks', value: 1950 }],
      sources: [manilaTours.shared, manilaTours.weekend],
    },
    rivals: [
      { name: 'Tour Guide Manila', offer: 'Shared weekend walk with Fort Santiago entry. Casa Manila is included when open and on the confirmed route. Transfers cost extra.', channel: 'Online registration', scope: 'Intramuros, Manila', source: manilaTours.shared },
      { name: 'Old Manila Walks', offer: 'Insta Intramuros lasts 2 to 2.5 hours. A carriage ride and a meal after the tour cost extra.', channel: 'Advance reservation', scope: 'Intramuros, Manila', source: manilaTours.weekend },
      { name: 'Bambike', offer: 'The three-hour food walk lists USD 29 with snacks and entry to Fort Santiago and Casa Manila.', channel: 'Online tour booking', scope: 'Intramuros, Manila', source: manilaTours.food },
    ],
    opportunity: {
      hypothesis: 'Families visiting Casa Manila may pay for a short heritage walk that fits after their museum visit.',
      test: 'With a local guide, offer the same 60-minute walk at one price in two weekend time slots after a museum visit. Compare paying groups per 100 groups invited. Count attendees and guide costs separately.',
    },
  },
  jakarta: jakartaHotels,
  'ho-chi-minh-city': {
    focus: 'Half-day meetings with lunch in Ho Chi Minh City',
    demand: {
      title: 'Domestic and international visits', unit: 'million visits', period: 'January–November 2026, estimates',
      scope: 'Ho Chi Minh City · Tourism Department',
      note: 'The city estimates nearly 47.58 million domestic visits and over 10.23 million international visits. Both include many reasons for travel. Count requests from meeting organizers separately.',
      points: [{ label: 'Domestic', value: 47.58 }, { label: 'International', value: 10.23 }],
      sources: [{ title: 'Vietnam Government Portal · Eleven-month visitor estimates', url: 'https://tphcm.chinhphu.vn/ban-le-va-dich-vu-tieu-dung-tren-dia-ban-tang-238-trong-thang-11-101261202225127914.htm' }],
    },
    spending: {
      title: 'Food service and accommodation receipts', unit: 'VND billion', period: 'January–November 2026, estimates',
      scope: 'Ho Chi Minh City · All customers',
      note: 'Food service includes spending by residents and visitors. The two categories total VND 232,095 billion across the city. Neither isolates meeting packages.',
      points: [{ label: 'Food service', value: 208983 }, { label: 'Accommodation', value: 23112 }],
      sources: [{ title: 'Ho Chi Minh City Statistics · November 2026, table 11', url: 'https://thongkehochiminh.nso.gov.vn/uploads/02.%20So%20lieu_bc_ktxhtphcm_T11_2026_20261201083543_4e628ecd7a20404d8545610a43fcba15.pdf#page=11' }],
    },
    competition: {
      title: 'Four-hour meeting with lunch', unit: 'VND per guest', period: 'Listed December 14, 2026',
      scope: 'Two Ho Chi Minh City hotels · One tea break included',
      note: 'Both hotels mark prices ++. Confirm taxes, service fees, group minimums and weekday availability before quoting a total. These listings show asking prices.',
      points: [{ label: 'Liberty Central Saigon Centre', value: 489000 }, { label: 'Lachateau Hotel', value: 750000 }],
      sources: [libertyMeeting, lachateauMeeting],
    },
    rivals: [
      { name: 'Liberty Central Saigon Centre', offer: 'The lunch package requires at least 30 guests. It includes meeting facilities and a tea break.', channel: 'Hotel meetings team', scope: 'Ho Chi Minh City', source: libertyMeeting },
      { name: 'Lachateau Hotel', offer: 'Standard room setup, one tea break and a custom set lunch. The package lists no minimum headcount.', channel: 'Hotel events team', scope: 'Ho Chi Minh City', source: lachateauMeeting },
    ],
    opportunity: {
      hypothesis: 'Organizers of 15-person meetings may pay for a room and lunch without a 30-guest minimum.',
      test: 'Get a written all-in quote for 15 guests. With a willing venue, offer the same four-hour lunch package on a Tuesday and a Thursday. Track paid deposits per inquiry, covers and contribution after venue costs.',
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
    demand: aucklandLunch,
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
      hypothesis: 'A quick lunch pickup could appeal to people on Queen Street who want to skip the supermarket queue.',
      test: 'Try the same meal and price near 45 and 210 Queen Street on matching weekdays from noon to 2 pm. Compare paid pickups per 100 offers and margin after food, packaging and staffing.',
    },
  },
} satisfies Partial<Record<ReleasedCityId, MarketSignals>>;
