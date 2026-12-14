import type { ReleasedCityId } from '../../../data/cityReleases.ts';
import type { MarketSignals, MetricSeries, SignalSource } from './types.ts';

const newYorkTravel = {
  title: 'New York City Tourism + Conventions, 2025 results',
  url: 'https://www.business.nyctourism.com/press-media/press-releases/NYC-Tourism-Annual-Report-March-2026',
};

const sanFrancisco2024 = {
  title: 'San Francisco Travel, 2024 results',
  url: 'https://www.sftravel.com/media/press-release/san-francisco-travel-announces-2025-tourism-forecast-2024-results',
};

const sanFrancisco2025 = {
  title: 'San Francisco Travel, 2025 results',
  url: 'https://www.sftravel.com/media/press-release/san-francisco-travel-reports-visitor-spending-milestone-projects-continued',
};

const toronto2025 = {
  title: 'Destination Toronto, 2025 visitor economy results',
  url: 'https://www.destinationtoronto.com/work-with-us/media/press-whats-new/record-breaking-2025-sees-28-million-visitors',
};

const mexicoTourismAnnex = 'https://drive.google.com/file/d/1IKCLNPgpZ2PTDXDLNlFgFOZR4I70X7_k/view';
const mexicoHotelSurvey = {
  title: 'Mexico City Tourism Secretariat · Second report 2025–26, Jan–Sep column, p. 122',
  url: mexicoTourismAnnex + '#page=122',
};

const londonQuarterlyReport = 'https://www.visitbritain.org/media/6174/download?attachment';

const londonRegionalData = {
  title: 'VisitBritain, regional data and report downloads',
  url: 'https://www.visitbritain.org/research-insights/inbound-visits-and-spend-annual-regional',
};

const ahoyChinatown = {
  title: 'Ahoy New York tour comparison',
  url: 'https://ahoynewyorkfoodtours.com/compare-tours/',
};

const secretChinatown = {
  title: 'Secret Food Tours Chinatown and Little Italy',
  url: 'https://www.secretfoodtours.com/new-york/chinatown-and-little-italy-food-tour-nyc/',
};

const sidewalkMission = {
  title: 'Sidewalk Food Tours Mission District',
  url: 'https://sidewalkfoodtours.com/san-francisco/mission-district-food-tour/',
};

const secretMission = {
  title: 'Secret Food Tours Mission District',
  url: 'https://www.secretfoodtours.com/san-francisco/food-tours-san-francisco/',
};

const tastyKensington = {
  title: 'Tasty Tours Toronto Kensington Market tour',
  url: 'https://tastytourstoronto.com/toronto-food-tours/kensington-market-taste-the-world-food-tour/',
};

const culinaryKensington = {
  title: 'Culinary Adventure Co. Chinatown and Kensington Market tour',
  url: 'https://culinaryadventureco.com/tour/chinatown-kensington-market-food-tour',
};

const eatMexico = {
  title: 'Eat Mexico Chilango Tacos 101',
  url: 'https://eatmexico.com/food-tour/chilango-tacos-101/',
};

const tacoMensch = {
  title: 'Taco Mensch Roma and Condesa tour',
  url: 'https://www.tacomensch.com/cdmx-local-taco-tour',
};

const aroundSaoPaulo = {
  title: 'Around SP private gastronomy tour',
  url: 'https://aroundsp.com/tour/gastronomytoursp/',
};

const concreteJungles = {
  title: 'Concrete Jungles Liberdade Street Food Tour',
  url: 'https://www.concretejunglestour.com/liberdade-and-bixiga-street-food-to',
};

const chefsSaoPaulo = {
  title: 'A Chef’s Tour · São Paulo lunch walk',
  url: 'https://achefstour.com/tour/sao-paulo-food-tour-lunch',
};
const secretSaoPaulo = {
  title: 'Secret Food Tours · São Paulo, Sé to Liberdade',
  url: 'https://www.secretfoodtours.com/sao-paulo/food-tours-sao-paulo/',
};

const eatingBorough = {
  title: 'Eating Europe Borough Market tour',
  url: 'https://www.eatingeurope.com/london/tours/borough-market/',
};

const secretLondon = {
  title: 'Secret Food Tours London Bridge',
  url: 'https://www.secretfoodtours.com/london/london-bridge-food-tour/',
};

