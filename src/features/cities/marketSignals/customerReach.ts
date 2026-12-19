import { releasedCities, type ReleasedCityId } from '../../../data/cityReleases.ts';
import snapshot from './reachSnapshot.json' with { type: 'json' };

export const reachSources = [
  { title: 'EU JRC · Urban Centre Database 2025', url: 'https://data.jrc.ec.europa.eu/dataset/1a338be6-7eaf-480c-9664-3a8ade88cbcd' },
  { title: 'World Bank · Global Findex 2025', url: 'https://www.worldbank.org/en/publication/globalfindex/download-data' },
  { title: 'Findex survey methodology', url: 'https://thedocs.worldbank.org/en/doc/be6615202d1f08a25855c8ac2d615122-0050012025/related/Survey-methodology.pdf' },
  { title: 'JRC building classifications', url: 'https://human-settlement.emergency.copernicus.eu/ghs_buS2023.php' },
];
export const reachCredit = 'Adapted by Flow from EU JRC GHS-UCDB R2024A v1.1 and World Bank Global Findex 2025 (CC BY 4.0).';

const measures = {
  internet: ['Internet use', 'Used the internet in the past three months.'],
  con9a: ['Smartphone', 'Uses a smartphone as their main mobile phone.'],
  account_t_d: ['Account', 'Has a financial institution account or used mobile money in the past year.'],
  fin26b: ['Online shopping', 'Bought something online in the past year.'],
  merchant_pay: ['Digital merchant payment', 'Used a card or phone to pay a merchant in store or online.'],
};

// Editorial experiments, kept separate from survey estimates and source data.
// In each pair only the way the same offer reaches a customer should change.
const tests: Record<ReleasedCityId, [string, string]> = {
  'new-york': [
    'Offer the same Chinatown food walk by hotel desk referral and by QR card. Keep the price and finish time fixed.',
    'Paid bookings per 100 invitations',
  ],
  'san-francisco': [
    'For one Mission lunch walk, alternate a host recommendation and a self-serve booking link at the same hotel.',
    'Paid seats per 100 offers',
  ],
  toronto: [
    'Give Kensington Market visitors the same lunch route on a printed map or a mobile map. Use a separate booking code for each.',
    'Paid bookings per 100 maps offered',
  ],
  'mexico-city': [
    'Give Roma hotel guests the same taco walk details by message or at the desk. Keep the language and peso price identical.',
    'Paid seats per 100 referrals',
  ],
  'sao-paulo': [
    'Offer the same Liberdade tasting walk through an event partner and a hotel partner on the same weekend.',
    'Attendees per 100 invitations',
  ],
  london: [
    'Offer one Borough Market walk in a hotel welcome email and on a lobby card. Give each route a separate booking code.',
    'Paid seats per 100 guests reached',
  ],
  paris: [
    'Offer a Louvre orientation by concierge referral or a mobile itinerary. Keep the start time and admission terms identical.',
    'Paid bookings per 100 invitations',
  ],
  berlin: [
    'Offer one Kreuzberg walk through a hostel desk and a mobile guest guide. Use the same language, duration and price.',
    'Paid bookings per 100 guests reached',
  ],
  lagos: [
    'Offer the same Oniru meal kit by phone order and at a pickup counter. Keep the collection window and price fixed.',
    'Paid pickups per 100 offers',
  ],
  nairobi: [
    'Offer one Westlands snack basket by message and in person at an office pickup point. Use the same payment options.',
    'Repeat buyers per 100 first buyers',
  ],
  'cape-town': [
    'Offer a weekday walk to hotel guests at check-in or by a follow-up message. Keep the meeting point fixed.',
    'Paid bookings per 100 referrals',
  ],
  dubai: [
    'Offer the same arrival bundle through a hotel welcome message and a lobby display. Mark each channel with a distinct code.',
    'Paid orders per 100 guests reached',
  ],
  mumbai: [
    'At a Kurla mall, alternate counter orders with a QR menu for the same lunch snack. Keep the queue and price identical.',
    'Paid orders per 100 offers',
  ],
  bangkok: [
    'Offer one riverside tasting through a hotel desk and a mobile itinerary. Use the same time and menu.',
    'Paid covers per 100 invitations',
  ],
  'kuala-lumpur': [
    'Show the same skyline walk on a printed tower-area map and a mobile map. Give each version its own booking code.',
    'Attendees per 100 maps offered',
  ],
  singapore: [
    'Offer a guided nature walk on a guest itinerary and through a hotel desk. Hold the route and time fixed.',
    'Completed visits per 100 referrals',
  ],
  jakarta: [
    'Quote the same Central Jakarta weekend room through chat and a booking form. Keep breakfast and cancellation terms identical.',
    'Paid room nights per 100 inquiries',
  ],
  manila: [
    'Offer families the same Intramuros walk on a printed route card and a mobile guide near Casa Manila.',
    'Paying groups per 100 groups invited',
  ],
  'ho-chi-minh-city': [
    'Quote organizers the same meeting room and lunch by email or phone. Keep the deposit and group size fixed.',
    'Paid deposits per 100 inquiries',
  ],
  shanghai: [
    'Show the same butterfly cracker gift on a shelf card and a mobile product page on East Nanjing Road.',
    'Paid baskets per 100 visitors reached',
  ],
  seoul: [
    'At a Myeongdong counter, alternate a staff introduction with a phone product guide for the same bottle.',
    'Paid purchases per 100 shoppers reached',
  ],
  tokyo: [
    'Near Shinjuku Station, offer the same boxed gift with a printed ingredient list or a QR version in the same language.',
    'Paid purchases per 100 shoppers reached',
  ],
  sydney: [
    'Offer a Haymarket family room through a phone quote and an online quote. Hold the four-person breakfast terms fixed.',
    'Paid bookings per 100 quotes',
  ],
  auckland: [
    'At one Queen Street pickup point, alternate a lunch preorder link with an in-person offer for the same meal.',
    'Paid pickups per 100 offers',
  ],
};