const louvre = {
  title: 'Musée du Louvre guided highlights',
  url: 'https://musee.louvre.fr/en/what-s-on/welcome-to-the-louvre',
};

const parisMuse = {
  title: 'Paris Muse Louvre treasures tour',
  url: 'https://parismuse.com/tours/introduction-to-the-treasures-of-the-louvre/',
};

const forkKreuzberg = {
  title: 'Fork & Walk · East Meets West and booking calendar',
  url: 'https://forkandwalktoursberlin.com/public-food-tours/',
};

const eatBerlinRates = {
  title: 'Eat the World · Berlin tickets by district',
  url: 'https://www.eat-the-world.com/stadtfuehrung/berlin/',
};

const adventureKreuzberg = {
  title: 'Adventure World Tours, Culinary Kreuzberg',
  url: 'https://adwoto.com/en/berlin/culinary-kreuzberg-the-food-tour/',
};

type OfferPoint = { label: string; value: number; source: SignalSource };

function compareOffers(
  title: string,
  unit: string,
  scope: string,
  note: string,
  offers: readonly [OfferPoint, OfferPoint],
): MetricSeries {
  return {
    title,
    unit,
    period: 'Checked December 12, 2026',
    scope,
    note,
    points: offers.map(({ label, value }) => ({ label, value })),
    sources: offers.map(({ source }) => source),
  };
}

export const westSignals = {
  'new-york': {
    focus: 'Food tours in Lower Manhattan',
    demand: {
      title: 'New York City visitors by trip purpose',
      unit: 'million visitors',
      period: '2025',
      scope: 'New York City, five boroughs',
      note: 'Rounded citywide estimates. Leisure and business trip counts do not measure food-tour bookings or neighborhood traffic.',
      points: [
        { label: 'Leisure', value: 52.4 },
        { label: 'Business', value: 12.6 },
      ],
      sources: [newYorkTravel],
    },
    spending: {
      title: 'Manhattan visitor spending by category',
      unit: 'USD million',
      period: '2025',
      scope: 'New York County (Manhattan)',
      note: 'These are two estimated categories of direct local visitor spending. Food and beverage is much broader than guided tastings.',
      points: [
        { label: 'Food and beverage', value: 10_586.1 },
        { label: 'Lodging', value: 15_558.6 },
      ],
      sources: [{
        title: 'Empire State Development and Tourism Economics, New York City Focus, p. 22',
        url: 'https://esd.ny.gov/sites/default/files/media/document/NYC-Economic-Impact-of-Tourism-in-New-York-2025-FINAL.pdf#page=22',
      }],
    },
    competition: compareOffers(
      'Advertised public food-tour prices',
      'USD per adult',
      'Chinatown and Little Italy, Manhattan',
      'Both operators publish per-person prices for a shared tour. Tastings, optional upgrades and booking terms vary.',
      [
        { label: 'Ahoy New York', value: 110, source: ahoyChinatown },
        { label: 'Secret Food Tours', value: 89.99, source: secretChinatown },
      ],
    ),
    rivals: [
      {
        name: 'Ahoy New York Tours & Tasting',
        offer: 'Its Chinatown and Little Italy Food Fest combines a guided walk with tastings. Compare seated stops and cancellation terms.',
        channel: 'Direct online booking',
        scope: 'Chinatown and Little Italy, Manhattan',
        source: ahoyChinatown,
      },
      {
        name: 'Secret Food Tours',
        offer: 'A guided Chinatown and Little Italy tasting route sourced from local shops. Compare stop count and what the ticket includes.',
        channel: 'Direct online booking',
        scope: 'Chinatown and Little Italy, Manhattan',
        source: secretChinatown,
      },
    ],
    opportunity: {
      hypothesis: 'Visitors with a packed Manhattan itinerary may pay for a shorter Chinatown and Little Italy tasting walk with a fixed finish time.',
      test: 'Sell two small departures through one booking page. Measure paid seats per qualified booking-page visit and contribution per departure after guide and tasting costs.',
    },
  },
  'san-francisco': {
    focus: 'Food tours in the Mission District',
    demand: {
      title: 'San Francisco visitor volume',
      unit: 'million visitors',
      period: '2024 and 2025',
      scope: 'City and County of San Francisco',
      note: 'Annual publisher estimates shown at published precision. Citywide visitation cannot identify the Mission District’s share.',
      points: [
        { label: '2024', value: 23.06 },
        { label: '2025', value: 23.7 },
      ],
      sources: [sanFrancisco2024, sanFrancisco2025],
    },
    spending: {
      title: 'San Francisco visitor spending',
      unit: 'USD billion',
      period: '2019 and 2025',
      scope: 'City and County of San Francisco',
      note: 'Both years appear in the 2025 results release. It gives citywide nominal spending across categories. The change is before inflation and does not isolate food experiences.',
      points: [
        { label: '2019', value: 9.6 },
        { label: '2025', value: 9.4 },
      ],
      sources: [sanFrancisco2025],
    },
    competition: compareOffers(
      'Advertised Mission food-tour prices',
      'USD per adult',
      'Mission District, San Francisco',
      'These are public route prices before any optional upgrades. The providers’ menus and booking terms differ.',
      [
        { label: 'Sidewalk Food Tours', value: 99, source: sidewalkMission },
        { label: 'Secret Food Tours', value: 79.99, source: secretMission },
      ],
    ),
    rivals: [
      {
        name: 'Sidewalk Food Tours',
        offer: 'A three-hour Mission walk with five tasting stops. Compare the promised meal size and published dietary substitutions.',
        channel: 'Direct online booking for public tours or private inquiry',
        scope: 'Valencia Street and nearby Mission District stops, San Francisco',
        source: sidewalkMission,
      },
      {
        name: 'Secret Food Tours',
        offer: 'A public Mission tasting route with a burrito, pastries and other neighborhood bites. Compare departure times and tasting inclusions.',
        channel: 'Direct online booking',
        scope: 'Valencia Street and nearby Mission District stops, San Francisco',
        source: secretMission,
      },
    ],
    opportunity: {
      hypothesis: 'A short weekday Mission lunch walk with clear vendor-approved dietary substitutions may suit visitors who cannot spare three hours.',
      test: 'Offer the same departure on two weekdays with a fixed portion list and dietary terms. Record paid seats per qualified visit, refund requests and contribution per departure.',
    },
  },
  toronto: {
    focus: 'Walking lunches in Kensington Market',
    demand: {
      title: 'Toronto day and overnight visitors',
      unit: 'million visitors',
      period: '2025',
      scope: 'City of Toronto',
      note: 'Both groups are from the same annual reporting period. The counts are rounded and do not identify Kensington Market visits.',
      points: [
        { label: 'Day trips', value: 19.1 },
        { label: 'Overnight', value: 9.1 },
      ],
      sources: [{
        title: 'City of Toronto, Culture Connects implementation report, p. 4',
        url: 'https://www.toronto.ca/legdocs/mmis/2026/ec/bgrd/backgroundfile-287266.pdf#page=4',
      }],
    },
    spending: {
      title: 'Direct visitor spending in Toronto',
      unit: 'CAD billion',
      period: '2024 and 2025',
      scope: 'City of Toronto',
      note: 'Destination Toronto compares direct spending across the two years. Estimates are rounded, before inflation, and cover multiple visitor activities.',
      points: [
        { label: '2024', value: 8.8 },
        { label: '2025', value: 9.1 },
      ],
      sources: [
        { title: 'Destination Toronto, 2024 visitor economy results', url: 'https://www.destinationtoronto.com/work-with-us/media/press-whats-new/9-million-visitors-spent-a-record-88-billion-in-toronto-in-2024' },
        toronto2025,
      ],
    },
    competition: compareOffers(
      'Advertised shared food-tour prices',
      'CAD per adult',
      'Kensington Market and nearby Chinatown, Toronto',
      'Tasty Tours lists a direct-web special. Culinary Adventure Co. lists its adult price. Check dates, fees and inclusions at booking.',
      [
        { label: 'Tasty Tours Toronto (web special)', value: 89, source: tastyKensington },
        { label: 'Culinary Adventure Co.', value: 129, source: culinaryKensington },
      ],
    ),
    rivals: [
      {
        name: 'Tasty Tours Toronto',
        offer: 'A 2½-hour Kensington Market street-food walk with tastings and a neighborhood guide. Compare group size and cancellation terms.',
        channel: 'Direct online booking',
        scope: 'Kensington Market, Toronto',
        source: tastyKensington,
      },
      {
        name: 'Culinary Adventure Co.',
        offer: 'A three-hour Chinatown and Kensington route that includes a dim sum meal. Compare portion size and accommodation for dietary needs.',
        channel: 'Direct online booking',
        scope: 'Chinatown and Kensington Market, Toronto',
        source: culinaryKensington,
      },
    ],
    opportunity: {
      hypothesis: 'Toronto day visitors may buy a Kensington Market walking lunch with a shorter route and a clear finish time.',
      test: 'Offer a compact weekend route and a longer route at prices that cover their costs. Track paid bookings per qualified visit and contribution per hour for each.',
    },
  },
  'mexico-city': {
    focus: 'Taco walks in Roma and Condesa',
    demand: {
      title: 'Mexico City hotel guests by visitor origin',
      unit: 'hotel guests',
      period: 'January–September 2026 · Preliminary',
      scope: 'Hotels in Ciudad de México',
      note: 'Condesa–Roma hotels recorded 465,822 of the city’s 11,488,306 arrivals. The count excludes day trips and other lodging. The citywide origin mix may differ in that zone.',
      points: [
        { label: 'Domestic', value: 8_153_411 },
        { label: 'International', value: 3_334_895 },
      ],
      sources: [mexicoHotelSurvey, {
        title: 'Mexico City Tourism Secretariat · Hotel arrivals by zone, Condesa–Roma, p. 132',
        url: mexicoTourismAnnex + '#page=132',
      }],
    },
    spending: {
      title: 'Spending by Mexico City hotel visitors',
      unit: 'MXN million',
      period: 'January–September 2026 · Preliminary',
      scope: 'Visitors staying in hotels in Ciudad de México',
      note: 'International visitors accounted for 29% of hotel arrivals. Their citywide spending covered the whole stay. Ask hotel partners to track paid tour bookings by language.',
      points: [
        { label: 'Domestic', value: 45_494.1 },
        { label: 'International', value: 74_489.7 },
      ],
      sources: [mexicoHotelSurvey],
    },
    competition: compareOffers(
      'Advertised taco-tour prices',
      'MXN per adult',
      'Roma and Condesa, Mexico City',
      'Eat Mexico lists its shared adult price and a two-person minimum. Taco Mensch quotes a starting price. Days, stops and what is included differ.',
      [
        { label: 'Eat Mexico', value: 2050, source: eatMexico },
        { label: 'Taco Mensch (from)', value: 1460, source: tacoMensch },
      ],
    ),
    rivals: [
      {
        name: 'Eat Mexico',
        offer: 'Chilango Tacos 101 pairs a Roma market visit with seated tastings. Its booking page lists MXN and USD prices and shared or private groups.',
        channel: 'Direct online booking',
        scope: 'Roma and Condesa, Cuauhtémoc, Mexico City',
        source: eatMexico,
      },
      {
        name: 'Taco Mensch',
        offer: 'A market-and-taco walking route with shared and private options. Compare the route, length and inclusions.',
        channel: 'Direct online booking',
        scope: 'Roma and Condesa, Cuauhtémoc, Mexico City',
        source: tacoMensch,
      },
    ],
    opportunity: {
      hypothesis: 'Hotel visitors may prepay for a short Roma and Condesa taco route when the meeting point, language and MXN total are clear.',
      test: 'Offer two small bilingual departures to one hotel’s guests with permission. Record paid seats per qualified referral, cancellations and contribution per departure.',
    },
  },
  'sao-paulo': {
    focus: 'Food tours in Liberdade',
    demand: {
      title: 'São Paulo visitors estimated from mobility data',
      unit: 'million visitors',
      period: '2024 and 2025',
      scope: 'Municipality of São Paulo',
      note: 'Both values are the city’s rounded mobility-based estimates in the same release. They do not measure attendance at a particular event or market.',
      points: [
        { label: '2024', value: 37.7 },
        { label: '2025', value: 47.2 },
      ],
      sources: [{
        title: 'São Paulo municipality and SPTuris, consolidated 2025 tourism figures',
        url: 'https://prefeitura.sp.gov.br/web/se/w/cidade-de-s%C3%A3o-paulo-fecha-2025-com-recorde-hist%C3%B3rico-de-47-2-milh%C3%B5es-de-turistas',
      }],
    },
    spending: {
      title: 'What Carnival tourists spent in São Paulo',
      unit: 'BRL per tourist',
      period: '2025 and preliminary 2026 results',
      scope: 'Tourists surveyed at the Sambódromo during Carnival',
      note: 'Average reported spending across the city, in each year’s prices. This covers the visit as a whole. Test a Liberdade tour price separately.',
      points: [
        { label: '2025', value: 1625.51 },
        { label: '2026', value: 2058.97 },
      ],
      sources: [{
        title: 'São Paulo Tourism Secretariat and SPTuris · Carnival visitor survey',
        url: 'https://prefeitura.sp.gov.br/web/turismo/w/pesquisa-aponta-aumento-no-n%C3%BAmero-de-turistas-no-carnaval-no-samb%C3%B3dromo-em-2026-segundo-observat%C3%B3rio-de-turismo-e-eventos',
      }],
    },
    competition: {
      title: 'Shared lunch tours through Liberdade',
      unit: 'USD per person',
      period: 'Tour listings checked December 14, 2026',
      scope: 'English-language walks with tastings in São Paulo',
      note: 'A Chef’s Tour lists a starting rate. Secret Food Tours excludes booking and collection fees. Check the final charge for your date. The pilot records sales in Brazilian reais.',
      points: [
        { label: 'A Chef’s Tour · from', value: 89 },
        { label: 'Secret Food Tours', value: 99.99 },
      ],
      sources: [
        chefsSaoPaulo, secretSaoPaulo,
        { title: 'Secret Food Tours · Fees, section 4.1', url: 'https://www.secretfoodtours.com/terms-and-conditions/' },
        { title: 'A Chef’s Tour · Currency and booking terms', url: 'https://achefstour.com/terms' },
      ],
    },
    rivals: [
      {
        name: 'A Chef’s Tour',
        offer: '12+ tastings, 10 am to 2 pm. Up to eight guests.',
        channel: 'Direct booking',
        scope: 'Centro, Liberdade and República',
        source: chefsSaoPaulo,
      },
      {
        name: 'Secret Food Tours',
        offer: 'Seven stops in three hours. Up to 12 guests.',
        channel: 'Direct booking',
        scope: 'Sé to Liberdade',
        source: secretSaoPaulo,
      },
      {
        name: 'Concrete Jungles',
        offer: 'BRL 200 per person with food. Up to ten guests.',
        channel: 'Direct booking',
        scope: 'Liberdade Square',
        source: concreteJungles,
      },
      {
        name: 'Around SP',
        offer: 'Four-hour private tour with central hotel pickup.',
        channel: 'Private booking',
        scope: 'São Paulo markets',
        source: aroundSaoPaulo,
      },
    ],
    opportunity: {
      hypothesis: 'Visitors in town for a major event may pay for a short Liberdade tasting route with a predictable finish before the main event.',
      test: 'List one event-weekend departure and one comparable ordinary-weekend departure at the same price. Compare paid bookings per qualified visit, attendance and contribution.',
    },
  },
  london: {
    focus: 'Food walks around Borough Market',
    demand: {
      title: 'Overseas visits to Greater London',
      unit: 'thousand visits',
      period: 'Quarters of 2025',
      scope: 'London region, overseas residents making staying visits',
      note: 'International Passenger Survey estimates under the same design. Visits may span more than one region. The four quarters show seasonal context.',
      points: [
        { label: 'Q1 2025', value: 4_008 },
        { label: 'Q2 2025', value: 4_888 },
        { label: 'Q3 2025', value: 5_424 },
        { label: 'Q4 2025', value: 4_973 },
      ],
      sources: [
        { title: 'VisitBritain and ONS, 2025 regional inbound update (PDF), p. 11', url: `${londonQuarterlyReport}#page=11` },
        londonRegionalData,
      ],
    },
    spending: {
      title: 'Overseas visitor spending in Greater London',
      unit: 'GBP million',
      period: 'Quarters of 2025',
      scope: 'London region, overseas residents',
      note: 'Direct visitor expenditure in current prices, drawn from official statistics in development. Quarter totals cover multiple activities and do not isolate Borough Market.',
      points: [
        { label: 'Q1 2025', value: 2_809 },
        { label: 'Q2 2025', value: 4_018 },
        { label: 'Q3 2025', value: 4_865 },
        { label: 'Q4 2025', value: 4_132 },
      ],
      sources: [
        { title: 'VisitBritain and ONS, 2025 regional inbound update (PDF), p. 12', url: `${londonQuarterlyReport}#page=12` },
        londonRegionalData,
      ],
    },
    competition: compareOffers(
      'Advertised London Bridge food-tour prices',
      'GBP per adult',
      'Borough Market and London Bridge, Southwark',
      'Eating Europe lists a starting adult price. Secret Food Tours lists a per-person price for its base route. Optional drinks upgrades and terms vary.',
      [
        { label: 'Eating Europe (from)', value: 76, source: eatingBorough },
        { label: 'Secret Food Tours', value: 84.99, source: secretLondon },
      ],
    ),
    rivals: [
      {
        name: 'Eating Europe',
        offer: 'A Borough Market and London Bridge food walk. Compare market and restaurant stops, group arrangements and tasting inclusions.',
        channel: 'Direct online booking',
        scope: 'Borough Market and London Bridge, Southwark',
        source: eatingBorough,
      },
      {
        name: 'Secret Food Tours',
        offer: 'A London Bridge culinary route that starts with Borough Market food. Compare the menu, meeting point and alternatives for dietary requests.',
        channel: 'Direct online booking',
        scope: 'Borough Market and London Bridge, Southwark',
        source: secretLondon,
      },
    ],
    opportunity: {
      hypothesis: 'Borough Market visitors with a tight itinerary may choose a one-hour midweek tasting route that fits between other bookings.',
      test: 'List two limited departures with one all-in GBP price. Track paid seats per qualified visit, timing overruns and margin after guide and vendor costs.',
    },
  },
  paris: {
    focus: 'Guided museum visits at the Louvre',
    demand: {
      title: 'Selected Louvre visitor origins',
      unit: 'percent of Louvre visitors', scaleMax: 100,
      period: '2025',
      scope: 'Musée du Louvre, Paris 1st arrondissement',
      note: 'The museum reports nine million visitors as its denominator. France and the United States are two published groups. Other origins account for the remainder.',
      points: [
        { label: 'France', value: 27 },
        { label: 'United States', value: 11 },
      ],
      sources: [{ title: 'Musée du Louvre press office, museum figures', url: 'https://presse.louvre.fr/le-musee-du-louvre-en-bref/?lang=fr' }],
    },
    spending: {
      title: 'Louvre ticket revenue',
      unit: 'EUR million',
      period: 'Calendar years 2024 and 2025',
      scope: 'Musée du Louvre public institution, Paris',
      note: 'The museum reports ticket receipts in current euros. These accounts do not isolate sales of independent guided tours.',
      points: [
        { label: '2024', value: 124.5 },
        { label: '2025', value: 134.1 },
      ],
      sources: [
        { title: 'Louvre annual report · 2024, p. 232', url: 'https://mini-site.louvre.fr/trimestriel/2025/RA_2024/234/' },
        { title: 'Louvre annual report · 2025, p. 263', url: 'https://mini-site.louvre.fr/trimestriel/2026/Trajectoires_2025/265/' },
      ],
    },
    competition: {
      title: 'Louvre highlights with admission',
      unit: 'EUR per adult',
      period: 'Tour listings checked December 14, 2026',
      scope: 'Three adults aged 26+ booking together on a shared 2½-hour tour in Paris',
      note: 'Both prices include entry. Paris Muse charges EUR 315 for one visitor or EUR 470 total for two. The chart excludes private upgrades. Check availability and final prices for your date.',
      points: [
        { label: 'LivTours', value: 169 },
        { label: 'Paris Muse', value: 210 },
      ],
      sources: [
        { title: 'LivTours · Paris prices, Louvre semi-private tour', url: 'https://livtours.com/destinations/paris-tours/' },
        parisMuse,
      ],
    },
    rivals: [
      {
        name: 'LivTours',
        offer: 'Semi-private tour for up to six. Includes admission and reservation fees.',
        channel: 'Direct online booking',
        scope: 'Musée du Louvre, Paris',
        source: { title: 'LivTours · Louvre admission and group size', url: 'https://livtours.com/tours/louvre-tour-semi-private-museum-experience/' },
      },
      {
        name: 'Paris Muse',
        offer: 'Timed tickets for up to six. The EUR 210 rate applies to parties of three or more.',
        channel: 'Direct online booking',
        scope: 'Musée du Louvre, Paris',
        source: parisMuse,
      },
      {
        name: 'Musée du Louvre',
        offer: 'Welcome to the Louvre averages 90 minutes. Full tour fee EUR 12, plus separate museum admission.',
        channel: 'Museum ticket office',
        scope: 'Musée du Louvre, Paris',
        source: louvre,
      },
    ],
    opportunity: {
      hypothesis: 'First-time visitors may pay for a short orientation that clearly explains reservations, entrances and what can fit in one museum visit.',
      test: 'Offer the same 30-minute orientation outside the Louvre at 9 am and 1 pm. Make clear that guests arrange their own admission. Hold price and channel fixed. Compare bookings per qualified visit and refunds.',
    },
  },
  berlin: {
    focus: 'Food walks in Kreuzberg',
    demand: {
      title: 'Berlin overnight stays by guest origin',
      unit: 'overnight stays',
      period: 'January–October 2026 · Provisional',
      scope: 'Berlin city-state · Reporting accommodation and campsites',
      note: 'Compared with the same months in 2025, domestic nights held steady and international nights fell 5.2%. Guests can stay multiple nights. Day visits and tour bookings are outside this count.',
      points: [
        { label: 'Guests from Germany', value: 14_589_791 },
        { label: 'Guests from abroad', value: 9_662_882 },
      ],
      sources: [{ title: 'Berlin-Brandenburg Statistics Office · October 2026, table 2', url: 'https://download.statistik-berlin-brandenburg.de/b7784a90d7ba8a54/da24eb42bfc3/SB_G04-02-00_2026m10_BE.pdf#page=5' }],
    },
    spending: {
      title: 'Berlin private visitor spending by trip type',
      unit: 'EUR million',
      period: '2023',
      scope: 'Berlin city-state tourism satellite account',
      note: 'Private day visitors spent an average of EUR 37.30 per person per day across all purchases in 2023. Use that as historical context. It does not measure what visitors would pay for a tour today.',
      points: [
        { label: 'Private overnight trips', value: 5_507.6 },
        { label: 'Private day trips', value: 4_634.3 },
      ],
      sources: [
        { title: 'visitBerlin · Private travel totals, figure 3-9', url: 'https://about.visitberlin.de/sites/default/files/2025-05/tsa_berlin_2023.pdf#page=27' },
        { title: 'visitBerlin · Daily spend per visitor, table 3-1', url: 'https://about.visitberlin.de/sites/default/files/2025-05/tsa_berlin_2023.pdf#page=18' },
      ],
    },
    competition: {
      title: 'Kreuzberg food walk tickets',
      unit: 'EUR per person',
      period: 'Ticket listings checked December 14, 2026',
      scope: 'Public food walks lasting about three hours in Kreuzberg, Berlin',
      note: 'Eat the World lists a starting price. Check the date, tour language and tastings before comparing tickets. Fork & Walk shows prices in its calendar.',
      points: [
        { label: 'Eat the World · from', value: 44 },
        { label: 'Adventure World Tours', value: 49 },
      ],
      sources: [eatBerlinRates, adventureKreuzberg],
    },
    rivals: [
      {
        name: 'Eat the World',
        offer: 'Five to six tastings, usually with up to 16 people.',
        channel: 'Direct online booking',
        scope: 'Graefekiez and SO 36, Kreuzberg',
        source: { title: 'Eat the World · Kreuzberg tastings and group size', url: 'https://www.eat-the-world.com/kulinarische-stadtfuehrung/berlin/kreuzberg/' },
      },
      {
        name: 'Adventure World Tours',
        offer: 'Five tastings for groups of 2–21. Drinks cost extra.',
        channel: 'Direct online booking',
        scope: 'Kottbusser Tor to Gräfekiez',
        source: adventureKreuzberg,
      },
      {
        name: 'Fork & Walk Tours Berlin',
        offer: 'East Meets West visits restaurants and a food hall in 3–3½ hours. Up to eight guests.',
        channel: 'Select a date for prices',
        scope: 'Kreuzberg, Berlin',
        source: forkKreuzberg,
      },
    ],
    opportunity: {
      hypothesis: 'A shorter Kreuzberg food walk may fit hotel guests’ schedules better.',
      test: 'At one hotel, alternate links to a 90-minute or three-hour walk. Hold price, guide and tastings fixed. Compare paid bookings per 100 visits and contribution per guide hour.',
    },
  },
} satisfies Partial<Record<ReleasedCityId, MarketSignals>>;