export function customerReach(city: ReleasedCityId) {
  const { centre, centreId, areaKm2, economy, nearby, footprintM2 } = snapshot.cities[city];
  const { national, urban } = snapshot.economies[economy as keyof typeof snapshot.economies];
  const location = releasedCities.find(row => row.id === city)!;
  const [test, measure] = tests[city];
  return {
    centre, centreId, areaKm2, nearby, economy, country: location.country, cityName: location.name,
    history: snapshot.years.map((year, i) => ({
      year, total: footprintM2[i][0] / 1e6, nonResidential: footprintM2[i][1] / 1e6,
    })),
    digital: snapshot.indicators.flatMap((code, i) => {
      const value = national[i];
      if (value === null) return [];
      const [label, definition] = measures[code as keyof typeof measures];
      return [{ code, label, definition, urban: urban[i], national: value }];
    }),
    test, measure,
  };
}

export const reachPercent = (fraction: number) => (fraction * 100).toFixed(1) + '%';
export const reachAmount = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function reachText(city: ReleasedCityId) {
  const data = customerReach(city);
  return [
    'CUSTOMER REACH', data.centre + ' · JRC urban centre ' + data.centreId + ' · Fixed 2025 boundary',
    'Building footprints on the ground (km²) · 2025 is a projection',
    'Year | All buildings | Mainly non-residential',
    ...data.history.map(row => [row.year, reachAmount.format(row.total), reachAmount.format(row.nonResidential)].join(' | ')),
    data.country + ' · Global Findex 2024 survey · Age 15+ · Urban and national estimates across the country',
    'Indicator | Urban respondents | Nationwide',
    ...data.digital.map(row => [row.label, row.urban === null ? 'Unavailable' : reachPercent(row.urban), reachPercent(row.national)].join(' | ')),
    ...data.digital.map(row => row.label + ' — ' + row.definition),
    'Suggested channel test', data.test, 'Track ' + data.measure.toLowerCase() + '.',
    reachCredit, ...reachSources.map(row => row.title + ' — ' + row.url), '',
  ];
}
